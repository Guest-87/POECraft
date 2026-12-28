'use strict'

let routeCandidates=[]
let selectedRoute=0
let routeExclusions=[]
let routeTruncated=false
let routeRebuild=null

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
 routeCandidates=[];selectedRoute=0;routeExclusions=[];routeTruncated=false;routeRebuild=null
 const box=$('routeSteps')
 box.replaceChildren()
 if(plannerMode==='route'&&historyItems.length){
  box.innerHTML='<p class="route-hint">新增目標詞綴、設定預算及通貨行情後，按「產生製作路線」。</p>'+routeItemCard(current(),'起始裝備')
 }
}

function routeMetric(value){return Number.isFinite(value)?pct(value):'未能估計'}
function routeCost(value){return Number.isFinite(value)?money(value):'未能估算完整期望'}

function routeMaterial(name){
 const coin=coins.findIndex(c=>name===c||name==='高階'+c||name==='完美'+c)
 return '<span class="route-material">'+(coin>=0?orbIcon(coin):'<span class="route-material-dot" aria-hidden="true">◈</span>')+esc(name)+'</span>'
}

function routeStepTitle(step){return (step.label||step.title).split('；')[0]}

function routeAttempts(path,expected){
 let reach=1
 const stages=path.map(step=>{
  const loop=step.recovery!=null?(1-step.p)*(step.recoverP??1):0
  const exit=1-loop
  const visits=reach/exit
  reach*=step.p/exit
  return visits
 })
 return stages.map(visits=>Number.isFinite(expected)&&reach>0?visits/reach:null)
}

function routeStepCard(step,index,overallAttempts){
 const localLoop=step.recovery!=null?(1-step.p)*(step.recoverP??1):0
 const average=1/(1-localLoop)
 const materials=step.items||[]
 const details=(step.label||step.title).split('；').slice(1)
 const failure=step.p>=1?'此步預估必定命中。':step.recovery!=null?
  '未命中時，依下方補救條件還原後重試。'+((step.recoverP??1)<1?'還原成功率 '+pct(step.recoverP)+'；未還原則'+(routeRebuild!=null?'換底重建。':'停損。'):''):
  routeRebuild!=null?'未命中時換底重建起始裝備，重建費 '+money(routeRebuild)+'。':'未命中時停止本輪。'
 return '<article class="route-step" data-route-index="'+index+'"><div class="route-step-title"><span class="route-number">'+(index+1)+'</span><h3>'+esc(routeStepTitle(step))+'</h3></div>'+
  '<div class="route-materials">'+materials.map(routeMaterial).join('<span class="route-plus">＋</span>')+'</div>'+
  '<div class="route-step-metrics"><span>單次材料費 <b>'+money(step.cost)+'</b></span><span>命中率 <b>'+pct(step.p)+'</b></span><span>到達本步後平均 <b>'+num(average)+' 次</b></span>'+(overallAttempts==null?'':'<span>達標流程平均 <b>'+num(overallAttempts)+' 次</b></span>')+'</div>'+
  routeComparison(step.before,step.after,'操作前','命中後代表狀態')+
  '<div class="route-failure"><b>失敗處理</b><p>'+esc(failure)+'</p>'+details.map(text=>'<p>'+esc(text)+'</p>').join('')+
  (step.reroll?'<p>首次揭露命中 '+pct(step.reroll.firstP)+'，失敗才消耗重骰費 '+money(step.reroll.cost)+'。</p>':'')+
  (step.recovery!=null?'<p>每次補救材料費 '+money(step.recovery)+'。</p>':'')+'</div></article>'
}

function renderRoutePlan(){
 const box=$('routeSteps'),chosen=routeCandidates[selectedRoute]
 if(!chosen)return
 const path=chosen.path,first=path[0].before,last=path.at(-1).after
 const attempts=routeAttempts(path,chosen.expected)
 const choices=routeCandidates.map((route,index)=>{
  const empirical=route.path.some(step=>step.empirical)
  return '<button class="route-choice'+(index===selectedRoute?' active':'')+'" data-route-choice="'+index+'" aria-pressed="'+(index===selectedRoute)+'"><b>方案 '+(index+1)+' · '+(empirical?'經驗估計':'已建模')+'</b><small>'+esc(routeStepTitle(route.path[0]))+' · '+route.path.length+' 步</small><span>期望 '+esc(routeCost(route.expected))+'　預算內 '+routeMetric(route.within)+'</span></button>'
 }).join('')
 box.innerHTML='<div class="route-choices">'+choices+'</div><div class="route-heading"><h3>整體路線</h3><small>'+esc(goals.length+' 項目標中至少達成 '+need+' 項')+'</small></div>'+
  '<div class="route-sequence">'+path.map((step,index)=>'<button data-route-jump="'+index+'"><span class="route-number">'+(index+1)+'</span><b>'+esc(routeStepTitle(step))+'</b><small>'+esc(step.items.join('、'))+(attempts[index]==null?'':' · 平均 '+num(attempts[index])+' 次')+'</small></button>').join('')+'</div>'+
  routeComparison(first,last,'起始裝備','代表達標裝備')+
  '<div class="route-overall"><div><small>期望總成本</small><b>'+esc(routeCost(chosen.expected))+'</b></div><div><small>預算內達標率</small><b>'+routeMetric(chosen.within)+'</b></div><div><small>首次流程平均支出</small><b>'+money(chosen.spent)+'</b></div><div><small>首次流程命中率</small><b>'+pct(chosen.p)+'</b></div></div>'+
  '<div class="route-heading"><h3>製作步驟</h3><button id="openRouteSimulator">前往步驟模擬</button></div>'+
  path.map((step,index)=>routeStepCard(step,index,attempts[index])).join('')+
  '<p class="route-hint">最多四個指定命中步驟。裝備變化為符合條件的代表狀態，深淵及重鑄等經驗估計獨立標示。'+(routeTruncated?'候選搜尋已達上限。':'')+'</p>'+
  (routeExclusions.length?'<p class="warn">以下缺價工藝未納入比較：'+esc(routeExclusions.join('、'))+'</p>':'')
}

function showRoutePlan(){
 resetRouteView()
 const i=current(),box=$('routeSteps')
 if(i.block||i.fractureHit===false){box.innerHTML='<p class="warn">'+esc(i.block||'破裂未命中，請先處理裝備。')+'</p>';return}
 if(!goals.length||!(budget>0)){box.innerHTML='<p class="warn">請先新增目標詞綴並設定預算。</p>'+routeItemCard(i,'起始裝備');return}
 if(achieved(i,goals,need)){box.innerHTML='<p class="ok">目前裝備已符合目標。</p>'+routeItemCard(i,'已達標裝備');return}
 const input=$('rebuild')
 routeRebuild=!restart||locked.length?null:i.rarity===0?0:input.value&&input.validity.valid?+input.value:null
 const priceMap=Object.fromEntries(names.map((name,n)=>[name,prices[n]]))
 const result=mixedSearch(i,goals,need,locked,priceMap,budget,routeRebuild)
 routeExclusions=result.missing;routeTruncated=result.truncated
 for(const empirical of [false,true]){
  const candidates=result.paths.filter(r=>r.path.some(s=>s.empirical)===empirical)
  if(preference===2)candidates.sort((a,b)=>(b.within??-1)-(a.within??-1))
  if(preference===1)candidates.sort((a,b)=>b.p-a.p)
  routeCandidates.push(...candidates.slice(0,3))
 }
 if(!routeCandidates.length){
  box.innerHTML='<p class="warn">在目前預算及搜尋範圍內，沒有完整且已計價的製作路線。</p>'+routeItemCard(i,'起始裝備')+
   (routeExclusions.length?'<p>缺少行情：'+esc(routeExclusions.join('、'))+'</p>':'')+(routeTruncated?'<p>候選搜尋已達上限。</p>':'')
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
