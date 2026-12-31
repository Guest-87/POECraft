'use strict'
// 比較「繼續補救目前裝備」與「出售後換購」。兩邊使用相同目標、保留條件與行情。
// 取得來源 j 的期望總成本 = 購入價 + 從該狀態繼續製作的期望成本，失敗時可改用最便宜的來源重來。
// 若失敗品估價高到可以反覆轉售獲利，期望成本沒有下限，改以失敗品零回收計算並標示。
function compareSwap(input){
 const result=compareSwapWith(input)
 if(!input.sale||!result.degenerate)return result
 const plain=compareSwapWith({...input,sale:()=>0})
 return {...plain,saleIgnored:true}
}
// 這一步的結果分布：直接達標、多一個目標、失去一個目標。
function stepOdds(graph,action,goals){
 if(!action)return null
 const hits=item=>goals.filter(g=>matches(item,g)).length,now=hits(graph.states[0].item),odds={done:0,gain:0,lose:0}
 for(const [to,p] of action.edges){
  if(to===-2)odds.done+=p
  else if(to>=0){const next=hits(graph.states[to].item);if(next>now)odds.gain+=p;else if(next<now)odds.lose+=p}
 }
 return odds
}
const tooManyOperations=(count,limit)=>'平均需要 '+Math.round(count).toLocaleString('zh-TW')+' 次操作，超過上限 '+limit.toLocaleString('zh-TW')+' 次'
function compareSwapWith({item,goals,need,locked=[],prices,sources,currentSale=null,instill=null,sale=()=>0,limit=800,progress=null,maxOperations=Infinity}){
 const inherit=source=>locked.map(m=>source.mods.find(other=>other.key===m.key&&other.value>=m.value)).filter(Boolean)
 const saleFor=graph=>s=>s<0||!sale?0:sale(graph.states[s].item)??0
 const rows=[],missing=new Set()
 let restart=Infinity,degenerate=false
 sources.forEach((source,index)=>{
  if(degenerate)return
  progress?.('正在計算換購候選 '+(index+1)+' / '+sources.length+'…')
  if(source.finished){
   rows.push({...source,craft:0,total:source.price,estimate:source.price,chance:1,converged:true});restart=Math.min(restart,source.price);return
  }
  const graph=genericRepairGraph(source.item,goals,need,prices,REPAIR_STATE_CAP,inherit(source.item),true)
  if(!graph)return
  const solo=exploreRepair(graph,goals,{fee:source.price,limit,sale:saleFor(graph)})
  if(solo?.degenerate)degenerate=true
  for(const name of graph.missing)missing.add(name)
  if(solo?.upper==null||!(solo.chance>0)){rows.push({...source,failed:true});return}
  const operations=solo.operations/solo.chance
  if(operations>maxOperations){rows.push({...source,failed:true,operations,reason:tooManyOperations(operations,maxOperations)});return}
  rows.push({...source,graph,solo,operations,chance:solo.chance,converged:solo.converged})
  restart=Math.min(restart,source.price+solo.upper)
 })
 if(degenerate)return {degenerate}
 // 失敗後可換成別的來源，重算到各來源共用同一個最低重來成本。
 const open=rows.filter(row=>row.graph)
 for(let k=0;k<20&&Number.isFinite(restart)&&restart>0;k++){
  let next=Infinity
  for(const row of rows){
   if(row.failed)continue
   if(row.graph){
    const solved=repairValues(row.graph,restart,{sale:saleFor(row.graph)})
    row.craft=solved.value[0];row.chance=solved.chance[0];row.total=row.price+row.craft
    row.action=solved.choice[0]?.items
    // 尚未展開部分的估計差額沿用單一來源的結果。
    row.estimate=Math.max(0,row.total-Math.max(0,row.solo.upper-row.solo.estimate))
   }
   next=Math.min(next,row.total)
  }
  const settled=Math.abs(next-restart)<=1e-7*Math.max(1,restart)
  restart=Math.min(restart,next)
  if(settled)break
 }
 if(Number.isFinite(restart)&&restart<=0)return {degenerate:true}
 const sourceRows=rows.map(({graph,solo,...row})=>row).sort((a,b)=>(a.failed?1:0)-(b.failed?1:0)||a.total-b.total)
 const best=sourceRows.find(row=>!row.failed)||null
 // 滴注在詞綴達標後做一次。目前裝備已滴注時，只有換購需要再付這筆費用。
 const finishing=instill?.cost||0,exit=restart+(instill?.done?finishing:0)
 progress?.('正在計算補救目前裝備…')
 let repair=null,repairReason=null,repairCostlier=false
 const graph=genericRepairGraph(item,goals,need,prices,REPAIR_STATE_CAP,locked,true)
 if(graph&&best){
  const search=exploreRepair(graph,goals,{exit,limit:1000,sale:saleFor(graph)})
  for(const name of graph.missing)missing.add(name)
  // 補救失敗後改用最便宜的來源重來，次數一併計入。
  const operations=search?search.operations+(1-search.chance)*(best.operations||0):0
  if(operations>maxOperations)repairReason=tooManyOperations(operations,maxOperations)
  else if(search?.upper!=null&&search.chance>1e-12)repair={cost:search.upper+(instill?.done?0:finishing),estimate:search.estimate+(instill?.done?0:finishing),chance:search.chance,
   converged:search.converged,action:search.action?.items||[],note:search.action?.note,outline:search.outline,odds:stepOdds(graph,search.action,goals),expanded:search.expanded}
  else if(search&&!search.degenerate){
   // 換購很便宜時，最佳策略是一步都不做；這和找不到方法不同，以極高的放棄成本確認是否有路可走。
   repairCostlier=repairValues(graph,1e6*Math.max(1,exit)).chance[0]>1e-12
   repairReason=repairCostlier?'做得到，但比直接換購貴':'在搜尋上限內沒有能達標的已報價方法'
  }
 }
 return {repair,repairReason,repairCostlier,best,sources:sourceRows,degenerate,restart:best?restart+finishing:null,missing:[...missing],...swapDecision(repair,best&&{...best,estimate:best.estimate+finishing},restart+finishing,currentSale)}
}

// 只有兩邊的成本區間不重疊時才給明確建議。未知售價以零計算換購成本，屬保守值。
function swapDecision(repair,best,restart,currentSale){
 if(!best)return {verdict:'noSource',swapCost:null}
 const credit=currentSale??0,swapCost=restart-credit
 if(!repair)return {verdict:'swap',reason:'noRepair',swapCost,saleKnown:currentSale!=null}
 const swapLow=best.estimate-credit,difference=repair.cost-swapCost
 const verdict=swapCost<repair.estimate-1e-9?'swap':repair.cost<swapLow-1e-9?'repair':'close'
 return {verdict,swapCost,difference,saleKnown:currentSale!=null,leaning:difference>0?'swap':'repair',
  // 售價達到此金額時，換購與補救成本相同。
  breakEvenSale:Math.max(0,restart-repair.cost),
  exceedsPurchase:repair.cost>best.price}
}
