'use strict'
importScripts('data.js','bases.js','socketables.js','engine.js','socket-crafting.js','planner.js','abyss.js','advanced.js','mixed.js','recovery.js','repair-search.js','base-stats.js','item-stats.js','market.js','swap.js','purchase.js')
initPools()
const progress=message=>postMessage({progress:message})
const compareExpected=(a,b)=>Number(a.expected==null)-Number(b.expected==null)||(a.expected??a.score)-(b.expected??b.score)
// DPS 與防禦目標先換成詞綴組合，各組合分開搜尋後合併比較。
function mixedResults(p){
 if(!p.goals.some(g=>g.stat))return affixResults(p)
 const {variants,reason}=statVariants(p.item,p.goals,p.need,p.locked,10)
 if(!variants.length)return {result:{paths:[],missing:[],truncated:false,expanded:0,reason},known:null}
 const started=Date.now(),runs=[]
 for(const v of variants){
  if(runs.length&&Date.now()-started>20000)break
  progress('正在比較詞綴組合 '+(runs.length+1)+' / '+variants.length+'…')
  const run=affixResults({...p,goals:v.goals,need:v.need})
  for(const part of [run.result,run.known])for(const path of part?.paths||[])path.combo=v.label
  runs.push(run)
 }
 const merge=list=>{
  const parts=list.filter(Boolean),paths=parts.flatMap(r=>r.paths).sort(compareExpected)
  return parts.length?{paths,missing:[...new Set(parts.flatMap(r=>r.missing))],truncated:runs.length<variants.length||parts.some(r=>r.truncated),expanded:parts.reduce((sum,r)=>sum+r.expanded,0),...(paths.length?{}:{reason:parts.find(r=>r.reason)?.reason})}:null
 }
 return {result:merge(runs.map(r=>r.result)),known:merge(runs.map(r=>r.known))}
}
// 其他規劃只採用一組：以製作路線期望成本最低的組合代表。
function resolveStats(p){
 if(!p.goals.some(g=>g.stat))return p
 const {variants,reason}=statVariants(p.item,p.goals,p.need,p.locked,10)
 if(!variants.length)return {...p,statReason:reason}
 progress('正在挑選詞綴組合…')
 const {priceMap,limit,rebuild}=p.context,started=Date.now()
 let best=null
 for(const v of variants){
  if(best&&Date.now()-started>10000)break
  const path=routeSearch(p.item,v.goals,v.need,p.locked,priceMap,limit,rebuild).paths[0]
  if(path&&(!best||compareExpected(path,best.path)<0))best={path,v}
 }
 const chosen=best?.v||variants[0]
 return {...p,goals:chosen.goals,need:chosen.need,statLabel:chosen.label}
}
function affixResults(p){
 const {item,goals,need,locked,context,divine}=p
 const result=routeSearch(item,goals,need,locked,context.priceMap,context.limit,context.rebuild)
 let known=null
 if(!context.enabled&&!context.priced&&divine>0&&(!context.canRestart||context.rebuildActual!=null)){
  progress('正在比較已有行情的路線…')
  known=routeSearch(item,goals,need,locked,context.actual,Infinity,context.rebuildActual)
 }
 return {result,known}
}
// 手動估價優先，其餘依掛單估價的分類套用。
function graphSalvage(graph,manual,valuer){
 const result={...manual}
 if(valuer)graph.states.forEach((state,s)=>{
  const price=state.item?valuer(state.item):null
  if(price==null)return
  const key=repairSalvageKey(graph,s)
  if(!Object.hasOwn(manual,key))result[key]=price
 })
 return result
}
function repairResults(p){
 const plan=instillGoalPlan(p.item,p.goals,p.need,p.context.actual)
 if(!plan)return repairAffixes(p)
 // 補救策略只涵蓋詞綴；達標後再滴注一次，費用與策略無關。
 if(!plan.usable)return {solutions:[],hasGraphs:true,missing:plan.missing}
 if(achieved(p.item,plan.affixes,plan.withNeed))return {solutions:[],hasGraphs:false,missing:[]}
 const result=repairAffixes({...p,goals:plan.affixes,need:plan.withNeed})
 if(plan.done)return result
 return {...result,solutions:result.solutions.map(r=>addInstillCost(r,plan))}
}
function repairAffixes(p){
 const {item,goals,need,locked,context,divine,explicit,salvage={}}=p,valuer=marketValuer(p.valuations)
 const keep=!context.canRestart,fee=context.rebuildActual
 progress('正在建立補救狀態…')
 const specialized=!keep&&need===3&&repairGraph(item,goals,context.actual)
 const graphs=[specialized].filter(Boolean),solutions=[]
 let search=null
 if(!specialized||explicit){
  const graph=genericRepairGraph(item,goals,need,context.actual,REPAIR_STATE_CAP,locked,true)
  if(graph){
   const hasSale=Object.keys(salvage).length||valuer
   const sale=!hasSale?()=>0:s=>salvage[repairSalvageKey(graph,s)]??(s<0||!valuer?0:valuer(graph.states[s].item)??0)
   search=exploreRepair(graph,goals,{fee,sale,...(keep?{exit:1000*divine}:{}),
    progress:(done,limit)=>progress('正在搜尋補救策略… 已展開 '+done+' / 最多 '+limit+' 個狀態')})
   const {upper,estimate,converged,expanded}=search
   graphs.push({states:graph.states,generic:true,stateLimit:REPAIR_STATE_CAP,missing:[...graph.missing],truncated:graph.truncated,
    search:{upper,estimate,converged,expanded}})
   // 未收斂時保留原本的廣度搜尋一併比較，結果不會差於舊方法。
   if(!search.converged&&!specialized){
    progress('正在以廣度搜尋複核…')
    graphs.push(genericRepairGraph(item,goals,need,context.actual,1200,locked))
   }
  }
 }
 progress('正在比較補救及換底成本…')
 if(keep){
  const best=graphs.flatMap(graph=>[9,15].map(h=>{const r=solveKeepRepair(graph,h);return r&&{...r,graph}})).filter(Boolean)
   .sort((a,b)=>Math.abs(a.p-b.p)>1e-4?b.p-a.p:a.expected-b.expected)[0]
  if(best)solutions.push(best)
 }else{
  const sales=graphs.map(graph=>graphSalvage(graph,salvage,valuer))
  for(const bias of [0,0.01,0.1]){
   const run=(graph,index,horizon)=>{const r=solveRepair(graph,fee,bias*divine,horizon,sales[index]);return r&&{...r,graph}}
   const total=r=>r.expected+r.penalty*r.swaps
   const candidates=graphs.map((graph,index)=>run(graph,index,graph.generic?9:7)).filter(Boolean).sort((a,b)=>total(a)-total(b))
   let r=candidates[0]
   // 每輪步數不足以反映較長的補救時，改採較長上限。
   if(r?.graph.generic){
    const longer=run(r.graph,graphs.indexOf(r.graph),15)
    if(longer&&total(longer)<total(r)*.999)r=longer
   }
   if(r&&(!solutions.length||r.swaps<solutions.at(-1).swaps-1e-6))solutions.push(r)
  }
  // 最低支出的方案若需要過多操作，提高換底代價另找次數較少的方案。
  const most=context.maxOperations??Infinity
  if(solutions.length&&solutions.every(r=>r.operations>most))for(const bias of [1,10,100,1000]){
   const r=graphs.map((graph,index)=>{const r=solveRepair(graph,fee,bias*divine,graph.generic?15:7,sales[index]);return r&&{...r,graph}})
    .filter(r=>r&&r.operations<=most).sort((a,b)=>a.expected-b.expected)[0]
   if(r){solutions.push(r);break}
  }
  const practical=solutions.filter(r=>r.operations<=most)
  if(practical.length)solutions.splice(0,solutions.length,...practical)
 }
 // 掛單估價高到可反覆轉售獲利時沒有有限解，改以手動估價重算並標示。
 if(!solutions.length&&graphs.length&&valuer)return {...repairAffixes({...p,valuations:null}),valuationIgnored:true}
 // Only return decisions actually reachable in the chosen finite policy.
 const compact=solutions.map(r=>{
  const layers=Array.from({length:r.horizon+1},()=>[])
  for(const {h,s} of r.flow)layers[h][s]=r.layers[h][s]
  const shown=new Set([0,...r.flow.flatMap(({s,a})=>[s,...a.edges.map(([to])=>to)])])
  const graph={...r.graph,states:r.graph.states.map((state,s)=>shown.has(s)?{label:state.label}:null)}
  const {flow,...rest}=r
  return {...rest,layers,graph,stages:repairStageUsage(flow,r.horizon)}
 })
 return {solutions:compact,hasGraphs:graphs.length>0,missing:[...new Set(graphs.flatMap(g=>g.missing))]}
}
function swapResults(p){
 const {item,goals,need,locked,context,sources,currentSale,instill}=p,valuer=marketValuer(p.valuations)
 return compareSwap({item,goals,need,locked,prices:context.actual,sources,currentSale,instill,progress,maxOperations:context.maxOperations,
  sale:valuer&&(other=>valuer(other)??0)})
}
onmessage=({data:p})=>{
 try{
  let result
  if(p.kind==='route')result=mixedResults(p)
  else if(p.kind==='guide'){
   const picked=p.goals.some(g=>g.stat)
   if(picked){
    // 已達標或找不到組合時，只分析其餘詞綴目標。
    const next=p.done?{...p,statReason:''}:resolveStats(p)
    if(next.statReason!=null){next.goals=p.goals.filter(g=>!g.stat);next.need=next.goals.length}
    p=next
   }
   const {item,locked,context,restart,grade,done}=p,instill=instillGoalPlan(item,p.goals,p.need,context.priceMap)
   const goals=instill?instill.affixes:p.goals,need=instill?Math.max(1,instill.withNeed):p.need
   progress('正在分析合法工藝…')
   const advanced=advancedPlan(item,goals,need,locked,context.priceMap,context.limit,restart,grade,context.rebuild)
   for(const route of advanced.routes)if(route.target)route.targetIndex=item.mods.indexOf(route.target)
   const search=done?{}:p.statReason?{result:{paths:[],missing:[],truncated:false,expanded:0,reason:p.statReason},known:null}:mixedResults(p)
   result={advanced,...search,...(picked?{goals:p.goals,need:p.need,statLabel:p.statLabel,statReason:p.statReason}:{})}
  }else if(p.kind==='budget'){
   result=routeBudgetMetrics(p.path,p.prices,p.divine,p.rebuild,p.canRestart,p.limit)
  }else if(p.kind==='repairBudget'){
   result=repairBudgetMetrics(p.policy,p.divine,p.limit)
   if(p.profit&&!result.reason)result={...result,profit:repairProfit(p.policy,p.divine,p.profit)}
  }else if(['purchase','repair','swap'].includes(p.kind)){
   const q=resolveStats(p.query||p)
   if(q.statReason)result={statReason:q.statReason}
   else result={...(p.kind==='purchase'?comparePurchases({...q,sale:marketValuer(q.valuations),progress}):p.kind==='repair'?repairResults(q):swapResults(q)),statLabel:q.statLabel}
  }else if(p.kind==='legacy'){
   result=compareRoutes(p.item,p.goals,p.need,p.locked,p.table,p.context.limit,p.restart,p.preference,Math.random,p.grade,p.context.rebuildActual)
  }else if(p.kind==='batch'){
   let hits=0
   for(let n=0;n<10000;n++)if(achieved(roll(p.item,p.action,p.options),p.goals,p.need))hits++
   result={hits}
  }else throw Error('未知規劃工作')
  postMessage({result})
 }catch(error){postMessage({error:error.message||String(error)})}
}
