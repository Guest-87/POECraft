'use strict'
// 匯入 Path of Building（PoE2）匯出碼中身上穿戴的裝備。內容視為外部資料：限制大小，只當文字處理。
// 匯出碼是 zlib 壓縮後的 Base64（+ 與 / 改為 - 與 _），解開後是 XML。
const POB_LIMIT={code:2000000,xml:12000000,items:600,itemText:16000}
// 台服名稱取自 https://poe2db.tw/tw/Ascendancy_class ，未列出的保留英文。
const pobClasses={
 Ranger:'遊俠',Deadeye:'銳眼',Pathfinder:'追獵者',Huntress:'女獵人',Amazon:'亞馬遜','Spirit Walker':'魂靈行者',Ritualist:'儀式行者',
 Shadow:'暗影刺客',Assassin:'刺客',Infiltrator:'潛伏者',Monk:'僧侶','Martial Artist':'武聖',Invoker:'祈靈者','Acolyte of Chayula':'夏烏拉侍僧',
 Witch:'女巫',Infernalist:'獄火師','Blood Mage':'血法師',Lich:'巫妖','Abyssal Lich':'深淵妖巫',Sorceress:'女術者',Stormweaver:'風暴編織者',
 Chronomancer:'時空幻術師','Disciple of Varashta':'瓦拉什塔門徒',Marauder:'野蠻人',Warrior:'戰士',Titan:'泰坦',Warbringer:'戰爭使者',
 'Smith of Kitava':'奇塔弗工匠',Duelist:'決鬥者','Master at Arms':'萬兵之主',Knight:'斷罪驍騎',Mercenary:'傭兵',Tactician:'智勇軍師',
 Witchhunter:'女巫獵人','Gemling Legionnaire':'古靈軍團',Templar:'聖騎士',Druid:'德魯伊',Oracle:'天啟先知',Shaman:'狂徒薩滿'
}
const pobCatalysts=[[/^Flesh/i,'life'],[/^Neural/i,'mana'],[/^Carapace/i,'defences'],[/^Adaptive/i,'attribute'],[/^Xoph/i,'fire'],[/^Tul/i,'cold'],[/^Esh/i,'lightning'],[/^Uul/i,'physical'],[/^Reaver/i,'attack'],[/^Sibilant/i,'caster'],[/^Chayula/i,'chaos'],[/^Skittering/i,'speed'],[/^Necrotic/i,'minion']]
const pobSlotNames=[[/Jewel|Abyssal Socket/,'珠寶'],[/^Helmet$/,'頭部'],[/^Body Armour$/,'胸甲'],[/^Gloves$/,'手套'],[/^Boots$/,'鞋子'],[/^Weapon 1( Swap)?$/,'主手武器'],[/^Weapon 2( Swap)?$/,'副手武器／盾牌'],[/^Amulet$/,'項鍊'],[/^Ring \d$/,'戒指'],[/^Belt$/,'腰帶'],[/^Charm \d$/,'護符'],[/^Flask \d$/,'藥劑']]
const pobSlot=name=>pobSlotNames.find(([pattern])=>pattern.test(name))?.[1]||'其他'

// 可貼連結的網站。實際下載由 Windows 程式執行，並再次核對網址。
function pobLink(text){
 const match=text.trim().match(/^(?:https?:\/\/)?(?:www\.)?(pobb\.in|pastebin\.com|poe2db\.tw\/(?:[a-z]{2}\/)?pob|poe\.ninja\/poe2\/pob)\/(?:raw\/)?([A-Za-z0-9_-]{4,40})(?:\/raw)?\/?(?:[?#].*)?$/i)
 if(!match)return null
 const site=match[1].toLowerCase()
 return {site:site.startsWith('poe2db')?'poe2db':site.startsWith('poe.ninja')?'ninja':site==='pastebin.com'?'pastebin':'pobbin',id:match[2]}
}
async function pobDecode(text){
 const code=text.trim()
 if(!code)throw Error('請貼上 POB 匯出碼或分享連結')
 if(code.startsWith('<')){
  if(code.length>POB_LIMIT.xml)throw Error('POB 內容過長')
  return code
 }
 if(code.length>POB_LIMIT.code)throw Error('POB 匯出碼過長')
 const packed=code.replace(/\s+/g,'').replace(/-/g,'+').replace(/_/g,'/').replace(/=+$/,'')
 const invalid='無法讀取 POB 匯出碼，請在 POB 按「Generate」後複製完整內容'
 if(packed.length<40||/[^A-Za-z0-9+/]/.test(packed))throw Error(invalid)
 let bytes
 try{bytes=Uint8Array.from(atob(packed),c=>c.charCodeAt(0))}catch{throw Error(invalid)}
 const chunks=[]
 let size=0
 try{
  const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate')).getReader()
  for(;;){
   const {done,value}=await reader.read()
   if(done)break
   size+=value.length
   if(size>POB_LIMIT.xml){reader.cancel().catch(()=>{});break}
   chunks.push(value)
  }
 }catch{throw Error(invalid)}
 if(size>POB_LIMIT.xml)throw Error('POB 內容過長')
 return new TextDecoder().decode(await new Blob(chunks).arrayBuffer())
}
function pobText(text){
 const named={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}
 return text.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|(amp|lt|gt|quot|apos));/gi,(all,dec,hex,name)=>{
  if(name)return named[name.toLowerCase()]
  const point=dec?+dec:parseInt(hex,16)
  return point>0&&point<=0x10ffff?String.fromCodePoint(point):all
 })
}
// 只取元素、屬性與文字，不處理 DTD 與外部實體。
function pobXml(xml){
 if(/<!(?:DOCTYPE|ENTITY)/i.test(xml))throw Error('POB 內容格式不正確')
 const root={name:'',attrs:{},children:[],text:''},stack=[root]
 const pattern=/<!--[^]*?-->|<\?[^]*?\?>|<!\[CDATA\[([^]*?)\]\]>|<(\/?)([A-Za-z_][\w.:-]*)((?:[^<>"']|"[^"]*"|'[^']*')*)>|([^<]+)/g
 for(const [,cdata,closing,name,rest,text] of xml.matchAll(pattern)){
  const top=stack.at(-1)
  if(text!=null){top.text+=pobText(text);continue}
  if(cdata!=null){top.text+=cdata;continue}
  if(!name)continue
  if(closing){
   if(stack.length<2||top.name!==name)throw Error('POB 內容不完整')
   stack.pop();continue
  }
  const node={name,attrs:Object.create(null),children:[],text:''}
  for(const [,key,a,b] of rest.matchAll(/([A-Za-z_][\w.:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g))node.attrs[key]=pobText(a??b)
  top.children.push(node)
  if(!/\/\s*$/.test(rest)){
   stack.push(node)
   if(stack.length>60)throw Error('POB 內容格式不正確')
  }
 }
 if(stack.length!==1)throw Error('POB 內容不完整')
 return root
}
// 取出裝備組合、天賦樹珠寶及角色資訊。
function pobBuild(xml){
 const root=pobXml(xml).children.find(n=>/^PathOfBuilding/.test(n.name))
 if(!root)throw Error('這不是 POB 匯出內容')
 if(root.name!=='PathOfBuilding2')throw Error('這是《流亡黯道 1》的 POB，請使用 PoE2 版本匯出')
 const kids=(node,name)=>(node?.children||[]).filter(n=>n.name===name),build=kids(root,'Build')[0]?.attrs||{}
 const box=kids(root,'Items')[0],items=new Map(),nodes=kids(box,'Item')
 if(nodes.length>POB_LIMIT.items)throw Error('POB 裝備數量過多')
 for(const node of nodes)items.set(node.attrs.id,node.text)
 const tree=kids(root,'Tree')[0],specs=kids(tree,'Spec').map(spec=>({title:spec.attrs.title||'',jewels:kids(kids(spec,'Sockets')[0],'Socket').filter(n=>items.has(n.attrs.itemId)).map(n=>({name:'Jewel '+n.attrs.nodeId,itemId:n.attrs.itemId,active:true}))}))
 const jewels=(specs[(Number(tree?.attrs.activeSpec)||1)-1]||specs[0])?.jewels||[]
 const usesSwap=attrs=>attrs.weaponSet==='2'||attrs.useSecondWeaponSet==='true'
 const read=node=>kids(node,'Slot').filter(n=>items.has(n.attrs.itemId)).map(n=>({name:n.attrs.name||'',itemId:n.attrs.itemId,
  active:n.attrs.active!=='false'&&(!/^Weapon /.test(n.attrs.name)||/ Swap$/.test(n.attrs.name)===usesSwap(node.attrs))}))
 const groups=kids(box,'ItemSet')
 const sets=(groups.length?groups:box?[box]:[]).map((node,n)=>({id:node.attrs.id||String(n+1),title:node.attrs.title||'',slots:read(node)}))
 const level=Number(build.level)
 return {items,jewels,specs,sets,active:sets.some(s=>s.id===box?.attrs.activeItemSet)?box.attrs.activeItemSet:sets[0]?.id,
  level:Number.isInteger(level)&&level>=1&&level<=100?level:null,
  className:pobClasses[build.ascendClassName]||pobClasses[build.className]||[build.ascendClassName,build.className].find(name=>name&&name!=='None')||''}
}

const pobNumber='[+-]?\\d+(?:\\.\\d+)?'
const pobRange=new RegExp('\\((-?\\d+(?:\\.\\d+)?)-(-?\\d+(?:\\.\\d+)?)\\)','g')
// 「(41-45)%」搭配 {range:0.5} 還原成實際數值。
function pobLine(source){
 const tags={},flags=new Set()
 let rest=source
 for(let match;(match=rest.match(/^\{([A-Za-z]+)(?::([^{}]*))?\}/));rest=rest.slice(match[0].length))if(match[2]!=null)tags[match[1].toLowerCase()]=match[2];else flags.add(match[1].toLowerCase())
 const rolls=(tags.range||'').split(',').map(Number),bounds=[]
 const place=(lo,hi)=>{
  const index=bounds.length,roll=rolls[index]??rolls[0],digits=Math.max(...[lo,hi].map(v=>(v.split('.')[1]||'').length))
  const share=tags.range&&Number.isFinite(roll)?Math.min(1,Math.max(0,roll)):.5
  const value=Number((Math.floor((+lo+share*(hi-lo))*10**digits+.5+1e-9)/10**digits).toFixed(digits))
  bounds.push({lo:Math.min(lo,hi),hi:Math.max(lo,hi),value})
  return value
 }
 const text=rest.trim().replace(pobRange,(_,lo,hi)=>String(place(lo,hi))).replace(/\+-(?=\d)/g,'-').replace(/^(?=\d+% to Maximum Quality$)/,'+')
 let index=0
 const ranged=rest.trim().replace(pobRange,(_,lo,hi)=>bounds[index++].value+'('+lo+'-'+hi+')').replace(/\+-(?=\d)/g,'-')
 return {text,ranged,bounds,flags,tags:tags.tags||'',variant:tags.variant?.split(',')||null,estimated:bounds.length>0&&!tags.range}
}
function pobFields(raw){
 const lines=raw.replace(/\r/g,'').split('\n').map(s=>s.trim()).filter(Boolean),fields={},runes=[],affixes={prefix:0,suffix:0},body=[]
 const start=lines.findIndex(line=>/^Rarity:/i.test(line))
 if(start<0)throw Error('缺少稀有度')
 const rarity=lines[start].split(':')[1].trim().toUpperCase(),named=!/^(NORMAL|MAGIC)$/.test(rarity)
 const name=lines[start+1]||'',base=named?lines[start+2]||'':name
 const split=lines.findIndex((line,n)=>n>start&&/^Implicits:\s*\d+$/i.test(line)),head=lines.slice(start+(named?3:2),split<0?undefined:split)
 const loose=[]
 for(const line of head){
  const match=line.match(/^([A-Za-z][A-Za-z ]*):\s*(.*)$/)
  if(!match||/^Grants Skill$/i.test(match[1])){loose.push(line);continue}
  const key=match[1].toLowerCase()
  if(key==='rune')runes.push(match[2])
  else if(key==='prefix'||key==='suffix'){if(!/^(?:\{[^{}]*\})*None$/i.test(match[2]))affixes[key]++}
  else if(!(key in fields))fields[key]=match[2]
 }
 if(split>=0)body.push(...lines.slice(split+1))
 return {rarity,name,base,fields,runes,affixes,loose,implicits:split<0?0:Number(lines[split].split(':')[1]),body}
}

// 英文與台服詞綴範本對照，只用於顯示無法模擬的詞綴（傳奇、固定詞綴等）。
let pobTemplates=null,pobTemplatesUnique=false
const pobShape=text=>normalizeModText(text).replace(/[+-]?(?:\d+(?:\.\d+)?|\{\d+\})/g,'#')
function pobDictionary(){
 if(pobTemplates&&pobTemplatesUnique===!!globalThis.UNIQUES)return pobTemplates
 pobTemplatesUnique=!!globalThis.UNIQUES
 pobTemplates=new Map()
 const add=(english,chinese)=>{
  if(!english||!chinese||/[a-z]{3}/i.test(chinese.replace(/DPS/g,'')))return
  chinese=chinese.replace(/\n/g,' ／ ')
  const key=pobShape(english),rows=pobTemplates.get(key)||[]
  if(!rows.some(row=>row[0]===english))rows.push([english,chinese])
  pobTemplates.set(key,rows)
 }
 for(const mod of globalThis.UNIQUES?.mods||[])add(mod.e,mod.t)
 for(const row of globalThis.UNIQUES?.affinities?.rows||[])add('Grants '+row.english,row.name)
 for(const entry of Object.values(globalThis.EQUIPMENT||{}))for(const kind of ['normal','abyss','blood','otherworldly','corruptions'])for(const row of Array.isArray(entry[kind])?entry[kind]:[])
  for(const tier of row.tiers||[row])add(tier.englishTemplate,tier.template)
 for(const [english,chinese] of Object.entries(globalThis.IMPLICITS?.mods||{}))add(english,chinese)
 return pobTemplates
}
// 長詞綴在 POB 會斷成數行，由長到短試合併後能否對照。
function pobJoined(lines,n){
 for(let size=Math.min(3,lines.length-n);size;size--){
  const rows=lines.slice(n,n+size)
  if(size>1&&rows.some(row=>row.implicit!==rows[0].implicit||[...row.flags].join()!==[...rows[0].flags].join()))continue
  const line=size>1?{...rows[0],text:rows.map(r=>r.text).join(' '),bounds:rows.flatMap(r=>r.bounds)}:rows[0],translated=pobTranslate(line)
  if(translated)return {line,translated,size}
 }
 return {line:lines[n],translated:null,size:1}
}
function pobSkill(text){
 const match=text.match(/^Grants? Skill:\s*(?:(Level \d+)\s+)?(.+)$/i),skills=globalThis.IMPLICITS?.skills||{},name=match&&Object.hasOwn(skills,match[2])&&skills[match[2]]
 return name?'賦予技能：'+(match[1]?match[1].replace(/Level/i,'等級')+' ':'')+name:text
}
// 珠寶範圍詞綴是固定開頭加一條一般詞綴。
const pobPrefixes=[[/^Notable Passive Skills in Radius also grant /i,'範圍內核心天賦也會賦予 '],[/^Small Passive Skills in Radius also grant /i,'範圍內小型天賦也會賦予 ']]
function pobTranslate(line){
 for(const [english,chinese] of pobDictionary().get(pobShape(line.text))||[]){
  const values=templateMatcher(english)(line.text)
  if(!values)continue
  const left=[...line.bounds]
  return chinese.replace(/\{(\d+)\}/g,(_,n)=>{
   const value=values[+n],k=left.findIndex(b=>b.value===value)
   if(k<0)return String(value)
   const [b]=left.splice(k,1)
   return value+'('+b.lo+'-'+b.hi+')'
  }).replace(/\+-(?=\d)/g,'-')
 }
 for(const [prefix,chinese] of pobPrefixes)if(prefix.test(line.text)){
  const rest=pobTranslate({...line,text:line.text.replace(prefix,'')})
  if(rest)return chinese+rest
 }
 return null
}
const pobPlain=text=>text.replace(new RegExp('('+pobNumber+')\\('+pobNumber+'-'+pobNumber+'\\)','g'),'$1')

// POB 標出每行的前後綴與來源，但不標示哪幾行屬於同一條複合詞。
// 以相同標記的行組合比對詞池，只採用唯一的分組，其餘原樣列為未辨識。
function pobAffixes(item,lines,expected){
 const cache=new Map(),families=allFamilies(item)
 const bucket=line=>[...['prefix','suffix','crafted','desecrated','fractured'].filter(flag=>line.flags.has(flag)),line.tags].join('|')
 const orders=list=>list.length<2?[list]:list.flatMap((x,n)=>orders([...list.slice(0,n),...list.slice(n+1)]).map(rest=>[x,...rest]))
 function candidates(indices){
  const key=indices.join()
  if(cache.has(key))return cache.get(key)
  const rows=indices.map(n=>lines[n]),{flags}=rows[0],found=new Map()
  const side=flags.has('prefix')?'Prefix':flags.has('suffix')?'Suffix':''
  const meta='{ '+[flags.has('fractured')&&'Fractured',flags.has('crafted')&&'Crafted',flags.has('desecrated')&&'Desecrated',side].filter(Boolean).join(' ')+' Modifier }'
  const shown=rows.flatMap(row=>row.bounds)
  // 沒有任何標記的 POB 不會註明來源；一般詞綴都不符時，再找只有特殊來源才有的詞綴。
  const plain=rows.every(row=>!row.tags&&!row.flags.size)
  const lookup=text=>{
   const natural=importCandidates(item,text,meta)
   // 例如裂痕精髓的「+20%最大品質」破裂後，POB 只標破裂，不標工藝來源。
   if(!natural.length&&flags.has('fractured')&&!flags.has('crafted')&&pobTranslate({text,bounds:[]}))return importCandidates(item,text,meta.replace('Fractured','Fractured Crafted'))
   return natural.length||!plain||!pobTranslate({text,bounds:[]})?natural:['Bloodmark','Desecrated','Crafted'].flatMap(source=>importCandidates(item,text,'{ '+source+' Modifier }'))
  }
  for(const order of orders(rows))for(const mod of lookup(order.map(row=>row.text).join('\n'))){
   if(found.has(mod.key))continue
   // POB 的「(41-45)」就是該階範圍，可區分數值重疊的階級與家族。
   const tiers=(families.find(f=>f.key===mod.key)?.tiers||[]).filter(t=>(mod.tier?[mod.tier]:mod.tierCandidates||[]).includes(t.displayTier))
   const exact=shown.length?tiers.filter(t=>shown.every(b=>ranges(t).some(([lo,hi])=>Math.min(lo,hi)===b.lo&&Math.max(lo,hi)===b.hi))):[]
   const levels=[...new Set(exact.map(t=>t.displayTier))]
   found.set(mod.key,{exact:!!levels.length,mod:levels.length===1&&!mod.crafted?{...mod,tier:levels[0],tierCandidates:undefined,tierSource:mod.tier?mod.tierSource:'inferred'}:mod})
  }
  const all=[...found.values()],result=(all.some(c=>c.exact)?all.filter(c=>c.exact):all).map(c=>({mod:c.mod,loose:shown.length&&!c.exact?1:0}))
  cache.set(key,result)
  return result
 }
 const cap=side=>item.rarity===2?rareCap(item,side):item.rarity
 let best=Infinity,steps=0
 const solutions=new Map()
 function search(left,mods,missing){
  if(missing>best||++steps>30000)return
  if(!left.length){
   const wrong=expected&&!missing?['prefix','suffix'].reduce((n,side)=>n+Math.abs(mods.filter(m=>m.mod.side===side).length-expected[side]),0):0
   const score=missing+wrong/100+mods.reduce((n,m)=>n+m.loose,0)/10000
   if(score>best)return
   if(score<best){best=score;solutions.clear()}
   solutions.set(mods.map(({mod,rows})=>mod.key+'@'+[...rows].sort().join()).sort().join('|'),mods)
   return
  }
  const [first,...rest]=left,same=rest.filter(n=>bucket(lines[n])===bucket(lines[first]))
  const groups=[[first],...same.map(n=>[first,n]),...same.flatMap((a,k)=>same.slice(k+1).map(b=>[first,a,b]))]
  for(const group of groups)for(const {mod,loose} of candidates(group)){
   if(mods.some(m=>importConflict(item,m.mod,mod))||mods.filter(m=>m.mod.side===mod.side).length>=cap(mod.side))continue
   search(rest.filter(n=>!group.includes(n)),[...mods,{mod,rows:group,loose}],missing)
  }
  search(rest,mods,missing+1)
 }
 search(lines.map((_,n)=>n),[],0)
 const all=[...solutions.values()],id=({mod,rows})=>mod.key+'@'+[...rows].sort().join()
 const kept=all.length?all[0].filter(m=>all.every(other=>other.some(x=>id(x)===id(m)))):[]
 const used=new Set(kept.flatMap(m=>m.rows))
 item.mods.push(...kept.sort((a,b)=>Math.min(...a.rows)-Math.min(...b.rows)).map(m=>m.mod))
 const left=lines.filter((_,n)=>!used.has(n))
 for(const line of left){
  const translated=pobTranslate(line)
  item.mods.push({text:translated?pobPlain(translated):line.text,side:line.flags.has('prefix')?'prefix':line.flags.has('suffix')?'suffix':undefined,tier:null,value:0,values:[],
   fractured:line.flags.has('fractured'),crafted:line.flags.has('crafted'),desecrated:line.flags.has('desecrated')})
 }
 if(left.length)item.block||=best<1&&all.length>1||steps>30000?'複合詞綴分組有歧義，請改用遊戲內 Ctrl+Alt+C 匯入':'含未辨識詞綴或數值超出詞池，暫停試算'
 return left.map(line=>line.text)
}

const pobStatus=text=>({'corrupted':'已汙染','twice corrupted':'已二次汙染','mirrored':'已鏡像','sanctified':'已聖化','unidentified':'未鑑定'})[text.toLowerCase()]||text
// 鑲嵌物資料：一般增幅取自 SOCKETABLES，深淵之眼與渡鴉碎片取自詞綴查詢的資料。
function pobAugment(base,name){
 const slug=baseMap[base],same=row=>englishBaseText(row.english||'')===englishBaseText(name)
 const found=Object.entries(globalThis.SOCKETABLES?.items||{}).find(([,row])=>same(row))
 if(found){
  const rule=globalThis.SOCKETABLES.pools[slug]?.[found[0]]
  return rule?{id:found[0],...found[1],...rule}:{name:found[1].name,effect:'效果待確認'}
 }
 const extra=Object.entries(globalThis.MOD_EXTRA?.augments||{}).find(([,row])=>same(row))
 if(!extra)return {name,effect:'效果待確認'}
 const {effects,...row}=extra[1],rule=effects.find(e=>e.slugs.includes(slug))
 return rule?{id:extra[0],...row,bound:row.kind==='CongealedMist',effect:rule.effect}:{name:row.name,effect:'效果待確認'}
}
// 有些 POB 會把裝備賦予的技能也列成 Rune，例如 Raise Shield。那不是鑲嵌物。
function pobGrantedSkills(lines){
 return new Set(lines.map(text=>text.match(/^(?:Grants? Skill|賦予技能)\s*[:：]\s*(?:(?:Level|等級)\s*\d+\s+)?(.+)$/i)?.[1].trim()).filter(Boolean))
}
// 卡迪根的頓悟會摧毀所有增幅插槽，換成一個珠寶插槽；POB 仍把它與插入的珠寶列成 Rune。
function pobJewelSocket(item,jewel){
 const found=jewel&&Object.keys(ENGLISH_BASES).find(name=>englishBaseText(name)===englishBaseText(jewel)),converted=withSocketSlots(item,[])
 return {...converted,jewelSocket:true,extra:[...converted.extra.filter(t=>!/^(?:珠寶插槽：|鑲嵌效果：.*(?:Destroys all Augment Sockets|摧毀.*增幅插槽))/.test(t)),'珠寶插槽：'+(found?ENGLISH_BASES[found]:jewel||'空')]}
}
// 修正 v0.1.4 匯入的書籤：移除誤列為鑲嵌物的技能，並補上後來能辨識的鑲嵌物。
function repairPobSockets(item){
 const pending=slot=>slot&&!slot.id&&slot.effect==='效果待確認'
 if(!Array.isArray(item?.sockets)||!item.sockets.some(pending)||!Array.isArray(item.extra))return item
 const skills=pobGrantedSkills(item.extra)
 const translated=name=>Object.hasOwn(globalThis.IMPLICITS?.skills||{},name)?IMPLICITS.skills[name]:name
 let changed=false
 const slots=item.sockets.flatMap(slot=>{
  if(!pending(slot))return [slot]
  if(skills.has(slot.name)||skills.has(translated(slot.name))){changed=true;return []}
  const found=pobAugment(item.base,slot.name)
  if(!found.id)return [slot]
  changed=true;return [found]
 })
 if(slots.some(slot=>slot?.id===jewelSocketAugment))return pobJewelSocket(item,slots.find(pending)?.name)
 return changed?withSocketSlots(item,slots):item
}
// 傳回裝備與需要讓使用者知道的事項。
function pobItem(raw){
 if(raw.length>POB_LIMIT.itemText)throw Error('裝備文字過長')
 const data=pobFields(raw),notes=[],unknown=[],{fields}=data
 const rarity={NORMAL:'Normal',MAGIC:'Magic',RARE:'Rare',UNIQUE:'Unique',RELIC:'Unique'}[data.rarity]
 if(!rarity||!data.base)throw Error('無法辨識稀有度或基底')
 const known=Number(fields['item level']),level=Number.isInteger(known)&&known>=1&&known<=100?known:82
 const status=[],body=[],selected=new Set(['selected variant','selected alt variant','selected alt variant two','selected alt variant three','selected alt variant four','selected alt variant five'].map(key=>fields[key]).filter(Boolean))
 data.body.forEach((source,n)=>{
  const line=pobLine(source)
  if(line.variant&&!line.variant.some(v=>selected.has(v)))return
  if(!line.text)return
  if(specialStatus.test(line.text)||fractureStatusLine(line.text)||/^Raven-Touched$/i.test(line.text))status.push(line.text)
  else body.push({...line,implicit:n<data.implicits})
 })
 for(const text of data.loose)if(specialStatus.test(text))status.push(text)
 // 破裂狀態由詞綴標記表示，不交給 parse 判斷位置。
 let item=parse(['Rarity: '+rarity,...(data.base===data.name?[]:[data.name]),data.base,'--------','Item Level: '+level,'--------',...status.filter(text=>!fractureStatusLine(text)).map(pobStatus)].join('\n'))
 if(known!==level){item.extra.push('物品等級未提供，暫以 82 計算');notes.push('POB 沒有物品等級，暫以 82 計算')}
 const exactBase=Object.keys(ENGLISH_BASES).some(name=>englishBaseText(name)===englishBaseText(data.base))
 if(!baseMap[item.base])notes.push('未收錄的基底：'+data.base)
 else if(!exactBase&&/^(Runeforged|Runemastered) /i.test(data.base)){item.extra.push('POB 基底：'+data.base);notes.push('以相近基底「'+item.base+'」顯示，POB 基底為 '+data.base)}
 if(item.rarity<2&&baseMap[item.base])item.name=item.base
 const unique=item.rarity===3?globalThis.UNIQUES?.items.find(u=>englishBaseText(u.english)===englishBaseText(data.name)):null
 if(unique)item.name=unique.name
 // 沒有名稱的物品，有些 POB 以「RARE」加亂碼代替。
 if(/^(?:RARE|MAGIC|UNIQUE) [A-Za-z0-9]{8}$/.test(data.name))item.name=item.base
 const quality=Number(fields.catalystquality)||Number(fields.quality)||0
 if(quality>0&&quality<=100)item=setQuality(item,quality,Number(fields.catalystquality)?pobCatalysts.find(([pattern])=>pattern.test(fields.catalyst||''))?.[1]||null:null)
 // POB 直接列出鑲嵌物名稱，效果採本機資料，不採用合併後的數值。
 const granted=pobGrantedSkills(body.map(line=>line.text))
 // 列成 Rune 的技能也算進了 Sockets 的數量，要一併扣除。
 const runes=data.runes.filter(name=>!granted.has(name)),opened=(fields.sockets||'').split(/\s+/).filter(Boolean).length-(data.runes.length-runes.length)
 const jewelled=runes.some(name=>englishBaseText(name)===englishBaseText("Cadigan's Epiphany"))
 const count=jewelled?0:Math.min(10,Math.max(opened,runes.filter(name=>name!=='None').length))
 if(jewelled)item=pobJewelSocket(item,runes.find(name=>name!=='None'&&englishBaseText(name)!==englishBaseText("Cadigan's Epiphany")))
 let socketsKnown=true
 if(count){
  const slots=Array.from({length:count},(_,n)=>{
   const name=runes[n]
   if(!name||name==='None')return null
   const slot=pobAugment(item.base,name)
   if(!slot.id){socketsKnown=false;notes.push('鑲嵌物效果待確認：'+slot.name)}
   return slot
  })
  item=withSocketSlots(item,slots)
 }
 const affixes=[]
 for(let n=0;n<body.length;n++){
  const line=body[n]
  if(line.estimated)notes.push('POB 未提供數值，以範圍中間值計算：'+line.text)
  if(line.flags.has('rune')){
   if(!jewelled&&(!count||!socketsKnown))item.extra.push('鑲嵌效果：'+(pobTranslate(line)||line.text))
   continue
  }
  const enchant=line.flags.has('enchant')
  const passive=(enchant||line.implicit)&&instilledPassiveFromLine(line.text.replace(/['’]/g,''))
  if(passive){item.instill=passive;item.instills=[...(item.instills||[]),passive];item.extra.push('滴注核心天賦：'+passive);continue}
  if(enchant){
   const found=item.corrupted&&enchantsOf(item).length<2&&typeof importedEnchant==='function'?importedEnchant(item,line.text):null
   if(found){item.corruptionEnchants=[...enchantsOf(item),found];continue}
   if(item.corrupted)item.unknownEnchant=true
   item.extra.push('附魔：'+(pobPlain(pobTranslate(line)||line.text)));continue
  }
  if(/^Grants? Skill/i.test(line.text)){item.extra.push(pobSkill(line.text));continue}
  if(line.implicit){
   const {translated,size}=pobJoined(body,n)
   recordImplicit(item,translated||line.ranged);n+=size-1;continue
  }
  affixes.push(line)
 }
 if(item.rarity===3||!POOLS[baseMap[item.base]]?.length){
  for(let n=0;n<affixes.length;n++){
   const {line,translated,size}=pobJoined(affixes,n)
   n+=size-1
   if(!translated)unknown.push(line.text)
   item.mods.push({text:translated?pobPlain(translated):line.text,tier:null,value:0,values:[],fractured:line.flags.has('fractured'),crafted:line.flags.has('crafted'),desecrated:line.flags.has('desecrated')})
  }
 }else if(affixes.length){
  item.importingAldur=importedAldur(item,(item.sockets||[]).filter(Boolean).flatMap(s=>s.effect.split('\n')))
  unknown.push(...pobAffixes(item,affixes,fields.crafted==='true'?data.affixes:null))
  delete item.importingAldur
  checkImportedMods(item)
  item=inferItemTiers(item)
 }
 return {item,notes,unknown}
}
// 整理一個裝備組合。單件讀取失敗時列出原因，不影響其他裝備。
function pobEquipment(build,setId=build.active){
 const set=build.sets.find(s=>s.id===setId)
 // POB 以相同標題把裝備組合與天賦樹配成一套；沒有同名的就用目前選用的天賦樹。
 const jewels=(setId!==build.active&&set?.title&&build.specs.find(s=>s.title===set.title)||build).jewels
 const rows=[...(set?.slots||[]),...jewels].map(({name,itemId,active})=>{
  const row={pobSlot:name,slot:pobSlot(name),equipped:active,swap:/^Weapon \d Swap$/.test(name)}
  try{return {...row,...pobItem(build.items.get(itemId))}}
  catch(error){return {...row,title:build.items.get(itemId).split('\n').map(s=>s.trim()).filter(Boolean)[1]?.slice(0,120)||name,error:error.message}}
 })
 // 手套的珠寶插槽：把裡面的珠寶記在手套上，珠寶本身也另列一件。
 const inner=rows.find(row=>/^Gloves (?:Abyssal|Jewel) Socket/i.test(row.pobSlot)&&row.item),gloves=rows.find(row=>row.pobSlot==='Gloves'&&row.item?.jewelSocket)
 if(inner&&gloves)try{gloves.item=previewSocketedJewel(gloves.item,inner.item)}catch{}
 return rows.sort((a,b)=>equipmentSlots.indexOf(a.slot)-equipmentSlots.indexOf(b.slot))
}
