'use strict'
// 武器 DPS、防具總防禦，以及台服市集的偽屬性。DPS 與防禦的算式與 Path of Building PoE2 相同：
// 傷害 =（基底 + 附加）×（1 + 增加物理傷害）×（1 + 品質）；防禦同理。攻擊速度見 attackSpeed。
// 不含暴擊、額外獲得傷害與角色本身的加成。
const STAT_LABELS={dps:'總 DPS',pdps:'物理 DPS',edps:'元素 DPS',defence:'總防禦',armour:'護甲',evasion:'閃避值',shield:'能量護盾'}
const WEAPON_STATS=['dps','pdps','edps'],DEFENCE_STATS=['defence','armour','evasion','shield']
const damageTypes={物理:0,火焰:1,冰冷:2,閃電:3,混沌:4,physical:0,fire:1,cold:2,lightning:3,chaos:4}
// 加總欄位：0 至 9 為五種附加傷害的下限與上限，10 增加物理傷害，11 攻擊速度，12 至 14 附加護甲、閃避、能量護盾，15 至 17 為對應的增加百分比，18 至 21 為火焰、冰冷、閃電、混沌抗性，22 最大生命，23 最大魔力，24 至 26 為力量、敏捷、智慧，27 增加最大能量護盾，28 移動速度。
const STAT_FIELDS=29
const statFieldsFor={dps:[0,1,2,3,4,5,6,7,8,9,10,11],pdps:[0,1,10,11],edps:[2,3,4,5,6,7,11],defence:[12,13,14,15,16,17],armour:[12,15],evasion:[13,16],shield:[14,17]}
// 台服市集的偽屬性：[鍵, 名稱, 市集條件, 採用欄位, 算法]。名稱以市集為準，重複者另註明算法。
// 算法以 2026-12-31 台服實際掛單逐項核對：固定詞綴、附魔與符文都計入，命定效果不計。
// 每 1 點力量算 2 點生命、每 1 點智慧算 2 點魔力。能量護盾只加詞綴數值，不含基底。
const RESISTS=[18,19,20,21],ELEMENTS=[18,19,20],ATTRIBUTES=[24,25,26]
const addFields=(sum,fields)=>fields.reduce((total,n)=>total+sum[n],0),lowestField=(sum,fields)=>Math.min(...fields.map(n=>sum[n])),countFields=(sum,fields)=>fields.filter(n=>sum[n]>0).length
const PSEUDO_STATS=[
 ['cold','總冰冷抗性','total_cold_resistance',[19]],
 ['fire','總火焰抗性','total_fire_resistance',[18]],
 ['lightning','總閃電抗性','total_lightning_resistance',[20]],
 ['elemental','總元素抗性','total_elemental_resistance',ELEMENTS],
 ['chaos','總混沌抗性','total_chaos_resistance',[21]],
 ['resist','總抗性（元素與混沌）','total_resistance',RESISTS],
 ['allElemental','全元素抗性（三種取最低）','total_all_elemental_resistances',ELEMENTS,lowestField],
 ['resistCount','抗性種類數','count_resistances',RESISTS,countFields],
 ['elementalCount','元素抗性種類數','count_elemental_resistances',ELEMENTS,countFields],
 ['strength','總力量','total_strength',[24]],
 ['dexterity','總敏捷','total_dexterity',[25]],
 ['intelligence','總智慧','total_intelligence',[26]],
 ['attributes','全能力（三種相加）','total_attributes',ATTRIBUTES],
 ['allAttributes','全能力（三種取最低）','total_all_attributes',ATTRIBUTES,lowestField],
 ['life','總最大生命','total_life',[22,24],sum=>sum[22]+2*sum[24]],
 ['mana','總最大魔力','total_mana',[23,26],sum=>sum[23]+2*sum[26]],
 ['flatShield','總最大能量護盾','total_energy_shield',[14]],
 ['increasedShield','增加最大能量護盾','increased_energy_shield',[27]],
 ['movement','增加移動速度','increased_movement_speed',[28]]
].map(([key,label,id,fields,total=addFields])=>({key,label,id:'pseudo.pseudo_'+id,fields,total:sum=>total(sum,fields),percent:RESISTS.includes(fields[0])&&total!==countFields||fields[0]>26}))
const PSEUDO=Object.fromEntries(PSEUDO_STATS.map(row=>[row.key,row]))
for(const {key,label,fields} of PSEUDO_STATS){STAT_LABELS[key]=label;statFieldsFor[key]=fields}
const pseudoTotals=sum=>Object.fromEntries(PSEUDO_STATS.map(({key,total})=>[key,total(sum)]))
const statToken='(\\{\\d\\}|\\d+(?:\\.\\d+)?)'
const statPatterns={
 damage:new RegExp('^(?:附加'+statToken+'至'+statToken+'(物理|火焰|冰冷|閃電|混沌)傷害|adds '+statToken+' to '+statToken+' (physical|fire|cold|lightning|chaos) damage)$'),
 physical:new RegExp('^(?:增加'+statToken+'%物理傷害|'+statToken+'% increased physical damage)$'),
 speed:new RegExp('^(?:(增加|減少)'+statToken+'%攻擊速度|'+statToken+'% (increased|reduced) attack speed)$'),
 flat:new RegExp('^\\+'+statToken+'(?:(?:最大)?(護甲值?|閃避值?|能量護盾)|點(護甲值?|閃避值?|能量護盾)| to (armour|evasion rating|maximum energy shield))$'),
 percent:new RegExp('^(?:增加'+statToken+'%((?:護甲值?|閃避值?|能量護盾|、|和|與|及)+)|'+statToken+'% increased ((?:armour|evasion rating|evasion|energy shield|, | and )+))$'),
 pool:new RegExp('^([+-]?)'+statToken+'(?:點?最大(生命|魔力)| to maximum (life|mana))$'),
 resist:new RegExp('^([+-]?)'+statToken+'%(?:((?:全元素|火焰|冰冷|閃電|混沌|、|和|與|及)+)抗性| to ((?:all elemental|fire|cold|lightning|chaos|, | and )+) resistances?)$'),
 attribute:new RegExp('^([+-]?)'+statToken+'(?:點?((?:全部能力值|力量|敏捷|智慧|、|和|與|及)+)| to ((?:all attributes|strength|dexterity|intelligence|, | and )+))$'),
 global:new RegExp('^(?:(增加|減少)'+statToken+'%(最大能量護盾|移動速度)|'+statToken+'% (increased|reduced) (maximum energy shield|movement speed))$')
}
const defenceFields=text=>[/護甲|armour/.test(text)&&0,/閃避|evasion/.test(text)&&1,/能量護盾|energy shield/.test(text)&&2].filter(n=>n!==false)
const resistFields=text=>/全元素|all elemental/.test(text)?ELEMENTS:[/火焰|fire/,/冰冷|cold/,/閃電|lightning/,/混沌|chaos/].map((r,n)=>r.test(text)&&18+n).filter(Boolean)
const attributeFields=text=>/全部能力值|all attributes/.test(text)?ATTRIBUTES:[/力量|strength/,/敏捷|dexterity/,/智慧|intelligence/].map((r,n)=>r.test(text)&&24+n).filter(Boolean)
// 傳回 [欄位, 數值或 {n}, 正負]。只辨識整行相符的本地詞綴，其他文字不影響數值。
function statLine(raw){
 let line=raw.replace(/^\{[^}]*[a-z\u4e00-\u9fff][^}]*\}\s*/i,'').replace(/\s*\([a-z\u4e00-\u9fff ]+\)\s*$/i,'').replace(/(\d)\s*\(\s*[+-]?\d+(?:\.\d+)?\s*[-–—~至]\s*[+-]?\d+(?:\.\d+)?\s*\)/g,'$1').trim()
 line=/[\u4e00-\u9fff]/.test(line)?line.replace(/\s+/g,''):line.toLowerCase()
 let m
 if(m=line.match(statPatterns.damage)){const at=damageTypes[m[3]||m[6]]*2;return [[at,m[1]||m[4],1],[at+1,m[2]||m[5],1]]}
 if(m=line.match(statPatterns.physical))return [[10,m[1]||m[2],1]]
 if(m=line.match(statPatterns.speed))return [[11,m[2]||m[3],m[1]==='減少'||m[4]==='reduced'?-1:1]]
 if(m=line.match(statPatterns.flat))return defenceFields(m[2]||m[3]||m[4]).map(n=>[12+n,m[1],1])
 if(m=line.match(statPatterns.percent))return defenceFields(m[2]||m[4]).map(n=>[15+n,m[1]||m[3],1])
 const signed=/^(?:-|減少)$|reduced/
 if(m=line.match(statPatterns.pool))return [[/生命|life/.test(m[3]||m[4])?22:23,m[2],signed.test(m[1])?-1:1]]
 if(m=line.match(statPatterns.resist))return resistFields(m[3]||m[4]).map(n=>[n,m[2],signed.test(m[1])?-1:1])
 if(m=line.match(statPatterns.attribute))return attributeFields(m[3]||m[4]).map(n=>[n,m[2],signed.test(m[1])?-1:1])
 if(m=line.match(statPatterns.global))return [[/能量護盾|energy shield/.test(m[3]||m[6])?27:28,m[2]||m[4],signed.test(m[1]||m[5])?-1:1]]
 return []
}
const statLines=text=>String(text||'').split('\n').flatMap(statLine)
const familyStatCache=new Map()
// 詞綴家族影響的欄位。沒有影響時傳回 null。
function familyStats(base,f){
 const key=base+'|'+f.id+'|'+f.key
 if(!familyStatCache.has(key)){
  const found=f.tiers?.[0]?templatesFor(baseMap[base],f,f.tiers[0]).map(statLines).find(rows=>rows.length):null
  familyStatCache.set(key,found||null)
 }
 return familyStatCache.get(key)
}
const statValue=(token,values)=>token[0]==='{'?values[+token[1]]:+token
function addStatLines(total,rows,values=[]){
 for(const [field,token,sign] of rows){const value=statValue(token,values);if(Number.isFinite(value))total[field]+=sign*value}
 return total
}
// 對數值最不利（或最有利）的骰值。
function tierStats(rows,t,best=false){
 const bounds=ranges(t),total=new Float64Array(STAT_FIELDS)
 for(const [field,token,sign] of rows){
  const range=token[0]==='{'?bounds[+token[1]]:[+token,+token]
  if(range)total[field]+=sign*range[sign>0===best?1:0]
 }
 return total
}
const statFamilyCache=new Map()
function statFamilyOf(item,mod){
 const key=item.base+'|'+mod.id+'|'+mod.key
 if(!statFamilyCache.has(key)){
  const rows=allFamilies(item).filter(f=>f.key===mod.key),found=rows.find(f=>f.id===mod.id)||rows[0]
  if(!found)return null
  statFamilyCache.set(key,found)
 }
 return statFamilyCache.get(key)
}
function modStats(item,mod){
 if(mod.forgemark||mod.failedReveal)return null
 const family=mod.key&&statFamilyOf(item,mod),rows=family&&familyStats(item.base,family)
 if(!rows){const literal=statLines(mod.text);return literal.length&&literal.every(([,token])=>token[0]!=='{')?addStatLines(new Float64Array(STAT_FIELDS),literal):null}
 const count=Math.max(...rows.map(([,token])=>token[0]==='{'?+token[1]+1:0))
 // 詞綴記錄的是催化前的數值，遊戲與市集顯示催化後的數值。
 if(mod.values?.length>=count)return addStatLines(new Float64Array(STAT_FIELDS),rows,qualityState(item).tag?mod.values.map(value=>catalystValue(item,{...mod,value})):mod.values)
 const tier=family.tiers.find(t=>t.displayTier===mod.tier)
 if(tier)return tierStats(rows,tier)
 return count<=1&&Number.isFinite(mod.value)?addStatLines(new Float64Array(STAT_FIELDS),rows,[mod.value]):null
}
const sumStats=list=>list.reduce((total,row)=>{if(row)for(let n=0;n<STAT_FIELDS;n++)total[n]+=row[n];return total},new Float64Array(STAT_FIELDS))
// 鑲嵌、附魔與固定詞綴等不占詞綴欄位的部分。
function fixedStats(item){
 const total=new Float64Array(STAT_FIELDS),slots=socketSlots(item)
 for(const line of item.extra||[])if(!/^(?:插槽：|鑲嵌 · )/.test(line))addStatLines(total,statLines(line))
 for(const enchant of enchantsOf(item))addStatLines(total,statLines(enchant.text))
 for(const slot of slots||[])if(slot?.effect)addStatLines(total,statLines(slot.effect))
 return total
}
const statNumber=x=>Number(x.toFixed(5))
const roundStat=x=>Math.floor(x+.5+1e-9)
// 遊戲以整數毫秒計算攻擊時間，不足一毫秒捨去，再換算成小數兩位的每秒次數。以台服市集的 50 把武器核對。
const attackSpeed=(speed,increased)=>roundStat(1e5/Math.floor(Math.round(1e3/speed)/(1+increased/100)+1e-9))/100
function statTotals(base,sum,quality){
 const q=1+quality/100,totals=pseudoTotals(sum)
 if(!base)return totals
 if(base.d){
  const speed=attackSpeed(base.s,sum[11])
  const hit=[0,1,2,3,4].map(n=>[0,1].reduce((total,end)=>{const value=(base.d[n]?.[end]||0)+sum[n*2+end];return total+roundStat(n?value:value*(1+sum[10]/100)*q)},0)/2*speed)
  return {pdps:hit[0],edps:hit[1]+hit[2]+hit[3],dps:hit.reduce((a,b)=>a+b,0),speed,...totals}
 }
 const [armour,evasion,shield]=[base.a,base.e,base.es].map((flat,n)=>roundStat((flat+sum[12+n])*(1+sum[15+n]/100)*q))
 return {armour,evasion,shield,defence:armour+evasion+shield,...totals}
}
const baseStats=item=>typeof BASE_STATS!=='undefined'&&Object.hasOwn(BASE_STATS,item.base)?BASE_STATS[item.base]:null
const pseudoFieldCache=new Map()
// 此部位的一般詞綴能出現，或裝備上已有的偽屬性。三種取最低的項目須三種都有。
function pseudoChoices(item){
 if(!baseMap[item.base])return []
 if(!pseudoFieldCache.has(item.base)){
  const fields=new Set()
  for(const f of naturalFamilies(create(item.base,82)))for(const [field,,sign] of familyStats(item.base,f)||[])if(sign>0)fields.add(field)
  pseudoFieldCache.set(item.base,fields)
 }
 const possible=pseudoFieldCache.get(item.base),own=itemSum(item)
 const reach=own.map((value,n)=>value>0||possible.has(n)?1:0)
 return PSEUDO_STATS.filter(({total})=>total(reach)>0).map(({key})=>key)
}
const baseChoices=item=>{const base=baseStats(item);return !base?[]:base.d?WEAPON_STATS:DEFENCE_STATS}
const statChoices=item=>[...baseChoices(item),...pseudoChoices(item)]
const itemSum=item=>sumStats([fixedStats(item),...item.mods.map(m=>modStats(item,m))])
// 這件裝備的實際數值。基底資料缺漏時沒有 DPS 與防禦，不以零代替。
const itemStats=item=>statTotals(baseStats(item),itemSum(item),qualityState(item).amount||0)
const itemStat=(item,stat)=>item.base?itemStats(item)?.[stat]??null:null
// 品質只提高物理傷害與防禦。
const qualityStat=goal=>!!goal.stat&&goal.stat!=='edps'&&!PSEUDO[goal.stat]
const statGoal=(stat,min)=>({key:'stat|'+stat,stat,title:STAT_LABELS[stat],side:'stat',min,tier:0})
// 掛單比較用：這條詞綴是否影響指定數值。
function affectsStat(item,mod,stat){
 const row=modStats(item,mod)
 return !!row&&statFieldsFor[stat].some(n=>row[n])
}
const showStat=(key,value)=>STAT_LABELS[key]+' '+statNumber(Math.round(value*10)/10)+(PSEUDO[key]?.percent?'%':'')
function statSummary(item){
 const stats=itemStats(item),base=baseChoices(item)
 return base.length?base.map(key=>showStat(key,stats[key])).join('、')+'（品質 '+(qualityState(item).amount||0)+'%）':''
}

// 把總值目標換成詞綴組合，讓既有的工藝搜尋直接使用。每條詞綴以該階最低數值計算，組合達成即保證達標。
// 每組詞綴家族只取機會最高的階級搭配，再依機會排序。未列入的高骰與其他搭配只會讓實際成本更低。
function statVariants(item,goals,need,locked=[],count=4){
 const wanted=goals.filter(g=>g.stat)
 if(!wanted.length)return {variants:[{goals,need}]}
 if(need<goals.length)return {variants:[],reason:'含總值目標時，所有目標都須達成，請把「至少達成」調為全部。'}
 const base=baseStats(item)
 if(!base&&wanted.some(g=>!PSEUDO[g.stat]))return {variants:[],reason:'此基底缺少基礎數值，無法計算 DPS 或防禦。'}
 const quality=qualityState(item).amount||0,fields=new Set(wanted.flatMap(g=>statFieldsFor[g.stat])),useful=row=>!!row&&row.some((v,n)=>v&&fields.has(n))
 const others=goals.filter(g=>!g.stat),families=goalFamilies(item)
 const slots={},taken=[],fixed=[fixedStats(item)]
 for(const side of ['prefix','suffix'])slots[side]=magicOnly(baseMap[item.base])?1:rareCap(item,side)
 const occupy=(mod,row)=>{slots[mod.side]--;taken.push(mod);fixed.push(row)}
 // 保留及破裂的詞綴一定留在裝備上。
 for(const mod of item.mods.filter(m=>m.fractured||locked.includes(m)))occupy(mod,modStats(item,mod))
 for(const g of others.filter(g=>!g.instill)){
  if(taken.some(m=>m.key===g.key))continue
  const f=families.find(f=>f.key===g.key),rows=f&&familyStats(item.base,f)
  const tiers=f?.tiers.filter(t=>(!g.tier||t.displayTier<=g.tier)&&(ranges(t)[0]?.[1]??0)>=g.min)||[]
  if(f)occupy(f,rows&&tiers.length?tierStats(rows,tiers.at(-1)):null)
 }
 const reached=(sum,list=wanted)=>{const stats=statTotals(base,sum,quality);return list.every(g=>stats[g.stat]>=g.min-1e-9)}
 const start=sumStats(fixed)
 const choices=[],weight={}
 const natural=naturalFamilies(item)
 for(const side of ['prefix','suffix'])weight[side]=natural.filter(f=>f.side===side).reduce((sum,f)=>sum+f.tiers.filter(t=>t.ilvlReq<=item.level).reduce((n,t)=>n+t.weight,0),0)
 for(const f of families){
  const rows=familyStats(item.base,f),own=item.mods.find(m=>m.key===f.key&&!taken.includes(m)&&!m.forgemark&&!m.failedReveal)
  if(!rows||taken.some(m=>modGroupConflict(m,f))||!(own||natural.includes(f))||choices.some(c=>c.f.key===f.key))continue
  const options=[]
  if(own){
   const tier=own.tier&&f.tiers.find(t=>t.displayTier===own.tier)
   if(tier&&own.value>=(ranges(tier)[0]?.[0]??0))options.push({row:tierStats(rows,tier),score:0,goal:{tier:own.tier,min:0}})
   options.push({row:modStats(item,own),score:-1e-3,goal:{tier:own.tier||0,min:own.value}})
  }
  if(natural.includes(f)){
   let share=0,worst=null
   for(const t of [...f.tiers].sort((a,b)=>a.displayTier-b.displayTier))if(t.ilvlReq<=item.level&&t.weight>0){
    share+=t.weight
    // 「此階以上」取其中最差的結果，避免較高階的下限反而較低。
    const row=tierStats(rows,t),damage=n=>row[n]+row[n+1]<worst[n]+worst[n+1]
    worst=!worst?row:row.map((v,n)=>n<10?((damage(n-n%2))?v:worst[n]):Math.min(v,worst[n]))
    options.push({row:worst,top:tierStats(rows,t,true),score:Math.log(share/weight[f.side]),goal:{tier:t.displayTier,min:0}})
   }
  }
  const kept=options.filter(o=>useful(o.row))
  if(kept.length)choices.push({f,options:kept})
 }
 const plus=(sum,row)=>{const next=Float64Array.from(sum);for(let n=0;n<STAT_FIELDS;n++)next[n]+=row[n];return next}
 const strongestRow=(c,option=o=>o.row)=>c.options.reduce((best,o)=>{const row=option(o);return Float64Array.from(best,(v,n)=>Math.max(v,row[n]))},new Float64Array(STAT_FIELDS).fill(-Infinity))
 const strongest=(option,list)=>list.reduce((sum,c)=>plus(sum,strongestRow(c,option)),start)
 const found=[],limit=Object.fromEntries(wanted.map(g=>[g.stat,{low:0,high:0}]))
 function assign(set){
  const low=statTotals(base,strongest(o=>o.row,set),quality),high=statTotals(base,strongest(o=>o.top||o.row,set),quality)
  for(const g of wanted){limit[g.stat].low=Math.max(limit[g.stat].low,low[g.stat]);limit[g.stat].high=Math.max(limit[g.stat].high,high[g.stat])}
  if(!wanted.every(g=>low[g.stat]>=g.min-1e-9))return
  let best=null
  // 後面各條全取最高保證值仍不達標時，不再往下搭配。
  const rest=set.map((_,n)=>set.slice(n).reduce((sum,c)=>plus(sum,strongestRow(c)),new Float64Array(STAT_FIELDS)))
  const walk=(n,sum,score,picks)=>{
   if(best&&score<=best.score||n<set.length&&!reached(plus(sum,rest[n])))return
   if(n===set.length){if(reached(sum))best={score,picks,sum};return}
   for(const o of [...set[n].options].sort((a,b)=>b.score-a.score))walk(n+1,plus(sum,o.row),score+o.score,[...picks,o])
  }
  walk(0,start,0,[])
  // 少掉任一條仍達標時，較少的組合已另外列入。
  if(best&&!best.picks.some((_,skip)=>reached(best.picks.reduce((sum,o,n)=>n===skip?sum:plus(sum,o.row),start))))found.push({set,...best})
 }
 const combine=(from,set,room)=>{
  assign(set)
  for(let n=from;n<choices.length;n++){
   const c=choices[n]
   if(!room[c.f.side]||set.some(x=>modGroupConflict({id:x.f.id,groups:x.f.groups},c.f)))continue
   combine(n+1,[...set,c],{...room,[c.f.side]:room[c.f.side]-1})
  }
 }
 combine(0,[],slots)
 found.sort((a,b)=>b.score-a.score)
 if(!found.length){
  const show=value=>statNumber(Math.round(value*10)/10)
  const most=wanted.map(g=>STAT_LABELS[g.stat]+'目標 '+statNumber(g.min)+'，最低保證 '+show(limit[g.stat].low)+'，骰滿 '+show(limit[g.stat].high)).join('；')
  const crowded=wanted.length+others.length>1&&wanted.every(g=>limit[g.stat].low>=g.min-1e-9)
  return {variants:[],reason:crowded?'各目標分開都能達成，合在一起時前綴或後綴的位置不足，找不到保證達標的組合。請降低其中幾項，或減少目標。':'以物等 '+item.level+'、品質 '+quality+'% 與一般詞綴計算，找不到保證達標的組合（'+most+'）。請降低目標、提高品質或改用較好的基底。'}
 }
 return {variants:found.slice(0,count).map(({set,picks,sum})=>{
  const affixes=set.map((c,n)=>({key:c.f.key,title:c.f.title,side:c.f.side,...picks[n].goal})),stats=statTotals(base,sum,quality)
  const combined=[...others,...affixes]
  return {goals:combined,need:combined.length,label:(affixes.map(g=>g.title.replace(/\n/g,'／')+(g.tier?' T'+g.tier+' 以上':' ≥ '+g.min)).join(' ＋ ')||'保留的詞綴')+'，保證 '+wanted.map(g=>STAT_LABELS[g.stat]+' '+statNumber(Math.floor(stats[g.stat]*10)/10)).join('、')}
 })}
}
