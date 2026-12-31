'use strict'
// 詞綴表：可勾選的詞綴清單，目標詞綴與自製基底共用。
// 前半是目標詞綴的資料，與下拉選單共用 rows()、addGoal、removeGoal；後半的 modTablePanel 只管畫面。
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
let tableKnown=null
function tableEntry(item,f,section,tiers,rules=[]){
 tableKnown??=new Map(ordinaryMods().map(mod=>[mod.title,mod]))
 const title=tableTitle(item,f),mod=tableKnown.get(title),tags=mod?.tags||wordingTags(title)
 return {key:f.key,family:f,side:f.side,section,title:tableText(title),tags:tags.filter(tag=>tag!=='other'),tiers,rules,
  text:modSearchText([tableText(title),f.title,mod?.english,...tags.map(tag=>MOD_TAG_NAMES[tag])].join('\n'))}
}
function tableBest({tiers,rules}){
 if(tiers[0])return tiers[0].fixed?[]:ranges(tiers[0])
 return rules.map(r=>r.ranges||[r.range]).reduce((a,b)=>(b[0]?.[1]||0)>(a[0]?.[1]||0)?b:a,[])
}
function tableRows(item){
 if(item.block)return []
 // 權杖的傀儡大師有自然後綴與合金前綴，兩者代號相同，目標無法區分，只列自然後綴。
 const used=new Set()
 return rows().filter(f=>sideName[f.side]||f.finish).flatMap(f=>{
  const tiers=tableTiers(item,f),rules=f.essenceOnly?tableRules(item,f):[]
  if(used.has(f.key)||!tiers.length&&!rules.length&&f.finish!=='socket')return []
  used.add(f.key)
  return [tableEntry(item,f,tableSource(item,f),tiers,rules)]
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
// 目標詞綴展開後的內容：需要的工藝、材料與可接受的最低階級。
function goalTiers(row,goal){
 const item=current(),craft=row.section==='normal'?null:goalCraft(item,familyGoal(item,row.family)),need=craft?'<p>'+esc([craftLabel(craft).replace(/^（|）$/g,''),craft.note].filter(Boolean).join('。'))+'</p>':''
 if(row.family.finish)return need||'<p>沒有階級可選</p>'
 if(!row.tiers.length)return need+'<p>數值由使用的材料決定：</p>'+row.rules.map(r=>'<div class="table-tier"><span>'+esc(r.name)+'</span><b>'+(r.ranges||[r.range]).map(modRange).join(' / ')+'</b></div>').join('')
 return need+'<p>可接受的最低階級：</p>'+tableTier(row,0,goal,'不限階級')+row.tiers.map(t=>tableTier(row,t,goal,'T'+t.displayTier+(t.displayTier>1?' 以上':''))).join('')
}
function tableTier(row,t,pick,label){
 const tier=t?t.displayTier:0
 return '<label class="table-tier"><input type="radio" name="tier|'+esc(row.key)+'" value="'+tier+'"'+(pick&&(pick.tier||0)===tier?' checked':'')+'><span>'+label+'</span>'+
  (t?'<b>'+(t.fixed?'固定':ranges(t).map(modRange).join(' / '))+'</b><small>物等 '+t.ilvlReq+'</small>':'')+'</label>'
}
// 詞綴表的畫面。source 提供資料與動作：
//   item() rows(item) picked(key) conflict(item,row) toggle(key) setTier(key,tier) tiers(row,pick) label(pick) chips() drop(n) status()
function modTablePanel(root,source){
 const view={open:new Set(),closed:new Set(),note:'',warn:false,side:'',filter:newTagFilter()}
 root.classList.add('mod-table')
 root.innerHTML='<div class="table-tools"><input type="search" class="table-find" placeholder="搜尋詞綴、標籤或英文…" aria-label="搜尋詞綴表">'+
  '<div class="row table-sides"><button data-side="" class="active">全部</button><button data-side="prefix">前綴</button><button data-side="suffix">後綴</button></div>'+
  '<div class="table-levels"><span>物等</span><input type="number" min="1" max="100" placeholder="下限" aria-label="物等下限"><span>～</span><input type="number" min="1" max="100" placeholder="上限" aria-label="物等上限"></div>'+
  '<details class="table-tag-menu"><summary>標籤</summary><div class="tag-filter"></div></details><button class="table-fold">全部收合</button></div>'+
  '<div class="table-body"><nav class="table-rail" aria-label="詞綴來源"></nav><div class="table-list"></div></div><p class="table-note" role="status"></p><div class="table-picked"></div>'
 const find=root.querySelector('.table-find'),list=root.querySelector('.table-list'),rail=root.querySelector('.table-rail'),menu=root.querySelector('.table-tag-menu'),tagBox=menu.querySelector('.tag-filter'),fold=root.querySelector('.table-fold')
 const [low,high]=root.querySelectorAll('.table-levels input'),level=(input,none)=>input.value===''?none:+input.value
 const range=bounds=>bounds.map(r=>'<span>'+modRange(r)+'</span>').join('')
 function drawRow(row,terms,item){
  const pick=source.picked(row.key),reason=pick?'':source.conflict(item,row),open=view.open.has(row.key)
  const tier=row.tiers[0]?.displayTier||1,extra=row.tags.slice(2)
  return '<div class="table-row'+(pick?' picked':'')+(reason?' blocked':'')+'" data-key="'+esc(row.key)+'"'+(reason?' title="'+esc(reason)+'"':'')+'><div class="table-line"><input type="checkbox" aria-label="'+esc(row.title)+'"'+(pick?' checked':'')+(reason?' aria-disabled="true"':'')+'>'+
   '<button class="table-open" aria-expanded="'+open+'" aria-label="選擇階級">'+(open?'⌄':'›')+'</button><span class="table-name">'+searchHighlight(row.title,terms)+(pick?source.label(pick):'')+'</span>'+
   '<span class="table-tags" title="'+esc(row.tags.map(tag=>MOD_TAG_NAMES[tag]).join('、'))+'">'+lookupPills(row.tags.slice(0,2))+(extra.length?'<i class="lookup-pill">+'+extra.length+'</i>':'')+'</span>'+
   '<span class="table-range">'+(tier>1?'<small>T'+tier+'</small>':'')+range(tableBest(row))+'</span></div>'+(open?'<div class="table-tiers">'+source.tiers(row,pick)+'</div>':'')+'</div>'
 }
 // 同組的詞綴框在一起；同組資料取自整件裝備，篩選時條數不變。
 function column(section,side,all,shown,terms,item){
  const own=all.filter(row=>row.section===section&&row.side===side),visible=new Map(shown.filter(row=>row.section===section&&row.side===side).map(row=>[row.key,row])),done=new Set()
  const body=own.map(row=>{
   if(done.has(row))return ''
   const group=[row]
   for(const member of group)for(const other of own)if(!group.includes(other)&&modGroupConflict(member.family,other.family))group.push(other)
   for(const member of group)done.add(member)
   const seen=group.filter(member=>visible.has(member.key)).map(member=>drawRow(visible.get(member.key),terms,item)).join('')
   return group.length<2||!seen?seen:'<div class="table-group"><p>同組 '+group.length+' 條，物品上只會出現一條</p>'+seen+'</div>'
  }).join('')
  return '<div class="table-col '+side+'"><div class="table-head"><b>'+sideName[side]+'</b> <small>'+visible.size+'</small><span>最高階數值</span></div>'+(body||'<p>沒有詞綴</p>')+'</div>'
 }
 // 附魔與鑲嵌物不分前後綴，平分成兩欄。
 function halves(own,terms,item){
  const half=Math.ceil(own.length/2)
  return [own.slice(0,half),own.slice(half)].map(part=>'<div class="table-col">'+part.map(row=>drawRow(row,terms,item)).join('')+'</div>').join('')
 }
 function draw(){
  const item=source.item(),terms=searchTerms(find),min=level(low,0),max=level(high,Infinity),limited=min>0||max<Infinity
  const all=item?source.rows(item):[]
  // 設了物等範圍時，只留範圍內的階級；沒有階級的材料與鑲嵌物不列。
  const matched=all.map(row=>limited?{...row,tiers:row.tiers.filter(t=>t.ilvlReq>=min&&t.ilvlReq<=max)}:row)
   .filter(row=>(!limited||row.tiers.length)&&(!view.side||row.side===view.side)&&searchMatches(row.text,terms))
  const shown=matched.filter(row=>tagMatches(view.filter,row.tags)),filtered=terms.length||limited||view.side||view.filter.include.size||view.filter.exclude.size
  drawTagFilter(tagBox,view.filter,countTags(view.filter,matched.map(row=>row.tags)))
  const chosen=view.filter.include.size+view.filter.exclude.size
  menu.firstChild.textContent='標籤'+(chosen?'（'+chosen+'）':'');menu.classList.toggle('on',!!chosen)
  for(const button of root.querySelectorAll('[data-side]'))button.classList.toggle('active',button.dataset.side===view.side)
  const active=document.activeElement,key=list.contains(active)?active.closest('[data-key]')?.dataset.key:null,kind=active?.type,value=active?.value,index=active?.dataset?.value,top=list.scrollTop
  const sections=MOD_SECTIONS.filter(([id])=>shown.some(row=>row.section===id)).map(([id,name,icon,note])=>[id,id==='normal'?'一般':name,icon,note])
  const size=id=>shown.filter(row=>row.section===id).length,sides=view.side?[view.side]:['prefix','suffix']
  rail.innerHTML=sections.map(([id,name,icon])=>'<button data-jump="'+esc(id)+'">'+(icon?artImage(icon):'')+'<span>'+esc(name)+'</span><small>'+size(id)+'</small></button>').join('')
  list.innerHTML=sections.map(([id,name,icon,note])=>'<details class="table-section" data-section="'+esc(id)+'"'+(view.closed.has(id)&&!terms.length?'':' open')+'><summary>'+(icon?artImage(icon):'')+'<span>'+esc(name)+'</span><small>'+size(id)+' 條</small></summary>'+(note?'<p class="table-hint">'+esc(note)+'</p>':'')+
   '<div class="table-cols'+(view.side?' single':'')+'">'+(sideName[shown.find(row=>row.section===id).side]?sides.map(side=>column(id,side,all,shown,terms,item)).join(''):halves(shown.filter(row=>row.section===id),terms,item))+'</div></details>').join('')||
   '<p>'+esc(item?.block||(filtered?'查無符合的詞綴':'這件裝備沒有可選的詞綴'))+'</p>'
  list.scrollTop=top
  fold.textContent=sections.length&&sections.every(([id])=>view.closed.has(id))?'全部展開':'全部收合'
  if(key){
   const row=[...list.querySelectorAll('[data-key]')].find(node=>node.dataset.key===key)
   const target=index!=null?row?.querySelector('[data-value="'+index+'"]'):kind==='radio'?[...row?.querySelectorAll('[type=radio]')||[]].find(node=>node.value===value):row?.querySelector(kind==='checkbox'?'[type=checkbox]':'.table-open')
   target?.focus({preventScroll:true})
  }
  root.querySelector('.table-picked').innerHTML='<b>'+esc(source.status())+'</b>'+source.chips().map((text,n)=>'<button data-drop="'+n+'" title="移除">'+esc(text)+' ×</button>').join('')
  const note=root.querySelector('.table-note');note.textContent=view.note;note.classList.toggle('warn',view.warn)
  mark()
 }
 function mark(){
  const sections=[...list.querySelectorAll('.table-section')],line=list.getBoundingClientRect().top+30
  const now=sections.filter(node=>node.getBoundingClientRect().top<=line).pop()||sections[0]
  for(const button of rail.children)button.classList.toggle('active',button.dataset.jump===now?.dataset.section)
 }
 // 動作失敗時顯示原因，畫面回到實際狀態。
 function change(run){
  view.note='';view.warn=false
  try{view.note=run()||''}catch(error){view.note=error.message;view.warn=true}
  draw()
 }
 const refilter=()=>{list.scrollTop=0;draw()}
 list.onclick=event=>{
  const node=event.target.closest('[data-key]')
  if(!node||event.target.closest('.table-tiers'))return
  const {key}=node.dataset
  if(event.target.type==='checkbox'){
   event.preventDefault()
   // 等瀏覽器還原勾選狀態後再重畫。
   setTimeout(()=>change(()=>source.toggle(key)))
  }else if(event.target.closest('.table-line')){view.open[view.open.has(key)?'delete':'add'](key);draw()}
 }
 list.onchange=event=>{
  const key=event.target.closest('[data-key]')?.dataset.key
  if(event.target.type==='radio')change(()=>source.setTier(key,+event.target.value))
  else if(event.target.dataset.value!=null)change(()=>source.setValue(key,+event.target.dataset.value,event.target.valueAsNumber))
 }
 list.addEventListener('toggle',event=>{
  const id=event.target.dataset?.section
  // 搜尋時一律展開，不影響原本的收合狀態。
  if(id==null||searchTerms(find).length)return
  view.closed[event.target.open?'delete':'add'](id)
  fold.textContent=[...list.querySelectorAll('.table-section')].every(node=>!node.open)?'全部展開':'全部收合'
 },true)
 list.onscroll=mark
 rail.onclick=event=>{
  const id=event.target.closest('[data-jump]')?.dataset.jump
  if(id==null)return
  const node=[...list.querySelectorAll('.table-section')].find(node=>node.dataset.section===id)
  node.open=true;list.scrollTop+=node.getBoundingClientRect().top-list.getBoundingClientRect().top
 }
 fold.onclick=()=>{
  const ids=[...list.querySelectorAll('.table-section')].map(node=>node.dataset.section),close=ids.some(id=>!view.closed.has(id))
  for(const id of ids)view.closed[close?'add':'delete'](id)
  if(close)view.open.clear()
  draw()
 }
 root.querySelector('.table-sides').onclick=event=>{const button=event.target.closest('[data-side]');if(button){view.side=button.dataset.side;refilter()}}
 root.querySelector('.table-picked').onclick=event=>{const n=event.target.closest('[data-drop]')?.dataset.drop;if(n!=null)change(()=>source.drop(+n))}
 for(const input of [low,high])input.oninput=refilter
 root.addEventListener('pointerdown',event=>{if(menu.open&&!menu.contains(event.target))menu.open=false})
 bindTagFilter(tagBox,view.filter,refilter)
 liveSearch(find,refilter)
 return {draw,change,reset(){
  Object.assign(view,{note:'',warn:false,side:''});view.open.clear();view.closed.clear();view.filter.mode='all';view.filter.include.clear();view.filter.exclude.clear()
  find.value=low.value=high.value='';menu.open=false;list.scrollTop=0;draw();find.focus()
 }}
}
const goalTable=modTablePanel($('modTable'),{
 item:()=>$('modTableDialog').open?current():null,
 rows:tableRows,
 picked:key=>goals.find(g=>g.key===key),
 conflict:(item,row)=>tableConflict(item,row.family),
 toggle:key=>{goals.some(g=>g.key===key)?removeGoal(key):addTableGoal(key)},
 setTier:(key,tier)=>{addTableGoal(key,tier)},
 tiers:goalTiers,
 label:g=>(g.tier?' <em>T'+g.tier+(g.tier>1?' 以上':'')+'</em>':'')+(g.min?' <em>≥ '+g.min+'</em>':''),
 chips:()=>goals.map(g=>goalText(g)+(g.tier?' T'+g.tier+(g.tier>1?' 以上':''):'')+(g.min?' ≥ '+g.min:'')),
 drop:n=>{removeGoal(goals[n].key)},
 status:()=>goals.length?'目標 '+goals.length+' 項':'尚未選擇目標'
})
// render 會重畫目標清單與詞綴表，兩邊讀同一份 goals。
function drawModTable(){
 if(!$('modTableDialog').open)return
 $('modTableItem').textContent=current().base+' · 物等 '+current().level
 goalTable.draw()
}
$('modTableOpen').onclick=safe(()=>{
 if(!current())throw Error('請先建立裝備')
 $('modTableDialog').showModal();drawModTable();goalTable.reset()
})
