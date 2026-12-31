'use strict'
// 缺價時列出通貨讓使用者直接填價，或選擇不使用這些通貨計算。路線規劃與實戰共用。
// skipUnpriced 只在本次開啟期間有效，避免每一步都要再選一次。
let skipUnpriced=false
const MISSING_PRICE_ROWS=12
const unpriced=list=>[...new Set(list)].filter(name=>names.includes(name)&&name!=='崇高石'&&!(prices[names.indexOf(name)]>0))
// 神聖石是換算基準，以崇高石填寫；其他通貨有匯率時以 D 填寫。
const priceInDivine=name=>name!=='神聖石'&&prices[6]>0
function missingPriceHtml(list,{skippable=true,text='這些通貨沒有行情。填入價格後會納入計算，也可以不使用它們直接計算。'}={}){
 const rows=unpriced(list)
 if(!rows.length)return ''
 const shown=rows.slice(0,MISSING_PRICE_ROWS)
 const fields='<div class="missing-price-fields">'+shown.map(name=>'<label><span>'+materialIcon(name)+esc(name)+'（'+(priceInDivine(name)?'D':'EX')+'）</span><input type="number" min="0" step="any" placeholder="缺價" data-missing-price="'+esc(name)+'"></label>').join('')+'</div>'+
  (rows.length>shown.length?'<p>另有 '+(rows.length-shown.length)+' 種缺價，可在「設定與行情」填寫。</p>':'')
 if(skippable&&skipUnpriced)return '<details class="planner-notes missing-price"><summary>未使用的缺價通貨 '+rows.length+' 種</summary>'+fields+'<button type="button" data-apply-prices>套用價格並重新計算</button></details>'
 return '<div class="card missing-price"><b>缺少 '+rows.length+' 種通貨的價格</b><p>'+esc(text)+'</p>'+fields+
  '<div class="row"><button type="button" data-apply-prices>套用價格並重新計算</button>'+(skippable?'<button type="button" class="gold" data-skip-prices>不使用缺價通貨計算</button>':'')+'</div></div>'
}
function setManualPrices(entries){
 for(const [name,price] of entries){
  const k=names.indexOf(name)
  prices[k]=price;$('price'+k).value=num(price);$('price'+k).title='手動報價'
  manualPrices.add(name);historyPending.delete(globalThis.MARKET_PAGES?.[name])
 }
 refreshPrices()
}
// box 內的按鈕共用處理。apply 為填價後重算，skip 為不使用缺價通貨時的動作。
function bindMissingPrice(box,apply,skip=apply){
 for(const button of box.querySelectorAll('[data-apply-prices]'))button.onclick=safe(()=>{
  const inputs=[...button.closest('.missing-price').querySelectorAll('[data-missing-price]')]
  if(inputs.some(input=>!input.validity.valid))throw Error('請輸入有效的通貨價格')
  const entries=inputs.filter(input=>+input.value>0).map(input=>[input.dataset.missingPrice,+input.value*(priceInDivine(input.dataset.missingPrice)?prices[6]:1)])
  if(!entries.length)throw Error('請先填寫至少一種通貨的價格')
  setManualPrices(entries)
  return apply()
 })
 for(const button of box.querySelectorAll('[data-skip-prices]'))button.onclick=safe(()=>{skipUnpriced=true;return skip()})
}
