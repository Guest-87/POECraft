const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
for(const name of ['data','bases','engine','planner','abyss','advanced'])vm.runInThisContext(fs.readFileSync('web/'+name+'.js','utf8'))
initPools()
const wand=parse('Rarity: RARE\nAttuned Wand\nItem Level: 80\nLevelReq: 60\nImplicits: 0\n+158 to maximum Mana\n35% reduced Attribute Requirements\n+4 to Level of all Cold Spell Skills\n65% increased Mana Regeneration Rate')
assert.equal(wand.block,'')
assert.equal(wand.base,'調和法杖')
assert.deepEqual(wand.mods.map(m=>m.text),['+158最大魔力','減少35%能力值需求','+4全部冰冷法術技能等級','增加65%魔力回復率'])
assert.deepEqual(wand.mods.map(m=>m.side),['prefix','suffix','prefix','suffix'])
assert(wand.mods.every(m=>m.tier===1))
assert(outcomes(wand,3).length)
const detailed=parse('Rarity: Rare\nTest Wand\nAttuned Wand\n--------\nItem Level: 80\n--------\n{ Prefix Modifier (Tier: 1) }\n+158(150-164) to maximum Mana\n{ Suffix Modifier (Tier: 1) }\n65(60-69)% increased Mana Regeneration Rate')
assert.equal(detailed.block,'')
assert.deepEqual(detailed.mods.map(m=>m.text),['+158最大魔力','增加65%魔力回復率'])
assert(parse('Rarity: RARE\nAttuned Wand\nItem Level: 80\nImplicits: 0\n+9999 to maximum Mana').block)
let checked=0,failures=[]
for(const [slug,rows] of Object.entries(POOLS)){
 const base=BASES[slug].find(n=>baseMap[n]===slug&&!equipmentCatalog[slug]?.basePools?.[n])
 if(!base)continue
 for(const f of rows){
  for(const t of f.tiers.filter(t=>t.englishTemplate)){
   const values=t.fixed?[]:ranges(t).map(([lo])=>lo)
   const render=template=>template.replace(/\{(\d+)\}/g,(_,n)=>String(values[+n]))
   const meta=(f.side==='prefix'?'Prefix':'Suffix')+' Modifier (Tier: '+t.displayTier+')'
   const item={...create(base,100),rarity:2}
   const chinese=importCandidates(item,render(t.template),meta)
   const english=importCandidates(item,render(t.englishTemplate),meta)
   const identity=mods=>mods.map(m=>[m.key,m.values,m.tier]).sort((a,b)=>a[0].localeCompare(b[0]))
   if(JSON.stringify(identity(chinese))!==JSON.stringify(identity(english))){
    failures.push([slug,f.id,t.displayTier,t.englishTemplate,identity(chinese),identity(english)])
   }
   checked++
  }
 }
}
console.log('Bilingual ordinary tiers verified:',checked,'failures:',failures.length)
if(failures.length)console.log(JSON.stringify(failures.slice(0,10),null,2))
assert.equal(failures.length,0)

const blood=parse('Rarity: RARE\nIron Greaves\nItem Level: 82\n{ Bloodmark Suffix Modifier (Tier: 1) }\nImmune to Chill')
assert.equal(blood.block,'')
assert.equal(blood.mods[0].text,'免疫冰緩')
assert(blood.mods[0].blood&&blood.mods[0].fractured)
let specialChecked=0
for(const [slug,entry] of Object.entries(equipmentCatalog)){
 const base=BASES[slug].find(n=>baseMap[n]===slug&&!equipmentCatalog[slug]?.basePools?.[n])
 if(!base)continue
 const item={...create(base,100),rarity:2}
 for(const [mode,families] of [['Desecrated',ABYSS[slug]||[]],['Bloodmark',bloodFamilies(item)]]){
  for(const f of families){
   for(const t of f.tiers.filter(t=>t.englishTemplate)){
    const values=t.fixed?[]:ranges(t).map(([lo])=>lo)
    const render=template=>template.replace(/\{(\d+)\}/g,(_,n)=>String(values[+n]))
    const meta=mode+' '+(f.side==='prefix'?'Prefix':'Suffix')+' Modifier (Tier: '+t.displayTier+')'
    const chinese=importCandidates(item,render(t.template),meta)
    const english=importCandidates(item,render(t.englishTemplate),meta)
    assert.deepEqual(english.map(m=>[m.key,m.values,m.tier,m.text]),chinese.map(m=>[m.key,m.values,m.tier,m.text]),slug+' '+f.id+' '+t.englishTemplate)
    specialChecked++
   }
  }
 }
 for(const rule of entry.essences.filter(r=>r.englishTemplate)){
  const render=template=>template.replace(/\{(\d+)\}/g,(_,n)=>String(rule.ranges[+n][0]))
  const meta='Crafted '+(rule.side==='prefix'?'Prefix':'Suffix')+' Modifier'
  const chinese=importCandidates(item,render(rule.template),meta)
  const english=importCandidates(item,render(rule.englishTemplate),meta)
  assert.deepEqual(english.map(m=>[m.key,m.values,m.tier,m.text]),chinese.map(m=>[m.key,m.values,m.tier,m.text]),slug+' '+rule.name)
  specialChecked++
 }
}
console.log('Bilingual special and essence matches verified:',specialChecked)
