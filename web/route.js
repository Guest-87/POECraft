'use strict'

let routeCandidates=[]
let selectedRoute=0
let routeExclusions=[]
let routeTruncated=false
let routeMissing=[]
let routeRebuild=null
let routeContext=null
let routeImpractical=null
let routeSockets=[]

const filledSockets=item=>(socketSlots(item)||[]).filter(Boolean).map(slot=>slot.name)
const stepNotesHtml=(items,label)=>stepNotes(items,label).map(note=>'<p'+(note.warn?' class="warn"':'')+'>'+esc(note.text)+'</p>').join('')
function routeItemCard(item,title,comparison=null){
 const families=goalFamilies(item)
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
 const quality=qualityState(item),qualityText=quality.amount?' · 品質 '+quality.amount+'%'+(quality.tag?'（'+(catalystTypes.find(c=>c.tag===quality.tag)?.label||quality.tag)+'）':''):''
 return '<div class="route-item"><div class="route-item-head">'+(baseMap[item.base]?bootIcon(item.base):'')+'<div><small>'+esc(title)+'</small><b>'+esc(item.base)+'</b><small>'+esc(rarities[item.rarity]||'未知')+' · 物品等級 '+item.level+esc(qualityText)+(item.sanctified?' · 已聖化':'')+'</small></div></div>'+list+(filledSockets(item).length?'<p>鑲嵌　'+esc(filledSockets(item).join('、'))+'</p>':'')+(instillsOf(item).length?'<p>滴注　'+esc(instillsOf(item).join('、'))+'</p>':'')+'</div>'
}

function routeComparison(before,after,beforeTitle,afterTitle){
 return '<div class="route-comparison">'+routeItemCard(before,beforeTitle)+'<span class="route-arrow" aria-hidden="true">→</span>'+routeItemCard(after,afterTitle,before)+'</div>'
}

function resetRepair(){
 $('repairResults').replaceChildren()
 $('repairResults').onclick=null
 $('repairResults').onchange=null
 $('repairResults').oninput=null
}
function resetRouteView(){
 routeCandidates=[];selectedRoute=0;routeExclusions=[];routeTruncated=false;routeRebuild=null;routeContext=null;routeImpractical=null;routeSockets=[]
 const box=$('routeSteps')
 box.replaceChildren();$('routeItem').replaceChildren()
 if(plannerMode==='route'&&historyItems.length){
  // 起始裝備固定在頁面最上方，結果只留在按鈕下方。
  $('routeItem').innerHTML=routeItemCard(current(),'起始裝備')+(locked.length?'<p class="route-hint" data-keep-note>'+esc(keepNote)+'</p>':'')
  box.innerHTML='<p class="route-hint">新增目標詞綴後，按「產生製作路線」。關閉通貨預算時，即使缺少行情也可規劃。</p>'
 }
}

const comboText=label=>label?'<p class="route-hint">以詞綴組合規劃：'+esc(label)+'。只列出機會較高的組合，且以各階最低數值計算，其他搭配或高骰也可能達標，因此成本偏高估。</p>':''
function routeImpracticalText(){
 return routeImpractical.count+' 條路線平均至少需要 '+formatQuantity(Math.round(routeImpractical.least))+' 次操作，超過上限 '+formatQuantity(routeContext.maxOperations)+' 次，未列入建議。'
}
// 鑲符文會多出一批詞綴，稀釋原本的目標，因此一律列出兩種做法的差別。
function socketComparisonHtml(){
 const amount=row=>value=>row.money?divineMoney(value)||'未計價':formatQuantity(value)+' 顆通貨'
 return routeSockets.map(row=>{
  const show=amount(row)
  const text=!row.needed?'鑲「'+row.name+'」會多出 '+row.tiers+' 階'+row.label+'詞綴，稀釋你的目標：期望成本由 '+show(row.best)+' 變成 '+show(row.first)+'，還沒算符文本身。目標沒有'+row.label+'詞綴，建議不要鑲。'
   :'「'+row.name+'」'+(row.at===0?'一開始就鑲最划算，期望成本 '+show(row.best)+'。':row.at>0?'建議在第 '+(row.at+1)+' 步鑲，期望成本 '+show(row.best)+'；一開始就鑲約 '+show(row.first)+'。':'不鑲的路線較便宜，期望成本 '+show(row.best)+'；鑲了約 '+show(row.first)+'。')
  return '<p class="route-hint" data-socket-compare>'+esc(text)+'符文詞綴查無權重，以平均機率估計。</p>'
 }).join('')
}
// 目標需要的特殊工藝，依製作順序列出材料、價格與是否能反悔。
function requiredCraftsHtml(item){
 const rows=goals.map(g=>({g,craft:goalCraft(item,g)})).filter(x=>x.craft).sort((a,b)=>Number(!!a.craft.last)-Number(!!b.craft.last))
 if(!rows.length)return ''
 const ways=craft=>craft.ways.slice(0,4).map(items=>{
  const cost=itemListCost(items)
  return items.map(name=>materialIcon(name)+esc(name)).join(' ＋ ')+'（'+esc(cost==null?'缺價':formatDivineCost(cost))+'）'
 }).join('，或 ')+(craft.ways.length>4?'，另有 '+(craft.ways.length-4)+' 種':'')
 return '<div class="card required-crafts"><b>這些目標需要的工藝</b><ol>'+rows.map(({g,craft})=>'<li><b>'+esc(craft.kind)+'</b> '+esc((g.finish?g.instill:g.title).replace(/\n/g,'＋'))+'<br>'+(craft.ways.length?ways(craft):'<span class="warn">'+esc(craft.reason)+'</span>')+(craft.note?'<br><small>'+esc(craft.note)+'。</small>':'')+'</li>').join('')+'</ol></div>'
}
// 目標一定要用、卻沒有價格的材料。每種做法都缺價時才算。
function requiredUnpriced(item){
 return need<goals.length?[]:[...new Set(goals.flatMap(g=>{
  const ways=goalCraft(item,g)?.ways||[],absent=ways.map(items=>unpriced(items))
  return ways.length&&absent.every(list=>list.length)?absent.sort((a,b)=>a.length-b.length)[0]:[]
 }))]
}
const requiredPriceText='這些是目標一定要用到的材料。請填入價格；不使用它們就無法計算。'
function routeMetric(value){return Number.isFinite(value)?pct(value):'未能估計'}
function routeCost(route){
 const usage=route.usage||routeQuantities(route.path,routeRebuild)
 return formatDivineCost(usageDivineCost(usage.totals,usage.rebuilds,routeContext.rebuildD))
}

function routeMaterial(name){
 const price=materialPrice(name)
 return '<span class="route-material">'+materialIcon(name)+esc(name)+(price?'<small>'+esc(price)+'/顆</small>':'')+'</span>'
}

function routeStepTitle(step){return (step.label||step.title).split('；')[0]}

function routeUsageList(usage){
 return '<div class="route-usage">'+usage.map(([name,count])=>{
  const price=materialPrice(name),cost=formatDivineCost(usageDivineCost([[name,count]]))
  return '<div><span class="usage-material">'+materialIcon(name)+esc(name)+(price?' <small>'+esc(price)+'/顆</small>':'')+'</span><b>× '+formatQuantity(count)+'</b>'+(cost?'<small>≈ '+esc(cost)+'</small>':'')+'</div>'
 }).join('')+'</div>'
}

function routeStepCard(step,index,quantities,complete){
 const risk=targetRiskText(step.before,step.items||[],goals)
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
  stepNotesHtml(materials,step.label||'')+'<h4>預估通貨用量</h4>'+routeUsageList(quantities.usage)+
  routeComparison(step.before,step.after,'操作前','命中後代表狀態')+
  (risk?'<p class="warn" data-target-risk>'+esc(risk)+'</p>':'')+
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
  const amount=routeCost(route)
  return '<button class="route-choice'+(index===selectedRoute?' active':'')+'" data-route-choice="'+index+'" aria-pressed="'+(index===selectedRoute)+'"><b>方案 '+(index+1)+' · '+(empirical?'經驗估計':'已建模')+' · '+esc(route.basis)+'</b><small>'+esc(routeStepTitle(route.path[0]))+' · '+route.path.length+' 步</small><span>'+(amount?(route.usage.complete?'期望總成本 ':'單輪期望支出 ')+esc(amount):'材料用量見下方')+(routeContext.enabled?'　預算內 '+routeMetric(route.within):'')+'</span></button>'
 }).join('')
 box.innerHTML=missingPriceHtml(routeMissing)+requiredCraftsHtml(first)+'<div class="route-choices">'+choices+'</div>'+(routeImpractical?'<p class="route-hint">'+esc(routeImpracticalText())+'</p>':'')+'<div class="route-heading"><h3>整體路線</h3><small>'+esc(goals.length+' 項目標中至少達成 '+need+' 項')+'</small></div>'+comboText(chosen.combo)+socketComparisonHtml()+
  '<div class="route-sequence">'+path.map((step,index)=>'<button data-route-jump="'+index+'"><span class="route-number">'+(index+1)+'</span><b>'+esc(routeStepTitle(step))+'</b><small>'+esc(step.items.map(materialLabel).join('、'))+' · 平均 '+formatQuantity(usage.steps[index].attempts)+' 次</small></button>').join('')+'</div>'+
  routeComparison(first,last,'起始裝備','代表達標裝備')+
  '<div class="route-overall">'+(cost?'<div><small>'+(usage.complete?'期望總成本':'單輪期望支出')+'</small><b>'+esc(cost)+'</b></div>':'')+(routeContext.enabled?'<div><small>預算內達標率</small><b>'+routeMetric(chosen.within)+'</b></div>':'')+'<div><small>'+(usage.complete?'預估換底重建次數':'單輪最終達標率')+'</small><b>'+(usage.complete?formatQuantity(usage.rebuilds)+' 次':pct(usage.reach))+'</b></div><div><small>首次流程命中率</small><b>'+pct(chosen.p)+'</b></div></div>'+
  '<div class="card"><button id="calculateRouteBudget">計算達標預算</button><p id="routeBudgetResult" aria-live="polite"></p></div>'+
  '<h3>'+(usage.complete?'達標流程':'單輪')+'預估通貨總用量</h3>'+routeUsageList(usage.totals)+
  '<div class="route-heading"><h3>製作步驟</h3><button id="openRouteSimulator">前往步驟模擬</button></div>'+
  path.map((step,index)=>routeStepCard(step,index,usage.steps[index],usage.complete)).join('')+
  '<details class="planner-notes"><summary>注意事項</summary><p class="route-hint">' +esc(weightModelLabel(first))+'。依裝備狀態搜尋，未限制成功步驟數。裝備變化為代表狀態，深淵、重鑄、數值及品質等估計獨立標示。詞綴目標以原始數值為準；催化增幅另外顯示。固定詞綴頂值成本可在神聖石工藝預覽查看。固定步驟的成本為毛支出，逐失敗分支殘值可在「繼續修 vs 換白底重做」輸入。'+(routeTruncated?'部分候選達到狀態搜尋或預算驗算上限，結果為已比較路線。':'')+(!routeContext.priced?'未啟用價格限制，依期望材料數量比較，一件底材以一顆通貨計；已知價格另列 D 等值。':'')+'</p>'+
  (routeContext.enabled&&routeExclusions.length?'<p class="warn">以下缺價工藝未納入比較：'+esc(routeExclusions.join('、'))+'</p>':'')+'</details>'
 bindMissingPrice(box,()=>$('calc').onclick())
}

async function showRoutePlan(){
 resetRouteView()
 const i=current(),box=$('routeSteps')
 if(pendingForgeMarks(i).length){box.textContent='已有熔爐標記，請回做裝模擬使用重鑄台。';return}
 if(socketPoolWarning(i)){box.textContent=socketPoolWarning(i);return}
 if(i.block||i.fractureHit===false){box.innerHTML='<p class="warn">'+esc(i.block||'破裂未命中，請先處理裝備。')+'</p>';return}
 const context=planningContext()
 if(!goals.length||context.limit==null){box.innerHTML='<p class="warn">'+(!goals.length?'請先新增目標詞綴。':'預算開關已開啟，請設定預算及所選通貨匯率。')+'</p>';return}
 if(achieved(i,goals,need)){box.innerHTML='<p class="ok">目前裝備已符合目標。</p>';return}
 if(context.needsBase){askBasePrice(box);return}
 routeContext=context;routeRebuild=context.rebuild
 const computed=await runPlanning('route',planningPayload(context),'正在背景搜尋製作路線…')
 if(!computed||routeContext!==context||plannerMode!=='route')return
 const {result,known}=computed
 routeSockets=computed.sockets||[]
 routeExclusions=result.missing;routeTruncated=result.truncated
 routeMissing=unpriced([...result.missing,...(known?.missing||[])])
 const signature=route=>route.path.map(step=>step.title).join('|')
 function select(paths,rebuild,basis){
  for(const empirical of [false,true]){
   const candidates=paths.filter(r=>r.path.some(s=>s.empirical)===empirical).filter(route=>{
    const {operations}=routeQuantities(route.path,rebuild)
    if(operations<=context.maxOperations)return true
    routeImpractical={count:(routeImpractical?.count||0)+1,least:Math.min(routeImpractical?.least??Infinity,operations)}
    return false
   })
   if(context.preference===2)candidates.sort((a,b)=>(b.within??-1)-(a.within??-1))
   if(context.preference===1)candidates.sort((a,b)=>b.reach-a.reach||b.p-a.p)
   for(const route of candidates.slice(0,3))if(!routeCandidates.some(old=>signature(old)===signature(route)))
    routeCandidates.push({...route,basis,usage:routeQuantities(route.path,rebuild)})
  }
 }
 // 關閉預算時，完整報價路線與不依賴行情的路線皆保留，未知價格不阻斷規劃。
 if(known){
  routeTruncated||=known.truncated
  select(known.paths,context.rebuildActual,'已報價成本')
 }
 select(result.paths,routeRebuild,context.priced?'成本優先':'用量優先')
 if(!routeCandidates.length){
  if(routeImpractical){box.innerHTML='<p class="warn">'+esc(routeImpracticalText())+'可降低目標、改用物等較高的底材，或在「價格設定」提高上限。</p>';return}
  const blocked=repairBlockReason(i,goals,need)
  box.innerHTML='<p class="warn">'+esc(blocked||result.reason||(routeMissing.length&&skipUnpriced?'無法計算：不使用缺價通貨時，沒有能達標的路線。':'目前搜尋未找到能達成全部指定目標的路線。'))+'</p>'+(blocked?'':routeMissingHtml(i,routeMissing))+requiredCraftsHtml(i)+
   (routeTruncated?'<p>候選狀態搜尋已達上限。</p>':'')
  bindMissingPrice(box,()=>$('calc').onclick())
  return
 }
 // 只有用量估計的路線可能用到缺價通貨，一併列出。
 routeMissing=unpriced([...routeCandidates.flatMap(route=>route.path.flatMap(step=>[...step.items,...(step.recoveryItems||[])])),...routeMissing])
 renderRoutePlan()
 if(context.canRestart&&!context.enabled&&need===3&&goals.length===3&&current().rarity===0&&goals.some(g=>g.key.startsWith('blood|')))safe(showRepair)()
}

async function calculateRouteBudget(){
 const route=routeCandidates[selectedRoute],context=routeContext,box=$('routeBudgetResult')
 if(!route||!context||!box)return
 const button=$('calculateRouteBudget')
 button.disabled=true
 const result=await runPlanning('budget',{
  path:route.path,prices:context.actual,divine:prices[6],canRestart:context.canRestart,
  rebuild:context.rebuildActual,limit:context.limit
 },'正在計算 P50、P90、P95 達標預算…')
 if(!box.isConnected)return
 button.disabled=false
 if(!result)return
 if(result.reason){box.textContent=result.reason;return}
 const labels=['P50','P90','P95']
 box.textContent=result.quantiles.map((value,index)=>labels[index]+' '+(formatDivineCost(value)||'未能估計')).join(' · ')+
  (context.enabled?' · 所設預算內達標 '+routeMetric(result.within):'')+
  '。金額依所選路線的工藝、重試及重建費計算，未扣出售殘值。'+
  (route.path.some(step=>step.empirical)?' 此路線含經驗估計。':'')
}

$('routeSteps').onclick=safe(e=>{
 const choice=e.target.closest('[data-route-choice]'),jump=e.target.closest('[data-route-jump]')
 if(choice){selectedRoute=Number(choice.dataset.routeChoice);renderRoutePlan()}
 else if(jump)$('routeSteps').querySelector('[data-route-index="'+jump.dataset.routeJump+'"]').scrollIntoView({block:'start',behavior:'smooth'})
 else if(e.target.closest('#calculateRouteBudget'))return calculateRouteBudget()
 else if(e.target.closest('#openRouteSimulator')){tab('steps');$('calc').click()}
})

let showRepairProfit=null
let repairEstimateScope='',repairEstimates=new Map()
function optionalDivineInput(id){
 const input=$(id)
 return input.value!==''&&input.validity.valid&&Number.isFinite(+input.value)?+input.value:null
}
const finishingCost=policy=>(policy.instill?.cost||0)+(policy.socket?.cost||0)
function salvageSummary(r){
 if(r.keep)return ''
 const original=optionalDivineInput('originalCost'),prior=optionalDivineInput('priorCost')
 const total=original!=null&&prior!=null?original+prior+r.expected/prices[6]:null
 return '<div class="card"><b>失敗品殘值計算</b>'+
  '<p>期望工藝支出 '+divineMoney(r.craftCost)+'　·　重買及重建 '+divineMoney(r.rebuildCost)+'</p>'+
  '<p>毛支出 '+divineMoney(r.gross)+'　·　預計出售回收 '+divineMoney(r.saleExpected)+'</p>'+
  '<p><b>期望追加淨成本 '+divineMoney(r.expected)+'</b>　估價覆蓋率 '+pct(r.coverage)+'</p>'+
  '<p>原底購入 '+(original==null?'未填':formatDivineCost(original))+'　·　已投入 '+(prior==null?'未填':formatDivineCost(prior))+
  (total==null?'':'　·　含既有投入總成本 '+formatDivineCost(total))+'</p>'+
  '<p>只扣除出售終止分支的手動估價或掛單估價；補救中的失誤不出售。未填殘值的分支暫不扣回。</p></div>'
}
// 一定要用的材料缺價時，只問這些材料的價格。
function routeMissingHtml(item,missing){
 const required=requiredUnpriced(item)
 return required.length?missingPriceHtml(required,{text:requiredPriceText}):missingPriceHtml(missing)
}
// Compare a contingent policy separately from the existing linear route cards.
async function showRepair(event){
 resetRepair()
 const box=$('repairResults'),context=planningContext(),base=current()
 const note=message=>box.textContent=message
 const keep=!context.canRestart
 if(socketPoolWarning(base))return note(socketPoolWarning(base))
 if(context.enabled&&context.limit==null)return note('請設定有效的預算與通貨匯率。')
 if(!(prices[6]>0))return note('請先更新台服行情，或輸入神聖石匯率與材料價格。')
 if(!keep&&context.rebuildActual==null)return askBasePrice(box)
 const scope=JSON.stringify([base,goals,need])
 if(scope!==repairEstimateScope){repairEstimateScope=scope;repairEstimates.clear()}
 const salvage=Object.fromEntries([...repairEstimates].map(([key,v])=>[key,v.price*prices[6]]))
 const computed=await runPlanning('repair',{...planningPayload(context),explicit:!!event,salvage,valuations:valuationQuery()},'正在背景比較錯詞補救與殘值…')
 if(!computed||plannerMode!=='route')return
 if(computed.statReason)return note(computed.statReason)
 const {solutions,hasGraphs,missing,valuationIgnored}=computed
 if(!hasGraphs)return note('沒有尚待達成且可試算的目標。')
 if(!solutions.length){
  const blocked=repairBlockReason(base,goals,need),absent=unpriced(missing)
  box.innerHTML='<p class="warn">'+esc(blocked||(absent.length&&!skipUnpriced?'只用已有行情的通貨找不到能達標的方案。':absent.length?'無法計算：不使用缺價通貨時，沒有能達標的方案。':'規則上做得到，但在搜尋上限內找不到達標的方案。可先減少目標再試。'))+'</p>'+(blocked?'':routeMissingHtml(base,missing))+requiredCraftsHtml(base)
  bindMissingPrice(box,()=>showRepair(event))
  if(repairEstimates.size){
   box.insertAdjacentHTML('beforeend','<p>目前殘值估價下的補救搜尋未能完成。</p><button id="resetFailedSalvage" type="button">清除估價並重算</button>')
   $('resetFailedSalvage').onclick=()=>{repairEstimates.clear();safe(showRepair)(true)}
  }
  return
 }
 let selected=0,trail=[],saleRows=[],salePage=0,saleQuery=''
 const budgetResults=new Map()
 const title=a=>a.items.join(' ＋ ')||'重鑄台'
 function draw(){
  const r=solutions[selected],graph=r.graph
  const h=r.horizon-trail.length,s=trail.at(-1)??0
  const decision=r.layers[h][s]
  const next=decision.a.edges.map(([to,p])=>{
   const follow=to>=0&&r.layers[h-1][to]
   const label=to===-2?'達成目標':to===-1?'未中或超出搜尋範圍':graph.states[to].label
   return {to,p,label,follow}
  }).sort((a,b)=>Number(!!b.follow)-Number(!!a.follow)||b.p-a.p)
  const variants=solutions.map((v,n)=>'<button data-policy="'+n+'" class="route-choice '+(selected===n?'active':'')+'"><b>'+(v.keep?'保留原裝備 · 單輪估計':n?'少換底 '+n:'最低估計支出')+' · '+divineMoney(v.expected)+'</b><small>換底 '+formatQuantity(v.swaps)+' 次</small><span>工藝 '+formatQuantity(v.operations)+' 次</span></button>').join('')
  const options=next.map(x=>'<option value="'+x.to+'" '+(x.follow?'':'disabled')+'>'+esc(x.label)+'（'+pct(x.p)+'） → '+esc(x.follow?title(x.follow.a):x.to===-2?'完成':keep?'停止':'換底')+'</option>').join('')
  const stop=next.filter(x=>!x.follow&&x.to!==-2).reduce((a,x)=>a+x.p,0)
  const previous=trail.length?'<button id="repairPrev">← 上一步</button>':''
  saleRows=r.keep?[]:[...(r.terminals||[]),...[...repairEstimates].filter(([key])=>!(r.terminals||[]).some(t=>t.key===key)).map(([key,v])=>({key,label:v.label,count:0}))]
  const salePanel=r.keep?'':saleRows.length?'<div class="card"><b>各失敗結果預估出售價格</b><input id="salvageSearch" type="search" placeholder="搜尋失敗結果或詞綴…" aria-label="搜尋失敗結果"><label for="salvageOutcome">出售分支</label><select id="salvageOutcome"><option value="">選擇失敗結果…</option></select><div class="row"><button id="salvagePrev" type="button">上一頁</button><span id="salvagePage"></span><button id="salvageNext" type="button">下一頁</button></div><label>預計淨售價（D） <input id="salvagePrice" type="number" min="0" step="any" placeholder="未估價"></label><div class="row"><button id="saveSalvage" type="button" disabled>套用並重算</button><button id="clearSalvage" type="button">清除全部估價</button></div><small>留空可取消該筆估價；零代表確認無殘值。</small></div>':''
  box.innerHTML='<h3>依結果補救 <small>血鍛與揭露為經驗估計</small></h3><p>'+esc(weightModelLabel(base))+'</p>'+comboText(computed.statLabel)+'<div class="route-choices">'+variants+'</div>'+
   '<div class="card"><button id="calculateRepairBudget">計算補救方案的達標預算與盈虧</button><p id="repairBudgetResult" aria-live="polite"></p><div id="repairProfitResult"></div></div>'+
   (context.enabled?'<p>方案按不限預算的策略求解，再估算這個策略在所設預算內的達標率。</p>':'')+
   '<p>'+(keep?'保留原裝備，未達標時停止。':'每次換底 '+formatDivineCost(context.rebuildD)+'。')+'平均使用無效石或混沌石 '+formatQuantity(r.recovered)+' 次，單輪達標率 '+pct(r.p)+'。</p>'+(r.operations>context.maxOperations?'<p class="warn">平均需要 '+formatQuantity(Math.round(r.operations))+' 次操作，超過上限 '+formatQuantity(context.maxOperations)+' 次，不建議採用。</p>':'')+(valuationIgnored?'<p class="warn">掛單估價高於重做成本，會形成不合理的轉售獲利，本次未採用。</p>':'')+salvageSummary(r)+(r.instill?'<p>詞綴達標後再做「'+esc(r.instill.name)+'」（'+esc(r.instill.items.join('、'))+'，'+divineMoney(r.instill.cost)+'），已計入期望支出。'+(r.instill.p<1?'成功率 '+pct(r.instill.p)+'，沒中要整件重做，支出也已計入。':'')+'</p>':'')+(r.socket?'<p>以上為轉化前的詞綴。達標後鑲嵌 '+esc(r.socket.items.join('＋'))+'（'+divineMoney(r.socket.cost)+'），已計入期望支出。</p>'+stepNotesHtml(r.socket.items):'')+salePanel+
   '<div class="card"><b>第 '+(trail.length+1)+' 步　'+esc(title(decision.a))+'</b><p>'+esc(graph.states[s].label)+'　·　此步 '+divineMoney(decision.a.cost)+'</p>'+stepNotesHtml(decision.a.items)+
   '<label for="repairOutcome">選擇操作結果以查看下一步</label><select id="repairOutcome"><option value="">選擇結果…</option>'+options+'</select>'+
   '<p>此步'+(keep?'停止率':'換底率')+' '+pct(stop)+'。灰色結果為終點，依標示完成或停損。</p>'+previous+'</div>'+
   '<details class="planner-notes"><summary>逐步期望用量與通貨支出</summary><p>'+
   (keep?'每次開始製作的期望值。':'包含所有失敗輪次，每件達標裝備的期望值。')+'</p>'+
   r.stages.map(stage=>'<div class="card"><b>每輪第 '+stage.step+' 步</b><p>平均執行 '+formatQuantity(stage.visits)+
    ' 次 · 通貨支出 '+esc(divineMoney(stage.cost))+'</p>'+routeUsageList(stage.usage)+'</div>').join('')+'</details>'+
   '<details class="planner-notes"><summary>'+(keep?'單輪平均用量與搜尋限制':'達標前平均用量與搜尋限制')+'</summary>'+routeUsageList(r.usage)+
   '<p>每輪最多 '+r.horizon+' 步，未達標即'+(keep?'停止':'換底')+'。'+(graph.generic?'一般通貨、方向預兆、保證精髓、破裂、逐條標記及一次重鑄、深淵精髓與褻瀆重骰的候選失敗分支皆納入有限策略比較；褻瀆未命中可重骰或清除。超限及未知分布仍待驗證。':'只搜尋至三條一般詞綴，第四條須湊齊兩個一般目標；血鍛最後進行，未中即換底。含基本與進階通貨、方向預兆及單次指定方向褻瀆。')+'</p>'+
   '<p>本方案排序時每次換底額外計入 '+divineMoney(r.penalty)+'，顯示支出已扣除此偏好權重。工藝次數按每步一次，未計更換基底。</p>'+
   (graph.search?'<p>已展開 '+graph.search.expanded+' 個狀態。'+(graph.search.converged?'搜尋已收斂，未展開狀態對成本的影響估計在 1% 內。':'搜尋未收斂，再擴大搜尋可能找到更低成本。')+'</p>':'')+
   (graph.truncated?'<p>部分補救狀態達到 '+(graph.stateLimit||15000)+' 個搜尋上限，按'+(keep?'停止':'換底')+'估算。</p>':'')+(graph.missing.length?'<p>缺價未納入　'+esc(graph.missing.join('、'))+'</p>':'')+'</details>'+(routeCandidates.length?'<h3>固定步驟方案</h3>':'')
  searchSelect($('repairOutcome'))
  if(saleRows.length){
   $('salvageSearch').value=saleQuery
   liveSearch($('salvageSearch'),()=>{saleQuery=$('salvageSearch').value;salePage=0;updateSaleOptions()})
   updateSaleOptions()
  }
  showRepairBudgetResult(budgetResults.get(selected))
 }
 function showRepairBudgetResult(result){
  const display=$('repairBudgetResult')
  showRepairProfit=null
  if(!result||!display)return
  showRepairProfit=()=>{
   if($('repairProfitResult')&&result.profit)$('repairProfitResult').innerHTML=repairProfitView(result.profit,solutions[selected])
  }
  showRepairProfit()
  if(result.reason){display.textContent=result.reason;return}
  const policy=solutions[selected]
  const values=result.quantiles.map((value,index)=>{
   const impossible=policy.keep&&policy.p+1e-12<[.5,.9,.95][index]
   return ['P50','P90','P95'][index]+' '+(formatDivineCost(value)||(impossible?'無法達到':'未能估計'))
  })
  if(context.enabled){
   const observed=result.samples&&result.within===0?'抽樣未觀察到達標':
    result.samples&&result.within===1?'樣本均達標':routeMetric(result.within)
   values.push('所設預算內達標 '+observed)
  }
  display.textContent=values.join(' · ')+'。按所選方案的工藝及換底毛支出計算，未扣殘值。'+
   (result.samples?' 採固定種子抽樣 '+result.samples.toLocaleString('zh-TW')+' 次估計。':' 依方案分支機率計算。')
 }
 async function calculateRepairBudget(){
  const index=selected,policy=solutions[index],button=$('calculateRepairBudget')
  if(budgetResults.has(index)){showRepairBudgetResult(budgetResults.get(index));return}
  if(policy.instill?.p<1)return void($('repairBudgetResult').textContent='最後的汙染會讓整件重做，這裡只能列出平均支出，無法估計達標預算。')
  button.disabled=true
  const {layers,horizon,p,keep,fee,terminals}=policy
  const result=await runPlanning('repairBudget',{policy:{layers,horizon,p,keep,fee,terminals},divine:prices[6],limit:context.limit==null?null:context.limit-finishingCost(policy),
   profit:{outlay:priorOutlay().amount,finishing:finishingCost(policy)}},
   '正在估算補救方案的達標預算…')
  if(!button.isConnected)return
  button.disabled=false
  if(result?.quantiles&&finishingCost(policy))result.quantiles=result.quantiles.map(v=>v==null?null:v+finishingCost(policy)/prices[6])
  if(result){budgetResults.set(index,result);showRepairBudgetResult(result)}
 }
 function updateSaleOptions(){
  if(!$('salvageOutcome'))return
  const terms=searchTerms(saleQuery),pageSize=100
  const filtered=saleRows.map((row,n)=>({row,n})).filter(({row})=>searchMatches(row.label,terms))
  const pages=Math.max(1,Math.ceil(filtered.length/pageSize))
  salePage=Math.min(salePage,pages-1)
  $('salvageOutcome').innerHTML='<option value="">選擇失敗結果…</option>'+filtered.slice(salePage*pageSize,(salePage+1)*pageSize).map(({row:t,n})=>'<option value="'+n+'">'+esc(t.label)+' · 預期出售 '+formatQuantity(t.count)+' 次'+(repairEstimates.has(t.key)?' · '+formatDivineCost(repairEstimates.get(t.key).price):t.estimate!=null?' · 掛單估價 '+divineMoney(t.estimate):' · 未估價')+'</option>').join('')
  $('salvagePage').textContent=(salePage+1)+' / '+pages+' 頁 · '+filtered.length+' 項'
  $('salvagePrev').disabled=salePage===0
  $('salvageNext').disabled=salePage>=pages-1
  $('salvagePrice').value=''
  $('saveSalvage').disabled=true
 }
 box.onclick=e=>{
  const choice=e.target.closest('[data-policy]')
  if(choice){selected=+choice.dataset.policy;trail=[];salePage=0;draw()}
  else if(e.target.id==='calculateRepairBudget')return calculateRepairBudget()
  else if(e.target.id==='repairPrev'){trail.pop();draw()}
  else if(e.target.id==='salvagePrev'){salePage--;updateSaleOptions()}
  else if(e.target.id==='salvageNext'){salePage++;updateSaleOptions()}
  else if(e.target.id==='saveSalvage'){
   const choice=$('salvageOutcome'),input=$('salvagePrice'),row=saleRows[+choice.value]
   if(choice.value===''||!row||!input.validity.valid)return
   if(input.value==='')repairEstimates.delete(row.key)
   else if(Number.isFinite(+input.value*prices[6]))repairEstimates.set(row.key,{price:+input.value,label:row.label})
   else return msg('請輸入可計算的殘值金額')
   safe(showRepair)(true)
  }else if(e.target.id==='clearSalvage'){
   repairEstimates.clear();safe(showRepair)(true)
  }
 }
 box.onchange=e=>{
  if(e.target.id==='repairOutcome'&&e.target.value!==''){trail.push(+e.target.value);draw()}
  if(e.target.id==='salvageOutcome'){
   const row=e.target.value===''?null:saleRows[+e.target.value]
   $('salvagePrice').value=row&&repairEstimates.has(row.key)?repairEstimates.get(row.key).price:''
   $('saveSalvage').disabled=!row
  }
 }
 draw()
}
$('repairRun').onclick=safe(showRepair)
