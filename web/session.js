'use strict'
// 重開程式後還原裝備、步驟、目標與價格。只存在本機，不包含剪貼簿原文。
const SESSION_STORAGE='poecraft.session.v1'
const PRICE_STORAGE='poecraft.prices.v1'
const SESSION_STEPS=100
const QUOTE_REFRESH=36e5
const sessionFields=['rebuild','originalCost','priorCost','salePrice','swapCurrentSale','swapBasePrice','swapDiscount']
let sessionReady=false,sessionTimer=null,quotesAt=null

// 步驟過多時合併最早的部分，仍保留起始裝備與通貨總量。
function compactHistory(items,locks,steps,limit=SESSION_STEPS){
 const extra=steps.length-limit
 if(extra<=0)return {items,locks,steps}
 return {items:[items[0],...items.slice(extra+1)],locks:[locks[0],...locks.slice(extra+1)],steps:[steps.slice(0,extra+1).flat(),...steps.slice(extra+1)]}
}
function sessionSnapshot(){
 // 實戰分頁開啟時，全域狀態是實戰的裝備；要保存的是模擬中的工作。
 const {historyItems,historyLocks,log,goals,need,fields,quoted,repairEstimateScope,repairEstimates}=combatStash||captureWorkspace()
 const kept=compactHistory(historyItems,historyItems.map((item,n)=>(historyLocks[n]||[]).map(m=>item.mods.indexOf(m)).filter(k=>k>=0)),log.map(entry=>[entry].flat().map(k=>names[k])))
 return {version:1,...kept,goals,need,fields,quoted,salvage:{scope:repairEstimateScope,rows:[...repairEstimates]}}
}
function saveSession(){
 clearTimeout(sessionTimer);sessionTimer=null
 if(!sessionReady||!historyItems.length)return
 try{localStorage.setItem(SESSION_STORAGE,JSON.stringify(sessionSnapshot()))}
 catch(error){sessionReady=false;msg('無法保存目前工作，關閉後不會還原：'+error.message)}
}
function queueSession(){
 if(!sessionReady)return
 clearTimeout(sessionTimer);sessionTimer=setTimeout(saveSession,250)
}
function restoreSession(){
 const raw=localStorage.getItem(SESSION_STORAGE)
 if(!raw)return false
 const saved=JSON.parse(raw)
 if(saved?.version!==1||!saved.items?.length||saved.locks?.length!==saved.items.length||saved.steps?.length!==saved.items.length-1||
  !Array.isArray(saved.goals)||saved.items.some(i=>!i?.base||!Array.isArray(i.mods)||!Array.isArray(i.extra)))throw Error('資料格式不符')
 const before=current()
 try{
  loadItem(saved.items.at(-1))
  historyItems=saved.items.map((item,n)=>n===saved.items.length-1?current():item)
  historyLocks=saved.locks.map((list,n)=>list.map(k=>historyItems[n].mods[k]).filter(Boolean))
  log=saved.steps.map(list=>list.map(name=>names.indexOf(name)).filter(k=>k>=0))
  locked=[...historyLocks.at(-1)]
  const known=new Set(goalFamilies(current()).map(f=>f.key))
  goals=saved.goals.filter(g=>g.instill||(g.stat?statChoices(current()).includes(g.stat):known.has(g.key)))
  need=Math.max(1,Math.min(saved.need||1,goals.length))
  $('rebuild').dataset.step=log.length
  for(const id of sessionFields)if(typeof saved.fields?.[id]==='string')$(id).value=saved.fields[id]
  restoreQuotes(saved.quoted)
  if(Array.isArray(saved.salvage?.rows)){repairEstimateScope=saved.salvage.scope;repairEstimates=new Map(saved.salvage.rows)}
  render()
 }catch(error){loadItem(before);throw error}
 return saved.goals.length-goals.length
}

function savePrices(){
 if(!sessionReady)return
 const rows=Object.fromEntries(names.flatMap((name,k)=>k!==3&&prices[k]>0?[[name,manualPrices.has(name)?{price:prices[k],manual:true}:{price:prices[k],title:$('price'+k).title}]]:[]))
 try{localStorage.setItem(PRICE_STORAGE,JSON.stringify({version:1,quotesAt,rows}))}catch{}
}
function restorePrices(){
 const saved=JSON.parse(localStorage.getItem(PRICE_STORAGE)||'null')
 if(saved?.version!==1||!saved.rows)return 0
 let restored=0
 names.forEach((name,k)=>{
  const row=saved.rows[name]
  if(k===3||!(row?.price>0&&Number.isFinite(row.price)))return
  prices[k]=row.price;$('price'+k).value=num(row.price);$('price'+k).title=row.manual?'手動報價':row.title||'上次行情'
  if(row.manual)manualPrices.add(name)
  restored++
 })
 quotesAt=Number.isFinite(saved.quotesAt)?saved.quotesAt:null
 return restored
}
function clearManualPrices(){
 for(const name of manualPrices){const k=names.indexOf(name);prices[k]=null;$('price'+k).value='';$('price'+k).title=''}
 const count=manualPrices.size
 manualPrices.clear();refreshPrices()
 $('source').textContent='已清除 '+count+' 項手動報價，更新行情後改用台服成交。'
}
$('clearManualPrices').onclick=clearManualPrices

try{
 const restored=restorePrices()
 if(restored)$('source').textContent='已載入上次價格 '+restored+' 項'+(quotesAt?'，行情更新於 '+new Date(quotesAt).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'}):'')+(manualPrices.size?'，其中手動報價 '+manualPrices.size+' 項':'')+'。'
}catch{$('source').textContent='上次價格無法讀取，請更新行情。'}
try{
 const dropped=restoreSession()
 if(dropped===false)render()
 else msg('已還原上次的裝備與目標'+(dropped?'，'+dropped+' 項目標已不在詞池而移除':''))
}catch(error){render();msg('上次工作無法還原：'+error.message)}
sessionReady=true
document.addEventListener('input',queueSession)
document.addEventListener('change',queueSession)
window.addEventListener('pagehide',saveSession)
// 曾更新過行情且已超過一小時，開啟時自動更新一次。手動報價不受影響。
if(bridge&&quotesAt&&Date.now()-quotesAt>QUOTE_REFRESH)$('fetch').click()
