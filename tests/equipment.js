const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
for(const name of ['data','bases','engine','planner','abyss','advanced'])vm.runInThisContext(fs.readFileSync('web/'+name+'.js','utf8'))
initPools()
assert(Object.keys(equipmentCatalog).length>=63)
let tested=0
for(const [slug,entry] of Object.entries(equipmentCatalog)){
 for(const name of Object.keys(entry.bases))assert.equal(baseMap[name],slug,name)
 const base=Object.keys(entry.bases)[0]
 const normal=create(base,82)
 const odds=outcomes(normal,0)
 assert(odds.length,slug)
 assert(Math.abs(odds.reduce((sum,o)=>sum+o.p,0)-1)<1e-8,slug)
 let item=roll(normal,0,odds,()=>.22)
 for(const action of [1,2,3,3,3,3]){
  const candidates=outcomes(item,action)
  if(!candidates.length)continue
  item=roll(item,action,candidates,()=>.71)
  assert(item.mods.length<=rareCap(item)*2,slug)
  assert.equal(new Set(item.mods.map(m=>m.id)).size,item.mods.length,slug)
 }
 if(magicOnly(slug))assert.equal(item.rarity,1,slug)
 if(!slug.startsWith('Boots')){
  const available=essenceRulesFor(normal).find(r=>essenceAnalysis({...normal,rarity:1},r.id).legal)
  if(available){
   const result=applyEssence({...normal,rarity:1},available.id,null,[],()=>.4)
   assert.equal(result.rarity,2,slug)
   assert(result.mods[0].crafted,slug)
  }
 }
 tested++
}
const helmet=create('鏽蝕巨盔',82)
assert(bloodFamilies(helmet).length===3)
const amulet=create('赤紅項鍊',82)
assert(bloodFamilies(amulet).some(f=>f.factions.includes('conquerors_maraketh_mod')))
assert(bloodFamilies(amulet).some(f=>f.factions.includes('conquerors_vampire_mod')))
assert(ribPool({...helmet,rarity:2},'prefix').length)
assert(ribPool({...amulet,rarity:2},'suffix').length)
console.log('PASS',tested,'catalog pools, Taiwan bases, odds, rarity limits, essence, blood and desecration')
