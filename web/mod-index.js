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
const MOD_SOURCES={normal:'一般',essence:'精髓',alloy:'合金',liquid:'液態情感',abyss:'褻瀆',otherworldly:'異界褻瀆',blood:'血鍛',rune:'需要符文',corruption:'汙染附魔'}
const MOD_SIDES={prefix:'前綴',suffix:'後綴',enchant:'附魔'}
// 珠寶範圍的內部數值不是玩家看得到的文字。
const modTitle=template=>template.replace(/\n?local [a-z ]+\[\d+\]/g,'').trim().replace(/\{\d+\}/g,'#')
const modRange=([lo,hi])=>lo===hi?String(lo):lo+'～'+hi
const modFill=(template,bounds)=>template.replace(/\{(\d+)\}/g,(token,n)=>!bounds[n]?token:bounds[n][0]===bounds[n][1]?bounds[n][0]:'('+bounds[n].join('～')+')')
const wordingTags=(text,english)=>MOD_TAGS.filter(([,,en,zh])=>en&&(english?en.test(english):zh.test(text))).map(([tag])=>tag)
const extraTags=(text,english)=>MOD_TAGS.filter(row=>row[4]&&(english?row[2].test(english):row[3].test(text))).map(([tag])=>tag)
const publishedTags=tags=>(tags||[]).map(tag=>MOD_TAG_ALIASES[tag]||tag).filter(tag=>MOD_TAG_NAMES[tag])
const orderedTags=tags=>MOD_TAGS.map(([tag])=>tag).filter(tag=>tags.has(tag))
// 台服寫「高階」「低階」，也接受常見的「高級」「低級」。
const modSearchText=text=>text+(/[高中低]階/.test(text)?'\n'+text.replace(/([高中低])階/g,'$1級'):'')

let ordinaryModIndex=null
function ordinaryMods(){
 if(ordinaryModIndex)return ordinaryModIndex
 const mods=new Map()
 function add(slug,template,english,tags,row){
  const title=modTitle(template)
  if(!mods.has(title))mods.set(title,{title,english:new Set(),published:new Set(),blocks:new Map()})
  const mod=mods.get(title)
  if(english)mod.english.add(modTitle(english))
  for(const tag of publishedTags(tags))mod.published.add(tag)
  // 詞綴內容完全相同的部位合併成一塊。
  const key=JSON.stringify([row.source,row.side,row.via||'',row.tiers])
  if(!mod.blocks.has(key))mod.blocks.set(key,{...row,slugs:[]})
  const {slugs}=mod.blocks.get(key)
  if(!slugs.includes(slug))slugs.push(slug)
 }
 const tierRows=family=>family.tiers.map(t=>({tier:t.displayTier,level:t.ilvlReq,ranges:t.fixed?[]:ranges(t)}))
 for(const [slug,entry] of Object.entries(globalThis.EQUIPMENT||{})){
  if(/^Waystones/.test(slug))continue
  for(const source of ['normal','abyss','otherworldly','blood'])for(const family of entry[source]||[])
   add(slug,family.name,family.tiers[0].englishTemplate,family.tiers.flatMap(t=>t.tags||[]),{source,side:family.side,tiers:tierRows(family)})
  const materials=new Map()
  for(const rule of catalogRules(slug)){
   const source=rule.liquid?'liquid':rule.alloy?'alloy':'essence',template=essenceText(rule,rule.template),key=[source,rule.side,template].join('|')
   if(!materials.has(key))materials.set(key,{template,rule,source,tiers:[]})
   materials.get(key).tiers.push({name:rule.name,family:rule.family,ranges:rule.ranges||[rule.range]})
  }
  for(const {template,rule,source,tiers} of materials.values())add(slug,template,rule.englishTemplate,rule.tags,{source,side:rule.side,tiers})
  for(const rule of entry.corruptions||[])add(slug,rule.template,rule.englishTemplate,[],{source:'corruption',side:'enchant',tiers:[{level:rule.level,ranges:rule.ranges}]})
  const base=(BASES[slug]||[]).find(name=>baseMap[name]===slug)
  if(base)for(const family of goalFamilies({base,level:100,rarity:2,mods:[],extra:[]}).filter(f=>f.socketCraft)){
   const first=family.tiers[0],pool=classSocketPools.find(p=>p.families.includes(family)||p.familiesFor?.(slug).includes(family))
   const via=SOCKETABLES.items[pool?pool.socket:'Betrayal_of_Aldur']?.name
   add(slug,first.template,first.englishTemplate,first.tags,{source:'rune',side:family.side,via,note:first.weight||!pool?'':'目前不會出現',tiers:tierRows(family)})
  }
 }
 ordinaryModIndex=[...mods.values()].map(({title,english,published,blocks})=>{
  const names=[...english]
  const tags=orderedTags(new Set(published.size?[...published,...extraTags(title,names[0])]:wordingTags(title,names[0])))
  const order=Object.keys(MOD_SOURCES)
  return {id:'n|'+title,title,english:names.join('\n'),tags:tags.length?tags:['other'],
   blocks:[...blocks.values()].sort((a,b)=>order.indexOf(a.source)-order.indexOf(b.source)||b.slugs.length-a.slugs.length)}
 })
 // 越多部位有的詞綴排越前面，一般來源優先。
 const reach=mod=>Math.max(...mod.blocks.map(b=>b.source==='normal'?1000+b.slugs.length:b.slugs.length))
 ordinaryModIndex.sort((a,b)=>reach(b)-reach(a))
 return ordinaryModIndex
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
