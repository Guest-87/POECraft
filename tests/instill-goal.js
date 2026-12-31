const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
for(const name of ['data','bases','socketables','instills','engine','socket-crafting','planner','abyss','advanced','mixed','recovery'])vm.runInThisContext(fs.readFileSync('web/'+name+'.js','utf8'))
initPools()
const near=(a,b)=>assert(Math.abs(a-b)<1e-6*Math.max(1,Math.abs(b)),a+' ≠ '+b)
const base=create('赤紅項鍊',82),recipes=INSTILLS.filter(r=>r.name==='復仇').map(r=>r.items)
assert.equal(recipes.length,3)
const goal={key:'instill|復仇',instill:'復仇',recipes,title:'滴注 復仇',side:'instill',min:0,tier:0}
const life=naturalFamilies(base).find(f=>f.id==='IncreasedLife'),affix={key:life.key,title:'生命',side:life.side,min:0,tier:0}
const prices={'蛻變石':1,'增幅石':1}
for(const name of new Set(recipes.flat()))prices[name]=5
recipes[2].forEach(name=>prices[name]=2)
// 同名天賦有多組配方時取最便宜的一組。
const plan=instillGoalPlan(base,[affix,goal],2,prices),cost=recipes[2].reduce((s,n)=>s+prices[n],0)
assert.equal(plan.recipe.cost,Math.min(...recipes.map(r=>r.reduce((s,n)=>s+prices[n],0))));assert(plan.recipe.cost<=cost)
const alone=mixedSearch(base,[affix],1,[],prices,Infinity,10),both=routeSearch(base,[affix,goal],2,[],prices,Infinity,10)
near(both.paths[0].expected,alone.paths[0].expected+plan.recipe.cost)
// 滴注排在最後，且代表結果兩項目標皆達成。
const last=both.paths[0].path.at(-1)
assert.equal(last.instill,'復仇');assert(achieved(last.after,[affix,goal],2));assert(!achieved(last.before,[affix,goal],2))
// 只需一項時，兩種目標取便宜者；詞綴已達標時只剩滴注一步。
near(routeSearch(base,[affix,goal],1,[],prices,Infinity,10).paths[0].expected,Math.min(alone.paths[0].expected,plan.recipe.cost))
const ready={...base,rarity:1,mods:[{id:life.id,key:life.key,side:life.side,value:50,tier:1}]}
assert.deepEqual(routeSearch(ready,[affix,goal],2,[],prices,Infinity,10).paths.map(r=>[r.path.length,r.expected,r.p]),[[1,plan.recipe.cost,1]])
// 已滴注不再收費，缺價與已汙染項鍊不產生假路線。
const done=applyInstill(base,'復仇')
near(routeSearch(done,[affix,goal],2,[],prices,Infinity,10).paths[0].expected,alone.paths[0].expected)
const unpriced=routeSearch(base,[affix,goal],2,[],{'蛻變石':1},Infinity,10)
assert(!unpriced.paths.length&&unpriced.missing.length&&unpriced.reason)
assert(!routeSearch({...base,block:'已汙染'},[affix,goal],2,[],prices,Infinity,10).paths.length)
// 聖化後不能滴注，滴注步驟須移到聖化前並反映在後續狀態。
const sanct=insertInstill([{before:base,after:{...base,sanctified:true}}],base,plan)
assert.deepEqual(sanct.map(s=>s.instill||null),['復仇',null]);assert.deepEqual(instillsOf(sanct[1].after),['復仇'])
// 補救策略另加一次滴注費；保留原裝備時只有達標才支付。
const r={expected:100,gross:120,craftCost:90,usage:[['富豪石',2]],p:.25}
assert.equal(addInstillCost(r,plan).expected,100+plan.recipe.cost)
assert.equal(addInstillCost({...r,keep:true},plan).expected,100+plan.recipe.cost/4)
console.log('PASS instill goal, recipe choice, step order and repair cost')
