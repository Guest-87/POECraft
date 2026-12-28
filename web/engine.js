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
function ranges(t){return !t.valueRange?.length?[]:Array.isArray(t.valueRange[0])?t.valueRange:[t.valueRange]}
function describe(f,values){
 const pct=/[%]/.test(f.tiers[0].statText)
 return label(f)+'  '+values.map((v,i)=>v+(pct&&!i?'%':'')).join(' / ')
}
const baseMap={}
const jewelPool=k=>/^(Time-Lost_)?(Ruby|Emerald|Sapphire|Diamond)$/.test(k||'')
const magicOnly=k=>/^(Life_Flasks|Mana_Flasks|Charms)$/.test(k||'')
const rareCap=i=>jewelPool(baseMap[i.base])?2:3
function initPools(){
 for(const [k,rows] of Object.entries(POOLS)){
  for(const f of rows){f.key=f.id+'|'+f.name; f.title=label(f)}
  for(const name of BASES[k])baseMap[name]=k
 }
}
function create(base,level){
 if(!Number.isInteger(level)||level<1||level>100)throw Error('物品等級須為 1～100')
 return {base,level,rarity:0,mods:[],extra:[],block:typeof specialBases!=='undefined'&&specialBases.has(base)?'特殊基底目前只供檢視，獨有詞池尚待驗證':''}
}
const patterns=[
 [/移動速度|movement speed/i,'MovementVelocity'],[/最大生命|maximum life/i,'IncreasedLife'],[/最大魔力|maximum mana/i,'IncreasedMana'],
 [/火焰抗性|fire resistance/i,'FireResistance'],[/冰冷抗性|cold resistance/i,'ColdResistance'],
 [/閃電抗性|lightning resistance/i,'LightningResistance'],[/混沌抗性|chaos resistance/i,'ChaosResistance'],
 [/每秒.*(?:生命|回復)|life regeneration/i,'LifeRegeneration'],[/暈眩門檻|stun threshold/i,'StunThreshold'],
 [/力量|strength/i,'Strength'],[/智慧|intelligence/i,'Intelligence'],[/敏捷|dexterity/i,'Dexterity'],
 [/物品.*稀有度|rarity of items/i,'ItemFoundRarityIncrease'],[/能力值需求|attribute requirements/i,'LocalAttributeRequirements'],
 [/能量護盾充能|shield recharge/i,'EnergyShieldRegeneration'],
 [/護甲|閃避值|能量護盾|armour|evasion rating|energy shield/i,'BaseLocalDefences']
]
function importedModText(f,line,values){
 if(!f||values.length!==1||!/[a-z]/i.test(line))return line
 const amount=(/^\s*\+/.test(line)?'+':'')+values[0]+(line.includes('%')?'%':'')
 const title=f.title
 if(/\bincreased\b/i.test(line)&&!title.includes('增加'))return '增加 '+amount+' '+title
 return amount+' '+title
}
function importedProperty(line){
 const match=line.match(/^(Sockets|插槽|Quality|品質|LevelReq|需求等級)\s*[:：]\s*(.*)$/i)
 if(!match)return null
 const name={sockets:'插槽',quality:'品質',levelreq:'需求等級'}[match[1].toLowerCase()]||match[1]
 return name+'：'+(match[2].trim()||'無')
}
function matchingTiers(f,level,value){
 return (f?.tiers||[]).filter(t=>{
  const bounds=ranges(t)
  return t.ilvlReq<=level&&bounds.length===1&&value>=bounds[0][0]&&value<=bounds[0][1]
 })
}
function inferItemTiers(item){
 if(item.block)return item
 const families=POOLS[baseMap[item.base]]||[]
 return {...item,mods:item.mods.map(mod=>{
  if(mod.tier&&mod.tierSource!=='inferred'||mod.crafted||mod.desecrated||!Number.isFinite(mod.value))return mod
  const family=families.find(f=>f.key===mod.key)
  const candidates=[...new Set(matchingTiers(family,item.level,mod.value).map(t=>t.displayTier).filter(t=>Number.isInteger(t)&&t>0))].sort((a,b)=>a-b)
  if(candidates.length===1)return {...mod,tier:candidates[0],tierCandidates:undefined,tierSource:'inferred'}
  return {...mod,tier:null,tierCandidates:candidates.length?candidates:undefined,tierSource:undefined}
 })}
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
 const english=Object.keys(ENGLISH_BASES).sort((a,b)=>b.length-a.length).find(name=>last.toLowerCase().includes(name.toLowerCase()))
 const base=baseMap[last]?last:(english?ENGLISH_BASES[english]:Object.keys(baseMap).sort((a,b)=>b.length-a.length).find(x=>last.includes(x))||last)
 const item=create(base,Number(lines[li].split(/[:：]/)[1]))
 const itemClass=lines.find(line=>/^(物品種類|Item Class)\s*[:：]/i.test(line))
 if(itemClass)item.itemClass=itemClass.split(/[:：]/)[1].trim()
 for(const line of lines.slice(ri+1,li)){
  const property=importedProperty(line)
  if(property)item.extra.push(property)
 }
 item.name=head.length===1&&english&&last.toLowerCase()===english.toLowerCase()?base:head[0]
 const r=lines[ri].split(/[:：]/)[1].trim()
 item.rarity=[/普通|一般|normal/i,/魔法|magic/i,/稀有|rare/i,/傳奇|unique/i].findIndex(p=>p.test(r))
 const rows=POOLS[baseMap[base]]||[]
 if(!rows.length||item.rarity<0||item.rarity>2||/符鍛|符煉|runeforged|runemastered/i.test(last))item.block='此基底或稀有度目前只供檢視'
 if(/已[汙污]染|Corrupted|未鑑定|Unidentified|褻瀆|desecrated|已鏡像|Mirrored/i.test(raw))item.block='特殊狀態裝備只供檢視'
 let meta='',group,implicitCount=0
 for(const line of lines.slice(li+1)){
  if(/^-{4,}$/.test(line)){meta='';group=null;continue}
  const property=importedProperty(line)
  if(property){item.extra.push(property);continue}
  if(compact&&/^Implicits\s*[:：]\s*\d+$/i.test(line)){
   implicitCount=Number(line.split(/[:：]/)[1]);continue
  }
  if(implicitCount>0){item.extra.push(line);implicitCount--;continue}
  if(line.startsWith('{')){meta=line;group=null;continue}
  if(/implicit|固定|基礎詞綴|附魔|enchant|符文|rune|插槽|品質|需求|天賦|^[(（]/i.test(meta+' '+line)){item.extra.push(line);continue}
  if(meta&&group){group.text+=' ／ '+line;item.block='複合詞綴需進一步核對';continue}
  const clean=line.replace(/[（(]\s*\d+(?:\.\d+)?\s*[-–—~至]\s*\d+(?:\.\d+)?\s*[)）]/g,'')
  const values=clean.match(/\d+(?:\.\d+)?/g)||[]
  let id=patterns.find(([p])=>p.test(clean))?.[1]
  if(id==='BaseLocalDefences'&&clean.includes('%'))id='DefencesPercent'
  const side=/前綴|prefix/i.test(meta)?'prefix':/後綴|suffix/i.test(meta)?'suffix':''
  const shape=s=>s.replace(/\s/g,'').replace(/[+-]?\d+(?:\.\d+)?/g,'#').replace(/\+#/g,'#')
  const exact=rows.filter(x=>!side||side===x.side).filter(x=>x.tiers.some(t=>t.template&&shape(t.template.replace(/\{\d+\}/g,'0'))===shape(clean)))
  const f=exact.length===1?exact[0]:rows.find(x=>x.id===id&&(!side||side===x.side))
  if(f)id=f.id
  if(!side&&id==='StunThreshold'&&item.mods.some(m=>m.id==='DefencesPercent'))item.block||='無法判定複合詞綴，請改用進階複製'
  const tier=Number(meta.match(/(?:階級|階層|等級|Tier|T)\s*[:：]?\s*(\d+)/i)?.[1])||null
  const value=Number(values[0])
  const choices=matchingTiers(f,item.level,value)
  if((tier&&!choices.some(t=>t.displayTier===tier))||!choices.length||values.length!==1||item.mods.some(m=>m.id===id)||/元素傷害|偏斜|複合/.test(line))item.block||='含未辨識或複合詞綴，暫停試算'
  group={text:importedModText(f,line,values),id,key:f?.key,tier,side:side||f?.side,value,
   fractured:/破裂|fractured/i.test(meta),crafted:/工藝|crafted/i.test(meta),desecrated:/褻瀆|desecrated/i.test(meta)}
  item.mods.push(group)
 }
 if(implicitCount)item.block||='固定詞綴數量與裝備文字不符，請重新匯入'
 if(/破裂|fractured/i.test(raw)&&(!item.mods.some(m=>m.fractured)||lines.some(line=>/破裂|fractured/i.test(line)&&!line.startsWith('{'))))item.block||='無法確認破裂詞綴位置，請使用進階複製'
 if(/工藝|crafted/i.test(raw)&&item.mods.filter(m=>m.crafted).length!==1)item.block||='無法確認工藝詞綴位置，請使用進階複製'
 if(item.mods.length>(item.rarity===2?rareCap(item)*2:item.rarity*2)||['prefix','suffix'].some(s=>count(item,s)>(item.rarity===2?rareCap(item):item.rarity)))item.block||='詞綴位置異常，請用進階複製'
 return inferItemTiers(item)
}
const count=(item,s)=>item.mods.filter(m=>m.side===s).length
function actions(i){
 if(i.block)return []
 if(i.rarity===0)return [0]
 const removable=i.mods.some(m=>!m.fractured)
 if(i.rarity===1)return [...(i.mods.length<2?[1]:[]),...(magicOnly(baseMap[i.base])?[]:[2]),...(removable?[4]:[])]
 return [...(i.mods.length<rareCap(i)*2?[3]:[]),...(removable?[4,5]:[])]
}
const grades=['','高階','完美']
function floorFor(a,grade){
 return a===4?0:(a<2?[0,44,70]:[0,35,50])[grade]
}
function pool(i,cap,floor=0){
 const rows=[]
 let total=0
 for(const f of POOLS[baseMap[i.base]]){
  if(count(i,f.side)>=cap||i.mods.some(m=>m.id===f.id))continue
  const eligible=f.tiers.filter(t=>t.ilvlReq<=i.level&&t.weight>0)
  const min=Math.min(floor,Math.max(...eligible.map(t=>t.ilvlReq)))
  for(const t of eligible)if(t.ilvlReq>=min){rows.push({f,t,p:t.weight});total+=t.weight}
 }
 for(const row of rows)row.p/=total
 return rows
}
function outcomes(i,a,grade=0){
 const floor=floorFor(a,grade)
 if(!actions(i).includes(a))return []
 if(a<=3)return pool(i,a<2?1:rareCap(i),floor)
 const removable=i.mods.map((m,n)=>({m,n})).filter(x=>!x.m.fractured)
 return removable.flatMap(({m,n})=>{
  if(a===4)return [{remove:n,p:1/removable.length}]
  const copy={...i,mods:i.mods.filter(x=>x!==m)}
  return pool(copy,rareCap(i),floor).map(o=>({...o,remove:n,p:o.p/removable.length}))
 })
}
function roll(i,a,options=outcomes(i,a),rng=Math.random){
 if(!options.length)throw Error('無可用結果')
 let x=rng()
 const o=options.find(k=>(x-=k.p)<=0)||options.at(-1)
 const mods=i.mods.filter((m,n)=>n!==o.remove)
 if(o.f){
  const {f,t}=o
  const vals=ranges(t).map(([lo,hi])=>{
   const scale=Math.max(1,10**Math.max(...[lo,hi].map(v=>(String(v).split('.')[1]||'').length)),f.id==='LifeRegeneration'||f.id==='DodgeRoll'?10:1)
   return (Math.round(lo*scale)+Math.floor(rng()*(Math.round((hi-lo)*scale)+1)))/scale
  })
  mods.push({text:t.template?t.template.replace(/\{(\d+)\}/g,(_,n)=>String(vals[+n]??0)):f.blood?f.title:f.abyss?f.title+' '+vals.join(' / ')+(t.statText.includes('%')?'%':''):describe(f,vals),value:vals[0]??0,tier:t.displayTier,key:f.key,id:f.id,side:f.side})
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
 const result={}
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
   if(age>=1&&age<3&&v>0&&v<1e9&&Number(c.series[1].data[n])>0&&time>(result[unit]?.time||0))result[unit]={time,v}
  })
 }
 return result
}
