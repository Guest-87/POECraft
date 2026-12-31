// 除錯清單 D02、D03、D08、D09、D12、D13 的回歸檢查。
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
global.document={addEventListener(){}}
for(const name of ['data','bases','socketables','instills','engine','socket-crafting','planner','abyss','advanced','mixed','recovery','corruption','abyss-odds','workshop'])vm.runInThisContext(fs.readFileSync('web/'+name+'.js','utf8'))
initPools();global.locked=[]
const near=(a,b)=>assert(Math.abs(a-b)<1e-9,a+' ≠ '+b),sum=rows=>rows.reduce((n,r)=>n+r.p,0)
const baseOf=slug=>BASES[slug].find(b=>!create(b,82).block)
const rare=(slug,mods=[])=>({...create(baseOf(slug),82),rarity:2,mods})
const mod=(item,test)=>{const f=allFamilies(item).find(test),t=f.tiers.find(t=>t.displayTier===1)||f.tiers[0],values=ranges(t).map(b=>b[1]);return {id:f.id,key:f.key,side:f.side,tier:t.displayTier,value:values[0]??0,values,text:f.title}}
const vaaled=(i,...ids)=>({...i,corrupted:true,block:'已汙染',corruptionEnchants:ids.map(id=>rollEnchant(enchantRows(i).find(r=>r.id===id),()=>0))})

// D02：錯亂精髓的腰帶固定得到兩個不同附魔。
const belt=rare('Belts'),essence=essenceRulesFor(belt).find(r=>r.family==='CorruptionIntertactions')
const life=mod(belt,f=>f.id==='IncreasedLife'),insane=applyEssence({...belt,mods:[life]},essence.id)
assert(insane.mods.some(m=>m.id==='CorruptionIntertactions'))
for(const withOmen of [false,true]){
 const {rows}=corruptionLottery(insane,withOmen),n=enchantRows(belt).length
 assert.equal(rows.length,n*(n-1)/2);near(sum(rows),1)
 for(const row of rows){const done=row.run();assert.equal(done.corruptionEnchants.length,2);assert.notEqual(done.corruptionEnchants[0].id,done.corruptionEnchants[1].id);assert.deepEqual(done.mods,insane.mods);assert(done.corrupted)}
 // 手算：指定一個附魔出現在兩抽之一的機率為 2/n，兩個目標任一為 1-(n-2)(n-3)/(n(n-1))。
 const [a,b]=[rows[0].parts[0].effect,rows[0].parts[1].effect]
 near(corruptionPlan(rows,new Set([a])).p,2/n);near(corruptionPlan(rows,new Set([a,b])).p,1-(n-2)*(n-3)/(n*(n-1)))
}
assert(corruptionLottery({...belt,mods:[life]}).rows.some(r=>r.category==='reroll'))
// 匯入：兩條附魔都要保留，順序不變。
const exportItem=i=>'稀有度: 稀有\n'+i.base+'\n--------\n物品等級: 82\n--------\n'+i.corruptionEnchants.map(e=>e.text+' (enchant)').join('\n')+'\n--------\n{ 前綴詞綴 (階級: 1) }\n+'+life.value+'最大生命\n--------\n已汙染'+(i.twiceCorrupted?'\n已二次汙染':'')
const pair=vaaled({...belt,mods:[life]},'CorruptionStrength1','CorruptionFireResistance1'),back=parse(exportItem(pair))
assert.deepEqual(back.corruptionEnchants,pair.corruptionEnchants);assert(back.corrupted&&!back.unknownEnchant&&!back.twiceCorrupted)
console.log('PASS insanity belt pairs, exact target odds and two-enchant import')

// D03：權杖可褻瀆，只揭露一般詞綴；族群預兆沒有候選。
const sceptre=rare('Sceptres')
assert(supportsReveal(sceptre))
const rows=ribPool(sceptre);near(sum(rows),1);assert(rows.length&&rows.every(r=>!r.f.abyss))
assert.equal(reveal(sceptre,null,false).length,3)
assert(boneChoices(sceptre).some(c=>c.name==='保存良好的顎骨'&&!c.side&&!c.variant&&!c.putrefaction&&!c.reason))
for(const omen of Object.keys(factionOmens)){assert.equal(ribPool(sceptre,null,false,false,omen).length,0);assert(boneChoices(sceptre).filter(c=>c.variant===omen).every(c=>c.reason))}
for(const slug of ['Life_Flasks','Charms'])assert(!supportsReveal(create(BASES[slug][0],82)))
console.log('PASS sceptre desecration with ordinary modifiers only')

// D08：帶撇號的英文基底名稱，以及黃金脛甲沒有力量護甲詞綴。
for(const [english,base] of [["Scout's Vest",'斥侯背心'],['Scout’s Vest','斥侯背心'],["Arsonist's Trap",'縱火陷阱'],["Runemastered Hexer's Robe",'符煉咒術師長袍']]){
 const item=parse('Rarity: Normal\n'+english+'\n--------\nItem Level: 80');assert.equal(item.base,base);assert.equal(item.block,'')
}
const golden=naturalFamilies(create('黃金脛甲',82));assert.equal(golden.reduce((n,f)=>n+f.tiers.length,0),96)
assert(!golden.some(f=>['Strength','BaseLocalDefences','DefencesPercent'].includes(f.id)));assert(golden.some(f=>f.id==='MovementVelocity'))
assert(naturalFamilies(create('粗糙脛甲',82)).some(f=>f.id==='Strength'))
console.log('PASS apostrophe bases and Golden Greaves pool')

// D09：英文全數可匯入，互斥依遊戲群組。
const socketed=(slug,...ids)=>withSocketSlots(rare(slug),ids.map(id=>({id,...SOCKETABLES.items[id],...SOCKETABLES.pools[slug][id]})))
let imported=0
for(const [slug,id,english] of [['Gloves_str','Kolrs_Hunt','Marksman'],['Gloves_int','Katlas_Gloom','Decay'],['One_Hand_Maces','Thruds_Might','Destruction'],['Wands','Thruds_Might','Destruction'],['Helmets_str','Voranas_Carnage','Berserking'],...Object.keys(soulDefence).map(s=>[s,'Medveds_Tending','Soul']),['Boots_str','Uhtreds_Sidereus','Chronomancy']]){
 const item=socketed(slug,id)
 for(const f of socketFamilies(item))for(const t of f.tiers)for(const edge of [0,1]){
  const values=ranges(t).map(b=>b[edge]),text=t.englishTemplate.replace(/\{(\d+)\}/g,(_,n)=>values[n])
  const got=parse('Rarity: Rare\n'+item.base+'\n--------\nSockets: S\nItem Level: 82\n--------\nCan roll '+english+' modifiers (rune)\n--------\n{ '+(f.side==='prefix'?'Prefix':'Suffix')+' Modifier (Tier: '+t.displayTier+') }\n'+text)
  assert.equal(got.block,'',f.key+' '+text+' '+got.block);assert.equal(got.mods.length,1);assert.equal(got.mods[0].id,f.id);assert.deepEqual(got.mods[0].values,values);assert(!/[a-z]{4}/i.test(got.mods[0].text),got.mods[0].text);imported++
 }
}
const conflicts=(slug,id,classKey,ordinary)=>{const item=socketed(slug,id),mine=socketFamilies(item).find(f=>f.key.endsWith(classKey)),other=allFamilies(item).find(ordinary);assert(mine&&other,classKey);assert(modGroupConflict(mine,other),classKey);assert(!pool({...item,mods:[mod(item,f=>f.key===other.key)]},3).some(r=>r.f.key===mine.key))}
conflicts('Gloves_str','Katlas_Gloom','DecayLeechFast',f=>f.id==='LifeLeech'&&!f.socketCraft)
conflicts('Gloves_str','Katlas_Gloom','DecayLeechFast',f=>f.key.endsWith('DecayLeechSlow'))
conflicts('Gloves_str','Katlas_Gloom','DecayAilment',f=>f.abyss&&f.id==='AilmentEffect')
conflicts('Gloves_str','Kolrs_Hunt','MarksmanProjectileLevel',f=>f.id==='IncreaseSocketedGemLevel'&&!f.socketCraft)
conflicts('Helmets_str','Voranas_Carnage','BerserkingGlory',f=>f.abyss&&f.id==='GloryGeneration')
conflicts('Body_Armours_str','Medveds_Tending','SoulFireChaos',f=>f.abyss&&f.id==='FireAndChaosDamageResistance')
conflicts('Body_Armours_str','Medveds_Tending','SoulLifeAndMana',f=>f.id==='IncreasedLife'&&!f.socketCraft)
conflicts('Body_Armours_str','Medveds_Tending','SoulDefenceMana|Body_Armours_str',f=>f.id==='BaseLocalDefencesAndLife'&&!f.socketCraft)
conflicts('One_Hand_Maces','Thruds_Might','DestructionFire',f=>f.key.endsWith('DestructionCold'))
const keys=item=>new Set(pool(item,3).map(r=>r.f.key.split('|')[1]))
const mace=keys(socketed('One_Hand_Maces','Thruds_Might')),wand=keys(socketed('Wands','Thruds_Might'))
assert(!mace.has('DestructionMana')&&wand.has('DestructionMana'));for(const set of [mace,wand])assert(set.has('DestructionFire')&&!set.has('DestructionSpeed')&&!set.has('DestructionCritical'))
assert.equal(new Set(classSocketPools.flatMap(p=>p.families.map(f=>f.key))).size,classSocketPools.reduce((n,p)=>n+p.families.length,0))
console.log('PASS class modifiers, '+imported+' English imports, exclusion groups and unavailable modifiers')

// D10：深淵詞綴的英文單數寫法與珠寶複合詞綴。
for(const [slug,side,text] of [['Crossbows','Suffix','Attacks Chain an additional time'],['Traps','Suffix','Skills which throw Traps have +1 Cooldown Use'],['Ruby','Suffix','Minions have 6% increased maximum Life\nMinions have 4% increased Area of Effect']]){
 const found=ABYSS[slug].find(f=>f.tiers.some(t=>templateMatcher(t.englishTemplate||'')(text)));assert(found,text)
 const got=parse('Rarity: Rare\n'+baseOf(slug)+'\n--------\nItem Level: 82\n--------\n{ Desecrated '+(found.side==='prefix'?'Prefix':'Suffix')+' Modifier }\n'+text)
 assert.equal(got.block,'',text+got.block);assert.equal(got.mods[0].key,found.key)
}

// D12：升級版數值、策匠石、奉獻寶珠、虹吸器與萃取石。
let upgrades=0
for(const entry of Object.values(EQUIPMENT))for(const row of entry.corruptions||[]){
 const up=upgradedEnchant(row);if(!up){assert(/^CorruptionJewel(?:Maim|Hinder|CorruptedBlood|Blind)Immunity1$/.test(row.id),row.id);continue}
 assert.equal((up.template.match(/\{\d\}/g)||[]).length,up.ranges.length,row.id);assert(up.ranges.every(([a,b])=>a<=b));upgrades++
}
assert(upgrades>500)
const plain=rare('Belts',[life,{...mod(belt,f=>f.id==='FireResistance'),fractured:true},mod(belt,f=>f.id==='Strength')])
assert(vaalChoices(plain).every(c=>c.reason));assert(architectChoice(plain).reason.includes('已汙染'))
const once=vaaled(plain,'CorruptionStrength1'),architect=architectChoice(once)
assert.equal(architect.reason,'');near(sum(architect.outcomes),1);near(architect.outcomes[0].p,.5);assert.equal(architect.outcomes.length,enchantRows(belt).length)
assert(architect.outcomes[0].run().destroyed);assert(vaalChoices(architect.outcomes[0].run()).every(c=>c.reason))
const twice=architect.outcomes[1].run(()=>.5);assert.equal(twice.corruptionEnchants.length,2);assert(twice.twiceCorrupted);assert(architectChoice(twice).reason.includes('二次'))
assert(architectChoice(parse(exportItem(twice))).reason.includes('二次'))
assert.equal(architectChoice(parse(exportItem(pair))).reason,'')
assert(architectChoice(parse(exportItem(pair)+'\n--------\n未知效果 (enchant)')).reason.includes('未辨識'))
// 同組不並存：法杖已有火焰法術等級時，不會再出現其他法術等級。
const wandItem=vaaled(rare('Wands'),'CorruptionGlobalFireSpellGemsLevel1');assert(!availableEnchants(wandItem).some(r=>/SpellGemsLevel/.test(r.id))&&availableEnchants(wandItem).length)
for(const [slug,name] of [['Belts','卡瑪薩奉獻寶珠'],['Gloves_str','科佩克奉獻寶珠'],['Tower_Shields','科佩克奉獻寶珠'],['Foci','科佩克奉獻寶珠'],['Bows','堯馬克奉獻寶珠'],['Quivers','堯馬克奉獻寶珠'],['Sceptres','堯馬克奉獻寶珠'],['Ruby','伊果奉獻寶珠']])assert.equal(sacrificeOrb(rare(slug)),name)
const sacrifice=sacrificeChoice(once);assert.equal(sacrifice.reason,'');near(sum(sacrifice.notes),1);assert.equal(sacrifice.notes.length,2)
for(let n=0;n<20;n++){
 const next=sacrifice.outcomes[0].run(Math.random),e=next.corruptionEnchants[0]
 assert(e.upgraded&&e.values[0]>=35&&e.values[0]<=50);assert.equal(next.mods.length,2);assert(next.mods.some(m=>m.fractured));assert(sacrificeChoice(next).reason.includes('已升級'))
}
near(sacrificeChoice(twice).outcomes[0].p,.5)
const upgraded=sacrifice.outcomes[0].run(()=>.5);assert.deepEqual(parse(exportItem(upgraded)).corruptionEnchants,upgraded.corruptionEnchants)
assert(sacrificeChoice({...once,sanctified:true}).reason);assert(sacrificeChoice({...once,rarity:1}).reason)
const ring=vaaled(rare('Rings',[]),'CorruptionStrength1'),ringLife={...mod(ring,f=>f.id==='IncreasedLife'),tier:null},fire=mod(ring,f=>f.id==='FireResistance')
assert(siphonChoice({...ring,mods:[ringLife]}).reason)
const best=mod(ring,f=>f.id==='IncreasedLife'),siphon=siphonChoice({...ring,mods:[best,fire]});assert.equal(siphon.reason,'')
const low=siphon.outcomes[0].run(()=>.999999);assert.equal(low.mods[0].tier,2);assert(low.mods[0].value<best.value);assert.equal(low.mods[1].value,Math.floor(fire.value*1.1));assert.equal(siphon.outcomes[0].run(()=>0).mods[1].value,fire.value)
assert(siphonChoice(once).reason.includes('腰帶'))
const armed=withSocketSlots(rare('Gloves_str'),[{id:'Kolrs_Hunt',...SOCKETABLES.items.Kolrs_Hunt,...SOCKETABLES.pools.Gloves_str.Kolrs_Hunt,bound:false}]);assert(extractionChoice(armed).outcomes[0].run().destroyed);assert(extractionChoice(rare('Gloves_str')).reason)
console.log('PASS '+upgrades+' upgraded enchantments, second corruption, sacrifice, siphoner and extraction')

// D13：機會石與預兆、下一次結果預覽。
const normal=create(baseOf('Belts'),82),[chance,safe,ancient]=chanceChoices(normal)
near(sum(chance.outcomes),1);assert.equal(chance.run(()=>0).rarity,3);assert(chance.run(()=>.9).destroyed)
assert.deepEqual(safe.items,['機會之兆','機會石']);assert.equal(safe.run(()=>.9).rarity,0);assert(!safe.run(()=>.9).destroyed)
assert.deepEqual(ancient.items,['遠古之兆','機會石']);assert.equal(ancient.outcomes.length,1);assert(chanceChoices(belt).every(c=>c.reason))
const seen=foresightChoice(plain).run(),items=['混沌石'],step=()=>roll(seen,5)
const first=withForesight(seen,items,step),original=Math.random
assert.deepEqual(withForesight(seen,items,step),first);assert.equal(Math.random,original);assert.throws(()=>withForesight(seen,items,()=>{throw Error('x')}));assert.equal(Math.random,original)
const other=new Set([...Array(12)].map((_,n)=>JSON.stringify(withForesight({...seen,foresee:n},items,step).mods)));assert(other.size>1)
assert(foresightChoice(seen).reason);assert.equal(foresightChoice(once).reason,'');assert(foresightChoice({...once,frozen:true}).reason)
for(const name of [...vaalCraftNames,chanceOrb,...Object.values(chanceOmens),foresightLock])assert(extraCraftNames.includes(name),name)
console.log('PASS chance orbs, omens and foreseen results')
