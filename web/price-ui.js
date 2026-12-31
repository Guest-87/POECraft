'use strict'
// 價格設定的「查市集」。每次按下只搜尋一次，只帶入空白或先前由市集帶入的欄位。
// 市集帶入的價格以折算前的 D 價保存，使用者改過數值後就視為手動輸入。
const TRADE_SCOPE_STORAGE='poecraft.trade-scope.v1'
const RARITY_FILTERS=['normal','magic','rare']
const marketQuotes=new Map()
const discountable=id=>id!=='swapBasePrice'
const quoteActive=id=>marketQuotes.has(id)&&marketQuotes.get(id).value===$(id).value
const priceOrigin=id=>quoteActive(id)?'市集查價':'手動輸入'
function setQuote(id,raw,note){
 const discount=discountable(id)?discountInput()??1:1,value=String(num(raw*discount))
 marketQuotes.set(id,{raw,value,note});$(id).value=value;$(id+'Note').textContent=note
}
function restoreQuotes(saved){
 marketQuotes.clear()
 for(const id of ['swapBasePrice','swapCurrentSale','salePrice']){
  const quote=saved?.[id]
  $(id+'Note').textContent=''
  if(!(quote?.raw>=0)||quote.value!==$(id).value)continue
  marketQuotes.set(id,quote);$(id+'Note').textContent=quote.note||''
 }
}
function clearQuotes(){restoreQuotes(null)}
const announce=id=>$(id).dispatchEvent(new Event('input',{bubbles:true}))
const marketStatus=text=>{for(const node of document.querySelectorAll('[data-market-status]'))node.textContent=text}
const queryButtons=()=>[...document.querySelectorAll('[data-price-query]'),$('marketBuyQuery')]
let queryRunning=false,waitTimer=null
// 受限時顯示倒數並停用按鈕，時間到只恢復按鈕，不會自動重查。
function refreshQueryState(){
 const seconds=marketQuery.waitSeconds()
 for(const button of queryButtons())button.disabled=!marketQuery.available||queryRunning||seconds>0
 clearTimeout(waitTimer)
 if(!seconds){if(refreshQueryState.waiting)marketStatus('');refreshQueryState.waiting=false;return}
 refreshQueryState.waiting=true
 marketStatus(marketQueryMessage(new MarketQueryError('wait','',seconds)))
 waitTimer=setTimeout(refreshQueryState,1000)
}
function drawScope(){
 for(const button of document.querySelectorAll('[data-trade-scope]')){
  const active=button.dataset.tradeScope===tradeScope
  button.classList.toggle('active',active);button.setAttribute('aria-pressed',active)
 }
}
async function runMarketQuery(options){
 if(!(prices[6]>0)){marketStatus('請先更新台服行情，才能把掛價換算成 D。');return null}
 marketStatus('正在搜尋台服市集…');queryRunning=true;refreshQueryState()
 try{
  const found=await marketQuery.search({...options,scope:tradeScope})
  marketStatus('');return found
 }catch(error){
  marketStatus(marketQueryMessage(error))
  if(error.kind==='refused'){
   if(!$('marketDialog').open)$('marketOpen').click()
   bridge?.postMessage('openMarket')
   marketStatus(marketQueryMessage(error))
  }
  return null
 }finally{queryRunning=false;refreshQueryState()}
}
const foundText=found=>'找到 '+found.total+' 筆，讀取最便宜的 '+found.read+' 筆'+(found.unread?'，'+found.unread+' 筆無法完整辨識，未採用':'')+(found.unmapped.length?'。市集無法篩選「'+found.unmapped.map(t=>t.replace(/\n/g,'／')).join('、')+'」，已由程式核對':'')
const divines=price=>price/prices[6]

function whiteQuery(item){
 const rows=found=>usableListings(found.listings.filter(l=>l.item.rarity===0&&marketBaseKey(l.item.base)===marketBaseKey(item.base)),marketRates(),Date.now()).rows.sort((a,b)=>a.price-b.price)
 return {options:{item,rarity:'normal',minLevel:item.level,instant:true},value:found=>{
  const best=rows(found)[0]
  return best?{raw:divines(best.price),note:'最低掛價，'+best.item.base+' · 物等 '+best.item.level}:{note:'找不到物等 '+item.level+' 以上的白底掛單'}
 }}
}
function currentSaleQuery(item){
 const hits=affixGoals().filter(g=>matches(item,g)),similar=!hits.length&&item.mods.length>0,wanted=similar?itemGoals(item):hits
 return {keep:true,options:{item,goals:wanted,atLeast:similar?Math.min(similarCount(item),wanted.length):wanted.length,rarity:RARITY_FILTERS[item.rarity]||'rare'},value:found=>{
  // 相似裝備的詞綴不完全相同，只採用本次搜尋結果。
  const value=similar?valueListings(found.listings.filter(l=>marketBaseKey(l.item.base)===marketBaseKey(item.base)&&l.item.rarity===item.rarity&&wanted.filter(g=>matches(l.item,g)).length>=similarCount(item)),marketRates(),Date.now()):
   valueOwnItem(readListings(),item,affixGoals(),marketRates(),Date.now())
  const text=valuationText(value)
  return {raw:value?.price==null?null:divines(value.price),note:similar?'以相似裝備估計，詞綴不完全相同。'+text:text}
 }}
}
function finishedQuery(item){
 const wanted=affixGoals()
 if(!wanted.length)return {error:'請先新增目標詞綴，才能查詢成品售價。'}
 const count=Math.max(1,Math.min(need-goals.length+wanted.length,wanted.length))
 return {keep:true,options:{item,goals:wanted,atLeast:count,rarity:magicOnly(baseMap[item.base])?'magic':'rare'},value:()=>{
  const value=finishedValuation(readListings(),item,wanted,count,marketRates(),Date.now())
  return {raw:value.price==null?null:divines(value.price),note:valuationText(value)}
 }}
}
const PRICE_QUERIES={swapBasePrice:whiteQuery,swapCurrentSale:currentSaleQuery,salePrice:finishedQuery}
async function queryPrice(id){
 const item=current(),query=PRICE_QUERIES[id](item),input=$(id),note=$(id+'Note')
 if(query.error)return marketStatus(query.error)
 const found=await runMarketQuery(query.options)
 if(!found)return
 if(query.keep&&found.listings.length){addListings(found.listings);resetComparisons()}
 // 實戰分頁有自己的裝備與價格，切過去之後不帶入。
 if(current()!==item||combatStash)return marketStatus('裝備或分頁已變更，查到的掛單只加入清單，沒有帶入價格。')
 const {raw,note:text}=query.value(found)
 if($('marketDialog').open)renderMarket()
 const summary=text+'。'+foundText(found)
 if(raw==null){note.textContent=summary;marketStatus('沒有足夠的掛單可估價，未帶入價格。')}
 else if(input.value!==''&&!quoteActive(id))note.textContent='保留你填的價格。市集估 '+num(raw*(discountable(id)?discountInput()??1:1))+' D，'+summary
 else{setQuote(id,raw,summary);announce(id)}
}
// 半成品至少符合目標數減一，成品也會一起找到。
async function queryPurchases(){
 const item=current(),wanted=affixGoals()
 if(!wanted.length)return marketStatus('請先新增目標詞綴。')
 const found=await runMarketQuery({item,goals:wanted,atLeast:Math.max(1,Math.min(need,wanted.length)-1),rarity:magicOnly(baseMap[item.base])?'magic':'rare',instant:true})
 if(!found)return
 const repeated=found.listings.length?addListings(found.listings):0
 if(found.listings.length)resetComparisons()
 renderMarket()
 marketStatus(foundText(found)+'。已加入 '+found.listings.length+' 筆'+(repeated?'，其中 '+repeated+' 筆重複，已合併':'')+'。')
}

for(const button of document.querySelectorAll('[data-price-query]'))button.onclick=safe(()=>queryPrice(button.dataset.priceQuery))
$('marketBuyQuery').onclick=safe(queryPurchases)
for(const button of document.querySelectorAll('[data-trade-scope]'))button.onclick=()=>{
 tradeScope=button.dataset.tradeScope;drawScope()
 try{localStorage.setItem(TRADE_SCOPE_STORAGE,tradeScope)}catch{}
 if($('marketDialog').open)renderMarket()
}
// 使用者改寫市集帶入的價格後，說明不再適用。
for(const id of Object.keys(PRICE_QUERIES))$(id).addEventListener('input',()=>{if(marketQuotes.has(id)&&!quoteActive(id)){marketQuotes.delete(id);$(id+'Note').textContent=''}})
$('swapDiscount').addEventListener('input',()=>{
 if(discountInput()==null)return
 for(const [id,quote] of [...marketQuotes])if(discountable(id)&&quoteActive(id))setQuote(id,quote.raw,quote.note)
})
try{const saved=localStorage.getItem(TRADE_SCOPE_STORAGE);if(Object.hasOwn(TRADE_SCOPES,saved||''))tradeScope=saved}catch{}
drawScope();refreshQueryState()
