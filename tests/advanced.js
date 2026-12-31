const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')

const families=[
 {id:'IncreasedLife',key:'life',title:'最大生命',side:'prefix',tiers:[]},
 {id:'MovementVelocity',key:'move',title:'移動速度',side:'prefix',tiers:[]},
 {id:'FireResistance',key:'fire',title:'火焰抗性',side:'suffix',tiers:[]}
]
global.allFamilies=()=>families
global.count=(i,s)=>i.mods.filter(m=>m.side===s).length
global.matches=(i,g)=>i.mods.some(m=>m.key===g.key&&m.value>=g.min)
global.grades=['','高階','完美']
global.rareCap=()=>3
global.bloodVialFaction={}
global.directed=()=>[]
global.targetChance=()=>0
global.isFixed=m=>!!(m.fractured||m.kept)
global.keptMods=i=>i.mods.filter(m=>m.kept)
global.nothingLeft=(i,reason)=>reason
vm.runInThisContext(fs.readFileSync('web/advanced.js','utf8'))

const mod=(key,side,value=1,extra={})=>({id:key,key,side,value,text:key,...extra})
const magic={rarity:1,block:'',mods:[mod('old','suffix')],extra:[]}
let a=essenceAnalysis(magic,'greater-life')
assert(a.legal)
const upgraded=applyEssence(magic,'greater-life',null,[],()=>0)
assert.equal(upgraded.rarity,2)
assert.equal(upgraded.mods.at(-1).value,100)
assert(upgraded.mods.at(-1).crafted)
assert.equal(essenceAnalysis(upgraded,'life').legal,false)

const rare={rarity:2,block:'',mods:[mod('p1','prefix'),mod('p2','prefix'),mod('p3','prefix'),mod('s1','suffix'),mod('s2','suffix')],extra:[]}
assert.equal(essenceAnalysis(rare,'hysteria','suffix').legal,false)
a=essenceAnalysis(rare,'hysteria','prefix',[rare.mods[0]])
assert(a.legal&&a.risk===1/3)
a=essenceAnalysis(rare,'hysteria','suffix',[])
assert.equal(a.legal,false)

const fractureItem={rarity:2,block:'',mods:[
 mod('life','prefix',100),mod('fire','suffix',30),mod('cold','suffix'),mod('mana','prefix'),
 mod('abyss','suffix',1,{desecrated:true}),mod('craft','prefix',1,{crafted:true,fracturable:false})
]}
a=fractureAnalysis(fractureItem,fractureItem.mods[0])
assert(a.legal)
assert.equal(a.eligible.length,4)
assert.equal(a.p,.25)
assert(fractureEligible(mod('essence','prefix',1,{crafted:true,fracturable:true})))
assert(!fractureEligible(mod('special','prefix',1,{crafted:true})))
const fractured=applyFracture(fractureItem,fractureItem.mods[0],()=>0)
assert(fractured.mods[0].fractured&&fractured.fractureHit)
assert.equal(fractureAnalysis(fractured).legal,false)

const graph=solveExpectedGraph({
 start:'準備',states:['準備','完成'],terminal:s=>s==='完成',
 actions:s=>s==='準備'?[{name:'嘗試',cost:2,outcomes:[{p:.5,state:'準備'},{p:.5,state:'完成'}]}]:[]
})
assert(graph.reachable)
assert(Math.abs(graph.cost-4)<1e-7)
const dead=solveExpectedGraph({start:'卡住',states:['卡住'],terminal:()=>false,actions:()=>[{cost:1,outcomes:[{p:1,state:'卡住'}]}]})
assert.equal(dead.reachable,false)

const goal={key:'life',title:'最大生命',min:100}
const plan=advancedPlan(magic,[goal],1,[],{'高階肉體精髓':3},10,true,0)
assert.equal(plan.routes[0].kind,'essence')
assert.equal(plan.routes[0].expected,3)
assert.equal(plan.status,'ok')
const uncertain=advancedPlan(magic,[{...goal,min:110}],1,[],{'高階肉體精髓':3},10,true,0)
assert.equal(uncertain.routes[0].p,null)
assert.equal(uncertain.routes[0].expected,null)
const noPrice=advancedPlan(magic,[goal],1,[],{},10,true,0)
assert(noPrice.missingPrices.includes('高階肉體精髓'))
console.log('PASS essence legality, crystal omen risk, fracture branches and expected-cost solver')

assert(!essenceAnalysis(rare,'hysteria').legal)
assert.throws(()=>applyEssence(rare,'hysteria',null,[],()=>.99))
assert(!essenceAnalysis(magic,'greater-life','prefix').legal)
assert(!essenceAnalysis(magic,'greater-mana').legal)
assert(!essenceAnalysis({...magic,mods:[{id:'IncreasedLife'}]},'life').legal)
const fractureRoute=(rebuild,restart=true,budget=7)=>advancedPlan(fractureItem,[goal],1,[],{'破裂石':2},budget,restart,0,rebuild).routes[0]
assert.equal(fractureRoute(3).expected,17)
assert.equal(fractureRoute(3).within,7/16)
assert.equal(fractureRoute(3,false).within,.25)
assert.equal(fractureRoute(3,true,1).within,0)
assert.equal(fractureRoute(null).expected,null)
assert.equal(fractureRoute(3,true,6.99).within,.25)
assert.equal(fractureRoute(0).expected,8)
assert.equal(advancedPlan(magic,[{...goal,tier:1}],1,[],{},7).routes.length,0)
const pair=[{p:.5,cost:1},{p:.25,cost:2}]
function enumerate(b,n=0){
 const x=pair[n]
 if(b<x.cost)return 0
 const left=b-x.cost
 return x.p*(n===1?1:enumerate(left,1))+(1-x.p)*enumerate(left-1)
}
for(let b=0;b<16;b++)assert.equal(retryStats(pair,b,1).within,enumerate(b))
assert.equal(retryStats(pair,10,1).expected,23)
console.log('PASS capacity, fracture rebuild, budget and exhaustive two-stage retries')

const inputs=[{p:.25,items:['破裂石']}]
const market={'破裂石':2}
assert.deepEqual(routeBudgetMetrics(inputs,market,1,3,true,7),{
 quantiles:[12,42,52],within:7/16
})
assert.deepEqual(routeBudgetMetrics(inputs,market,1,null,false,7),{
 quantiles:[null,null,null],within:.25
})
assert.match(routeBudgetMetrics(inputs,{},1,0,true,10).reason,/破裂石/)
assert.match(routeBudgetMetrics(inputs,market,1,null,true,10).reason,/重建費/)
assert.deepEqual(routeBudgetMetrics([
 {p:1,items:[]},{p:.5,items:['崇高石'],recovery:99,recoveryItems:['無效石']}
],{'崇高石':1,'無效石':2},1,null,false,4),{quantiles:[1,10,13],within:.75})
console.log('PASS budget quantiles, conditional local recovery, missing prices and impossible thresholds')
