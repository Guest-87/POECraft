const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
for(const name of ['data','bases','engine','planner','abyss','advanced'])vm.runInThisContext(fs.readFileSync('web/'+name+'.js','utf8'))
initPools()
const header=(base,level=100)=>'稀有度: 稀有\n測試裝備\n'+base+'\n--------\n物品等級: '+level+'\n--------\n'
const beltText=header('華麗腰帶',80)+
 '{ 固定詞綴 }\n減少10(15-10)%護符充能使用\n有1(1-2)個護符欄位\n'+
 '{ 前綴詞綴 (階級: 3) }\n44(40-60)至79(61-92)點物理荊棘傷害\n'+
 '{ 前綴詞綴 (階級: 1) }\n+176(160-179)最大生命\n'+
 '{ 後綴詞綴 (階級: 3) }\n+35(31-35)%火焰抗性\n'+
 '{ 後綴詞綴 (階級: 5) }\n+24(21-24)點力量'
const belt=parse(beltText)
assert.equal(belt.block,'')
assert.equal(belt.mods.length,4)
assert.deepEqual(belt.mods[0].values,[44,79])
assert.equal(belt.mods[0].id,'Thorns')
assert.equal(belt.mods[0].tier,3)
assert.equal(belt.extra.length,2)
assert.equal(count(belt,'prefix'),2)
assert.equal(count(belt,'suffix'),2)
assert(!outcomes(belt,3).some(o=>o.f.id==='Thorns'))
assert(outcomes(belt,3).length)
assert.equal(roll(belt,3,outcomes(belt,3),()=>.5).mods.length,5)
assert(parse(beltText.replace('79(61-92)','99(61-92)')).block)
const compactBelt=parse(header('華麗腰帶',80)+'44至79點物理荊棘傷害\n+176最大生命\n+35%火焰抗性\n+24點力量')
assert.equal(compactBelt.block,'')
assert.deepEqual(compactBelt.mods[0].values,[44,79])
const boot=header('鐵鍛脛甲',82)
const hybrid='{ 前綴詞綴 (階級: 1) }\n增加40(39-42)%護甲值\n暈眩門檻+100(95-136)'
const h=parse(boot+hybrid+'\n{ 後綴詞綴 (階級: 1) }\n+43(41-45)%火焰抗性')
assert.equal(h.block,'')
assert.equal(h.mods.length,2)
assert.deepEqual(h.mods[0].values,[40,100])
assert.equal(h.mods[0].id,'DefencesPercentAndStunThreshold')
const plain=parse(boot+'增加40%護甲值\n暈眩門檻+100\n+43%火焰抗性')
assert(plain.block.includes('歧義'))
const english=parse(boot+'{ Prefix Modifier (Tier: 1) }\n40% increased Armour\n+100 to Stun Threshold')
assert.equal(english.block,'')
assert.deepEqual(english.mods[0].values,[40,100])
const advancedWand=header('調和法杖',81)+
 '賦予技能: 等級 20 魔力吸取\n賦予技能: 等級 20 元素解放\n--------\n'+
 '{ 前綴詞綴 (階層：1) }\n+152(150-164)最大魔力\n'+
 '{ 已褻瀆 前綴詞綴 (階層：1) }\n+4全部冰冷法術技能等級\n'+
 '{ 前綴詞綴 (階層：5) }\n14(13-15)%更多法術傷害\n+27(25-28)最大魔力\n'+
 '{ 已破裂 後綴 "鮮血之" (階層：1) }\n消耗點燃時，觸發元素解放 — 無法變動的值\n'+
 '{ 後綴詞綴 (階層：1) }\n增加78(71-80)%冰凍累積\n'+
 '{ 後綴詞綴 (階層：2) }\n減少30%能力值需求\n--------\n破裂之物'
const wand=parse(advancedWand)
assert.equal(wand.block,'')
assert.equal(wand.mods.length,6)
assert.equal(count(wand,'prefix'),3)
assert.equal(count(wand,'suffix'),3)
assert.deepEqual(wand.mods[2].values,[14,27])
assert.equal(wand.mods[2].tier,5)
assert.equal(wand.mods.filter(m=>m.fractured).length,1)
assert.equal(wand.mods.filter(m=>m.desecrated).length,1)
assert.equal(wand.extra.filter(line=>line.startsWith('賦予技能')).length,2)
assert(wand.extra.includes('破裂之物'))
assert.equal(outcomes(wand,4).length,5)
assert(outcomes(wand,4).every(o=>!wand.mods[o.remove].fractured))
assert(whittlingOutcomes(wand).length>0)
assert(parse(header('調和法杖',81)+'+152最大魔力\n--------\n破裂之物').block)
assert(parse(advancedWand.replace('破裂之物','未知詞綴')).block)
const englishGranted=parse(header('調和法杖',81)+'Grants Skill: Level 20 Mana Drain\n--------\n+152 to maximum Mana')
assert.equal(englishGranted.block,'')
assert.equal(englishGranted.mods.length,1)
assert.equal(englishGranted.extra.length,1)
let checked=0,failures=[]
for(const [slug,rows] of Object.entries(POOLS)){
 const base=BASES[slug].find(n=>!specialBases.has(n)&&!equipmentCatalog[slug]?.basePools?.[n])
 for(const f of rows){
  for(const t of f.tiers.filter(t=>ranges(t).length>1||t.statText.includes('\n'))){
   const template=catalogTemplates(slug,f,t)[0]||legacyTemplate(t)
   if(!template){failures.push([slug,f.id,t.displayTier,'missing template']);continue}
   const values=t.fixed?[]:ranges(t).map(([lo,hi])=>Math.min(lo,hi))
   const source=template.replace(/\{(\d+)\}/g,(_,n)=>String(values[+n]))
   const meta='{ '+(f.side==='prefix'?'前綴':'後綴')+'詞綴 (階級: '+t.displayTier+') }'
   const imported=parse(header(base)+meta+'\n'+source)
   if(imported.block||imported.mods[0]?.key!==f.key||JSON.stringify(imported.mods[0].values)!==JSON.stringify(values)){
    failures.push([slug,f.id,t.displayTier,source,imported.block,imported.mods[0]?.id])
   }else{
    checked++
    for(const rng of [()=>.5,()=>.999999]){
     const simulated=roll({...create(base,100),rarity:2},3,[{f,t,p:1}],rng).mods[0]
     const roundTrip=parse(header(base)+meta+'\n'+simulated.text)
     if(roundTrip.block||roundTrip.mods[0]?.key!==f.key||JSON.stringify(roundTrip.mods[0].values)!==JSON.stringify(simulated.values)){
      failures.push([slug,f.id,t.displayTier,simulated.text,roundTrip.block,'simulation round trip'])
     }
    }
   }
  }
 }
}
console.log('Composite tiers verified:',checked,'failures:',failures.length)
if(failures.length)console.log(failures.slice(0,20))
assert.equal(failures.length,0)
