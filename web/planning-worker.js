'use strict'
importScripts('data.js','bases.js','socketables.js','engine.js','socket-crafting.js','planner.js','abyss.js','advanced.js','mixed.js','recovery.js')
initPools()
const progress=message=>postMessage({progress:message})
function mixedResults(p){
 const {item,goals,need,locked,context,divine}=p
 const result=routeSearch(item,goals,need,locked,context.priceMap,context.limit,context.rebuild)
 let known=null
 if(!context.enabled&&!context.priced&&divine>0&&(!context.canRestart||context.rebuildActual!=null)){
  progress('正在比較已有行情的路線…')
  known=routeSearch(item,goals,need,locked,context.actual,Infinity,context.rebuildActual)
 }
 return {result,known}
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
 const {item,goals,need,locked,context,divine,explicit,salvage}=p
 const keep=!context.canRestart
 progress('正在建立補救狀態…')
 const specialized=!keep&&need===3&&repairGraph(item,goals,context.actual)
 const generic=(!specialized||explicit)?genericRepairGraph(item,goals,need,context.actual,1200,locked):null
 const graphs=[specialized,generic].filter(Boolean),solutions=[]
 progress('正在比較補救及換底成本…')
 if(keep){const r=solveKeepRepair(generic);if(r)solutions.push({...r,graph:generic})}
 else for(const bias of [0,0.01,0.1]){
  const candidates=graphs.map(graph=>{
   const r=solveRepair(graph,context.rebuildActual,bias*divine,graph.generic?9:7,salvage)
   return r&&{...r,graph}
  }).filter(Boolean).sort((a,b)=>(a.expected+a.penalty*a.swaps)-(b.expected+b.penalty*b.swaps))
  const r=candidates[0]
  if(r&&(!solutions.length||r.swaps<solutions.at(-1).swaps-1e-6))solutions.push(r)
 }
 // Only return decisions actually reachable in the chosen finite policy.
 const compact=solutions.map(r=>{
  const layers=Array.from({length:r.horizon+1},()=>[])
  for(const {h,s} of r.flow)layers[h][s]=r.layers[h][s]
  const graph={...r.graph,states:r.graph.states.map(state=>({label:state.label}))}
  const {flow,...rest}=r
  return {...rest,layers,graph,stages:repairStageUsage(flow,r.horizon)}
 })
 return {solutions:compact,hasGraphs:graphs.length>0,missing:[...new Set(graphs.flatMap(g=>g.missing))]}
}
onmessage=({data:p})=>{
 try{
  let result
  if(p.kind==='route')result=mixedResults(p)
  else if(p.kind==='guide'){
   const {item,locked,context,restart,grade,done}=p,instill=instillGoalPlan(item,p.goals,p.need,context.priceMap)
   const goals=instill?instill.affixes:p.goals,need=instill?Math.max(1,instill.withNeed):p.need
   progress('正在分析合法工藝…')
   const advanced=advancedPlan(item,goals,need,locked,context.priceMap,context.limit,restart,grade,context.rebuild)
   for(const route of advanced.routes)if(route.target)route.targetIndex=item.mods.indexOf(route.target)
   result={advanced,...(!done?mixedResults(p):{})}
  }else if(p.kind==='budget'){
   result=routeBudgetMetrics(p.path,p.prices,p.divine,p.rebuild,p.canRestart,p.limit)
  }else if(p.kind==='repairBudget')result=repairBudgetMetrics(p.policy,p.divine,p.limit)
  else if(p.kind==='repair')result=repairResults(p)
  else if(p.kind==='legacy'){
   result=compareRoutes(p.item,p.goals,p.need,p.locked,p.table,p.context.limit,p.restart,p.preference,Math.random,p.grade)
  }else if(p.kind==='batch'){
   let hits=0
   for(let n=0;n<10000;n++)if(achieved(roll(p.item,p.action,p.options),p.goals,p.need))hits++
   result={hits}
  }else throw Error('未知規劃工作')
  postMessage({result})
 }catch(error){postMessage({error:error.message||String(error)})}
}
