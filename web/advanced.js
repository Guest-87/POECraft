'use strict'

// 1.0.0 鞋子工藝資料。只收錄已由 poe2db.tw/tw/Essence_league 核對的台服名稱與數值。
// 完美一般精髓在鞋子上沒有對應效果；腐化精髓則是稀有裝備的移除後保證新增工藝。
const ADVANCED_DATA_VERSION='poe2db.tw 台服 1.0.0 · 2026-12-28 核對'
const ESSENCE_RULES=[
 ['lesser-life','低階肉體精髓','upgrade','IncreasedLife',[30,39]],
 ['life','肉體精髓','upgrade','IncreasedLife',[80,99]],
 ['greater-life','高階肉體精髓','upgrade','IncreasedLife',[100,119]],
 ['lesser-mana','低階心智精髓','upgrade','IncreasedMana',[25,34]],
 ['mana','心智精髓','upgrade','IncreasedMana',[65,79]],
 ['greater-mana','高階心智精髓','upgrade','IncreasedMana',[80,89]],
 ['lesser-defence','低階強化精髓','upgrade','DefencesPercent',[27,42]],
 ['defence','強化精髓','upgrade','DefencesPercent',[56,67]],
 ['greater-defence','高階強化精髓','upgrade','DefencesPercent',[68,79]],
 ['lesser-chaos','低階毀滅精髓','upgrade','ChaosResistance',[4,7]],
 ['chaos','毀滅精髓','upgrade','ChaosResistance',[8,11]],
 ['greater-chaos','高階毀滅精髓','upgrade','ChaosResistance',[16,19]],
 ['lesser-fire','低階隔絕精髓','upgrade','FireResistance',[11,15]],
 ['fire','隔絕精髓','upgrade','FireResistance',[21,25]],
 ['greater-fire','高階隔絕精髓','upgrade','FireResistance',[31,35]],
 ['lesser-cold','低階解凍精髓','upgrade','ColdResistance',[11,15]],
 ['cold','解凍精髓','upgrade','ColdResistance',[21,25]],
 ['greater-cold','高階解凍精髓','upgrade','ColdResistance',[31,35]],
 ['lesser-lightning','低階接地精髓','upgrade','LightningResistance',[11,15]],
 ['lightning','接地精髓','upgrade','LightningResistance',[21,25]],
 ['greater-lightning','高階接地精髓','upgrade','LightningResistance',[31,35]],
 ['lesser-rarity','低階豐裕精髓','upgrade','ItemFoundRarityIncrease',[6,10]],
 ['rarity','豐裕精髓','upgrade','ItemFoundRarityIncrease',[11,14]],
 ['greater-rarity','高階豐裕精髓','upgrade','ItemFoundRarityIncrease',[15,18]],
 ['hysteria','浮誇精髓','replace','MovementVelocity',[30,30]]
].map(([id,name,mode,family,range])=>({id,name,mode,family,range,crafted:true}))

const legacyEssenceRules=[...ESSENCE_RULES]
function catalogRules(slug){
 const rules=[...(globalThis.EQUIPMENT?.[slug]?.essences||[]),...(globalThis.EQUIPMENT?.[slug]?.liquids||[])].map(rule=>{
  if(!/^Empowered Spells inflict Corrupted Blood on\s+Hit equal to/.test(rule.template||''))return rule
  // Taiwan source itself is untranslated; retain the exact English matcher.
  const template='賦能法術擊中時造成等同於傷害{0}%的腐化之血'
  return {...rule,englishTemplate:rule.englishTemplate||rule.template,template,text:template.replace('{0}','('+rule.range.join('～')+')'),localizedPending:true}
 })
 return rules.some(r=>r.alloy)?rules:[...rules,...(typeof alloyCatalog!=='undefined'?alloyCatalog[slug]||[]:[])]
}
ESSENCE_RULES.push(...Object.keys(globalThis.EQUIPMENT||{}).flatMap(catalogRules))
function essenceRulesFor(i){const slug=typeof baseMap==='undefined'?'':baseMap[i.base];return globalThis.EQUIPMENT?.[slug]?catalogRules(slug):legacyEssenceRules}
const crystalOmens={prefix:'左旋結晶之兆',suffix:'右旋結晶之兆'}
const forgeMaterials=['鮮紅皮革','無救皮革','不死皮革','腥紅絲綢','艾爾德拉的血瓶']
const forgeGroups={armour:forgeMaterials.slice(0,3),weapon:['腥紅鐵錠','緋紅鐵錠','君王鐵錠'],jewelry:['朱紅金錠','燦燿金錠','永恆金錠']}
function forgeMaterial(i,mark){
 const {grade,vial}=mark,part=partMaterials(i)
 if(grade===4){const names=part.blood.filter(name=>!vial||bloodVialFaction[name]===vial);return names.length===1?names[0]:null}
 if(!part.bone||part.bone==='脊椎')return null
 if(part.bone==='顱骨')return grade===0?'粗劣血石':null
 const category=part.bone==='顎骨'?'weapon':part.bone==='鎖骨'&&!/Belt|腰帶/i.test(baseMap[i.base])?'jewelry':'armour'
 return grade===3?{armour:'腥紅絲綢',weapon:'腥紅樹脂',jewelry:'腥紅潤油'}[category]:forgeGroups[category][grade]
}
function bloodMarks(i,mod,f=null){
 const names=partMaterials(i).blood
 return names.map(name=>({mod,grade:4,vial:bloodVialFaction[name]})).filter(mark=>!f||f.factions?.includes(mark.vial)||!f.factions?.length&&names.length===1)
}
function forgeMarks(i,mod){return [...[0,1,2,3].map(grade=>({mod,grade})),...bloodMarks(i,mod)].filter(mark=>forgeMaterial(i,mark))}
const advancedMaterials=[...new Set(ESSENCE_RULES.map(x=>x.name)),...Object.values(crystalOmens),'破裂石',...new Set([...forgeMaterials,...Object.values(forgeGroups).flat(),...Object.keys(bloodVialFaction),'腥紅樹脂','腥紅潤油','粗劣血石'])]

// Pending marks occupy their existing affix slots until the bench is used.
function pendingForgeMarks(i){return i.mods.filter(m=>m.forgemark).map(mod=>({mod,...mod.forgemark}))}
function addForgeMark(i,mark,locked=[]){
 const pending=pendingForgeMarks(i)
 if(mark.mod.forgemark||!forgePreparation(i,[...pending,mark],locked))throw Error('此詞綴無法施加標記')
 const prepared=forgePreparation(i,[...pending,mark],locked)
 if(!forgeFeasible(prepared,[...pending,mark]))throw Error('沒有合法的重鑄候選組合')
 return {...i,mods:i.mods.map(m=>m===mark.mod?{...m,forgemark:{grade:mark.grade,vial:mark.vial}}:m)}
}
function reforgePending(i,locked=[],rng=Math.random){
 const marks=pendingForgeMarks(i)
 return forgeRoll(i,marks,locked,rng)
}
// 標記後一次重鑄；同側、群組、等級限制按目前資料建模。
function forgePreparation(i,marks,locked=[]){
 if(i.block||i.rarity!==2||i.mods.some(m=>m.fractured)||!marks.length)return null
 if(new Set(marks.map(x=>x.mod)).size!==marks.length||marks.filter(x=>x.grade===4).length>1||pendingForgeMarks(i).some(p=>!marks.some(m=>m.mod===p.mod&&m.grade===p.grade&&m.vial===p.vial)))return null
 for(const mark of marks){
  const {mod,grade}=mark
  if(!i.mods.includes(mod)||mod.kept||locked.includes(mod)||mod.desecrated||mod.crafted||!mod.key||!mod.side||!forgeMaterial(i,mark))return null
  if(grade===0&&i.level>64&&!jewelPool(baseMap[i.base])||grade===1&&i.level<35||grade===2&&i.level<50)return null
  if(grade===3&&(i.level>35||!mod.tier||mod.tier<=1))return null
  if(grade===4&&(i.level<65||mod.side!=='suffix'||!bloodFamilies(i).length))return null
 }
 return {...i,mods:i.mods.filter(m=>!marks.some(x=>x.mod===m))}
}
function forgePool(i,{mod,grade,vial}){
 if(grade===4){
  const faction=vial||bloodVialFaction[forgeMaterial(i,{mod,grade,vial})]
  if(!faction)return []
  return normalize(bloodFamilies(i).filter(f=>f.side==='suffix'&&!i.mods.some(m=>m.id===f.id)&&(f.factions?.includes(faction)||!f.factions?.length&&partMaterials(i).blood.length===1)).map(f=>({f,t:f.tiers[0],p:f.tiers[0].weight})))
 }
 const rows=pool(i,rareCap(i),0).filter(o=>o.f.side===mod.side)
 if(grade===3)return normalize(rows.filter(o=>o.f.key===mod.key&&o.t.displayTier===mod.tier-1))
 return normalize(rows.filter(o=>o.t.ilvlReq>=[0,35,50][grade]))
}
// Reserve distinct affix groups for all marks, including tier-upgrade marks.
function forgeFeasible(i,marks){
 const groups=marks.map(mark=>[...new Set(forgePool(i,mark).map(r=>r.f.id))])
 const assigned=new Map()
 function place(index,seen){
  for(const id of groups[index]){
   if(seen.has(id))continue
   seen.add(id)
   if(!assigned.has(id)||place(assigned.get(id),seen)){assigned.set(id,index);return true}
  }
  return false
 }
 return groups.every((_,index)=>place(index,new Set()))
}
function forgeSequencePool(i,mark,remaining=[]){
 const rows=forgePool(i,mark)
 if(!remaining.length)return rows
 const eligible=new Map()
 return normalize(rows.filter(row=>{
  if(!eligible.has(row.f.id))eligible.set(row.f.id,forgeFeasible({...i,mods:[...i.mods,{id:row.f.id,side:row.f.side}]},remaining))
  return eligible.get(row.f.id)
 }))
}
function forgeRoll(i,marks,locked=[],rng=Math.random){
 let next=forgePreparation(i,marks,locked)
 if(!next||!forgeFeasible(next,marks))throw Error('重鑄標記不合法或資料不足')
 for(const [index,mark] of marks.entries()){
  const rows=forgeSequencePool(next,mark,marks.slice(index+1))
  if(!rows.length)throw Error('重鑄沒有合法詞綴候選')
  next=roll(next,3,rows,rng)
  const mod=next.mods.at(-1)
  mod.fractured=true
 }
 return next
}

// 複合詞綴可能同時屬於兩個互斥群組；已在裝備上的詞綴由鍵值查回完整群組。
const modGroups=m=>m.groups||globalThis.sharedModGroups?.get(m.key)||[m.id]
function modGroupConflict(m,f){const own=modGroups(m);return modGroups(f).some(id=>own.includes(id))}
function essenceRule(i,id){return essenceRulesFor(i).find(x=>x.id===id||x.name===id)||((typeof baseMap==='undefined'||baseMap[i.base]?.startsWith('Boots'))?legacyEssenceRules.find(x=>x.id===id):null)}
function essenceFamily(i,rule){
 const slug=typeof baseMap==='undefined'?'':baseMap[i.base]
 const ordinary=typeof POOLS==='undefined'?allFamilies(i).filter(f=>!f.abyss):(POOLS[slug]||[])
 if(!rule.slug)return ordinary.find(f=>f.id===rule.family)
 if(slug!==rule.slug)return null
 if(rule.liquid)return {id:rule.family,key:'liquid|'+rule.family+'|'+rule.template,name:rule.template,title:rule.text,side:rule.side,tiers:[],essenceOnly:true,groups:rule.families,liquid:true}
 if(abyssEssence(rule))return {id:'EssenceAbyss',key:'EssenceAbyss|'+rule.side,name:rule.template,title:rule.text,side:rule.side,tiers:[],essenceOnly:true}
 const candidates=ordinary.filter(f=>f.id===rule.family&&f.side===rule.side)
 const exact=candidates.find(f=>f.name===rule.template||f.tiers.some(t=>catalogTemplates(slug,f,t).includes(rule.template)))
 if(exact)return exact
 // Old boot compatibility where a localized guaranteed defence effect uses the same family.
 if((!rule.alloy&&slug.startsWith('Boots')||eitherAttribute.test(rule.template||''))&&candidates.length===1)return candidates[0]
 return {id:rule.family,key:rule.family+'|'+rule.template,name:rule.template,title:essenceText(rule,rule.text),side:rule.side,tiers:[],essenceOnly:true,groups:rule.families}
}
const fractureEssence=rule=>rule?.name==='裂痕精髓'&&rule.family==='LocalMaximumQuality'
const abyssEssence=rule=>rule?.name==='深淵精髓'&&rule.family==='EssenceAbyss'
const supportedEssence=rule=>!rule.special||fractureEssence(rule)||abyssEssence(rule)
function ambiguousEssence(i,rule){return !rule.liquid&&!abyssEssence(rule)&&!!rule.slug&&new Set(essenceRulesFor(i).filter(r=>r.name===rule.name).map(r=>r.family+'|'+r.template)).size>1}
// 無限精髓只寫「力量、敏捷或智慧」，未公布抽選比例。各合法屬性以等機率暫估。
const eitherAttribute=/力量、敏捷或智慧/
const attributeName=rule=>/Strength/.test(rule.family)?'力量':/Dexterity/.test(rule.family)?'敏捷':'智慧'
const essenceText=(rule,text)=>text?.replace(eitherAttribute,attributeName(rule))
function essenceVariants(i,rule,omenSide=null,locked=[]){
 return essenceRulesFor(i).filter(r=>r.name===rule.name).map(r=>essenceAnalysis(i,r.id,omenSide,locked,true)).filter(a=>a.legal)
}
const essenceTargetCache=new Map()
function essenceTargets(i){
 const slug=baseMap[i.base]
 if(!globalThis.EQUIPMENT?.[slug])return []
 if(!essenceTargetCache.has(slug)){
  const families=new Map()
  for(const rule of essenceRulesFor(i)){
   if(!supportedEssence(rule)||abyssEssence(rule))continue
   const f=essenceFamily(i,rule)
   if(f?.essenceOnly)families.set(f.key,{...f,title:essenceText(rule,rule.text)})
  }
  essenceTargetCache.set(slug,[...families.values()])
 }
 return essenceTargetCache.get(slug)
}
function removableMods(i,side){return i.mods.filter(m=>!isFixed(m)&&(!side||m.side===side))}
function abyssEssenceAnalysis(i,rule,omenSide,locked){
 if(i.block||pendingForgeMarks(i).length||i.rarity!==2||i.mods.some(m=>m.crafted||m.desecrated))return {legal:false,reason:'需要尚無工藝或褻瀆詞綴的稀有物品',rule}
 const removed=removableMods(i,omenSide),branches=[]
 for(const mod of removed){
  const remaining=i.mods.filter(m=>m!==mod)
  for(const side of ['prefix','suffix']){
   if(remaining.filter(m=>m.side===side).length>=rareCap({...i,mods:remaining},side))continue
   const mark={id:'EssenceAbyss',key:'EssenceAbyss|'+side,side,text:'深淵領主印記',value:0,crafted:true,abyssMark:true,tier:null}
   branches.push({removed:mod,next:{...i,mods:[...remaining,mark]},p:1/(2*removed.length)})
  }
 }
 const mass=branches.reduce((sum,b)=>sum+b.p,0)
 if(!mass)return {legal:false,reason:nothingLeft(i,'無合法可移除詞綴或印記位置'),rule}
 for(const b of branches)b.p/=mass
 const risk=branches.filter(b=>locked.includes(b.removed)).reduce((sum,b)=>sum+b.p,0)
 return {legal:true,rule,removals:removed,branches,risk,success:1,empirical:true}
}
function essenceAnalysis(i,id,omenSide=null,locked=[],single=false){
 const rule=essenceRule(i,id)
 if(!rule)return {legal:false,reason:'未知精髓'}
 if(rule.liquid)return liquidAnalysis(i,rule,omenSide,locked)
 if(abyssEssence(rule))return abyssEssenceAnalysis(i,rule,omenSide,locked)
 if(!supportedEssence(rule))return {legal:false,reason:'特殊精髓規則待核對',rule}
 if(!single&&ambiguousEssence(i,rule)){
  const variants=essenceVariants(i,rule,omenSide,locked),own=variants.find(a=>a.rule.id===rule.id)
  if(!variants.length)return essenceAnalysis(i,id,omenSide,locked,true)
  return {...(own||variants[0]),variants,hit:own?1/variants.length:0,empirical:true}
 }
 const f=essenceFamily(i,rule)
 if(!f||f.abyss)return {legal:false,reason:'基底缺少對應一般詞綴',rule}
 if(i.block||pendingForgeMarks(i).length)return {legal:false,reason:i.block||'請先重鑄標記',rule,f}
 if(fractureEssence(rule)&&i.mods.some(m=>m.fractured))return {legal:false,reason:'已有破裂詞綴，裂痕精髓資格待確認',rule,f}
 if(omenSide&&rule.mode!=='replace')return {legal:false,reason:'升級精髓不移除詞綴',rule,f}
 if(i.mods.filter(m=>m.crafted).length>=(typeof craftedCap==='function'?craftedCap(i):1))
  return {legal:false,reason:'已達工藝詞綴上限，請先騰出一個工藝位置',rule,f}
 if(i.mods.some(m=>modGroupConflict(m,f)))return {legal:false,reason:'同組詞綴已存在，無法再加入保證詞綴',rule,f}
 if(rule.mode==='upgrade'){
  if(i.rarity!==1||typeof baseMap!=='undefined'&&magicOnly(baseMap[i.base]))return {legal:false,reason:'此精髓需要可升級為稀有的魔法物品',rule,f}
  if(count(i,f.side)>=rareCap(i,f.side))return {legal:false,reason:(f.side==='prefix'?'前綴':'後綴')+'沒有空位',rule,f}
  return {legal:true,rule,f,removals:[],risk:0,success:1}
 }
 if(i.rarity!==2)return {legal:false,reason:'此精髓只能對稀有物品使用',rule,f}
 if(omenSide&&!Object.hasOwn(crystalOmens,omenSide))return {legal:false,reason:'結晶之兆方向無效',rule,f}
 const removals=removableMods(i,omenSide)
 if(!removals.length)return {legal:false,reason:nothingLeft(i,omenSide?'指定方向沒有可移除詞綴':'沒有可移除詞綴'),rule,f}
 const openAfter=count(i,f.side)-Number(removals.every(m=>m.side===f.side))<rareCap(i,f.side)
 if(!openAfter)return {legal:false,reason:'部分移除結果無法為保證詞綴騰出位置',rule,f,removals}
 const threatened=removals.filter(m=>locked.includes(m))
 return {legal:true,rule,f,removals,threatened,risk:threatened.length/removals.length,success:1}
}
function liquidAnalysis(i,rule,omenSide=null,locked=[]){
 if(i.block||pendingForgeMarks(i).length||i.rarity!==2||!jewelPool(baseMap[i.base])||i.mods.some(m=>m.crafted))return {legal:false,reason:'需要尚無工藝詞綴的稀有對應珠寶',rule}
 if(omenSide)return {legal:false,reason:'液態情感與結晶預兆的搭配尚未確認',rule}
 const variants=essenceRulesFor(i).filter(r=>r.liquid&&r.name===rule.name),branches=[]
 // Model choices among legal remove/add pairs; the relative game weights are unknown.
 for(const variant of variants){
  if(variant.fractured&&i.mods.some(m=>m.fractured))continue
  const f=essenceFamily(i,variant)
  for(const mod of removableMods(i)){
   const remaining=i.mods.filter(m=>m!==mod)
   if(remaining.some(m=>modGroupConflict(m,f)))continue
   const item={...i,mods:remaining}
   if(count(item,f.side)>=rareCap(item,f.side))continue
   const values=variant.ranges.map(b=>b[0])
   const crafted={id:f.id,key:f.key,side:f.side,groups:variant.families,crafted:true,liquid:true,essence:variant.id,fractured:variant.fractured,capacitySide:variant.capacitySide,
    value:values[0]??0,values,tier:null,text:renderNumbers(variant.template,values)}
   branches.push({removed:mod,rule:variant,next:{...item,mods:[...remaining,crafted]},p:0})
  }
 }
 if(!branches.length)return {legal:false,reason:nothingLeft(i,'無合法移除與新增組合'),rule}
 for(const branch of branches)branch.p=1/branches.length
 const risk=branches.reduce((sum,b)=>sum+(locked.includes(b.removed)?b.p:0),0)
 return {legal:true,rule,f:essenceFamily(i,rule),branches,removals:[...new Set(branches.map(b=>b.removed))],risk,success:1,empirical:true}
}
function liquidGoalBranches(i,rule,goals,locked=[]){
 const a=liquidAnalysis(i,rule,null,locked)
 if(!a.legal||a.risk)return []
 return a.branches.flatMap(b=>{
  const mod=b.next.mods.at(-1),g=goals.find(g=>g.key===mod.key)
  if(!g||!b.rule.ranges.length)return [b]
  const [lo,hi]=b.rule.ranges[0],scale=valuePrecision([[lo,hi]])
  const low=Math.round(lo*scale),high=Math.round(hi*scale),first=g.tier?high+1:Math.max(low,Math.ceil(g.min*scale))
  const values=[[Math.min(high,first-1),Math.max(0,Math.min(high,first-1)-low+1)],[high,Math.max(0,high-first+1)]]
  return values.filter(([,count])=>count>0).map(([value,count])=>{
   const vals=[value/scale,...mod.values.slice(1)],next={...b.next,mods:[...b.next.mods.slice(0,-1),{...mod,value:vals[0],values:vals,text:renderNumbers(b.rule.template,vals)}]}
   return {...b,next,p:b.p*count/(high-low+1)}
  })
 })
}
function essenceValue(rule,rng=Math.random){
 const [lo,hi]=rule.range
 const scale=10**Math.max(...[lo,hi].map(v=>(String(v).split('.')[1]||'').length))
 return (Math.round(lo*scale)+Math.floor(rng()*(Math.round((hi-lo)*scale)+1)))/scale
}
function applyEssence(i,id,omenSide=null,locked=[],rng=Math.random,single=false){
 const a=essenceAnalysis(i,id,omenSide,locked,single)
 if(!a.legal)throw Error(a.reason)
 if(a.variants)return applyEssence(i,a.variants[Math.min(a.variants.length-1,Math.floor(rng()*a.variants.length))].rule.id,omenSide,locked,rng,true)
 if(a.branches){
  let chance=rng();const branch=a.branches.find(b=>(chance-=b.p)<=0)||a.branches.at(-1)
  if(locked.includes(branch.removed))throw Error('結果會移除指定保留詞綴')
  if(a.rule.liquid){
   const next=branch.next,s=branch.rule,mod=next.mods.at(-1),values=s.ranges.map(range=>essenceValue({range},rng))
   return {...next,mods:[...next.mods.slice(0,-1),{...mod,values,value:values[0]??0,text:renderNumbers(s.template,values)}]}
  }
  return branch.next
 }
 let removed=null,mods=[...i.mods]
 if(a.removals.length){
  removed=a.removals[Math.floor(rng()*a.removals.length)]
  mods=mods.filter(m=>m!==removed)
  if(locked.includes(removed))throw Error('結果會移除指定保留詞綴')
 }
 const vals=a.rule.ranges?.map(range=>essenceValue({range},rng))
 const value=vals?.[0]??essenceValue(a.rule,rng)
 mods.push({id:a.f.id,key:a.f.key,side:a.f.side,groups:a.rule.families,value,values:vals||[value],tier:null,crafted:true,fractured:fractureEssence(a.rule),fracturable:!!a.f.tiers?.length,essence:a.rule.id,
  text:a.rule.template?essenceText(a.rule,a.rule.template).replace(/\{(\d+)\}/g,(_,n)=>String(vals?.[+n]??0)):a.f.title+' '+value+(a.f.id.includes('Resistance')||a.f.id.includes('Percent')||a.f.id==='MovementVelocity'||a.f.id==='ItemFoundRarityIncrease'?'%':'')})
 return {...i,rarity:2,mods,essenceRemoved:removed}
}

function fractureEligible(m){
 return !!(m&&m.side&&m.key&&!m.fractured&&!m.desecrated&&m.fracturable!==false&&(!m.crafted||m.fracturable===true))
}
function fractureAnalysis(i,target=null,locked=[]){
 if(i.block)return {legal:false,reason:i.block,eligible:[]}
 if(i.rarity!==2)return {legal:false,reason:'破裂石只能用於稀有物品',eligible:[]}
 if(i.mods.some(m=>m.fractured))return {legal:false,reason:'物品已有破裂詞綴，不能再次使用破裂石',eligible:[]}
 const possible=i.mods.filter(fractureEligible),eligible=possible.filter(m=>!m.kept)
 if(i.mods.some(m=>m.crafted&&!m.desecrated&&m.fracturable==null))return {legal:false,reason:'工藝詞綴破裂資格待核對',eligible}
 if(possible.length<4)return {legal:false,reason:'至少需要四條可破裂詞綴',eligible}
 if(!eligible.length)return {legal:false,reason:nothingLeft(i,''),eligible}
 const wanted=typeof target==='string'?eligible.filter(m=>m.key===target):target&&eligible.includes(target)?[target]:[]
 const protectedFailure=eligible.filter(m=>locked.includes(m)&&!wanted.includes(m))
 return {legal:true,eligible,wanted,p:wanted.length/eligible.length,
  failure:1-wanted.length/eligible.length,protectedFailure,
  note:'褻瀆、既有破裂及未確認資格的特殊工藝詞不列入可破裂候選；已對應一般詞綴池的精髓工藝可破裂'}
}
function applyFracture(i,target=null,rng=Math.random){
 const a=fractureAnalysis(i,target)
 if(!a.legal)throw Error(a.reason)
 const chosen=a.eligible[Math.floor(rng()*a.eligible.length)]
 return {...i,mods:i.mods.map(m=>m===chosen?{...m,fractured:true,original:m,text:'破裂 · '+m.text}:m),fractureHit:a.wanted.includes(chosen)}
}

// 有限狀態的期望成本求解器。允許失敗分支回到舊狀態，透過值迭代求目前模型內最低期望成本。
function solveExpectedGraph({start,states,terminal,actions,iterations=400,tolerance=1e-10}){
 const values=new Map(states.map(s=>[s,0])),policy=new Map()
 let lastDelta=Infinity
 for(let round=0;round<iterations;round++){
  let delta=0
  for(const s of states){
   if(terminal(s))continue
   let best=Infinity,bestAction=null
   for(const a of actions(s)){
    if(!(a.cost>=0)||!a.outcomes?.length||Math.abs(a.outcomes.reduce((n,o)=>n+o.p,0)-1)>1e-9)continue
    let v=a.cost,valid=true
    for(const o of a.outcomes){
     if(o.p===0)continue
     const next=values.get(o.state)
     if(!(o.p>=0)||next===undefined){valid=false;break}
     v+=o.p*next
    }
    if(valid&&v<best){best=v;bestAction=a}
   }
   const old=values.get(s)
   values.set(s,best);if(bestAction)policy.set(s,bestAction)
   if(Number.isFinite(old)!==Number.isFinite(best))delta=Infinity
   if(Number.isFinite(old)&&Number.isFinite(best))delta=Math.max(delta,Math.abs(old-best))
  }
   lastDelta=delta
   if(delta<tolerance)break
 }
 const cost=values.get(start),reachable=Number.isFinite(cost)&&lastDelta<tolerance&&!!policy.get(start)
 return {cost:reachable?cost:Infinity,policy,values,reachable}
}

function priceOf(prices,name){const v=prices instanceof Map?prices.get(name):prices?.[name];return Number.isFinite(v)&&v>0?v:null}
function valueChance(range,min){
 const [lo,hi]=range
 return min<=lo?1:min>hi?0:null
}
function advancedPlan(i,goals,need,locked,prices,budget,replaceBase=false,grade=0,rebuild=null){
 const missing=goals.filter(g=>!matches(i,g)),routes=[],missingPrices=new Set()
 const considered=goals
 const retry=replaceBase&&!locked.length
 for(const g of considered){
  const family=allFamilies(i).find(f=>f.key===g.key)
  if(!family)continue
  for(const rule of (missing.includes(g)&&!g.tier?essenceRulesFor(i).filter(r=>!r.liquid&&r.family===family.id&&essenceFamily(i,r)?.key===family.key):[])){
   const a=essenceAnalysis(i,rule.id,null,locked),price=priceOf(prices,rule.name)
   const share=a.hit??1,value=valueChance(rule.range,g.min||0),chance=!share?0:value==null?null:value*share
   if(a.legal&&chance!==0&&!price)missingPrices.add(rule.name)
   if(a.legal&&chance!==0)routes.push({kind:'essence',title:rule.name+(share<1?'嘗試「':'保證「')+g.title+'」'+(share<1?'（屬性抽選為等機率估計）':''),materials:[rule.name],risk:a.risk||0,
    legal:true,p:chance,cost:price,expected:!a.risk&&price&&chance===1?price:null,
    stop:chance==null?'保證數值範圍涵蓋門檻，但缺少數值 roll 分布；不估成功率或重試成本':null,rule:rule.id})
   if(rule.mode==='replace')for(const side of ['prefix','suffix']){
    const x=essenceAnalysis(i,rule.id,side,locked),omen=crystalOmens[side],op=priceOf(prices,omen)
    if(x.legal&&chance!==0){if(!op)missingPrices.add(omen);if(!price)missingPrices.add(rule.name)}
    if(x.legal&&chance!==0)routes.push({kind:'essence',risk:x.risk,title:omen+'指定移除後使用'+rule.name,
     materials:[omen,rule.name],legal:true,p:chance,cost:price&&op?price+op:null,
     expected:!x.risk&&price&&op&&chance===1?price+op:null,rule:rule.id,side})
   }
  }
  const existing=i.mods.find(m=>matches({mods:[m]},g)&&fractureEligible(m))
  if(existing&&!existing.fractured){
   const f=fractureAnalysis(i,existing,locked),price=priceOf(prices,'破裂石')
   if(f.legal&&!price)missingPrices.add('破裂石')
   if(f.legal)routes.push({kind:'fracture',title:'以破裂石鎖定「'+g.title+'」',materials:['破裂石'],p:f.p,cost:price,
    ...retryStats([{cost:price,p:f.p}],budget,retry?rebuild:null),
    stop:retry?(rebuild==null?'缺重建材料費，只計一次':'失敗後換底重建，預算不足即停止'):'破裂到其他詞綴即停止；破裂不可逆，不能在原基底重試',target:existing})
  }
  if(missing.includes(g)&&!family.abyss){
   const p=targetChance(directed(i,grade),g),name=(grades[grade]||'')+'崇高石',price=priceOf(prices,name)
   if(p>0&&!price)missingPrices.add(name)
   if(p>0)routes.push({kind:'exalt',title:'直接新增「'+g.title+'」',materials:[name],p,cost:price,
    expected:null,stop:'只顯示下一步；錯詞會改變後續詞池，未把 1/p 當成完整重試成本'})
  }
 }
 routes.sort((a,b)=>Number(a.expected==null)-Number(b.expected==null)||(a.expected??a.cost??Infinity)-(b.expected??b.cost??Infinity)||b.p-a.p)
 let status=routes.length?'ok':missing.length?'unreachable':'done',message=routes.length?'只比較已建模且合法的裝備路線，不宣稱全域最優':missing.length?'目前狀態沒有可達的已建模路線':'目前已達標，沒有合法或必要的後續工藝'
 if(missingPrices.size){status=routes.some(r=>r.expected!=null)?status:'missing-price';message+='；缺價：'+[...missingPrices].join('、')}
 if(Number.isFinite(budget)&&budget>0&&routes.some(r=>r.cost!=null)&&routes.every(r=>(r.cost??Infinity)>budget)){status='over-budget';message+='；所有已知單步成本均超過預算'}
 return {status,routes,missingPrices:[...missingPrices],message,need,version:ADVANCED_DATA_VERSION,limits:['深淵及重鑄分布未經遊戲樣本驗證，另列估計','混合搜尋只比較已建模的錯詞補救與停損策略','換底費用採使用者填寫的金額，未填時只計單輪']}
}

// 每輪只支付實際走到的步驟。任一步失敗即停，或換底重建同一起點。
function recoverableStats(path,budget,rebuild){
 const retry=Number.isFinite(rebuild)&&rebuild>=0
 let reach=1,cost=0,p=1,spent=0,total=0
 for(const step of path){
  const {p:hit,cost:attempt,recovery,reroll,recoverP=1}=step
  const average=attempt+(reroll?(1-reroll.firstP)*reroll.cost:0)
  spent+=p*average
  p*=hit
  total+=attempt
  if(recovery!=null){
   const exit=recoverP===1?hit:1-(1-hit)*recoverP
   cost+=reach*(average+(1-hit)*recovery)/exit
   if(recoverP!==1)reach*=hit/exit
  }
  else {cost+=reach*average;reach*=hit}
 }
 const expected=reach===1?cost:retry?(cost+(1-reach)*rebuild)/reach:null
 const minimum=path.map((_,k)=>path.slice(k).reduce((sum,x)=>sum+x.cost,0))
 const memo=new Map()
 function chance(k,left,depth){
  if(k===path.length)return 1
  if(left+1e-9<minimum[k])return 0
  const {p:hit,cost:attempt,recovery,reroll,recoverP=1}=path[k]
  if(k===path.length-1&&recovery!=null&&!reroll&&(!retry||recoverP===1)){
   const tries=1+Math.floor((left-attempt+1e-9)/(attempt+recovery))
   const loop=(1-hit)*recoverP
   return hit*(1-loop**tries)/(1-loop)
  }
  if(depth>200||memo.size>=4096)return NaN
  const key=k+'|'+left
  if(memo.has(key))return memo.get(key)
  const failCost=attempt+(reroll?.cost||0)
  let result
  if(reroll){
   const first=reroll.firstP
   result=first*chance(k+1,left-attempt,depth+1)
   if(left+1e-9>=failCost)result+=(hit-first)*chance(k+1,left-failCost,depth+1)
  }else result=hit*chance(k+1,left-attempt,depth+1)
  if(hit<1){
   if(recovery!=null){
    result+=(1-hit)*recoverP*chance(k,left-failCost-recovery,depth+1)
    if(retry&&recoverP<1)result+=(1-hit)*(1-recoverP)*chance(0,left-failCost-recovery-rebuild,depth+1)
   }
   else if(retry)result+=(1-hit)*chance(0,left-failCost-rebuild,depth+1)
  }
  memo.set(key,result)
  return result
 }
 const within=Number.isFinite(budget)?chance(0,budget,0):null
 return {expected,within:Number.isFinite(within)?Math.min(1,within):null,spent,p,total}
}
function retryStats(path,budget,rebuild){
 if(!path.length||path.some(x=>!(x.cost>0&&x.p>0&&x.p<=1)||x.recovery!=null&&!(Number.isFinite(x.recovery)&&x.recovery>=0)||x.recoverP!=null&&!(x.recoverP>0&&x.recoverP<=1)))return {expected:null,within:null}
 if(path.some(x=>x.recovery!=null||x.reroll))return recoverableStats(path,budget,rebuild)
 let p=1,spent=0,total=0
 const failures=[]
 for(const step of path){
  total+=step.cost
  spent+=step.cost*p
  if(step.p<1)failures.push({cost:total+rebuild,p:p*(1-step.p)})
  p*=step.p
 }
 const retry=Number.isFinite(rebuild)&&rebuild>=0
 const expected=p===1?spent:retry?(spent+(1-p)*rebuild)/p:null
 // 依第一次失敗的位置展開預算遞迴。超過限制時不回報截斷值。
 const memo=new Map()
 function chance(left,depth){
  if(left+1e-9<total)return 0
  if(!retry||!failures.length)return p
  if(failures.length===1)return 1-(1-p)**(1+Math.floor((left-total+1e-9)/failures[0].cost))
  if(depth>100||memo.size>=500)return NaN
  if(memo.has(left))return memo.get(left)
  let value=p
  for(const f of failures){
   value+=f.p*chance(left-f.cost,depth+1)
   if(!Number.isFinite(value))return NaN
  }
  memo.set(left,value)
  return value
 }
 const within=Number.isFinite(budget)?chance(budget,0):null
 return {expected,within:Number.isFinite(within)?within:null,spent,p,total}
}

// 依原裝備循環與換底重建機率估算每一步的材料消耗；失敗停損則以單輪期望呈現。
function routeQuantities(path,rebuild){
 let reach=1
 const stages=path.map(step=>{
  const loop=step.recovery!=null?(1-step.p)*(step.recoverP??1):0
  const attempts=reach/(1-loop)
  const arrivals=reach
  if(!(step.recovery!=null&&(step.recoverP??1)===1))reach*=step.p/(1-loop)
  return {step,attempts,arrivals}
 })
 const complete=reach===1||Number.isFinite(rebuild)&&rebuild>=0
 const scale=complete?1/reach:1
 const totals=new Map()
 let operations=0
 const steps=stages.map(({step,attempts,arrivals})=>{
  const usage=new Map(),add=(items,count)=>{if(count>0)for(const name of items||[])usage.set(name,(usage.get(name)||0)+count)}
  attempts*=scale;arrivals*=scale
  add(step.items,attempts)
  operations+=attempts*(1+(step.reroll?1-step.reroll.firstP:0)+(step.recovery!=null&&step.recoveryItems?.length?1-step.p:0))
  if(step.reroll)add(step.reroll.items||[echo],attempts*(1-step.reroll.firstP))
  if(step.recovery!=null)add(step.recoveryItems,attempts*(1-step.p))
  for(const [name,count] of usage)totals.set(name,(totals.get(name)||0)+count)
  return {attempts,retries:Math.max(0,attempts-arrivals),usage:[...usage]}
 })
 return {steps,totals:[...totals],operations,complete,reach,rebuilds:complete&&Number.isFinite(rebuild)?Math.max(0,(1-reach)/reach):0}
}
const catalystTypes=[
 ['血肉催化劑','life','生命'],['神經催化劑','mana','魔力'],['甲殼催化劑','defences','護甲／閃避／能量護盾'],
 ['適性催化劑','attribute','能力值'],['索伏的催化劑','fire','火焰'],['托沃的催化劑','cold','冰冷'],
 ['艾許的催化劑','lightning','閃電'],['烏爾尼多的催化劑','physical','物理'],['掠奪催化劑','attack','攻擊'],
 ['嘶鳴催化劑','caster','法術'],['夏烏拉的催化劑','chaos','混沌'],['飛掠催化劑','speed','速度'],['死靈催化劑','minion','召喚物']
].map(([name,tag,label])=>({name,tag,label}))
const qualityInfusers={'護甲片':'瓦爾護甲鍛造師的灌注器','磨刀石':'瓦爾鐵匠的灌注器','奧術蝕刻師':'瓦爾奧術師的灌注器',catalyst:'瓦爾催化灌注器'}
const qualityMaterials=[...Object.values(qualityInfusers),'護甲片','磨刀石','奧術蝕刻師','玻璃彈珠',...catalystTypes.flatMap(c=>[c.name,'精製'+c.name])]
// 1.0 已停止掉落，身上既有的仍可使用。重組之兆已移除，不收錄。
// https://poe2source.com/learn/poe2/crafting/omens
const homogenisingOmens={2:'均勻加冕之兆',3:'均勻喜悅之兆'}
const alchemyOmens={prefix:'左旋煉金之兆',suffix:'右旋煉金之兆'}
const retiredOmens=new Set(['左旋加冕之兆','右旋加冕之兆','大幅廢止之兆','腐化之兆',...Object.values(homogenisingOmens),...Object.values(alchemyOmens)])
const finishingOmens=['祝福之兆','聖化之兆','催化喜悅之兆']
function qualityMaterial(i){
 const slug=baseMap[i.base]||''
 if(/^(Rings|Amulets)$/.test(slug))return 'catalyst'
 if(jewelPool(slug))return 'refined'
 if(/^(Wands|Staves|Sceptres)$/.test(slug))return '奧術蝕刻師'
 if(/^(Life_Flasks|Mana_Flasks)$/.test(slug))return '玻璃彈珠'
 if(/^(Boots|Body_Armours|Helmets|Gloves|Tower_Shields|Crest_Shields|Targes|Bucklers)/.test(slug))return '護甲片'
 if(/Sword|Axe|Mace|Bows|Crossbows|Daggers|Claws|Spears|Flails|Quarterstaves|Talismans/.test(slug))return '磨刀石'
 return null
}
function qualityState(i){
 if(i.quality)return i.quality
 const line=i.extra?.find(t=>/^品質/.test(t))||''
 const amount=Number(line.match(/[:：]\s*\+?(\d+)%/)?.[1])||0
 const type=catalystTypes.find(c=>line.includes(c.name)||line.includes(c.label)||new RegExp('\\b'+c.tag+'\\b','i').test(line))
 return {amount,tag:type?.tag||null}
}
// 1.0 起裝備品質硬上限 50%（outputlag、poe2fun、timesaver 三處一致）。
// 每次增量依物品等級而異，未公布完整表格；物等 82 約 20 個補滿 20%，低物等更少。
const QUALITY_HARD_CAP=50
const qualityAssumptions={gain:1,infuserGain:1,corrupt:.5}
// 固定每次增量下的補滿次數；瓦爾灌注器每次可能汙染，汙染即停。
function qualityPlan(from,to,gain){return to>from?Math.ceil((to-from)/gain):0}
function infuserPlan(from,to,gain,corrupt){
 const uses=qualityPlan(from,to,gain),stay=1-corrupt
 // 最後一次即使汙染，品質仍已加上，所以只需前面各次不汙染。
 return {uses,reach:uses?stay**(uses-1):1,clean:stay**uses,expectedUses:!uses?0:corrupt?(1-stay**uses)/corrupt:uses}
}
function qualityLimit(i){
 const ring=/^(裂痕戒指|裂隙戒指|裂痕之戒|Breach Ring)$/.test(i.base)
 const refined=/精製.*(?:裂痕|裂隙).*戒指/.test(i.base)
 const extra=i.mods.filter(m=>m.id==='LocalMaximumQuality').reduce((n,m)=>n+Math.max(0,m.value),0)
 return Math.min(QUALITY_HARD_CAP,(refined?45:ring?40:20)+extra)
}
function setQuality(i,amount,tag=null){
 const type=catalystTypes.find(c=>c.tag===tag)
 const extra=(i.extra||[]).filter(line=>!/^品質/.test(line))
 if(amount)extra.push('品質：+'+amount+'%'+(type?'（'+type.label+'）':''))
 return {...i,quality:{amount,tag},extra}
}
function qualityChange(i,name,gain=1){
 const material=qualityMaterial(i),state=qualityState(i),catalyst=catalystTypes.find(c=>name===c.name||name==='精製'+c.name)
 if(i.block||i.mods.some(m=>m.forgemark)||!Number.isInteger(gain)||gain<1||gain>20)return null
 const legal=catalyst?(material==='catalyst'&&name===catalyst.name||material==='refined'&&name==='精製'+catalyst.name):material===name
 if(!legal)return null
 const tag=catalyst?.tag||null,base=state.tag===tag?state.amount:0,max=qualityLimit(i)
 if(base>=max)return null
 return setQuality(i,Math.min(max,base+gain),tag)
}
function infuseQuality(i,name,gain,corrupt=false){
 const material=qualityMaterial(i),q=qualityState(i),maximum=Math.min(QUALITY_HARD_CAP,qualityLimit(i)+10)
 if(i.block||i.mods.some(m=>m.forgemark)||qualityInfusers[material]!==name||!Number.isInteger(gain)||gain<1||gain>10||q.amount>=maximum||material==='catalyst'&&!q.tag)return null
 const next=setQuality(i,Math.min(maximum,q.amount+gain),q.tag)
 return corrupt?{...next,corrupted:true,block:'已汙染 · 一般工藝已停止',extra:[...next.extra,'已汙染']}:next
}
function implicitMaximumChance(i){
 if(i.implicitUnknown||!i.implicitRolls?.length)return null
 return i.implicitRolls.reduce((p,s)=>p*s.bounds.reduce((q,b)=>q/(Math.round((b[1]-b[0])*valuePrecision([b]))+1),1),1)
}
function catalystRows(i,grade=0,side=null){
 const q=qualityState(i)
 if(!q.tag||!q.amount||!['catalyst','refined'].includes(qualityMaterial(i)))return []
 const rows=outcomes(i,3,grade).filter(o=>!side||o.f.side===side)
 if(rows.some(o=>!Array.isArray(o.t.tags)))return []
 // Community 20% and 40% benchmarks; interpolation is a documented estimate.
 const multiplier=1+.2*Math.min(q.amount,20)+.125*Math.max(0,q.amount-20)
 return normalize(rows.map(o=>({...o,p:o.p*(o.t.tags.includes(q.tag)?multiplier:1)})))
}
function modTags(i,mod){
 if(mod.abyssMark||mod.forgemark)return null
 const f=allFamilies(i).find(f=>f.key===mod.key),tiers=f?.tiers.filter(t=>!mod.tier||t.displayTier===mod.tier)||[]
 const tags=tiers.length?tiers[0].tags:mod.essence&&essenceRule(i,mod.essence)?.tags
 return Array.isArray(tags)?tags:null
}
// 「相同種類」依社群共用標籤的解讀：候選至少有一個標籤與現有詞綴相同，相對權重不變。
function homogenisingRows(i,action,grade=0){
 if(!homogenisingOmens[action]||!i.mods.length)return []
 const known=i.mods.map(m=>modTags(i,m))
 if(known.some(tags=>!tags))return []
 const tags=new Set(known.flat()),rows=outcomes(i,action,grade)
 if(rows.some(o=>!Array.isArray(o.t.tags)))return []
 const legal=rows.filter(o=>o.t.tags.some(tag=>tags.has(tag)))
 return legal.length?normalize(legal):[]
}
// 煉金石捨棄原詞綴，逐條抽滿四條；預兆先填滿指定方向。
function alchemyReason(i){
 return i.block||(i.rarity>1||magicOnly(baseMap[i.base])?'需要可成為稀有的普通或魔法裝備':i.mods.some(m=>m.fractured||m.forgemark)?'破裂或標記詞綴的處理待核對':totalRareCap(i)<4?'此部位的詞綴數量待核對':'')
}
function alchemyRows(i,side,added=0){
 const rows=outcomes(i,3)
 return side&&added<4&&count(i,side)<rareCap(i,side)?normalize(rows.filter(o=>o.f.side===side)):rows
}
function applyAlchemy(i,side=null,rng=Math.random){
 const reason=alchemyReason(i)
 if(reason)throw Error(reason)
 let next={...i,rarity:2,mods:keptMods(i)}
 for(let n=next.mods.length;n<4;n++)next=roll(next,3,alchemyRows(next,side,n),rng)
 return next
}
function catalystValue(i,mod){
 const q=qualityState(i)
 if(!q.tag||!q.amount)return mod.value
 const family=allFamilies(i).find(f=>f.key===mod.key)
 const tier=family?.tiers.find(t=>t.displayTier===mod.tier)
 if(!tier?.tags?.includes(q.tag))return mod.value
 const precision=10**((String(mod.value).split('.')[1]||'').length)
 return Math.floor(mod.value*(100+q.amount)*precision/100+1e-8)/precision
}
function valuePrecision(bounds){
 return 10**Math.max(0,...bounds.flat().map(v=>(String(v).split('.')[1]||'').length))
}
function numericSpec(i,m){
 if(isFixed(m))return {m,fixed:true}
 if(m.forgemark||m.abyssMark)return null
 if(m.crafted){
  const rule=essenceRulesFor(i).find(r=>r.id===m.essence)
  if(!rule?.template)return null
  return {m,bounds:rule.ranges,template:rule.template}
 }
 const f=allFamilies(i).find(row=>row.key===m.key)
 const t=f?.tiers.find(t=>t.displayTier===m.tier)
 if(!t)return null
 const bounds=t.fixed?[]:ranges(t),templates=catalogTemplates(baseMap[i.base],f,t)
 const template=templates.length===1?templates[0]:legacyTemplate(t)
 if(!template)return null
 return {m,bounds,template}
}
function numericAnalysis(i,kind='divine',locked=[]){
 if(i.block||i.mods.some(m=>m.forgemark)||kind==='sanctify'&&i.rarity!==2)return {reason:'裝備狀態不允許此工藝'}
 if(i.implicitUnknown)return {reason:'固定詞綴範圍未確認，請使用進階複製'}
 const explicit=kind==='blessed'?[]:i.mods.map(m=>numericSpec(i,m))
 if(explicit.some(s=>!s))return {reason:'部分詞綴階級或數值範圍待核對'}
 const mutable=explicit.filter(s=>!s.fixed&&s.bounds.length&&(kind==='sanctify'||s.bounds.some(([lo,hi])=>lo!==hi)))
 if(mutable.some(s=>locked.includes(s.m)))return {reason:'保留詞綴的數值可能改變'}
 const implicit=i.implicitRolls||[]
 if(kind==='sanctify'&&mutable.some(s=>(s.m.values||[s.m.value]).length!==s.bounds.length))return {reason:'部分詞綴完整數值待核對'}
 if(!mutable.length&&!implicit.length)return {reason:nothingLeft(i,'沒有已知可變動數值')}
 return {reason:'',mutable,implicit}
}
function sampledValues(bounds,rng){
 return bounds.map(bound=>{
  const scale=valuePrecision([bound]),[lo,hi]=bound.map(n=>Math.round(n*scale))
  return (lo+Math.min(hi-lo,Math.floor(rng()*(hi-lo+1))))/scale
 })
}
// 捨入有兩種說法：四捨五入（工具重現）與進位（攻略引述修補說明），未經實測，因此保留兩種模式。
// 預設四捨五入，目標命中率以兩種模式列出區間。
function scaledValues(values,bounds,multiplier,up=false){
 return values.map((v,n)=>{const scale=valuePrecision([bounds[n]||[v,v]]),x=v*multiplier*scale/100;return (up?Math.ceil(x-1e-9):Math.round(x+1e-9))/scale})
}
function sanctifyOdds(i,goals,need,locked=[]){
 // DPS 與防禦由多條詞綴共同決定，改以固定種子抽樣。
 if(goals.some(g=>g.stat)){
  if(numericAnalysis(i,'sanctify',locked).reason)return {low:0,high:0}
  let seed=1,hits=0
  const random=()=>(seed=seed*48271%2147483647)/2147483647,samples=2000
  for(let n=0;n<samples;n++)if(achieved(applyNumeric(i,'sanctify',locked,random),goals,need))hits++
  return {low:hits/samples,high:hits/samples,samples}
 }
 const odds=up=>numericGoalBranches(i,goals,'sanctify',locked,up).filter(b=>achieved(b.item,goals,need)).reduce((sum,b)=>sum+b.p,0)
 return {low:Math.min(odds(false),odds(true)),high:Math.max(odds(false),odds(true))}
}
function renderNumbers(template,values){
 return template.replace(/\{(\d+)\}/g,(_,n)=>String(values[+n]))
}
function updateNumericMod(s,values){
 return {...s.m,text:renderNumbers(s.template,values),value:values[0]??0,values}
}
function applyNumeric(i,kind='divine',locked=[],rng=Math.random){
 const a=numericAnalysis(i,kind,locked)
 if(a.reason)throw Error(a.reason)
 const mods=i.mods.map(m=>{
  const s=a.mutable.find(s=>s.m===m)
  if(!s)return m
  const values=kind==='sanctify'?scaledValues(m.values||[m.value],s.bounds,78+Math.floor(rng()*45)):sampledValues(s.bounds,rng)
  return updateNumericMod(s,values)
 })
 const extra=[...i.extra]
 const implicitRolls=a.implicit.map(s=>{
  const values=kind==='sanctify'?scaledValues(s.values,s.bounds,78+Math.floor(rng()*45)):sampledValues(s.bounds,rng)
  const text=renderNumbers(s.template,values),index=extra.indexOf(s.text)
  if(index>=0)extra[index]=text
  return {...s,text,values}
 })
 return {...i,mods,extra,implicitRolls,...(kind==='sanctify'?{sanctified:true,block:'已聖化 · 一般工藝已停止',extra:[...extra,'已聖化']}:{})}
}
// Enumerate target hit/miss outcomes, using exact discrete ranges for ordinary
// Divine values and 45 equally weighted multipliers for the community estimate.
function numericGoalBranches(i,goals,kind,locked=[],up=false){
 const a=numericAnalysis(i,kind,locked)
 if(a.reason)return []
 let branches=[{item:i,p:1}]
 for(const s of a.mutable){
  const goal=goals.find(g=>g.key===s.m.key)
  if(!goal)continue
  const candidates=[]
  if(kind==='sanctify'){
   for(let multiplier=78;multiplier<=122;multiplier++)candidates.push(scaledValues(s.m.values||[s.m.value],s.bounds,multiplier,up))
  }else{
   const [lo,hi]=s.bounds[0],scale=valuePrecision([s.bounds[0]])
   const low=Math.round(lo*scale),high=Math.round(hi*scale),threshold=Math.ceil(goal.min*scale),tail=s.bounds.slice(1).map(b=>b[0])
   const tierOk=!goal.tier||s.m.tier&&s.m.tier<=goal.tier
   const firstHit=tierOk?Math.max(low,threshold):high+1
   const counts=[[Math.min(high,firstHit-1),Math.max(0,Math.min(high,firstHit-1)-low+1)],[high,Math.max(0,high-firstHit+1)]]
   for(const [v,count] of counts)if(count)candidates.push({values:[v/scale,...tail],count})
  }
  if(!candidates.length)continue
  const groups=new Map()
  let total=0
  for(const candidate of candidates){
   const values=Array.isArray(candidate)?candidate:candidate.values,count=candidate.count||1
   const mod=updateNumericMod(s,values),hit=matches({mods:[mod]},goal)
   const existing=groups.get(hit)
   total+=count
   if(existing){existing.count+=count;if(mod.value>existing.mod.value)existing.mod=mod}
   else groups.set(hit,{count,mod})
  }
  branches=branches.flatMap(({item,p})=>[...groups.values()].map(({count,mod})=>({item:{...item,mods:item.mods.map(m=>m===s.m?mod:m)},p:p*count/total})))
 }
 if(kind==='sanctify')branches=branches.map(b=>({...b,item:{...b.item,sanctified:true,block:'已聖化 · 一般工藝已停止',extra:[...b.item.extra,'已聖化']}}))
 return branches
}

function catalystPreparations(i,goals){
 const kind=qualityMaterial(i),q=qualityState(i)
 if(!['catalyst','refined'].includes(kind)||i.block||!actions(i).includes(3))return []
 const tags=new Set(goals.filter(g=>!matches(i,g)).flatMap(g=>allFamilies(i).find(f=>f.key===g.key)?.tiers.flatMap(t=>t.tags||[])||[]))
 return catalystTypes.filter(c=>tags.has(c.tag)).flatMap(c=>{
  const amount=Math.min(20,qualityLimit(i)),count=amount-(q.tag===c.tag?q.amount:0)
  if(count<=0)return []
  const name=(kind==='refined'?'精製':'')+c.name
  return [{next:setQuality(i,amount,c.tag),items:Array(count).fill(name),label:c.label+'品質 '+amount+'%（每顆 +1% 保守情境）'}]
 })
}

// Reprice the selected policy. A material-count search may store unit costs
// instead of market prices, so its score cannot be used as a money budget.
function routeBudgetMetrics(path,prices,divine,rebuild,canRestart,limit){
 if(!(divine>0&&Number.isFinite(divine)))return {reason:'請先設定神聖石匯率'}
 if(canRestart&&!(Number.isFinite(rebuild)&&rebuild>=0))return {reason:'請先輸入換底重建費'}
 const missing=new Set()
 function price(items){
  return items.reduce((sum,name)=>{
   const value=priceOf(prices,name)
   if(value==null)missing.add(name)
   return sum+(value??0)
  },0)
 }
 const priced=path.map(step=>({
  p:step.p,cost:price(step.items),
  recovery:step.recovery==null?null:price(step.recoveryItems||[]),
  recoverP:step.recoverP,
  reroll:step.reroll?{firstP:step.reroll.firstP,cost:price(step.reroll.items||['深淵迴響之兆'])}:null
 }))
 if(missing.size)return {reason:'缺少行情 · '+[...missing].join('、')}
 if(priced.some((step,index)=>step.recovery!=null&&!path[index].recoveryItems?.length&&path[index].recovery>0))
  return {reason:'補救材料資訊不足，無法換算預算'}
 const steps=priced.filter(step=>step.cost!==0||step.p!==1||step.recovery!=null||step.reroll)
 if(!steps.length)return {quantiles:[0,0,0],within:Number.isFinite(limit)?1:null}
 const restartCost=canRestart?rebuild:null
 const model=retryStats(steps,Infinity,restartCost)
 if(model.p==null)return {reason:'此路線的成本模型尚不足以計算預算'}
 const maximum=routeQuantities(steps.map(step=>({...step,items:[],reroll:step.reroll&&{...step.reroll,items:[]}})),restartCost)
 const tick=divine/10000
 const cache=new Map()
 function at(ticks){
  if(!cache.has(ticks))cache.set(ticks,retryStats(steps,ticks*tick,restartCost).within)
  return cache.get(ticks)
 }
 function quantile(target){
  if(!maximum.complete&&maximum.reach+1e-12<target)return null
  let low=0,high=Math.max(1,Math.ceil(model.total/tick))
  const maxTicks=1e10
  while(high<=maxTicks){
   const chance=at(high)
   if(chance==null||chance+1e-12>=target)break
   low=high
   high*=2
  }
  if(high>maxTicks)return null
  // The solver may hit a state limit at a high budget. Search below that
  // budget and only return a threshold supported by two computed bounds.
  while(high-low>1){
   const mid=Math.floor((low+high)/2),chance=at(mid)
   if(chance==null||chance+1e-12>=target)high=mid
   else low=mid
  }
  const chance=at(high)
  return chance!=null&&chance+1e-12>=target?high/10000:null
 }
 return {
  quantiles:[.5,.9,.95].map(quantile),
  within:Number.isFinite(limit)?retryStats(steps,limit,restartCost).within:null
 }
}
