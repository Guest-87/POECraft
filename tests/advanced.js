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
global.directed=()=>[]
global.targetChance=()=>0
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
 mod('abyss','suffix',1,{desecrated:true}),mod('craft','prefix',1,{crafted:true})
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
