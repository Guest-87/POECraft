'use strict'
let selectedBase=''
function layout(plan,targets,route=false){
 document.querySelector('main').classList.toggle('planning',plan)
 document.querySelector('main').classList.toggle('route-planning',route)
 $('library').hidden=plan
 $('work').hidden=route
 $('craft').hidden=plan
 $('switchGoals').hidden=plan||targets
 $('targets').hidden=!plan&&!targets
 $('backOdds').hidden=plan
 $('bench').hidden=plan||targets
 $('planner').hidden=!plan
 $('targetActions').hidden=plan
}
$('switchGoals').onclick=()=>layout(false,true)
$('backOdds').onclick=()=>layout(false,false)
$('history').onclick=()=>$('record').showModal()
function filterBases(){
 const term=$('lookup').value.trim(),type=$('defence').value,slot=$('equipmentType').value
 const list=Object.keys(baseMap).filter(n=>(!slot||baseSlot(baseMap[n])===slot)&&(!type||baseMap[n]===type)&&(n.includes(term)||Object.entries(ENGLISH_BASES).some(([en,zh])=>zh===n&&en.toLowerCase().includes(term.toLowerCase()))))
 $('baseCount').textContent=list.length+' 種'
 $('baseList').innerHTML=list.map(n=>'<button data-base="'+esc(n)+'" class="'+(n===selectedBase?'active':'')+'">'+bootIcon(n)+'<span>'+esc(n)+'</span></button>').join('')||'<p>查無符合的基底</p>'
 $('startBase').disabled=!list.includes(selectedBase)
 $('startBase').textContent=$('startBase').disabled?'請選擇基底':'建立 '+selectedBase
}
function syncBase(item){
 selectedBase=baseMap[item.base]?item.base:''
 $('baseLevel').value=item.level
 if(selectedBase){
  $('equipmentType').value=baseSlot(baseMap[item.base])
  updateBaseTypes()
  if($('defence').value&&$('defence').value!==baseMap[item.base])$('defence').value=''
  if(!selectedBase.includes($('lookup').value.trim()))$('lookup').value=''
 }
 filterBases()
 const active=$('baseList').querySelector('.active')
 if(active)active.scrollIntoView({block:'nearest'})
}
const slots=[...new Set(Object.keys(BASES).map(baseSlot))]
for(const slot of slots)$('equipmentType').add(new Option(slot,slot))
$('equipmentType').value='鞋子'
function updateBaseTypes(){
 const select=$('defence'),previous=select.value
 select.replaceChildren(new Option('所有基底類型',''))
 for(const slug of Object.keys(BASES).filter(k=>baseSlot(k)===$('equipmentType').value))select.add(new Option(baseTypeLabel(slug),slug))
 if([...select.options].some(o=>o.value===previous))select.value=previous
}
updateBaseTypes()
$('equipmentType').onchange=()=>{updateBaseTypes();filterBases()}
$('defence').onchange=filterBases
$('lookup').oninput=filterBases
$('baseList').onclick=e=>{
 const b=e.target.closest('[data-base]')
 if(!b)return
 selectedBase=b.dataset.base
 filterBases()
}
$('startBase').onclick=safe(()=>loadItem(create(selectedBase,+$('baseLevel').value)))
function filterMods(){
 const term=$('findMod').value.trim()
 const list=[...$('odds').querySelectorAll('details')]
 for(const el of list)el.hidden=!el.querySelector('summary span').textContent.includes(term)
 $('noMatch').hidden=!list.length||list.some(el=>!el.hidden)
}
$('findMod').oninput=filterMods
function updatePreview(i){
 $('stepCount').textContent=log.length+' 步'
 $('planBill').innerHTML=$('total').innerHTML
 $('gear').dataset.rarity=i.rarity
 $('preview').innerHTML=action==null?'':orbIcon(action)+'<div class="band">'+esc(names[coinIndex(action)])+'</div>'
 $('apply').textContent=action==null?'暫無可用通貨':'使用　'+names[coinIndex(action)]
 $('past').textContent=log.length?$('past').textContent:'尚無模擬紀錄'
 filterMods()
}
loadItem(create('鐵鍛脛甲',82))
msg('台服 · 1.0.0')
