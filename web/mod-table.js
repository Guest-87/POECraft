'use strict'
// 詞綴表：目標詞綴的另一種選法。與下拉選單共用 rows()、addGoal、removeGoal，勾選就新增目標，取消就移除。
const modTable={open:new Set(),closed:new Set(),note:'',warn:false}
const tableSource=(item,f)=>{
 if(f.finish){
  const augment=SOCKETABLES.items[f.id]
  return f.finish==='enchant'?'corruption':f.finish==='upgrade'?'upgrade':augment.unique?'UniqueRune':augment.kind
 }
 if(f.essenceOnly)return tableRules(item,f).some(r=>r.alloy)?'alloy':f.liquid?'liquid':'essence'
 if(f.socketCraft)return 'rune:'+(runeForGoal(item,f.key)?.name||'')
 return f.blood?'blood':f.otherworldly?'otherworldly':f.abyss?'abyss':'normal'
}
const tableRules=(item,f)=>essenceRulesFor(item).filter(rule=>supportedEssence(rule)&&!abyssEssence(rule)&&essenceFamily(item,rule)?.key===f.key)
const tableFamily=key=>rows().find(f=>f.key===key)
// 目前物等能有的階級，T1 在前。
const tableTiers=(item,f)=>orderedTiers(f).filter(t=>t.ilvlReq<=item.level)
function tableTitle(item,f){
 if(f.finish)return f.title.replaceAll('＋','\n')
 if(f.essenceOnly)return modTitle(tableRules(item,f)[0]?.template||f.name)
 if(f.socketCraft)return modTitle(f.tiers[0].template)
 return modTitle(catalogTemplates(baseMap[item.base],f,f.tiers[0])[0]||f.title)
}
function tableRows(item){
 if(item.block)return []
 const known=new Map(ordinaryMods().map(mod=>[mod.title,mod]))
 // 權杖的傀儡大師有自然後綴與合金前綴，兩者代號相同，目標無法區分，只列自然後綴。
 const used=new Set()
 return rows().filter(f=>sideName[f.side]||f.finish).flatMap(f=>{
  const tiers=tableTiers(item,f),rules=f.essenceOnly?tableRules(item,f):[]
  if(used.has(f.key)||!tiers.length&&!rules.length&&f.finish!=='socket')return []
  used.add(f.key)
  const title=tableTitle(item,f),mod=known.get(title),tags=mod?.tags||wordingTags(title)
  const best=tiers[0]?(tiers[0].fixed?[]:ranges(tiers[0])):rules.map(r=>r.ranges||[r.range]).reduce((a,b)=>(b[0]?.[1]||0)>(a[0]?.[1]||0)?b:a,[])
  return [{key:f.key,family:f,side:f.side,section:tableSource(item,f),title:tableText(title),tags:tags.filter(tag=>tag!=='other'),tiers,rules,best,
   text:modSearchText([tableText(title),f.title,mod?.english,...tags.map(tag=>MOD_TAG_NAMES[tag])].join('\n'))}]
 })
}
// 台服資料少數敘述留有 [英文|中文] 標記，只顯示中文。
const tableText=text=>text.replace(/\[[^|\]]+\|([^\]]+)\]/g,'$1')
// 勾選後會和現有目標衝突時回傳原因。下拉選單允許互斥的目標，供「至少達成 N 項」當備案；表格則直接擋下。
function tableConflict(item,f){
 const others=goals.filter(g=>g.key!==f.key),wanted=[...others,familyGoal(item,f)]
 if(f.finish)return goalConflict(item,others)?'':goalConflict(item,wanted)
 const same=others.find(g=>!g.stat&&!g.instill&&!f.key.startsWith('aldur|')&&!g.key.startsWith('aldur|')&&tableFamily(g.key)&&modGroupConflict(tableFamily(g.key),f))
 if(same)return '與已選的「'+goalText(same)+'」同組，物品上只會出現一條'
 // 前後綴數量：瑟雷的凱旋與部分液態情感會多給一個位置。
 const own=wanted.filter(g=>g.side===f.side)
 let cap=magicOnly(baseMap[item.base])?1:rareCap(item,f.side)
 if(own.length>cap){
  if(f.side==='suffix'&&plannedRunes(item,wanted).includes('Serles_Triumph'))cap++
  if(!item.mods.some(m=>m.capacitySide===f.side)&&wanted.some(g=>{const family=tableFamily(g.key);return family?.essenceOnly&&tableRules(item,family).some(r=>r.capacitySide===f.side)}))cap++
  if(own.length>cap)return sideName[f.side]+'最多 '+cap+' 條，請先取消一條'
 }
 return goalConflict(item,others)?'':goalConflict(item,wanted)
}
const goalText=g=>g.title.replaceAll('\n','，')
function addTableGoal(key,tier=0){
 const item=current(),family=tableFamily(key)
 if(!family)throw Error('目前裝備沒有這條詞綴')
 const old=goals.find(g=>g.key===key)
 if(old){old.tier=tier;return render()}
 const reason=tableConflict(item,family)
 if(reason)throw Error(reason)
 addGoal(familyGoal(item,family,{tier}))
}
const tableRange=bounds=>bounds.map(r=>'<span>'+modRange(r)+'</span>').join('')
function tableTierList(row,goal){
 const craft=row.section==='normal'?null:goalCraft(current(),familyGoal(current(),row.family)),need=craft?'<p>'+esc([craftLabel(craft).replace(/^（|）$/g,''),craft.note].filter(Boolean).join('。'))+'</p>':''
 if(row.family.finish)return '<div class="table-tiers">'+(need||'<p>沒有階級可選</p>')+'</div>'
 if(!row.tiers.length)return '<div class="table-tiers">'+need+'<p>數值由使用的材料決定：</p>'+row.rules.map(r=>'<div class="table-tier"><span>'+esc(r.name)+'</span><b>'+(r.ranges||[r.range]).map(modRange).join(' / ')+'</b></div>').join('')+'</div>'
 const pick=(tier,label,range,level)=>'<label class="table-tier"><input type="radio" name="tier|'+esc(row.key)+'" value="'+tier+'"'+(goal&&(goal.tier||0)===tier?' checked':'')+'><span>'+label+'</span><b>'+range+'</b><small>'+level+'</small></label>'
 return '<div class="table-tiers">'+need+'<p>可接受的最低階級：</p>'+pick(0,'不限階級','','')+row.tiers.map(t=>pick(t.displayTier,'T'+t.displayTier+(t.displayTier>1?' 以上':''),t.fixed?'固定':ranges(t).map(modRange).join(' / '),'物等 '+t.ilvlReq)).join('')+'</div>'
}
function tableRow(row,terms,item){
 const goal=goals.find(g=>g.key===row.key),reason=goal?'':tableConflict(item,row.family),open=modTable.open.has(row.key)
 const tier=row.tiers[0]?.displayTier||1,extra=row.tags.slice(2)
 return '<div class="table-row'+(goal?' picked':'')+(reason?' blocked':'')+'" data-key="'+esc(row.key)+'"'+(reason?' title="'+esc(reason)+'"':'')+'><div class="table-line"><input type="checkbox" aria-label="'+esc(row.title)+'"'+(goal?' checked':'')+(reason?' aria-disabled="true"':'')+'>'+
  '<button class="table-open" aria-expanded="'+open+'" aria-label="選擇階級">'+(open?'⌄':'›')+'</button><span class="table-name">'+searchHighlight(row.title,terms)+(goal?.tier?' <em>T'+goal.tier+(goal.tier>1?' 以上':'')+'</em>':'')+(goal?.min?' <em>≥ '+goal.min+'</em>':'')+'</span>'+
  '<span class="table-tags" title="'+esc(row.tags.map(tag=>MOD_TAG_NAMES[tag]).join('、'))+'">'+lookupPills(row.tags.slice(0,2))+(extra.length?'<i class="lookup-pill">+'+extra.length+'</i>':'')+'</span>'+
  '<span class="table-range">'+(tier>1?'<small>T'+tier+'</small>':'')+tableRange(row.best)+'</span></div>'+(open?tableTierList(row,goal):'')+'</div>'
}
// 同組的詞綴框在一起；同組資料取自整件裝備，搜尋時條數不變。
function tableColumn(section,side,all,shown,terms,item){
 const own=all.filter(row=>row.section===section&&row.side===side),visible=new Set(shown.filter(row=>row.section===section&&row.side===side)),done=new Set()
 const body=own.map(row=>{
  if(done.has(row))return ''
  const group=[row]
  for(const member of group)for(const other of own)if(!group.includes(other)&&modGroupConflict(member.family,other.family))group.push(other)
  for(const member of group)done.add(member)
  const seen=group.filter(member=>visible.has(member)).map(member=>tableRow(member,terms,item)).join('')
  return group.length<2||!seen?seen:'<div class="table-group"><p>同組 '+group.length+' 條，物品上只會出現一條</p>'+seen+'</div>'
 }).join('')
 return '<div class="table-col '+side+'"><div class="table-head"><b>'+sideName[side]+'</b> <small>'+visible.size+'</small><span>最高階數值</span></div>'+(body||'<p>沒有詞綴</p>')+'</div>'
}
// 附魔與鑲嵌物不分前後綴，平分成兩欄。
function tableHalves(section,shown,terms,item){
 const own=shown.filter(row=>row.section===section),half=Math.ceil(own.length/2)
 return [own.slice(0,half),own.slice(half)].map(list=>'<div class="table-col">'+list.map(row=>tableRow(row,terms,item)).join('')+'</div>').join('')
}
function drawModTable(){
 const dialog=$('modTableDialog')
 if(!dialog.open)return
 const item=current(),all=tableRows(item),terms=searchTerms($('modTableFind')),shown=all.filter(row=>searchMatches(row.text,terms)),list=$('modTableList')
 const active=document.activeElement,key=list.contains(active)?active.closest('[data-key]')?.dataset.key:null,kind=active?.type,value=active?.value,top=list.scrollTop
 const sections=MOD_SECTIONS.filter(([id])=>shown.some(row=>row.section===id)).map(([id,name,icon,note])=>[id,id==='normal'?'一般':name,icon,note])
 $('modTableItem').textContent=item.base+' · 物等 '+item.level
 $('modTableRail').innerHTML=sections.map(([id,name,icon])=>'<button data-jump="'+esc(id)+'">'+(icon?artImage(icon):'')+'<span>'+esc(name)+'</span><small>'+shown.filter(row=>row.section===id).length+'</small></button>').join('')
 list.innerHTML=sections.map(([id,name,icon,note])=>'<details class="table-section" data-section="'+esc(id)+'"'+(modTable.closed.has(id)&&!terms.length?'':' open')+'><summary>'+(icon?artImage(icon):'')+'<span>'+esc(name)+'</span><small>'+shown.filter(row=>row.section===id).length+' 條</small></summary>'+(note?'<p class="table-hint">'+esc(note)+'</p>':'')+
  '<div class="table-cols">'+(shown.find(row=>row.section===id).family.finish?tableHalves(id,shown,terms,item):['prefix','suffix'].map(side=>tableColumn(id,side,all,shown,terms,item)).join(''))+'</div></details>').join('')||'<p>'+esc(item.block||(all.length?'查無符合的詞綴':'這件裝備沒有可選的詞綴'))+'</p>'
 list.scrollTop=top
 if(key){
  const row=[...list.querySelectorAll('[data-key]')].find(node=>node.dataset.key===key)
  const target=kind==='radio'?[...row?.querySelectorAll('[type=radio]')||[]].find(node=>node.value===value):row?.querySelector(kind==='checkbox'?'[type=checkbox]':'.table-open')
  target?.focus({preventScroll:true})
 }
 $('modTablePicked').innerHTML=goals.map((g,n)=>'<button data-drop="'+n+'" title="移除這個目標">'+esc(goalText(g))+(g.tier?' T'+g.tier+(g.tier>1?' 以上':''):'')+(g.min?' ≥ '+g.min:'')+' ×</button>').join('')||'<span>尚未選擇目標</span>'
 $('modTableNote').textContent=modTable.note;$('modTableNote').classList.toggle('warn',modTable.warn)
 markTableSection()
}
function markTableSection(){
 const list=$('modTableList'),sections=[...list.querySelectorAll('.table-section')],line=list.getBoundingClientRect().top+30
 const now=sections.filter(node=>node.getBoundingClientRect().top<=line).pop()||sections[0]
 for(const button of $('modTableRail').children)button.classList.toggle('active',button.dataset.jump===now?.dataset.section)
}
// render 會重畫目標清單與詞綴表，兩邊讀同一份 goals。
function changeTable(run){
 modTable.note='';modTable.warn=false
 try{run()}catch(error){modTable.note=error.message;modTable.warn=true;drawModTable()}
}
$('modTableOpen').onclick=safe(()=>{
 if(!current())throw Error('請先建立裝備')
 modTable.note='';modTable.warn=false;modTable.open.clear();$('modTableFind').value=''
 $('modTableDialog').showModal();$('modTableList').scrollTop=0;drawModTable();$('modTableFind').focus()
})
$('modTableList').onclick=event=>{
 const node=event.target.closest('[data-key]')
 if(!node||event.target.closest('.table-tiers'))return
 const {key}=node.dataset
 if(event.target.type==='checkbox'){
  event.preventDefault()
  // 等瀏覽器還原勾選狀態後再重畫。
  setTimeout(()=>changeTable(()=>goals.some(g=>g.key===key)?removeGoal(key):addTableGoal(key)))
 }else if(event.target.closest('.table-line')){
  modTable.open[modTable.open.has(key)?'delete':'add'](key);drawModTable()
 }
}
$('modTableList').onchange=event=>{
 if(event.target.type==='radio')changeTable(()=>addTableGoal(event.target.closest('[data-key]').dataset.key,+event.target.value))
}
$('modTableList').addEventListener('toggle',event=>{
 const id=event.target.dataset?.section
 if(id!=null&&!searchTerms($('modTableFind')).length)modTable.closed[event.target.open?'delete':'add'](id)
},true)
$('modTableList').onscroll=markTableSection
$('modTableRail').onclick=event=>{
 const id=event.target.closest('[data-jump]')?.dataset.jump
 if(id==null)return
 const node=[...$('modTableList').querySelectorAll('.table-section')].find(node=>node.dataset.section===id)
 node.open=true;$('modTableList').scrollTop+=node.getBoundingClientRect().top-$('modTableList').getBoundingClientRect().top
}
$('modTablePicked').onclick=event=>{
 const n=event.target.closest('[data-drop]')?.dataset.drop
 if(n!=null)changeTable(()=>removeGoal(goals[n].key))
}
liveSearch($('modTableFind'),()=>{$('modTableList').scrollTop=0;drawModTable()})
