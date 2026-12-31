'use strict'

const CRAFT_RECORD_STORAGE='poecraft.actual-crafting.v1'

function craftRecordedCost(value){
 if(value==null||value==='')return null
 if(!Number.isFinite(value)||value<0)throw Error('實付金額須為零或正數')
 return value
}

function craftModSignature(mod){
 return JSON.stringify([
  mod.key||mod.id||normalizeModText(mod.text),mod.side||null,mod.values?.length?mod.values:[mod.value],
  !!mod.fractured,!!mod.crafted,!!mod.desecrated,!!mod.blood,mod.forgemark?.grade??null
 ])
}

function craftRecordDiff(before,after){
 const remaining=[...after.mods],removed=[]
 for(const old of before.mods){
  const signature=craftModSignature(old)
  const match=remaining.findIndex(mod=>craftModSignature(mod)===signature)
  if(match<0)removed.push(old.text)
  else remaining.splice(match,1)
 }
 const properties=[]
 const compare=(label,old,next)=>{
  if(old!==next)properties.push(label+' '+old+' → '+next)
 }
 compare('稀有度',rarities[before.rarity],rarities[after.rarity])
 const quality=item=>{
  const {amount,tag}=qualityState(item)
  const label=catalystTypes.find(type=>type.tag===tag)?.label
  return amount+'%'+(label?'（'+label+'）':'')
 }
 compare('品質',quality(before),quality(after))
 const sockets=item=>socketSlots(item)?.map(slot=>slot?.name||'空').join('、')??'未知'
 compare('插槽',sockets(before)||'無',sockets(after)||'無')
 compare('珠寶插槽',before.socketedJewel?.base||(before.jewelSocket?'空':'無'),after.socketedJewel?.base||(after.jewelSocket?'空':'無'))
 compare('滴注',instillsOf(before).join('、')||'無',instillsOf(after).join('、')||'無')
 compare('汙染',before.corrupted?'已汙染':'未汙染',after.corrupted?'已汙染':'未汙染')
 compare('汙染附魔',before.corruptionEnchant?.text||'無',after.corruptionEnchant?.text||'無')
 compare('聖化',before.sanctified?'已聖化':'未聖化',after.sanctified?'已聖化':'未聖化')
 return {removed,added:remaining.map(mod=>mod.text),properties}
}

function craftCurrentItem(plan){return plan.steps.at(-1)?.item||plan.start}

function newCraftPlan({id,name,item,goals,need,locked,paid,time}){
 if(!goals.length||!Number.isInteger(need)||need<1||need>goals.length)throw Error('請先設定做裝目標')
 if(item.block||!baseMap[item.base]||item.mods.some(mod=>mod.forgemark))throw Error('請從已辨識且能規劃的裝備開始')
 return {
  id,name,createdAt:time,start:item,goals,need,locked:locked.map(craftModSignature),
  basePaid:craftRecordedCost(paid),steps:[],revision:0
 }
}

function addCraftStep(plan,item,materials,paid,time){
 const before=craftCurrentItem(plan)
 if(item.base!==before.base||item.level!==before.level)throw Error('基底或物品等級不同，請匯入同一件裝備')
 if(item.mods.some(mod=>!mod.side||!mod.key))throw Error('結果有未辨識詞綴，請使用進階複製重新匯入')
 const used=new Map()
 for(const [name,count] of materials){
  const quantity=(used.get(name)||0)+count
  if(!name||!Number.isSafeInteger(count)||count<=0||!Number.isSafeInteger(quantity))
   throw Error('通貨數量須為正整數')
  used.set(name,quantity)
 }
 return {...plan,revision:plan.revision+1,steps:[
  ...plan.steps,{item,materials:[...used],paid:craftRecordedCost(paid),time,diff:craftRecordDiff(before,item)}
 ]}
}

function undoCraftStep(plan){
 if(!plan.steps.length)return plan
 return {...plan,revision:plan.revision+1,steps:plan.steps.slice(0,-1)}
}

function craftPlanTotals(plan){
 const costs=plan.steps.map(step=>step.paid)
 const unknown=costs.filter(cost=>cost==null).length
 const crafting=costs.reduce((sum,cost)=>sum+(cost??0),0)
 const used=new Map()
 for(const step of plan.steps)for(const [name,count] of step.materials)used.set(name,(used.get(name)||0)+count)
 return {
  crafting,unknown,knownTotal:crafting+(plan.basePaid??0),
  exactTotal:unknown||plan.basePaid==null?null:crafting+plan.basePaid,materials:[...used]
 }
}

function craftActiveLocks(plan,item){
 const counts=new Map()
 for(const signature of plan.locked)counts.set(signature,(counts.get(signature)||0)+1)
 return item.mods.filter(mod=>{
  const key=craftModSignature(mod),remaining=counts.get(key)||0
  if(!remaining)return false
  counts.set(key,remaining-1)
  return true
 })
}

if(typeof document!=='undefined'){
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
 function saveCraftPlans(plans){
  localStorage.setItem(CRAFT_RECORD_STORAGE,JSON.stringify(plans))
 }
 function latestCraftPlan(id){
  const plan=readCraftPlans().find(entry=>entry.id===id)
  if(!plan)throw Error('找不到這筆做裝計畫')
  return plan
 }
 function replaceCraftPlan(before,after){
  const plans=readCraftPlans(),index=plans.findIndex(plan=>plan.id===before.id)
  if(index<0||plans[index].revision!==before.revision)throw Error('本機紀錄已更新，請重新開啟計畫')
  plans[index]=after
  saveCraftPlans(plans)
 }
 function recordError(id,error){$(id).textContent=error?.message||''}
 function paidInput(id){
  const field=$(id)
  if(!field.validity.valid)throw Error('請輸入有效的神聖石金額')
  return craftRecordedCost(field.value===''?null:field.valueAsNumber)
 }
 function moneyD(value){return value==null?'未填':formatDivineCost(value)}
 function drawCraftDiff(box,diff){
  const lines=[
   ...diff.removed.map(text=>'移除 · '+text),...diff.added.map(text=>'新增 · '+text),...diff.properties
  ]
  box.replaceChildren(...(lines.length?lines:['未發現已辨識的詞綴或屬性變化']).map(text=>craftElement('li',text)))
 }
 function renderCraftJournal(id){
  const plans=readCraftPlans(),menu=$('craftPlanList')
  const plan=plans.find(entry=>entry.id===(id||menu.value))||plans.at(-1)
  menu.replaceChildren(...plans.map(entry=>new Option(entry.name,entry.id)))
  if(plan)menu.value=plan.id
  $('craftPlanDetail').hidden=!plan
  $('craftPlanEmpty').hidden=!!plan
  $('craftPlanCreate').disabled=!goals.length||!!current().block
  if(!plan)return
  const item=craftCurrentItem(plan),totals=craftPlanTotals(plan)
  $('craftPlanItem').textContent=item.base+' · 物等 '+item.level+' · '+rarities[item.rarity]
  $('craftPlanTotals').textContent='底材實付 '+moneyD(plan.basePaid)+' · 已確認工藝費 '+moneyD(totals.crafting)+
   ' · '+(totals.exactTotal==null?'已知投入至少 '+moneyD(totals.knownTotal):'累計投入 '+moneyD(totals.exactTotal))+
   (totals.unknown?' · '+totals.unknown+' 次工藝未填價格':'')
  $('craftPlanMaterials').textContent=totals.materials.length?'累計通貨 '+totals.materials.map(([name,count])=>name+' × '+count).join('、'):'尚無通貨紀錄'
  $('craftPlanGoals').replaceChildren(...plan.goals.map(goal=>craftElement('li',(matches(item,goal)?'達標 · ':'未達標 · ')+
   goal.title+(goal.tier?' T'+goal.tier+' 以上':'')+(goal.min?' ≥ '+goal.min:''))))
  $('craftPlanNeeded').textContent='至少達成 '+plan.need+' 項'
  $('craftPlanHistory').replaceChildren(...plan.steps.map((step,index)=>{
   const row=craftElement('li')
   const detail=craftElement('details')
   detail.append(craftElement('summary','第 '+(index+1)+' 次 · '+new Date(step.time).toLocaleString('zh-TW')+' · '+moneyD(step.paid)))
   detail.append(craftElement('p',step.materials.map(([name,count])=>name+' × '+count).join('、')||'未記錄通貨'))
   const list=craftElement('ul')
   drawCraftDiff(list,step.diff);detail.append(list);row.append(detail)
   return row
  }))
  $('craftPlanUndo').disabled=!plan.steps.length
 }
 function showCraftJournal(id){
  recordError('craftPlanError')
  renderCraftJournal(id)
  if(!$('craftJournal').open)$('craftJournal').showModal()
 }
 function stageCraftResult(plan,item){
  const before=craftCurrentItem(plan)
  if(item.base!==before.base||item.level!==before.level)throw Error('基底或物品等級不同，請匯入同一件裝備')
  if(item.mods.some(mod=>!mod.side||!mod.key))throw Error('結果有未辨識詞綴，請使用進階複製重新匯入')
  const dialog=$('craftResult'),materials=new Map()
  $('craftResultCurrency').replaceChildren(...names.map(name=>new Option(name,name)))
  $('craftResultCount').value='1'
  $('craftResultPaid').value=''
  $('craftResultSame').checked=false
  $('craftResultTitle').textContent=(before.name||before.base)+' → '+(item.name||item.base)
  $('craftResultNotice').textContent=item.block||''
  drawCraftDiff($('craftResultDiff'),craftRecordDiff(before,item))
  recordError('craftResultError')
  function showMaterials(){
   $('craftResultMaterials').replaceChildren(...[...materials].map(([name,count])=>{
    const row=craftElement('li',name+' × '+count+' ')
    const remove=craftElement('button','移除')
    remove.onclick=()=>{materials.delete(name);showMaterials()}
    row.append(remove)
    return row
   }))
  }
  showMaterials()
  $('craftResultAdd').onclick=()=>{
   const name=$('craftResultCurrency').value,count=$('craftResultCount').valueAsNumber
   const total=(materials.get(name)||0)+count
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
    showCraftJournal(plan.id)
    msg('已記錄第 '+next.steps.length+' 次實際工藝')
   }catch(error){recordError('craftResultError',error)}
  }
  return ()=>dialog.showModal()
 }
 $('craftJournalOpen').onclick=safe(()=>showCraftJournal())
 $('craftPlanList').onchange=safe(()=>showCraftJournal())
 $('craftPlanCreate').onclick=()=>{
  try{
   const name=$('craftPlanName').value.trim()||current().base+' · '+new Date().toLocaleDateString('zh-TW')
   const plan=newCraftPlan({id:crypto.randomUUID(),name,item:snapshotItem(current()),
    goals:goals.map(goal=>({...goal})),need,locked,paid:paidInput('craftPlanBasePaid'),time:Date.now()})
   saveCraftPlans([...readCraftPlans(),plan])
   $('craftPlanName').value='';$('craftPlanBasePaid').value=''
   showCraftJournal(plan.id)
  }catch(error){recordError('craftPlanError',error)}
 }
 $('craftPlanImport').onclick=()=>{
  try{
   const plan=latestCraftPlan($('craftPlanList').value)
   $('craftJournal').close()
   openItemImport(item=>stageCraftResult(plan,item))
  }catch(error){recordError('craftPlanError',error)}
 }
 $('craftPlanUndo').onclick=()=>{
  try{
   const plan=latestCraftPlan($('craftPlanList').value)
   if(!plan.steps.length)return
   replaceCraftPlan(plan,undoCraftStep(plan))
   showCraftJournal(plan.id)
  }catch(error){recordError('craftPlanError',error)}
 }
 $('craftPlanLoad').onclick=()=>{
  try{
   const plan=latestCraftPlan($('craftPlanList').value),item=snapshotItem(craftCurrentItem(plan))
   const totals=craftPlanTotals(plan)
   loadItem(item)
   goals=plan.goals.map(goal=>({...goal}))
   need=plan.need
   locked=craftActiveLocks(plan,current())
   historyLocks[0]=[...locked]
   $('originalCost').value=plan.basePaid??''
   $('priorCost').value=totals.unknown?'':totals.crafting
   $('craftJournal').close()
   tab('route')
   $('calc').click()
   if(locked.length<plan.locked.length)msg('部分原保留詞綴已變動，請核對目前的保留條件。')
  }catch(error){recordError('craftPlanError',error)}
 }
}
