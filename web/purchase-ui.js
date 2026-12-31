'use strict'
let dealResult=null
function resetDeal(){dealResult=null;$('dealResults').replaceChildren()}
const signedPct=value=>(value>0?'+':'')+pct(value)
const moneyOr=(value,fallback)=>value==null?fallback:divineMoney(value)
// 手動售價優先，否則採用符合全部目標的成品掛單。查無時維持未知，不以其他金額代替。
function salePriceQuote(){
 const input=$('salePrice'),manual=optionalDivineInput('salePrice')
 if(!input.validity.valid)return {price:null,text:'請核對成品售價'}
 if(manual!=null)return {price:manual*prices[6],text:priceOrigin('salePrice')+' '+formatDivineCost(manual)}
 const discount=discountInput()
 if(!goals.length||discount==null)return {price:null,text:discount==null?'請核對掛價折算比例':'請先設定目標'}
 const value=finishedValuation(readListings(),current(),goals,need,marketRates(),Date.now(),discount)
 return {price:value.price,text:valuationText(value)}
}
// 只在兩項都有填寫時視為完整投入，缺少的部分以零計並提示。
function priorOutlay(){
 const known=[optionalDivineInput('originalCost'),optionalDivineInput('priorCost')]
 return {amount:known.reduce((sum,value)=>sum+(value||0),0)*prices[6],complete:known.every(value=>value!=null)}
}
function profitView(report,sale){
 const r=priceProfit(report,sale.price),cell=(label,value)=>'<div><small>'+label+'</small><b>'+esc(value)+'</b></div>'
 const single=r.win<1
 return '<div class="route-overall">'+cell('期望總成本',divineMoney(r.cost))+cell('回本價',divineMoney(r.breakEven))+
  cell('期望獲利',r.profit==null?'售價未知':divineMoney(r.profit))+cell('投報率',r.profit==null?'售價未知':r.roi==null?'沒有投入':signedPct(r.roi))+
  cell('虧損機率',r.salePrice==null?'售價未知':r.loss==null?'未能估計':pct(r.loss))+cell('P90 總成本',moneyOr(r.quantiles[1],single?'無法達到':'未能估計'))+'</div>'
}
function repairProfitView(report,policy){
 if(report.reason)return '<p>'+esc(report.reason)+'</p>'
 const sale=salePriceQuote(),prior=priorOutlay()
 return '<h4>做裝盈虧</h4>'+profitView(report,sale)+'<p>成品售價　'+esc(sale.text)+'</p>'+
  (policy.keep?'<p>單輪達標率 '+pct(report.win)+'。未達標時沒有售價收入，失敗品以 0 計。回本價為多次製作平均不虧所需的售價。</p>':
   '<p>持續製作到達標後售出。'+(report.recovered>1e-9?'失敗品預計回收 '+divineMoney(report.recovered)+'，已扣除。':'失敗品以 0 計。')+'</p>')+
  (prior.complete?'<p>已計入原底與既有投入 '+divineMoney(prior.amount)+'。</p>':'<p class="warn">原底購入價或已投入工藝費未填，未填部分以 0 計，實際盈虧可能較低。</p>')+
  (report.samples?'<p>虧損機率與 P90 採固定種子抽樣 '+report.samples.toLocaleString('zh-TW')+' 次估計。</p>':'')
}
function dealSource(row){
 return row.item.base+' · 物等 '+row.item.level+(row.item.corrupted?' · 已汙染':'')+(row.item.mods.length?'（'+row.item.mods.map(m=>m.text+(m.fractured?' · 破裂':'')).join('、')+'）':'')
}
function dealRow(row,sale,result){
 const best=row.id===result.best,near=result.close.includes(row.id)
 const origin=[row.source||'手動輸入',row.seller,row.listedAt?marketTime(row.listedAt):''].filter(Boolean).join(' · ')
 let body
 if(row.failed)body='<p>'+esc(row.reason||'找不到已報價的達標路線')+'</p>'
 else if(row.dominated)body='<p>購入價加必要費用已達 '+divineMoney(row.atLeast)+'，不低於其他方式的總成本，未計算續作。</p>'
 else body='<p>購入 '+divineMoney(row.price)+(row.finished?'':' ＋ 續作 '+divineMoney(row.craft))+(row.finishing?' ＋ 收尾工藝 '+divineMoney(row.finishing):'')+' ＝ <b>'+divineMoney(row.total)+'</b></p>'+
  (row.finished?'':'<p>單件達標率 '+pct(row.chance)+'　·　平均重買 '+formatQuantity(row.swaps)+' 次　·　第一步 '+esc(row.action.join(' ＋ ')||'重鑄台')+'</p>')+
  (row.overFinished==null?'':'<p>實際支出超過直接購買成品的機率 '+pct(row.overFinished)+'</p>')+
  profitView(row.report,sale)+
  (row.saleIgnored?'<p class="warn">失敗品估價高於重新取得的成本，會形成不合理的轉售獲利，改以 0 計算。</p>':row.report.recovered>1e-9?'<p>已扣除失敗品預計回收 '+divineMoney(row.report.recovered)+'。</p>':'')
 return '<div class="card deal-source" data-kind="'+row.kind+'"><small>'+esc(origin)+'</small><p>'+esc(dealSource(row))+(best?'　<b>最低總成本</b>':near?'　差距在估計誤差內':'')+'</p>'+body+
  (row.converged===false&&!row.failed&&!row.dominated?'<small>搜尋未收斂，估計最低 '+divineMoney(row.estimate)+'</small>':'')+'</div>'
}
function renderDeal(){
 if(!dealResult)return
 const {result,skipped}=dealResult,sale=salePriceQuote(),best=result.rows.find(row=>row.id===result.best)
 const name=kind=>PURCHASE_KINDS.find(([key])=>key===kind)[1]
 const kinds=[...new Set(result.close.map(id=>name(result.rows.find(row=>row.id===id).kind)))]
 const headline=!best?'沒有可比較的取得方式':result.close.length?name(best.kind)+'目前總成本最低，但與'+kinds.join('、')+'的差距在估計誤差內':
  best.finished?'直接購買成品的總成本最低':'購買'+name(best.kind)+'自製的總成本最低'
 const outcome=best&&sale.price!=null?priceProfit(best.report,sale.price):null
 const known=Object.entries({stale:'過期',unpriced:'缺匯率',unsuitable:'部位或狀態不符',duplicate:'重複或同狀態較貴',limited:'超過比較數量'}).filter(([key])=>skipped[key]).map(([key,label])=>label+' '+skipped[key])
 $('dealResults').innerHTML='<div class="card"><b id="dealVerdict">'+esc(headline)+'</b>'+
  (best?'<p>期望總成本 '+divineMoney(best.total)+(outcome?'　·　售出後期望'+(outcome.profit<0?'虧損 ':'獲利 ')+divineMoney(Math.abs(outcome.profit)):'')+'</p>':'<p>請在價格設定查市集，或填寫白底價。</p>')+
  comboText(result.statLabel)+'<p>成品售價　'+esc(sale.text)+'</p><p>'+esc(weightModelLabel(current()))+'</p></div>'+
  PURCHASE_KINDS.map(([kind,label])=>{
   const rows=result.rows.filter(row=>row.kind===kind)
   return '<h3>'+label+'</h3>'+(rows.map(row=>dealRow(row,sale,result)).join('')||'<p>'+(kind==='white'?'沒有白底掛單，也未填白底價，價格未知。':'沒有可用掛單，價格未知。')+'</p>')
  }).join('')+
  '<details class="planner-notes"><summary>計算方式與限制</summary><p>每種方式都假設失敗後能以相同價格再買到同等裝備，持續製作到達標。投報率為期望獲利除以期望投入。虧損機率為總支出高於成品售價的機率。回本價為期望獲利等於 0 的售價。掛價不是成交價，未計入金幣費用與等待售出的時間。</p><p>只比較目標詞綴。需要保留的詞綴請加入目標。詞池、平均機率估計與缺價限制和路線規劃相同。</p>'+
  (result.rows.some(row=>row.report?.samples)?'<p>部分虧損機率與 P90 採固定種子抽樣估計。</p>':'')+
  (known.length?'<p>未列入比較的掛單　'+esc(known.join('、'))+'</p>':'')+(result.missing.length?'<p>缺價未納入　'+esc(result.missing.join('、'))+'</p>':'')+'</details>'
}
$('salePrice').oninput=safe(()=>{renderDeal();showRepairProfit?.()})
$('dealRun').onclick=safe(async()=>{
 resetDeal()
 const item=current(),context=planningContext(),note=text=>{$('dealResults').textContent=text}
 if(!goals.length)return note('請先新增目標詞綴。')
 if(!POOLS[baseMap[item.base]]?.length)return note('此基底目前只供檢視。')
 if(!(prices[6]>0))return note('請先更新台服行情，或輸入神聖石匯率與材料價格。')
 for(const id of ['swapBasePrice','swapDiscount'])if(!$(id).validity.valid)return note('請核對價格設定的數值。')
 // 以未滴注的白底求滴注費用，各來源是否已滴注由比較時判斷。
 const blank=create(item.base,item.level),plan=instillGoalPlan({...blank,rarity:2},goals,need,context.actual)
 if(plan&&!plan.recipe)return note(plan.reason?plan.reason+'。':'「'+plan.name+'」缺少行情：'+plan.missing.join('、'))
 const wanted=plan?plan.affixes:goals,count=plan?plan.withNeed:need
 if(!wanted.length||count<1)return note('沒有詞綴目標時不需要比較購買方式。')
 const {sources,skipped}=purchaseSources(readListings(),item,wanted,count,marketRates(),Date.now())
 const base=optionalDivineInput('swapBasePrice')
 if(base!=null)sources.push({id:'base',kind:'white',item:blank,price:base*prices[6],finished:false})
 if(!sources.length){dealResult={result:{rows:[],best:null,close:[],missing:[]},skipped};return renderDeal()}
 const query={item:blank,locked:[],context:{priceMap:context.actual,limit:Infinity,rebuild:base!=null?base*prices[6]:null},goals:wanted,need:count,prices:context.actual,divine:prices[6],maxOperations:context.maxOperations,sources,instill:plan&&{goals:plan.goals,cost:plan.recipe.cost},valuations:valuationQuery()}
 const result=await runPlanning('purchase',{query},'正在比較購買方式…')
 if(!result||plannerMode!=='route'||current()!==item)return
 if(result.statReason)return note(result.statReason)
 dealResult={result,skipped}
 renderDeal()
})
