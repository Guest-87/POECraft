'use strict'
// 同一組目標的取得方式比較與做裝盈虧。金額單位與行情表相同（崇高石），顯示時才換算 D。
const PURCHASE_KINDS=[['white','白底'],['fractured','破裂底'],['partial','半成品'],['finished','成品']]
function purchaseKind(item,goals,need){
 if(achieved(item,goals,need))return 'finished'
 if(item.mods.some(m=>m.fractured))return 'fractured'
 return item.mods.length?'partial':'white'
}
// 每類最多比較 perKind 件：先取達標項目最多的，再取最便宜的，其餘只計數。
function purchaseSources(listings,start,goals,need,rates,now,perKind=2){
 const {rows,skipped}=purchaseCandidates(listings,start,goals,need,rates,now,Infinity)
 const sources=[]
 for(const [kind] of PURCHASE_KINDS){
  const group=rows.filter(row=>purchaseKind(row.item,goals,need)===kind)
  const cheapest=[...group].sort((a,b)=>a.price-b.price)
  const picked=[...new Set([group[0],...cheapest,...group].filter(Boolean))].slice(0,perKind)
  skipped.limited+=group.length-picked.length
  sources.push(...picked.map(row=>({...row,kind})))
 }
 return {sources,skipped}
}
// 成品售價：只採用符合全部目標的同類掛單，沿用賣家去重、時效與樣本下限。成品尚未做出，掛單之間的差異只列出，不推算差價。
function finishedValuation(listings,start,goals,need,rates,now,discount=1){
 const group=usableListings(listings.filter(({item})=>marketBaseKey(item.base)===marketBaseKey(start.base)&&!item.block&&!item.corrupted&&!item.sanctified&&
  !item.mods.some(m=>m.failedReveal||m.forgemark)&&achieved(item,goals,need)),rates,now)
 const differences=group.rows.slice(1).flatMap(row=>Object.values(listingDifference(row.item,group.rows[0].item,goals)).flatMap(set=>[...set]))
 return {...valueRows(group,discount),differences:[...new Set(differences)]}
}

// 盈虧以達標後售出計算。outlay 為已付出的購入或投入金額，finishing 為達標後才支付的固定費用。
// 失敗品依方案內的估價回收，未估價以零計。保留原裝備時，未達標即停止且沒有售價收入。
// 結果不含售價，售價改變時以 priceProfit 重新計價，不必重跑搜尋。
function repairProfit(policy,divine,{outlay=0,finishing=0}={}){
 if(!policy?.p||!(divine>0&&Number.isFinite(divine)))return {reason:'缺少做裝方案或神聖石匯率'}
 const sales=new Map((policy.terminals||[]).map(t=>[t.to,t.estimate??0]))
 const gross=repairRoundCosts(policy)
 if(!gross)return {reason:'做裝結果展開超過計算範圍，無法估計盈虧'}
 const net=[...sales.values()].some(v=>v>0)?repairRoundCosts(policy,to=>sales.get(to)):gross
 const mean=costs=>[...costs.success,...costs.failure].reduce((sum,[cost,p])=>sum+cost*p,0)/(policy.keep?1:policy.p)
 const win=policy.keep?policy.p:1,fixed=outlay+finishing
 const invested=outlay+finishing*win+mean(gross),cost=outlay+finishing*win+mean(net)
 const spread={p:policy.p,keep:!!policy.keep,costs:net,fixed,outlay,divine},model=profitSpread(spread)
 const amount=q=>{const value=model.reason?null:model.quantile(q);return value==null?null:value*divine+fixed}
 return {win,invested,cost,recovered:invested-cost,breakEven:cost/win,quantiles:[.5,.9,.95].map(amount),
  spreadReason:model.reason,samples:model.samples,spread}
}
const profitSpreads=new WeakMap()
function profitSpread(spread){
 if(!profitSpreads.has(spread))profitSpreads.set(spread,repairCostDistribution(spread,spread.costs,spread.divine))
 return profitSpreads.get(spread)
}
function purchaseProfit(price){
 return {win:1,invested:price,cost:price,recovered:0,breakEven:price,quantiles:[price,price,price]}
}
// 售價不足以支付總支出的機率；也用來求自製支出超過某個價格的機率。
function lossProbability(report,price){
 const {spread}=report
 if(!spread)return report.cost>price+1e-9?1:0
 const model=profitSpread(spread)
 if(model.reason)return null
 // 達標且支出不超過售價，或失敗但已回收全部支出，才不算虧損。
 const recouped=spread.keep?spread.costs.failure.reduce((sum,[spent,p])=>sum+(spread.outlay+spent<=1e-9?p:0),0):0
 return Math.min(1,Math.max(0,1-recouped-model.chance(price-spread.fixed)))
}
function priceProfit(report,salePrice){
 if(salePrice==null)return {...report,salePrice:null,profit:null,roi:null,loss:null}
 const profit=report.win*salePrice-report.cost
 return {...report,salePrice,profit,roi:report.invested>0?profit/report.invested:null,loss:lossProbability(report,salePrice)}
}

// 各來源獨立計算：買這一種、失敗就再買同一種，直到達標。
// 最低總成本的來源與允許換買別種時相同，因為最便宜的來源不會改買較貴的。
function comparePurchases({goals,need,prices,divine,sources,instill=null,sale:valuer=null,limit=800,progress=null,maxOperations=Infinity}){
 const missing=new Set()
 const saleFor=graph=>s=>s<0||!valuer?0:valuer(graph.states[s].item)??0
 const evaluate=(source,graph,priced)=>{
  const sale=priced?saleFor(graph):()=>0
  const search=exploreRepair(graph,goals,{fee:source.price,limit,sale})
  if(!search||search.degenerate||search.upper==null)return {degenerate:!!search?.degenerate}
  const salvage={}
  if(priced)graph.states.forEach((state,s)=>{const value=sale(s);if(value>0)salvage[repairSalvageKey(graph,s)]=value})
  // 步數較長的方案期望支出較低時才採用。
  let policy=null
  for(const horizon of [9,15,24]){
   const next=solveRepair(graph,source.price,0,horizon,salvage)
   if(!next||policy&&next.expected>=policy.expected*.999)break
   policy=next
  }
  return policy?{search,policy}:{degenerate:priced&&Object.keys(salvage).length>0}
 }
 // 先算成品，再由便宜的來源開始。購入價已不低於目前最低總成本者，不可能更划算，略過耗時的搜尋。
 let cheapest=Infinity
 const ordered=[...sources].sort((a,b)=>Number(!!b.finished)-Number(!!a.finished)||a.price-b.price)
 const rows=ordered.map((source,index)=>{
  progress?.('正在計算取得方式 '+(index+1)+' / '+sources.length+'…')
  const row=assess(source)
  if(!row.failed&&!row.dominated)cheapest=Math.min(cheapest,row.total)
  return row
 })
 function assess(source){
  const finishing=instill&&!(instill.goals||[instill.goal]).every(g=>matches(source.item,g))?instill.cost:0
  if(source.finished){
   const total=source.price+finishing
   return {...source,finishing,craft:0,total,estimate:total,converged:true,report:purchaseProfit(total)}
  }
  if(source.price+finishing>=cheapest)return {...source,finishing,dominated:true,atLeast:source.price+finishing}
  const graph=genericRepairGraph(source.item,goals,need,prices,REPAIR_STATE_CAP,[],true)
  if(!graph)return {...source,failed:true}
  let result=evaluate(source,graph,true),saleIgnored=false
  // 失敗品估價高到可反覆轉售獲利時沒有有限解，改以零回收計算。
  if(!result.policy&&result.degenerate){result=evaluate(source,graph,false);saleIgnored=true}
  for(const name of graph.missing)missing.add(name)
  if(!result.policy)return {...source,failed:true}
  if(result.policy.operations>maxOperations)return {...source,failed:true,operations:result.policy.operations,reason:tooManyOperations(result.policy.operations,maxOperations)}
  const {search,policy}=result,report=repairProfit(policy,divine,{outlay:source.price,finishing})
  if(report.reason)return {...source,failed:true,reason:report.reason}
  const total=report.cost
  return {...source,finishing,saleIgnored,craft:total-source.price-finishing,total,swaps:policy.swaps,chance:policy.p,
   action:policy.layers[policy.horizon][0].a.items,
   estimate:Math.min(total,source.price+search.estimate+finishing),
   converged:search.converged&&total<=(source.price+search.upper+finishing)*1.01,report}
 }
 const open=rows.filter(row=>!row.failed&&!row.dominated).sort((a,b)=>a.total-b.total),best=open[0]||null
 const finished=open.find(row=>row.finished)||null
 // 自製實際支出超過直接購買成品的機率。
 for(const row of open)if(finished&&!row.finished)row.overFinished=lossProbability(row.report,finished.total)
 // 其他來源的估計最低成本仍可能低於最佳方案時，不下明確結論。
 const close=best?open.slice(1).filter(row=>row.estimate<best.total-1e-9||row.total<=best.total+1e-9):[]
 return {rows:[...open,...rows.filter(row=>row.dominated),...rows.filter(row=>row.failed)],best:best?.id??null,close:close.map(row=>row.id),missing:[...missing]}
}
