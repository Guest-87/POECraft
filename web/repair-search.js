'use strict'
// 依結果補救的展開順序與收斂判定。只展開目前較佳策略會遇到的狀態，避免平均分配搜尋額度。
// 上限：未展開狀態一律視為換底，對應可以照著執行的策略。
// 估計：未展開狀態借用同類已展開狀態的成本。兩者差距在容許範圍內才算收斂。

// 目標命中組合、暫用詞位置及特殊標記相同的狀態，後續成本相近，用來估計尚未展開的狀態。
function repairStateClass(item,goals){
 const parts=item.mods.map(m=>{
  const goal=goals.find(g=>g.key===m.key)
  const kind=m.failedReveal?'failed'+(m.revealRetry?'retry':''):goal?(matches({mods:[m]},goal)?'hit|':'low|')+goal.key:'other'
  return [m.side,kind,m.fractured?'F':'',m.crafted?'C':'',m.desecrated?'D':'',m.forgemark?'M':''].join('/')
 }).sort()
 const quality=qualityState(item)
 const hits=goals.filter(g=>matches(item,g)).map(g=>g.key).join(',')
 const low=item.mods.filter(m=>goals.some(g=>g.key===m.key&&!matches({mods:[m]},g))).map(m=>m.key).sort().join(',')
 // 由細到粗，尚未見過的狀態借用較粗分類的估計。
 return [
  item.rarity+'|'+socketKey(item)+'|'+(quality.amount?quality.tag||'q':'')+'|'+parts.join(','),
  [item.rarity,socketKey(item),hits,low,count(item,'prefix'),count(item,'suffix')].join('|'),
  [item.rarity,socketKey(item),hits].join('|'),hits
 ]
}

// exit 是放棄這件裝備後重新取得成品的期望成本，sale(s) 是狀態 s 的淨售價。
// 根狀態不可直接放棄，否則無法比較「繼續補救」與「換購」。
function repairValues(graph,exit,{leaf=null,sale=()=>0}={}){
 const {states}=graph,n=states.length,order=[]
 const value=new Float64Array(n),chance=new Float64Array(n),operations=new Float64Array(n),choice=new Array(n).fill(null)
 for(let s=0;s<n;s++){
  const quit=exit-sale(s)
  if(states[s].actions.length){
   order.push(s);value[s]=quit
  }else{
   const estimate=states[s].expanded?null:leaf?.(s)
   // cost 是不含換底的淨支出，剩餘失敗機率依本次換底成本重新計價。
   const guess=estimate?estimate.cost+(1-estimate.chance)*exit:Infinity
   value[s]=s?Math.min(quit,guess):Infinity
   chance[s]=guess<quit?estimate.chance:0
  }
 }
 order.reverse()
 const dead=exit-sale(-1)
 let sweeps=0
 for(;sweeps<40;sweeps++){
  let change=0
  for(const s of order){
   let best=s?exit-sale(s):Infinity,p=0,uses=0,pick=null
   for(const a of states[s].actions){
    let cost=a.cost,hit=0,used=1
    for(const [to,w] of a.edges){
     if(to===-2){hit+=w;continue}
     if(to<0){cost+=w*dead;continue}
     cost+=w*value[to];hit+=w*chance[to];used+=w*operations[to]
    }
    if(cost<best){best=cost;p=hit;uses=used;pick=a}
   }
   if(Number.isFinite(best))change=Math.max(change,Math.abs(value[s]-best))
   value[s]=best;chance[s]=p;operations[s]=uses;choice[s]=pick
  }
  if(change<=1e-9*Math.max(1,Math.abs(exit)))break
 }
 // operations 是這件裝備達標或放棄前的平均操作次數。
 return {value,chance,operations,choice,sweeps}
}

// 解 x = W(起點; x + fee)。W 對 x 為凹函數，以切線逼近不動點。
function repairFixedPoint(graph,fee,options,guess=1){
 let x=Math.max(1e-6,guess),result=null
 for(let k=0;k<60;k++){
  result=repairValues(graph,x+fee,options)
  const w=result.value[0],p=result.chance[0]
  if(!Number.isFinite(w))return null
  if(p>1e-12&&Math.abs(w-x)<=1e-7*Math.max(1,Math.abs(x)))return {...result,expected:w,p}
  if(!(p>1e-12)){x=Math.max(1,x*8);if(x>1e15)return null;continue}
  // 切線的不動點不低於真正解，降到零以下代表反覆轉售即可獲利，沒有有限解。
  x=(w-(1-p)*x)/p
  if(x<=0)return {degenerate:true}
 }
 return null
}

function repairArrivals(graph,choice,steps=60){
 const leaves=new Map()
 let mass=new Map([[0,1]])
 for(let k=0;k<steps&&mass.size;k++){
  const next=new Map()
  for(const [s,p] of mass){
   if(p<1e-9)continue
   if(!graph.states[s].expanded){leaves.set(s,(leaves.get(s)||0)+p);continue}
   for(const [to,w] of choice[s]?.edges||[])if(to>=0)next.set(to,(next.get(to)||0)+p*w)
  }
  mass=next
 }
 return leaves
}

function repairExpand(graph,s){
 const state=graph.states[s]
 if(state.expanded)return
 state.expanded=true
 graph.expand(s)
 graph.expandedCount=(graph.expandedCount||0)+1
}

// 命中一個目標約等於多少（負對數）機率，數值越大越優先深入接近達標的狀態。
const REPAIR_GOAL_WEIGHT=6
// exit 固定時（換購比較、保留原裝備）放棄成本不隨路線改變；未指定時以換底重做的期望總成本求解。
function exploreRepair(graph,goals,{fee=0,exit=null,limit=1000,batch=30,tolerance=.01,sale=()=>0,progress=null}={}){
 if(!graph?.expand)return null
 const classes=[],fixed=exit!=null
 let known=new Map()
 const classOf=s=>classes[s]??=repairStateClass(graph.states[s].item,goals)
 const leaf=s=>{for(const key of classOf(s)){const row=known.get(key);if(row)return row}return null}
 const solve=(options,guess)=>fixed?repairValues(graph,exit,options):repairFixedPoint(graph,fee,options,guess)
 // 先沿最可能達標的路徑展開，建立各類狀態的初步成本，再沿較佳策略細化。
 // 只看剩餘目標數時，多個稀有目標會把額度耗在同樣進度的狀態上，找不到任何達標路徑。
 const seedLimit=Math.ceil(limit/3),queue=searchHeap(),near=searchHeap(true),depth=[0]
 const enqueue=s=>{
  const state=graph.states[s],{item}=state
  if(state.expanded)return
  if(graph.hopeless?.(item)){state.expanded=true;return}
  const remaining=goals.length-goals.filter(g=>matches(item,g)).length
  queue.push({n:s,remaining,score:depth[s]+REPAIR_GOAL_WEIGHT*remaining})
  near.push({n:s,remaining,score:item.mods.length})
 }
 const visit=s=>{
  repairExpand(graph,s)
  const from=depth[s]??0
  for(const a of graph.states[s].actions)for(const [to,p] of a.edges)if(to>=0){
   // 每步多計一點，機率相同時先試步驟較少的路徑。
   const next=from-Math.log(p)+.1
   if(!(depth[to]<=next)){depth[to]=next;enqueue(to)}
  }
 }
 enqueue(0)
 // 兩種順序輪流：最可能達標的路徑，以及剩餘目標最少的狀態。
 let turn=0
 const widen=goal=>{while((graph.expandedCount||0)<goal){
  const heap=turn++%2&&near.length?near:queue.length?queue:near
  if(!heap.length)break
  const {n}=heap.pop()
  if(!graph.states[n].expanded)visit(n)
 }}
 widen(seedLimit)
 const broaden=()=>{const before=graph.expandedCount;widen(Math.min(limit,before+batch));return graph.expandedCount>before}
 let upper=null,estimate=null,converged=false,guess=1
 while(true){
  progress?.(graph.expandedCount,limit)
  upper=solve({sale},guess)
  if(upper?.degenerate)return {upper:null,estimate:null,chance:0,action:null,converged:false,degenerate:true,expanded:graph.expandedCount,states:graph.states.length}
  if(!upper||!Number.isFinite(upper.value[0])||!(upper.chance[0]>1e-12)){
   // 尚未找到任何達標路徑，繼續廣泛展開。
   upper=null
   if(broaden())continue
   break
  }
  if(!fixed)guess=upper.value[0]
  const quit=fixed?exit:guess+fee,totals=new Map()
  graph.states.forEach((state,s)=>{
   if(!state.expanded||!s)return
   for(const key of classOf(s)){
    const t=totals.get(key)||{value:0,chance:0,n:0}
    t.value+=upper.value[s];t.chance+=upper.chance[s];t.n++;totals.set(key,t)
   }
  })
  known=new Map([...totals].map(([key,t])=>[key,{cost:t.value/t.n-(1-t.chance/t.n)*quit,chance:t.chance/t.n}]))
  const current=solve({leaf,sale},guess)
  if(!current||current.degenerate){
   // 同類估計沒有有限解時，不以它引導搜尋。
   estimate=Math.min(estimate??upper.value[0],upper.value[0])
   if(broaden())continue
   break
  }
  estimate=Math.min(current.value[0],upper.value[0])
  const leaves=[...repairArrivals(graph,current.choice)].sort((a,b)=>b[1]-a[1])
  if(!leaves.length||upper.value[0]-estimate<=tolerance*Math.abs(upper.value[0])){converged=!graph.truncated;break}
  if(graph.expandedCount>=limit)break
  const size=Math.min(Math.max(batch,Math.ceil(graph.expandedCount/5)),limit-graph.expandedCount)
  for(const [s] of leaves.slice(0,size))visit(s)
 }
 return {upper:upper?.value[0]??null,estimate,chance:upper?.chance[0]??0,operations:upper?.operations[0]??0,action:upper?.choice[0]??null,outline:upper?repairOutline(graph,upper):[],
  converged,expanded:graph.expandedCount,states:graph.states.length}
}
// 順利時的代表順序：照目前策略走，機率最高的達標路徑。只用來說明後面還有哪些工藝，不影響計算。
function repairOutline(graph,policy){
 const queue=searchHeap(),cost=new Map([[0,0]]),from=new Map(),closed=new Set()
 queue.push({n:0,score:0})
 while(queue.length){
  const {n:s}=queue.pop()
  if(closed.has(s))continue
  closed.add(s)
  if(s===-2){
   const steps=[]
   for(let at=s;from.has(at);at=from.get(at))steps.unshift(policy.choice[from.get(at)].items)
   return steps
  }
  // 每步多計一點，機率相近時列較短的順序。
  for(const [to,p] of policy.choice[s]?.edges||[])if((to===-2||to>=0)&&p>0){
   const next=cost.get(s)-Math.log(p)+.1
   if(!(cost.get(to)<=next)){cost.set(to,next);from.set(to,s);queue.push({n:to,score:next})}
  }
 }
 return []
}
const REPAIR_STATE_CAP=150000
function searchRepair(item,goals,need,prices,locked,options){
 const graph=genericRepairGraph(item,goals,need,prices,REPAIR_STATE_CAP,locked,true)
 return graph&&{graph,search:exploreRepair(graph,goals,options)}
}
