'use strict'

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
 id,side,title:'時空術師 · '+title,key:'chronomancy|'+id,socketCraft:true,
 tiers:rows.map(([ilvlReq,...valueRange],index)=>({
  ilvlReq,displayTier:rows.length-index,valueRange,template,englishTemplate:chronomancyEnglish[id],
  statText:template.replace(/\{(\d+)\}/g,(_,n)=>'('+valueRange[n].join('～')+')')
 }))
}))

function hasSocketAugment(item,id){
 return (socketSlots(item)||[]).some(slot=>slot?.id===id)
}
function socketPoolWarning(item){
 const slot=(socketSlots(item)||[]).find(slot=>/可以骰出|可骰出|can roll .+ modifiers/i.test(slot?.effect||''))
 return slot?slot.name+'會改變詞綴池。完整權重待核對，暫停自動抽選與路線規劃。':''
}
function chronomancyActive(item){
 return /^Boots(?:_|$)/.test(baseMap[item.base]||'')&&hasSocketAugment(item,'Uhtreds_Sidereus')
}
function chronomancyScenarios(item){
 if(!chronomancyActive(item)||item.block||item.mods.some(mod=>mod.forgemark)||item.rarity!==2)return []
 return chronomancyFamilies.flatMap(family=>{
  if(count(item,family.side)>=rareCap(item,family.side)||item.mods.some(mod=>modGroupConflict(mod,family)))return []
  return family.tiers.filter(tier=>tier.ilvlReq<=item.level).map(tier=>({family,tier}))
 })
}
function applyChronomancy(item,key,tierNumber,values){
 const result=chronomancyScenarios(item).find(({family,tier})=>family.key===key&&tier.displayTier===tierNumber)
 if(!result)throw Error('此時空術師詞綴不符合基底、物等或詞綴位置')
 return appendChosenAffix(item,result.family,result.tier,values)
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
 return naturalFamilies(item).flatMap(family=>{
  const capacity=item.rarity===2?rareCap(item,family.side):item.rarity
  if(count(item,family.side)>=capacity||item.mods.some(mod=>modGroupConflict(mod,family)))return []
  return family.tiers.filter(tier=>tier.ilvlReq<=item.level&&tier.weight>0).map(tier=>({family,tier}))
 })
}

function customBase(base,level,rarity,affixes){
 if(!baseMap[base])throw Error('請選擇支援的基底')
 let item=create(base,level)
 if(item.block)throw Error(item.block)
 if(![0,1,2].includes(rarity)||rarity===2&&magicOnly(baseMap[base]))throw Error('此基底不支援所選稀有度')
 item={...item,rarity}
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
