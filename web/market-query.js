'use strict'
// 台服官方市集查詢。查詢條件與掛單轉換都在這裡，連線由桌面程式的 MarketClient 負責。
// 使用方式（一次操作只呼叫一次，不在背景輪詢）：
//   const found=await marketQuery.search({item,goals,scope:'type',rarity:'rare'})
//   found.listings 與貼上的掛單格式相同，可交給 addListings、valueListings、valueOwnItem 或 purchaseCandidates。
// 失敗時丟出 MarketQueryError：kind 為 wait（受限，seconds 為需等秒數）、refused、network、busy、bad、unavailable。
const TRADE_CURRENCIES={divine:'神聖石',exalted:'崇高石',chaos:'混沌石',chance:'機會石',alch:'點金石',regal:'富豪石',vaal:'瓦爾寶珠',annul:'無效石',aug:'增幅石',transmute:'蛻變石',mirror:'卡蘭德的魔鏡'}
const TRADE_SCOPES={base:'同基底',type:'同類型'}
const TRADE_CATEGORIES={Claws:'weapon.claw',Daggers:'weapon.dagger',Wands:'weapon.wand',One_Hand_Swords:'weapon.onesword',One_Hand_Axes:'weapon.oneaxe',One_Hand_Maces:'weapon.onemace',
 Sceptres:'weapon.sceptre',Spears:'weapon.spear',Flails:'weapon.flail',Bows:'weapon.bow',Staves:'weapon.staff',Two_Hand_Swords:'weapon.twosword',Two_Hand_Axes:'weapon.twoaxe',Two_Hand_Maces:'weapon.twomace',
 Quarterstaves:'weapon.warstaff',Crossbows:'weapon.crossbow',Traps:'weapon.trap',Talismans:'weapon.talisman',Amulets:'accessory.amulet',Rings:'accessory.ring',Belts:'accessory.belt',Quivers:'armour.quiver',
 Foci:'armour.focus',Life_Flasks:'flask.life',Mana_Flasks:'flask.mana',Charms:'flask.charm'}
const TRADE_CATEGORY_PREFIXES=[['Boots','armour.boots'],['Gloves','armour.gloves'],['Helmets','armour.helmet'],['Body_Armours','armour.chest'],['Tower_Shields','armour.towershield'],['Crest_Shields','armour.crestshield'],['Targes','armour.targe'],['Bucklers','armour.buckler'],['Foci','armour.focus']]
function tradeCategory(slug=''){
 if(Object.hasOwn(TRADE_CATEGORIES,slug))return TRADE_CATEGORIES[slug]
 if(/(?:^|_)(?:Ruby|Emerald|Sapphire|Diamond)$/.test(slug))return 'jewel'
 return TRADE_CATEGORY_PREFIXES.find(([prefix])=>slug.startsWith(prefix))?.[1]||null
}
// 同類型指相同部位且防禦類型相同，與估價採用的詞池一致。
function tradeDefences(slug=''){
 const type=slug.match(/_(str|dex|int)(?:_(str|dex|int))?(?:_(str|dex|int))?$/)
 if(!type)return null
 return Object.fromEntries([['ar','str'],['ev','dex'],['es','int']].map(([key,attribute])=>[key,type.slice(1).includes(attribute)?{min:1}:{max:0}]))
}
class MarketQueryError extends Error{
 constructor(kind,message,seconds=0){super(message);this.name='MarketQueryError';this.kind=kind;this.seconds=seconds}
}

const cleanTradeText=text=>String(text??'').replace(/\[(?:[^\[\]|]*\|)?([^\[\]]+)\]/g,'$1').trim()
const tradeStatKey=text=>cleanTradeText(text).normalize('NFKC').replace(/\{\d+\}|\d+(?:\.\d+)?/g,'#').replace(/[\s+]/g,'').replace(/-#/g,'#').replace(/#點(?=力量|敏捷|智慧)/g,'#')
// 官方詞綴表中，隨機屬性的條件也會找到破裂、褻瀆與工藝的同一詞綴。
function tradeStatIndex(groups){
 const index={}
 for(const entry of groups?.find(g=>g.id==='explicit')?.entries||[]){
  const key=tradeStatKey(entry.text)
  if(/^explicit\.stat_\d+$/.test(entry.id)&&!Object.hasOwn(index,key))index[key]=entry.id
 }
 if(!Object.keys(index).length)throw new MarketQueryError('refused','台服市集的詞綴表無法辨識。')
 return index
}
// 只影響物品本身的數值，市集另列為「(部分)」。武器全部採用，防具只有防禦數值採用。
const tradeLocal=(slug,key)=>/^weapon\./.test(tradeCategory(slug)||'')||/^armour\.(?!quiver)/.test(tradeCategory(slug)||'')&&/護甲值|閃避值|能量護盾|符文保護/.test(key)
function tradeStatId(line,index,slug){
 const key=tradeStatKey(line)
 // 市集以「增加」的負值表示降低。
 for(const [text,sign] of [[key,1],[key.replace(/^減少/,'增加'),-1]]){
  if(sign<0&&text===key)break
  for(const name of tradeLocal(slug,text)?[text+'(部分)',text]:[text])if(Object.hasOwn(index,name))return {id:index[name],sign}
 }
 return null
}
// 目標換成市集的條件。查不到對應條件時傳回 null，由本機核對掛單。
function tradeGoalFilters(item,goal,index){
 if(goal.stat||goal.instill)return null
 const slug=baseMap[item.base],family=allFamilies(item).find(f=>f.key===goal.key)
 if(!family)return null
 const tiers=(family.tiers||[]).filter(Boolean),tier=(goal.tier?tiers.find(t=>t.displayTier===goal.tier):null)
 const texts=tiers.length?tiers.flatMap(t=>templatesFor(slug,family,t)):[family.title.replace(/[（(][^（）()]*[—～][^（）()]*[）)]/g,'{0}')]
 for(const text of texts){
  const lines=text.split('\n'),found=lines.map(line=>tradeStatId(line,index,slug))
  if(!found.every(Boolean))continue
  const lows=tier?ranges(tier).map(([lo])=>lo):[]
  let at=0
  return found.map(({id,sign},n)=>{
   const count=(lines[n].match(/\{\d+\}/g)||[]).length,mine=lows.slice(at,at+count)
   // 「附加 X 至 Y」在市集以平均值篩選。
   let low=count&&mine.length===count?mine.reduce((a,b)=>a+b,0)/count:0
   if(!at&&count===1)low=Math.max(low,goal.min||0)
   at+=count
   return {id,...(low>0?{value:sign>0?{min:low}:{max:-low}}:{})}
  })
 }
 return null
}
// 市集把品質不足 20% 的裝備當成 20% 計算物理傷害與防禦。條件加上品質，找到的裝備才符合實際數值。
const TRADE_FULL_QUALITY=20
const TRADE_STAT_FILTERS={dps:'dps',pdps:'pdps',edps:'edps',armour:'ar',evasion:'ev',shield:'es'}
// atLeast 小於目標數時，任意達成該數量即符合。instant 只找可立即購買的掛單。
function buildTradeQuery({item,goals=[],scope='type',rarity='rare',atLeast=goals.length,minLevel=null,instant=false},index){
 const slug=baseMap[item.base],category=tradeCategory(slug)
 if(!Object.hasOwn(TRADE_SCOPES,scope))throw new MarketQueryError('bad','請選擇同基底或同類型。')
 if(scope==='type'&&!category)throw new MarketQueryError('bad','這個部位無法用同類型查詢，請改用同基底。')
 const filters={type_filters:{filters:{}},misc_filters:{filters:{corrupted:{option:'false'},sanctified:{option:'false'}}}},type=filters.type_filters.filters
 if(rarity!=='any')type.rarity={option:rarity}
 if(minLevel)type.ilvl={min:minLevel}
 const equipment={}
 if(scope==='type'){type.category={option:category};Object.assign(equipment,tradeDefences(slug)||{})}
 const unmapped=[],mapped=[]
 for(const goal of goals){
  // 偽屬性的算法與市集相同，直接採用市集條件。
  if(typeof PSEUDO!=='undefined'&&PSEUDO[goal.stat]){mapped.push([{id:PSEUDO[goal.stat].id,value:{min:goal.min}}]);continue}
  const key=TRADE_STAT_FILTERS[goal.stat]
  if(key&&atLeast>=goals.length){equipment[key]={min:goal.min};if(qualityStat(goal))type.quality={min:TRADE_FULL_QUALITY};continue}
  const rows=tradeGoalFilters(item,goal,index)
  if(rows)mapped.push(rows);else unmapped.push(goal.title)
 }
 if(Object.keys(equipment).length)filters.equipment_filters={filters:equipment}
 const stats=[]
 if(atLeast>=goals.length)stats.push({type:'and',filters:mapped.flat()})
 // 任選數量時每個目標只取第一條，查不到條件的目標視為可能已符合。
 else stats.push({type:'count',value:{min:Math.max(0,atLeast-unmapped.length)},filters:mapped.map(rows=>rows[0])})
 return {query:{query:{status:{option:instant?'securable':'available'},...(scope==='base'?{type:item.base}:{}),stats:stats.filter(s=>s.filters.length).concat(stats.some(s=>s.filters.length)?[]:[{type:'and',filters:[]}]),filters},sort:{price:'asc'}},unmapped}
}

const tradeNumbers=text=>[...text.matchAll(/\d+(?:\.\d+)?/g)].map(m=>+m[0])
// 市集會把兩條詞綴的相同效果合併成一個總和。依各自的範圍分攤，誤差不超過該階範圍。
function shareTradeLine(text,mods){
 const total=tradeNumbers(text)
 const bounds=mods.map(m=>(m.magnitudes||[]).map(r=>[Math.abs(+r.min),Math.abs(+r.max)].sort((a,b)=>a-b)))
 if(!total.length||bounds.some(b=>b.length!==total.length||b.flat().some(n=>!Number.isFinite(n))))return null
 const values=mods.map(()=>[])
 for(let n=0;n<total.length;n++){
  const low=bounds.reduce((sum,b)=>sum+b[n][0],0),span=bounds.reduce((sum,b)=>sum+b[n][1]-b[n][0],0),extra=total[n]-low
  if(extra<-1e-6||extra>span+1e-6)return null
  const decimals=Number.isInteger(total[n])?0:2
  let rest=total[n]
  mods.forEach((_,k)=>{
   const [lo,hi]=bounds[k][n],value=k===mods.length-1?+rest.toFixed(2):+Math.min(hi,lo+(span?extra*(hi-lo)/span:0)).toFixed(decimals)
   values[k].push(value);rest-=value
  })
  const [lo,hi]=bounds.at(-1)[n]
  if(values.at(-1)[n]<lo-1e-6||values.at(-1)[n]>hi+1e-6)return null
 }
 return values.map(list=>{let n=0;return text.replace(/\d+(?:\.\d+)?/g,()=>list[n++])})
}
const TRADE_DOMAINS={explicit:'',fractured:'破裂',desecrated:'褻瀆',crafted:'工藝'}
const permutations=list=>list.length<2?[list]:list.flatMap((value,n)=>permutations([...list.slice(0,n),...list.slice(n+1)]).map(rest=>[value,...rest]))
// 市集逐條列出效果，依詞綴名稱與階級合併回遊戲的複合詞綴。
function tradeAffixes(item){
 const affixes=new Map()
 for(const [field,fallback] of [['explicitMods','explicit'],['fracturedMods','fractured'],['desecratedMods','desecrated'],['craftedMods','crafted']]){
  for(const row of item[field]||[]){
   const text=cleanTradeText(typeof row==='string'?row:row?.description),domain=row?.domain||fallback
   if(!text||!Object.hasOwn(TRADE_DOMAINS,domain))return null
   const mods=row?.mods?.length?row.mods:[{}],shares=mods.length>1?shareTradeLine(text,mods):[text]
   if(!shares)return null
   mods.forEach((mod,n)=>{
    const tier=String(mod.tier||'').match(/^([PS])(\d+)$/),key=[domain,mod.name||text,mod.tier||''].join('|')
    if(!affixes.has(key))affixes.set(key,{name:cleanTradeText(mod.name),domain,side:tier?tier[1]==='P'?'前綴':'後綴':'',tier:tier?+tier[2]:null,lines:[]})
    affixes.get(key).lines.push(shares[n])
   })
  }
 }
 return [...affixes.values()]
}
// 轉成遊戲的進階複製格式，再交給既有的匯入程式辨識。
function tradeItemText(item){
 const affixes=tradeAffixes(item),rarity={Normal:'普通',Magic:'魔法',Rare:'稀有'}[item.rarity]
 if(!affixes||!rarity||!baseMap[item.baseType]||item.veiled||item.veiledMods?.length)return null
 // 熔爐標記揭露後仍留在掛單上，全部成為破裂詞綴才算完成。
 if(item.forgemarked){
  const marked=(item.explicitMods||[]).filter(m=>m.flags?.forgemarked)
  if(!marked.length||marked.some(m=>m.domain!=='fractured'))return null
 }
 const lines=['稀有度: '+rarity,...(rarity==='稀有'?[cleanTradeText(item.name)||item.baseType]:[]),item.baseType,'--------']
 for(const property of item.properties||[]){
  const name=cleanTradeText(property.name),value=property.values?.[0]?.[0]
  if(/^品質/.test(name)&&value)lines.push(name+': '+value)
 }
 if(item.sockets)lines.push('插槽: '+Array(item.sockets).fill('S').join(' '))
 lines.push('--------','物品等級: '+item.ilvl,'--------')
 for(const [field,mark] of [['enchantMods','附魔'],['implicitMods','固定'],['runeMods','符文']])
  for(const row of item[field]||[])for(const line of cleanTradeText(typeof row==='string'?row:row.description).split('\n'))lines.push(line+' ('+mark+')')
 lines.push('--------')
 const probe=create(item.baseType,+item.ilvl)
 for(const affix of affixes){
  const head='{ '+TRADE_DOMAINS[affix.domain]+(affix.side||'')+'詞綴 "'+affix.name+'"'+(affix.tier?' (階級: '+affix.tier+')':'')+' }'
  const ordered=affix.lines.length>1&&affix.lines.length<4&&permutations(affix.lines).find(list=>importCandidates(probe,list.join('\n'),head).length)||affix.lines
  lines.push(head,...ordered)
 }
 if(item.identified===false)lines.push('--------','未鑑定')
 if(item.mirrored||item.duplicated)lines.push('--------','已鏡像')
 if(item.sanctified)lines.push('--------','已聖化')
 if(item.corrupted)lines.push('--------','已汙染')
 return lines.join('\n')
}
// 無法完整辨識的掛單不採用，避免用錯誤的詞綴估價。
function tradeListing(row,time){
 try{
  if(!(row.amount>0)||!row.currency)return null
  const text=tradeItemText(row.item),item=text&&parse(text)
  if(!item||item.block||item.mods.some(m=>!m.key||!m.side))return null
  // 工藝詞綴沒有明確階級，依數值列出可能階級，才能和目標階級比對。
  for(const mod of item.mods)if(mod.crafted&&!mod.tier&&!mod.tierCandidates){
   const family=naturalFamilies(item).find(f=>f.key===mod.key)
   const tiers=family?matchingTiers(family,item.level,mod.values).map(t=>t.displayTier).filter(Number.isInteger):[]
   if(tiers.length)mod.tierCandidates=tiers
  }
  return {item,amount:+row.amount,currency:TRADE_CURRENCIES[row.currency]||row.currency,seller:row.seller||'',listedAt:time,source:'台服市集'}
 }catch{return null}
}
// 目前裝備的全部詞綴換成目標，用於沒有設定目標時查詢相同裝備。
const itemGoals=item=>item.mods.filter(m=>m.key&&m.side&&!m.forgemark).map(m=>({key:m.key,title:m.text,side:m.side,tier:m.tier||0,min:m.tier?0:m.value||0}))

const TRADE_STATS_AGE=7*864e5
const seasonLeague=leagues=>leagues?.find(l=>l.realm!=='poe1'&&!/專家|標準|殘暴/.test(l.id))?.id
// send 傳送一個查詢並等候回應；store 保存詞綴表與限流時間，重開程式後仍會遵守。
function createMarketQuery({send,store,now=Date.now}){
 const STATS='poecraft.trade-stats.v1',WAIT='poecraft.trade-wait.v1'
 let league=null,running=false
 const read=key=>{try{return JSON.parse(store?.getItem(key)||'null')}catch{return null}}
 const write=(key,value)=>{try{store?.setItem(key,JSON.stringify(value))}catch{}}
 const waiting=()=>Math.max(0,Math.ceil(((+read(WAIT)||0)-now())/1000))
 async function call(request){
  const reply=await send(request)
  if(reply.ok)return reply.data
  if(reply.kind==='wait')write(WAIT,now()+Math.max(1,reply.seconds)*1000)
  throw new MarketQueryError(reply.kind||'bad',reply.error||'查詢失敗。',reply.seconds||0)
 }
 async function stats(){
  const saved=read(STATS)
  if(saved?.index&&now()-saved.time<TRADE_STATS_AGE&&saved.time<=now())return saved.index
  const index=tradeStatIndex(await call({op:'stats'}))
  write(STATS,{time:now(),index})
  return index
 }
 return {
  available:!!send,
  // 還要等幾秒才能再查，0 代表可以查詢。
  waitSeconds:waiting,
  async search(options){
   if(!send)throw new MarketQueryError('unavailable','只有 Windows 程式可以查詢市集。')
   if(waiting())throw new MarketQueryError('wait','台服市集限制查詢次數。',waiting())
   if(running)throw new MarketQueryError('busy','上一次查詢還在進行。')
   running=true
   try{
    const index=options.goals?.length?await stats():{}
    const {query,unmapped}=buildTradeQuery(options,index)
    league||=seasonLeague(await call({op:'leagues'}))
    if(!league)throw new MarketQueryError('refused','找不到台服當季普通聯盟。')
    const found=await call({op:'search',league,query}),time=now()
    const listings=found.rows.map(row=>tradeListing(row,time)).filter(Boolean)
    return {league,scope:options.scope||'type',total:found.total,read:found.rows.length,unread:found.rows.length-listings.length,listings,unmapped,time}
   }finally{running=false}
  }
 }
}
function marketQueryMessage(error){
 if(error?.kind==='wait'){
  const seconds=Math.max(1,error.seconds)
  return '台服市集限制查詢次數，請等 '+(seconds<120?seconds+' 秒':Math.ceil(seconds/60)+' 分鐘')+'後再查。'
 }
 return (error?.message||'查詢失敗。')+(['refused','network','bad','unavailable'].includes(error?.kind)?'可開啟官方市集，手動貼上掛單。':'')
}
