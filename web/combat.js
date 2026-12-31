'use strict'
// 實戰分頁：匯入遊戲中的裝備，做一步、重新匯入、記錄變化與花費，再建議下一步，直到達標或售出。
// 只讀取使用者匯入的文字，不操作遊戲。紀錄格式與計算在 craft-record.js。

// 進入實戰時收起模擬中的工作，離開時原樣放回。combatStash 有值代表目前在實戰分頁。
let combatStash=null,combatDraft=null,combatLoading=false,combatId=null,combatAdvice=null,combatQueried=null,combatNote=''
const combatFields=['rebuild','originalCost','priorCost','salePrice','swapCurrentSale','swapBasePrice','swapDiscount']
function captureWorkspace(){
 return {historyItems,historyLocks,log,goals,locked,need,repairEstimateScope,repairEstimates,
  fields:Object.fromEntries(combatFields.map(id=>[id,$(id).value])),quoted:Object.fromEntries(marketQuotes),step:$('rebuild').dataset.step}
}
function applyWorkspace(w){
 combatLoading=true
 try{
  socketTarget=null;clearPick()
  ;({historyItems,historyLocks,log,goals,locked,need}=w)
  repairEstimateScope=w.repairEstimateScope??'';repairEstimates=w.repairEstimates??new Map()
  $('rebuild').dataset.step=w.step??log.length
  $('family').value='';filterFamilies()
  for(const id of combatFields)if(id!=='swapDiscount')$(id).value=w.fields?.[id]??''
  restoreQuotes(w.quoted)
  render();syncBase(current())
 }finally{combatLoading=false}
}
const itemWorkspace=(item,goals=[],need=1,keep=()=>[])=>{const locked=keep(item);return {historyItems:[item],historyLocks:[[...locked]],log:[],goals,locked,need}}

function craftElement(tag,text){
 const element=document.createElement(tag)
 if(text!=null)element.textContent=text
 return element
}
function readCraftPlans(){
 const stored=localStorage.getItem(CRAFT_RECORD_STORAGE)
 if(!stored)return []
 const plans=JSON.parse(stored)
 if(!Array.isArray(plans)||plans.some(plan=>!plan.id||!Array.isArray(plan.steps)||!Array.isArray(plan.goals)||!plan.start))
  throw Error('本機實戰紀錄無法讀取')
 return plans
}
function saveCraftPlans(plans){localStorage.setItem(CRAFT_RECORD_STORAGE,JSON.stringify(plans))}
const activeCraftPlan=()=>combatId&&readCraftPlans().find(plan=>plan.id===combatId)||null
function latestCraftPlan(){
 const plan=activeCraftPlan()
 if(!plan)throw Error('找不到這筆實戰紀錄')
 return plan
}
function replaceCraftPlan(before,after){
 const plans=readCraftPlans(),index=plans.findIndex(plan=>plan.id===before.id)
 if(index<0||plans[index].revision!==before.revision)throw Error('本機紀錄已更新，請重新開啟')
 plans[index]=after
 saveCraftPlans(plans)
}
function recordError(id,error){$(id).textContent=error?.message||''}
const combatSafe=fn=>async(...args)=>{try{recordError('craftPlanError');await fn(...args)}catch(error){recordError('craftPlanError',error)}}
function paidInput(id){
 const field=$(id)
 if(!field.validity.valid)throw Error('請輸入有效的神聖石金額')
 return craftRecordedCost(field.value===''?null:field.valueAsNumber)
}
const moneyD=value=>value==null?'未填':formatDivineCost(value)
function drawCraftDiff(box,diff){
 const lines=[...diff.removed.map(text=>'移除 · '+text),...diff.added.map(text=>'新增 · '+text),...diff.properties]
 box.replaceChildren(...(lines.length?lines:['未發現已辨識的詞綴或屬性變化']).map(text=>craftElement('li',text)))
}

function enterCombat(){
 if(!combatStash){
  const plans=readCraftPlans()
  combatStash=captureWorkspace()
  // 計算進度移到這個分頁顯示。
  $('combatProgress').append($('planningProgress'))
  if(!plans.some(plan=>plan.id===combatId))combatId=plans.findLast(plan=>!plan.sale)?.id||null
 }
 openCraftPlan(combatId)
}
function leaveCombat(){
 if(!combatStash)return
 if(!combatId)combatDraft=captureWorkspace()
 const work=combatStash
 combatStash=null
 $('planActions').after($('planningProgress'))
 $('targets').inert=false
 applyWorkspace(work)
}
function openCraftPlan(id){
 combatId=id||null
 combatAdvice=null;combatNote=''
 const plan=activeCraftPlan()
 if(plan){
  const item=inferItemTiers(snapshotItem(craftCurrentItem(plan)))
  applyWorkspace(itemWorkspace(item,plan.goals.map(goal=>({...goal})),plan.need,item=>craftActiveLocks(plan,item)))
  const saved=craftPlanPrices(plan)
  $('combatSale').value=saved.sale??'';$('combatBase').value=saved.base??''
 }else{
  // 新的實戰先帶入模擬中的裝備與目標，也可直接匯入另一件。
  const sim=combatStash,item=sim.historyItems.at(-1)
  applyWorkspace(combatDraft||itemWorkspace(item,sim.goals.map(goal=>({...goal})),sim.need,()=>[...sim.locked]))
 }
 renderCombat()
}
// 目標、行情或設定改變時由 invalidate 呼叫。實戰中的目標調整直接寫回紀錄。
function combatChanged(){
 if(!combatStash||combatLoading)return
 combatAdvice=null
 const plan=activeCraftPlan()
 if(plan&&!plan.sale&&goals.length){
  const next=retargetCraftPlan(plan,goals,need,locked)
  if(JSON.stringify([next.goals,next.need])!==JSON.stringify([plan.goals,plan.need]))replaceCraftPlan(plan,next)
 }
 renderCombat()
}

function renderCombat(){
 const plans=readCraftPlans(),plan=plans.find(entry=>entry.id===combatId)||null,item=current(),menu=$('craftPlanList')
 menu.replaceChildren(new Option('新的實戰',''),...plans.map(entry=>new Option(entry.name+(entry.sale?'（已售出）':''),entry.id)))
 menu.value=plan?.id||''
 $('combatDraft').hidden=!!plan;$('craftPlanDetail').hidden=!plan;$('combatNew').disabled=!plan
 $('targets').inert=!!plan?.sale
 $('combatItem').innerHTML=routeItemCard(item,plan?plan.name:'準備開始的裝備')+(item.block?'<p class="warn">'+esc(item.block)+'</p>':'')
 $('combatStage').textContent=!plan?'尚未開始':plan.sale?'已售出':'已做 '+plan.steps.length+' 步'
 $('craftPlanCreate').disabled=!goals.length||!!item.block
 const summary=craftProfitSummary(plans)
 $('craftPlanSummary').textContent=!summary.sold?'':'已售出 '+summary.sold+' 件'+(summary.counted?' · 投入 '+moneyD(summary.invested)+' · 收入 '+moneyD(summary.income)+' · 盈虧 '+moneyD(summary.profit)+
  (summary.roi==null?'':' · 投報率 '+pct(summary.roi))+' · 實際虧損比例 '+summary.losses+' / '+summary.counted:'')+
  (summary.counted<summary.sold?' · '+(summary.sold-summary.counted)+' 件投入未填完整，未計入':'')
 if(!plan)return
 const totals=craftPlanTotals(plan)
 $('craftPlanTotals').textContent='底材實付 '+moneyD(plan.basePaid)+' · 已確認工藝費 '+moneyD(totals.crafting)+
  ' · '+(totals.exactTotal==null?'已知投入至少 '+moneyD(totals.knownTotal):'累計投入 '+moneyD(totals.exactTotal))+
  (totals.unknown?' · '+totals.unknown+' 次工藝未填價格':'')
 $('craftPlanMaterials').textContent=totals.materials.length?'累計通貨 '+totals.materials.map(([name,count])=>name+' × '+count).join('、'):'尚無通貨紀錄'
 $('craftPlanHistory').replaceChildren(...plan.steps.map((step,index)=>{
  const row=craftElement('li'),detail=craftElement('details'),list=craftElement('ul')
  detail.append(craftElement('summary','第 '+(index+1)+' 次 · '+new Date(step.time).toLocaleString('zh-TW')+' · '+moneyD(step.paid)),
   craftElement('p',step.materials.map(([name,count])=>name+' × '+count).join('、')||'未記錄通貨'))
  drawCraftDiff(list,step.diff);detail.append(list);row.append(detail)
  return row
 }))
 for(const id of ['craftPlanImport','craftPlanSell','craftPlanSalePrice','combatRun','combatSale','combatBase'])$(id).disabled=!!plan.sale
 $('craftPlanUndo').disabled=!plan.steps.length||!!plan.sale
 $('craftPlanUnsell').disabled=!plan.sale
 $('combatMarket').disabled=!!plan.sale||!marketQuery.available||combatQueried===combatState(plan)
 if(document.activeElement!==$('craftPlanSalePrice')||plan.sale)$('craftPlanSalePrice').value=plan.sale?.price??''
 const deal=craftPlanProfit(plan)
 $('craftPlanProfit').textContent='目前回本價 '+(deal.invested==null?'至少 '+moneyD(deal.knownTotal)+'（有未填支出）':moneyD(deal.invested))+
  (!plan.sale?'':' · '+new Date(plan.sale.time).toLocaleDateString('zh-TW')+' 售出 '+moneyD(deal.income)+
   (deal.profit==null?' · 盈虧至多 '+moneyD(deal.profitAtMost):' · 盈虧 '+moneyD(deal.profit)+(deal.roi==null?'':' · 投報率 '+pct(deal.roi))))
 $('combatMarketNote').textContent=combatNote
 renderCombatAdvice(plan)
}

// 同一次匯入的狀態。目標改變不需要重查市集。
const combatState=plan=>plan.id+'|'+plan.steps.length
function combatKeepHtml(item){
 const advice=keepAdvice(item,goals,need)
 if(!advice.keep.length&&!advice.clear.length)return ''
 return '<div class="combat-keep">'+(advice.keep.length?'<b>先留著卡詞，不要洗掉</b>'+advice.keep.slice(0,3).map(row=>
   '<p>'+esc(row.text)+'　'+esc(row.reason)+'。留著時崇高石出「'+esc(row.goal)+'」為 '+pct(row.kept)+'，洗掉則是 '+pct(row.gone)+'。</p>').join(''):'')+
  (advice.clear.length?'<b>之後需要清掉</b>'+advice.clear.slice(0,3).map(row=>'<p>'+esc(row.text)+'　'+esc(row.reason)+'。</p>').join(''):'')+'</div>'
}
function renderCombatAdvice(plan){
 const box=$('combatAdvice'),item=current()
 if(plan.sale)return box.replaceChildren()
 if(!goals.length){box.innerHTML='<p class="warn">請在右側設定目標。</p>';return}
 const sale=combatSale(item),invested=craftPlanTotals(plan).exactTotal
 const now=sale.price==null||!(prices[6]>0)?'':'<p>現在賣掉約得 '+divineMoney(sale.price)+(invested==null?'':'，扣除投入後盈虧 '+formatDivineCost(sale.price/prices[6]-invested))+'。</p>'
 if(achieved(item,goals,need)){
  box.innerHTML='<div class="card combat-next"><h3>已達標</h3><p>可以售出並在下方記錄實際收入，或在右側加上更高的目標繼續做。</p><p>目前裝備估價　'+esc(sale.text)+'</p>'+now+'</div>'
  return
 }
 const keep=requiredCraftsHtml(item)+combatKeepHtml(item),r=combatAdvice
 if(!r||r.note||r.missing){
  if(r?.missing){
   box.innerHTML=missingPriceHtml(r.missing,r.options)+keep
   bindMissingPrice(box,combatAdvise,()=>r.pending?(combatAdvice=r.pending,renderCombat()):combatAdvise())
   return
  }
  box.innerHTML='<div class="card combat-next"><h3>'+(r?'無法計算下一步':'尚未計算下一步')+'</h3><p>'+esc(r?.note||'按「重新計算下一步」。')+'</p></div>'+keep
  return
 }
 const {result}=r,next=result.repair?.action.join(' ＋ ')||'重鑄台',swap=result.verdict==='swap'||result.verdict==='close'&&result.leaning==='swap'
 const headline=swap?'建議賣掉，改買「'+(result.best.label||result.best.item.base)+'」':result.repair?'下一步：'+next:'無法計算下一步'
 const odds=result.repair?.odds,cost=result.repair&&itemListCost(result.repair.action)
 const removal=result.repair?.action.some(name=>/無效石|混沌石/.test(name))&&!swap&&keepAdvice(item,goals,need).keep.length
 const bone=result.repair?.action.some(name=>/顎骨|肋骨|鎖骨|顱骨|脊椎/.test(name))
 box.innerHTML='<div class="card combat-next"><h3 id="combatNext">'+esc(headline)+'</h3>'+
  (result.repair?(swap?'<p>若要繼續補救，下一步是 '+esc(next)+'。</p>':'')+
   '<p>這一步 '+esc(cost==null?'未計價':formatDivineCost(cost))+(odds?'　·　達標 '+pct(odds.done)+'　·　多中一個目標 '+pct(odds.gain)+'　·　失去目標 '+pct(odds.lose):'')+'</p>'+
   (swap?'':outlineHtml(result.repair)+(result.repair.note?'<p>'+esc(result.repair.note)+'</p>':'')+stepNotesHtml(result.repair.action)+(bone?'<p>揭露時優先選目標詞。沒有目標詞時選哪一條，匯入後會說明該留或該洗。</p>':'')+(removal?'<p>這一步可能洗掉正在卡位的詞，平均花費已計入這個風險。</p>':'')):
   '<p>'+esc(combatFailure(item,result))+'</p>')+
  '<div class="route-overall"><div><small>'+(result.repair&&!result.best&&result.repair.chance<.995?'做到達標或做壞為止，平均會花':'繼續補救平均還要')+'</small><b>'+(result.repair?esc(divineMoney(result.repair.cost)):result.repairCostlier?'比換購貴':'無可用方法')+'</b>'+(result.repair?'<small>這件直接做到達標的機率 '+pct(result.repair.chance)+(result.best?'，做壞改買的費用已計入':'')+'</small>':'')+'</div>'+
  '<div><small>賣掉換購平均還要</small><b>'+(result.best?esc(divineMoney(result.swapCost)):'沒有可比較的來源')+'</b>'+(result.best?'<small>買入及續作 '+esc(divineMoney(result.restart))+' − 售價 '+esc(sale.price==null?'未知，以 0 計':divineMoney(sale.price))+'</small>':'<small>查詢市集，或填寫同基底白底價</small>')+'</div></div>'+
  (result.verdict==='close'?'<p>兩者差距在估計誤差內。</p>':'')+
  (result.best&&swap?'<p>換購對象　'+esc(result.best.label||result.best.item.mods.map(m=>m.text).join('、')||result.best.item.base)+'，'+esc(divineMoney(result.best.price))+'</p>':'')+
  '<p>目前裝備估價　'+esc(sale.text)+'</p>'+now+
  (result.finishing?'<p>詞綴達標後再鑲嵌 '+esc(result.finishing.items.join('＋'))+'，已計入。</p>':'')+
  (r.instill?'<p>最後的「'+esc(r.instill.name)+'」 '+esc(divineMoney(r.instill.cost))+' 已計入。'+esc(finishRisk(r.instill))+'</p>':'')+
  missingPriceHtml(result.missing)+
  '<p class="route-hint">平均值為估計，'+esc(weightModelLabel(item))+'。'+(result.repair?.converged===false?'搜尋未完全收斂，實際可能更低。':'')+'</p></div>'+keep
 bindMissingPrice(box,combatAdvise)
}
// 說明真正的原因：規則不允許、操作次數過多，或搜尋上限內找不到。
function combatFailure(item,result){
 return repairBlockReason(item,goals,need)||(result.repairReason?'補救'+result.repairReason+'。':
  unpriced(result.missing).length?'不使用缺價通貨時，找不到能達標的做法。缺價的有 '+unpriced(result.missing).join('、')+'。':'規則上做得到，但在搜尋上限內找不到達標的做法。可先減少目標，做到一部分再加回來。')
}
// 詞綴都達標後，下一步就是收尾工藝。
function finishingResult({recipe,name}){
 const steps=recipe.steps||[{items:recipe.items,p:1,label:name}],[first]=steps
 return {verdict:'finishing',best:null,sources:[],missing:[],repair:{cost:recipe.cost,chance:recipe.p??1,converged:true,action:first.items,odds:null,
  note:first.label+(first.warn?'。'+first.warn:'。'),outline:steps.map(s=>s.items)}}
}
function outlineHtml(repair){
 const steps=repair.outline||[]
 return steps.length<2?'':'<p>順利時的順序：'+steps.map((items,n)=>(n+1)+'. '+esc(items.join(' ＋ ')||'重鑄台')).join(' → ')+'。每做一步重新匯入後會重算。</p>'
}
// 手動售價優先，其次採市集掛單估價。
function combatSale(item){
 const input=$('combatSale')
 if(input.value!==''&&input.validity.valid)return {price:prices[6]>0?+input.value*prices[6]:null,manual:true,text:'手動輸入 '+formatDivineCost(+input.value)}
 const value=affixGoals().length?currentValuation(item):null
 return {price:value?.price??null,manual:false,text:valuationText(value)}
}

async function combatQuery(plan){
 // 每次匯入最多查一次；失敗時由使用者決定是否再查。
 const state=combatState(plan),wanted=affixGoals()
 if(!marketQuery.available||!wanted.length||combatQueried===state)return
 combatNote='正在查詢台服市集…';$('combatMarketNote').textContent=combatNote;$('combatMarket').disabled=true
 try{
  const found=await marketQuery.search(craftMarketRequest(current(),wanted))
  combatQueried=state
  if(found.listings.length)addListings(found.listings)
  combatNote='市集符合條件 '+found.total+' 筆，讀取最便宜的 '+found.listings.length+' 筆'+(found.unread?'，另 '+found.unread+' 筆無法辨識':'')+(found.unmapped?.length?'。市集沒有「'+found.unmapped.join('、')+'」的條件，由程式核對':'')+'。'+(found.listings.length?'':'請自行填寫目前裝備淨售價。')
 }catch(error){combatNote=marketQueryMessage(error)+'也可以直接填寫目前裝備淨售價。'}
}
async function combatAdvise(){
 const plan=latestCraftPlan(),item=current(),note=text=>{combatAdvice={note:text};renderCombat()}
 combatAdvice=null
 if(plan.sale||!goals.length||achieved(item,goals,need))return renderCombat()
 const ask=(missing,options)=>{combatAdvice={missing,options};renderCombat()}
 if(!(prices[6]>0))return ask(['神聖石'],{skippable:false,text:'神聖石是換算基準，請更新台服行情，或填入一顆神聖石折合多少崇高石。'})
 if(socketPoolWarning(item))return note(socketPoolWarning(item))
 for(const id of ['combatSale','combatBase'])if(!$(id).validity.valid)return note('請核對售價與白底價。')
 const context=planningContext(),filling=instillGoalPlan(item,goals,need,context.actual),wanted=filling?filling.affixes:goals,count=filling?filling.withNeed:need
 if(filling&&!filling.done&&!filling.recipe)return filling.reason?note(filling.reason+'。'):ask(filling.missing,{skippable:false,text:'「'+filling.name+'」一定要用到這些材料，請填入價格。'})
 if(!wanted.length||achieved(item,wanted,count)){combatAdvice={result:finishingResult(filling)};return renderCombat()}
 const recipe=filling&&(filling.recipe||instillGoalPlan({...create(item.base,item.level),rarity:2},goals,need,context.actual).recipe)
 if(filling&&!recipe)return note('「'+filling.name+'」缺少行情，無法計算換購後重做的費用。')
 const required=requiredUnpriced(item)
 if(required.length&&!skipUnpriced&&!repairBlockReason(item,goals,need))return ask(required,{text:requiredPriceText})
 const instill=recipe?{cost:recipe.cost,p:recipe.p,name:filling.name,done:filling.done}:null,sale=combatSale(item),quotes={},own=valuationClass(item,affixGoals())
 if(sale.manual&&own&&sale.price!=null)quotes[own]=sale.price
 const sources=purchaseCandidates(readListings(),item,wanted,count,marketRates(),Date.now(),4,locked).rows
 if($('combatBase').value!==''&&!locked.length)sources.push({id:'base',label:'白底重做 · '+item.base,item:create(item.base,item.level),price:+$('combatBase').value*prices[6],finished:false})
 const result=await runPlanning('next',{...planningPayload(context),goals:wanted,need:count,item,sources,instill,currentSale:sale.price,valuations:valuationQuery(quotes)},'正在計算下一步…')
 // 計算期間換了裝備、目標或分頁時，丟棄舊結果。
 if(!result||!combatStash||combatId!==plan.id||current()!==item)return
 const blocked=repairBlockReason(item,goals,need),done=result.statReason?{note:result.statReason}:{result,instill}
 // 缺價時先讓使用者選擇填價或不使用。規則上做不到的，填價也沒有用，直接說明原因。
 combatAdvice=!skipUnpriced&&!blocked&&result.missing?.some(name=>unpriced([name]).length)?{missing:result.missing,pending:done}:done
 renderCombat()
}
async function combatStep(){
 const plan=latestCraftPlan(),item=current()
 await combatQuery(plan)
 if(!combatStash||combatId!==plan.id||current()!==item)return
 renderCombat()
 await combatAdvise()
}

function combatImport(item){
 const plan=activeCraftPlan()
 if(plan){stageCraftResult(plan,inferItemTiers(item))();return}
 if(waystoneBase(item.base))throw Error(waystoneNotice)
 item=inferItemTiers(item)
 const known=new Set(goalFamilies(item).map(f=>f.key))
 const kept=goals.filter(g=>g.finish?finishFamilies(item).some(f=>f.key===g.key):g.instill?instillChoices(item).length:g.stat?statChoices(item).includes(g.stat):known.has(g.key))
 combatDraft=null
 applyWorkspace(itemWorkspace(item,kept,kept.length===goals.length?need:Math.max(1,kept.length)))
 renderCombat();msg('已匯入 '+item.base+'，請在右側設定目標')
}
function stageCraftResult(plan,item){
 if(plan.sale)throw Error('這筆紀錄已售出，請先取消售出紀錄')
 const before=craftCurrentItem(plan)
 if(item.base!==before.base||item.level!==before.level)throw Error('基底或物品等級不同，請匯入同一件裝備')
 if(item.mods.some(mod=>!mod.side||!mod.key))throw Error('結果有未辨識詞綴，請使用進階複製重新匯入')
 // 預先填入建議步驟的材料與行情，由使用者改成實際花費。
 const dialog=$('craftResult'),suggested=combatId===plan.id&&combatAdvice?.result?.repair?.action||[],materials=new Map()
 for(const name of suggested)if(names.includes(name))materials.set(name,(materials.get(name)||0)+1)
 let paidEdited=false
 $('craftResultCurrency').replaceChildren(...names.filter(name=>!retiredCrafts.includes(name)).map(name=>new Option(name,name)))
 $('craftResultCount').value='1'
 $('craftResultPaid').value=''
 $('craftResultPaid').oninput=()=>{paidEdited=true}
 $('craftResultSame').checked=sameCraftItem(before,item)
 $('craftResultTitle').textContent=(before.name||before.base)+' → '+(item.name||item.base)
 $('craftResultNotice').textContent=item.block||''
 drawCraftDiff($('craftResultDiff'),craftRecordDiff(before,item))
 recordError('craftResultError')
 function showMaterials(){
  $('craftResultMaterials').replaceChildren(...[...materials].map(([name,count])=>{
   const row=craftElement('li',name+' × '+count+' '),remove=craftElement('button','移除')
   remove.onclick=()=>{materials.delete(name);showMaterials()}
   row.append(remove)
   return row
  }))
  const cost=materials.size?usageDivineCost([...materials]):null
  if(!paidEdited)$('craftResultPaid').value=cost==null?'':num(cost)
  $('craftResultEstimate').textContent=(suggested.length?'材料依建議步驟預填，實際做法不同時請修改。':'')+(cost==null?materials.size?'部分通貨缺少行情，請自行填寫實付。':'':'依行情約 '+formatDivineCost(num(cost))+'，請確認或改成實際支付金額。')
 }
 showMaterials()
 $('craftResultAdd').onclick=()=>{
  const name=$('craftResultCurrency').value,count=$('craftResultCount').valueAsNumber,total=(materials.get(name)||0)+count
  if(!names.includes(name)||!Number.isSafeInteger(count)||count<=0||!Number.isSafeInteger(total))
   return recordError('craftResultError',Error('通貨數量須為正整數'))
  materials.set(name,total);showMaterials();recordError('craftResultError')
 }
 $('craftResultSave').onclick=()=>{
  try{
   if(!$('craftResultSame').checked)throw Error('請確認是同一件實際裝備')
   const next=addCraftStep(plan,snapshotItem(item),[...materials],paidInput('craftResultPaid'),Date.now())
   replaceCraftPlan(plan,next)
   dialog.close()
   openCraftPlan(plan.id)
   msg('已記錄第 '+next.steps.length+' 次實際工藝')
   combatSafe(combatStep)()
  }catch(error){recordError('craftResultError',error)}
 }
 return ()=>{if(!dialog.open)dialog.showModal()}
}

$('craftPlanList').onchange=combatSafe(()=>{if(!combatId)combatDraft=captureWorkspace();openCraftPlan($('craftPlanList').value)})
$('combatNew').onclick=combatSafe(()=>openCraftPlan(null))
$('combatImport').onclick=$('craftPlanImport').onclick=()=>openItemImport()
$('craftPlanCreate').onclick=combatSafe(async()=>{
 const name=$('craftPlanName').value.trim()||current().base+' · '+new Date().toLocaleDateString('zh-TW')
 const plan=newCraftPlan({id:crypto.randomUUID(),name,item:snapshotItem(current()),
  goals:goals.map(goal=>({...goal})),need,locked,paid:paidInput('craftPlanBasePaid'),time:Date.now()})
 saveCraftPlans([...readCraftPlans(),plan])
 $('craftPlanName').value='';$('craftPlanBasePaid').value='';combatDraft=null
 openCraftPlan(plan.id)
 await combatStep()
})
$('combatRun').onclick=combatSafe(combatAdvise)
$('combatMarket').onclick=combatSafe(combatStep)
for(const id of ['combatSale','combatBase'])$(id).onchange=combatSafe(async()=>{
 const plan=latestCraftPlan()
 replaceCraftPlan(plan,priceCraftPlan(plan,{sale:paidInput('combatSale'),base:paidInput('combatBase')}))
 await combatAdvise()
})
$('craftPlanUndo').onclick=combatSafe(()=>{
 const plan=latestCraftPlan()
 if(!plan.steps.length)return
 replaceCraftPlan(plan,undoCraftStep(plan))
 openCraftPlan(plan.id)
})
$('craftPlanSell').onclick=combatSafe(()=>{
 const plan=latestCraftPlan()
 replaceCraftPlan(plan,sellCraftPlan(plan,paidInput('craftPlanSalePrice'),Date.now()))
 cancelPlanning();openCraftPlan(plan.id)
})
$('craftPlanUnsell').onclick=combatSafe(()=>{
 const plan=latestCraftPlan()
 replaceCraftPlan(plan,unsellCraftPlan(plan))
 openCraftPlan(plan.id)
})
$('craftPlanLoad').onclick=combatSafe(()=>{
 const plan=latestCraftPlan(),totals=craftPlanTotals(plan)
 tab('route')
 loadItem(snapshotItem(craftCurrentItem(plan)))
 goals=plan.goals.map(goal=>({...goal}))
 need=plan.need
 locked=craftActiveLocks(plan,current())
 historyLocks[0]=[...locked]
 $('originalCost').value=plan.basePaid??''
 $('priorCost').value=totals.unknown?'':totals.crafting
 render()
 $('calc').click()
 if(locked.length<plan.locked.length)msg('部分原保留詞綴已變動，請核對目前的保留條件。')
})
