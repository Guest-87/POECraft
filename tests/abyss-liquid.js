const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
global.document={addEventListener(){}}
for(const n of ['data','bases','engine','planner','abyss','advanced','mixed','recovery','workshop'])vm.runInThisContext(fs.readFileSync('web/'+n+'.js','utf8'))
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
console.log('PASS liquid 26 types, crafted/fractured capacity, legal rolls, mixed and contingent costs, faction, altered, spine, putrefaction')
