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
// 相同部位詞池、稀有度與已達標目標組合才互相比價。汙染、聖化及待處理標記不混用。
function valuationClass(item,goals){
 const hits=goals.filter(g=>matches(item,g)||item.mods.some(m=>m.hit===true&&m.key===g.key)).map(g=>g.key).sort()
 if(item.corrupted||item.sanctified||item.block||item.mods.some(m=>m.failedReveal||m.forgemark))return null
 return JSON.stringify([baseMap[item.base],item.rarity,hits,item.mods.filter(m=>m.fractured).map(m=>m.key).sort(),typeof instillsOf==='function'&&instillsOf(item).length])
}
function quantile(sorted,q){
 const at=(sorted.length-1)*q,low=Math.floor(at)
 return sorted[low]+(sorted[Math.min(low+1,sorted.length-1)]-sorted[low])*(at-low)
}
// 每位賣家只取最低價。未填賣家的掛單無法證明來自不同人，合計只算一位。售價以市場最低掛價估計：同類裝備買得到的價格，不應低於假設能賣出的價格。
// 樣本不足時回報樣本，但不產生估價。
function valueListings(listings,rates,now,discount=1){
 const sellers=new Map(),distinct=distinctListings(listings),result={samples:0,duplicate:listings.length-distinct.length,unnamed:0,stale:0,unpriced:0,sellers:0,price:null,low:null,median:null,newest:null,oldest:null,levels:null}
 distinct.forEach(listing=>{
  if(!listingFresh(listing,now)){result.stale++;return}
  const price=listingPrice(listing,rates)
  if(price==null){result.unpriced++;return}
  result.samples++
  result.newest=Math.max(result.newest??0,listing.listedAt);result.oldest=Math.min(result.oldest??Infinity,listing.listedAt)
  result.levels=result.levels?[Math.min(result.levels[0],listing.item.level),Math.max(result.levels[1],listing.item.level)]:[listing.item.level,listing.item.level]
  const seller=listingSeller(listing)
  if(!seller)result.unnamed++
  if(!sellers.has(seller)||sellers.get(seller)>price)sellers.set(seller,price)
 })
 const prices=[...sellers.values()].sort((a,b)=>a-b)
 result.sellers=prices.length
 if(!prices.length)return result
 result.low=prices[0];result.median=quantile(prices,.5)
 if(prices.length>=MARKET_MIN_SELLERS)result.price=result.low*discount
 return result
}
function marketValuations(listings,goals,rates,now,discount=1){
 const groups=new Map()
 for(const listing of listings){
  const key=valuationClass(listing.item,goals)
  if(!key)continue
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(listing)
 }
 return Object.fromEntries([...groups].map(([key,rows])=>[key,valueListings(rows,rates,now,discount)]))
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
  const key=finished?'finished':repairStateClass(item,goals)[0]+'|'+item.level
  const old=best.get(key)
  if(old)skipped.duplicate++
  if(!old||price<old.price)best.set(key,{id:listing.id,item,price,finished,seller:listing.seller,listedAt:listing.listedAt,source:listing.source,hits:goals.filter(g=>matches(item,g)).length})
 }
 const rows=[...best.values()].sort((a,b)=>b.finished-a.finished||b.hits-a.hits||a.price-b.price)
 skipped.limited=Math.max(0,rows.length-limit)
 return {rows:rows.slice(0,limit),skipped}
}

// 給使用者照著設定市集篩選的條件，不呼叫任何市集介面。
function marketSearchText(item,goals,hitsOnly){
 const wanted=hitsOnly?goals.filter(g=>matches(item,g)):goals
 return ['部位　'+item.base+'（同類基底亦可）',
  ...(wanted.length?wanted.map(g=>(hitsOnly?'具備　':'目標　')+g.title+(g.min?' ≥ '+g.min:'')+(g.tier?'（T'+g.tier+' 以上）':'')):['沒有已達標的目標詞綴']),
  '排除　已汙染、已聖化'].join('\n')
}
