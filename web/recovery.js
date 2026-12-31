'use strict'
// A round ends in success (-2) or replacement (-1). Only ordinary, unlocked starting bases.
function repairGraph(start,goals,prices){
 const families=allFamilies(start)
 const wanted=goals.map(g=>({g,f:families.find(f=>f.key===g.key)}))
 const blood=wanted.find(x=>x.f?.blood)
 const targets=wanted.filter(x=>x.f&&!x.f.abyss&&!x.f.essenceOnly)
 if(start.block||start.rarity!==0||start.mods.length||rareCap(start)!==3||start.level<65||!blood||targets.length!==2||
    goals.length!==3||targets[0].f.id===targets[1].f.id)return null
 const states=[],seen=new Map(),missing=new Set(),cache=new Map()
 let truncated=false
 const key=m=>m.id+(m.hit?'✓':'')+(m.crafted?'*':'')+(m.desecrated?'~':'')
 const ids=mods=>mods.map(key).sort().join(',')
 const suffix=m=>m.side==='suffix',suffixLimit=Math.max(2,targets.filter(x=>x.f.side==='suffix').length+1)
 function intern(rarity,mods){
  if(mods.filter(suffix).length>suffixLimit||mods.length>3&&mods.filter(m=>m.hit).length<2)return -1
  const id=rarity+':'+ids(mods)
  if(!seen.has(id)){
   if(states.length>=15000){truncated=true;return -1}
   seen.set(id,states.length)
   states.push({item:{...start,rarity,mods},actions:[],label:rarities[rarity]+' · '+(mods.map(m=>m.text).join('、')||'空白')})
  }
  return seen.get(id)
 }
 intern(0,[])
 function rolls(i,a,grade,side){
  const tag=[ids(i.mods),a,grade,side].join('/')
  if(cache.has(tag))return cache.get(tag)
  const eligible=pool(i,a<2?1:3,floorFor(a,grade))
  const rows=side?normalize(eligible.filter(r=>r.f.side===side)):eligible
  const result=new Map()
  for(const {f,t,p} of rows){
   const goal=targets.find(x=>x.f.key===f.key)?.g
   const chance=goal?targetChance([{f,t,p:1}],goal):0
   for(const hit of [false,true]){
    const prob=p*(hit?chance:1-chance)
    if(!prob)continue
    const m={id:f.id,key:f.key,side:f.side,hit,text:f.title+(goal?hit?'達標':'未達標':'')}
    const old=result.get(key(m))
    if(old)old.p+=prob
    else result.set(key(m),{m,p:prob})
   }
  }
  const out=[...result.values()]
  cache.set(tag,out)
  return out
 }
 for(const state of states){
  const i=state.item,mods=i.mods,good=mods.filter(m=>m.hit).length
  function offer(items,build){
   const absent=items.filter(n=>!priceOf(prices,n))
   if(absent.length){absent.forEach(n=>missing.add(n));return}
   const edges=new Map()
   build((to,p)=>{if(p>0)edges.set(to,(edges.get(to)||0)+p)})
   if(!edges.size)return
   if(Math.abs([...edges.values()].reduce((a,b)=>a+b,0)-1)>1e-7)throw Error('補救分支機率異常')
   state.actions.push({items,cost:items.reduce((v,n)=>v+priceOf(prices,n),0),edges:[...edges]})
  }
  const temp=mods.find(m=>suffix(m)&&!m.hit&&!m.crafted&&!m.desecrated)
  if(i.rarity===2&&good===2&&temp){
   for(const mark of bloodMarks(i,temp,blood.f)){
    const next=forgePreparation(i,[mark])
    if(next)offer([forgeMaterial(i,mark)],add=>{
     const p=targetChance(forgePool(next,mark),blood.g)
     add(-2,p);add(-1,1-p)
    })
   }
   continue
  }
  if(i.rarity===2&&good===1&&temp&&supportsReveal(i)){
   const target=targets.find(x=>!mods.some(m=>m.hit&&m.id===x.f.id)),side=target.f.side
   if(count(i,side)<rareCap(i)&&!mods.some(m=>m.id===target.f.id))for(const ancient of [false,true]){
    const items=[...(count(i,opposite(side))===rareCap(i)?[]:[omen(side,'死靈術')]),boneFor(i,ancient)]
    offer(items,add=>{
     const p=revealChance(ribPool(i,side,ancient),target.g)
     const m={...target.f,hit:true,desecrated:true,text:target.f.title+'達標'}
     add(intern(2,[...mods,m]),p);add(-1,1-p)
    })
   }
  }
  for(const a of actions(i).filter(a=>a<=3)){
   for(const side of a<2?[null]:[null,'prefix','suffix'])for(let grade=0;grade<3;grade++){
    const items=[...(side?[omen(side,a===2?'加冕':'提升')]:[]),grades[grade]+coins[a]]
    offer(items,add=>{
     for(const {m,p} of rolls(i,a,grade,side))add(intern(a<2?1:2,[...mods,m]),p)
    })
   }
  }
  // Only guaranteed threshold hits. A crafted affix does not grant a natural tier.
  if(i.rarity>0&&!mods.some(m=>m.crafted))for(const {f,g} of targets){
   if(g.tier||mods.some(m=>m.id===f.id))continue
   for(const rule of essenceRulesFor(i).filter(r=>r.family===f.id&&essenceFamily(i,r)?.key===f.key&&r.range[0]>=g.min)){
    for(const side of rule.mode==='upgrade'?[null]:[null,'prefix','suffix']){
     const analysis=essenceAnalysis(i,rule.id,side)
     if(!analysis.legal)continue
     const items=side?[crystalOmens[side],rule.name]:[rule.name]
     offer(items,add=>{
      const options=analysis.removals.length?analysis.removals:[null]
      for(const old of options){
       const m={id:f.id,key:f.key,hit:true,side:f.side,crafted:true,text:f.title+'達標（精髓）'}
       add(intern(2,[...mods.filter(x=>x!==old),m]),1/options.length)
      }
     })
    }
   }
  }
  if(i.rarity===0||mods.length<2)continue
  for(const side of [null,'prefix','suffix']){
   const remove=removableMods(i,side)
   if(!remove.length)continue
   offer(side?[omen(side,'廢止'),'無效石']:['無效石'],add=>{
    for(const m of remove)add(intern(i.rarity,mods.filter(x=>x!==m)),1/remove.length)
   })
   if(i.rarity!==2)continue
   for(let grade=0;grade<3;grade++){
    offer([...(side?[omen(side,'抺除')]:[]),grades[grade]+coins[5]],add=>{
     for(const old of remove){
      const reduced={...i,mods:mods.filter(x=>x!==old)}
      for(const {m,p} of rolls(reduced,3,grade,null))add(intern(2,[...reduced.mods,m]),p/remove.length)
     }
    })
   }
  }
 }
 return {states,missing:[...missing],truncated}
}

// Minimize (round expense + replacement fee) / success probability.
// The initial base is already owned. A penalty only ranks lower-effort alternatives.
function repairSalvageKey(graph,index){
 const kind=graph.generic?'generic':'specialized'
 if(index===-1)return kind+'|unidentified'
 const {item,label}=graph.states[index]
 if(!item)return kind+'|'+index+'|'+label
 const mods=item.mods.map(m=>[m.key||m.id,m.side,m.tier,m.values||[m.value],!!m.fractured,!!m.crafted,!!m.desecrated,!!m.hit,!!m.failedReveal,!!m.forgemark,m.text]).map(m=>JSON.stringify(m)).sort()
 return kind+'|'+JSON.stringify([item.base,item.level,item.rarity,item.quality||null,mods])
}
function solveRepair(graph,fee,penalty=0,horizon=7,salvage={}){
 if(!graph||!Number.isFinite(fee)||fee<0||!Number.isFinite(penalty)||penalty<0)return null
 const {states}=graph,n=states.length
 const keys=states.map((_,index)=>repairSalvageKey(graph,index)),unknownKey=repairSalvageKey(graph,-1)
 const estimate=key=>Object.hasOwn(salvage,key)&&Number.isFinite(salvage[key])&&salvage[key]>=0?salvage[key]:null
 const estimates=keys.map(estimate),unknown=estimate(unknownKey)
 const sale=to=>to===-1?unknown:estimates[to]
 const layers=Array.from({length:horizon+1},()=>new Array(n))
 function optimize(value){
  for(let h=1;h<=horizon;h++){
   for(let s=0;s<n;s++){
    let best=null,score=s===0?Infinity:-(sale(s)??0)
    for(const a of states[s].actions){
     let cost=a.cost,p=0,credit=0
     for(const [to,w] of a.edges){
      if(to===-2){p+=w;continue}
      const child=to>=0&&layers[h-1][to]
      if(child){cost+=w*child.cost;p+=w*child.p;credit+=w*child.credit}
      else credit+=w*(sale(to)??0)
     }
     const v=cost-credit-value*p
     if(v<score){best={a,p,cost,credit};score=v}
    }
    layers[h][s]=best
   }
  }
  return layers[horizon][0]
 }
 let value=1,root,converged=false
 for(let k=0;k<50;k++){
  root=optimize(value)
  if(!root?.p){value=Math.max(1,Math.abs(value)*10);continue}
  const v=(root.cost-root.credit+fee+penalty)/root.p
  if(Math.abs(v-value)<1e-9*Math.max(Math.abs(v),1)){converged=true;break}
  value=v
 }
 if(!converged)return null
 const usage=new Map(),flow=[],terminal=new Map()
 let mass=new Map([[0,1/root.p]]),operations=0,recovered=0
 for(let h=horizon;h>0;h--){
  const next=new Map()
  for(const [s,visits] of mass){
   const choice=layers[h][s]
   if(!choice)continue
   const {a}=choice
   flow.push({s,h,visits,a})
   operations+=visits
   if(a.items.some(n=>/無效石|混沌石/.test(n)))recovered+=visits
   for(const name of a.items)usage.set(name,(usage.get(name)||0)+visits)
   for(const [to,p] of a.edges){
    if(to===-2)continue
    if(to>=0&&layers[h-1][to]){next.set(to,(next.get(to)||0)+p*visits);continue}
    terminal.set(to,(terminal.get(to)||0)+p*visits)
   }
  }
  mass=next
 }
 const swaps=(1-root.p)/root.p
 const terminals=[...terminal].map(([to,count])=>({
  to,key:to===-1?unknownKey:keys[to],label:to===-1?'未辨識失敗結果／超出搜尋範圍':states[to].label,count,estimate:sale(to)
 })).sort((a,b)=>b.count-a.count)
 const saleExpected=terminals.reduce((sum,t)=>sum+(t.estimate??0)*t.count,0)
 const valued=terminals.filter(t=>t.estimate!=null).reduce((sum,t)=>sum+t.count,0)
 const craftCost=root.cost/root.p,rebuildCost=fee*swaps,gross=craftCost+rebuildCost
 return {fee,penalty,swaps,operations,recovered,usage:[...usage],flow,layers,horizon,p:root.p,expected:gross-saleExpected,
  gross,craftCost,rebuildCost,saleExpected,coverage:swaps>0?Math.min(1,valued/swaps):1,terminals}
}
// Bounded contingent policy for arbitrary goals. Every ordinary roll/removal branch is retained
// until the state budget is exhausted; a truncated state becomes the explicit replacement exit.
// lazy 時只建立狀態，由 repair-search.js 決定展開順序，stateLimit 為狀態保存上限。
function genericRepairGraph(start,goals,need,prices,stateLimit=1200,locked=[],lazy=false){
 if(start.block||!goals.length||achieved(start,goals,need))return null
 const states=[],seen=new Map(),missing=new Set(),queue=searchHeap(true)
 let truncated=false
 const families=goalFamilies(start),familyOf=g=>families.find(f=>f.key===g.key),goalIds=new Set(goals.map(g=>familyOf(g)?.id))
 const runes=typeof plannedRunes==='function'?plannedRunes(start,goals):[]
 const hitCount=i=>goals.filter(g=>matches(i,g)).length
 // 補救搜尋合併非目標詞的階級，只保留它是否會先被削切之兆選中。
 const goalLevel=lazy?Math.min(...goals.flatMap(g=>(familyOf(g)?.tiers||[]).filter(t=>!g.tier||t.displayTier<=g.tier).map(t=>t.ilvlReq))):0
 const junkTier=m=>!lazy||m.req==null||goals.some(g=>g.key===m.key)?m.tier:m.req<goalLevel?'low':'high'
 const modKey=m=>JSON.stringify([m.id,m.key,m.side,goals.filter(g=>matches({mods:[m]},g)).map(g=>g.key),!!m.crafted,!!m.fractured,!!m.desecrated,!!m.failedReveal,m.revealRetry,m.forgemark,junkTier(m),goals.some(g=>g.key===m.key)?m.value:null,!!m.abyssMark,locked.indexOf(m.original||m)])
 const stateKey=item=>item.rarity+'|'+socketKey(item)+'|'+JSON.stringify(qualityState(item))+'|'+item.mods.map(modKey).sort().join('|')
 function intern(item){
  if(achieved(item,goals,need))return -2
  const key=stateKey(item)
  if(seen.has(key))return seen.get(key)
  if(states.length>=stateLimit){truncated=true;return -1}
  const n=states.length
  seen.set(key,n);states.push({item,actions:[],get label(){return rarities[item.rarity]+(socketKey(item)!==socketKey(start)?' · 已鑲嵌符文':'')+' · '+(item.mods.map(m=>m.text||m.key).join('、')||'空白')}})
  if(!lazy)queue.push({n,remaining:need-hitCount(item),score:item.mods.length})
  return n
 }
 // 血鍛只能靠標記取得，而有破裂詞綴的裝備不能再標記。扣掉做不到的血鍛後仍達不到需要的數量，就不必再展開。
 const bloodGoals=goals.filter(g=>familyOf(g)?.blood)
 const hopeless=item=>bloodGoals.length>0&&item.mods.some(m=>m.fractured)&&goals.length-bloodGoals.filter(g=>!matches(item,g)).length<need
 intern(start)
 function targetMod(f,t,hit,g,extra={}){
  const [lo,hi]=ranges(t)[0]||[0,0]
  const value=hit?Math.max(lo,g.min):lo
  return {id:f.id,key:f.key,side:f.side,value,tier:t.displayTier,...(lazy?{req:t.ilvlReq}:{}),blood:!!f.blood,text:f.title+(g?hit?'（達標）':'（未達標）':''),...extra}
 }
 function rolled(item,rows,rarity,emit,extra={}){
  // Process target results first so a useful continuation survives a small state budget.
  const ordered=[...rows].sort((a,b)=>Number(goals.some(g=>g.key===b.f?.key))-Number(goals.some(g=>g.key===a.f?.key)))
  for(const row of ordered){
   const mods=item.mods.filter((m,n)=>n!==row.remove)
   if(!row.f){emit({...item,mods,rarity},row.p);continue}
   const {f,t}=row,g=goals.find(g=>g.key===f.key),p=g?targetChance([{f,t,p:1}],g):0
   for(const hit of [true,false]){
    const probability=row.p*(hit?p:1-p)
    if(probability>0)emit({...item,rarity,mods:[...mods,targetMod(f,t,hit,g,extra)]},probability)
   }
  }
 }
 function expand(n){
  const state=states[n]
  let i=state.item
  if(hopeless(i))return
  function offer(items,build,note){
   const absent=items.filter(n=>!priceOf(prices,n))
   if(absent.length){absent.forEach(n=>missing.add(n));return}
   const edges=new Map()
   let violatesLock=false,cut=0
   build((next,p)=>{if(p>0){
    if(next&&locked.some(m=>!next.mods.some(n=>n===m||n.original===m))){violatesLock=true;return}
    const to=next?intern(next):-1;edges.set(to,(edges.get(to)||0)+p)
    if(next&&to===-1)cut+=p
   }})
   if(violatesLock)return
   const total=[...edges.values()].reduce((a,b)=>a+b,0)
   if(!edges.size||Math.abs(total-1)>1e-7) return
   if(edges.size===1&&edges.has(seen.get(stateKey(i))))return
   state.actions.push({items,cost:items.reduce((sum,n)=>sum+priceOf(prices,n),0),edges:[...edges],...(cut?{cut}:{}),...(note?{note}:{})})
  }
  const failed=i.mods.find(m=>m.failedReveal)
  if(failed){
   const base={...i,mods:i.mods.filter(m=>m!==failed)}
   offer(cleanup,emit=>emit(base,1))
   if(failed.revealRetry){
    const {key,side,ancient,boosted,variant}=failed.revealRetry,g=goals.find(g=>g.key===key)
    const rows=ribPool(base,side,ancient,boosted,variant),row=rows.find(r=>targetChance([{...r,p:1}],g)>0)
    const p=row?revealChance(rows,g):0
    if(p)offer([echo],emit=>{
     emit({...base,mods:[...base.mods,targetMod(row.f,row.t,true,g,{desecrated:true})]},p)
     emit({...base,mods:[...base.mods,{...failed,revealRetry:null}]},1-p)
    })
   }
   // 未命中的揭露也可以先留著佔位置，繼續做其他詞綴。
   i={...i,mods:i.mods.map(m=>m===failed?{id:'blocker',key:'blocker',side:m.side,value:0,desecrated:true,text:'暫留的'+sideName[m.side]+'卡位詞'}:m)}
  }
  const pending=pendingForgeMarks(i)
  if(pending.length){
   const prepared=forgePreparation(i,pending,locked)
   if(prepared)offer([],emit=>{
    let leaves=0
    function branch(item,n,p){
     if(leaves>=256){truncated=true;emit(null,p);return}
     if(n===pending.length){leaves++;emit(item,p);return}
     const rows=forgeSequencePool(item,pending[n],pending.slice(n+1))
     if(!rows.length){emit(null,p);return}
     rolled(item,rows,item.rarity,(next,w)=>branch(next,n+1,p*w),{fractured:true})
    }
    branch(prepared,0,1)
   })
   for(const mod of i.mods.filter(m=>!m.forgemark))for(const mark of forgeMarks(i,mod)){
    const prepared=forgePreparation(i,[...pending,mark],locked)
    if(prepared&&forgeFeasible(prepared,[...pending,mark]))offer([forgeMaterial(i,mark)],emit=>emit(addForgeMark(i,mark,locked),1))
   }
   return
  }
  for(const id of runes){
   const option=socketOption(i,id)
   if(option)offer(option.items,emit=>emit(option.apply(i),1))
  }
  for(const kind of ['divine','sanctify']){
   const branches=numericGoalBranches(i,goals,kind,locked)
   if(branches.length)offer(kind==='divine'?['神聖石']:['聖化之兆','神聖石'],emit=>{
    for(const b of branches)emit(kind==='sanctify'&&!achieved(b.item,goals,need)?null:b.item,b.p)
   })
  }
  for(const prep of catalystPreparations(i,goals))offer(prep.items,emit=>emit(prep.next,1))
  if(qualityState(i).amount&&qualityState(i).tag)for(let grade=0;grade<3;grade++)for(const side of [null,'prefix','suffix']){
   const rows=catalystRows(i,grade,side)
   if(rows.length)offer([...(side?[omen(side,'提升')]:[]),'催化喜悅之兆',grades[grade]+coins[3]],emit=>rolled(setQuality(i,0),rows,i.rarity,emit))
  }
  for(const action of actions(i))for(let grade=0;grade<(action===4?1:3);grade++){
   const rows=outcomes(i,action,grade)
   for(const side of action<2?[null]:[null,'prefix','suffix']){
    const directedRows=side?normalize(rows.filter(r=>(action>=4?i.mods[r.remove]?.side:r.f?.side)===side)):rows
    if(!directedRows.length)continue
    const kind=['','','加冕','提升','廢止','抺除'][action]
    const items=[...(side?[omen(side,kind)]:[]),grades[grade]+coins[action]]
    offer(items,emit=>rolled(i,directedRows,action===0?1:action===2?2:i.rarity,emit))
   }
   if(priceOf(prices,homogenisingOmens[action])){
    const same=homogenisingRows(i,action,grade)
    if(same.length)offer([homogenisingOmens[action],grades[grade]+coins[action]],emit=>rolled(i,same,2,emit))
   }
   if(action===5){
    const lowest=whittlingOutcomes(i,grade)
    if(lowest.length)offer(['削切之兆',grades[grade]+coins[action]],emit=>rolled(i,lowest,i.rarity,emit))
   }
  }
  for(const g of goals.filter(g=>!matches(i,g)&&!g.tier))for(const rule of essenceRulesFor(i).filter(r=>!r.liquid&&supportedEssence(r)&&essenceFamily(i,r)?.key===g.key&&r.range[0]>=g.min)){
   for(const side of rule.mode==='upgrade'?[null]:[null,'prefix','suffix']){
    const analysis=essenceAnalysis(i,rule.id,side,locked)
    if(!analysis.legal||analysis.risk)continue
    const items=[...(side?[crystalOmens[side]]:[]),rule.name]
    offer(items,emit=>{
     for(const variant of analysis.variants||[analysis]){
      const count=variant.removals.length||1,share=1/(analysis.variants?.length||1)
      for(let n=0;n<count;n++)emit(applyEssence(i,variant.rule.id,side,locked,()=>(n+0.5)/count,true),share/count)
     }
    })
   }
  }
  const liquids=essenceRulesFor(i).filter(r=>r.liquid&&goals.some(g=>!matches(i,g)&&essenceFamily(i,r)?.key===g.key))
  for(const rule of liquids.filter((r,n)=>liquids.findIndex(x=>x.name===r.name)===n)){
   const branches=liquidGoalBranches(i,rule,goals,locked)
   if(branches.length)offer([rule.name],emit=>branches.forEach(b=>emit(b.next,b.p)))
  }
  const abyssRule=essenceRulesFor(i).find(abyssEssence)
  if(abyssRule&&goals.some(g=>!matches(i,g)&&!familyOf(g)?.blood))for(const side of [null,'prefix','suffix']){
   const a=essenceAnalysis(i,abyssRule.id,side,locked)
   if(a.legal&&!a.risk)offer([...(side?[crystalOmens[side]]:[]),abyssRule.name],emit=>a.branches.forEach(b=>emit(b.next,b.p)))
  }
  const fracture=fractureAnalysis(i)
  if(fracture.legal)offer(['破裂石'],emit=>{
   for(const mod of fracture.eligible)emit({...i,mods:i.mods.map(m=>m===mod?{...m,fractured:true,original:m}:m)},1/fracture.eligible.length)
  })
  for(const mod of i.mods)for(const mark of forgeMarks(i,mod)){
   const prepared=forgePreparation(i,[mark],locked),rows=prepared?forgePool(prepared,mark):[]
   if(!rows.some(r=>goals.some(g=>g.key===r.f.key&&!matches(i,g))))continue
   const chosen='「'+(mod.text||mod.key)+'」',risk='重鑄後的新詞會永久破裂，之後不能再用標記或破裂石。'
   offer([forgeMaterial(i,mark)],emit=>rolled(prepared,rows,i.rarity,emit,{fractured:true}),'選擇'+chosen+'施加標記，再到重鑄台重鑄。只有這一條會被換掉，'+risk)
   offer([forgeMaterial(i,mark)],emit=>emit(addForgeMark(i,mark,locked),1),'選擇'+chosen+'施加標記，先不要重鑄，接著再標記另一條。'+risk)
  }
  const revealed=i.mods.find(m=>m.desecrated)
  if(revealed&&!revealed.fractured)offer(cleanup,emit=>emit({...i,mods:i.mods.filter(m=>m!==revealed)},1))
  // 卡詞：先佔滿另一側，或先佔住同側最常出現的群組。
  if(!revealed&&supportsReveal(i)&&i.rarity===2){
   const open=new Set(goals.filter(g=>!matches(i,g)).map(familyOf).filter(f=>f&&!f.abyss&&!f.essenceOnly).map(f=>f.side))
   for(const side of open)for(const material of revealMaterials(i)){
    const other=opposite(side),filler=blockFill(i,other,false,goalIds),block=blockGroup(i,side,goalIds)
    if(filler)offer([omen(other,'死靈術'),material],emit=>emit(filler,1))
    if(block){
     const p=revealChance(block.rows,{key:block.f.key,min:-Infinity})
     offer([...(count(i,other)===rareCap(i,other)?[]:[omen(side,'死靈術')]),material],emit=>{
      emit({...i,mods:[...i.mods,block.mod]},p)
      emit({...i,mods:[...i.mods,{id:'blocker',key:'blocker',side,value:0,desecrated:true,text:'暫留的'+sideName[side]+'卡位詞'}]},1-p)
     })
    }
   }
  }
  if(!revealed&&supportsReveal(i)&&i.rarity===2)for(const g of goals.filter(g=>!matches(i,g))){
   const f=familyOf(g)
   if(!f||f.blood||f.essenceOnly)continue
   for(const ancient of [false,true])for(const material of revealMaterials(i,ancient))for(const side of [null,f.side])for(const variant of [null,...Object.keys(factionOmens).filter(n=>f.tiers.some(t=>t.tags?.includes(factionOmens[n])))]){
    if(variant&&!side)continue
    const branches=desecrationBranches(i,side,ancient,variant)
    if(!branches.length||branches.some(b=>!b.rows.length||locked.includes(b.removed)))continue
    if(!branches.some(b=>revealChance(b.rows,g)>0))continue
    const items=[...(side?[omen(side,'死靈術')]:[]),...(variant?[variant]:[]),material]
    offer(items,emit=>{
     for(const branch of branches){
      const p=revealChance(branch.rows,g)
      const row=branch.rows.find(r=>targetChance([{...r,p:1}],g)>0)
      if(p>0)emit({...branch.item,mods:[...branch.item.mods,targetMod(f,row.t,true,g,{desecrated:true})]},branch.p*p)
      if(p<1){
       // Misses are aggregated because the actual three-offer selection distribution is unknown.
       const wrong={id:'failedReveal',key:'failedReveal',side:side||branch.removed?.side||f.side,value:0,desecrated:true,failedReveal:true,revealRetry:{key:g.key,side:branch.side||side,ancient,boosted:!!branch.boosted,variant},text:'褻瀆未命中（可重骰或清除）'}
       emit({...branch.item,mods:[...branch.item.mods,wrong]},branch.p*(1-p))
      }
     }
    })
   }
  }
 }
 if(lazy)return {states,missing,get truncated(){return truncated},generic:true,stateLimit,expand,hopeless}
 while(queue.length)expand(queue.pop().n)
 return {states,missing:[...missing],truncated,generic:true,stateLimit}
}

// A keep-original policy never replaces the base. Within a finite horizon compare
// probability of success first, then total expected spend for equal probabilities.
function solveKeepRepair(graph,horizon=9){
 if(!graph)return null
 const {states}=graph,layers=Array.from({length:horizon+1},()=>new Array(states.length))
 for(let h=1;h<=horizon;h++)for(let s=0;s<states.length;s++){
  let best=null
  for(const a of states[s].actions){
   let p=0,cost=a.cost
   for(const [to,w] of a.edges){
    if(to===-2)p+=w
    const child=to>=0&&layers[h-1][to]
    if(child){p+=w*child.p;cost+=w*child.cost}
   }
   if(p>0&&(!best||p>best.p+1e-12||Math.abs(p-best.p)<=1e-12&&cost<best.cost))best={a,p,cost}
  }
  layers[h][s]=best
 }
 const root=layers[horizon][0]
 if(!root)return null
 const usage=new Map(),flow=[]
 let mass=new Map([[0,1]]),operations=0,recovered=0
 for(let h=horizon;h>0;h--){
  const next=new Map()
  for(const [s,visits] of mass){
   const decision=layers[h][s]
   if(!decision)continue
   const {a}=decision
   flow.push({s,h,visits,a});operations+=visits
   if(a.items.some(n=>/無效石|混沌石/.test(n)))recovered+=visits
   for(const name of a.items)usage.set(name,(usage.get(name)||0)+visits)
   for(const [to,p] of a.edges)if(to>=0)next.set(to,(next.get(to)||0)+visits*p)
  }
  mass=next
 }
 return {fee:0,penalty:0,swaps:0,operations,recovered,usage:[...usage],flow,layers,horizon,p:root.p,expected:root.cost,keep:true}
}

// 滴注、鑲嵌與汙染只在詞綴達標後支付：換底策略每件一次，保留原裝備則按達標率計。
// 汙染沒中時整件重做，因此換底策略的所有支出除以成功率。
function addInstillCost(r,plan){
 const hit=plan.recipe.p??1,times=r.keep?1:1/hit,share=(r.keep?r.p:1)*times,extra=plan.recipe.cost*share
 const usage=new Map((r.usage||[]).map(([name,count])=>[name,count*times]))
 for(const name of plan.recipe.items)usage.set(name,(usage.get(name)||0)+share)
 const scaled=hit<1&&!r.keep?Object.fromEntries(['expected','gross','craftCost','rebuildCost','saleExpected','operations','recovered'].filter(k=>Number.isFinite(r[k])).map(k=>[k,r[k]*times])):{}
 const next={...r,...scaled,...(hit<1&&!r.keep?{swaps:(r.swaps+1)*times-1}:{}),...(hit<1&&r.keep?{p:r.p*hit}:{})}
 const rebuild=hit<1&&!r.keep?(times-1)*(r.fee||0):0
 return {...next,usage:[...usage],expected:next.expected+extra+rebuild,...(r.keep?{}:{gross:next.gross+extra+rebuild,craftCost:next.craftCost+extra,...(rebuild?{rebuildCost:next.rebuildCost+rebuild}:{})}),
  instill:{name:plan.name||plan.goal.instill,items:plan.recipe.items,cost:plan.recipe.cost,p:hit}}
}

// Visits are per successful item for restart policies and per attempt for
// keep-original policies. Retain that scale when grouping by step in a round.
function repairStageUsage(flow,horizon){
 const stages=new Map()
 for(const {h,visits,a} of flow){
  const step=horizon-h+1
  if(!stages.has(step))stages.set(step,{step,visits:0,cost:0,usage:new Map()})
  const stage=stages.get(step)
  stage.visits+=visits
  stage.cost+=visits*a.cost
  for(const name of a.items)stage.usage.set(name,(stage.usage.get(name)||0)+visits)
 }
 return [...stages.values()].map(stage=>({...stage,usage:[...stage.usage]}))
}

// Aggregate arrivals to each (state, spend) during one round through the chosen
// policy. A failed round includes the rebuild fee only when this policy restarts.
// sale(to) 為失敗品的淨售價，未提供時維持毛支出。
function repairRoundCosts(policy,sale=null){
 // 金額組合過多時，以平均花費的兩萬分之一為單位合併，誤差遠小於估計本身。
 return roundCosts(policy,sale,1e-6)||roundCosts(policy,sale,Math.max(1e-6,Math.abs(policy.expected||0)/2e4))
}
function roundCosts(policy,sale,unit){
 const success=new Map(),failure=new Map()
 const add=(map,key,p)=>map.set(key,(map.get(key)||0)+p)
 let arrivals=new Map([[0,new Map([[0,1]])]]),expanded=0
 for(let h=policy.horizon;h>0&&arrivals.size;h--){
  const next=new Map()
  for(const [state,spending] of arrivals){
   const action=policy.layers[h][state]?.a
   if(!action||!Number.isFinite(action.cost)||action.cost<0)return null
   for(const [spent,mass] of spending){
    // 相同材料以不同順序相加會有極小誤差，先取整再合併。
    const cost=Math.round((spent+action.cost)/unit)*unit
    for(const [to,p] of action.edges){
     if(!(p>0)||mass===0)continue
     if(++expanded>400000||!Number.isFinite(cost))return null
     const weight=mass*p
     if(to===-2)add(success,cost,weight)
     else if(to>=0&&policy.layers[h-1][to]){
      if(!next.has(to))next.set(to,new Map())
      add(next.get(to),cost,weight)
     }else add(failure,cost+(policy.keep?0:policy.fee)-(sale?.(to)??0),weight)
    }
   }
  }
  arrivals=next
 }
 const total=map=>[...map.values()].reduce((sum,p)=>sum+p,0)
 if(Math.abs(total(success)-policy.p)>1e-8||Math.abs(total(success)+total(failure)-1)>1e-8)return null
 return {success:[...success].sort(([a],[b])=>a-b),failure:[...failure].sort(([a],[b])=>a-b)}
}

function repairBudgetMetrics(policy,divine,limit){
 if(!policy?.p||!(divine>0&&Number.isFinite(divine)))return {reason:'缺少補救方案或神聖石匯率'}
 const costs=repairRoundCosts(policy)
 if(!costs)return {reason:'補救結果展開超過計算範圍，無法估計達標預算'}
 const spread=repairCostDistribution(policy,costs,divine)
 if(spread.reason)return spread
 return {quantiles:[.5,.9,.95].map(spread.quantile),within:Number.isFinite(limit)?spread.chance(limit):null,
  ...(spread.samples?{samples:spread.samples}:{})}
}

// 達標總支出的分布。chance(金額) 為支出不超過該金額且達標的機率，quantile(q) 以 D 表示。
function repairCostDistribution(policy,costs,divine){
 const toDivine=cost=>Math.ceil(cost/divine*10000-1e-9)/10000
 const keeps=policy.keep||!costs.failure.length
 const failCost=costs.failure[0]?.[0]
 if(keeps)return {
  quantile:q=>{
   let mass=0
   const entry=costs.success.find(([,p])=>(mass+=p)+1e-12>=q)
   return entry?toDivine(entry[0]):null
  },
  chance:limit=>costs.success.reduce((sum,[cost,p])=>sum+(cost<=limit+1e-9?p:0),0)
 }
 // 失敗品售價高於該輪支出時，每輪淨支出為負，累計金額不隨次數遞增，改用抽樣。
 if(costs.failure.length===1&&failCost>=0){
  function chance(budget){
   return Math.min(1,costs.success.reduce((sum,[cost,p])=>{
    if(cost>budget+1e-9)return sum
    if(failCost===0)return sum+p/policy.p
    const attempts=1+Math.floor((budget-cost+1e-9)/failCost)
    return sum+(p/policy.p)*-Math.expm1(attempts*Math.log1p(-policy.p))
   },0))
  }
  return {chance,quantile:q=>{
   let low=-1,high=Math.max(1,Math.ceil(costs.success.at(-1)[0]/divine*10000))
   while(high<=1e10&&chance(high*divine/10000)+1e-12<q)high*=2
   if(high>1e10)return null
   while(high-low>1){
    const mid=Math.floor((low+high)/2)
    if(chance(mid*divine/10000)+1e-12>=q)high=mid
    else low=mid
   }
   return high/10000
  }}
 }

 // Sample complete runs using the exact round outcomes. A geometric draw
 // gives the number of failed rounds before success. No stall or over-budget
 // sample is discarded, including on policies with very low success rates.
 const samples=8192
 let seed=789521
 function random(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return (seed+.5)/2**32
 }
 function sampler(rows){
  let total=0
  const cumulative=rows.map(([,p])=>total+=p)
  return ()=>{
   const x=random()*total
   let lo=0,hi=cumulative.length-1
   while(lo<hi){
    const mid=(lo+hi)>>>1
    if(x<cumulative[mid])hi=mid
    else lo=mid+1
   }
   return rows[lo][0]
  }
 }
 const success=sampler(costs.success),fail=sampler(costs.failure)
 const logFailure=Math.log1p(-policy.p),observed=[]
 let draws=0
 for(let n=0;n<samples;n++){
  const count=Math.floor(Math.log(random())/logFailure)
  draws+=count
  if(draws>60000000)return {reason:'重試抽樣超過計算上限，無法估計達標預算'}
  let amount=success()
  for(let k=0;k<count;k++)amount+=fail()
  observed.push(amount)
 }
 observed.sort((a,b)=>a-b)
 return {
  samples,quantile:q=>toDivine(observed[Math.ceil(samples*q)-1]),
  chance:limit=>observed.filter(amount=>amount<=limit+1e-9).length/samples
 }
}
