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
 compare('汙染附魔',enchantsOf(before).map(e=>e.text).join('、')||'無',enchantsOf(after).map(e=>e.text).join('、')||'無')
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

// 售出是計畫的終點，達標品與失敗品都可記錄。取消售出後才能繼續入帳。
function sellCraftPlan(plan,price,time){
 if(plan.sale)throw Error('這筆計畫已記錄售出')
 const income=craftRecordedCost(price)
 if(income==null)throw Error('請填寫實際售出淨收入')
 return {...plan,revision:plan.revision+1,sale:{price:income,time}}
}
function unsellCraftPlan(plan){
 if(!plan.sale)return plan
 const {sale,...rest}=plan
 return {...rest,revision:plan.revision+1}
}
// 有任何未填的支出時不計算盈虧，只提供已知投入的下限。
function craftPlanProfit(plan){
 const {exactTotal:invested,knownTotal}=craftPlanTotals(plan),income=plan.sale?.price??null
 const profit=income==null||invested==null?null:income-invested
 return {invested,knownTotal,income,profit,roi:profit==null||!(invested>0)?null:profit/invested,
  profitAtMost:income==null||invested!=null?null:income-knownTotal}
}
function craftProfitSummary(plans){
 const sold=plans.filter(plan=>plan.sale).map(craftPlanProfit),known=sold.filter(row=>row.profit!=null)
 const sum=key=>known.reduce((total,row)=>total+row[key],0)
 const invested=sum('invested'),profit=sum('profit')
 return {sold:sold.length,counted:known.length,losses:known.filter(row=>row.profit<-1e-9).length,
  invested,income:sum('income'),profit,roi:invested>0?profit/invested:null}
}

function addCraftStep(plan,item,materials,paid,time){
 if(plan.sale)throw Error('這筆計畫已售出，請先取消售出紀錄')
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
 if(plan.sale)throw Error('這筆計畫已售出，請先取消售出紀錄')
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

// 目標可在做裝途中調整，不影響已入帳的花費。
function retargetCraftPlan(plan,goals,need,locked){
 if(plan.sale)throw Error('這筆計畫已售出，請先取消售出紀錄')
 if(!goals.length||!Number.isInteger(need)||need<1||need>goals.length)throw Error('請先設定做裝目標')
 return {...plan,revision:plan.revision+1,goals:goals.map(goal=>({...goal})),need,locked:locked.map(craftModSignature)}
}
// 手動售價只適用目前這個狀態，再做一步就失效。白底價沿用到整個計畫。
function priceCraftPlan(plan,{sale=null,base=null}){
 return {...plan,revision:plan.revision+1,prices:{sale:craftRecordedCost(sale),base:craftRecordedCost(base),steps:plan.steps.length}}
}
function craftPlanPrices(plan){
 const saved=plan.prices
 return {base:saved?.base??null,sale:saved?.steps===plan.steps.length?saved.sale??null:null}
}
// 每次匯入查一次市集。以目前已達成的目標數為下限，同時找到同狀態的售價與可換購的半成品、成品。
function craftMarketRequest(item,goals){
 const hits=goals.filter(goal=>matches(item,goal)).length
 return {item,goals,scope:'type',rarity:'rare',atLeast:Math.max(1,hits)}
}
// 遊戲內的稀有裝備名稱不會因工藝改變，可用來辨認是同一件。
const sameCraftItem=(before,after)=>!!before.name&&before.name!==before.base&&before.name===after.name
