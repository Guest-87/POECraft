const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
global.document={addEventListener(){}}
for(const n of ['data','bases','instills','engine','planner','abyss','advanced','mixed','recovery','corruption','abyss-odds','workshop'])vm.runInThisContext(fs.readFileSync('web/'+n+'.js','utf8'))
initPools()
const ruby={...create('紅寶石',82),rarity:2}
const rules=essenceRulesFor(ruby).filter(r=>r.liquid)
assert.equal(new Set(Object.values(EQUIPMENT).flatMap(e=>(e.liquids||[]).map(r=>r.name))).size,26)
assert.equal(rules.length,15)
const result=roll(ruby,3,outcomes(ruby,3),()=>.01)
const filled=roll(result,3,outcomes(result,3),()=>.4)
const ire=rules.find(r=>r.name==='稀釋的液態憤怒'),a=liquidAnalysis(filled,ire)
assert(a.legal&&a.branches.length)
const next=applyEssence(filled,ire.id,null,[],()=>.5)
assert(next.mods.some(m=>m.liquid&&m.crafted&&m.essence===ire.id))
assert.equal(next.mods.length,filled.mods.length)
const capacity=rules.find(r=>r.capacitySide),c=liquidAnalysis(filled,capacity)
assert(c.legal)
const boosted=applyEssence(filled,capacity.id,null,[],()=>.5)
assert(boosted.mods.some(m=>m.capacitySide&&m.fractured))
assert.equal(totalRareCap(boosted),5)
let maxed=boosted
while(actions(maxed).includes(3))maxed=roll(maxed,3,outcomes(maxed,3),()=>.5)
assert.equal(maxed.mods.length,5)
assert(['prefix','suffix'].every(s=>count(maxed,s)<=rareCap(maxed,s)))
assert(!actions(maxed).includes(3))
const g={key:essenceFamily(filled,ire).key,title:ire.text,min:12,tier:0}
const routes=mixedSearch(filled,[g],1,[],{[ire.name]:1},15,0,{stateLimit:20}).paths
assert(routes.some(r=>r.path[0].items.includes(ire.name)))
const graph=genericRepairGraph(filled,[g],1,{[ire.name]:1},40)
assert(graph.states[0].actions.some(a=>a.items.includes(ire.name)))
const ring={...create('金光戒指',82),rarity:2}
for(const faction of Object.keys(factionOmens)){
 const rows=ribPool(ring,null,false,false,faction)
 assert(rows.length&&rows.every(r=>r.t.tags.includes(factionOmens[faction])))
 assert(Math.abs(rows.reduce((s,r)=>s+r.p,0)-1)<1e-9)
}
const other=ribPool(ring,null,false,false,'otherworldly')
assert(other.length&&other.every(r=>r.f.otherworldly))
assert(ribPool(ring,null).every(r=>!r.f.otherworldly))
const map={...create('換界石（階級 15）',82),rarity:2}
assert.equal(boneFor(map),'保存良好的脊椎')
assert(supportsReveal(map)&&ribPool(map,null).length)
assert(!forgeMarks(map,null).length)
assert(create('換界石（階級 16）',82).block)
const corrupt=putrefaction(ring,6,()=>.5)
assert(corrupt.corrupted&&corrupt.mods.length===6&&corrupt.mods.every(m=>m.desecrated))
assert(!actions(corrupt).length)
assert.equal(INSTILLS.length,962)
assert.equal(new Set(INSTILLS.map(r=>r.id)).size,INSTILLS.length)
assert(INSTILLS.every(r=>r.items.length===3&&r.items.every(name=>advancedMaterials.includes(name))))
const amulet={...create(BASES.Amulets[0],82),rarity:2}
const instills=choicesFor('liquid',amulet)
const recipe=instills.find(c=>c.name==='絕緣步伐')
assert(recipe&&!recipe.reason&&recipe.items.every(n=>n==='稀釋的液態憤怒'))
const infused=recipe.run()
assert.deepEqual(infused.mods,amulet.mods)
assert.equal(infused.instill,'絕緣步伐')
assert.deepEqual(infused.extra,['滴注核心天賦：絕緣步伐'])
const replaced=choicesFor('liquid',infused).find(c=>c.recipeId!==recipe.recipeId).run()
assert.equal(replaced.extra.length,1)
assert.notEqual(replaced.instill,infused.instill)
const imported=parse('稀有度: 稀有\n測試項鍊\n'+amulet.base+'\n--------\n物品等級: 82\n--------\n分配絕緣步伐 (enchant)')
assert.equal(imported.block,'')
assert.equal(imported.instill,'絕緣步伐')
assert.equal(imported.mods.length,0)
assert(choicesFor('liquid',{...amulet,block:'已汙染'}).every(c=>c.reason))
console.log('PASS liquid 26 types, crafted/fractured capacity, legal rolls, mixed and contingent costs, faction, altered, spine, putrefaction')
const near=(a,b,e=1e-9)=>assert(Math.abs(a-b)<e,a+' ≠ '+b)
// 手算：前兩次摧毀率 0，單次命中 1/18，其後 1/17；第三次必毀。
const historic=historicPlan(0,1,[0,0,1,1],{jewel:10,cranium:2})
near(historic.p,1/18+17/18/17);near(historic.used,1+17/18+17/18*16/17)
near(historic.expected,(10+historic.used*2)/historic.p);near(historic.p+historic.destroyed+historic.exhausted,1)
near(historicPlan(3,2,[.1,.2,.3,.4]).p,.6*2/15)
assert.equal(historicPlan(0,1).expected,null)
const altered=rate=>{abyssAssumptions.otherworldly=rate;return desecrationBranches(ring,null,false,'altered').flatMap(b=>b.rows.map(r=>({...r,p:r.p*b.p})))}
for(const rate of [0,.1,.5,1]){const rows=altered(rate);near(rows.reduce((n,r)=>n+r.p,0),1);near(rows.filter(r=>r.f.otherworldly).reduce((n,r)=>n+r.p,0),rate)}
abyssAssumptions.otherworldly=.5
const life=naturalFamilies(ring).find(f=>f.id==='IncreasedLife'),odds=putrefactionOdds(ring,[{key:life.key,min:0,tier:0}],1,150)
assert.equal(odds.length,6)
assert(odds.every((r,n)=>r.p>=0&&r.p<=1&&(!n||r.p>=odds[n-1].p))&&odds[5].p>odds[0].p)
console.log('PASS abyss assumptions: destroy rates, otherworldly rate, putrefaction by count')
// 遠古液態情感：每種時迭珠寶的保證詞綴、容量與補救圖機率總和。
global.locked=[]
for(const base of ['時迭紅寶石','時迭綠寶石','時迭藍寶石','時迭鑽石'].filter(b=>baseMap[b])){
 let jewel={...create(base,82),rarity:2}
 while(actions(jewel).includes(3))jewel=roll(jewel,3,outcomes(jewel,3),()=>.37)
 const names=new Set(essenceRulesFor(jewel).filter(r=>r.liquid).map(r=>r.name))
 assert(names.size&&[...names].every(n=>n.startsWith('遠古')))
 for(const name of names){
  const rule=essenceRulesFor(jewel).find(r=>r.liquid&&r.name===name),a=liquidAnalysis(jewel,rule)
  if(!a.legal)continue
  near(a.branches.reduce((n,b)=>n+b.p,0),1)
  // 兩前兩後時只能移除新增側。
  assert(a.branches.every(b=>b.removed.side===b.next.mods.at(-1).side))
  const odds=liquidOdds(jewel,rule);near(odds.rows.reduce((n,r)=>n+r.p,0),1);near(odds.variants.reduce((n,r)=>n+r.p,0),1)
 }
 const two=[...names].find(n=>n.endsWith('液態怨恨')),rule=essenceRulesFor(jewel).find(r=>r.name===two)
 assert.equal(liquidOdds(jewel,rule).variants.length,2)
 const crafted=applyEssence(jewel,rule.id,null,[],()=>.2)
 assert(!liquidAnalysis(crafted,rule).legal)
}
const unique=parse('稀有度: 傳奇\n掙扎吶喊\n恆星項鍊\n--------\n物品等級: 82\n--------\n可擁有額外 3 個滴注詞綴')
assert.equal(instillCapacity(unique),4)
let filledAmulet=unique
const recipes=instillChoices(unique).slice(0,5)
for(const r of recipes.slice(0,4)){const c=instillChoices(filledAmulet).find(c=>c.recipeId===r.recipeId);assert(!c.reason,c.reason);filledAmulet=c.run()}
assert.deepEqual(filledAmulet.instills,recipes.slice(0,4).map(r=>r.name))
assert(instillChoices(filledAmulet).find(c=>c.recipeId===recipes[0].recipeId).reason)
const fifth=applyInstill(filledAmulet,recipes[4].name,()=>.3)
assert.equal(fifth.instills.length,4);assert(!fifth.instills.includes(recipes[1].name)&&fifth.instills.includes(recipes[4].name))
assert.equal(fifth.extra.filter(l=>l.startsWith('滴注核心天賦')).length,4)
const reread=parse('稀有度: 傳奇\n掙扎吶喊\n恆星項鍊\n--------\n物品等級: 82\n--------\n'+fifth.instills.map(n=>'分配'+n+' (enchant)').join('\n'))
assert.deepEqual(reread.instills,fifth.instills)
const dead=parse('稀有度: 傳奇\n掙扎吶喊\n恆星項鍊\n--------\n物品等級: 82\n--------\n已汙染')
assert(instillChoices(dead).every(c=>c.reason))
console.log('PASS ancient liquids, removal side and multi-instill capacity')
