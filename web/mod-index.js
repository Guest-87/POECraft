'use strict'
// 詞綴查詢的資料層：把各部位詞池整理成「一條詞綴對應哪些部位、來源與階級」。不碰介面。
// 一般詞綴的標籤採編年史標示；沒有標示的（精髓、汙染附魔、多數傳奇詞綴）先找同文字的詞綴，再依敘述歸類。
const MOD_TAGS=[
 ['life','生命',/\blife\b|\brecoup/i,/生命/],
 ['mana','魔力',/\bmana\b/i,/魔力/],
 ['energy_shield','能量護盾',/energy shield/i,/能量護盾/],
 ['armour','護甲',/\barmour\b/i,/護甲/],
 ['evasion','閃避',/\bevasion\b|\bevade|\bdeflect/i,/閃避|偏斜/],
 ['block','格擋',/\bblock/i,/格擋/],
 ['resistance','抗性',/resistance/i,/抗性/],
 ['attribute','能力值',/\b(?:strength|dexterity|intelligence|attributes?)\b/i,/力量|敏捷|智慧|能力值|屬性/],
 ['fire','火焰',/\bfire\b|\bignit|\bburn/i,/火焰|點燃|燃燒/],
 ['cold','冰冷',/\bcold\b|\bfreez|\bfrozen|\bchill/i,/冰冷|冰凍|冰緩/],
 ['lightning','閃電',/\blightning\b|\bshock|\belectrocut/i,/閃電|感電/],
 ['chaos','混沌',/\bchaos\b|\bpoison|\bwither/i,/混沌|中毒|凋零/],
 ['physical','物理',/\bphysical\b|\bbleed|\bimpale/i,/物理|流血|穿刺/],
 ['elemental','元素',/\belemental|\belements?\b|\bfire\b|\bcold\b|\blightning\b|\bexposure\b|\binfusion/i,/元素|火焰|冰冷|閃電|曝曬/],
 ['ailment','異常狀態',/\bailment|\bignit|\bfreez|\bfrozen|\bchill|\bshock|\bpoison|\bbleed|\belectrocut/i,/異常狀態|點燃|冰凍|冰緩|感電|中毒|流血/],
 ['speed','速度',/\bspeed\b|\bfaster\b|\bslower\b|\bcooldown recovery/i,/速度|加速|冷卻時間恢復/],
 ['critical','暴擊',/\bcritical/i,/暴擊(?!球)/],
 ['attack','攻擊',/\battack|\bmelee\b|\bprojectile|\bbows?\b|\bstrikes?\b|\baccuracy|\bweapon/i,/攻擊|近戰|投射物|命中|武器/],
 ['caster','法術',/\bspells?\b|\bcast\b|\bcasting\b|\bcurse/i,/法術|施法|詛咒/],
 ['damage','傷害',/\bdamage\b/i,/傷害/],
 ['minion','召喚物',/\bminion|\bcompanion|\ballies\b|\bally\b/i,/召喚物|夥伴|友方/],
 ['aura','光環',/\baura|\bpresence\b/i,/光環|存在範圍/],
 ['curse','詛咒',/\bcurse|\bhex/i,/詛咒/],
 ['gem','技能等級',/\bgems?\b|\blevel of all\b/i,/寶石|技能等級/],
 ['flask','藥劑',/\bflask/i,/藥劑/],
 ['charm','護符',/\bcharm/i,/護符/],
 ['charge','暴擊／狂怒／耐力球',/\b(?:power|frenzy|endurance) charge/i,/暴擊球|狂怒球|耐力球/],
 // 以下四類編年史沒有標籤，一律依敘述歸類。
 ['stun','暈眩',/\bstun|\bdaze|\bpinn?/i,/暈眩|目眩|釘身/,true],
 ['spirit','精魂',/\bspirit\b/i,/精魂/,true],
 ['area','範圍效果',/area of effect/i,/範圍效果/,true],
 ['duration','持續時間',/\bduration\b/i,/持續時間/,true],
 ['drop','物品掉落',/\brarity of items|\bquantity of|\bgold\b/i,/稀有度|物品數量|金幣/],
 ['other','其他']
]
const MOD_TAG_NAMES=Object.fromEntries(MOD_TAGS.map(([tag,name])=>[tag,name]))
const MOD_TAG_ALIASES={power_charge:'charge',frenzy_charge:'charge',endurance_charge:'charge',life_flask:'flask',poison:'ailment',bleed:'ailment'}
// 分區與名稱照編年史部位頁面的順序：[來源, 名稱, 圖示用的物品名稱, 說明]。
const CLASS_RUNES=['索魯德的強權','烏特雷的星空','克洛爾的狩獵','卡特拉的愁悵','梅德偉的照料','沃拉娜的殘殺','阿德爾的背叛']
const MOD_SECTIONS=[
 ['normal','基礎','',''],
 ...CLASS_RUNES.map(name=>['rune:'+name,name,name,'須先鑲嵌'+name+'，才會出現這些詞綴']),
 ['blood','鮮血標記','科馬凱的血瓶',''],
 ['abyss','褻瀆','保存良好的肋骨',''],
 ['otherworldly','異界的','畸變的鎖骨',''],
 ['minion','創生之樹 召喚物','','由創生之樹產生的裝備才有，不能加入目標'],
 ['caster','創生之樹 法術','','由創生之樹產生的裝備才有，不能加入目標'],
 ['essence','精髓','肉體精髓',''],
 ['alloy','合金','君主合金',''],
 ['liquid','液態情感','稀釋的液態憤怒',''],
 ['corruption','已汙染 附魔','瓦爾寶珠','瓦爾寶珠汙染後可能出現'],
 ['upgrade','奉獻寶珠 附魔','堯馬克奉獻寶珠','奉獻寶珠將已汙染的附魔升級後的數值'],
 ['Rune','符文','完美沙漠符文',''],
 ['UniqueRune','傳奇符文','高階領導符文',''],
 ['SoulCore','靈魂核心','威索瑪靈魂核心',''],
 ['Idol','魔偶','特盧達納魔偶',''],
 ['AbyssalEye','深淵之眼','特克羅德的邪眼',''],
 ['CongealedMist','凝固迷霧','渡鴉碎片',''],
 ['bonded','命定','','鑲嵌符文、靈魂核心或魔偶後的額外效果，配置薩滿的「聖賢智慧」才會生效']
]
const MOD_SECTION_NAMES=Object.fromEntries(MOD_SECTIONS.map(([id,name])=>[id,name]))
const modSection=block=>block.source==='rune'?'rune:'+block.via:block.source
const MOD_SIDES={prefix:'前綴',suffix:'後綴',enchant:'附魔'}
// 珠寶範圍的內部數值不是玩家看得到的文字。
const modTitle=template=>template.replace(/\n?local [a-z ]+\[\d+\]/g,'').trim().replace(/\{\d+\}/g,'#')
const modRange=([lo,hi])=>lo===hi?String(lo):lo+'～'+hi
const modFill=(template,bounds)=>template.replace(/\{(\d+)\}/g,(token,n)=>!bounds[n]?token:bounds[n][0]===bounds[n][1]?bounds[n][0]:'('+bounds[n].join('～')+')')
const wordingTags=(text,english)=>MOD_TAGS.filter(([,,en,zh])=>en&&(english?en.test(english):zh.test(text))).map(([tag])=>tag)
const extraTags=(text,english)=>MOD_TAGS.filter(row=>row[4]&&(english?row[2].test(english):row[3].test(text))).map(([tag])=>tag)
const publishedTags=tags=>(tags||[]).map(tag=>MOD_TAG_ALIASES[tag]||tag).filter(tag=>MOD_TAG_NAMES[tag])
const siteTags=title=>globalThis.MOD_EXTRA?.tags[title]
const orderedTags=tags=>MOD_TAGS.map(([tag])=>tag).filter(tag=>tags.has(tag))
// 台服寫「高階」「低階」，也接受常見的「高級」「低級」。
const modSearchText=text=>text+(/[高中低]階/.test(text)?'\n'+text.replace(/([高中低])階/g,'$1級'):'')

let ordinaryModIndex=null
function ordinaryMods(){
 if(ordinaryModIndex)return ordinaryModIndex
 const mods=new Map()
 // weights 為各階比重，不知道時不填。比重依部位不同，因此不影響合併。
 function add(slug,template,english,tags,row,weights){
  const title=modTitle(template)
  if(!mods.has(title))mods.set(title,{title,english:new Set(),published:new Set(),blocks:new Map()})
  const mod=mods.get(title)
  if(english)mod.english.add(modTitle(english))
  for(const tag of publishedTags([...(tags||[]),...(siteTags(title)||[])]))mod.published.add(tag)
  // 詞綴內容完全相同的部位合併成一塊。
  const key=JSON.stringify([row.source,row.side,row.via||'',row.group||'',row.tiers])
  if(!mod.blocks.has(key))mod.blocks.set(key,{...row,slugs:[],weights:{}})
  const block=mod.blocks.get(key)
  if(!block.slugs.includes(slug))block.slugs.push(slug)
  if(weights)block.weights[slug]=weights
 }
 const tierRows=family=>family.tiers.map(t=>({tier:t.displayTier,level:t.ilvlReq,ranges:t.fixed?[]:ranges(t)}))
 for(const [slug,entry] of Object.entries(globalThis.EQUIPMENT||{})){
  if(/^Waystones/.test(slug))continue
  for(const source of ['normal','abyss','otherworldly','blood'])for(const family of entry[source]||[])
   add(slug,family.name,family.tiers[0].englishTemplate,family.tiers.flatMap(t=>t.tags||[]),{source,side:family.side,group:family.id,tiers:tierRows(family)},
    source==='normal'&&entry.weightModel?.status==='calibrated'?family.tiers.map(t=>t.weight):null)
  const materials=new Map()
  for(const rule of catalogRules(slug)){
   const source=rule.liquid?'liquid':rule.alloy?'alloy':'essence',template=essenceText(rule,rule.template),key=[source,rule.side,template].join('|')
   if(!materials.has(key))materials.set(key,{template,rule,source,tiers:[]})
   materials.get(key).tiers.push({name:rule.name,family:rule.family,ranges:rule.ranges||[rule.range]})
  }
  for(const {template,rule,source,tiers} of materials.values())add(slug,template,rule.englishTemplate,rule.tags,{source,side:rule.side,group:rule.family,tiers})
  for(const rule of entry.corruptions||[])add(slug,rule.template,rule.englishTemplate,[],{source:'corruption',side:'enchant',tiers:[{level:rule.level,ranges:rule.ranges}]})
  const base=(BASES[slug]||[]).find(name=>baseMap[name]===slug)
  if(base)for(const family of goalFamilies({base,level:100,rarity:2,mods:[],extra:[]}).filter(f=>f.socketCraft)){
   const first=family.tiers[0],pool=classSocketPools.find(p=>p.families.includes(family)||p.familiesFor?.(slug).includes(family))
   const via=SOCKETABLES.items[pool?pool.socket:'Betrayal_of_Aldur']?.name
   add(slug,first.template,first.englishTemplate,first.tags,{source:'rune',side:family.side,via,group:family.id,note:first.weight||!pool?'':'目前不會出現',tiers:tierRows(family)},first.weight||!pool?null:family.tiers.map(()=>0))
  }
 }
 for(const row of globalThis.MOD_EXTRA?.genesis||[])for(const slug of row.slugs)
  add(slug,row.template,row.english,row.tags,{source:row.source,side:row.side,group:row.id,tiers:row.tiers.map(([level,bounds],n)=>({tier:n+1,level,ranges:bounds}))})
 for(const row of globalThis.MOD_EXTRA?.upgrades||[])for(const slug of row.slugs)
  add(slug,row.template,row.english,row.tags,{source:'upgrade',side:'enchant',tiers:[{level:row.level,ranges:row.ranges}]})
 ordinaryModIndex=[...mods.values()].map(({title,english,published,blocks})=>{
  const names=[...english]
  const tags=orderedTags(new Set(published.size?[...published,...extraTags(title,names[0])]:wordingTags(title,names[0])))
  const order=MOD_SECTIONS.map(([id])=>id),place=b=>order.indexOf(modSection(b))
  return {id:'n|'+title,title,english:names.join('\n'),tags:tags.length?tags:['other'],
   blocks:[...blocks.values()].sort((a,b)=>place(a)-place(b)||b.slugs.length-a.slugs.length)}
 })
 return ordinaryModIndex
}

// 鑲嵌物：一件物品對應各部位的效果。命定效果另列一區。
let augmentModIndex=null
function augmentMods(){
 if(augmentModIndex)return augmentModIndex
 const mods=new Map(),english=globalThis.MOD_EXTRA?.bonded||{}
 function add(section,id,item,text,translated,slug){
  const key=section+'|'+id
  if(!mods.has(key))mods.set(key,{id:'s|'+key,section,title:item.name,english:item.english,level:item.level,bound:!!item.bound,effects:[]})
  const {effects}=mods.get(key),same=effects.find(row=>row.text===text)
  if(!same)effects.push({text,english:translated||'',slugs:[slug]})
  else if(!same.slugs.includes(slug))same.slugs.push(slug)
 }
 for(const [slug,rules] of Object.entries(globalThis.SOCKETABLES?.pools||{}))for(const [id,rule] of Object.entries(rules)){
  const item=SOCKETABLES.items[id]
  add(item.unique?'UniqueRune':item.kind,id,item,rule.effect,rule.english,slug)
  if(rule.bonded)add('bonded',id,item,rule.bonded,english[rule.bonded],slug)
 }
 for(const [id,item] of Object.entries(globalThis.MOD_EXTRA?.augments||{}))for(const row of item.effects)for(const slug of row.slugs)add(item.kind,id,item,row.effect,row.english,slug)
 // 編年史沒有標示鑲嵌物的標籤，依效果文字歸類。
 for(const mod of mods.values()){
  const tags=orderedTags(new Set(mod.effects.flatMap(row=>row.tags=wordingTags(row.text,row.english))))
  mod.tags=tags.length?tags:['other']
 }
 return augmentModIndex=[...mods.values()]
}

let uniqueModIndex=null
function uniqueMods(){
 if(uniqueModIndex)return uniqueModIndex
 const published=new Map(ordinaryMods().map(mod=>[mod.title,mod.tags]))
 const tagsOf=(title,english)=>{
  const same=published.get(title)
  if(same)return same
  const tags=orderedTags(new Set(wordingTags(title,english)))
  return tags.length?tags:['other']
 }
 const rows=UNIQUES.mods.map(()=>[])
 for(const item of UNIQUES.items)for(const [index,bounds,kind] of item.mods)rows[index].push({item,ranges:bounds,kind:kind||''})
 // 同一個 # 敘述只列一次，例如固定數值與浮動數值。
 const merged=new Map()
 UNIQUES.mods.forEach((mod,index)=>{
  const title=modTitle(mod.t)
  if(!merged.has(title))merged.set(title,{id:'u|'+title,title,english:modTitle(mod.e),tags:tagsOf(title,mod.e),untranslated:!/[\u4e00-\u9fff]/.test(mod.t),items:[]})
  merged.get(title).items.push(...rows[index].map(row=>({...row,text:modFill(mod.t,row.ranges)})))
 })
 const holder=UNIQUES.items.find(item=>item.english===UNIQUES.affinities.item)
 const affinities=UNIQUES.affinities.rows.map(row=>({id:'u|'+row.name,title:row.name,english:row.english,tags:[row.tag],
  lines:row.lines,englishLines:row.englishLines,items:[{item:holder,ranges:[],kind:'affinity',text:row.name}]}))
 uniqueModIndex=[...affinities,...merged.values()].filter(mod=>mod.items.length).sort((a,b)=>b.items.length-a.items.length)
 return uniqueModIndex
}
