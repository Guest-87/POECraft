'use strict'

// 巧匠石可開到的插槽數。有些裝備原本就更多，自製基底一律可選到 5 個（使用者 2026-12-31 決定）。
const MAX_SOCKETS=5
function baseSocketLimit(base){
 const type=baseMap[base]||''
 if(/Body.Armour|Bow|Crossbow|Two.Hand|Staff|Stave|Talisman/i.test(type))return 2
 if(/Boots|Helmet|Gloves|Shield|Focus|Foci|Targes|Bucklers|Wand|Sceptre|Trap|Spear|Sword|Axe|Mace|Dagger|Claw|Flail/i.test(type))return 1
 return 0
}
const baseAugments=base=>Object.entries(globalThis.SOCKETABLES?.pools?.[baseMap[base]]||{}).map(([id,r])=>({...r,...SOCKETABLES.items[id],id}))
const jewelSocketAugment='Cadigans_Epiphany'
const isUpgradeAugment=r=>r.id==='Artificers_Rune'||r.effect==='升級插槽中的符文'
const isStructuralAugment=r=>r.id!=='Serles_Triumph'&&/允許\+1條(?:前綴|後綴)|詞綴.*(?:轉換|轉化)|Transforms.*modifiers/i.test(r.effect+' '+r.english)
// 可留在插槽內的增幅。升級符文與珠寶插槽轉換使用後不會留下，效果待核對者也不列入。
const customAugments=base=>baseAugments(base).filter(r=>!isUpgradeAugment(r)&&r.id!==jewelSocketAugment&&(aldurElements[r.id]||!isStructuralAugment(r)))
// ids 每格一項，空插槽為 null。
function withCustomSockets(item,ids){
 if(!ids.length)return item
 if(!baseSocketLimit(item.base))throw Error('此部位沒有插槽')
 if(ids.length>MAX_SOCKETS)throw Error('最多 '+MAX_SOCKETS+' 個插槽')
 const available=customAugments(item.base)
 const slots=ids.map(id=>{
  if(!id)return null
  const augment=available.find(r=>r.id===id)
  if(!augment)throw Error('此部位無法鑲嵌所選增幅')
  return augment
 })
 const repeated=slots.find((slot,n)=>slot?.unique&&slots.findIndex(s=>s?.id===slot.id)!==n)
 if(repeated)throw Error('同一件裝備只能鑲嵌一個'+repeated.name)
 return withSocketSlots(item,slots)
}

// 職業詞綴的 id 即互斥群組，key 保留原名稱，已存的目標不受影響。
const chronomancyGroups={ChronomancyDuration:'SkillEffectDuration',ChronomancyCooldown:'CooldownRecovery',ChronomancySprint:'MovementVelocityWhileSprinting',ChronomancyCharges:'ChargeChanceToNotConsume',ChronomancyDebuffExpiry:'DebuffTime'}
// 台服 1.0 PoE2DB Uhtreds_Sidereus，僅收錄效果範圍與物等。
const chronomancyEnglish={
 ChronomancyDuration:'{0}% increased Skill Effect Duration',
 ChronomancyCooldown:'{0}% increased Cooldown Recovery Rate',
 MovementVelocity:'{0}% increased Movement Speed\n{1}% reduced Slowing Potency of Debuffs on You',
 ChronomancySprint:'{0}% increased Movement Speed while Sprinting',
 DodgeRoll:'+{0} metres to Dodge Roll distance',
 ChronomancyCharges:'Skills have {0}% chance to not remove Charges but still count as consuming them',
 ChronomancyDebuffExpiry:'Debuffs on you expire {0}% faster'
}
const chronomancyFamilies=[
 ['ChronomancyDuration','suffix','技能效果持續時間','增加{0}%技能效果持續時間',[[45,[15,19]],[55,[20,29]],[78,[30,40]]]],
 ['ChronomancyCooldown','suffix','冷卻時間恢復率','增加{0}%冷卻時間恢復率',[[45,[12,17]],[55,[18,23]],[78,[24,30]]]],
 ['MovementVelocity','prefix','移動速度與減益緩速','增加{0}%移動速度\n減少{1}%你身上的減益效果緩速程度',[[65,[24,26],[10,15]],[70,[27,29],[16,20]],[78,[30,32],[21,25]]]],
 ['ChronomancySprint','prefix','衝刺移動速度','衝刺時增加{0}%移動速度',[[45,[10,14]],[78,[17,23]]]],
 ['DodgeRoll','prefix','閃避翻滾距離','閃避翻滾距離+{0}公尺',[[45,[.3,.4]],[78,[.4,.5]]]],
 ['ChronomancyCharges','suffix','消耗但不移除能量球','技能有{0}%的機率不會移除能量球，但依然會視為將其消耗',[[45,[7,10]],[78,[11,15]]]],
 ['ChronomancyDebuffExpiry','suffix','減益效果加快失效','你身上的減益效果加快{0}%失效',[[45,[50,69]],[78,[70,89]]]]
].map(([id,side,title,template,rows])=>({
 id:chronomancyGroups[id]||id,side,title:'時空術師 · '+title,key:'chronomancy|'+id,socketCraft:true,
 tiers:rows.map(([ilvlReq,...valueRange],index)=>({
  ilvlReq,displayTier:rows.length-index,valueRange,weight:1,template,englishTemplate:chronomancyEnglish[id],
  statText:template.replace(/\{(\d+)\}/g,(_,n)=>'('+valueRange[n].join('～')+')')
 }))
}))

// 台服 1.0 各職業特殊符文頁的詞綴表（2026-10 至 12 月存檔）。頁面沒有權重。
// https://poe2db.tw/tw/Kolrs_Hunt https://poe2db.tw/tw/Katlas_Gloom https://poe2db.tw/tw/Thruds_Might
// https://poe2db.tw/tw/Voranas_Carnage https://poe2db.tw/tw/Medveds_Tending
// 英文文字與互斥群組取自 1.0 遊戲資料 mods.json 的 groups。同組詞綴不能並存，包括基底原有詞綴。
// https://github.com/repoe-fork/poe2/blob/master/data/mods.json
const classModifierData={
 MarksmanProjectileDamage:['ProjectileDamage','{0}% increased Projectile Damage'],
 MarksmanMarkEffect:['CurseEffectiveness','{0}% increased Effect of your Mark Skills'],
 MarksmanProjectileSpeed:['ProjectileSpeed','{0}% increased Projectile Speed'],
 CriticalStrikeChanceIncrease:['CriticalStrikeChanceIncrease','{0}% increased Critical Hit Chance'],
 MarksmanPierce:['ChanceToPierce','+{0}% Surpassing chance to Pierce a target'],
 MarksmanExtraProjectile:['AdditionalProjectileChance','+{0}% Surpassing chance to fire an additional Projectile'],
 MarksmanTerrainChain:['ChainFromTerrain','Projectiles have {0}% chance to Chain an additional time from terrain'],
 MarksmanFork:['ForkingProjectiles','Projectiles have {0}% chance for an additional Projectile when Forking'],
 MarksmanMarkDuration:['MarkDuration','Mark Skills have {0}% increased Skill Effect Duration'],
 MarksmanMarkCastSpeed:['MarkUseSpeed','Mark Skills have {0}% increased Use Speed'],
 MarksmanMarkLevel:['IncreaseSocketedGemLevel','+{0} to Level of all Mark Skills'],
 MarksmanProjectileLevel:['IncreaseSocketedGemLevel','+{0} to Level of all Projectile Skills'],
 DecayIgnite:['IgniteEffect','{0}% increased Ignite Magnitude'],
 DecayBleed:['BleedingDamage','{0}% increased Magnitude of Bleeding you inflict'],
 DecayPoison:['PoisonEffect','{0}% increased Magnitude of Poison you inflict'],
 DecayAilment:['AilmentEffect','{0}% increased Magnitude of Ailments you inflict'],
 DecayFasterDamage:['FasterAilmentDamage','Damaging Ailments deal damage {0}% faster'],
 DecayAilmentDuration:['DamagingAilmentDuration','{0}% increased Duration of Damaging Ailments on Enemies'],
 DecayLeechFast:['LifeLeech','Leech {0}% of Physical Attack Damage as Life\nLeech Life {1}% faster'],
 DecayLeechSlow:['LifeLeech','Leech {0}% of Physical Attack Damage as Life\nLeech Life {1}% slower'],
 DecayLeechAmount:['LifeLeechAmount','{0}% increased amount of Life Leeched'],
 DecayWither:['WitheredEffect','{0}% increased Withered Magnitude'],
 DecayCurse:['CurseEffectiveness','{0}% increased Curse Magnitudes'],
 DecayExposure:['ExposureEffect','{0}% increased Exposure Effect'],
 DecayCurseDuration:['BaseCurseDuration','{0}% increased Curse Duration'],
 DecayCurseActivation:['CurseDelay','{0}% faster Curse Activation'],
 BerserkingMaximumRage:['MaximumRage','+{0} to Maximum Rage'],
 BerserkingWarcryDamage:['WarcryDamage','{0}% increased Damage with Warcries'],
 BerserkingWarcryPower:['WarcryPower','{0}% increased total Power counted by Warcries'],
 BerserkingArmourBreak:['ArmourBreakEffect','{0}% increased effect of Fully Broken Armour'],
 BerserkingGlory:['GloryGeneration','{0}% increased Glory generation'],
 BerserkingRageUse:['RageCost','{0}% increased Rage Cost Efficiency'],
 BerserkingRageLoss:['RageLossDelay','Inherent Rage loss starts {0} seconds later'],
 BerserkingRageWhenHit:['GainRage','Gain {0} Rage when Hit by an Enemy'],
 BerserkingWarcrySpeed:['WarcrySpeed','{0}% increased Warcry Speed'],
 BerserkingWarcryCooldown:['WarcryCooldownSpeed','{0}% increased Warcry Cooldown Recovery Rate'],
 BerserkingWarcryArea:['AreaOfEffect','Warcry Skills have {0}% increased Area of Effect'],
 BerserkingWarcryLife:['WarcryLifeRecovery','Recover {0}% of maximum Life when you use a Warcry'],
 BerserkingArmourBreakDuration:['ArmourBreakDuration','{0}% increased Armour Break Duration'],
 BerserkingCombo:['AdditionalComboChance','{0}% chance to build an additional Combo on Hit'],
 SoulLife:['MaximumLifeIncreasePercent','{0}% increased maximum Life'],
 SoulMana:['MaximumManaIncreasePercent','{0}% increased maximum Mana'],
 SoulSpirit:['MaximumSpiritIncreasePercent','{0}% increased Spirit'],
 SoulLifeAndMana:['IncreasedLife','+{0} to maximum Life\n+{1} to maximum Mana'],
 SoulAilmentDuration:['ReducedAilmentDuration','{0}% reduced Duration of Ailments on You'],
 SoulCriticalTaken:['ReducedCriticalStrikeDamageTaken','Hits against you have {0}% reduced Critical Damage Bonus'],
 SoulFireChaos:['FireAndChaosDamageResistance','+{0}% to Fire and Chaos Resistances'],
 SoulColdChaos:['ColdAndChaosDamageResistance','+{0}% to Cold and Chaos Resistances'],
 SoulLightningChaos:['LightningAndChaosDamageResistance','+{0}% to Lightning and Chaos Resistances'],
 DestructionPhysical:['PhysicalModifierEffect','{0}% increased Explicit Physical Modifier magnitudes'],
 DestructionFire:['ElementalModifierEffect','{0}% increased Explicit Fire Modifier magnitudes'],
 DestructionLightning:['ElementalModifierEffect','{0}% increased Explicit Lightning Modifier magnitudes'],
 DestructionCold:['ElementalModifierEffect','{0}% increased Explicit Cold Modifier magnitudes'],
 DestructionElemental:['ElementalModifierEffect','{0}% increased Explicit Elemental Damage Modifier magnitudes'],
 DestructionChaos:['ChaosModifierEffect','{0}% increased Explicit Chaos Modifier magnitudes'],
 DestructionMana:['ManaModifierEffect','{0}% increased Explicit Mana Modifier magnitudes'],
 DestructionSpeed:['SpeedModifierEffect','{0}% increased Explicit Speed Modifier magnitudes'],
 DestructionCritical:['CriticalModifierEffect','{0}% increased Explicit Critical Modifier magnitudes'],
}
const soulEnglish={Body_Armours_str:'Armour',Body_Armours_dex:'Evasion Rating',Body_Armours_int:'Energy Shield',Body_Armours_str_dex:'Armour and Evasion',Body_Armours_str_int:'Armour and Energy Shield',Body_Armours_dex_int:'Evasion and Energy Shield'}
function classModifier(id){
 const [name,slug]=id.split('|')
 if(slug)return ['BaseLocalDefencesAndLife','{0}% increased '+soulEnglish[slug]+'\n+{1} to '+(name==='SoulDefenceSpirit'?'Spirit':'maximum Mana'),slug]
 return classModifierData[id]
}
// weightless：遊戲資料的出現權重為 0，只供匯入辨識，不會抽到。
function classFamilies(prefix,label,rows,weightless=()=>false){
 return rows.map(([id,side,template,tiers])=>{const [group,english,slug]=classModifier(id);return {
  id:group,slug,side,title:label+' · '+template.replace(/\{\d+\}/g,'#'),key:prefix+'|'+id,socketCraft:true,
  tiers:tiers.map(([ilvlReq,...valueRange],index)=>({
   ilvlReq,displayTier:tiers.length-index,valueRange,weight:weightless(id)?0:1,template,englishTemplate:id==='BerserkingRageLoss'&&valueRange[0][1]===1?'Inherent Rage loss starts {0} second later':english,
   statText:template.replace(/\{(\d+)\}/g,(_,n)=>valueRange[n][0]===valueRange[n][1]?valueRange[n][0]:'('+valueRange[n].join('～')+')')
  }))
 }})
}
const marksmanFamilies=classFamilies('marksman','射手',[
 ['MarksmanProjectileDamage','prefix','增加{0}%投射物傷害',[[45,[11,20]],[65,[21,30]],[75,[31,40]]]],
 ['MarksmanMarkEffect','prefix','增加{0}%你的印記技能效果',[[45,[15,24]],[65,[25,39]]]],
 ['MarksmanProjectileSpeed','prefix','增加{0}%投射物速度',[[45,[11,20]],[65,[21,30]],[75,[31,40]]]],
 ['CriticalStrikeChanceIncrease','suffix','增加{0}%暴擊率',[[45,[16,21]],[65,[22,27]],[75,[28,34]]]],
 ['MarksmanPierce','suffix','有+{0}%滿溢機率穿透一個目標',[[45,[25,50]],[75,[51,100]]]],
 ['MarksmanExtraProjectile','suffix','+{0}%滿溢機率發射一發額外投射物',[[45,[23,36]],[65,[37,50]],[75,[51,66]]]],
 ['MarksmanTerrainChain','suffix','投射物有{0}%機率從地形額外連鎖一次',[[45,[10,19]],[75,[20,32]]]],
 ['MarksmanFork','suffix','投射物分裂時有{0}%機率發射1個額外投射物',[[45,[25,50]],[75,[51,100]]]],
 ['MarksmanMarkDuration','suffix','印記技能增加{0}%技能效果持續時間',[[45,[50,74]],[75,[75,100]]]],
 ['MarksmanMarkCastSpeed','suffix','增加{0}%印記技能的施法速度',[[45,[13,23]],[75,[24,39]]]],
 ['MarksmanMarkLevel','suffix','+{0}全部印記技能等級',[[45,[1,2]],[65,[3,4]]]],
 ['MarksmanProjectileLevel','suffix','+{0}全部投射物技能等級',[[45,[1,1]],[65,[2,2]]]]
])
const decayFamilies=classFamilies('decay','衰敗',[
 ['DecayIgnite','prefix','增加{0}%點燃幅度',[[45,[20,34]],[75,[35,50]]]],
 ['DecayBleed','prefix','增加{0}%你所施加之流血的幅度',[[45,[20,29]],[75,[30,42]]]],
 ['DecayPoison','prefix','增加{0}%你所施加之中毒的幅度',[[45,[20,29]],[75,[30,42]]]],
 ['DecayAilment','prefix','增加{0}%你所施加之異常狀態的幅度',[[45,[20,25]],[75,[26,32]]]],
 ['DecayFasterDamage','prefix','傷害型異常狀態造成傷害加速{0}%',[[45,[8,13]],[75,[14,20]]]],
 ['DecayAilmentDuration','suffix','增加{0}%敵人身上的傷害型異常狀態持續時間',[[45,[10,19]],[75,[20,30]]]],
 ['DecayLeechFast','suffix','以{0}%物理攻擊傷害偷取生命\n加快{1}%生命偷取速度',[[45,[8,12],[15,25]]]],
 ['DecayLeechSlow','suffix','以{0}%物理攻擊傷害偷取生命\n減緩{1}%生命偷取速度',[[45,[8,12],[15,25]]]],
 ['DecayLeechAmount','suffix','增加{0}%生命偷取量',[[45,[30,40]]]],
 ['DecayWither','suffix','增加{0}%凋零幅度',[[45,[15,24]],[75,[25,35]]]],
 ['DecayCurse','suffix','增加{0}%詛咒幅度',[[45,[15,21]],[75,[22,29]]]],
 ['DecayExposure','suffix','增加{0}%曝曬效果',[[45,[20,34]],[75,[35,50]]]],
 ['DecayCurseDuration','suffix','增加{0}%詛咒持續時間',[[75,[50,99]]]],
 ['DecayCurseActivation','suffix','詛咒啟動速度加快{0}%',[[75,[20,30]]]]
])
// 速度與暴擊前綴目前不會出現；魔力後綴不會出現在下列物理武器。
const destructionWithoutMana=/^(?:Claws|Daggers|One_Hand_|Two_Hand_|Spears|Flails|Quarterstaves|Crossbows|Talismans)/
const destructionRows=[
 ...[['Physical','物理',10,15],['Fire','火焰',15,20],['Lightning','閃電',15,20],['Cold','冰冷',15,20],['Elemental','元素傷害',15,20],['Chaos','混沌',15,20],['Mana','魔力',25,30]]
  .map(([id,name,lo,hi])=>['Destruction'+id,'suffix','增加{0}%變動'+name+'詞綴的大小',[[65,[lo,hi]]]]),
 ['DestructionSpeed','prefix','增加{0}%變動速度詞綴的大小',[[65,[25,30]]]],
 ['DestructionCritical','prefix','增加{0}%變動暴擊詞綴的大小',[[65,[20,30]]]]
]
const destructionFamilies=classFamilies('destruction','毀滅',destructionRows,id=>/Speed|Critical/.test(id))
const martialDestructionFamilies=classFamilies('destruction','毀滅',destructionRows,id=>/Speed|Critical|Mana/.test(id))
const berserkingFamilies=classFamilies('berserking','狂戰',[
 ['BerserkingMaximumRage','prefix','+{0}層最大盛怒',[[45,[4,7]],[75,[8,12]]]],
 ['BerserkingWarcryDamage','prefix','增加{0}%戰吼傷害',[[45,[20,34]],[65,[35,49]],[75,[50,75]]]],
 ['BerserkingWarcryPower','prefix','增加{0}%戰吼計算的總強度',[[45,[20,34]],[75,[35,55]]]],
 ['BerserkingArmourBreak','prefix','增加{0}%完全破甲的效果',[[45,[15,24]],[65,[25,39]],[75,[40,60]]]],
 ['BerserkingGlory','prefix','增加{0}%生成的榮耀',[[45,[20,49]],[75,[50,85]]]],
 ['BerserkingRageUse','prefix','增加{0}%盛怒消耗效用',[[45,[20,34]],[75,[35,60]]]],
 ['BerserkingRageLoss','suffix','盛怒的固有損失延後{0}秒開始',[[45,[1,1]],[75,[3,5]]]],
 ['BerserkingRageWhenHit','suffix','遭敵人擊中時，獲得{0}層盛怒',[[45,[4,5]],[75,[6,10]]]],
 ['BerserkingWarcrySpeed','suffix','增加{0}%戰吼速度',[[45,[23,36]],[75,[37,50]]]],
 ['BerserkingWarcryCooldown','suffix','增加{0}%戰吼冷卻時間恢復率',[[45,[23,36]],[75,[37,50]]]],
 ['BerserkingWarcryArea','suffix','戰吼技能增加{0}%範圍效果',[[45,[15,29]],[75,[30,50]]]],
 ['BerserkingWarcryLife','suffix','當你使用戰吼時恢復{0}%生命',[[45,[2,3]],[75,[4,5]]]],
 ['BerserkingArmourBreakDuration','suffix','增加{0}%護甲破壞持續時間',[[45,[50,99]],[75,[100,150]]]],
 ['BerserkingCombo','suffix','擊中時有{0}%機率額外累積一個連擊',[[45,[20,39]],[75,[40,60]]]]
])
// 胸甲防禦詞綴依基底防禦類型只出現對應一種。
const soulDefence={Body_Armours_str:'護甲值',Body_Armours_dex:'閃避值',Body_Armours_int:'能量護盾',Body_Armours_str_dex:'護甲值和閃避',Body_Armours_str_int:'護甲值和能量護盾',Body_Armours_dex_int:'閃避和能量護盾'}
const soulFamilies=classFamilies('soul','靈魂',[
 ['SoulLife','prefix','增加{0}%最大生命',[[65,[1,15]]]],
 ['SoulMana','prefix','增加{0}%最大魔力',[[65,[1,15]]]],
 ['SoulSpirit','prefix','增加{0}%精魂',[[65,[1,15]]]],
 ['SoulLifeAndMana','prefix','+{0}最大生命\n+{1}最大魔力',[[65,[19,189],[19,189]]]],
 ...Object.entries(soulDefence).flatMap(([slug,name])=>[
  ['SoulDefenceSpirit|'+slug,'prefix','增加{0}%'+name+'\n+{1}精魂',[[65,[6,52],[1,24]]]],
  ['SoulDefenceMana|'+slug,'prefix','增加{0}%'+name+'\n+{1}最大魔力',[[65,[6,52],[7,57]]]]
 ]),
 ['SoulAilmentDuration','suffix','減少{0}%你身上的異常狀態持續時間',[[65,[5,50]]]],
 ['SoulCriticalTaken','suffix','對你的擊中減少{0}%暴擊傷害加成',[[65,[10,99]]]],
 ...['火焰','冰冷','閃電'].map((name,n)=>['Soul'+['Fire','Cold','Lightning'][n]+'Chaos','suffix','+{0}%'+name+'和混沌抗性',[[65,[3,31]]]])
])
const weaponSlug=/^(?:Claws|Daggers|Wands|One_Hand_|Two_Hand_|Sceptres|Spears|Flails|Bows|Staves|Quarterstaves|Crossbows|Talismans|Traps)/
const classSocketPools=[
 {socket:'Uhtreds_Sidereus',label:'時空術師',english:'Chronomancy',slot:/^Boots(?:_|$)/,families:chronomancyFamilies},
 {socket:'Kolrs_Hunt',label:'射手',english:'Marksman',slot:/^Gloves(?:_|$)/,families:marksmanFamilies},
 {socket:'Katlas_Gloom',label:'衰敗',english:'Decay',slot:/^Gloves(?:_|$)/,families:decayFamilies},
 {socket:'Thruds_Might',label:'毀滅',english:'Destruction',slot:weaponSlug,families:destructionFamilies,familiesFor:slug=>destructionWithoutMana.test(slug)?martialDestructionFamilies:destructionFamilies},
 {socket:'Voranas_Carnage',label:'狂戰',english:'Berserking',slot:/^Helmets(?:_|$)/,families:berserkingFamilies},
 {socket:'Medveds_Tending',label:'靈魂',english:'Soul',slot:/^Body_Armours(?:_|$)/,families:soulFamilies}
]
function classPoolsFor(item){
 const slug=baseMap[item.base]||''
 return classSocketPools.filter(p=>p.slot.test(slug)&&(item.importingPools?.includes(p.socket)||hasSocketAugment(item,p.socket)))
}
function socketFamilies(item){
 const slug=baseMap[item.base]
 return classPoolsFor(item).flatMap(p=>p.familiesFor?.(slug)||p.families).filter(f=>!f.slug||f.slug===slug)
}
const socketPoolLabel=item=>classPoolsFor(item).map(p=>p.label).join('、')
function importedClassPools(item,lines){
 const slug=baseMap[item.base]||''
 return classSocketPools.filter(p=>p.slot.test(slug)&&lines.some(line=>new RegExp('^(?:\\{(?:rune|符文)\\}\\s*)?(?:可以?骰出'+p.label+'詞綴|Can roll '+p.english+' modifiers)(?:\\s*\\((?:rune|符文)\\))?$','i').test(line))).map(p=>p.socket)
}

// 阿德爾的四種符文：依台服「Mod Equivalencies」對照同階級詞綴，只轉化鑲嵌當下的詞綴。
// https://poe2db.tw/tw/Passion_of_Aldur
const aldurElements={Passion_of_Aldur:'火焰',Breath_of_Aldur:'冰冷',Ire_of_Aldur:'閃電',Betrayal_of_Aldur:'混沌'}
const aldurIds={火焰:'FireDamage',冰冷:'ColdDamage',閃電:'LightningDamage',混沌:'ChaosDamage'}
const ailmentElement={FreezeDamageIncrease:'冰冷',ShockChanceIncrease:'閃電',IgniteChanceIncrease:'火焰',FlammabilityMagnitude:'火焰'}
// 附加混沌傷害沒有自然詞綴，兩欄依序為單手與雙手由低到高十階。
const chaosAddedDamage=[
 [[[1,3],[3,5]],[[3,5],[7,11]],[[5,11],[13,19]],[[11,19],[23,29]],[[19,23],[31,37]],[[23,31],[41,53]],[[31,43],[59,71]],[[43,59],[73,97]],[[59,83],[101,131]],[[83,101],[137,157]]],
 [[[2,3],[5,7]],[[5,9],[11,17]],[[11,17],[19,29]],[[19,29],[31,41]],[[31,37],[43,53]],[[41,53],[59,79]],[[59,71],[83,107]],[[73,97],[113,149]],[[101,131],[151,197]],[[137,157],[199,239]]]
]
// 權杖附加傷害由低到高九階，混合詞綴與穿透只有一階。文字與數值皆取自同一對照表。
const chaosPresence=[[[1,2],[3,5]],[[3,5],[6,7]],[[6,7],[11,13]],[[8,11],[14,17]],[[12,13],[19,23]],[[14,17],[21,29]],[[17,19],[30,31]],[[20,23],[32,37]],[[24,29],[38,47]]]
const convertedFamily=mod=>mod.converted?.family
const familyTitle=f=>f.title||f.localizedTitle||(f.name||'').replace(/\{\d+\}/g,'#')
function elementOf(family){
 const text=familyTitle(family),found=['火焰','冰冷','閃電'].filter(name=>text.includes(name))
 return ailmentElement[family.id]||(found.length===1?found[0]:null)
}
function elementEquivalent(item,family,tier,from,target){
 const title=familyTitle(family),swapped=title.replaceAll(from,target),known=allFamilies(item),ailment=ailmentElement[family.id]
 const native=known.find(f=>f.side===family.side&&!!f.abyss===!!family.abyss&&(ailment?ailmentElement[f.id]===target:familyTitle(f)===swapped))
 const same=native?.tiers.find(t=>t.displayTier===tier.displayTier)
 if(same)return {family:native,tier:same}
 if(target!=='混沌'||ailment)return null
 // 額外傷害與穿透的混沌版本數值相同；附加傷害另有對照表。其餘尺度不推算。
 let bounds,wording=swapped
 if(title==='附加#至#'+from+'傷害'){
  const table=chaosScale(known.find(f=>familyTitle(f)==='附加#至#火焰傷害'))
  if(table&&family.tiers.length===table.length)bounds=t=>table[table.length-t.displayTier]
 }else if(/額外..傷害$|穿透.*抗性$/.test(title)&&!title.includes('至#')){
  bounds=ranges
  if(title.startsWith('以此武器造成的擊中會穿透'))wording='此武器的攻擊穿透#%的混沌抗性'
 }else if(title.startsWith('處於你存在範圍中的友方造成#至#')&&family.tiers.length===chaosPresence.length){
  bounds=t=>chaosPresence[chaosPresence.length-t.displayTier];wording='處於你存在範圍中的友方造成#至#附加攻擊混沌傷害'
 }else if(/^(?:Fire|Cold|Lightning)DamagePercentagePrefix$/.test(family.id)&&family.tiers.length===1&&title.includes('\n')){
  bounds=()=>[[86,99],[14,23]];wording='增加#%混沌傷害\n增加#%你所施加之異常狀態的幅度'
 }
 if(!bounds)return null
 const template=placeholders(wording),alias=wording!==swapped&&!title.includes('\n')?placeholders(swapped):undefined
 const made={id:aldurIds[from]===family.id?aldurIds[target]:family.id,key:'aldur|'+wording,name:wording,title:wording,side:family.side,abyss:family.abyss,socketCraft:true,
  tiers:family.tiers.map(t=>({ilvlReq:t.ilvlReq,displayTier:t.displayTier,valueRange:bounds(t),weight:0,template,alias,statText:rangeText(template,bounds(t))}))}
 return {family:made,tier:made.tiers.find(t=>t.displayTier===tier.displayTier)}
}
const placeholders=title=>{let n=0;return title.replace(/#/g,()=>'{'+n+++'}')}
const rangeText=(template,bounds)=>template.replace(/\{(\d+)\}/g,(_,n)=>bounds[n][0]===bounds[n][1]?bounds[n][0]:'('+bounds[n].join('～')+')')
// 以火焰最高階辨認單手或雙手尺度。
function chaosScale(fire){
 const best=fire?.tiers.find(t=>t.displayTier===1),top=best&&ranges(best)[1]?.[1]
 return top===154?chaosAddedDamage[0]:top===216?chaosAddedDamage[1]:null
}
function aldurConversion(item,socket){
 const target=aldurElements[socket],changes=[]
 if(item.rarity!==2)return {reason:'需要稀有武器',changes}
 for(const mod of item.mods.filter(m=>!m.kept)){
  const family=allFamilies(item).find(f=>f.key===mod.key),from=family&&elementOf(family)
  if(!from||from===target)continue
  const tier=family.tiers.find(t=>t.displayTier===mod.tier)
  if(!tier||mod.crafted)return {reason:'「'+(mod.text||familyTitle(family))+'」的階級或工藝來源待確認，無法轉化',changes}
  const match=elementEquivalent(item,family,tier,from,target)
  if(!match)return {reason:'「'+(mod.text||familyTitle(family))+'」沒有已核對的同階級'+target+'詞綴',changes}
  const before=ranges(tier),after=ranges(match.tier),old=mod.values?.length?mod.values:[mod.value]
  // 轉化後的數值未公布：保留在該階範圍內的相對位置。
  const values=after.map(([lo,hi],n)=>{const [a,b]=before[n]||[0,0];return b>a?Math.round(lo+(hi-lo)*Math.min(1,Math.max(0,((old[n]??a)-a)/(b-a)))):lo===hi?lo:Math.round((lo+hi)/2)})
  const template=match.tier.template||catalogTemplates(baseMap[item.base],match.family,match.tier)[0]
  changes.push({mod,next:{...mod,id:match.family.id,key:match.family.key,side:match.family.side,groups:undefined,values,value:values[0]??0,
   text:template?template.replace(/\{(\d+)\}/g,(_,n)=>String(values[n])):describe(match.family,values),
   ...(match.family.key.startsWith('aldur|')?{converted:{family:match.family}}:{converted:undefined})}})
 }
 return {reason:'',changes}
}
// 匯入：裝備文字列出阿德爾符文時，補上已轉化的混沌詞綴，並容許同元素詞綴重複。
function importedAldur(item,lines){
 const rules=globalThis.SOCKETABLES?.pools?.[baseMap[item.base]]||{}
 const clean=lines.map(line=>normalizeModText(line.replace(/^\{(?:rune|符文)\}\s*|\s*\((?:rune|符文)\)\s*$/gi,'')))
 return Object.keys(aldurElements).filter(id=>rules[id]&&[rules[id].effect,rules[id].english].some(text=>text&&clean.includes(normalizeModText(text))))
}
function aldurImportFamilies(item){
 if(!item.importingAldur?.includes('Betrayal_of_Aldur'))return []
 const made=new Map()
 for(const family of allFamilies(item)){
  const from=elementOf(family)
  if(!from||family.key.startsWith('aldur|'))continue
  const match=family.tiers.length&&elementEquivalent(item,family,family.tiers[0],from,'混沌')
  if(match&&match.family.key.startsWith('aldur|'))made.set(match.family.key,match.family)
 }
 return [...made.values()]
}
// 三種元素原本屬於不同群組，轉化後可並存；同組詞綴本來就不能重複者不在此列。
function importGroupConflict(item,mod,candidate){
 const merged=mod.id===candidate.id&&(item.importingAldur||[]).some(id=>{
  const target=aldurElements[id]
  return candidate.id===aldurIds[target]||ailmentElement[candidate.id]===target
 })
 return !merged&&modGroupConflict(mod,candidate)
}
function applyAldur(item,socket){
 const {reason,changes}=aldurConversion(item,socket)
 if(reason)throw Error(reason)
 return {...item,mods:item.mods.map(m=>changes.find(c=>c.mod===m)?.next||m)}
}
function hasSocketAugment(item,id){
 return (socketSlots(item)||[]).some(slot=>slot?.id===id)
}
function socketPoolWarning(item){
 const slot=(socketSlots(item)||[]).find(slot=>!classSocketPools.some(p=>p.socket===slot?.id&&p.slot.test(baseMap[item.base]||''))&&/可以骰出|可骰出|can roll .+ modifiers/i.test(slot?.effect||''))
 return slot?slot.name+'會改變詞綴池。完整權重待核對，暫停自動抽選與路線規劃。':''
}
function chronomancyActive(item){
 return /^Boots(?:_|$)/.test(baseMap[item.base]||'')&&hasSocketAugment(item,'Uhtreds_Sidereus')
}
function appendChosenAffix(item,family,tier,values){
 const valueRanges=ranges(tier)
 if(values.length!==valueRanges.length||!valueRanges.every(([lo,hi],index)=>{
  const value=values[index],digits=Math.max(...[lo,hi].map(n=>(String(n).split('.')[1]||'').length))
  return Number.isFinite(value)&&value>=lo&&value<=hi&&Math.abs(value*10**digits-Math.round(value*10**digits))<1e-8
 }))throw Error('請輸入符合該階級的詞綴數值')
 const template=tier.template||catalogTemplates(baseMap[item.base],family,tier)[0]
 const text=template?template.replace(/\{(\d+)\}/g,(_,n)=>String(values[n])):describe(family,values)
 return {...item,mods:[...item.mods,{
  id:family.id,key:family.key,side:family.side,tier:tier.displayTier,text,
  value:values[0]??0,values:[...values],socketCraft:!!family.socketCraft
 }]}
}

function isRavenTouched(item){
 return /^(驚懼飛掠|觀鳥者)$/.test(item.name||'')||
  (socketSlots(item)||[]).some(slot=>slot?.effect==='渡鴉所觸')||
  item.extra.some(line=>/^(渡鴉所觸|Raven-Touched)$/i.test(line))
}

function customBaseChoices(item){
 return [...naturalFamilies(item),...socketFamilies(item)].flatMap(family=>{
  const capacity=item.rarity===2?rareCap(item,family.side):item.rarity
  if(count(item,family.side)>=capacity||item.mods.some(mod=>modGroupConflict(mod,family)))return []
  return orderedTiers(family).filter(tier=>tier.ilvlReq<=item.level&&tier.weight>0).map(tier=>({family,tier}))
 })
}

function customBase(base,level,rarity,affixes,sockets=[]){
 if(!baseMap[base])throw Error('請選擇支援的基底')
 let item=create(base,level)
 if(item.block)throw Error(item.block)
 if(![0,1,2].includes(rarity)||rarity===2&&magicOnly(baseMap[base]))throw Error('此基底不支援所選稀有度')
 // 先鑲嵌再加詞綴，職業符文帶來的詞綴才能選。
 item=withCustomSockets({...item,rarity},sockets)
 for(const {key,tierNumber,values} of affixes){
  const choice=customBaseChoices(item).find(({family,tier})=>family.key===key&&tier.displayTier===tierNumber)
  if(!choice)throw Error('此詞綴與物等、位置或同組詞綴衝突')
  item=appendChosenAffix(item,choice.family,choice.tier,values)
 }
 return item
}

function previewSocketedJewel(item,jewel){
 if(!item.jewelSocket)throw Error('裝備需要已開啟的珠寶插槽')
 if(jewel&&(jewel.block||!jewelPool(baseMap[jewel.base])||jewel.rarity>2))
  throw Error('只支援已辨識的一般或時空流逝珠寶')
 const extra=item.extra.filter(line=>!line.startsWith('珠寶插槽：'))
 const socketedJewel=jewel?{base:jewel.base,name:jewel.name,mods:jewel.mods.map(mod=>({...mod}))}:null
 return {...item,socketedJewel,extra:[...extra,'珠寶插槽：'+(jewel?(jewel.name||jewel.base):'空')]}
}

// 規劃用：這件裝備鑲入指定符文需要的材料與鑲後狀態。插槽綁定的符文鑲上後不能取下或替換。
// https://poe2db.tw/tw/Socket-bound_Augments
function socketOption(item,id){
 const rule=globalThis.SOCKETABLES?.pools?.[baseMap[item.base]]?.[id],slots=socketSlots(item)
 if(!rule||!slots||item.block||item.jewelSocket||hasSocketAugment(item,id))return null
 const rune={id,...SOCKETABLES.items[id],...rule}
 let index=slots.indexOf(null),items=[rune.name],replaced=null
 if(index<0&&slots.length<baseSocketLimit(item.base)){index=slots.length;items=['巧匠石',rune.name]}
 else if(index<0){index=slots.findIndex(s=>s?.id&&!s.bound);replaced=slots[index]?.name}
 if(index<0)return null
 return {id,name:rune.name,items,replaced,apply:next=>{
  const updated=[...socketSlots(next)]
  updated[index]=rune
  return withSocketSlots(next,updated)
 }}
}
// 目標選單與規劃共用：尚未鑲嵌也列出該部位符文才能洗出的詞綴。
const slotClassPools=item=>classSocketPools.filter(p=>p.slot.test(baseMap[item.base]||'')&&globalThis.SOCKETABLES?.pools?.[baseMap[item.base]]?.[p.socket])
function runeForGoal(item,key){
 const found=slotClassPools(item).find(p=>socketFamilies({...item,sockets:[],extra:[],importingPools:[p.socket]}).some(f=>f.key===key))
 return found?{id:found.socket,name:SOCKETABLES.items[found.socket].name,label:found.label}:key.startsWith('aldur|')?{id:'Betrayal_of_Aldur',name:SOCKETABLES.items.Betrayal_of_Aldur.name,label:'轉化'}:null
}
// 目標需要的符文。後綴目標超過容量時，加入可多一條後綴的瑟雷的凱旋。
function plannedRunes(item,goals){
 const ids=new Set()
 for(const g of goals){
  const rune=!matches(item,g)&&!g.instill&&!g.stat&&runeForGoal(item,g.key)
  if(rune&&!rune.id.endsWith('_of_Aldur')&&!hasSocketAugment(item,rune.id))ids.add(rune.id)
 }
 if(!magicOnly(baseMap[item.base])&&goals.filter(g=>g.side==='suffix').length>rareCap(item,'suffix')&&socketOption(item,'Serles_Triumph'))ids.add('Serles_Triumph')
 return [...ids]
}
const socketStateKey=item=>(socketSlots(item)||[]).map(s=>s?.id).filter(id=>id==='Serles_Triumph'||classSocketPools.some(p=>p.socket===id)).sort().join('+')

const betrayalFamilyCache=new Map()
function betrayalFamilies(item){
 if(!globalThis.SOCKETABLES?.pools?.[baseMap[item.base]]?.Betrayal_of_Aldur)return []
 if(!betrayalFamilyCache.has(item.base))betrayalFamilyCache.set(item.base,aldurImportFamilies({base:item.base,level:item.level,rarity:2,mods:[],extra:[],importingAldur:['Betrayal_of_Aldur']}))
 return betrayalFamilyCache.get(item.base)
}
// 阿德爾只轉化鑲嵌當下的詞綴，所以先洗出其他元素的同階詞綴，最後再鑲。
// 每個組合指定一種來源元素，實際上任一來源元素都可以，因此成本偏高估。
function aldurVariants(item,goals,limit=6){
 const natural=allFamilies(item),known=goalFamilies(item),result=[]
 const element=f=>elementOf(f)||(familyTitle(f).includes('混沌')?'混沌':null)
 for(const [socket,target] of Object.entries(aldurElements)){
  const option=socketOption(item,socket)
  if(!option)continue
  let combos=[[]],usable=true
  for(const g of goals){
   const f=known.find(f=>f.key===g.key),from=f&&element(f)
   if(!from){combos=combos.map(c=>[...c,g]);continue}
   if(from!==target){usable=false;break}
   const choices=natural.some(n=>n.key===g.key)||matches(item,g)?[g]:[]
   if(!matches(item,g))for(const source of natural){
    const x=elementOf(source)
    if(!x||x===target||source.side!==f.side)continue
    const pairs=source.tiers.map(t=>({t,to:elementEquivalent(item,source,t,x,target)})).filter(p=>p.to?.family.key===g.key&&(!g.tier||p.t.displayTier<=g.tier))
    if(!pairs.length)continue
    // 只採保證達標的階級。最高階仍不保證時，換算所需的原始數值。
    const sure=pairs.filter(p=>(ranges(p.to.tier)[0]?.[0]??0)>=g.min).sort((a,b)=>b.t.displayTier-a.t.displayTier)[0]
    const best=[...pairs].sort((a,b)=>a.t.displayTier-b.t.displayTier)[0],[a,b]=ranges(best.t)[0]||[0,0],[lo,hi]=ranges(best.to.tier)[0]||[0,0]
    if(!sure&&hi<g.min)continue
    choices.push({key:source.key,title:familyTitle(source).replace(/\n/g,' '),side:source.side,tier:(sure||best).t.displayTier,
     min:sure?0:hi>lo?Math.ceil(a+(g.min-lo)/(hi-lo)*(b-a)):a,becomes:g})
   }
   if(!choices.length){usable=false;break}
   combos=combos.flatMap(c=>choices.filter(x=>!c.some(y=>y.key===x.key)).map(x=>[...c,x])).slice(0,24)
  }
  if(usable)for(const list of combos)if(list.some(g=>g.becomes))result.push({option,target,goals:list})
 }
 return result.sort((a,b)=>b.goals.filter(g=>matches(item,g)).length-a.goals.filter(g=>matches(item,g)).length).slice(0,limit)
}
