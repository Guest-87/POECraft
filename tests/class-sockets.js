const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
global.document={addEventListener(){}}
for(const name of ['data','bases','socketables','instills','engine','socket-crafting','planner','abyss','advanced','mixed','recovery'])vm.runInThisContext(fs.readFileSync('web/'+name+'.js','utf8'))
initPools()
const near=(a,b)=>assert(Math.abs(a-b)<1e-9,a+' ≠ '+b)
const baseOf=slug=>Object.keys(baseMap).find(b=>baseMap[b]===slug&&!create(b,82).block)
const socketed=(slug,...ids)=>{const i={...create(baseOf(slug),82),rarity:2};return withSocketSlots(i,ids.map(id=>({id,...SOCKETABLES.items[id],...SOCKETABLES.pools[slug][id]})))}
// 每種職業符文只在指定部位擴充詞池，符文詞綴採平均機率，基底原有詞綴維持相對權重。
for(const [slug,id,label,size] of [['Gloves_str','Kolrs_Hunt','射手',28],['Gloves_str','Katlas_Gloom','衰敗',23],['One_Hand_Maces','Thruds_Might','毀滅',9],['Helmets_str','Voranas_Carnage','狂戰',30],['Body_Armours_str','Medveds_Tending','靈魂',11],['Boots_str','Uhtreds_Sidereus','時空術師',17]]){
 const item=socketed(slug,id),families=socketFamilies(item)
 assert.equal(families.reduce((n,f)=>n+f.tiers.length,0),size,label)
 assert.equal(socketPoolWarning(item),'');assert.match(weightModelLabel(item),new RegExp(label))
 const rows=pool(item,3);assert(rows.some(r=>r.f.key===families[0].key));near(rows.reduce((n,r)=>n+r.p,0),1);assert(rows.filter(r=>r.f.socketCraft).every(r=>Math.abs(r.p-1/rows.length)<1e-12))
 const plain=pool({...create(item.base,82),rarity:2},3),own=rows.filter(r=>!r.f.socketCraft);assert.equal(own.length,plain.length)
 for(const [n,row] of own.entries())near(row.p,plain[n].p*plain.length/rows.length)
 assert(!pool({...create(item.base,82),rarity:2},3).some(r=>r.f.socketCraft))
 const low={...item,level:40};assert(!pool(low,3).some(r=>r.f.socketCraft))
 for(const f of families)for(const t of f.tiers){assert.equal(ranges(t).length,(t.template.match(/\{\d\}/g)||[]).length,f.id);assert(ranges(t).every(([a,b])=>a<=b))}
}
assert.equal(socketPoolLabel(socketed('Gloves_str','Kolrs_Hunt','Katlas_Gloom')),'射手、衰敗')
assert.equal(socketFamilies(socketed('Body_Armours_dex_int','Medveds_Tending')).filter(f=>f.key.includes('SoulDefence')).every(f=>f.title.includes('閃避和能量護盾')),true)
const gloves=socketed('Gloves_str','Kolrs_Hunt'),pierce=marksmanFamilies.find(f=>f.key.endsWith('MarksmanPierce'))
const plan=mixedSearch(gloves,[{key:pierce.key,title:pierce.title,side:'suffix',min:51,tier:1}],1,[],{'崇高石':1},Infinity,2)
near(plan.paths[0].p,1/pool(gloves,3).length)
const imported=parse('稀有度: 稀有\n'+gloves.base+'\n--------\n插槽: S\n物品等級: 82\n--------\n可以骰出射手詞綴 (rune)\n--------\n{ 後綴詞綴 }\n有+60%滿溢機率穿透一個目標')
assert.equal(imported.block,'');assert.equal(imported.mods[0].key,pierce.key);assert.equal(imported.mods[0].tier,1)
assert(parse('稀有度: 稀有\n'+gloves.base+'\n--------\n插槽: S\n物品等級: 82\n--------\n{ 後綴詞綴 }\n有+60%滿溢機率穿透一個目標').mods.every(m=>!m.key||!m.socketCraft))
console.log('PASS class socket pools, slot limits, equal odds, planning and import')

const mace={...create(baseOf('One_Hand_Maces'),82),rarity:2}
const mod=(item,id,rank=0,values=null)=>{const f=allFamilies(item).find(f=>f.id===id),t=f.tiers[rank],v=values||ranges(t).map(b=>b[0]);return {id:f.id,key:f.key,side:f.side,tier:t.displayTier,value:v[0],values:v,text:id}}
const armed={...mace,mods:[mod(mace,'ColdDamage'),mod(mace,'LightningDamage',0,[12,234]),mod(mace,'LocalPhysicalDamagePercent')]}
const fire=applyAldur(armed,'Passion_of_Aldur')
assert.deepEqual(fire.mods.map(m=>m.id),['FireDamage','FireDamage','LocalPhysicalDamagePercent'])
assert.deepEqual(fire.mods.map(m=>m.values),[[88,133],[101,154],armed.mods[2].values]);assert.equal(fire.mods[2],armed.mods[2])
// 轉化後空出冰冷與閃電群組，可再抽到；火焰群組仍互斥。
const again=pool(fire,3);assert(again.some(r=>r.f.id==='ColdDamage')||count(fire,'prefix')===3);assert(!again.some(r=>r.f.id==='FireDamage'))
const chaos=applyAldur(armed,'Betrayal_of_Aldur')
assert.deepEqual(chaos.mods.slice(0,2).map(m=>[m.id,m.values,m.text]),[['ChaosDamage',[83,137],'附加83至137混沌傷害'],['ChaosDamage',[101,157],'附加101至157混沌傷害']])
assert.equal(numericAnalysis({...chaos,mods:chaos.mods.slice(0,2)}).reason,'');assert(!pool(chaos,3).some(r=>r.f.id==='ChaosDamage'))
const great={...create(baseOf('Two_Hand_Maces'),82),rarity:2},big=applyAldur({...great,mods:[mod(great,'FireDamage')]},'Betrayal_of_Aldur')
assert.deepEqual(big.mods[0].values,[137,199])
const wand={...create(Object.keys(baseMap).find(b=>baseMap[b]==='Wands'&&naturalFamilies(create(b,82)).some(f=>f.id==='FreezeDamageIncrease')),82),rarity:2},spell={...wand,mods:[mod(wand,'FireDamage'),mod(wand,'FreezeDamageIncrease')]}
const shocked=applyAldur(spell,'Ire_of_Aldur');assert.deepEqual(shocked.mods.map(m=>[m.id,m.value]),[['LightningDamage',28],['ShockChanceIncrease',91]])
assert.match(aldurConversion(spell,'Betrayal_of_Aldur').reason,/沒有已核對/)
assert.equal(applyAldur({...wand,mods:[mod(wand,'FireDamage')]},'Betrayal_of_Aldur').mods[0].text,'獲得等同於傷害28%的額外混沌傷害')
const pen=applyAldur({...mace,mods:[mod(mace,'ColdResistancePenetration')]},'Betrayal_of_Aldur').mods[0];assert.equal(pen.text,"此武器的攻擊穿透15%的混沌抗性")
assert.match(aldurConversion({...armed,mods:[{...armed.mods[0],tier:null}]},'Passion_of_Aldur').reason,/待確認/)
assert(aldurConversion({...armed,rarity:1},'Passion_of_Aldur').reason)
// 轉化留下兩條同組詞綴時，路線規劃仍可續做。
const life=allFamilies(fire).find(f=>f.id==='IncreasedAttackSpeed')
assert(mixedSearch(fire,[{key:life.key,title:'攻速',side:life.side,min:0,tier:0}],1,[],{'崇高石':1},Infinity,2).paths.length)
console.log('PASS Aldur conversions by tier, chaos table, blocked cases and planning after conversion')

// 匯入已轉化的武器：鑲嵌符文後的完整文字可還原同一組詞綴。
const aldurSocket=(item,id)=>withSocketSlots(item,[{id,...SOCKETABLES.items[id],...SOCKETABLES.pools[baseMap[item.base]][id]}])
const exported=(item,id,advanced=true)=>'稀有度: 稀有\n'+item.base+'\n--------\n插槽: S\n物品等級: 82\n--------\n'+SOCKETABLES.pools[baseMap[item.base]][id].effect+' (rune)\n--------\n'+item.mods.map(m=>(advanced?'{ '+(m.desecrated?'褻瀆 ':'')+(m.side==='prefix'?'前綴':'後綴')+'詞綴 (階級: '+m.tier+') }\n':'')+m.text).join('\n')
const same=(item,back)=>{assert.equal(back.block,'',back.block);assert.deepEqual(back.mods.map(m=>[m.key,m.side,m.tier,m.values]),item.mods.map(m=>[m.key,m.side,m.tier,m.values]));assert(back.mods.every(m=>allFamilies(back).some(f=>f.key===m.key)))}
for(const advanced of [true,false]){
 const item={...chaos,mods:chaos.mods.slice(0,2)},back=parse(exported(item,'Betrayal_of_Aldur',advanced))
 same(item,back);assert(hasSocketAugment(back,'Betrayal_of_Aldur'));assert(!('importingAldur' in back))
 assert(pool(back,3).some(r=>r.f.id==='FireDamage'));same(item,parse(exported(back,'Betrayal_of_Aldur',advanced)))
}
const twin={...fire,mods:fire.mods.slice(0,2).map(m=>({...m,text:'附加'+m.values[0]+'至'+m.values[1]+'火焰傷害'}))}
same(twin,parse(exported(twin,'Passion_of_Aldur')))
// 全部有混沌對照的家族逐階往返，包括權杖、法杖與深淵詞綴。
let roundTrips=0
for(const slug of Object.keys(SOCKETABLES.pools).filter(s=>SOCKETABLES.pools[s].Betrayal_of_Aldur&&baseOf(s))){
 const item={...create(baseOf(slug),82),rarity:2}
 for(const f of allFamilies(item).filter(f=>elementOf(f)&&!f.blood&&!f.essenceOnly))for(const t of f.tiers){
  if(t.ilvlReq>82||!elementEquivalent(item,f,t,elementOf(f),'混沌'))continue
  const values=ranges(t).map(b=>b[1]),source={...item,mods:[{id:f.id,key:f.key,side:f.side,tier:t.displayTier,value:values[0],values,desecrated:!!f.abyss,text:f.id}]}
  const made=applyAldur(source,'Betrayal_of_Aldur')
  same(made,parse(exported(made,'Betrayal_of_Aldur')));roundTrips++
 }
}
assert(roundTrips>300,roundTrips)
// 沒有符文時不可把混沌附加傷害當成自然詞綴，也不可放行重複的火焰詞綴。
const stripped=(item,id)=>parse(exported(item,id).replace(/\n.*\(rune\)\n-{8}/,''))
assert(stripped({...chaos,mods:chaos.mods.slice(0,1)},'Betrayal_of_Aldur').block);assert(stripped(twin,'Passion_of_Aldur').block)
console.log('PASS importing converted weapons, '+roundTrips+' round trips')
const sceptre={...create(baseOf('Sceptres'),82),rarity:2},ally=applyAldur({...sceptre,mods:[mod(sceptre,'FireDamage')]},'Betrayal_of_Aldur')
assert.equal(ally.mods[0].text,'處於你存在範圍中的友方造成24至38附加攻擊混沌傷害')
const staff={...create(baseOf('Quarterstaves'),82),rarity:2},hybrid=applyAldur({...staff,mods:[mod(staff,'FireDamagePercentagePrefix')]},'Betrayal_of_Aldur')
assert.equal(hybrid.mods[0].text,'增加86%混沌傷害\n增加14%你所施加之異常狀態的幅度')
console.log('PASS sceptre and hybrid chaos wording')
