'use strict'
// 掛單估價。取得掛單的方式與估價分開：任何來源只要交出相同欄位的掛單即可使用。
// 掛單欄位：id、item（parse 的結果）、amount、currency（通貨台服名稱）、seller、listedAt、source。
const MARKET_MIN_SELLERS=3
const MARKET_MAX_AGE=72*36e5
const MARKET_CURRENCIES=['神聖石','崇高石','混沌石']
const marketCurrencyAlias={divine:'神聖石','divine-orb':'神聖石','神聖石':'神聖石',exalted:'崇高石',exa:'崇高石','崇高石':'崇高石',chaos:'混沌石','混沌石':'混沌石'}

// 只讀取明確的標價註記，不從其他文字猜測價格。
function listingPriceNote(text){
 const note=text.match(/~(?:b\/o|price|價格|一口價)\s*(\d+(?:\.\d+)?)\s*([^\s"」]+)/i)
 const currency=note&&marketCurrencyAlias[note[2].toLowerCase()]
 return note&&currency&&Number(note[1])>0?{amount:Number(note[1]),currency}:null
}
function splitListingText(raw){
 const lines=raw.replace(/\r/g,'').split('\n'),blocks=[]
 let block=[],rarity=false
 for(const line of lines){
  const starts=/^\s*(?:物品種類|Item Class)\s*[:：]/i.test(line),isRarity=/^\s*(?:稀有度|Rarity)\s*[:：]/i.test(line)
  if(rarity&&(starts||isRarity)){blocks.push(block);block=[];rarity=false}
  if(isRarity)rarity=true
  block.push(line)
 }
 if(rarity)blocks.push(block)
 return blocks.map(rows=>rows.join('\n'))
}
// 同一件裝備的識別：詞綴與數值、物等、品質等內容完全相同。不含價格，改價後仍視為同一件。
function listingFingerprint(item){
 const mods=item.mods.map(m=>JSON.stringify([m.key||m.text,m.side,m.values?.length?m.values:[m.value],!!m.fractured,!!m.crafted,!!m.desecrated])).sort()
 return JSON.stringify([item.base,item.name||'',item.level,item.rarity,!!item.corrupted,!!item.sanctified,qualityState(item),[...item.extra||[]].sort(),mods])
}
const listingSeller=listing=>(listing.seller||'').trim().toLowerCase()
// 同一賣家的同一件只留最新一筆，同時貼上則留最低價。未填賣家的掛單若與已知賣家的同一件相同，視為重複。
function distinctListings(listings){
 const rows=new Map(),known=new Set(),price=l=>l.amount
 for(const listing of listings){
  const item=listingFingerprint(listing.item),seller=listingSeller(listing),key=seller+'|'+item,old=rows.get(key)
  if(seller)known.add(item)
  if(!old||listing.listedAt>old.listing.listedAt||listing.listedAt===old.listing.listedAt&&listing.currency===old.listing.currency&&price(listing)<price(old.listing))rows.set(key,{listing,item,seller})
 }
 return [...rows.values()].filter(row=>row.seller||!known.has(row.item)).map(row=>row.listing)
}
function listingSellerNote(text){
 return text.match(/^\s*(?:賣家|Seller)\s*[:：]\s*(\S.{0,79}?)\s*$/im)?.[1]||''
}
function parseListings(raw,manual,time){
 if(raw.length>200000)throw Error('掛單文字過長，請分次貼上')
 const blocks=splitListingText(raw)
 if(!blocks.length)throw Error('找不到裝備文字，請貼上含稀有度與物品等級的完整內容')
 return blocks.map((text,index)=>{
  const price=listingPriceNote(text)||(blocks.length===1?manual:null)
  if(!price||!(price.amount>0)||!MARKET_CURRENCIES.includes(price.currency))
   throw Error('第 '+(index+1)+' 件缺少標價，請單件貼上並填寫價格')
  const kept=text.split('\n').filter(line=>!/~(?:b\/o|price|價格|一口價)\s*\d/i.test(line)&&!/^\s*(?:註記|備註|Note|賣家|Seller)\s*[:：]/i.test(line)).join('\n')
  const item=parse(kept)
  if(!baseMap[item.base]||item.mods.some(m=>!m.key||!m.side))throw Error('第 '+(index+1)+' 件含未辨識基底或詞綴，請改用進階複製文字')
  return {item,amount:price.amount,currency:price.currency,seller:listingSellerNote(text)||manual?.seller||'',listedAt:time,source:'貼上掛單'}
 })
}

function listingFresh(listing,now){return now-listing.listedAt<=MARKET_MAX_AGE&&listing.listedAt<=now+6e4}
function listingPrice(listing,rates){
 const rate=listing.currency==='崇高石'?1:rates[listing.currency]
 return rate>0?listing.amount*rate:null
}
// 特殊基底的詞池、詞綴數量或附加能力不同，只與同名基底比價。
function marketBaseKey(base){
 const slug=baseMap[base]
 const special=typeof specialBases!=='undefined'&&specialBases.has(base)||baseCapacityAdjustment(base,'prefix')||baseCapacityAdjustment(base,'suffix')||
  typeof equipmentCatalog!=='undefined'&&equipmentCatalog[slug]?.basePools?.[base]
 return special?slug+'|'+base:slug
}
const goalHits=(item,goals)=>goals.filter(g=>matches(item,g)||item.mods.some(m=>m.hit===true&&m.key===g.key)).map(g=>g.key).sort()
// 相同部位詞池、稀有度與已達標目標組合才互相比價。汙染、聖化及待處理標記不混用。
function valuationClass(item,goals){
 if(item.corrupted||item.sanctified||item.block||item.mods.some(m=>m.failedReveal||m.forgemark))return null
 return JSON.stringify([marketBaseKey(item.base),item.rarity,goalHits(item,goals),item.mods.filter(m=>m.fractured).map(m=>m.key).sort(),typeof instillsOf==='function'&&instillsOf(item).length])
}
const marketTierCache=new Map(),marketLevelCache=new Map()
function marketTier(item,mod){
 const key=item.base+'|'+mod.id+'|'+mod.key+'|'+mod.tier
 if(!marketTierCache.has(key)){
  const rows=allFamilies(item).filter(f=>f.key===mod.key),family=rows.find(f=>f.id===mod.id)||rows[0]
  marketTierCache.set(key,family?.tiers.find(t=>t.displayTier===mod.tier)||null)
 }
 return marketTierCache.get(key)
}
// 物等以可出現的詞綴階級數比較，未跨過任何門檻時視為相同。
function unlockedTiers(item){
 const key=item.base+'|'+item.level
 if(!marketLevelCache.has(key))marketLevelCache.set(key,naturalFamilies(item).reduce((sum,f)=>sum+f.tiers.filter(t=>t.ilvlReq<=item.level).length,0))
 return marketLevelCache.get(key)
}
// 正數代表 a 較好，null 代表無法比較。同階差距不到該階範圍四分之一時視為相同。
function compareMod(itemA,a,itemB,b){
 if(!(a.tier>0&&b.tier>0))return a.values?.length&&JSON.stringify(a.values)===JSON.stringify(b.values)?0:null
 if(a.tier!==b.tier)return b.tier-a.tier
 const bounds=ranges(marketTier(itemA,a)||{}).map((range,n)=>[range,n]).filter(([[lo,hi]])=>hi>lo)
 if(!bounds.length)return 0
 // 規劃中的虛擬裝備沒有實際骰值。
 if(!a.values?.length||!b.values?.length)return null
 const place=mod=>bounds.reduce((sum,[[lo,hi],n])=>sum+((mod.values[n]??lo)-lo)/(hi-lo),0)/bounds.length
 const difference=place(a)-place(b)
 return Math.abs(difference)<=.25+1e-9?0:difference
}
// 掛單相對於目標裝備的差異。better、worse 可判斷高低，unknown 無法由裝備內容判斷差價。
function listingDifference(other,item,goals){
 const result={better:new Set(),worse:new Set(),unknown:new Set()}
 const add=(label,value)=>{if(value)(value>0?result.better:result.worse).add(label);else if(value==null)result.unknown.add(label)}
 if(other.base!==item.base)result.unknown.add('基底')
 else add('物品等級',unlockedTiers(other)-unlockedTiers(item))
 if(other.base!==item.base&&other.level!==item.level)result.unknown.add('物品等級')
 const hits=new Set(goalHits(item,goals)),stats=goals.filter(g=>g.stat&&hits.has(g.key))
 // 以 DPS 或防禦為目標時比較總值，組成總值的詞綴不再逐條比較。差距在 5% 內視為相同。
 for(const g of stats){
  const a=itemStat(other,g.stat),b=itemStat(item,g.stat)
  add('目標'+g.title,a==null||b==null?null:Math.abs(a-b)<=b*.05?0:a-b)
 }
 const mods=i=>i.mods.filter(m=>hits.has(m.key)||!stats.some(g=>affectsStat(i,m,g.stat))).sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0)
 const target=i=>mods(i).filter(m=>hits.has(m.key)),rest=i=>mods(i).filter(m=>!hits.has(m.key))
 const compare=(label,left,right)=>{
  if(left.length!==right.length||left.some((m,n)=>m.key!==right[n].key))return result.unknown.add(label)
  left.forEach((m,n)=>add(label,compareMod(other,m,item,right[n])))
 }
 compare('目標詞綴數值',target(other),target(item));compare('非目標詞綴',rest(other),rest(item))
 const a=qualityState(other),b=qualityState(item)
 add('品質',a.amount&&b.amount&&(a.tag||null)!==(b.tag||null)?null:a.amount-b.amount)
 const sockets=i=>JSON.stringify((socketSlots(i)||['?']).map(slot=>slot&&(slot.name||slot)))
 if(sockets(other)!==sockets(item))result.unknown.add('插槽與鑲嵌')
 return result
}
function quantile(sorted,q){
 const at=(sorted.length-1)*q,low=Math.floor(at)
 return sorted[low]+(sorted[Math.min(low+1,sorted.length-1)]-sorted[low])*(at-low)
}
// 去除重複、過期與缺匯率的掛單。
function usableListings(listings,rates,now){
 const distinct=distinctListings(listings),result={rows:[],duplicate:listings.length-distinct.length,stale:0,unpriced:0}
 for(const listing of distinct){
  const price=listingPrice(listing,rates)
  if(!listingFresh(listing,now))result.stale++
  else if(price==null)result.unpriced++
  else result.rows.push({listing,item:listing.item,price})
 }
 return result
}
// 每位賣家只取最低價。未填賣家的掛單無法證明來自不同人，合計只算一位。
function sellerPrices(rows){
 const sellers=new Map()
 for(const {listing,price} of rows){
  const seller=listingSeller(listing)
  if(!sellers.has(seller)||sellers.get(seller)>price)sellers.set(seller,price)
 }
 return [...sellers.values()].sort((a,b)=>a-b)
}
// 售價以市場最低掛價估計：同類裝備買得到的價格，不應低於假設能賣出的價格。樣本不足時回報樣本，但不產生估價。
function valueRows({rows,...skipped},discount=1){
 const prices=sellerPrices(rows),times=rows.map(r=>r.listing.listedAt),levels=rows.map(r=>r.item.level),some=rows.length>0
 return {...skipped,samples:rows.length,unnamed:rows.filter(r=>!listingSeller(r.listing)).length,sellers:prices.length,
  price:prices.length>=MARKET_MIN_SELLERS?prices[0]*discount:null,low:some?prices[0]:null,median:some?quantile(prices,.5):null,
  newest:some?Math.max(...times):null,oldest:some?Math.min(...times):null,levels:some?[Math.min(...levels),Math.max(...levels)]:null,differences:[]}
}
function valueListings(listings,rates,now,discount=1){return valueRows(usableListings(listings,rates,now),discount)}
// 依裝備挑選可比掛單，不推算任何加減價：
// 1. 條件相同或更好的掛單足夠時只採用這些，其中至少一筆相同。
// 2. 不足時採用全部同類掛單的最低價，並列出沒有調整的差異。
// 3. 全部掛單都比較好時只知道售價上限，不估價。
function valueItem(group,item,goals,discount=1){
 const rows=group.rows.map(row=>({...row,...listingDifference(row.item,item,goals)}))
 const fair=rows.filter(r=>!r.worse.size&&!r.unknown.size),same=fair.some(r=>!r.better.size)
 const labels=list=>[...new Set(list.flatMap(r=>[...r.better,...r.worse,...r.unknown]))]
 if(same&&sellerPrices(fair).length>=MARKET_MIN_SELLERS)
  return {...valueRows({...group,rows:fair},discount),basis:'same',excluded:rows.length-fair.length,differences:labels(fair)}
 const value={...valueRows(group,discount),basis:'mixed',differences:labels(rows)}
 if(rows.length&&fair.length===rows.length&&!same)return {...value,basis:'upper',price:null}
 return value
}
function groupListings(listings,goals,rates,now){
 const groups=new Map()
 for(const listing of listings){
  const key=valuationClass(listing.item,goals)
  if(!key)continue
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(listing)
 }
 return new Map([...groups].map(([key,rows])=>[key,usableListings(rows,rates,now)]))
}
function valueOwnItem(listings,item,goals,rates,now,discount=1){
 const key=valuationClass(item,goals),group=key&&groupListings(listings,goals,rates,now).get(key)
 return group?valueItem(group,item,goals,discount):null
}
// 規劃時逐一估計各失敗狀態。manual 為使用者對某一類裝備的手動售價，優先於掛單。沒有任何可用估價時傳回 null。
function marketValuer(query){
 if(!query)return null
 const {listings=[],goals,rates={},now=0,discount=1,manual={}}=query
 const groups=new Map([...groupListings(listings,goals,rates,now)].filter(([,g])=>sellerPrices(g.rows).length>=MARKET_MIN_SELLERS))
 if(!groups.size&&!Object.keys(manual).length)return null
 const known=new WeakMap()
 return item=>{
  if(known.has(item))return known.get(item)
  const key=valuationClass(item,goals),group=groups.get(key)
  const price=key==null?null:Object.hasOwn(manual,key)?manual[key]:group?valueItem(group,item,goals,discount).price:null
  known.set(item,price)
  return price
 }
}

// 換購候選：同部位詞池、可繼續製作或已是成品的掛單。相同狀態只留最便宜者。
function purchaseCandidates(listings,start,goals,need,rates,now,limit=4,locked=[]){
 const best=new Map(),skipped={stale:0,unpriced:0,unsuitable:0,duplicate:0,limited:0}
 const distinct=distinctListings(listings)
 skipped.duplicate+=listings.length-distinct.length
 for(const listing of distinct){
  const {item}=listing
  if(!listingFresh(listing,now)){skipped.stale++;continue}
  const price=listingPrice(listing,rates),finished=achieved(item,goals,need)
  if(price==null){skipped.unpriced++;continue}
  const keeps=locked.every(m=>item.mods.some(other=>other.key===m.key&&other.value>=m.value))
  if(baseMap[item.base]!==baseMap[start.base]||!keeps||!finished&&(item.block||item.corrupted||item.sanctified)){skipped.unsuitable++;continue}
  const key=finished?'finished':repairStateClass(item,goals)[0]+'|'+item.level+goals.filter(g=>g.stat).map(g=>'|'+Math.round(itemStat(item,g.stat)??0))
  const old=best.get(key)
  if(old)skipped.duplicate++
  if(!old||price<old.price)best.set(key,{id:listing.id,item,price,finished,seller:listing.seller,listedAt:listing.listedAt,source:listing.source,hits:goals.filter(g=>matches(item,g)).length})
 }
 const rows=[...best.values()].sort((a,b)=>b.finished-a.finished||b.hits-a.hits||a.price-b.price)
 skipped.limited=Math.max(0,rows.length-limit)
 return {rows:rows.slice(0,limit),skipped}
}

// 顯示查市集採用的條件，也供使用者在官方市集自行搜尋。
function marketSearchText(item,goals,hitsOnly,scope='type'){
 const wanted=hitsOnly?goals.filter(g=>matches(item,g)):goals
 const own=!wanted.length&&item.mods.length?similarCount(item):0
 return ['部位　'+item.base+(scope==='type'?'與同類型基底':''),
  ...(wanted.length?wanted.map(g=>(hitsOnly?'具備　':'目標　')+g.title+(g.min?' ≥ '+g.min:'')+(g.tier?'（T'+g.tier+' 以上）':'')):
   own?['相似　目前 '+item.mods.length+' 條詞綴中至少符合 '+own+' 條']:['沒有詞綴條件']),
  ...(wanted.some(qualityStat)?['品質　20% 以上。市集把較低的品質也當成 20% 計算 DPS 與防禦，加上這個條件才是裝備的實際數值']:[]),
  '排除　已汙染、已聖化'].join('\n')
}
// 沒有目標可比對時，以現有詞綴的三分之二作為相似條件。
const similarCount=item=>Math.max(1,Math.ceil(item.mods.length*2/3))
