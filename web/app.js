'use strict'
initPools()
const $=id=>document.getElementById(id)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const pct=x=>(100*x).toFixed(2)+'%'
const num=x=>Number(x.toFixed(5))
const msg=s=>$('status').textContent=s
const hints=['將普通裝備升級為魔法並新增一條詞綴。','為魔法裝備補上一條詞綴。','將魔法裝備升級為稀有，新增一條詞綴。','為稀有裝備新增一條詞綴。','隨機移除一條詞綴。','隨機移除一條詞綴，再新增一條。']
const units=[{symbol:'D',price:6},{symbol:'C',price:5},{symbol:'Ex',price:3}]
const defaultUnit=units.findIndex(u=>u.symbol==='D')
$('units').innerHTML=units.map((u,n)=>'<button class="'+(n===defaultUnit?'active':'')+'">'+u.symbol+'</button>').join('')
const prices=[null,null,null,1,null,null,null]
const names=[...coins,'神聖石',...grades.slice(1).flatMap(g=>coins.filter((_,n)=>n!==4).map(c=>g+c))]
names.push(...materials)
names.push(...new Set(advancedMaterials.filter(x=>!names.includes(x))))
names.push(...socketNames,...extraCraftNames.filter(x=>!names.includes(x)),...retiredCrafts)
let grade=0
const coinIndex=a=>names.indexOf(grades[grade]+coins[a])
let historyItems=[],historyLocks=[],log=[],goals=[],locked=[],action,options=[],need=1,unit=defaultUnit,preference=0,restart=false
let plannerMode='sim'
const current=()=>historyItems.at(-1)
// 模擬用的裝備：保留的詞綴帶 kept 標記。路線規劃與實戰一律用 current()，照遊戲規則計算。
const simItem=()=>locked.length?{...current(),mods:current().mods.map(m=>locked.includes(m)?{...m,kept:true}:m)}:current()
const keepNote='「保留」只用在做裝模擬，這裡的機率與花費仍依遊戲規則計算。'
const rate=()=>prices[units[unit].price]
const money=v=>v===0?'0 '+units[unit].symbol:Number.isFinite(v)&&rate()>0?num(v/rate())+' '+units[unit].symbol:'未計價'
const divineMoney=v=>v===0?'0 D':Number.isFinite(v)&&prices[6]>0?num(v/prices[6])+' D':null
function materialPrice(name){const price=prices[names.indexOf(name)];return price>0?divineMoney(price):null}
function materialLabel(name){const price=materialPrice(name);return name+(price?'（'+price+'）':'')}
function usageDivineCost(usage,rebuilds=0,rebuildD=null){
 if(!(prices[6]>0)||rebuilds>0&&rebuildD==null)return null
 let cost=0
 for(const [name,count] of usage){const price=prices[names.indexOf(name)];if(!(price>0))return null;cost+=price*count/prices[6]}
 return Number.isFinite(cost)?cost+rebuilds*(rebuildD||0):null
}
function itemListCost(items){return usageDivineCost(items.map(name=>[name,1]))}
function formatDivineCost(value){return value==null?null:num(value)+' D'}
function formatQuantity(value){return Number.isFinite(value)?value.toLocaleString('zh-TW',{maximumFractionDigits:value<1?5:2}):'超出計算範圍'}
function budgetActive(){return $('budgetEnabled').checked}
const DEFAULT_OPERATIONS=2000
function operationLimit(){
 const input=$('maxOperations')
 return input.value!==''&&input.validity.valid&&+input.value>0?+input.value:DEFAULT_OPERATIONS
}
function askBasePrice(box,text='請填寫換底費用，未填時不會當成 0 元。確定免費才填 0。'){
 const note=document.createElement('p'),button=document.createElement('button')
 note.className='warn';note.textContent=text
 button.type='button';button.textContent='填寫底材價格';button.dataset.askBase=''
 button.onclick=()=>{$('baseCost').open=true;$(current().rarity===0?'swapBasePrice':'rebuild').focus()}
 box.replaceChildren(note,button)
}
function planningContext(){
 const enabled=budgetActive(),actual=Object.fromEntries(names.map((name,k)=>[name,prices[k]]))
 const priced=enabled||skipUnpriced||names.filter(name=>name!=='神聖石'&&!socketNames.includes(name)&&!extraCraftNames.includes(name)&&!(ESSENCE_RULES.some(r=>r.slug&&r.name===name)&&!legacyEssenceRules.some(r=>r.name===name))).every(name=>priceOf(actual,name))
 const priceMap=priced?actual:Object.fromEntries(names.map(name=>[name,1]))
 const limit=!enabled?Infinity:rate()>0&&$('budget').validity.valid&&+$('budget').value>0?+$('budget').value*rate():null
 const input=$('rebuild'),canRestart=restart
 // 未填底材價時不當成 0 元，避免推薦大量更換底材的路線。白底可沿用「白底價」。
 const base=current().rarity===0?optionalDivineInput('swapBasePrice'):null
 const rebuildD=canRestart?(input.value!==''?(input.validity.valid?+input.value:null):base):null
 const rebuildActual=rebuildD===0?0:rebuildD!=null&&prices[6]>0?rebuildD*prices[6]:null
 const needsBase=canRestart&&rebuildD==null
 // 沒有完整行情時以通貨數量比較，一件底材以一顆通貨計。
 const rebuild=!canRestart||needsBase?null:priced?(rebuildActual??(enabled?null:0)):1
 return {maxOperations:operationLimit(),needsBase,enabled,priced,actual,priceMap,limit,rebuild,rebuildD,rebuildActual,canRestart,preference:enabled?preference:0}
}
function updateBudgetVisibility(){
 $('budgetFields').hidden=!budgetActive();$('preference').hidden=!budgetActive()
}
// 目標選單：詞綴之後接著不占詞綴的收尾工藝。
const rows=()=>[...goalFamilies(current()),...finishFamilies(current())]
function safe(fn){return (...args)=>{try{const result=fn(...args);return result?.catch?result.catch(e=>msg(e.message)):result}catch(e){msg(e.message)}}}
function invalidate(){cancelPlanning();resetRepair();if(typeof resetComparisons==='function')resetComparisons();$('guideSteps').replaceChildren();$('legacy').hidden=true;$('routes').replaceChildren();$('batchResult').textContent='';resetRouteView();if(typeof combatChanged==='function')combatChanged()}
function loadItem(item){
 socketTarget=null
 clearPick()
 item=inferItemTiers(item)
 $('rebuild').value=''
 $('originalCost').value=''
 $('salePrice').value=''
 $('swapCurrentSale').value='';$('swapBasePrice').value=''
 $('priorCost').value=''
 if(typeof clearQuotes==='function')clearQuotes()
 // 舊書籤可能存有換界石。
 if(waystoneBase(item.base))item={...item,block:waystoneNotice}
 historyItems=[item];historyLocks=[[]];goals=[];locked=[];log=[];need=1;action=null
 $('family').value=''
 filterFamilies();render()
 syncBase(item);msg(item.block||'已載入 '+item.base)
}
function filterFamilies(){
 const select=$('family'),selected=select.value
 const groups=new Map(),slug=baseMap[current().base]
 rows().forEach((f,n)=>{
  if(f.finish){
   const category=finishNames[f.finish]
   if(!groups.has(category))groups.set(category,[])
   groups.get(category).push(new Option('【'+category+'】'+f.title,String(n)))
   return
  }
  const side=sideName[f.side]
  if(!side)return
  const rune=f.socketCraft?runeForGoal(current(),f.key):null
  const hybrid=hybridFamily(slug,f),source=rune?'符文':f.blood?'血鍛':f.abyss?'褻瀆':f.liquid?'液態情感':f.essenceOnly?'精髓':''
  const category=(source||(hybrid?'複合':'普通'))+side
  const label='【'+category+(source&&hybrid?' · 複合':'')+'】'+familyTitleText(slug,f)+(rune?hasSocketAugment(current(),rune.id)?'':'（需鑲 '+rune.name+'）':craftLabel(goalCraft(current(),{key:f.key,side:f.side,min:0,tier:0})))
  if(!groups.has(category))groups.set(category,[])
  groups.get(category).push(new Option(label,String(n)))
 })
 select.replaceChildren()
 for(const category of ['普通前綴','普通後綴','複合前綴','複合後綴','符文前綴','符文後綴','褻瀆前綴','褻瀆後綴','血鍛前綴','血鍛後綴','精髓前綴','精髓後綴','液態情感前綴','液態情感後綴',...Object.values(finishNames)]){
  if(!groups.has(category))continue
  const group=document.createElement('optgroup')
  group.label=category
  group.append(...groups.get(category))
  select.append(group)
 }
 select.disabled=!select.options.length
 if(select.disabled)select.add(new Option('沒有符合的詞綴',''))
 else if([...select.options].some(option=>option.value===selected))select.value=selected
 tiers()
}
function tierRange(t){
 const lines=t.statText.split('\n')
 if(t.fixed||!ranges(t).length||!t.statText.match(/\d/) && t.valueRange?.[0]===1&&t.valueRange?.[1]===1)return '固定效果'
 return ranges(t).map(([lo,hi],n)=>{
  const value=lo===hi?String(lo):lo+'～'+hi
  return value+(lines[n]?.includes('%')?'%':'')
 }).join(' / ')
}
function tiers(){
 const f=rows()[$('family').value],slug=baseMap[current().base],hybrid=f&&hybridFamily(slug,f)
 $('tier').disabled=$('min').disabled=$('add').disabled=!f
 $('tier').classList.toggle('wide',!!f?.tiers.some(t=>ranges(t).length>1))
 // 複合詞逐項列出範圍；最低數值只看第一項，另一項用階級限制。
 $('min').placeholder=hybrid?'最低數值（第一項）':'最低數值'
 $('min').disabled||=f?.finish==='socket'
 $('tier').disabled||=!!f?.finish
 $('tier').innerHTML='<option value="0">'+(f?.finish?(f.tiers[0]?'範圍 '+tierRange(f.tiers[0]):'固定效果'):'不限階級')+'</option>'+(f&&!f.finish?orderedTiers(f).map(t=>'<option value="'+t.displayTier+'">T'+t.displayTier+' 以上（'+esc(hybrid&&hybridTierText(slug,f,t)||tierRange(t))+'）'+(t.ilvlReq>current().level?' · 需物等 '+t.ilvlReq:'')+'</option>').join(''):'')
}
function modTierLabel(mod,item=current()){
 const prefix=mod.side==='prefix'?'P':mod.side==='suffix'?'S':'T'
 const family=allFamilies(item).find(f=>f.key===mod.key)
 function format(tier){
  const t=family?.tiers.find(t=>t.displayTier===tier)
  const bounds=t&&!t.fixed&&!family?.blood?ranges(t):[]
  const range=bounds.map(([lo,hi])=>lo===hi?String(lo):lo+'–'+hi).join(' / ')
  return prefix+tier+(range?' ['+range+']':'')
 }
 const tier=mod.tier?format(mod.tier):mod.tierCandidates?.map(format).join(' / ')||''
 const marker=mod.fractured?'破裂':mod.crafted?'工藝':mod.desecrated?'褻瀆':''
 if(mod.crafted){
  const rule=ESSENCE_RULES.find(r=>r.id===mod.essence)
  if(rule?.range){
   const bounds=rule.ranges||[rule.range]
   return marker+(bounds.length?' ['+bounds.map(([lo,hi])=>lo===hi?String(lo):lo+'–'+hi).join(' / ')+']':'')
  }
 }
 return marker?marker+(tier&&!mod.crafted?' '+tier:''):tier||'待核'
}
$('family').onchange=tiers
function renderCurrencyBill(){
 const usage=new Map()
 for(const k of log.flat())usage.set(k,(usage.get(k)||0)+1)
 const missing=[...usage].filter(([k])=>!(prices[k]>0))
 const spent=[...usage].reduce((sum,[k,count])=>sum+(prices[k]>0?prices[k]*count:0),0)
 const total=usage.size===0?'0 D':missing.length===usage.size?null:divineMoney(spent)
 $('total').innerHTML='<span>'+log.length+' 步 · '+(missing.length?'已計價支出':'總通貨支出')+'</span><b>'+esc(total??'未計價')+'</b>'+(missing.length?'<small>'+missing.length+' 種通貨缺價</small>':'')
 $('currencyUsage').innerHTML=[...usage].map(([k,count])=>'<span class="currency-usage" title="'+esc(materialLabel(names[k])+(prices[k]>0?'':' · 未計價'))+'" aria-label="'+esc(names[k]+' × '+count)+'">'+materialIcon(names[k])+'<b>×'+count+'</b></span>').join('')||'<small>尚無使用通貨</small>'
 $('currencySteps').innerHTML=log.map(entry=>{
  const indices=[entry].flat()
  return '<li>'+(indices.length?indices.map(k=>'<span>'+materialIcon(names[k])+esc(materialLabel(names[k]))+'</span>').join(' ＋ '):'未消耗通貨')+'</li>'
 }).join('')
 $('currencyHistory').hidden=!log.length
}
// 做裝模擬、路線規劃與實戰共用的裝備畫面。view 為 true 時只供檢視，不含保留與工藝按鈕。
function gearHtml(i,sim,view=false){
 const cap=side=>i.rarity===2?rareCap(i,side):i.rarity===1?1:0
 const sockets=socketSlots(i)||[]
 const artwork=baseMap[i.base]?'<div class="gear-artwork">'+bootIcon(i.base)+(sockets.length?'<div class="gear-sockets">'+sockets.map((s,n)=>view?'<span class="gear-socket '+(s?'filled':'')+'" title="'+esc(s?.name||'空插槽')+'">'+(s?materialIcon(s.name):'')+'</span>':'<button type="button" data-socket-target="'+n+'" class="gear-socket '+(s?'filled ':'')+(socketTarget===n?'active':'')+'" title="'+esc(s?.name||'空插槽')+'">'+(s?materialIcon(s.name):'')+'</button>').join('')+'</div>':'')+'</div>':''
 let html='<div class="item">'+artwork+'<b>'+esc(i.name||i.base)+'</b>'+esc(i.name&&i.name!==i.base?i.base:'')+'<br><small>'+(rarities[i.rarity]||'未知')+'　·　物品等級 '+i.level+'</small></div>'
 if(i.extra.length)html+='<small>'+i.extra.map(esc).join('<br>')+'</small>'
 const q=qualityState(i),material=qualityMaterial(i)
 if(q.amount&&material&&!['catalyst','refined'].includes(material))html+='<p>品質效果：'+esc(material==='護甲片'?'防禦值':material==='磨刀石'?'物理傷害':material==='奧術蝕刻師'?'賦予技能品質':'恢復量')+' +'+q.amount+'%</p>'
 for(const enchant of enchantsOf(i))html+='<p class="warn">汙染附魔：'+esc(enchant.text)+(enchant.upgraded?'（已升級）':'')+'</p>'
 for(const side of ['prefix','suffix',undefined]){
  const mods=i.mods.filter(m=>m.side===side)
  if(!mods.length&&!cap(side))continue
  if(!side&&!mods.length)continue
  html+='<h3 class="'+side+'">'+(side==='prefix'?'前綴':side?'後綴':'未分類')+'<small>'+mods.length+(cap(side)&&side?' / '+cap(side):'')+'</small></h3>'
  for(const m of mods){
   const detail=m.tierSource==='inferred'?'依物品等級與詞綴數值推估':m.tierCandidates?.length?'多個階級符合此數值，需進階複製確認':''
   const index=i.mods.indexOf(m),mark=m.forgemark,selectable=!view&&selection?.kind==='blood'&&bloodChoices(sim).some(c=>c.name===selection.name&&c.modIndex===index&&!c.reason)
   const boosted=catalystValue(i,m)
   const text=mark?(mark.grade===4?'鮮血標記':'熔爐標記 · '+forgeMaterial(i,{mod:m,...mark}))+'（'+sideName[side]+'）':m.text
   html+='<div class="line '+side+(mark?' marked':!view&&locked.includes(m)?' kept':'')+(selectable?' mark-selectable':'')+(selectable&&selection.modIndex===index?' mark-selected':'')+'"><em title="'+esc(detail)+'">'+esc(mark?(mark.grade===4?'B?':'F?'):modTierLabel(m))+'</em>'+(selectable?'<button class="mark-affix" data-mark="'+index+'" aria-pressed="'+(selection.modIndex===index)+'">'+esc(text)+'</button>':'<span>'+esc(text)+(boosted!==m.value?' <small>（品質後 '+esc(boosted)+'）</small>':'')+'</span>')+(view||mark||m.abyssMark?'':'<button data-lock="'+index+'" class="'+(locked.includes(m)?'active':'')+'" aria-pressed="'+locked.includes(m)+'" title="'+(locked.includes(m)?'點一下取消保留':'模擬時任何工藝都不會動到這條詞綴')+'">'+(locked.includes(m)?'已保留':'保留')+'</button>')+'</div>'
  }
  if(!mods.length)html+='<small>尚無詞綴</small>'
 }
 if(!view&&pendingForgeMarks(i).length)html+='<button id="reforgeBench" class="gold">重鑄台（'+pendingForgeMarks(i).length+' 個標記）</button>'
 if(i.jewelSocket){
  if(!view)html+='<button id="previewJewelSocket">試裝書籤珠寶</button>'
  if(i.socketedJewel)html+='<ul>'+i.socketedJewel.mods.map(mod=>'<li>'+esc(mod.text)+'</li>').join('')+'</ul>'
 }
 if(socketPoolWarning(i))html+='<p class="warn">'+esc(socketPoolWarning(i))+'</p>'
 if(i.block)html+='<p class="warn">'+esc(i.block)+'</p>'
 else if(typeof verifiedSpecialBases!=='undefined'&&verifiedSpecialBases[i.base])html+='<p>此基底的自然詞池已與 CoE、PoB 及遊戲資料核對。</p>'
 if(i.mods.some(m=>!m.forgemark&&!m.tier&&!m.crafted&&!m.desecrated))html+='<p>部分詞綴階級尚未能唯一確認，請用 Ctrl+Alt+C 複製進階說明。</p>'
 return html
}
// 只供檢視的裝備，置中並註明是哪一件。
const gearView=(item,title)=>'<div class="gear-view" data-rarity="'+item.rarity+'"><small class="gear-title">'+esc(title)+'</small>'+gearHtml(item,item,true)+'</div>'
function render(){
 if($('rebuild').dataset.step!==String(log.length))$('rebuild').value=''
 $('rebuild').dataset.step=log.length
 $('rebuild').placeholder=current().rarity===0?'同白底價':'未填'
 invalidate()
 const i=current(),sim=simItem(),valid=actions(i).filter(a=>a!==4||!grade)
 if(!valid.includes(action))action=valid[0]
 $('gear').innerHTML=gearHtml(i,sim)
 $('undo').disabled=$('reset').disabled=!log.length
 $('past').textContent=log.length?'紀錄　'+log.map(a=>[a].flat().map(k=>names[k]).join(' ＋ ')||'重鑄台').join(' → '):''
 $('tools').innerHTML=coins.map((c,n)=>'<button data-action="'+n+'" '+(!valid.includes(n)?'disabled':'')+' class="'+(action===n?'active':'')+'">'+orbIcon(n,grade)+(n===4?'':grades[grade])+c+'</button>').join('')
 $('pickPanel').hidePopover()
 const preview=workshopPreview(sim)
 options=preview?(preview.rows||[]):outcomes(sim,action,grade)
 $('hint').textContent=($('guide').checked?hints[action]||'':'')+(action<4?'':!options.length?' '+nothingLeft(sim,'沒有可用的結果')+'。':locked.length?' 保留的詞綴不會變動。':' 可能失去原有詞綴。')
 if(grade&&action!=null&&$('guide').checked)$('hint').textContent+=' 詞綴等級下限 '+floorFor(action,grade)+'，不足時保留該類最高可用階級。'
 const groups=new Map()
 for(const o of options){
  const key=o.f?.title||'移除 '+i.mods[o.remove].text
  if(!groups.has(key))groups.set(key,{p:0,tiers:new Map()})
  const g=groups.get(key);g.p+=o.p
  if(o.t){
   const t='T'+o.t.displayTier+'　'+tierRange(o.t)+'　需求 '+o.t.ilvlReq
   g.tiers.set(t,{displayTier:o.t.displayTier,p:(g.tiers.get(t)?.p||0)+o.p})
  }
 }
 $('sum').textContent=groups.size?groups.size+' 類 · '+weightModelLabel(i):''
 $('odds').innerHTML=[...groups].sort((a,b)=>b[1].p-a[1].p).map(([key,g])=>
  '<details><summary style="--p:'+pct(g.p)+'"><b>'+pct(g.p)+'</b><u></u><span>'+esc(key)+'</span></summary>'+
  [...g.tiers].sort((a,b)=>tierOrder(a[1],b[1])).map(([t,{p}])=>'<div class="line"><span>'+esc(t)+'</span>'+pct(p)+'</div>').join('')+'</details>').join('')||'<p>暫無可用工藝或已知權重。</p>'
 $('apply').disabled=$('batch').disabled=!options.length
 $('goals').innerHTML=goals.map((g,n)=>'<div class="line '+esc(g.side)+'"><em class="goal-side">'+esc(g.finish?finishNames[g.finish]:g.instill?'滴注':g.stat?'數值':sideName[g.side]||'未分類')+'</em><span class="'+(matches(i,g)?'ok':'')+'">'+(matches(i,g)?'✓ ':'○ ')+esc((g.finish?g.instill:g.title).replace(/\n/g,'＋'))+(g.tier?' T'+g.tier+' 以上':'')+(g.min?' ≥ '+g.min:'')+(g.stat?'':esc(craftLabel(goalCraft(i,g))))+'</span><button data-del="'+n+'">移除</button></div>').join('')||'<p>選擇詞綴、最低數值或可接受的階級。</p>'
 $('need').innerHTML=goals.map((g,n)=>'<option '+(n+1===need?'selected':'')+'>'+(n+1)+'</option>').join('')
 $('add').disabled=!rows()[$('family').value]
 drawInstillGoal()
 drawStatGoal()
 renderCurrencyBill()
 updatePreview(i)
 drawWorkshop(preview)
 if(typeof drawModTable==='function')drawModTable()
 if(typeof queueSession==='function')queueSession()
}
$('gear').onclick=safe(e=>{
 const socket=e.target.closest('[data-socket-target]')
 if(socket){socketTarget=+socket.dataset.socketTarget;clearPick();render();const button=$('craftRows').querySelector('[data-section="socket"]');if(button)showPicks(button);return}
 if(e.target.closest('#previewJewelSocket'))return openJewelSocketDialog()
 if(e.target.closest('#reforgeBench'))return commitStep(reforgePending(simItem()),[],'已重鑄所有標記')
 const mark=e.target.closest('[data-mark]')
 if(mark)return selectForgeAffix(+mark.dataset.mark)
 const m=current().mods[e.target.dataset.lock]
 if(m){locked=locked.includes(m)?locked.filter(x=>x!==m):[...locked,m];historyLocks[log.length]=[...locked];render()}
})
$('tools').onclick=e=>{const special=e.target.closest('button[data-material]');if(special&&!special.disabled){if(special.dataset.section==='blood')selectForgeMaterial(special.dataset.material);else if(special.dataset.section==='finishing')selectFinishing();else if(special.dataset.section==='corruption')selectCorruption();else if(special.dataset.section==='alchemy')selectAlchemy();else if(['vaal','chance'].includes(special.dataset.section))selectDirect(special.dataset.section,special.dataset.material);else showPicks(special);return}const b=e.target.closest('button[data-action]');if(b&&!b.disabled){clearPick();action=+b.dataset.action;render()}}
$('apply').onclick=safe(()=>{
 if(selection)return usePick()
 if(pendingForgeMarks(current()).length)throw Error('請先重鑄標記')
 commitStep(roll(simItem(),action,options),[names[coinIndex(action)]])
})
function rewind(n){
 socketTarget=null
 clearPick()
 historyItems.length=n+1;historyLocks.length=n+1;log.length=n;locked=(historyLocks[n]||[]).filter(m=>current().mods.includes(m));render();msg('已復原');refreshCraftAnalysis()
}
$('undo').onclick=()=>rewind(log.length-1)
$('reset').onclick=()=>rewind(0)
$('batch').onclick=safe(async()=>{
 if(plannerJob?.kind==='batch'){cancelPlanning(true);$('batchResult').textContent='已取消試算';return}
 if(!goals.length)throw Error('請先在右側新增目標')
 if(goals.some(g=>g.instill||(rows().find(f=>f.key===g.key)?.abyss||rows().find(f=>f.key===g.key)?.essenceOnly)))throw Error('特殊工藝目標請使用路線規劃')
 $('batchResult').textContent='正在背景試算 10,000 次…'
 const task=runPlanning('batch',{...planningPayload(),item:simItem(),action,options},'正在背景批次試算…')
 if(plannerJob?.kind==='batch')$('batch').textContent='取消試算'
 const result=await task
 if(!result)return
 const {hits}=result
 $('batchResult').textContent='單步達標 '+hits+' / 10,000（'+pct(hits/10000)+'），未變更裝備。'+(locked.length?'已依保留計算，保留的 '+locked.length+' 條詞綴不會變動。':'')
})
// 增減目標的唯一入口。互相衝突的目標仍可並存（例如只要達成其中一項），原因由 goalConflict 說明。
function addGoal(goal){
 if(goals.some(g=>g.key===goal.key))throw Error('目標已存在，請移除後重新設定')
 if(goal.instill&&!goal.finish&&goals.some(g=>g.instill&&!g.finish))throw Error('一次只能規劃一個滴注目標，請先移除原目標')
 goals.push(goal);need=goals.length;render()
}
function removeGoal(key){
 const at=goals.findIndex(g=>g.key===key)
 if(at<0)return
 goals.splice(at,1);need=Math.min(need,goals.length);render()
}
$('add').onclick=safe(()=>{
 const f=rows()[$('family').value]
 if(!f)throw Error('請先選擇目標詞綴')
 if(!$('min').validity.valid)throw Error('請輸入有效數值')
 addGoal(familyGoal(current(),f,{tier:+$('tier').value,min:+$('min').value}))
 $('min').value='';msg('目標已新增')
})
function drawInstillGoal(){
 const available=instillChoices(current()).length>0,list=$('instillGoal')
 $('instillGoalBox').hidden=!available
 if(available&&!list.options.length)list.append(new Option('選擇核心天賦…',''),...[...new Set(INSTILLS.map(r=>r.name))].map(name=>new Option(name,name)))
}
// 計算後的 DPS、防禦與偽屬性可作為目標。只列出目前裝備支援的項目。
function drawStatGoal(){
 const item=current(),base=baseChoices(item),pseudo=pseudoChoices(item),select=$('statGoal'),choices=[...base,...pseudo]
 const equipment=/Swords|Axes|Maces|Bows|Daggers|Claws|Spears|Flails|Quarterstaves|Talismans|Boots|Gloves|Helmets|Body_Armours|Shields|Targes|Bucklers|Foci/.test(baseMap[item.base]||'')
 $('statGoalBox').hidden=!equipment&&!choices.length
 const key=choices.join()
 if(select.dataset.choices!==key){
  const kept=select.value
  select.dataset.choices=key
  select.replaceChildren(...[['偽屬性',pseudo],[base===WEAPON_STATS?'武器 DPS':'防禦總值',base]].filter(([,list])=>list.length).map(([label,list])=>{
   const group=document.createElement('optgroup')
   group.label=label;group.append(...list.map(name=>new Option(STAT_LABELS[name],name)))
   return group
  }))
  if(choices.includes(kept))select.value=kept
 }
 select.disabled=$('statMin').disabled=$('addStatGoal').disabled=!choices.length
 drawStatNow()
}
function drawStatNow(){
 const item=current(),stat=$('statGoal').value,value=stat&&itemStat(item,stat)
 $('statNow').textContent=!stat?'此基底缺少基礎數值，無法計算 DPS 或防禦。':'目前 '+(PSEUDO[stat]?showStat(stat,value):statSummary(item)+(WEAPON_STATS.includes(stat)?'。不含暴擊與角色加成':''))+'。'
}
$('statGoal').addEventListener('change',drawStatNow)
$('addStatGoal').onclick=safe(()=>{
 const stat=$('statGoal').value,input=$('statMin')
 if(!statChoices(current()).includes(stat))throw Error('此裝備無法使用這個目標')
 if(!input.validity.valid||!(+input.value>0))throw Error('請輸入大於 0 的目標數值')
 addGoal(statGoal(stat,+input.value))
 input.value='';msg('目標已新增')
})
$('addInstillGoal').onclick=safe(()=>{
 const name=$('instillGoal').value,recipes=INSTILLS.filter(r=>r.name===name).map(r=>r.items)
 if(!recipes.length)throw Error('請從清單選擇滴注核心天賦')
 addGoal({key:'instill|'+name,instill:name,recipes,title:'滴注 '+name,side:'instill',min:0,tier:0})
 $('instillGoal').value='';msg('滴注目標已新增')
})
$('goals').onclick=e=>{if(e.target.dataset.del!=null)removeGoal(goals[+e.target.dataset.del]?.key)}
// 手動報價保留到使用者清除，更新行情不覆蓋。
const manualPrices=new Set()
$('need').onchange=()=>{need=+$('need').value;invalidate()}
function tab(mode){
 closeModLookup();closeRegexPanel()
 if(mode!==plannerMode)cancelPlanning()
 const combat=mode==='combat'
 if(!combat)leaveCombat()
 plannerMode=mode
 const plan=mode!=='sim',route=mode==='route'
 layout(plan,false,route,combat)
 $('planGrade').textContent=(grades[grade]||'一般')+'通貨 · 可在做裝模擬切換'
 $('plannerTitle').textContent=route?'路線規劃':'步驟模擬'
 $('calc').textContent=route?'產生製作路線':'分析下一步工藝'
 $('repairPanel').hidden=!route;$('swapPanel').hidden=!route;for(const node of document.querySelectorAll('.route-only'))node.hidden=!route;$('routeSteps').hidden=!route;$('guideSteps').hidden=route
 $('legacy').hidden=route||!$('routes').children.length
 $('sim').classList.toggle('active',!plan);$('plan').classList.toggle('active',mode==='steps');$('combat').classList.toggle('active',combat);$('routePlan').classList.toggle('active',route)
 if(route&&!$('routeSteps').children.length)resetRouteView()
 if(combat)enterCombat()
}
$('sim').onclick=()=>tab('sim')
$('plan').onclick=()=>tab('steps')
$('routePlan').onclick=()=>tab('route')
$('combat').onclick=safe(()=>tab('combat'))
$('goPlan').onclick=()=>{tab('route');$('calc').click()}
const preferenceStorage='poecraft.preferences.v1'
function savePreferences(){
 try{
  localStorage.setItem(preferenceStorage,JSON.stringify({
   guide:$('guide').checked,grade,unit,preference,restart,
   budgetEnabled:budgetActive(),budget:$('budget').value,maxOperations:$('maxOperations').value
  }))
 }catch{}
}
function restorePreferences(){
 let saved
 try{saved=JSON.parse(localStorage.getItem(preferenceStorage)||'null')}catch{return}
 if(!saved||typeof saved!=='object')return
 if(typeof saved.guide==='boolean')$('guide').checked=saved.guide
 if(typeof saved.budgetEnabled==='boolean')$('budgetEnabled').checked=saved.budgetEnabled
 if(typeof saved.budget==='string'&&(saved.budget===''||Number.isFinite(+saved.budget)&&+saved.budget>=0))$('budget').value=saved.budget
 if(typeof saved.maxOperations==='string'&&Number.isInteger(+saved.maxOperations)&&+saved.maxOperations>0)$('maxOperations').value=saved.maxOperations
 if(Number.isInteger(saved.grade)&&saved.grade>=0&&saved.grade<grades.length)grade=saved.grade
 if(Number.isInteger(saved.unit)&&saved.unit>=0&&saved.unit<units.length)unit=saved.unit
 if(Number.isInteger(saved.preference)&&saved.preference>=0&&saved.preference<3)preference=saved.preference
 if(typeof saved.restart==='boolean')restart=saved.restart
 for(const [id,n] of [['grades',grade],['units',unit],['preference',preference],['restart',+restart]])
  [...$(id).children].forEach((b,index)=>b.classList.toggle('active',index===n))
}
function choose(id,fn){
 const buttons=[...$(id).children]
 buttons.forEach((b,n)=>b.onclick=safe(()=>{
  fn(n);buttons.forEach(x=>x.classList.toggle('active',x===b));savePreferences();invalidate()
 }))
}
choose('grades',n=>{clearPick();grade=n;render()})
choose('preference',n=>preference=n)
choose('restart',n=>restart=!!n)
choose('units',n=>{
 const from=rate(),to=prices[units[n].price]
 if(from>0&&to>0&&$('budget').value!=='')$('budget').value=num(+$('budget').value*from/to)
 unit=n;render()
})
$('rebuild').oninput=invalidate
$('originalCost').oninput=invalidate
$('priorCost').oninput=invalidate
$('maxOperations').oninput=()=>{savePreferences();invalidate()}
$('budget').oninput=()=>{savePreferences();invalidate()}
$('budgetEnabled').onchange=()=>{savePreferences();updateBudgetVisibility();render()}
restorePreferences()
updateBudgetVisibility()
$('cancelPlanning').onclick=()=>cancelPlanning(true)
$('calc').onclick=safe(async()=>{
 invalidate()
 if(plannerMode==='route'){await showRoutePlan();return}
 if(await showGuide()===false)return
 const context=planningContext()
 if(socketPoolWarning(current())||!context.enabled||context.limit==null||!goals.length||current().block||goals.some(g=>g.instill||(rows().find(f=>f.key===g.key)?.abyss||rows().find(f=>f.key===g.key)?.essenceOnly))||current().mods.some(m=>m.desecrated)||achieved(current(),goals,need))return
 const table=coins.map((_,a)=>prices[coinIndex(a)])
 const results=await runPlanning('legacy',{...planningPayload(context),table,preference},'正在背景比較一般通貨…')
 if(!results||plannerMode!=='steps')return
 $('legacy').hidden=false
 $('routes').innerHTML='<p>通貨選擇　'+(grades[grade]||'一般')+'。每條路線 600 次，每次最多 36 步。每次達標成本為總花費除以成功次數，僅供比較。損失指移除至少一條原詞綴。</p>'+results.map(r=>
  '<div class="card"><b>'+r.name+'</b><p>'+r.explain+'</p>'+(r.missing.length?'缺少行情　'+r.missing.map(c=>grades[grade]+c).join('、'):
  '達標 '+pct(r.hits/r.samples)+'　損失 '+pct(r.loss)+'<br>平均支出 '+money(r.cost)+'<br>每次達標成本 '+(r.hits?money(r.perHit):'未觀察到成功')+'<p>'+r.use.map(([c,k])=>grades[grade]+c+' × '+k.toFixed(2)).join(' → ')+'</p>'+(r.capped?'達步數上限 '+r.capped+' 次':''))+'</div>').join('')
})
$('settings').onclick=()=>$('config').showModal()
$('guide').onchange=()=>{savePreferences();render()}
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close())
$('prices').innerHTML=names.map((n,k)=>k===3?'':'<label'+(retiredCrafts.includes(n)?' hidden data-retired':'')+'><span class="price-material">'+materialIcon(n)+esc(n)+'</span><input id="price'+k+'" type="number" min="0" step="any" placeholder="尚無報價"></label>').join('')
function filterPrices(){$('priceNone').hidden=filterItems([...$('prices').children].filter(row=>!('retired' in row.dataset)),searchTerms($('priceFind')),row=>row.querySelector('.price-material'))>0}
liveSearch($('priceFind'),filterPrices)
$('prices').oninput=e=>{
 const n=Number(e.target.id.slice(5))
 prices[n]=+e.target.value>0?+e.target.value:null
 historyPending.delete(globalThis.MARKET_PAGES?.[names[n]])
 manualPrices[prices[n]?'add':'delete'](names[n])
 e.target.title=prices[n]?'手動報價':''
 $('source').textContent='手動報價會保留，更新行情不會覆蓋。清空欄位後再更新，即改用台服行情。'
 refreshPrices()
}
// 開啟時的背景更新不打斷操作：只更新金額，不清除計算結果或關閉選單。
let quietPrices=false
function refreshPrices(quiet=false){
 if(quiet)renderCurrencyBill();else render()
 if(typeof savePrices==='function')savePrices()
}
function finishFetch(){
 $('fetch').disabled=false
 if(quietPrices)msg('台服行情已在背景更新，重新計算後採用新價格')
 quietPrices=false
}
const priceAge=()=>!quotesAt?'':'上次行情更新於 '+new Date(quotesAt).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'})+'（'+(hours=>hours<1?'不到 1 小時':hours<48?Math.floor(hours)+' 小時':Math.floor(hours/24)+' 天')((Date.now()-quotesAt)/36e5)+'前）'
function failFetch(text){
 quietPrices=false;$('fetch').disabled=false;currentMarket=null
 const note=text+(quotesAt?'。沿用上次價格，'+priceAge():'')
 $('source').textContent=note;msg(note)
}
const historyStorage='poecraft.tw.1.0.currency-history.v1'
let historicalQuotes={}
try{historicalQuotes=JSON.parse(localStorage.getItem(historyStorage)||'{}')||{}}catch{}
let currentMarket=null,historyPending=new Map(),historyUpdated=0
const marketDate=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
function updateMarketHistory(quoted){
 const date=marketDate(),cutoff=new Date(Date.now()-30*864e5).toISOString().slice(0,10)
 let historicalCount=0
 names.forEach((name,k)=>{
  if(k===3)return
  const records=Object.entries(historicalQuotes[name]||{}).filter(([d,v])=>d>=cutoff&&Number.isFinite(v)&&v>0)
  const days=Object.fromEntries(records)
  if(manualPrices.has(name)){historicalQuotes[name]=days;return}
  if(quoted.has(name)&&prices[k]>0){
   if(prices[6]>0&&name!=='神聖石')days[date]=prices[k]/prices[6]
  }else if(records.length&&prices[6]>0&&name!=='神聖石'){
   prices[k]=records.reduce((sum,[,v])=>sum+v,0)/records.length*prices[6]
   $('price'+k).value=num(prices[k]);$('price'+k).title='近 30 日歷史平均（'+records.length+' 日，D 計價）'
   historicalCount++
  }
  historicalQuotes[name]=days
 })
 try{localStorage.setItem(historyStorage,JSON.stringify(historicalQuotes))}catch{}
 return historicalCount
}
function setMarketQuote(name,k,price,source='當前成交'){
 if(manualPrices.has(name))return
 prices[k]=price;$('price'+k).value=num(price);$('price'+k).title=source
 currentMarket?.add(name)
}
const bridge=window.chrome?.webview
for(const [id,message] of [['hotkeyRecord','hotkeyRecord'],['hotkeyCheck','hotkeyCheck'],['hotkeyReset','hotkeyReset']]){
 $(id).disabled=!bridge;$(id).onclick=()=>bridge?.postMessage(message)
}
$('updateCheck').disabled=!bridge
$('assetCache').disabled=!bridge
$('updateCheck').onclick=()=>bridge?.postMessage('updateCheck')
$('updateInstall').onclick=()=>{
 $('updateInstall').disabled=true
 $('updateCheck').disabled=true
 bridge?.postMessage('updateInstall')
}
$('assetCache').onclick=()=>bridge?.postMessage('assetCache')
function fetchRates(quiet=false){
 if(!bridge)return
 quietPrices=quiet;$('fetch').disabled=true
 $('source').textContent=quiet?$('source').textContent+' 正在背景更新行情…':'正在讀取流亡2編年史…'
 bridge.postMessage('rates')
}
$('fetch').onclick=()=>fetchRates()
let itemImportHandler=null
function openItemImport(handler=null){
 itemImportHandler=handler
 $('importText').value=''
 $('importError').hidden=true
 $('importDialog').showModal()
 $('importText').focus()
}
$('paste').onclick=()=>openItemImport()
$('importDialog').addEventListener('close',()=>{itemImportHandler=null})
$('importText').oninput=()=>{$('importError').hidden=true}
$('importConfirm').onclick=()=>{
 try{
  const item=parse($('importText').value)
  if(itemImportHandler){
   const after=itemImportHandler(item)
   itemImportHandler=null
   $('importDialog').close()
   after()
  }else{
   acceptItem(item)
   $('importDialog').close()
  }
 }catch(error){
  $('importError').textContent=error.message
  $('importError').hidden=false
 }
}
// 在實戰分頁匯入，代表做完一步的結果，不會蓋掉模擬中的裝備。
function acceptItem(item){if(plannerMode==='combat')combatImport(item);else loadItem(item)}
const receive=safe(text=>acceptItem(parse(text)))
document.addEventListener('paste',e=>{if(!e.target.closest?.('input,textarea,[contenteditable]')&&!document.querySelector('dialog[open]')){e.preventDefault();receive(e.clipboardData.getData('text/plain'))}})
document.addEventListener('keydown',e=>{
 if(e.ctrlKey&&e.key.toLowerCase()==='z'&&e.target.tagName!=='INPUT'&&!document.querySelector('dialog[open]'))$('undo').click()
})
bridge?.addEventListener('message',e=>{
 const n=e.data.indexOf('\n'),kind=e.data.slice(0,n),s=e.data.slice(n+1)
 if(kind==='hotkeyValue')$('importHotkeyValue').textContent=$('importHotkeyBadge').textContent=s
 if(kind==='marketReply')receiveMarketReply(s)
 if(kind==='pobReply')receivePobReply(s)
 if(kind==='hotkeyStatus')$('hotkeyStatus').textContent=s
 if(kind==='hotkeyNotice')msg(s)
 if(kind==='updateVersion'){$('appVersion').textContent=s;showReleaseNotes(s)}
 if(kind==='updateState'){
  const split=s.indexOf('\n'),state=s.slice(0,split)
  $('updateStatus').textContent=s.slice(split+1)
  $('updateCheck').disabled=state==='checking'||state==='installing'
  $('updateInstall').disabled=state!=='available'
 }
 if(kind==='assetState'){
  $('assetStatus').textContent=s
  const notice=$('assetNotice')
  const ready=s.includes('已備妥')
  notice.hidden=ready
  notice.textContent=ready?'':s.startsWith('下載本機圖示')?s:s.includes('失敗')?'素材未齊 · 設定內重試':'正在檢查本機素材…'
 }
 if(kind==='assetMap'){try{updateArtworkMap(JSON.parse(s))}catch{}}
 if(kind==='assetReady'){
  if(s==='fonts')refreshCachedFonts()
  else refreshArtwork(s)
 }
 if(kind==='item'){
  if($('importDialog').open){$('importText').value=s;$('importError').hidden=true}
  else receive(s)
 }
 if(kind==='error'&&s.startsWith('行情連線失敗'))failFetch(quotesAt?'行情更新失敗':s)
 else if(kind==='error'){msg(s);$('fetch').disabled=false;if($('config').open)$('source').textContent=s}
 if(kind==='divineRates'){
  let finished=false
  const day=daily(s,prices[6]>0?{DIV:{v:prices[6]}}:{},'神聖石')
  let updated=0
  names.forEach((name,k)=>{
   if(k!==3&&k!==5&&k!==6&&day[name]>0){
    setMarketQuote(name,k,day[name]*prices[6],'當前神聖石成交');updated++
   }
  })
  $('source').textContent+=updated?' 神聖石直接成交更新 '+updated+' 項。':' 無可用神聖石直接成交。'
  if(currentMarket){
   const count=updateMarketHistory(currentMarket)
   $('source').textContent+=' 本機歷史平均補價 '+count+' 項。'
   // 桌面端一次最多接受 256 頁，超過會整批拒絕；鑲嵌物數量最多，排在最後。
   const missingQuotes=names.filter(name=>!currentMarket.has(name)&&!manualPrices.has(name)&&!['崇高石','神聖石','混沌石'].includes(name)&&globalThis.MARKET_PAGES?.[name])
   historyPending=new Map([...missingQuotes.filter(name=>!socketNames.includes(name)),...missingQuotes.filter(name=>socketNames.includes(name))].map(name=>[MARKET_PAGES[name],name]).slice(0,256))
   currentMarket=null;historyUpdated=0
   if(historyPending.size&&prices[6]>0){
    $('source').textContent+=' 正在補查 '+historyPending.size+' 項台服歷史成交…'
    bridge.postMessage('historyRates\n'+[...historyPending.keys()].join('\n'))
   }else finished=true
  }
  refreshPrices(quietPrices)
  if(finished)finishFetch()
 }
 if(kind==='historyRate'){
  const split=s.indexOf('\n'),slug=s.slice(0,split),name=historyPending.get(slug)
  if(name){
   historyPending.delete(slug)
   const quote=historicalDivineRate(s.slice(split+1),name)
   if(quote&&prices[6]>0){
    const k=names.indexOf(name),source='台服歷史成交均價（'+quote.samples+' 小時，最近 '+new Date(quote.time).toLocaleDateString('zh-TW',{timeZone:'Asia/Taipei'})+'）'
    setMarketQuote(name,k,quote.v*prices[6],source);historyUpdated++
   }
  }
 }
 if(kind==='historyComplete'){
  historyPending.clear()
  $('source').textContent+=' 歷史成交補價 '+historyUpdated+' 項，無有效資料仍標示缺價。'
  refreshPrices(quietPrices);finishFetch()
 }
 if(kind==='rates'){
  currentMarket=new Set()
  const data=rates(s),sources=[]
  if(!Object.keys(data).length)return failFetch('行情頁面沒有可用成交')
  quotesAt=Date.now()
  for(const [k,v] of Object.entries(data)){
   const index=k==='C'?5:6
   setMarketQuote(names[index],index,v.v,v.historical?'近 7 日歷史成交量加權平均':'當前分時成交')
   sources.push(k+(v.historical?' 歷史平均 ':' ')+new Date(v.time).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'}))
  }
  const day=daily(s,data)
  let updated=0
  names.forEach((name,k)=>{
   if(k!==3&&k!==5&&k!==6&&day[name]>0){
    setMarketQuote(name,k,day[name]);updated++
   }
  })
  $('source').textContent='24 小時成交更新 '+updated+' 項。編年史 · 台灣時間　'+(sources.join('、')||'無有效分時成交')+'。缺價將嘗試歷史平均。'+(manualPrices.size?'手動報價 '+manualPrices.size+' 項維持不變。':'')
  refreshPrices(quietPrices)
 }
})
