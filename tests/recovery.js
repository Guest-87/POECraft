'use strict'
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
for(const file of ['data','bases','engine','planner','abyss','advanced','mixed','recovery'])
 vm.runInThisContext(fs.readFileSync('web/'+file+'.js','utf8'))
initPools()
const close=(a,b,t=1e-8)=>assert(Math.abs(a-b)<t,a+' vs '+b)
// Two actions on a miss: abandon the base, or try a second operation.
const simple={states:[{actions:[{items:['A'],cost:2,edges:[[-2,.25],[1,.75]]}]},
 {actions:[{items:['B'],cost:4,edges:[[-2,.5],[-1,.5]]}]}]}
for(const fee of [0,1,3,7]){
 const result=solveRepair(simple,fee,0,2)
 close(result.expected,Math.min((2+.75*fee)/.25,(2+.75*4+.375*fee)/.625))
 close(result.expected,result.usage.reduce((n,[k,q])=>n+q*(k==='A'?2:4),0)+result.swaps*fee)
}
close(solveRepair(simple,3,0,1).expected,17)
assert.equal(solveRepair(simple,null),null)
assert.equal(solveRepair({states:[{actions:[]} ]},0),null)
const saleGraph={generic:true,states:[
 {label:'起點',actions:[{items:['A'],cost:2,edges:[[-2,.25],[1,.5],[-1,.25]]}]},
 {label:'可出售失敗品',actions:[]}
]}
const saleKey=repairSalvageKey(saleGraph,1)
const salePolicy=solveRepair(saleGraph,5,0,1,{[saleKey]:3})
close(salePolicy.gross,23)
close(salePolicy.craftCost,8)
close(salePolicy.rebuildCost,15)
close(salePolicy.saleExpected,6)
close(salePolicy.expected,17)
close(salePolicy.coverage,2/3)
close(salePolicy.terminals.reduce((sum,t)=>sum+t.count,0),salePolicy.swaps)
const knownUnknown=solveRepair(saleGraph,5,0,1,{[saleKey]:3,[repairSalvageKey(saleGraph,-1)]:0})
close(knownUnknown.coverage,1)
close(knownUnknown.expected,17)
const continueGraph={generic:true,states:[
 {label:'起點',actions:[{items:['A'],cost:2,edges:[[-2,.5],[1,.5]]}]},
 {label:'尚可補救',actions:[{items:['B'],cost:1,edges:[[-2,1]]}]}
]}
const continued=solveRepair(continueGraph,5,0,2,{[repairSalvageKey(continueGraph,1)]:.1})
close(continued.p,1)
close(continued.expected,2.5)
close(continued.saleExpected,0)
assert.equal(continued.terminals.length,0)
console.log('PASS per-terminal salvage, unknown coverage, and no credit during repair')
const base=create('鐵鍛脛甲',82)
const goals=['IncreasedLife','MovementVelocity','ImmuneToChill'].map((id,n)=>{
 const f=allFamilies(base).find(x=>x.id===id)
 return {key:f.key,title:f.title,min:[140,35,0][n],tier:n===2?0:1}
})
const {prices,D}=require('./recovery-prices.json')
assert.equal(repairGraph({...base,rarity:1},goals,prices),null)
const graph=repairGraph(base,goals,prices)
assert(graph.missing.includes('左旋加冕之兆'))
assert(!graph.states.some(s=>s.actions.some(a=>a.items.includes('左旋加冕之兆'))))
for(const state of graph.states)for(const a of state.actions){
 close(a.edges.reduce((n,e)=>n+e[1],0),1)
 if(a.items.includes('無效石'))for(const [to] of a.edges){
  assert(to>=0)
  assert.equal(graph.states[to].item.rarity,state.item.rarity)
  assert.equal(graph.states[to].item.mods.length,state.item.mods.length-1)
 }
 if(a.items.includes(forgeMaterials[4])){
  assert.equal(state.item.mods.filter(m=>m.hit).length,2)
  close(a.edges.find(e=>e[0]===-2)[1],1/3)
 }
}
const easy=goals.map((g,n)=>n===0?{...g,tier:0,min:100}:g)
const guaranteed=repairGraph(base,easy,{...prices,'高階肉體精髓':1})
const essenceActions=guaranteed.states.flatMap(s=>s.actions.filter(a=>a.items.includes('高階肉體精髓')))
assert(essenceActions.length>0)
assert(essenceActions.every(a=>a.edges.every(([to])=>to===-1||guaranteed.states[to].item.mods.some(m=>m.crafted&&m.hit))))
assert(!graph.states.some(s=>s.actions.some(a=>a.items.some(x=>x.includes('精髓')))))
const [free,paid,effort]=[solveRepair(graph,0),solveRepair(graph,D*.01),solveRepair(graph,0,D*.01)]
assert(free.swaps<4744.91&&paid.swaps<free.swaps&&paid.recovered>0)
close(paid.swaps,effort.swaps)
close(paid.expected,effort.expected+effort.swaps*D*.01)
const original=mixedSearch(base,goals,3,[],prices,Infinity,0).paths[0]
const baseline=original.p
assert(free.expected<original.expected)
close(original.expected/D,7.59107,.0001)
close(1/baseline-1,4744.91,.05)
for(const r of [free,paid,effort]){
 close(r.expected,r.usage.reduce((v,[name,q])=>v+prices[name]*q,0)+r.swaps*r.fee)
 console.log('D',r.expected/D,'swaps',r.swaps,'steps',r.operations,'removals',r.recovered)
}
// Independent fixed-seed Monte Carlo of state transitions including all failed rounds.
let seed=9051
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32)
let won=0,cost=0,steps=0,recovered=0,atBudget=0,costAtLastWin=0
const rounds=1000000
for(let n=0;n<rounds;n++){
 let s=0
 for(let h=paid.horizon;h&&s>=0;h--){
  const action=paid.layers[h][s]?.a
  if(!action)break
  steps++;cost+=action.cost
  if(action.items.some(x=>/無效石|混沌石/.test(x)))recovered++
  let x=random()
  s=(action.edges.find(e=>(x-=e[1])<=0)||action.edges.at(-1))[0]
 }
 if(s===-2){
  won++
  if(cost-costAtLastWin<=paid.gross)atBudget++
  costAtLastWin=cost
 }else cost+=paid.fee
}
for(const [obs,pred] of [[won/rounds,paid.p],[cost/won,paid.expected],[steps/won,paid.operations],[recovered/won,paid.recovered]]){
 close(obs/pred,1,.06)
}
console.log('PASS exhaustive, transition mass, real pools, reload accounting, Monte Carlo',won,rounds,cost/won/D,steps/won,recovered/won)

const generic=genericRepairGraph(base,[goals[1]],1,prices,150)
assert(generic.states.length&&generic.generic)
for(const state of generic.states)for(const action of state.actions)close(action.edges.reduce((n,e)=>n+e[1],0),1)
const policy=solveRepair(generic,0,0,5)
assert(policy&&policy.p>0&&Number.isFinite(policy.expected))
close(policy.expected,policy.usage.reduce((n,[name,qty])=>n+qty*prices[name],0))
console.log('PASS generic contingent policy with bounded states and complete modeled transition mass')

const keptPolicy=solveKeepRepair(simple,2)
close(keptPolicy.p,.625)
close(keptPolicy.expected,5)
assert.equal(keptPolicy.swaps,0)
console.log('PASS keep-original finite policy with explicit failure probability')

const budgets=repairBudgetMetrics(solveRepair(simple,3,0,1),1,7)
assert.deepEqual(budgets,{quantiles:[12,42,52],within:.4375})
assert.deepEqual(repairBudgetMetrics(keptPolicy,1,2),{quantiles:[6,null,null],within:.25})
assert.deepEqual(repairBudgetMetrics(salePolicy,1,9),repairBudgetMetrics(solveRepair(saleGraph,5,0,1),1,9))
const mixedPolicy={
 horizon:2,p:.5,fee:1,
 layers:[[],[null,{a:{cost:1,edges:[[-2,.5],[-1,.5]]}}],[
  {a:{cost:1,edges:[[-2,.25],[-1,.25],[1,.5]]}}
 ]]
}
assert.deepEqual(repairRoundCosts(mixedPolicy),{success:[[1,.25],[2,.25]],failure:[[2,.25],[3,.25]]})
const estimated=repairBudgetMetrics(mixedPolicy,1,4)
// At most one failed round fits. The success-only paths weigh 1/2.
// Following a 2-cost failure either success fits; after a 3-cost failure
// only the 1-cost success fits. Total 11/16.
close(estimated.within,11/16,.025)
assert.equal(estimated.samples,8192)
assert.deepEqual(estimated,repairBudgetMetrics(mixedPolicy,1,4))
const realistic=repairBudgetMetrics(paid,D,paid.gross)
assert(!realistic.reason,realistic.reason)
assert(realistic.quantiles.every(Number.isFinite))
assert(realistic.within>0&&realistic.within<1)
close(realistic.within,atBudget/won,.045)
console.log('PASS contingent gross budget quantiles, exact cases, seeded sampling and real boots policy')

for(const policy of [keptPolicy,paid,salePolicy]){
 const stages=repairStageUsage(policy.flow,policy.horizon)
 close(stages.reduce((sum,stage)=>sum+stage.cost,0),policy.craftCost??policy.expected)
 close(stages.reduce((sum,stage)=>sum+stage.visits,0),policy.operations)
 for(const [name,total] of policy.usage)
  close(stages.reduce((sum,stage)=>sum+(stage.usage.find(([key])=>key===name)?.[1]??0),0),total)
}
console.log('PASS per-step repair usage and spend reconcile to policy totals')
