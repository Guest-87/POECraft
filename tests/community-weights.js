const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
for(const name of ['data','bases','engine','planner','abyss','advanced','mixed','recovery'])vm.runInThisContext(fs.readFileSync('web/'+name+'.js','utf8'))
initPools()
const close=(actual,expected)=>assert(Math.abs(actual-expected)<1e-9*Math.max(1,Math.abs(expected)),actual+' != '+expected)
const calibrated=Object.values(equipmentCatalog).filter(e=>e.weightModel?.status==='calibrated')
assert.equal(calibrated.length,53)
assert.equal(calibrated.reduce((sum,e)=>sum+e.weightModel.changed,0),2316)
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
// 貪婪鎧甲：328 個自然階級，創世之樹詞綴不得出現，符煉變體使用同一詞池。
for(const base of ['貪婪鎧甲','符鍛貪婪鎧甲','符煉貪婪鎧甲']){
 const mail=create(base,82)
 assert.equal(mail.block,'')
 assert.equal(weightModelStatus(mail),'calibrated',base)
 const families=naturalFamilies(mail)
 assert.equal(families.reduce((sum,f)=>sum+f.tiers.length,0),328)
 assert(!families.some(f=>/Minion|^Spell|ArcaneSurge|CurseEffectiveness|RemnantPickup/.test(f.id)))
 assert(families.every(f=>f.tiers.every(t=>t.weight>1)))
}
for(const base of ['縱火陷阱','斥侯背心','咒術師長袍','投機者外衣','符鍛斥侯背心','符煉咒術師長袍','符鍛獻祭法衣'])assert.equal(weightModelStatus(create(base,82)),'calibrated',base)
for(const base of ['特拉特斯巨砲','黃金盾牌','黃金聖炎'])assert.equal(weightModelStatus(create(base,82)),'fallback',base)
// 藥劑、護符：含「最大充能」的抽選維持等權，只抽前綴時採完整的社群權重。
for(const [base,suffix,name,weight,total] of [
 ['終極生命藥劑','每秒獲得{0}充能','增加{0}%恢復量',800,8*800+5*500+5*750+850+5*550+6*800+3*700],
 ['終極魔力藥劑','每秒獲得{0}充能','增加{0}%恢復量',800,8*800+5*650+5*700+850+6*800+3*700],
 ['黃金護符','每秒獲得{0}充能','同時賦予{0}層守護',550,16*800+6*550+5*1000]
]){
 const flask=create(base,100)
 assert.equal(weightModelStatus(flask),'fallback')
 const first=outcomes(flask,0)
 for(const o of first)close(o.p,1/first.length)
 const f=naturalFamilies(flask).find(f=>f.name===suffix),t=f.tiers[0]
 const magic={...flask,rarity:1,mods:[{id:f.id,key:f.key,side:f.side,tier:t.displayTier,value:ranges(t)[0][0],values:[ranges(t)[0][0]]}]}
 const rows=outcomes(magic,1)
 assert(rows.length&&rows.every(o=>o.f.side==='prefix'))
 close(rows.reduce((sum,o)=>sum+o.p,0),1)
 for(const o of rows.filter(o=>o.f.name===name))close(o.p,weight/total)
}
assert(!naturalFamilies(create('終極魔力藥劑',100)).some(f=>f.id==='FlaskHealsOthers'))
for(const base of ['紅寶石','時迭鑽石'])assert.match(weightModelLabel(create(base,82)),/查無公開權重/)
assert(!Object.keys(baseMap).some(base=>base.includes('換界石')))
for(const base of ['換界石（階級 15）','Waystone (Tier 15)']){
 const map=parse('稀有度：稀有\n測試\n'+base+'\n--------\n物品等級：82')
 assert.equal(map.block,waystoneNotice)
 assert(!actions(map).length)
}
console.log('PASS CoE community models:',calibrated.length,'pools;',checked,'bases; known denominators, restricted wand, directional weights and expected costs')
