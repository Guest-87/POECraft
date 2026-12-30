const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
for(const name of ['data','bases','engine','planner','abyss','advanced','mixed','recovery'])vm.runInThisContext(fs.readFileSync('web/'+name+'.js','utf8'))
initPools()
const close=(actual,expected)=>assert(Math.abs(actual-expected)<1e-9*Math.max(1,Math.abs(expected)),actual+' != '+expected)
const calibrated=Object.values(equipmentCatalog).filter(e=>e.weightModel?.status==='calibrated')
assert.equal(calibrated.length,52)
assert.equal(calibrated.reduce((sum,e)=>sum+e.weightModel.changed,0),1988)
assert.equal(weightModelStatus(create('紅寶石',82)),'fallback')
assert.equal(weightModelStatus(create('鐵鍛脛甲',82)),'calibrated')
let checked=0
for(const [slug,entry] of Object.entries(equipmentCatalog)){
 for(const base of [...new Set([...Object.keys(entry.bases),...Object.keys(entry.specialBases||{})])]){
  if(baseMap[base]!==slug)continue
  const item=create(base,82)
  if(item.block)continue
  for(const grade of [0,1,2]){
   const rows=outcomes(item,0,grade)
   if(!rows.length)continue
   const total=rows.reduce((sum,o)=>sum+o.t.weight,0)
   close(rows.reduce((sum,o)=>sum+o.p,0),1)
   for(const o of rows){assert(o.t.weight>0);close(o.p,o.t.weight/total)}
  }
  checked++
 }
}
for(const [slug,entry] of Object.entries(equipmentCatalog)){
 if(entry.weightModel.status!=='calibrated')continue
 const base=Object.keys(entry.bases).find(b=>weightModelStatus(create(b,82))==='calibrated')
 const item=create(base,82),rows=outcomes(item,0)
 const hit=rows.find(o=>o.t.displayTier===1&&o.f.tiers.length>1)||rows[0]
 const goal={key:hit.f.key,tier:1,min:0,title:hit.f.title}
 const p=targetChance(rows,goal)
 const path=mixedSearch(item,[goal],1,[],{'蛻變石':1},Infinity,0,{stateLimit:50}).paths.find(r=>r.path.length===1)
 assert(path,slug)
 close(path.p,p)
 close(path.expected,1/p)
}
// Independently checked community denominators for ilvl 82 ordinary orbs.
for(const [base,total] of [
 ['鐵鍛脛甲',113550],['金環',166200],['赤紅項鍊',173700],['金羽腰帶',124300],
 ['凋零法杖',83100],['灰燼長杖',87250],['雜響權杖',102750],
 ['粗製弓',101030],['木製棍棒',110805],['生鏽胸甲',124500]
]){
 const item=create(base,82)
 const rows=outcomes(item,0)
 assert.equal(rows.reduce((sum,o)=>sum+o.t.weight,0),total,base)
 const hit=rows.find(o=>o.f.tiers.length>1&&o.t.displayTier===1)
 assert(hit,base)
 const g={key:hit.f.key,tier:1,min:0,title:hit.f.title}
 const chance=rows.filter(o=>o.f.key===g.key&&o.t.displayTier===1).reduce((sum,o)=>sum+o.p,0)
 const r=mixedSearch(item,[g],1,[],{'蛻變石':1},Infinity,0,{stateLimit:50}).paths.find(r=>r.path.length===1)
 assert(r,base)
 close(r.p,chance)
 close(r.expected,1/chance)
 const after=roll(item,0,rows,()=>0)
 assert(!outcomes(after,1).some(o=>modGroupConflict(after.mods[0],o.f)))
}
const wand=create('熾炎法杖',82)
const gems=naturalFamilies(wand).filter(f=>f.id==='IncreaseSocketedGemLevel')
assert(gems.some(f=>f.title.includes('火焰')))
assert(gems.every(f=>!f.title.includes('冰冷')&&!f.title.includes('閃電')))
assert.equal(weightModelStatus(wand),'calibrated')
const jewelry=create('金環',82),rare={...jewelry,rarity:2}
const ordinary=pool(rare,3)
const side=directed(rare,0,'prefix')
assert(side.every(o=>o.f.side==='prefix'))
const prefix=ordinary.filter(o=>o.f.side==='prefix')
const mass=prefix.reduce((sum,o)=>sum+o.p,0)
for(const o of side)close(o.p,prefix.find(p=>p.f.key===o.f.key&&p.t.displayTier===o.t.displayTier).p/mass)
console.log('PASS CoE community models:',calibrated.length,'pools;',checked,'bases; known denominators, restricted wand, directional weights and expected costs')
