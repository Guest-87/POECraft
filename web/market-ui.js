'use strict'
// 本機掛單清單。貼上的掛單與市集查詢結果都由 addListings 加入。
const MARKET_STORAGE='poecraft.market-listings.v1'
// 市集查詢的共用入口，用法見 market-query.js。每次查詢都必須由使用者的操作觸發。
const marketReplies=new Map()
let marketRequest=0
const marketQuery=createMarketQuery({store:localStorage,send:bridge?request=>new Promise(resolve=>{
 const id=++marketRequest
 marketReplies.set(id,resolve)
 bridge.postMessage('marketQuery\n'+JSON.stringify({...request,id}))
}):null})
function receiveMarketReply(text){
 const reply=JSON.parse(text),resolve=marketReplies.get(reply.id)
 marketReplies.delete(reply.id)
 resolve?.(reply)
}
function readListings(){
 const raw=localStorage.getItem(MARKET_STORAGE)
 if(!raw)return []
 const rows=JSON.parse(raw)
 if(!Array.isArray(rows)||rows.some(r=>!r.id||!r.item?.mods||!(r.amount>0)))throw Error('本機掛單資料無法讀取')
 return rows
}
function writeListings(rows){localStorage.setItem(MARKET_STORAGE,JSON.stringify(rows))}
// 重複貼上只更新原有的一筆，不增加樣本。
function addListings(rows){
 const added=rows.map(row=>({...row,id:crypto.randomUUID(),item:snapshotItem(row.item)}))
 const all=[...readListings(),...added],kept=distinctListings(all)
 writeListings(kept)
 return all.length-kept.length
}
// 汙染只算做一次的費用，沒中時須重做，兩邊的機率相同。
const finishRisk=instill=>instill?.p<1?'其中汙染的成功率 '+pct(instill.p)+'，金額只算做一次，沒中就要重做整件。':''
// 滴注等收尾工藝另計費用，掛單只比對詞綴目標。
const affixGoals=()=>goals.filter(g=>!g.instill)
// 市集掛單可能用其他通貨標價，有行情的都能換算。
const marketRates=()=>Object.fromEntries(Object.values(TRADE_CURRENCIES).map(name=>[name,prices[names.indexOf(name)]]).filter(([,price])=>price>0))
function discountInput(){
 const input=$('swapDiscount')
 return input.validity.valid&&input.value!==''?+input.value/100:null
}
// 交給背景規劃的估價資料，逐一比對各失敗狀態。
function valuationQuery(manual={}){
 const wanted=affixGoals(),discount=discountInput()
 if(!wanted.length)return null
 if(discount==null)throw Error('請核對掛價折算比例')
 return {listings:readListings(),goals:wanted,rates:marketRates(),now:Date.now(),discount,manual}
}
function currentValuation(item){
 const query=valuationQuery()
 return query&&valueOwnItem(query.listings,item,query.goals,query.rates,query.now,query.discount)
}
const marketTime=time=>new Date(time).toLocaleString('zh-TW',{timeZone:'Asia/Taipei',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})
function valuationText(value){
 if(!value?.sellers)return '沒有可比掛單，售價未知'
 const range='最低掛價 '+divineMoney(value.low)+'，中位 '+divineMoney(value.median)+' · '+value.sellers+' 位賣家'+(value.unnamed?'（'+value.unnamed+' 筆未填賣家，合計算一位）':'')+' · 物等 '+[...new Set(value.levels)].join('～')+' · '+marketTime(value.oldest)+' 起'
 const unknown=value.differences?.length?'。掛單之間的'+value.differences.join('、')+'不同，樣本不足以判斷差價，未調整':''
 if(value.basis==='upper')return '掛單的'+value.differences.join('、')+'都比這件好，只能當作售價上限，不採用估價 · '+range
 if(value.price==null)return '樣本不足（需 '+MARKET_MIN_SELLERS+' 位賣家），不採用估價 · '+range+unknown
 const basis=value.basis==='same'?'條件相同或更好的掛單，最低掛價折算'+(value.excluded?'，另 '+value.excluded+' 筆條件較差或無法比較，未採用':''):'最低掛價折算'
 return '估計 '+divineMoney(value.price)+'（'+basis+'） · '+range+(value.basis==='same'?'':unknown)
}

let swapResult=null,tradeScope='type'
// 掛單或換購設定改變時，兩種比較都要重算。
function resetComparisons(){resetSwap();if(typeof resetDeal==='function')resetDeal()}
function resetSwap(){swapResult=null;$('swapResults').replaceChildren()}
function marketError(error){$('marketError').textContent=error?.message||''}
function renderMarket(){
 const item=current(),rows=readListings(),now=Date.now()
 $('marketSaleSearch').textContent=marketSearchText(item,affixGoals(),true,tradeScope)
 $('marketBuySearch').textContent=marketSearchText(item,affixGoals(),false,tradeScope)
 const hit=affixGoals().some(g=>matches(item,g))
 $('marketSaleValue').textContent=hit?valuationText(currentValuation(item)):$('swapCurrentSaleNote').textContent||'沒有已達標的目標詞綴，查市集時改以相似裝備估價。'
 $('marketList').replaceChildren(...rows.map(row=>{
  const line=document.createElement('li'),remove=document.createElement('button')
  line.textContent=row.item.base+' · 物等 '+row.item.level+' · '+(row.item.mods.map(m=>m.text).join('、')||'無詞綴')+' · 掛價 '+row.amount+' '+row.currency+
   ' · '+marketTime(row.listedAt)+(listingFresh(row,now)?'':' · 已過期')+' '
  remove.textContent='移除'
  remove.onclick=()=>{writeListings(readListings().filter(r=>r.id!==row.id));renderMarket();resetComparisons()}
  // 未填賣家的掛單可事後補填，補填後才計入不同賣家。
  const seller=document.createElement('input')
  Object.assign(seller,{value:row.seller||'',maxLength:80,placeholder:'賣家未填'})
  seller.setAttribute('aria-label','賣家')
  seller.onchange=()=>{writeListings(distinctListings(readListings().map(r=>r.id===row.id?{...r,seller:seller.value.trim()}:r)));renderMarket();resetComparisons()}
  line.append(seller,remove)
  return line
 }))
 $('marketClear').disabled=!rows.length
}
$('marketOpen').onclick=safe(()=>{marketError();renderMarket();$('marketDialog').showModal()})
$('marketSite').disabled=!bridge
$('marketSite').onclick=()=>bridge?.postMessage('openMarket')
$('marketAdd').onclick=()=>{
 try{
  const amount=$('marketAmount')
  if(!amount.validity.valid)throw Error('請輸入有效的掛價')
  const manual={amount:amount.value===''?0:+amount.value,currency:$('marketCurrency').value,seller:$('marketSeller').value.trim()}
  const added=parseListings($('marketText').value,manual,Date.now())
  const repeated=addListings(added)
  $('marketText').value='';amount.value='';$('marketSeller').value=''
  marketError();renderMarket();resetComparisons();msg('已加入 '+added.length+' 筆掛單'+(repeated?'，其中 '+repeated+' 筆重複，已合併':''))
 }catch(error){marketError(error)}
}
$('marketClear').onclick=()=>{
 try{
  const now=Date.now(),rows=readListings(),fresh=rows.filter(row=>listingFresh(row,now))
  writeListings(fresh);renderMarket();resetComparisons();marketError()
  msg('已清除 '+(rows.length-fresh.length)+' 筆過期掛單')
 }catch(error){marketError(error)}
}
for(const id of ['swapCurrentSale','swapDiscount'])$(id).oninput=()=>{cancelPlanning();resetComparisons()}
// 白底價也用作路線規劃的換底費用。
$('swapBasePrice').oninput=invalidate

function renderSwap(){
 const {result:r,sale,valuation,skipped,instill}=swapResult,box=$('swapResults')
 const sourceName=s=>(s.label||(s.finished?'成品 · ':'半成品 · ')+s.item.base)+(s.item.mods.length?'（'+s.item.mods.map(m=>m.text).join('、')+'）':'')
 const next=r.repair?.action.join(' ＋ ')||'重鑄台'
 const headline={
  swap:r.reason==='noRepair'?(r.repairReason?'補救'+r.repairReason+'，建議換購':'目前裝備沒有已建模且已報價的補救方法，建議換購'):'建議出售目前裝備並換購',
  repair:'建議繼續補救，下一步 '+next,
  close:'兩者差距在估計誤差內，目前略偏向'+(r.leaning==='swap'?'換購':'補救，下一步 '+next),
  noSource:'缺少可換購的來源，無法比較'
 }[r.verdict]
 const prior=optionalDivineInput('priorCost'),original=optionalDivineInput('originalCost')
 const known=[...skipped.stale?['過期 '+skipped.stale]:[],...skipped.unpriced?['缺匯率 '+skipped.unpriced]:[],...skipped.unsuitable?['部位、狀態或保留條件不符 '+skipped.unsuitable]:[],...skipped.duplicate?['重複或同狀態較貴 '+skipped.duplicate]:[],...skipped.limited?['超過比較數量 '+skipped.limited]:[]]
 box.innerHTML='<div class="card"><b id="swapVerdict">'+esc(headline)+'</b>'+(r.best?
  (r.verdict==='swap'||r.leaning==='swap'?'<p>換購對象　'+esc(sourceName(r.best))+'</p>':'')+
  '<p>補救期望追加成本 <b>'+(r.repair?divineMoney(r.repair.cost):r.repairCostlier?'比換購貴':'無可用方法')+'</b>'+(r.repair?'　·　不換裝備的達標率 '+pct(r.repair.chance):'')+'</p>'+
  '<p>換購淨追加成本 <b>'+divineMoney(r.swapCost)+'</b>　＝　購入及續作 '+divineMoney(r.restart)+' − 目前裝備售價 '+(sale==null?'未知（以 0 計）':divineMoney(sale))+'</p>'+
  '<p>'+(r.best.finished?'成品':r.best.label?'白底':'半成品')+'購買價 '+divineMoney(r.best.price)+'　·　'+(r.repair?(r.exceedsPurchase?'補救費已超過購買價':'補救費未超過購買價'):'')+'</p>'+
  (r.repair&&r.verdict!=='swap'?'<p>目前裝備淨售價高於 '+divineMoney(r.breakEvenSale)+' 時，換購較划算。</p>':'')+
  (prior!=null||original!=null?'<p>既有投入 '+formatDivineCost((prior||0)+(original||0))+' 只供參考，不影響建議。</p>':''):'<p>請在價格設定查市集，或填寫白底價。</p>')+'</div>'+
  comboText(r.statLabel)+'<p>目前裝備估價　'+esc(valuation)+'</p>'+(instill?'<p>'+(instill.done?'目前裝備已完成「'+esc(instill.name)+'」，換購另計重做 ':'兩邊都已計入最後的「'+esc(instill.name)+'」 ')+divineMoney(instill.cost)+'。'+esc(finishRisk(instill))+'</p>':'')+(r.saleIgnored?'<p class="warn">失敗品估價高於重新取得及製作的成本，會形成不合理的轉售獲利。後續失敗品改以 0 計算。</p>':'')+
  r.sources.map(s=>'<div class="card swap-source"><b>'+esc(sourceName(s))+'</b><p>'+(s.failed?esc(s.reason||'找不到已報價的達標路線'):'購入 '+divineMoney(s.price)+' ＋ 續作 '+divineMoney(s.craft)+' ＝ '+divineMoney(s.total)+(s.finished?'':'　·　單件達標率 '+pct(s.chance)+(s.action?'　·　第一步 '+esc(s.action.join(' ＋ ')||'重鑄台'):'')))+'</p>'+
   '<small>'+esc((s.source||'手動輸入')+(s.seller?' · '+s.seller:'')+(s.listedAt?' · '+marketTime(s.listedAt):'')+(s.converged===false&&!s.failed?' · 搜尋未收斂，估計最低 '+divineMoney(s.estimate):''))+'</small></div>').join('')+
  '<details class="planner-notes"><summary>計算方式與限制</summary><p>成本為期望值，包含續作失敗後再次購入的費用，並假設能以相同價格買到同等裝備。掛價不是成交價。失敗品估價假設每件都能依折算後掛價售出，可調低折算比例檢查結論是否改變。詞池、權重及缺價限制與路線規劃相同。</p>'+
  (r.repair&&!r.repair.converged?'<p>補救搜尋未收斂，'+divineMoney(r.repair.cost)+' 為可執行方案的成本，估計最低 '+divineMoney(r.repair.estimate)+'。</p>':'')+
  (known.length?'<p>未列入比較的掛單　'+esc(known.join('、'))+'</p>':'')+(r.missing.length?'<p>缺價未納入　'+esc(r.missing.join('、'))+'</p>':'')+'</details>'
}
$('swapRun').onclick=safe(async()=>{
 resetSwap()
 const item=current(),context=planningContext(),note=text=>{$('swapResults').textContent=text}
 if(!goals.length)return note('請先新增目標詞綴。')
 if(achieved(item,goals,need))return note('目前裝備已達標。')
 if(!(prices[6]>0))return note('請先更新台服行情，或輸入神聖石匯率與材料價格。')
 for(const id of ['swapBasePrice','swapCurrentSale','swapDiscount'])if(!$(id).validity.valid)return note('請核對價格設定的數值。')
 const plan=instillGoalPlan(item,goals,need,context.actual),wanted=plan?plan.affixes:goals,wantedCount=plan?plan.withNeed:need
 if(plan&&!plan.done&&!plan.recipe)return note(plan.reason?plan.reason+'。':'「'+plan.name+'」缺少行情：'+plan.missing.join('、'))
 if(!wanted.length||achieved(item,wanted,wantedCount))return note('詞綴已達標，只需完成最後的工藝，不必換購。')
 const recipe=plan&&(plan.recipe||instillGoalPlan({...create(item.base,item.level),rarity:2},goals,need,context.actual).recipe)
 if(plan&&!recipe)return note('「'+plan.name+'」缺少行情，無法計算換購後重做的費用。')
 const instill=plan?{cost:recipe.cost,p:recipe.p,name:plan.name,done:plan.done}:null
 const value=currentValuation(item),manual=optionalDivineInput('swapCurrentSale')
 const sale=manual!=null?manual*prices[6]:value?.price??null
 const quotes={},ownClass=valuationClass(item,affixGoals())
 // 手動售價代表使用者對這類裝備的判斷，補救後仍屬同類的失敗品也採用相同售價。
 if(manual!=null&&ownClass)quotes[ownClass]=sale
 const found=purchaseCandidates(readListings(),item,wanted,wantedCount,marketRates(),Date.now(),4,locked)
 const base=optionalDivineInput('swapBasePrice'),sources=found.rows
 if(base!=null&&!locked.length)sources.push({id:'base',label:'白底重做 · '+item.base,item:create(item.base,item.level),price:base*prices[6],finished:false})
 const scope=item
 const result=await runPlanning('swap',{...planningPayload(context),goals:wanted,need:wantedCount,item,sources,instill,currentSale:sale,valuations:valuationQuery(quotes)},'正在比較繼續修與買半成品…')
 if(!result||plannerMode!=='route'||current()!==scope)return
 if(result.statReason)return note(result.statReason)
 swapResult={result,sale,skipped:found.skipped,instill,valuation:manual!=null?priceOrigin('swapCurrentSale')+' '+formatDivineCost(manual):valuationText(value)}
 renderSwap()
})
