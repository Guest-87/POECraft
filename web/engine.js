'use strict'
const rarities=['普通','魔法','稀有','傳奇']
const coins=['蛻變石','增幅石','富豪石','崇高石','無效石','混沌石']
const labels={
 IncreasedLife:'最大生命',IncreasedMana:'最大魔力',StunThreshold:'暈眩門檻',
 ColdResistance:'冰冷抗性',FireResistance:'火焰抗性',LightningResistance:'閃電抗性',ChaosResistance:'混沌抗性',
 LifeRegeneration:'每秒回復生命',Strength:'力量',Dexterity:'敏捷',Intelligence:'智慧',
 MovementVelocity:'移動速度',LocalAttributeRequirements:'能力值需求降低',ItemFoundRarityIncrease:'物品稀有度',
 ArmourAppliesToElementalDamage:'護甲套用至元素傷害',EvasionAppliesToDeflection:'閃避值轉為偏斜值',
 EnergyShieldRegeneration:'能量護盾充能速度'
}
function label(f){
 if(f.localizedTitle)return f.localizedTitle
 const def=[...f.tiers[0].statText.matchAll(/Armour|Evasion|Energy Shield/g)].map(m=>({Armour:'護甲',Evasion:'閃避值','Energy Shield':'能量護盾'})[m[0]]).join('及')
 if(f.id==='BaseLocalDefences')return def
 if(f.id.startsWith('DefencesPercent'))return def+'增加'+(f.id.includes('Stun')?'／暈眩門檻':'')
 if(f.id==='ReducedAilmentDuration')return (/Chill/.test(f.name)?'冰緩':/Freeze/.test(f.name)?'冰凍':'感電')+'持續時間降低'
 return labels[f.id]||f.name+'（待核對）'
}
// 所有階級清單共用：T1 在最前面。特殊符文的詞綴表是由低階往高階排，不能照資料順序列出。
const tierOrder=(a,b)=>(a.displayTier||0)-(b.displayTier||0)
const orderedTiers=family=>[...(family?.tiers||[])].sort(tierOrder)
function ranges(t){return !t.valueRange?.length?[]:Array.isArray(t.valueRange[0])?t.valueRange:[t.valueRange]}
function describe(f,values){
 const pct=/[%]/.test(f.tiers[0].statText)
 return label(f)+'  '+values.map((v,i)=>v+(pct&&!i?'%':'')).join(' / ')
}
const baseMap={}
const jewelPool=k=>/^(Time-Lost_)?(Ruby|Emerald|Sapphire|Diamond)$/.test(k||'')
const magicOnly=k=>/^(Life_Flasks|Mana_Flasks|Charms)$/.test(k||'')
function baseCapacityAdjustment(base,side){
 if(!side)return 0
 if(base==='半影項鍊'||base==='半影戒指')return side==='prefix'?2:-2
 if(base==='黑暗項鍊'||base==='黑暗戒指')return side==='suffix'?2:-2
 // 台服編年史固定詞綴：允許 -1 條前綴／後綴。
 if(base==='扭曲項鍊')return side==='prefix'?-1:0
 if(base==='歪曲護身符')return side==='suffix'?-1:0
 return 0
}
const rareCap=(i,side=null)=>(jewelPool(baseMap[i.base])?2:3)+baseCapacityAdjustment(i.base,side)
 +(side&&i.mods.some(m=>m.capacitySide===side)?1:0)
 +(side==='suffix'&&typeof hasSocketAugment==='function'&&hasSocketAugment(i,'Serles_Triumph')?1:0)
const craftedCap=item=>typeof hasSocketAugment==='function'&&hasSocketAugment(item,'Astrids_Creativity')?2:1
const totalRareCap=i=>rareCap(i,'prefix')+rareCap(i,'suffix')
function initPools(){
 for(const [k,rows] of Object.entries(POOLS)){
  for(const f of rows){f.key=f.id+'|'+f.name; f.title=label(f)}
  for(const name of BASES[k])baseMap[name]=k
 }
 if(typeof verifiedSpecialBases!=='undefined')for(const [base,slug] of Object.entries(verifiedSpecialBases))if(POOLS[slug])baseMap[base]=slug
 if(typeof equipmentCatalog!=='undefined')for(const entry of Object.values(equipmentCatalog))for(const rows of Object.values(entry.basePools||{}))
  for(const f of rows){f.key=f.id+'|'+f.name;f.title=label(f)}
}
const naturalPoolCache=new Map()
function naturalFamilies(i){
 const slug=baseMap[i.base],families=POOLS[slug]||[]
 const own=typeof equipmentCatalog==='undefined'?null:equipmentCatalog[slug]?.basePools?.[i.base]
 if(own)return own
 const weights=typeof equipmentCatalog==='undefined'?null:equipmentCatalog[slug]?.baseWeights?.[i.base]
 if(!weights)return families
 if(naturalPoolCache.has(i.base))return naturalPoolCache.get(i.base)
 let offset=0
 const count=families.reduce((sum,f)=>sum+f.tiers.length,0)
 if(count!==weights.length)return families
 const result=families.map(f=>({...f,tiers:f.tiers.map(t=>({...t,weight:weights[offset++]})).filter(t=>t.weight>0)})).filter(f=>f.tiers.length)
 naturalPoolCache.set(i.base,result)
 return result
}
function weightModelStatus(i){
 if(typeof classPoolsFor==='function'&&classPoolsFor(i).length)return 'fallback'
 const model=typeof equipmentCatalog==='undefined'?null:equipmentCatalog[baseMap[i.base]]?.weightModel
 return model?.baseStatus?.[i.base]||(model?.status==='calibrated'&&typeof specialBases!=='undefined'&&specialBases.has(i.base)?'inherited':model?.status)||'fallback'
}
function weightModelLabel(i){
 if(typeof classPoolsFor==='function'&&classPoolsFor(i).length)return socketPoolLabel(i)+'擴充詞池 · 符文詞綴以平均機率估計'
 const slug=baseMap[i.base]
 if(magicOnly(slug))return '前綴權重取自 CoE 主站（2026-12-14 資料）；後綴「最大充能」查無權重，涉及它的抽選以平均機率估計'
 if(jewelPool(slug))return '查無公開權重 · 合法階級以平均機率估計，機率及成本僅供參考'
 if(weightModelStatus(i)==='fallback'&&naturalFamilies(i).every(f=>f.tiers.every(t=>t.weight===1)))return '此特殊基底查無公開權重 · 合法階級以平均機率估計，機率及成本僅供參考'
 return weightModelStatus(i)==='calibrated'?'CoE 1.0.1.1 社群相對權重':weightModelStatus(i)==='inherited'?'CoE 1.0.1.1 同部位權重估計（特殊基底待核）':'原詞池權重估計（CoE 未完整核對）'
}
const waystoneBase=base=>/換界石|^Waystone\b/i.test(base||'')
const waystoneNotice='做裝模擬不包含換界石，僅供檢視'
function create(base,level){
 if(!Number.isInteger(level)||level<1||level>100)throw Error('物品等級須為 1～100')
 if(waystoneBase(base))return {base,level,rarity:0,mods:[],extra:[],block:waystoneNotice}
 if(base==='不朽恨意')return {base,level,rarity:3,mods:[],extra:[],historic:[],block:'歷史珠寶特殊褻瀆：摧毀及揭露機率待驗證，暫不計入最低期望成本。'}
 return {base,level,rarity:0,mods:[],extra:[],block:typeof specialBases!=='undefined'&&specialBases.has(base)&&!(typeof verifiedSpecialBases!=='undefined'&&verifiedSpecialBases[base]===baseMap[base])?(base==='符煉聖賢重鎧'?'務實主義的專屬符煉基底，無已核對稀有詞池':base==='宏偉面紗'?'唯我論傳奇專屬基底，無已核對稀有詞池':'特殊基底目前只供檢視，獨有詞池尚待驗證'):''}
}
function importedModText(f,line,values){
 if(!f||values.length!==1||!/[a-z]/i.test(line))return line
 const amount=(/^\s*\+/.test(line)?'+':'')+values[0]+(line.includes('%')?'%':'')
 const title=f.title
 if(/\bincreased\b/i.test(line)&&!title.includes('增加'))return '增加 '+amount+' '+title
 return amount+' '+title
}
function importedProperty(line){
 const match=line.match(/^(Sockets|插槽|Quality(?:\s*\([^)]*\))?|品質(?:\s*[（(][^）)]*[）)])?|LevelReq|需求等級)\s*[:：]\s*(.*)$/i)
 if(!match)return null
 const quality=/^(Quality|品質)/i.test(match[1])
 const name=quality?'品質':{sockets:'插槽',levelreq:'需求等級'}[match[1].toLowerCase()]||match[1]
 const tag=quality?match[1].match(/[（(]([^）)]+)[）)]/)?.[1]:null
 return name+'：'+(match[2].trim()||'無')+(tag?'（'+tag+'）':'')
}
function socketSlots(i){
 if(Array.isArray(i.sockets))return i.sockets
 const raw=i.extra?.find(t=>t.startsWith('插槽：'))?.slice(3)
 if(!raw||raw==='無')return []
 if(raw==='空')return [null]
 if(/^S(?:\s+S)*$/i.test(raw))return raw.split(/\s+/).map(()=>null)
 const legacy=raw.match(/^(.+) · (.+)$/)
 if(legacy){
  const rules=globalThis.SOCKETABLES?.pools?.[baseMap[i.base]]||{}
  const candidates=Object.entries(rules).filter(([id,r])=>SOCKETABLES.items[id].name===legacy[1]&&normalizeModText(r.effect)===normalizeModText(legacy[2]))
  if(candidates.length===1){const [id,r]=candidates[0];return [{id,...SOCKETABLES.items[id],...r}]}
  return [{name:legacy[1],effect:legacy[2]}]
 }
 return null
}
function withSocketSlots(i,slots){
 const extra=i.extra.filter(t=>!t.startsWith('插槽：')&&!t.startsWith('鑲嵌 · ')&&!/^\{(?:rune|符文)\}/i.test(t)&&! /\((?:rune|符文)\)\s*$/i.test(t))
 if(slots.length)extra.push('插槽：'+slots.map(()=> 'S').join(' '))
 for(const slot of slots.filter(Boolean))extra.push('鑲嵌 · '+slot.name+'：'+slot.effect.replace(/\n/g,' ／ ')+(slot.bonded?'（命定／聖賢智慧：'+slot.bonded.replace(/\n/g,' ／ ')+'）':''))
 return {...i,extra,sockets:slots}
}
const multiplyNumbers=(text,n)=>text.replace(/\d+(?:\.\d+)?/g,value=>String(Number((value*n).toFixed(4))))
function resolveImportedSockets(i){
 const rules=globalThis.SOCKETABLES?.pools?.[baseMap[i.base]]||{}
 const lines=i.extra.filter(t=>/^\{(?:rune|符文)\}/i.test(t)||/\((?:rune|符文)\)\s*$/i.test(t)).map(t=>t.replace(/^\{(?:rune|符文)\}\s*|\s*\((?:rune|符文)\)\s*$/gi,''))
 if(!lines.length)return
 const slots=socketSlots(i)
 if(!slots?.length)return
 const matches=Object.entries(rules).map(([id,r])=>({id,...SOCKETABLES.items[id],...r}))
 const found=[]
 for(let offset=0;offset<lines.length;){
  const candidates=matches.filter(m=>[m.effect,m.english].some(text=>text&&normalizeModText(text)===normalizeModText(lines.slice(offset,offset+text.split('\n').length).join('\n'))))
  if(!candidates.length){
   // 同名增幅的數值會合併成一行，只有一種拆法時才採用。
   const repeated=matches.filter(m=>!m.unique).flatMap(m=>[2,3,4,5].filter(n=>n<=slots.length-found.length).flatMap(n=>{
    const size=(m.effect||'').split('\n').length,line=normalizeModText(lines.slice(offset,offset+size).join('\n'))
    return [m.effect,m.english].some(text=>text&&/\d/.test(text)&&normalizeModText(multiplyNumbers(text,n))===line)?[{m,n,size}]:[]
   }))
   if(repeated.length===1){const {m,n,size}=repeated[0];found.push(...Array(n).fill(m));offset+=size;continue}
  }
  if(candidates.length!==1){found.push({name:'鑲嵌物待確認',effect:lines.slice(offset).join('\n')});break}
  const m=candidates[0];found.push(m);offset+=m.effect.split('\n').length
 }
 if(found.length>slots.length)return
 Object.assign(i,withSocketSlots(i,[...found,...Array(slots.length-found.length).fill(null)]))
}
function recordImplicit(item,line){
 item.extra.push(line)
 const bounds=[],values=[]
 const template=line.replace(/([+-]?\d+(?:\.\d+)?)\s*\(\s*([+-]?\d+(?:\.\d+)?)\s*(?:-|–|—|至|~)\s*([+-]?\d+(?:\.\d+)?)\s*\)/g,(_,value,lo,hi)=>{
  const index=bounds.length
  bounds.push([Math.min(+lo,+hi),Math.max(+lo,+hi)])
  values.push(+value)
  return (value.startsWith('+')?'+':'')+'{'+index+'}'
 })
 if(bounds.length&&values.every((v,n)=>v>=bounds[n][0]&&v<=bounds[n][1])){
  ;(item.implicitRolls??=[]).push({text:line,template,bounds,values})
 }else if(/\d/.test(line))item.implicitUnknown=true
}
function normalizeModText(text){
 text=text.replace(/(?:^|\n)local jewel effect base radius \[\d+\](?=\n|$)/gi,'')
 return text.normalize('NFKC').replace(/[−–—]/g,'-')
  .replace(/\s*-\s*(?:無法變動的值|Unscalable Value)\s*$/gim,'')
  .replace(/(?<=\d)[,，](?=\d{3}(?:\D|$))/g,'')
  .replace(/(?<=\d)\s*\(\s*[+-]?\d+(?:\.\d+)?\s*%?\s*(?:-|~|至)\s*[+-]?\d+(?:\.\d+)?\s*%?\s*\)/g,'')
  .replace(/\s/g,'').toLowerCase()
  .replace(/^帶有(?=深淵領主印記$)/m,'').replace(/^bearsthe(?=markoftheabyssallord$)/m,'')
  .replace(/^grenadeskillsfireanadditionalprojectile$/m,'grenadeskillsfire1additionalprojectiles')
  .replace(/^grenadeskillshave\+1cooldownuse$/m,'grenadeskillshave+1cooldownuses')
  .replace(/^attackschainanadditionaltime$/m,'attackschain1additionaltimes')
  .replace(/^skillswhichthrowtrapshave\+1cooldownuse$/m,'skillswhichthrowtrapshave+1cooldownuses')
}
const regexEscape=text=>text.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&')
// 匯入會以同一批範本反覆比對，範本與最近一次的文字各存一份。
const templateMatchers=new Map(),lastSource={raw:null,text:''}
function templateMatcher(template){
 let matcher=templateMatchers.get(template)
 if(!matcher){
  if(templateMatchers.size>50000)templateMatchers.clear()
  templateMatchers.set(template,matcher=buildTemplateMatcher(template))
 }
 return matcher
}
function buildTemplateMatcher(template){
 const parts=normalizeModText(template).split(/(\{\d+\})/)
 const positions=[]
 const expression=parts.map(part=>{
  const token=part.match(/^\{(\d+)\}$/)
  if(!token)return regexEscape(part)
  positions.push(+token[1])
  return '([+-]?\\d+(?:\\.\\d+)?)'
 }).join('')
 const regex=new RegExp('^'+expression+'$')
 return source=>{
  if(lastSource.raw!==source){lastSource.raw=source;lastSource.text=normalizeModText(source)}
  const match=regex.exec(lastSource.text)
  if(!match)return null
  const values=[]
  positions.forEach((position,index)=>{values[position]=Number(match[index+1])})
  return values
 }
}
function tierBoundsMatch(t,values){
 const bounds=ranges(t)
 if(t.fixed&&!values.length)return true
 return bounds.length===values.length&&bounds.every(([lo,hi],n)=>
  Number.isFinite(values[n])&&values[n]>=Math.min(lo,hi)&&values[n]<=Math.max(lo,hi))
}
function matchingTiers(f,level,value){
 const values=Array.isArray(value)?value:[value]
 return (f?.tiers||[]).filter(t=>t.ilvlReq<=level&&tierBoundsMatch(t,values))
}
// Older shoe pools from PoB use English stat text. Match them to the corresponding
// Taiwan template by family, side, level and the complete set of numeric bounds.
function catalogTiers(slug,f,t){
 if(t.template)return [t]
 const entry=globalThis.EQUIPMENT?.[slug]
 if(!entry)return []
 const source=f.blood?entry.blood:f.abyss?entry.abyss:entry.normal
 let families=source.filter(row=>row.id===f.id&&row.side===f.side)
 if(f.abyss&&!f.blood&&f.id==='Strength'){
  const pair=f.name.includes('Dexterity')?'力量與敏捷':'力量與智慧'
  families=families.filter(row=>row.name.includes(pair))
 }
 if(f.id==='ReducedAilmentDuration'){
  const ailment=/chill/i.test(f.name)?'冰緩':/freeze/i.test(f.name)?'冰凍':'感電'
  families=families.filter(row=>row.name.includes(ailment))
 }
 return families.flatMap(row=>row.tiers.filter(other=>
  other.ilvlReq===t.ilvlReq&&JSON.stringify(ranges(other))===JSON.stringify(ranges(t))))
}
function catalogTemplates(slug,f,t){return catalogTiers(slug,f,t).map(other=>other.template)}
function legacyTemplate(t){
 let index=0
 const bounds=ranges(t)
 const text=t.statText.replace(/\(\s*[+-]?\d+(?:\.\d+)?\s*[-–—~至]\s*[+-]?\d+(?:\.\d+)?\s*\)|[+-]?\d+(?:\.\d+)?/g,token=>{
  const range=bounds[index]
  if(!range)return token
  if(token.startsWith('(')||range[0]===range[1]&&Number(token)===range[0]){
   const prefix=token.startsWith('+')?'+':''
   return prefix+'{'+index+++'}'
  }
  return token
 })
 return index===bounds.length?text:null
}
function templatesFor(slug,f,t){
 const localized=catalogTiers(slug,f,t)
 const templates=localized.flatMap(other=>[other.template,other.englishTemplate])
 const legacy=legacyTemplate(t)
 if(legacy)templates.push(legacy)
 // Existing compact exports use simplified localized one-value labels.
 if(!t.template&&ranges(t).length===1&&labels[f.id]){
  const prefix=t.statText.includes('%')?'%':''
  const title=labels[f.id]
  templates.push('+{0}'+prefix+title,'{0}'+prefix+title,'增加{0}'+prefix+title)
  if(!t.statText.includes('%'))templates.push('+{0}'+title)
 }
 if(t.alias)templates.push(t.alias)
 return [...new Set(templates.filter(Boolean))]
}
function inferItemTiers(item){
 if(item.block)return item
 const families=naturalFamilies(item)
 return {...item,mods:item.mods.map(mod=>{
  if(mod.socketCraft||mod.converted||mod.tier&&mod.tierSource!=='inferred'||mod.crafted||mod.desecrated||mod.blood||!Number.isFinite(mod.value))return mod
  const family=families.find(f=>f.key===mod.key)
  const candidates=[...new Set(matchingTiers(family,item.level,mod.values||mod.value).map(t=>t.displayTier).filter(t=>Number.isInteger(t)&&t>0))].sort((a,b)=>a-b)
  if(candidates.length===1)return {...mod,tier:candidates[0],tierCandidates:undefined,tierSource:'inferred'}
  return {...mod,tier:null,tierCandidates:candidates.length?candidates:undefined,tierSource:undefined}
 })}
}
function importFlags(meta){
 meta=meta.normalize('NFKC')
 return {
  side:/前綴|prefix/i.test(meta)?'prefix':/後綴|suffix/i.test(meta)?'suffix':'',
  tier:Number(meta.match(/(?:階級|階層|等級|Tier|T)\s*[:：]?\s*(\d+)/i)?.[1])||null,
  fractured:/破裂|fractured/i.test(meta),
  crafted:/工藝|crafted|精髓|essence/i.test(meta),
  desecrated:/褻瀆|desecrated|異界|otherworldly/i.test(meta),
  blood:/鮮血|血鍛|bloodmark/i.test(meta)
 }
}
function localizedImportText(slug,f,t,source,values,rule){
 if(!/[a-z]/i.test(source))return source
 if(f.blood&&!t.template)return t.statText
 if(!rule&&!f.localizedTitle&&!f.blood&&!f.socketCraft&&values.length===1)return importedModText(f,source,values)
 const templates=rule?[rule.template]:catalogTemplates(slug,f,t)
 const distinct=[...new Set(templates.filter(Boolean))]
 if(distinct.length!==1)return source
 return distinct[0].replace(/\{(\d+)\}/g,(_,n)=>String(values[+n]))
}
function importCandidates(item,source,meta=''){
 const slug=baseMap[item.base],flags=importFlags(meta)
 const chrono=typeof socketFamilies==='undefined'?[]:socketFamilies(item)
 const converted=typeof aldurImportFamilies==='undefined'?[]:aldurImportFamilies(item)
 const ordinary=[...naturalFamilies(item),...chrono,...converted.filter(f=>!f.abyss)]
 const abyss=typeof ABYSS==='undefined'?[]:[...(ABYSS[slug]||[]),...(typeof otherworldlyFamilies==='function'?otherworldlyFamilies(item):[]),...converted.filter(f=>f.abyss)]
 const blood=typeof bloodFamilies==='undefined'?[]:bloodFamilies(item)
 const selected=flags.blood?blood:flags.desecrated?[...abyss,...ordinary]:flags.fractured?[...ordinary,...blood]:ordinary
 const candidates=new Map()
 function add(f,t,values,rule=null){
  // Identical natural and abyss entries describe the same desecrated effect.
  if(flags.desecrated&&!f.abyss&&!rule&&[...candidates.values()].some(c=>
   c.f.abyss&&c.f.id===f.id&&c.f.name===f.name&&c.f.side===f.side&&
   c.tiers.some(other=>other.displayTier===t.displayTier&&JSON.stringify(ranges(other))===JSON.stringify(ranges(t)))))return
  // 職業詞綴與同組的原有詞綴文字相同時，效果相同，採用原有詞綴。
  if(f.socketCraft&&!rule&&[...candidates.values()].some(c=>c.f.key!==f.key&&c.f.id===f.id&&c.f.side===f.side&&!c.f.socketCraft))return
  const key=f.key+(rule?'|crafted':'')
  const existing=candidates.get(key)
  if(existing){existing.tiers.push(t);return}
  candidates.set(key,{f,tiers:[t],values,rule})
 }
 for(const f of selected){
  if(flags.side&&flags.side!==f.side)continue
  for(const t of f.tiers){
   if(t.ilvlReq>item.level||flags.tier&&flags.tier!==t.displayTier)continue
   if(f.blood&&!t.template){
    const fixed=globalThis.EQUIPMENT?.[slug]?.blood.find(row=>row.id===f.id&&row.side===f.side&&row.name===f.name)
    const texts=[t.statText,...(fixed?.tiers||[]).map(t=>t.englishTemplate)].filter(Boolean)
    if(texts.some(text=>normalizeModText(text)===normalizeModText(source))){
     add(f,t,ranges(t).map(([lo])=>lo));continue
    }
   }
   for(const template of templatesFor(slug,f,t)){
    const values=templateMatcher(template)(source)
    if(values&&tierBoundsMatch(t,values)){add(f,t,values);break}
   }
  }
 }
 if((flags.crafted||flags.fractured)&&typeof essenceRulesFor!=='undefined'){
  for(const rule of essenceRulesFor(item)){
   if(!rule.template||flags.side&&rule.side!==flags.side||!flags.crafted&&!rule.fractured)continue
   const f=essenceFamily(item,rule)
   if(!f)continue
   const values=templateMatcher(rule.template)(source)||(rule.englishTemplate&&templateMatcher(rule.englishTemplate)(source))
   if(!values||values.length!==rule.ranges.length||!values.every((v,n)=>v>=rule.ranges[n][0]&&v<=rule.ranges[n][1]))continue
   add(f,{displayTier:null},values,rule)
  }
  // A confirmed essence effect takes precedence over a coincidentally fitting ordinary tier.
  if([...candidates.values()].some(c=>c.rule))for(const [key,c] of candidates)if(!c.rule)candidates.delete(key)
 }
 return [...candidates.values()].map(({f,tiers,values,rule})=>{
  const possible=[...new Set(tiers.map(t=>t.displayTier).filter(Number.isInteger))].sort((a,b)=>a-b)
  const tier=flags.crafted?null:flags.tier|| (possible.length===1?possible[0]:null)
  return {text:localizedImportText(slug,f,tiers[0],source,values,rule),id:f.id,key:f.key,side:f.side,
   value:values[0]??0,values,tier,...(f.key.startsWith('aldur|')?{converted:{family:f}}:{socketCraft:!!f.socketCraft}),tierSource:!flags.tier&&tier?'inferred':undefined,
   tierCandidates:!tier&&!flags.crafted&&possible.length?possible:undefined,
   ...(rule?{essence:rule.id,groups:rule.families,abyssMark:abyssEssence(rule),fracturable:!!f.tiers.length,...(rule.liquid?{liquid:true,capacitySide:rule.capacitySide}:{} )}:{}),
   fractured:flags.fractured||flags.blood||!!f.blood||!!rule?.fractured,crafted:flags.crafted||!!rule,desecrated:flags.desecrated,blood:!!f.blood}
 })
}
const importConflict=(item,mod,candidate)=>typeof importGroupConflict==='function'?importGroupConflict(item,mod,candidate):modGroupConflict(mod,candidate)
function addImportedGroup(item,lines,meta){
 const source=lines.join('\n')
 const candidates=importCandidates(item,source,meta)
 if(candidates.length===1&&!item.mods.some(m=>importConflict(item,m,candidates[0]))){
  item.mods.push(candidates[0]);return
 }
 const flags=importFlags(meta)
 item.block||=candidates.length>1?'詞綴可能屬於多個家族，請用進階複製確認':'含未辨識詞綴或數值超出詞池，暫停試算'
 item.mods.push({text:lines.join(' ／ '),side:flags.side||undefined,tier:flags.tier,value:0,values:[],fractured:flags.fractured,crafted:flags.crafted,desecrated:flags.desecrated})
}
function addUngrouped(item,lines){
 if(lines.length>64){item.block||='詞綴行數超出已知裝備範圍，請使用進階複製';item.extra.push(...lines);return}
 // Plain Ctrl+C loses affix boundaries. Use complete templates, rather than
 // splitting hybrid modifiers by line, and accept only a unique legal partition.
 const cap=side=>item.rarity===2?rareCap(item,side):item.rarity
 function search(offset,mods){
  if(offset===lines.length)return [mods]
  const occupied=[...item.mods,...mods]
  const results=[]
  for(let end=offset+1;end<=Math.min(lines.length,offset+8);end++){
   for(const candidate of importCandidates(item,lines.slice(offset,end).join('\n'))){
    if(occupied.some(m=>importConflict(item,m,candidate))||occupied.filter(m=>m.side===candidate.side).length>=cap(candidate.side))continue
    results.push(...search(end,[...mods,candidate]))
    if(results.length>1)return results
   }
  }
  return results
 }
 const results=search(0,[])
 if(results.length===1){item.mods.push(...results[0]);return}
 // Some compact exporters sort individual stat lines instead of preserving
 // hybrid affix boundaries. Recover only a unique complete legal partition.
 if(!results.length&&lines.length<=12){
  const cache=new Map(),solutions=new Map()
  function candidates(indices){
   const key=indices.join(','),text=indices.map(n=>lines[n]).join('\n')
   if(!cache.has(key)){
    let found=importCandidates(item,text)
    if(indices.length>1)found=[...found,...importCandidates(item,text,'{ Desecrated Modifier }').filter(m=>!found.some(other=>other.key===m.key))]
    cache.set(key,found)
   }
   return cache.get(key)
  }
  function reconstruct(left,mods){
   if(solutions.size>1)return
   if(!left.length){
    const key=mods.map(m=>JSON.stringify([m.key,m.values,m.desecrated])).sort().join('|')
    solutions.set(key,mods);return
   }
   const first=left[0],occupied=[...item.mods,...mods]
   const groups=[[first],...left.slice(1).flatMap(n=>[[first,n],[n,first]])]
   for(const group of groups)for(const m of candidates(group)){
    if(occupied.some(x=>importConflict(item,x,m))||occupied.filter(x=>x.side===m.side).length>=cap(m.side)||m.desecrated&&occupied.some(x=>x.desecrated))continue
    reconstruct(left.filter(n=>!group.includes(n)),[...mods,m])
   }
  }
  reconstruct(lines.map((_,n)=>n),[])
  if(solutions.size===1){item.mods.push(...solutions.values().next().value);return}
  if(solutions.size>1)item.block||='複合詞綴分組有歧義，請使用 Ctrl+Alt+C'
 }
 if(results.length>1)item.block||='複合詞綴分組有歧義，請使用 Ctrl+Alt+C'
 else item.block||='含未辨識詞綴或數值超出詞池，暫停試算'
 // Preserve recognizable individual lines for inspection even if the whole item is unsafe.
 for(const line of lines)addImportedGroup(item,[line],'')
}

function instilledPassiveFromLine(line){
 const match=line.normalize('NFKC').match(/^(?:(?:滴注|灌注)核心天賦\s*[:：]|分配\s*|配置\s*|Allocates\s+)(.+?)(?:\s*\((?:enchant|附魔)\))?$/i)
 if(!match)return null
 const name=match[1].trim()
 return (globalThis.INSTILLS||[]).find(r=>r.name===name||r.passive.replaceAll('_',' ').toLowerCase()===name.toLowerCase())?.name||null
}
// 掙扎吶喊可額外擁有 3 個滴注。其他可滴注裝備各一個，渡鴉所觸不增加數量。
// https://poe2db.tw/us/Strugglescream https://poe2db.tw/tw/Raven-Touched
const instillCapacity=i=>/^(掙扎吶喊|Strugglescream)$/i.test(i.name||'')?4:1
const instillsOf=i=>i.instills||(i.instill?[i.instill]:[])
function withInstills(i,list){
 const extra=i.extra.filter(line=>!instilledPassiveFromLine(line))
 return {...i,instill:list.at(-1),instills:list,extra:[...extra,...list.map(name=>'滴注核心天賦：'+name)]}
}
function applyInstill(i,name,rng=Math.random){
 const list=instillsOf(i),capacity=instillCapacity(i)
 if(capacity===1)return withInstills(i,[name])
 if(list.length<capacity)return withInstills(i,[...list,name])
 const replaced=Math.min(list.length-1,Math.floor(rng()*list.length))
 return withInstills(i,[...list.filter((_,n)=>n!==replaced),name])
}
function fractureStatusLine(line){
 return /^(?:破裂之物|Fractured Item|Fractured)$/i.test(line.normalize('NFKC'))
}
function grantedSkillLine(line){
 return /^(?:賦予技能\s*[:：]?\s*等級\s*\d+\s+\S|Grants? Skill\s*:\s*Level\s+\d+\s+\S)/i.test(line.normalize('NFKC'))
}
// 舊書籤只存一個附魔。
const enchantsOf=i=>i.corruptionEnchants||(i.corruptionEnchant?[i.corruptionEnchant]:[])
const corruptedStatus=/^(?:已(?:[二兩]次)?[汙污]染|(?:Twice )?Corrupted)$/i
const frozenStatus=/^(?:未鑑定|Unidentified|已鏡像|Mirrored)$/i
const specialStatus=new RegExp(corruptedStatus.source+'|'+frozenStatus.source+'|^(?:已聖化|Sanctified)$','i')
const englishBaseText=text=>text.replace(/['’]/g,'').toLowerCase()
function checkImportedMods(item){
 if(item.mods.filter(m=>m.desecrated).length>1||item.mods.filter(m=>m.blood).length>1||item.mods.filter(m=>m.crafted).length>craftedCap(item)||item.mods.some(m=>m.desecrated&&m.fractured))item.block||='特殊詞綴數量或組合不符，請確認進階複製內容'
 if(item.mods.length>(item.rarity===2?totalRareCap(item):item.rarity*2)||['prefix','suffix'].some(s=>count(item,s)>(item.rarity===2?rareCap(item,s):item.rarity)))item.block||='詞綴位置異常，請用進階複製'
}
function parse(raw){
 if(raw.length>32000)throw Error('裝備文字過長')
 const lines=raw.replace(/\r/g,'').split('\n').map(s=>s.trim().replace(/\\$/,'').trim()).filter(Boolean)
 const ri=lines.findIndex(x=>/^(稀有度|Rarity)\s*[:：]/i.test(x))
 const li=lines.findIndex(x=>/^(物品等級|Item Level)\s*[:：]/i.test(x))
 const sep=lines.findIndex(x=>/^-{4,}$/.test(x))
 const compact=sep===-1||sep>li
 const headerEnd=compact?li:sep
 if(ri<0||li<=ri+1||headerEnd<=ri+1||(!compact&&li<=sep))throw Error('無法辨識裝備，請確認稀有度、基底及物品等級')
 const head=lines.slice(ri+1,headerEnd).filter(line=>!importedProperty(line)),last=head.at(-1)
 if(!last)throw Error('無法辨識裝備基底')
 const english=Object.keys(ENGLISH_BASES).sort((a,b)=>b.length-a.length).find(name=>englishBaseText(last).includes(englishBaseText(name)))
 if(head.some(n=>/^(不朽恨意|Undying Hate)$/i.test(n))){
  const item=create('不朽恨意',Number(lines[li].split(/[:：]/)[1]))
  for(const line of lines.slice(li+1).filter(line=>!line.startsWith('{')&&!/^-{4,}$/.test(line))){
   const row=historicPool.find(([template])=>templateMatcher(template)(line))
   if(row){
    const value=Number(line.match(/\d+/)?.[0])
    if(value>=row[1]&&value<=row[2])item.historic.push({template:row[0],value,text:line})
   }
   item.extra.push(line)
  }
  if(item.historic.length>4||lines.some(line=>specialStatus.test(line)))item.historicBlocked=true
  return item
 }
 const base=baseMap[last]?last:(english?ENGLISH_BASES[english]:Object.keys(baseMap).sort((a,b)=>b.length-a.length).find(x=>last.includes(x))||last)
 const item=create(base,Number(lines[li].split(/[:：]/)[1]))
 const itemClass=lines.find(line=>/^(物品種類|Item Class)\s*[:：]/i.test(line))
 if(itemClass)item.itemClass=itemClass.split(/[:：]/)[1].trim()
 for(const line of lines.slice(ri+1,li)){
  const property=importedProperty(line)
  if(property)item.extra.push(property)
 }
 item.name=head.length===1&&english&&englishBaseText(last)===englishBaseText(english)?base:head[0]
 const r=lines[ri].split(/[:：]/)[1].trim()
 item.rarity=[/普通|一般|normal/i,/魔法|magic/i,/稀有|rare/i,/傳奇|unique/i].findIndex(p=>p.test(r))
 const rows=POOLS[baseMap[base]]||[]
 if(!rows.length||item.rarity<0||item.rarity>2||/符鍛|符煉|runeforged|runemastered/i.test(last)&&!(typeof verifiedSpecialBases!=='undefined'&&verifiedSpecialBases[base]))item.block=waystoneBase(base)?waystoneNotice:'此基底或稀有度目前只供檢視'
 item.corrupted=lines.some(line=>corruptedStatus.test(line))
 if(lines.some(line=>/^(?:已[二兩]次[汙污]染|Twice Corrupted)$/i.test(line)))item.twiceCorrupted=true
 if(lines.some(line=>frozenStatus.test(line)))item.frozen=true
 item.sanctified=lines.some(line=>/^(?:已聖化|聖化|Sanctified)$/i.test(line))
 if(item.sanctified)item.block='已聖化 · 一般工藝已停止'
 if(lines.some(line=>specialStatus.test(line)))item.block='特殊狀態裝備只供檢視'
 if(typeof importedClassPools==='function')item.importingPools=importedClassPools(item,lines)
 if(typeof importedAldur==='function')item.importingAldur=importedAldur(item,lines)
 let meta='',group=[],ungrouped=[],implicitCount=0
 function flush(){
  if(group.length){addImportedGroup(item,group,meta);group=[]}
  if(ungrouped.length){addUngrouped(item,ungrouped);ungrouped=[]}
 }
 for(const line of lines.slice(li+1)){
  if(/^-{4,}$/.test(line)){flush();meta='';continue}
  const property=importedProperty(line)
  if(property){flush();item.extra.push(property);continue}
  if(compact&&/^Implicits\s*[:：]\s*\d+$/i.test(line)){
   flush();implicitCount=Number(line.split(/[:：]/)[1]);continue
  }
  if(implicitCount>0){recordImplicit(item,line);implicitCount--;continue}
  if(fractureStatusLine(line)){
   flush();meta='';item.extra.push(line);continue
  }
  if(/^(渡鴉所觸|Raven-Touched)$/i.test(line)){
   flush();item.extra.push(line);continue
  }
  const raven=typeof isRavenTouched==='function'&&isRavenTouched(item)||lines.some(row=>/^(渡鴉所觸|Raven-Touched)$/i.test(row))
  const instilled=(baseMap[item.base]==='Amulets'||raven)&&(!meta||/enchant|附魔/i.test(meta))&&instilledPassiveFromLine(line)
  if(instilled){
   flush();item.instill=instilled;item.instills=[...(item.instills||[]),instilled];item.extra.push('滴注核心天賦：'+instilled);continue
  }
  if(!meta&&grantedSkillLine(line)){
   flush();item.extra.push(line);continue
  }
  if(/^\{(?:rune|符文)\}\s*\S/i.test(line)){flush();item.extra.push(line);continue}
  if(line.startsWith('{')){flush();meta=line;continue}
  if(item.corrupted&&(/corruption enchant|汙染附魔|污染附魔/i.test(meta)||/\((?:enchant|附魔)\)\s*$/i.test(line))){
   const enchant=enchantsOf(item).length<2&&typeof importedEnchant==='function'?importedEnchant(item,line):null
   if(enchant){flush();item.corruptionEnchants=[...enchantsOf(item),enchant];continue}
   item.unknownEnchant=true
  }
  if((!/前綴|後綴|prefix|suffix/i.test(meta)&&/implicit|固定|基礎詞綴|附魔|enchant|插槽|需求|品質|rune/i.test(meta))||
     /\((?:implicit|enchant|rune|固定(?:詞綴)?|附魔|符文)\)\s*$/i.test(line.normalize('NFKC'))||
     specialStatus.test(line)){
   flush();if(/implicit|固定|基礎詞綴/i.test(meta)||/\((?:implicit|固定(?:詞綴)?)\)\s*$/i.test(line))recordImplicit(item,line);else item.extra.push(/rune|符文/i.test(meta)&&!/\((?:rune|符文)\)\s*$/i.test(line)?'{rune}'+line:line);continue
  }
  if(meta)group.push(line)
  else ungrouped.push(line)
 }
 flush()
 if(typeof resolveImportedSockets==='function')resolveImportedSockets(item)
 delete item.importingPools
 delete item.importingAldur
 if(typeof socketFamilies==='function'&&item.mods.some(mod=>mod.socketCraft&&!socketFamilies(item).some(f=>f.key===mod.key)))item.block||='職業詞綴的插槽來源無法確認'

 if(implicitCount)item.block||='固定詞綴數量與裝備文字不符，請重新匯入'
 if(/破裂|fractured/i.test(raw)&&(!item.mods.some(m=>m.fractured)||lines.some(line=>/破裂|fractured/i.test(line)&&!line.startsWith('{')&&!fractureStatusLine(line))))item.block||='無法確認破裂詞綴位置，請使用進階複製'
 if(/工藝|crafted/i.test(raw)&&!item.mods.some(m=>m.crafted))item.block||='無法確認工藝詞綴位置，請使用進階複製'
 checkImportedMods(item)
 return inferItemTiers(item)
}
// 做裝模擬的「保留」：詞綴照常占位並阻擋同組，但任何工藝都不會選中它。
// kept 只由 simItem() 暫時加上，規劃與實戰的裝備沒有這個標記；它也不算破裂，不觸發破裂限制。
const isFixed=m=>!!(m.fractured||m.kept)
const keptMods=i=>i.mods.filter(m=>m.kept)
const nothingLeft=(i,reason)=>i.mods.some(m=>m.kept)?'除了保留的詞綴，沒有可以變動的詞綴':reason
const count=(item,s)=>item.mods.filter(m=>m.side===s).length
function actions(i){
 if(i.block||i.mods.some(m=>m.forgemark))return []
 if(i.rarity===0)return [0]
 const removable=i.mods.some(m=>!m.fractured)
 if(i.rarity===1)return [...(i.mods.length<2?[1]:[]),...(magicOnly(baseMap[i.base])?[]:[2]),...(removable?[4]:[])]
 return [...(i.mods.length<totalRareCap(i)?[3]:[]),...(removable?[4,5]:[])]
}
const grades=['','高階','完美']
function floorFor(a,grade){
 return a===4?0:(a<2?[0,44,70]:[0,35,50])[grade]
}
function pool(i,cap,floor=0){
 if(typeof socketPoolWarning==='function'&&socketPoolWarning(i))return []
 const rows=[]
 const added=typeof socketFamilies==='function'?socketFamilies(i):[],chrono=added.length>0
 const families=chrono?[...naturalFamilies(i),...added]:naturalFamilies(i)
 for(const f of families){
  if(count(i,f.side)>=(cap===rareCap(i)?rareCap(i,f.side):cap)||i.mods.some(m=>modGroupConflict(m,f)))continue
  const eligible=f.tiers.filter(t=>t.ilvlReq<=i.level&&t.weight>0)
  const min=Math.min(floor,Math.max(...eligible.map(t=>t.ilvlReq)))
  for(const t of eligible)if(t.ilvlReq>=min)rows.push({f,t,p:t.weight})
 }
 // 候選全數具備同一來源的權重才採用；只要有一項缺漏就維持等權，避免混合尺度。
 const own=chrono?rows.filter(row=>!row.f.socketCraft):rows
 if(own.length&&own.every(row=>row.t.communityWeight>0)){
  for(const row of own)row.p=row.t.communityWeight
 }
 // 符文詞綴查無權重，每階採這次抽選的平均機率，基底原有詞綴維持各自的權重。
 // 若整池改成等機率，稀有的高階詞綴會因為鑲了符文而變得容易出現。
 if(chrono)averageSocketRows(rows)
 const total=rows.reduce((sum,row)=>sum+row.p,0)
 for(const row of rows)row.p/=total
 return rows
}
function averageSocketRows(rows){
 const own=rows.filter(row=>!row.f.socketCraft),mean=own.length?own.reduce((sum,row)=>sum+row.p,0)/own.length:1
 for(const row of rows)if(row.f.socketCraft)row.p=mean
 return rows
}
function outcomes(i,a,grade=0){
 const floor=floorFor(a,grade)
 if(!actions(i).includes(a))return []
 if(a<=3)return pool(i,a<2?1:rareCap(i),floor)
 const removable=i.mods.map((m,n)=>({m,n})).filter(x=>!isFixed(x.m))
 return removable.flatMap(({m,n})=>{
  if(a===4)return [{remove:n,p:1/removable.length}]
  const copy={...i,mods:i.mods.filter(x=>x!==m)}
  return pool(copy,rareCap(i),floor).map(o=>({...o,remove:n,p:o.p/removable.length}))
 })
}
// Omen of Whittling uses modifier required level, not the displayed tier.
function whittlingOutcomes(i,grade=0){
 if(!actions(i).includes(5))return []
 const removable=i.mods.map((mod,index)=>({mod,index})).filter(x=>!isFixed(x.mod))
 const levels=removable.map(({mod})=>{
  if(mod.crafted||mod.blood||mod.forgemark)return null
  const family=(mod.desecrated&&typeof allFamilies==='function'?allFamilies(i):naturalFamilies(i)).find(f=>f.key===mod.key)
  const tiers=mod.tier?[mod.tier]:mod.tierCandidates||[]
  const requirements=[...new Set((family?.tiers||[]).filter(t=>tiers.includes(t.displayTier)).map(t=>t.ilvlReq))]
  return requirements.length===1?requirements[0]:null
 })
 if(!levels.length||levels.some(level=>level==null))return []
 const minimum=Math.min(...levels)
 const eligible=removable.filter((_,n)=>levels[n]===minimum).map(x=>x.index)
 const rows=outcomes(i,5,grade).filter(row=>eligible.includes(row.remove))
 if(eligible.some(index=>!rows.some(row=>row.remove===index)))return []
 const total=rows.reduce((sum,row)=>sum+row.p,0)
 return rows.map(row=>({...row,p:row.p/total}))
}
function roll(i,a,options=outcomes(i,a),rng=Math.random){
 if(!options.length)throw Error('無可用結果')
 let x=rng()
 const o=options.find(k=>(x-=k.p)<=0)||options.at(-1)
 const mods=i.mods.filter((m,n)=>n!==o.remove)
 if(o.f){
  const {f,t}=o
  const vals=(t.fixed?[]:ranges(t)).map(([lo,hi])=>{
   const scale=Math.max(1,10**Math.max(...[lo,hi].map(v=>(String(v).split('.')[1]||'').length)),f.id==='LifeRegeneration'||f.id==='DodgeRoll'?10:1)
   return (Math.round(lo*scale)+Math.floor(rng()*(Math.round((hi-lo)*scale)+1)))/scale
  })
  const template=t.template||(vals.length>1?catalogTemplates(baseMap[i.base],f,t)[0]:null)
  mods.push({text:template?template.replace(/\{(\d+)\}/g,(_,n)=>String(vals[+n]??0)):f.blood?f.title:f.abyss?f.title+' '+vals.join(' / ')+(t.statText.includes('%')?'%':''):describe(f,vals),value:vals[0]??0,values:vals,tier:t.displayTier,socketCraft:!!f.socketCraft,blood:!!f.blood,key:f.key,id:f.id,side:f.side})
 }
 return {...i,mods,rarity:a===0?1:a===2?2:i.rarity}
}
function daily(html,quotes,unit='崇高石'){
 const result={}
 if(!Object.keys(quotes).length||!html.includes('TW Realm Economy')||!html.includes('24h volume traded'))return result
 for(const [row] of html.matchAll(/<tr>[^]*?<\/tr>/g)){
  const fields=row.replace(/<[^>]*>/g,' ').trim().split(/\s+/)
  if(fields.length!==5||fields[3]!==unit)continue
  const [qty,name,ex,,vol]=fields
  const volume=Number(vol.replaceAll(',','')),price=ex/qty
  if(volume>0&&Number(qty)>0&&Number(ex)>0&&Number.isFinite(price)){
   if(unit==='神聖石'&&(volume<100||price<.25))continue
   result[name]=price
  }
 }
 return result
}
function rates(html,now=Date.now()){
 const result={},historical={}
 for(const match of html.matchAll(/\.setOption\((\{[^\n]{1,64000}?\})\);/g)){
  let c
  try{c=JSON.parse(match[1])}catch{continue}
  const unit={'崇高石 <-> 神聖石 hour':'DIV','崇高石 <-> 混沌石 hour':'C'}[c.title?.text]
  if(!unit||c.series?.[0]?.name!=='rate'||c.series[1]?.name!=='volume traded')continue
  const dates=c.xAxis?.[0]?.data
  if(!Array.isArray(dates)||JSON.stringify(dates)!==JSON.stringify(c.xAxis[1]?.data)||c.series.some(s=>s.data.length!==dates.length))continue
  dates.forEach((d,n)=>{
   if(!/^\d{4}-\d\d-\d\d \d\d:00:00 GMT\+8$/.test(d))return
   const time=Date.parse(d.slice(0,19).replace(' ','T')+'+08:00'),age=(now-time)/36e5,v=Number(c.series[0].data[n])
   const volume=Number(c.series[1].data[n])
   if(age>=1&&age<3&&v>0&&v<1e9&&volume>0&&time>(result[unit]?.time||0))result[unit]={time,v}
   if(age>=1&&age<=7*24&&v>0&&v<1e9&&volume>0){
    const h=historical[unit]??={sum:0,volume:0,time:0,samples:0}
    h.sum+=v*volume;h.volume+=volume;h.time=Math.max(h.time,time);h.samples++
   }
  })
 }
 for(const [unit,h] of Object.entries(historical))if(!result[unit])result[unit]={v:h.sum/h.volume,time:h.time,historical:true,samples:h.samples}
 return result
}

// PoE2DB item-vs-DIV hourly series quotes quantities of the item per Divine.
// Use only the hourly chart; daily series can have the reverse quote orientation.
function historicalDivineRate(html,name,now=Date.now()){
 if(!html.includes('TW Realm Economy'))return null
 for(const match of html.matchAll(/\.setOption\((\{[^\n]{1,64000}?\})\);/g)){
  let c
  try{c=JSON.parse(match[1])}catch{continue}
  if(c.title?.text!==name+' <-> 神聖石 hour'||c.series?.[0]?.name!=='rate'||c.series[1]?.name!=='volume traded')continue
  const dates=c.xAxis?.[0]?.data
  if(!Array.isArray(dates)||JSON.stringify(dates)!==JSON.stringify(c.xAxis[1]?.data)||c.series.some(s=>s.data.length!==dates.length))continue
  let sum=0,volume=0,samples=0,time=0
  dates.forEach((d,n)=>{
   if(!/^\d{4}-\d\d-\d\d \d\d:00:00 GMT\+8$/.test(d))return
   const stamp=Date.parse(d.slice(0,19).replace(' ','T')+'+08:00'),age=(now-stamp)/36e5,rate=Number(c.series[0].data[n]),weight=Number(c.series[1].data[n])
   if(age<1||age>30*24||!(rate>0)||!Number.isFinite(rate)||!(weight>0)||!Number.isFinite(weight))return
   sum+=weight/rate;volume+=weight;samples++;time=Math.max(time,stamp)
  })
  if(volume)return {v:sum/volume,samples,time}
 }
 return null
}
