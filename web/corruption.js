'use strict'
// 台服 1.0 瓦爾寶珠。遊戲沒有公布分布，四類各約 25% 為社群估計（2026-12 核對）。
// https://mobalytics.gg/poe-2/guides/vaal-corrupting
// https://conquestcapped.com/guides/path-of-exile-2/corruption/
// 沒有公開比例處一律平均：合法類別平均，類別內平均，品質值也平均。
// 無插槽飾品的第四類有來源說明無效果，也有來源不列入，因此只在其餘類別間平均。
// https://www.switchbladegaming.com/path-of-exile-2/vaal-orb-outcomes/
// https://maxroll.gg/poe2/resources/corruption-outcomes
const corruptionMaxRerolls=3
function corruptionOdds(choices,withOmen=false){
 const legal=choices.filter(c=>!c.reason&&(!withOmen||c.category!=='unchanged'))
 const key=c=>c.category==='quality'?'special':c.category,classes=new Set(legal.map(key))
 return legal.map(c=>({...c,p:1/classes.size/legal.filter(x=>key(x)===key(c)).length}))
}
function discreteChance([lo,hi],minimum){
 const scale=10**Math.max(...[lo,hi].map(v=>(String(v).split('.')[1]||'').length))
 const a=Math.round(Math.min(lo,hi)*scale),b=Math.round(Math.max(lo,hi)*scale)
 return Math.max(0,b-Math.max(a,Math.ceil(minimum*scale-1e-9))+1)/(b-a+1)
}
function corruptionChoices(i,withOmen=false){
 const slug=baseMap[i.base],catalog=globalThis.EQUIPMENT?.[slug]?.corruptions||[]
 const jewel=jewelPool(slug),qualityOnly=magicOnly(slug),caster=/^(Wands|Sceptres|Staves)$/.test(slug)
 const reason=i.block||(withOmen&&qualityOnly?'此部位的腐化之兆搭配待核對':'')||((!catalog.length&&!qualityOnly)||i.rarity>2?'此部位的瓦爾寶珠結果尚待核對':i.mods.some(m=>m.forgemark)?'請先重鑄標記':'')
 const finish=next=>({...next,corrupted:true,block:'已汙染 · 一般工藝已停止',extra:[...next.extra,'已汙染']})
 const scenario=(effect,run,unavailable='',category='unchanged',detail={})=>({category,...detail,kind:'corruption',name:'瓦爾寶珠',effect,group:'汙染結果',items:withOmen?['腐化之兆','瓦爾寶珠']:['瓦爾寶珠'],withOmen,
  reason:reason||unavailable,hint:'瓦爾寶珠應作最後一步。',run:(rng=Math.random)=>finish(run(rng))})
 const quality=qualityState(i)
 const qualityChoices=()=>Array.from({length:Math.min(23,quality.amount+10)-Math.max(0,quality.amount-10)+1},(_,n)=>Math.max(0,quality.amount-10)+n)
  .map(amount=>scenario('品質變為 '+amount+'%',()=>setQuality(i,amount,quality.tag),'','quality',{amount}))
 if(qualityOnly)return quality.amount<=23?qualityChoices():[scenario('品質變動',()=>i,'額外品質超過 23%，汙染上限待核對')]
 // 錯亂精髓：「物品受腐化時，獲得兩個附魔」。依文字解讀為固定得到兩個附魔，取代其他結果。
 if(!reason&&i.mods.some(m=>m.id==='CorruptionIntertactions')){
  const rows=enchantRows(i),parts=rows.map(enchant=>({effect:'附魔：'+enchantRange(enchant),enchant}))
  return parts.flatMap((a,n)=>parts.slice(n+1).filter(b=>enchantGroup(a.enchant.id)!==enchantGroup(b.enchant.id)).map(b=>
   scenario(a.effect+' ＋ '+b.effect,rng=>({...i,corruptionEnchants:[rollEnchant(a.enchant,rng),rollEnchant(b.enchant,rng)]}),'','enchant',{parts:[a,b]})))
 }
 const choices=withOmen?[]:[scenario('原有詞綴不變',()=>i)]
 if(caster&&quality.amount<=23)choices.push(...qualityChoices().filter(c=>c.effect!=='品質變為 '+quality.amount+'%'))
 if(jewel&&i.rarity===2){
  const cap=Math.max(rareCap(i,'prefix'),rareCap(i,'suffix'),count(i,'prefix'),count(i,'suffix'))+1
  const additions=pool(i,cap),removable=i.mods.map((m,n)=>({m,n})).filter(({m})=>!m.fractured)
  if(additions.length)choices.push(scenario('新增一條詞綴（可超過一般上限）',rng=>roll(i,3,additions,rng),'','special'))
  if(removable.length)choices.push(scenario('移除一條詞綴',rng=>{
   const {n}=removable[Math.floor(rng()*removable.length)]
   return {...i,mods:i.mods.filter((_,index)=>index!==n)}
  },typeof locked!=='undefined'&&locked.length?'可能移除保留詞綴，請先解除保留':'','special'))
 }
 for(const enchant of enchantRows(i)){
  choices.push(scenario('附魔：'+enchantRange(enchant),rng=>({...i,corruptionEnchants:[rollEnchant(enchant,rng)]}),'','enchant',{enchant}))
 }
 const sockets=socketSlots(i)
 if(!i.jewelSocket&&baseSocketLimit(i.base)&&!/^(Wands|Sceptres|Staves|Quivers)$/.test(slug)){
  choices.push(scenario('增加一個插槽（可以超過一般上限）',()=>withSocketSlots(i,[...sockets,null]),sockets===null?'插槽內容待確認':'','special'))
 }
 // 混沌石式移除再新增，連續 1～3 次；後一次可能換掉前一次新增的詞綴。
 if(i.rarity>0&&i.mods.some(m=>!m.fractured))for(let count=1;count<=corruptionMaxRerolls;count++){
  choices.push(scenario('重新抽選詞綴 '+count+' 次',rng=>{
   let next=i
   for(let n=0;n<count;n++){
    const eligible=next.mods.filter(m=>!m.fractured),removed=eligible[Math.floor(rng()*eligible.length)]
    next={...next,mods:next.mods.filter(m=>m!==removed)}
    const options=pool(next,i.rarity===2?rareCap(i):1)
    if(!options.length)throw Error('此情境沒有完整合法替換詞綴')
    next=roll(next,i.rarity===2?3:1,options,rng)
   }
   return next
  },typeof locked!=='undefined'&&locked.length?'可能移除保留詞綴，請先解除保留':'','reroll'))
 }
 return choices
}
function corruptionLottery(i,withOmen=false){
 const choices=corruptionChoices(i,withOmen)
 const blocked=choices.find(choice=>choice.reason&&(choice.reason.includes('保留')||choice.reason.includes('插槽內容')))
 if(blocked)return {rows:[],reason:blocked.reason}
 const rows=corruptionOdds(choices,withOmen)
 return {rows,reason:rows.length?'':choices[0]?.reason||'沒有完整的汙染候選'}
}
// 每次嘗試都要一件新的底材；汙染後不能回頭。未達標的裝備可用單件淨售價扣回。
// 錯亂精髓的一筆結果含兩個附魔，任一個達標即算命中。
const corruptionParts=row=>row.parts||[{effect:row.effect,enchant:row.enchant}]
function corruptionPlan(rows,effects,{base=null,vaal=null,omen=null,salvage=0,minimum=null}={},withOmen=false){
 const value=r=>!effects.has(r.effect)?0:Number.isFinite(minimum)&&r.enchant?.ranges.length?discreteChance(r.enchant.ranges[0],minimum):1
 const p=Math.min(1,rows.reduce((n,r)=>n+r.p*(1-corruptionParts(r).reduce((miss,part)=>miss*(1-value(part)),1)),0)),material=withOmen?(vaal==null||omen==null?null:vaal+omen):vaal
 const expected=p>0&&base!=null&&material!=null?(base+material)/p-(salvage||0)*(1-p)/p:null
 return {withOmen,p,attempts:p>0?1/p:null,material,cost:expected}
}

// 1.0 遊戲資料中一般汙染附魔與奉獻寶珠升級版的對照，每個附魔只有一個升級版。
// https://github.com/repoe-fork/poe2/blob/master/data/mods.json https://poe2db.tw/tw/Kopecs_Orb_of_Sacrifice
const corruptionUpgrades={LocalIncreasedPhysicalDamageReductionRatingPercent:[[40,60]],LocalIncreasedEvasionRatingPercent:[[40,60]],LocalIncreasedEnergyShieldPercent:[[40,60]],LocalIncreasedArmourAndEvasion:[[40,60]],LocalIncreasedArmourAndEnergyShield:[[40,60]],LocalIncreasedEvasionAndEnergyShield:[[40,60]],ReducedLocalAttributeRequirements:[[30,50]],AdditionalPhysicalDamageReduction:[[6,9]],DamageTakenGainedAsLife:[[25,35]],DamageTakenGainedAsMana:[[25,35]],LifeLeech:[[9,9]],ManaLeech:[[6,6]],MaximumElementalResistance:[[2,2]],IncreasedLife:[[120,160]],IncreasedMana:[[80,100]],IncreasedPhysicalDamageReductionRatingPercent:[[40,60]],IncreasedEvasionRatingPercent:[[40,60]],IncreasedEnergyShieldPercent:[[40,60]],ThornsDamageIncrease:[[100,150]],ChaosResistance:[[31,47]],FireResistance:[[50,75]],ColdResistance:[[50,75]],LightningResistance:[[50,75]],MaximumFireResistance:[[4,5]],MaximumColdResistance:[[4,5]],MaximumLightningResistance:[[4,5]],IncreasedSpirit:[[40,50]],FirePenetration:[[25,40]],ColdPenetration:[[25,40]],LightningPenetration:[[25,40]],ArmourBreak:[[25,40]],GoldFoundIncrease:[[15,30]],MaximumEnduranceCharges:[[2,2]],MaximumFrenzyCharges:[[2,2]],MaximumPowerCharges:[[2,2]],IncreasedAccuracy:[[150,300]],MovementVelocity:[[10,15]],IncreasedStunThreshold:[[50,75]],IncreasedFreezeThreshold:[[50,75]],SlowPotency:[[40,50]],LifeRegenerationRate:[[35,50]],ManaRegeneration:[[35,50]],LocalBlockChance:[[20,30]],MaximumBlockChance:[[4,5]],GainLifeOnBlock:[[40,55]],GainManaOnBlock:[[20,30]],AllResistances:[[15,35]],GlobalFireSpellGemsLevel:[[2,2]],GlobalColdSpellGemsLevel:[[2,2]],GlobalLightningSpellGemsLevel:[[2,2]],GlobalChaosSpellGemsLevel:[[2,2]],GlobalPhysicalSpellGemsLevel:[[2,2]],GlobalMinionSkillGemsLevel:[[2,2]],GlobalMeleeSkillGemsLevel:[[2,2]],ItemFoundRarityIncrease:[[25,35]],AllDamage:[[40,60]],IncreasedSkillSpeed:[[8,16]],CriticalStrikeMultiplier:[[30,50]],GlobalSkillGemLevel:[[2,2]],Strength:[[35,50]],Dexterity:[[35,50]],Intelligence:[[35,50]],LifeFlaskChargeGeneration:[[0.33,0.58]],ManaFlaskChargeGeneration:[[0.33,0.58]],CharmChargeGeneration:[[0.33,0.58]],LocalIncreasedPhysicalDamagePercent:[[40,60]],SpellDamageOnWeapon:[[60,90]],SpellDamageOnTwoHandWeapon:[[120,180]],LocalIncreasedSpiritPercent:[[35,45]],LocalAddedFireDamage:[[30,44],[55,72]],LocalAddedFireDamageTwoHand:[[73,80],[91,101]],LocalAddedColdDamage:[[28,42],[53,69]],LocalAddedColdDamageTwoHand:[[51,57],[88,96]],LocalAddedLightningDamage:[[1,2],[79,103]],LocalAddedLightningDamageTwoHand:[[1,3],[131,141]],LocalAddedChaosDamage:[[27,31],[42,48]],LocalAddedChaosDamageTwoHand:[[40,46],[67,75]],LocalIncreasedAttackSpeed:[[12,16]],LocalCriticalStrikeMultiplier:[[15,25]],LocalStunDamageIncrease:[[50,75]],LocalWeaponRangeIncrease:[[20,40]],LocalRageOnHit:[[4,6]],LocalChanceToMaim:[[25,50]],WeaponElementalDamage:[[60,90]],WeaponElementalDamageTwoHand:[[120,150]],AdditionalArrows:[[2,2]],IgniteChanceIncrease:[[45,65]],FreezeDamageIncrease:[[50,75]],ShockChanceIncrease:[[25,50]],SpellCriticalStrikeChance:[[50,75]],LifeGainedFromEnemyDeath:[[40,55]],ManaGainedFromEnemyDeath:[[20,30]],IncreasedCastSpeed:[[20,35]],AlliesInPresenceAllDamage:[[50,75]],AlliesInPresenceIncreasedAttackSpeed:[[15,25]],AlliesInPresenceIncreasedCastSpeed:[[15,25]],AlliesInPresenceCriticalStrikeMultiplier:[[30,45]],ChanceToPierce:[[50,75]],ChainFromTerrain:[[25,40]],JewelStrength:[[14,16]],JewelDexterity:[[14,16]],JewelIntelligence:[[14,16]],JewelFireResist:[[15,20]],JewelColdResist:[[15,20]],JewelLightningResist:[[15,20]],JewelChaosResist:[[10,13]]}
const corruptionUpgradeText={
 IgniteChanceIncrease:['增加{0}%點燃幅度','{0}% increased Ignite Magnitude'],
 ShockChanceIncrease:['增加{0}%你所施加之感電的幅度','{0}% increased Magnitude of Shock you inflict']
}
const enchantKey=id=>id.replace(/^Corruption/,'').replace(/1$/,'')
function upgradedEnchant(row){
 const key=enchantKey(row.id),ranges=corruptionUpgrades[key]
 if(key==='AdditionalAmmo')return {...row,upgraded:true,template:'裝填額外2發弩箭',englishTemplate:'Loads 2 additional bolts',ranges:[]}
 if(!ranges)return null
 const [template,englishTemplate]=corruptionUpgradeText[key]||[row.template,row.englishTemplate]
 return {...row,upgraded:true,ranges,template,englishTemplate}
}
// 同組附魔不能並存：各類法術技能等級同組，藥劑與護符充能同組。
function enchantGroup(id){
 const key=enchantKey(id)
 return /^Global.*(?:GemsLevel|GemLevel)$/.test(key)?'IncreaseSocketedGemLevel':/ChargeGeneration$/.test(key)?'FlaskChargeGeneration':key
}
const enchantRows=i=>(globalThis.EQUIPMENT?.[baseMap[i.base]]?.corruptions||[]).filter(row=>row.level<=i.level&&row.weight>0)
const availableEnchants=i=>enchantRows(i).filter(row=>!enchantsOf(i).some(e=>enchantGroup(e.id)===enchantGroup(row.id)))
const enchantRange=row=>row.template.replace(/\{(\d+)\}/g,(_,n)=>[...new Set(row.ranges[+n])].join('～'))
function rollEnchant(row,rng){
 const values=row.ranges.map(([lo,hi])=>{
  const scale=10**Math.max(...[lo,hi].map(v=>(String(v).split('.')[1]||'').length))
  return (Math.round(lo*scale)+Math.floor(rng()*(Math.round((hi-lo)*scale)+1)))/scale
 })
 return {id:row.id,values,text:row.template.replace(/\{(\d+)\}/g,(_,n)=>String(values[+n])),...(row.upgraded?{upgraded:true}:{})}
}
function importedEnchant(i,line){
 const source=line.replace(/\s*\((?:enchant|附魔)\)\s*$/i,'').replace(/fire an additional Arrow$/i,'fire 1 additional Arrows')
 const found=enchantRows(i).flatMap(row=>[row,upgradedEnchant(row)].filter(Boolean)).flatMap(row=>{
  const values=templateMatcher(row.template)(source)||(row.englishTemplate&&templateMatcher(row.englishTemplate)(source))
  if(!values||values.length!==row.ranges.length||!values.every((v,n)=>v>=row.ranges[n][0]&&v<=row.ranges[n][1]))return []
  return [{id:row.id,values,text:row.template.replace(/\{(\d+)\}/g,(_,n)=>String(values[+n])),...(row.upgraded?{upgraded:true}:{})}]
 })
 return found.length===1?found[0]:null
}

// 已汙染裝備的後續工藝。官方說明只列出結果，未公布機率。
// 策匠石：玩家 199 次實測存活 91 次，社群估計約一半摧毀；不會給同組附魔，成功後無法再次汙染。
// https://timesaver.gg/blog/poe2-double-corruption-guide
// 奉獻寶珠：升級一條汙染附魔並隨機移除一條詞綴，每條附魔只能升級一次。
// https://timesaver.gg/blog/poe2-orb-of-sacrifice-guide
// 瓦爾虹吸器：隨機一條詞綴降低一階，其餘在原數值與最大值的 110% 之間重骰。
// https://poe2db.tw/tw/Vaal_Siphoner
const architectOrb='策匠石',siphoner='瓦爾虹吸器',extractionOrb='萃取石'
const sacrificeOrbs={weapon:'堯馬克奉獻寶珠',armour:'科佩克奉獻寶珠',jewellery:'卡瑪薩奉獻寶珠',jewel:'伊果奉獻寶珠'}
const vaalCraftNames=[architectOrb,...Object.values(sacrificeOrbs),siphoner,extractionOrb]
function sacrificeOrb(i){
 const slug=baseMap[i.base]||''
 if(jewelPool(slug))return sacrificeOrbs.jewel
 if(/^(Rings|Amulets|Belts)$/.test(slug))return sacrificeOrbs.jewellery
 if(/^(Boots|Helmets|Gloves|Body_Armours|Tower_Shields|Bucklers|Targes|Crest_Shields|Foci)/.test(slug))return sacrificeOrbs.armour
 return slug&&!magicOnly(slug)?sacrificeOrbs.weapon:null
}
function vaalState(i){
 return !i.corrupted?'需要已汙染的裝備':i.destroyed?'裝備已被摧毀':i.sanctified||i.frozen?'已鏡像、未鑑定或已聖化的裝備無法使用':''
}
const averageRows=list=>list.map(row=>({...row,p:1/list.length}))
const destroyedItem=(i,text='裝備已被摧毀，請復原或建立新基底。')=>({...i,destroyed:true,block:text})
function architectChoice(i){
 const rows=availableEnchants(i)
 const reason=vaalState(i)||(i.twiceCorrupted?'已二次汙染，無法再次汙染':i.unknownEnchant?'有未辨識的附魔，無法排除同組結果':!rows.length?'此部位沒有可新增的汙染附魔':'')
 return {name:architectOrb,effect:'摧毀裝備，或新增一條不同組的汙染附魔',reason,hint:'摧毀約 50% 為社群估計，各附魔以平均機率估計。',
  outcomes:reason?[]:[{effect:'摧毀裝備',p:.5,run:()=>destroyedItem(i)},...averageRows(rows).map(row=>({effect:'附魔：'+enchantRange(row),p:row.p/2,
   run:rng=>({...i,twiceCorrupted:true,corruptionEnchants:[...enchantsOf(i),rollEnchant(row,rng)],extra:[...i.extra,'已二次汙染']})}))]}
}
function sacrificeChoice(i){
 const name=sacrificeOrb(i),rows=enchantRows(i)
 const upgrades=enchantsOf(i).map((e,index)=>({index,row:!e.upgraded&&rows.some(r=>r.id===e.id)?upgradedEnchant(rows.find(r=>r.id===e.id)):null})).filter(x=>x.row)
 const removable=i.mods.filter(m=>!m.fractured)
 const reason=vaalState(i)||(i.rarity!==2?'需要稀有裝備':!enchantsOf(i).length?'需要已辨識的汙染附魔':!upgrades.length?'汙染附魔已升級或沒有升級版':!removable.length?'沒有可移除的詞綴':i.mods.some(m=>!m.key)?'有未辨識詞綴，無法計算移除機率':
  typeof locked!=='undefined'&&removable.some(m=>locked.includes(m))?'可能移除保留詞綴，請先解除保留':'')
 return {name,effect:'升級一條汙染附魔，並隨機移除一條詞綴',reason,hint:'移除對象與升級對象皆以平均機率估計，破裂詞綴視為不可移除。',
  notes:averageRows(removable).map(m=>({text:'移除 '+m.text,p:m.p})),
  outcomes:reason?[]:averageRows(upgrades).map(({index,row,p})=>({effect:'升級為：'+enchantRange(row),p,run:rng=>{
   const removed=removable[Math.floor(rng()*removable.length)]
   return {...i,mods:i.mods.filter(m=>m!==removed),corruptionEnchants:enchantsOf(i).map((e,n)=>n===index?rollEnchant(row,rng):e)}
  }}))}
}
function siphonChoice(i){
 const slug=baseMap[i.base],families=allFamilies(i)
 const known=i.mods.map(mod=>{
  const family=families.find(f=>f.key===mod.key),tier=family?.tiers.find(t=>t.displayTier===mod.tier)
  return tier&&(mod.values?.length||!ranges(tier).length)?{mod,family,tier,lower:family.tiers.find(t=>t.displayTier===mod.tier+1)}:null
 })
 const reason=vaalState(i)||(slug==='Belts'?'腰帶是否適用尚待核對':!/^(Rings|Amulets)$/.test(slug)||i.rarity!==2?'需要稀有戒指或項鍊':!i.mods.length?'沒有詞綴':known.some(k=>!k)?'需要所有詞綴的確定階級':'')
 const text=(x,tier,values)=>{const template=tier.template||catalogTemplates(slug,x.family,tier)[0];return template?template.replace(/\{(\d+)\}/g,(_,n)=>String(values[n])):describe(x.family,values)}
 return {name:siphoner,effect:'達到擊殺門檻後，隨機一條詞綴降一階，其餘詞綴提高數值',reason,hint:'擊殺門檻未公布。降階對象與提高後的數值以平均機率估計；已是最低階時留在該階重骰。',
  outcomes:reason?[]:averageRows(known).map((target,index)=>({effect:'降階：'+i.mods[index].text,p:target.p,run:rng=>({...i,mods:known.map((x,n)=>{
   const tier=n===index&&x.lower||x.tier,bounds=ranges(tier)
   const values=bounds.map(([lo,hi],k)=>{
    const scale=10**Math.max(...[lo,hi].map(v=>(String(v).split('.')[1]||'').length)),old=x.mod.values[k]
    if(n!==index&&lo<hi)[lo,hi]=[old,Math.max(old,Math.floor(hi*1.1*scale+1e-9)/scale)]
    return (Math.round(lo*scale)+Math.floor(rng()*(Math.round((hi-lo)*scale)+1)))/scale
   })
   return {...x.mod,values,value:values[0]??0,tier:tier.displayTier,tierSource:undefined,text:text(x,tier,values)}
  })})}))}
}
function extractionChoice(i){
 const slots=(socketSlots(i)||[]).filter(Boolean),free=slots.filter(s=>s.id&&!s.bound)
 const reason=i.destroyed?'裝備已被摧毀':!free.length?'沒有可取回的已辨識增幅':''
 return {name:extractionOrb,effect:'摧毀裝備，取回未綁定的增幅',reason,hint:'裝備會被摧毀。',
  outcomes:reason?[]:[{effect:'取回 '+free.map(s=>s.name).join('、'),p:1,run:()=>destroyedItem(i,'裝備已被摧毀，取回 '+free.map(s=>s.name).join('、'))}]}
}
function vaalChoices(i){
 return [architectChoice(i),sacrificeChoice(i),siphonChoice(i),extractionChoice(i)].filter(c=>c.name).map(c=>({...c,kind:'vaal',group:'汙染後工藝',items:[c.name],run:(rng=Math.random)=>drawOutcome(c,rng)}))
}
function drawOutcome({outcomes,reason},rng=Math.random){
 if(!outcomes.length)throw Error(reason)
 let draw=rng()
 return (outcomes.find(o=>(draw-=o.p)<0)||outcomes.at(-1)).run(rng)
}

// 機會石：普通物品變為傳奇或被摧毀，官方未公布機率。各基底可得的傳奇與機率不同，不列出個別傳奇。
// https://poe2db.tw/tw/Orb_of_Chance
const chanceOrb='機會石',chanceOmens={safe:'機會之兆',ancient:'遠古之兆'}
function chanceChoices(i){
 const reason=i.block||(!baseMap[i.base]?'需要已辨識的裝備':magicOnly(baseMap[i.base])?'此部位的機會石結果尚待核對':i.rarity!==0?'需要普通物品':'')
 const unique=label=>({...i,rarity:3,name:label,block:'傳奇物品只供檢視，個別傳奇未模擬'})
 return [[null,'變為此基底的傳奇，或摧毀物品'],['safe','變為此基底的傳奇，失敗時不摧毀'],['ancient','變為同類別的隨機傳奇']].map(([mode,effect])=>{
  const success={effect:mode==='ancient'?'同類別的隨機傳奇':'此基底的傳奇',p:mode==='ancient'?1:.5,run:()=>unique(mode==='ancient'?'未指定的同類別傳奇':'未指定的傳奇')}
  const failure=mode==='safe'?{effect:'維持普通物品',p:.5,run:()=>({...i})}:{effect:'摧毀物品',p:.5,run:()=>destroyedItem(i)}
  const choice={kind:'chance',name:chanceOrb,mode,effect,reason,group:'機會石預兆',label:mode?chanceOmens[mode]:'不使用預兆',items:[...(mode?[chanceOmens[mode]]:[]),chanceOrb],
   hint:mode==='ancient'?'不能指定傳奇，各傳奇的機率未公布。':'成功率未公布，以平均機率估計。沒有對應傳奇的基底不會成功。',outcomes:reason?[]:mode==='ancient'?[success]:[success,failure]}
  return {...choice,run:(rng=Math.random)=>drawOutcome(choice,rng)}
 })
}

// 悉妮蔻拉的髮絲：固定下一次通貨的結果，任何改變都會移除預覽。 https://poe2db.tw/tw/Hinekoras_Lock
const foresightLock='悉妮蔻拉的髮絲'
function foresightChoice(i,rng=Math.random){
 const reason=i.foresee!=null?'已可預覽下一次通貨結果':i.corrupted?vaalState(i):i.block
 return {kind:'foresight',name:foresightLock,items:[foresightLock],group:'預覽',effect:'預覽下一次通貨的結果',reason,hint:'選擇任一工藝即可看到結果，使用後預覽消失。每種通貨的結果各自固定。',
  run:()=>({...i,foresee:Math.floor(rng()*2**32)})}
}
function seededRandom(seed,key){
 let state=seed>>>0
 for(const c of key)state=Math.imul(state^c.codePointAt(0),2654435761)>>>0
 return ()=>{
  state=state+0x6D2B79F5>>>0
  let t=Math.imul(state^state>>>15,1|state)
  t=t+Math.imul(t^t>>>7,61|t)^t
  return ((t^t>>>14)>>>0)/4294967296
 }
}
// 工藝函式預設使用 Math.random；同步執行期間換成固定亂數，預覽與實際使用才會一致。
function withForesight(i,items,fn){
 if(i.foresee==null)return fn()
 const original=Math.random
 Math.random=seededRandom(i.foresee,items.join('+'))
 try{return fn()}finally{Math.random=original}
}
