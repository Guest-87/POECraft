'use strict'

let routeCandidates=[]
let selectedRoute=0
let routeExclusions=[]
let routeTruncated=false
let routeRebuild=null
let routeContext=null

function routeItemCard(item,title,comparison=null){
 const families=allFamilies(item)
 const slots=['prefix','suffix']
 const list=slots.map(side=>{
  const mods=item.mods.filter(m=>m.side===side)
  return '<div class="route-affixes"><h4>'+sideName[side]+' <small>'+mods.length+'</small></h4>'+(mods.map(mod=>{
   const family=families.find(f=>f.key===mod.key)
   const goal=goals.find(g=>g.key===mod.key)
   const text=mod.text||(goal?(family?.title||goal.title)+(goal.min>0?' ≥ '+goal.min:''):(family?.title||mod.title||mod.key||'暫用詞'))
   const rank=mod.text?modTierLabel(mod,item):goal?(mod.fractured?'破裂 · ':mod.desecrated?'褻瀆 · ':'')+(goal.tier?'T'+goal.tier+' 以上':'目標'):'暫用詞'
   const changed=comparison&&!comparison.mods.includes(mod)
   return '<div class="route-affix '+side+(changed?' route-changed':'')+'"><em>'+esc(rank)+'</em><span>'+esc(text)+'</span></div>'
  }).join('')||'<p>尚無詞綴</p>')+'</div>'
 }).join('')
 return '<div class="route-item"><div class="route-item-head">'+(baseMap[item.base]?bootIcon(item.base):'')+'<div><small>'+esc(title)+'</small><b>'+esc(item.base)+'</b><small>'+esc(rarities[item.rarity]||'未知')+' · 物品等級 '+item.level+'</small></div></div>'+list+'</div>'
}

function routeComparison(before,after,beforeTitle,afterTitle){
 return '<div class="route-comparison">'+routeItemCard(before,beforeTitle)+'<span class="route-arrow" aria-hidden="true">→</span>'+routeItemCard(after,afterTitle,before)+'</div>'
}

function resetRouteView(){
 routeCandidates=[];selectedRoute=0;routeExclusions=[];routeTruncated=false;routeRebuild=null;routeContext=null
 const box=$('routeSteps')
 box.replaceChildren()
 if(plannerMode==='route'&&historyItems.length){
  box.innerHTML='<p class="route-hint">新增目標詞綴後，按「產生製作路線」。關閉通貨預算時，即使缺少行情也可規劃。</p>'+routeItemCard(current(),'起始裝備')
 }
}

function routeMetric(value){return Number.isFinite(value)?pct(value):'未能估計'}
function routeCost(route){
 const usage=route.usage||routeQuantities(route.path,routeRebuild)
 if(!usage.complete)return null
 return formatDivineCost(usageDivineCost(usage.totals,usage.rebuilds,routeContext.rebuildD))
}

function routeMaterial(name){
 const coin=coins.findIndex(c=>name===c||name==='高階'+c||name==='完美'+c)
 const price=materialPrice(name)
 return '<span class="route-material">'+(coin>=0?orbIcon(coin):'<span class="route-material-dot" aria-hidden="true">◈</span>')+esc(name)+(price?'<small>'+esc(price)+'/顆</small>':'')+'</span>'
}

function routeStepTitle(step){return (step.label||step.title).split('；')[0]}

function routeUsageList(usage){
 return '<div class="route-usage">'+usage.map(([name,count])=>{
  const price=materialPrice(name),cost=formatDivineCost(usageDivineCost([[name,count]]))
  return '<div><span>'+esc(name)+(price?' <small>'+esc(price)+'/顆</small>':'')+'</span><b>× '+formatQuantity(count)+'</b>'+(cost?'<small>≈ '+esc(cost)+'</small>':'')+'</div>'
 }).join('')+'</div>'
}

function routeStepCard(step,index,quantities,complete){
 const localLoop=step.recovery!=null?(1-step.p)*(step.recoverP??1):0
 const average=1/(1-localLoop)
 const materials=step.items||[]
 const details=(step.label||step.title).split('；').slice(1)
 const failure=step.p>=1?'此步預估必定命中。':step.recovery!=null?
  '未命中時，依下方補救條件還原後重試。'+((step.recoverP??1)<1?'還原成功率 '+pct(step.recoverP)+'；未還原則'+(routeRebuild!=null?'換底重建。':'停損。'):''):
  routeRebuild!=null?'未命中時換底重建起始裝備。':'未命中時停止本輪。'
 const initialCost=formatDivineCost(itemListCost(materials))
 const echoCost=step.reroll?formatDivineCost(itemListCost(step.reroll.items||[echo])):null
 const recoveryCost=step.recovery!=null?formatDivineCost(itemListCost(step.recoveryItems||[])):null
 return '<article class="route-step" data-route-index="'+index+'"><div class="route-step-title"><span class="route-number">'+(index+1)+'</span><h3>'+esc(routeStepTitle(step))+'</h3></div>'+
  '<div class="route-materials">'+materials.map(routeMaterial).join('<span class="route-plus">＋</span>')+'</div>'+
  '<div class="route-step-metrics">'+(initialCost?'<span>單次材料費 <b>'+esc(initialCost)+'</b></span>':'')+'<span>命中率 <b>'+pct(step.p)+'</b></span><span>到達本步後平均 <b>'+formatQuantity(average)+' 次</b></span><span>'+(complete?'達標流程':'每輪')+'平均 <b>'+formatQuantity(quantities.attempts)+' 次</b></span><span>原地補救重試 <b>'+formatQuantity(quantities.retries)+' 次</b></span></div>'+
  '<h4>預估通貨用量</h4>'+routeUsageList(quantities.usage)+
  routeComparison(step.before,step.after,'操作前','命中後代表狀態')+
  '<div class="route-failure"><b>失敗處理</b><p>'+esc(failure)+'</p>'+details.map(text=>'<p>'+esc(text)+'</p>').join('')+
  (step.reroll?'<p>首次揭露命中 '+pct(step.reroll.firstP)+'，失敗才消耗重骰'+(echoCost?'（'+esc(echoCost)+'）':'')+'。</p>':'')+
  (recoveryCost&&step.recoveryItems?.length?'<p>每次補救材料費 '+esc(recoveryCost)+'。</p>':'')+'</div></article>'
}

function renderRoutePlan(){
 const box=$('routeSteps'),chosen=routeCandidates[selectedRoute]
 if(!chosen)return
 const path=chosen.path,first=path[0].before,last=path.at(-1).after
 const usage=chosen.usage,cost=routeCost(chosen)
 const choices=routeCandidates.map((route,index)=>{
  const empirical=route.path.some(step=>step.empirical)
  const amount=routeCost(route),quantity=route.usage.totals.reduce((sum,[,count])=>sum+count,0)
  return '<button class="route-choice'+(index===selectedRoute?' active':'')+'" data-route-choice="'+index+'" aria-pressed="'+(index===selectedRoute)+'"><b>方案 '+(index+1)+' · '+(empirical?'經驗估計':'已建模')+' · '+esc(route.basis)+'</b><small>'+esc(routeStepTitle(route.path[0]))+' · '+route.path.length+' 步</small><span>'+(amount?'期望 '+esc(amount):'預估用量 '+formatQuantity(quantity)+' 顆')+(routeContext.enabled?'　預算內 '+routeMetric(route.within):'')+'</span></button>'
 }).join('')
 box.innerHTML='<div class="route-choices">'+choices+'</div><div class="route-heading"><h3>整體路線</h3><small>'+esc(goals.length+' 項目標中至少達成 '+need+' 項')+'</small></div>'+
  '<div class="route-sequence">'+path.map((step,index)=>'<button data-route-jump="'+index+'"><span class="route-number">'+(index+1)+'</span><b>'+esc(routeStepTitle(step))+'</b><small>'+esc(step.items.map(materialLabel).join('、'))+' · 平均 '+formatQuantity(usage.steps[index].attempts)+' 次</small></button>').join('')+'</div>'+
  routeComparison(first,last,'起始裝備','代表達標裝備')+
  '<div class="route-overall">'+(cost?'<div><small>期望總成本</small><b>'+esc(cost)+'</b></div>':'')+(routeContext.enabled?'<div><small>預算內達標率</small><b>'+routeMetric(chosen.within)+'</b></div>':'')+'<div><small>'+(usage.complete?'預估換底重建次數':'單輪最終達標率')+'</small><b>'+(usage.complete?formatQuantity(usage.rebuilds)+' 次':pct(usage.reach))+'</b></div><div><small>首次流程命中率</small><b>'+pct(chosen.p)+'</b></div></div>'+
  '<h3>'+(usage.complete?'達標流程':'單輪')+'預估通貨總用量</h3>'+routeUsageList(usage.totals)+
  '<div class="route-heading"><h3>製作步驟</h3><button id="openRouteSimulator">前往步驟模擬</button></div>'+
  path.map((step,index)=>routeStepCard(step,index,usage.steps[index],usage.complete)).join('')+
  '<p class="route-hint">依裝備狀態搜尋，未限制成功步驟數。裝備變化為代表狀態，深淵及重鑄等經驗估計獨立標示。'+(routeTruncated?'部分候選達到狀態搜尋或預算驗算上限，結果為已比較路線。':'')+(!routeContext.priced?'未啟用價格限制，依期望材料數量比較；已知價格另列 D 等值。':'')+(routeContext.canRestart&&routeContext.rebuildD==null?'換底重建材料費未提供，未列入金額。':'')+'</p>'+
  (routeContext.enabled&&routeExclusions.length?'<p class="warn">以下缺價工藝未納入比較：'+esc(routeExclusions.join('、'))+'</p>':'')
}

function showRoutePlan(){
 resetRouteView()
 const i=current(),box=$('routeSteps')
 if(i.block||i.fractureHit===false){box.innerHTML='<p class="warn">'+esc(i.block||'破裂未命中，請先處理裝備。')+'</p>';return}
 const context=planningContext()
 if(!goals.length||context.limit==null){box.innerHTML='<p class="warn">'+(!goals.length?'請先新增目標詞綴。':'預算開關已開啟，請設定預算及所選通貨匯率。')+'</p>'+routeItemCard(i,'起始裝備');return}
 if(achieved(i,goals,need)){box.innerHTML='<p class="ok">目前裝備已符合目標。</p>'+routeItemCard(i,'已達標裝備');return}
 routeContext=context;routeRebuild=context.rebuild
 const result=mixedSearch(i,goals,need,locked,context.priceMap,context.limit,routeRebuild)
 routeExclusions=result.missing;routeTruncated=result.truncated
 const signature=route=>route.path.map(step=>step.title).join('|')
 function select(paths,rebuild,basis){
  for(const empirical of [false,true]){
   const candidates=paths.filter(r=>r.path.some(s=>s.empirical)===empirical)
   if(context.preference===2)candidates.sort((a,b)=>(b.within??-1)-(a.within??-1))
   if(context.preference===1)candidates.sort((a,b)=>b.reach-a.reach||b.p-a.p)
   for(const route of candidates.slice(0,3))if(!routeCandidates.some(old=>signature(old)===signature(route)))
    routeCandidates.push({...route,basis,usage:routeQuantities(route.path,rebuild)})
  }
 }
 // 關閉預算時，完整報價路線與不依賴行情的路線皆保留，未知價格不阻斷規劃。
 if(!context.enabled&&!context.priced&&prices[6]>0&&(!context.canRestart||context.rebuildActual!=null)){
  const known=mixedSearch(i,goals,need,locked,context.actual,Infinity,context.rebuildActual)
  routeTruncated||=known.truncated
  select(known.paths.filter(r=>r.expected!=null),context.rebuildActual,'已報價成本')
 }
 select(result.paths,routeRebuild,context.priced?'成本優先':'用量優先')
 if(!routeCandidates.length){
  box.innerHTML='<p class="warn">目前搜尋未找到能達成全部指定目標的路線。</p>'+routeItemCard(i,'起始裝備')+
   (context.enabled&&routeExclusions.length?'<p>缺少行情：'+esc(routeExclusions.join('、'))+'</p>':'')+(routeTruncated?'<p>候選狀態搜尋已達上限。</p>':'')
  return
 }
 renderRoutePlan()
}

$('routeSteps').onclick=safe(e=>{
 const choice=e.target.closest('[data-route-choice]'),jump=e.target.closest('[data-route-jump]')
 if(choice){selectedRoute=Number(choice.dataset.routeChoice);renderRoutePlan()}
 else if(jump)$('routeSteps').querySelector('[data-route-index="'+jump.dataset.routeJump+'"]').scrollIntoView({block:'start',behavior:'smooth'})
 else if(e.target.closest('#openRouteSimulator')){tab('steps');$('calc').click()}
})
