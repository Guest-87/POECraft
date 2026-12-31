'use strict'
// 正則搜尋分頁：勾選詞綴與數值產生倉庫搜尋字串，並存成書籤。
// 演算法、清單與書籤格式沿用 exile-appraiser（regex-engine.js、regex-data.js，由 scripts/generate-regex.js 產生），介面在這裡。
const REGEX_STORAGE='poecraft.regex.v1',REGEX_GAME='poe2',REGEX_ROWS=300
const REGEX_MODES={any:'含任一個',all:'全部都有',none:'一個都沒有'}
const rx={pages:null,ui:null,picks:{},page:'',group:-1,manual:null,presets:0,out:null,edit:null,paste:null}
let regexLoading=null
// 清單約 2 MB，開啟分頁時才載入。
function loadRegex(){
 const load=src=>new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src=src;script.onload=resolve
  script.onerror=()=>{script.remove();reject(Error('正則搜尋資料載入失敗，請再試一次'))}
  document.head.append(script)
 })
 return regexLoading??=(async()=>{
  try{
   for(const src of ['regex-engine.js','regex-data.js','regex-presets.js'])await load(src)
   const catalogue=RegexEngine.parseRegexCatalogue(JSON.stringify(REGEX_DATA.catalogue),REGEX_GAME)
   const labels=RegexEngine.mergeLabels(catalogue.labels,RegexEngine.parseLabels(JSON.stringify(REGEX_DATA.labels)))
   rx.pages=[...catalogue.pages,...RegexEngine.algoPages(REGEX_GAME,labels),RegexEngine.itemModPage(REGEX_GAME,REGEX_DATA.itemMods)]
   restoreRegex()
  }catch(error){regexLoading=null;throw error}
 })()
}
const rxPage=id=>rx.pages.find(p=>p.id===id)
const rxSection=()=>RegexEngine.sectionPageOf(rx.pages,rxPage(rx.page))
const rxPicked=id=>rx.picks[id]||[]
function restoreRegex(){
 const raw=localStorage.getItem(REGEX_STORAGE)
 let state=RegexEngine.defaultRegexState()
 if(raw){
  const parsed=RegexEngine.parseRegexState(raw)
  // 讀不懂的資料另存一份，不直接蓋掉。
  if(parsed.ok){state=parsed.state;rx.presets=JSON.parse(raw).presets||0}
  else{localStorage.setItem(REGEX_STORAGE+'.broken',raw);msg('正則書籤資料無法讀取，已另存備份並改用預設書籤')}
 }
 rx.ui=state
 for(const page of rx.pages)rx.picks[page.id]=RegexEngine.savedPicksOf(page,state)?.picked||[]
 const listed=RegexEngine.listedPages(rx.pages)
 rx.page=listed.some(p=>p.id===state.page)?state.page:'tablet_mods'
 if(rx.presets<REGEX_PRESET_VERSION){addRegexPresets();rx.presets=REGEX_PRESET_VERSION;saveRegex()}
}
function saveRegex(){
 rx.ui.game=REGEX_GAME;rx.ui.page=rx.page
 localStorage.setItem(REGEX_STORAGE,JSON.stringify({...JSON.parse(RegexEngine.serializeRegexState(rx.ui)),presets:rx.presets}))
}
// 只補缺少的，已存在或改過名稱的不重複加入。說明放在自訂書籤用不到的 alt，改名與匯出都會跟著。
function addRegexPresets(){
 const ui=rx.ui,have=ui.bookmarks.filter(b=>b.game===REGEX_GAME)
 let added=0
 for(const {folder,items} of regexPresets()){
  const missing=items.filter(({name,query,note})=>!have.some(b=>b.keys[0]===query&&((b.folder||'')===folder&&b.name===name||(b.alt[0]||'')===note&&note)))
  if(!missing.length)continue
  if(RegexEngine.addFolder(ui,REGEX_GAME,folder)==='ok')RegexEngine.setFolderCollapsed(ui,REGEX_GAME,folder,true)
  for(const {name,query,note} of missing){
   const bookmark=RegexEngine.customBookmark(REGEX_GAME,name,query)
   if(note)bookmark.alt=[note]
   bookmark.folder=folder;ui.bookmarks.push(bookmark);added++
  }
 }
 RegexEngine.sortBookmarks(ui,REGEX_GAME)
 return added
}
function syncRegexPicks(page){
 const {keys,alt}=RegexEngine.pageKeysOf(page,rxPicked(page.id)),section=RegexEngine.isSectionPage(page)
 const slot=RegexEngine.picksFor(rx.ui,section?page.sectionOf:page.id)
 if(section){if(keys.length)slot.num=keys;else delete slot.num}
 else{slot.keys=keys;slot.alt=alt}
}
function setRegexPicks(id,list){
 rx.picks[id]=[...new Set(list)].sort((a,b)=>a-b)
 syncRegexPicks(rxPage(id));rx.manual=null
}
function rxValue(page,entry){
 return rx.ui.numeric[RegexEngine.numericKeyOf(page.id)]?.[entry.id]??(entry.input?entry.input.def:{})
}
function setRxValue(page,index,value){
 const key=RegexEngine.numericKeyOf(page.id),entry=page.entries[index]
 rx.ui.numeric[key]={...rx.ui.numeric[key],[entry.id]:value}
 rx.manual=null
 // 改了值就一併勾選，否則輸出不會變。
 if(!rxPicked(page.id).includes(index))setRegexPicks(page.id,[...rxPicked(page.id),index])
}

// ---- 產生器 ----
function rxCombine(){
 const ui=rx.ui,options={lang:ui.lang,mode:ui.mode,need:ui.need}
 if(ui.outScope==='page')return {...RegexEngine.combine({...options,pages:RegexEngine.combineSels(rx.pages,rx.picks,ui.numeric,rx.page)}),skipped:0}
 const {sels,skippedPages}=RegexEngine.mergeSels(rx.pages,rx.picks,ui.numeric,rx.page)
 return {...RegexEngine.combine({...options,pages:sels,custom:ui.custom,excludes:ui.excludes}),skipped:skippedPages}
}
function rxNumber(name,value,label,input={}){
 return '<input type="number" data-value="'+name+'" min="'+(input.lo??0)+'" max="'+(input.hi??999)+'" value="'+(value??'')+'" placeholder="'+label+'" aria-label="'+label+'">'
}
function rxInputs(page,index,on){
 const entry=page.entries[index],value=rxValue(page,entry),lang=rx.ui.lang,input=entry.input
 if(!input){
  if(!on)return ''
  const fields=RegexEngine.entryHasValue(page,index,lang)?rxNumber('min',value.min,'最小')+'<span>～</span>'+rxNumber('max',value.max,'最大'):''
  const solo=rx.ui.mode==='any'&&rx.ui.need>1&&RegexEngine.isValuePage(page)?'<button data-solo class="'+(value.solo?'active':'')+'" title="有這條就亮，不計入至少幾個">單條就亮</button>':''
  return fields+solo
 }
 const option=(o,active,name)=>'<button data-'+name+'="'+o.id+'" class="'+(active?'active':'')+'" aria-pressed="'+!!active+'">'+esc(o.zh==='中'?'普通':o.zh)+'</button>'
 if(input.kind==='range')return (input.ops.includes('ge')?rxNumber('min',value.min,'最小',input):'')+(input.ops.includes('le')?'<span>～</span>'+rxNumber('max',value.max,'最大',input):'')
 if(input.kind==='select')return '<select data-value="choice" aria-label="'+esc(entry.zh[0])+'">'+input.options.map(o=>'<option value="'+o.id+'"'+(o.id===value.choice?' selected':'')+'>'+esc(o.zh)+'</option>').join('')+'</select>'
 if(input.kind==='rarity'){
  const choice=RegexEngine.parseRarityChoice(value.choice)
  return input.options.map(o=>option(o,choice.rarity.includes(o.id),'rarity')).join('')+'<span>·</span>'+input.corruption.map(o=>option(o,choice.corruption===o.id,'corruption')).join('')
 }
 return ''
}
function rxRow(page,index,terms){
 const entry=page.entries[index],on=rxPicked(page.id).includes(index),lang=rx.ui.lang
 return '<div class="rx-row'+(on?' on':'')+'" data-page="'+page.id+'" data-row="'+index+'"><label title="'+esc(RegexEngine.otherLine(entry,lang))+'"><input type="checkbox"'+(on?' checked':'')+'><span>'+searchHighlight(RegexEngine.lineIn(entry,lang),terms)+'</span></label><span class="rx-inputs">'+rxInputs(page,index,on)+'</span></div>'
}
function rxVisible(){
 const page=rxPage(rx.page),terms=searchTerms($('rxFind')),picked=rxPicked(page.id)
 const rows=page.entries.flatMap((e,i)=>(rx.group<0||e.g===rx.group)&&(!terms.length||searchMatches([...e.zh,...e.en,e.affixZh||''].join(' '),terms))?[i]:[])
 return [...rows.filter(i=>picked.includes(i)),...rows.filter(i=>!picked.includes(i))]
}
function drawRegexList(){
 const page=rxPage(rx.page),section=rxSection(),terms=searchTerms($('rxFind')),rows=rxVisible()
 $('rxSection').hidden=!section
 if(section){
  $('rxSection').open=!rx.ui.collapsed.includes(page.id)
  $('rxSectionRows').innerHTML=section.entries.map((_,i)=>rxRow(section,i,[])).join('')
  $('rxSectionTitle').textContent=section.id.endsWith('_cond')?'稀有度與汙染條件':'數值條件'
 }
 let group=-1
 // 沒有搜尋時依分類加標題，勾選中的排在最前面。
 const picked=new Set(rxPicked(page.id)),titled=!terms.length&&rx.group<0
 $('rxList').innerHTML=rows.slice(0,REGEX_ROWS).map(i=>{
  const g=picked.has(i)?-2:page.entries[i].g,head=titled&&g!==group?'<h3>'+(g===-2?'已勾選':esc(page.groups[g]||'其他'))+'</h3>':''
  group=g
  return head+rxRow(page,i,terms)
 }).join('')+(rows.length>REGEX_ROWS?'<p>還有 '+(rows.length-REGEX_ROWS)+' 條，請輸入關鍵字縮小範圍。</p>':rows.length?'':'<p>查無符合的項目</p>')
 $('rxAll').disabled=!rows.length||rows.length>REGEX_ROWS
}
function redrawRow(row){
 const page=rxPage(row.dataset.page),shell=document.createElement('div')
 shell.innerHTML=rxRow(page,+row.dataset.row,page.id===rx.page?searchTerms($('rxFind')):[])
 row.replaceWith(shell.firstChild)
}
function drawRegexControls(){
 const ui=rx.ui,page=rxPage(rx.page)
 $('rxPage').replaceChildren(...RegexEngine.listedPages(rx.pages).map(p=>{
  const section=RegexEngine.sectionPageOf(rx.pages,p),count=rxPicked(p.id).length+(section?rxPicked(section.id).length:0)
  return new Option(p.title+(count?'（已選 '+count+'）':''),p.id,false,p.id===rx.page)
 }))
 for(const button of $('rxMode').children)button.classList.toggle('active',button.dataset.mode===ui.mode)
 for(const button of $('rxLang').children)button.classList.toggle('active',button.dataset.lang===ui.lang)
 $('rxNeedLabel').hidden=ui.mode!=='any'
 if(document.activeElement!==$('rxNeed'))$('rxNeed').value=ui.need
 $('rxNote').textContent=page.note
 const tags=(kind,label)=>ui[kind].map((text,i)=>'<button data-kind="'+kind+'" data-index="'+i+'" title="移除">'+label+'：'+esc(text)+' ×</button>').join('')
 $('rxTexts').innerHTML=tags('custom','要有')+tags('excludes','排除')
}
function drawRegexGroups(){
 const page=rxPage(rx.page)
 $('rxGroup').replaceChildren(new Option('全部分類','-1'),...page.groups.map((name,i)=>new Option(name,i)).filter((_,i)=>page.entries.some(e=>e.g===i)))
 $('rxGroup').value=rx.group;$('rxGroup').hidden=page.groups.length<2
}
const conflictText={
 extra:c=>'也會亮起沒勾選的「'+c.text+'」',missing:c=>'搜不到「'+c.text+'」',ambient:c=>'會命中物品上的固定文字「'+c.text+'」',
 fragment:c=>'數值條件也會命中其他詞綴：'+c.text,exclude:c=>'排除文字會排除已勾選的詞綴：'+c.text,invalid:c=>'「'+c.text+'」的條件不完整或上下限相反',
 conditionClash:c=>'稀有度或汙染條件互相矛盾：'+c.text,tooMany:()=>'「至少幾個」的組合太多，請減少勾選或改小數字'
}
function drawRegexOutput(){
 const out=rx.out=rxCombine(),text=rx.manual??out.query,length=RegexEngine.charCount(text),limit=rx.manual==null?out.limit:RegexEngine.CUSTOM_BOOKMARK_LIMIT
 if($('rxQuery').value!==text)$('rxQuery').value=text
 $('rxLength').textContent=length+' / '+limit+' 字'
 $('rxLength').className=length>limit?'warn':'ok'
 $('rxCopy').disabled=!text;$('rxSave').disabled=!text
 $('rxScope').value=rx.ui.outScope
 const notes=[]
 if(length>limit)notes.push(['warn','超過遊戲搜尋列的上限，請減少勾選'])
 if(rx.manual!=null)notes.push(['','已手動修改，內容不經檢查。'])
 else{
  for(const c of out.conflicts.slice(0,6))notes.push(['warn',conflictText[c.kind](c)])
  if(out.conflicts.length>6)notes.push(['warn','另有 '+(out.conflicts.length-6)+' 項衝突'])
  for(const p of out.perPage){
   const page=rxPage(p.id)
   if(!p.unresolved||page.input||RegexEngine.isAlgoPage(page))continue
   const stuck=RegexEngine.buildCorpus(page,rx.ui.lang).build(rxPicked(p.id),rx.ui.mode==='any'&&rx.ui.need>1?'all':rx.ui.mode).unresolved
   notes.push(['warn','無法單獨指定，未列入：'+stuck.map(i=>RegexEngine.lineIn(page.entries[i],rx.ui.lang)).join('、')])
  }
  if(out.skipped)notes.push(['','另有 '+out.skipped+' 份不同類物品的清單有勾選，沒有併入。'])
  if(out.custom.length)notes.push(['','自訂文字原樣比對，不檢查會不會誤中。'])
 }
 $('rxMessages').innerHTML=notes.map(([kind,note])=>'<p class="'+kind+'">'+esc(note)+'</p>').join('')
 $('rxReset').hidden=rx.manual==null
}
function drawRegex(){drawRegexControls();drawRegexGroups();drawRegexList();drawRegexOutput();drawRegexBookmarks()}
function changedRegex(){drawRegexControls();drawRegexOutput();saveRegex()}
async function copyRegex(text){
 try{await navigator.clipboard.writeText(text)}
 catch{
  // 沒有剪貼簿權限時改用選取複製。
  const box=document.createElement('textarea'),host=document.querySelector('dialog[open]')||document.body
  box.value=text;box.style.cssText='position:fixed;left:-9999px';host.append(box);box.select()
  const done=document.execCommand('copy');box.remove()
  if(!done)throw Error('複製失敗，請手動選取文字複製')
 }
}

// ---- 書籤 ----
function rxQueryOf(bookmark){return RegexEngine.bookmarkQuery(rx.pages,bookmark)}
function drawRegexBookmarks(){
 const {groups}=RegexEngine.groupBookmarks(rx.ui,REGEX_GAME),terms=searchTerms($('rxBookmarkFind'))
 const total=groups.reduce((n,g)=>n+g.items.length,0)
 $('rxBookmarkCount').textContent=total+' 條'
 $('rxBookmarks').innerHTML=groups.map(({folder,collapsed,items})=>{
  const shown=items.map(item=>({...item,query:rxQueryOf(item.b)})).filter(({b,query})=>!terms.length||searchMatches([folder,b.name,query?.query,RegexEngine.isCustomBookmark(b)?b.alt[0]:''].join(' '),terms))
  if(!shown.length&&(terms.length||!folder))return ''
  const rows=shown.map(({index,b,query})=>{
   const custom=RegexEngine.isCustomBookmark(b),bad=!query?.query||query.length>query.limit
   const note=custom?b.alt[0]:(query?.page?.title||'清單不存在')+' · '+REGEX_MODES[b.mode]+(b.need>1?'（至少 '+b.need+' 個）':'')+(query?.missed?' · 有 '+query.missed+' 項已不在清單':'')
   return '<div class="rx-bookmark" data-bookmark="'+index+'"><button class="rx-copy" data-act="copy" title="點一下複製"'+(query?.query?'':' disabled')+'><b>'+searchHighlight(b.name,terms)+'</b>'+(note?'<small>'+searchHighlight(note,terms)+'</small>':'')+'<code class="'+(bad?'warn':'')+'">'+esc(query?.query||'產生不出字串')+'</code></button><span class="rx-tools">'+
    (custom?'':'<button data-act="load" title="把勾選載回產生器">載入</button><button data-act="update" title="用目前的勾選覆寫">更新</button>')+
    '<button data-act="edit">編輯</button><button data-act="up" aria-label="上移">↑</button><button data-act="down" aria-label="下移">↓</button><button data-act="delete">刪除</button></span></div>'
  }).join('')
  return '<details class="rx-folder" data-folder="'+esc(folder)+'"'+(terms.length||!collapsed?' open':'')+'><summary><span>'+searchHighlight(folder||'未分類',terms)+'</span><small>'+shown.length+'</small>'+
   (folder?'<span class="rx-tools"><button data-folder-act="rename">改名</button><button data-folder-act="up" aria-label="資料夾上移">↑</button><button data-folder-act="down" aria-label="資料夾下移">↓</button><button data-folder-act="delete">刪除</button></span>':'')+'</summary>'+(rows||'<p>尚無書籤</p>')+'</details>'
 }).join('')||'<p>'+(terms.length?'查無符合的書籤':'尚無書籤')+'</p>'
 $('rxPresetSource').textContent='預設書籤來源：'+REGEX_PRESET_SOURCE+'，不會自動更新，賣之前請再查一次。'
}
function rxError(id,error){$(id).textContent=error?.message||'';$(id).hidden=!error}
// 新增、編輯書籤與資料夾共用同一個視窗。
function openRegexEdit(edit){
 rx.edit=edit
 const folder=edit.kind==='folder',bookmark=edit.index==null?null:rx.ui.bookmarks[edit.index],text=edit.text??(bookmark&&RegexEngine.isCustomBookmark(bookmark)?bookmark.keys[0]:null)
 rx.edit.custom=text!=null
 $('rxEditTitle').textContent=folder?(edit.name?'資料夾改名':'新增資料夾'):bookmark?'編輯書籤':'存成書籤'
 $('rxEditName').value=folder?edit.name||'':bookmark?.name||''
 $('rxEditName').maxLength=folder?RegexEngine.FOLDER_NAME_MAX:80
 $('rxEditTextLabel').hidden=folder||text==null;$('rxEditText').value=text||''
 $('rxEditFolderLabel').hidden=folder
 $('rxEditFolder').replaceChildren(new Option('未分類',''),...rx.ui.folders[REGEX_GAME].map(f=>new Option(f.name,f.name)))
 $('rxEditFolder').value=bookmark?.folder||''
 rxError('rxEditError',null);$('rxEditDialog').showModal();$('rxEditName').focus()
}
function confirmRegexEdit(){
 const {kind,index,name:old,custom}=rx.edit,name=$('rxEditName').value.trim(),ui=rx.ui
 if(!name)throw Error('請輸入名稱')
 if(kind==='folder'){
  const result=old?RegexEngine.renameFolder(ui,REGEX_GAME,old,name):RegexEngine.addFolder(ui,REGEX_GAME,name)
  if(result==='duplicate')throw Error('已有同名資料夾')
  if(result!=='ok')throw Error('無法儲存資料夾')
 }else{
  const made=custom?RegexEngine.customBookmark(REGEX_GAME,name,$('rxEditText').value):null
  if(custom&&!made)throw Error('請輸入搜尋字串')
  let at=index
  if(at==null){
   const body=made||rxBookmarkBody()
   if(!body)throw Error('請先勾選項目')
   at=ui.bookmarks.push({...body,name})-1
  }else{
   const bookmark=ui.bookmarks[at];bookmark.name=name
   // 改了字串，原本的說明就不一定適用。
   if(made&&made.keys[0]!==bookmark.keys[0]){bookmark.keys=made.keys;bookmark.alt=[]}
  }
  const folder=$('rxEditFolder').value
  if(index==null||(ui.bookmarks[at].folder||'')!==folder)RegexEngine.moveBookmark(ui,at,folder)
  RegexEngine.setFolderCollapsed(ui,REGEX_GAME,folder,false)
 }
 saveRegex();drawRegexBookmarks();$('rxEditDialog').close();msg('已儲存：'+name)
}
function rxBookmarkBody(){
 const {mode,need,lang,numeric}=rx.ui
 return RegexEngine.bookmarkBodyOf(rx.pages,rxPage(rx.page),rx.picks,numeric,{game:REGEX_GAME,mode,need,lang})
}
// 書籤只記得一份清單的勾選；多份清單、自訂文字或手動修改的內容改存整串文字。
function saveRegexBookmark(){
 const body=rx.manual==null?rxBookmarkBody():null,text=$('rxQuery').value
 openRegexEdit({kind:'bookmark',text:body&&rxQueryOf({...body,name:'x'})?.query===text?null:text})
}
function loadRegexBookmark(index){
 const bookmark=rx.ui.bookmarks[index],apply=RegexEngine.bookmarkApplyOf(rx.pages,bookmark)
 if(!apply)throw Error('書籤使用的清單已不存在')
 const ui=rx.ui
 ui.mode=bookmark.mode;ui.need=bookmark.need||1;ui.lang=bookmark.lang;ui.outScope='page'
 for(const [id,list] of Object.entries(apply.picks))setRegexPicks(id,list)
 for(const [id,values] of Object.entries(apply.values))ui.numeric[id]={...ui.numeric[id],...values}
 rx.page=apply.page.id;rx.group=-1;$('rxFind').value=''
 saveRegex();drawRegex();$('rxList').scrollTop=0
 msg('已載入：'+bookmark.name+(apply.missed?'（'+apply.missed+' 項已不在清單）':''))
}
async function bookmarkAction(act,index){
 const ui=rx.ui,bookmark=ui.bookmarks[index]
 if(act==='copy'){await copyRegex(rxQueryOf(bookmark).query);return msg('已複製：'+bookmark.name+'，貼到遊戲的倉庫搜尋框')}
 if(act==='load')return loadRegexBookmark(index)
 if(act==='edit')return openRegexEdit({kind:'bookmark',index})
 if(act==='update'){
  const body=rxBookmarkBody()
  if(!body)throw Error('請先勾選項目')
  if(!confirm('要用目前的勾選覆寫「'+bookmark.name+'」嗎？'))return
  ui.bookmarks[index]={...body,name:bookmark.name,...(bookmark.folder?{folder:bookmark.folder}:{})}
  msg('已更新：'+bookmark.name)
 }else if(act==='delete'){
  if(!confirm('要刪除「'+bookmark.name+'」嗎？'))return
  ui.bookmarks.splice(index,1)
 }else RegexEngine.moveBookmarkBy(ui,index,act==='up'?-1:1)
 saveRegex();drawRegexBookmarks()
}
function folderAction(act,name){
 const ui=rx.ui
 if(act==='rename')return openRegexEdit({kind:'folder',name})
 if(act==='delete'){
  const count=ui.bookmarks.filter(b=>b.game===REGEX_GAME&&b.folder===name).length
  if(!confirm(count?'要刪除「'+name+'」和裡面的 '+count+' 條書籤嗎？':'要刪除「'+name+'」嗎？'))return
  ui.bookmarks=ui.bookmarks.filter(b=>b.game!==REGEX_GAME||b.folder!==name)
  RegexEngine.deleteFolder(ui,REGEX_GAME,name)
 }else RegexEngine.moveFolderBy(ui,REGEX_GAME,name,act==='up'?-1:1)
 saveRegex();drawRegexBookmarks()
}

// ---- 分享碼 ----
function applyRegexState(state,name){
 if(state.game!==REGEX_GAME)throw Error('這是 PoE1 的分享碼，只支援 PoE2')
 const resolved=RegexEngine.resolveState(state,rx.pages),ui=rx.ui
 for(const page of rx.pages)setRegexPicks(page.id,resolved.picks[page.id]||[])
 for(const [id,values] of Object.entries(RegexEngine.resolvedValues(resolved.values)))ui.numeric[id]={...ui.numeric[id],...values}
 ui.custom=[...state.custom];ui.excludes=[...state.excludes];ui.mode=state.mode;ui.need=state.need||1;ui.outScope='combined'
 const first=rx.pages.find(p=>rxPicked(p.id).length)
 if(first)rx.page=RegexEngine.hostIdOf(rx.pages,first.id)
 rx.group=-1;$('rxFind').value='';saveRegex();drawRegex()
 msg('已套用：'+name+(resolved.missed?'（'+resolved.missed+' 項已不在清單）':''))
}
function openRegexPaste(kind){
 rx.paste=kind
 $('rxPasteTitle').textContent=kind==='bookmarks'?'匯入書籤':'貼上分享碼'
 $('rxPasteNote').textContent=kind==='bookmarks'?'貼上書籤碼，書籤會加到現有的後面，同名的會自動改名。exile-appraiser 匯出的書籤碼也能用。':'貼上分享碼會取代目前所有清單的勾選。書籤不受影響。'
 $('rxPasteText').value='';rxError('rxPasteError',null);$('rxPasteDialog').showModal()
}
async function confirmRegexPaste(){
 const code=$('rxPasteText').value
 if(rx.paste==='share')applyRegexState((await RegexEngine.decodeShare(code)).state,'分享碼')
 else{
  const {pack}=await RegexEngine.decodeBookmarks(code),before=pack.bookmarks.length
  pack.bookmarks=pack.bookmarks.filter(b=>b.game===REGEX_GAME);pack.folders.poe1=[]
  if(!pack.bookmarks.length)throw Error(before?'裡面只有 PoE1 的書籤':'裡面沒有書籤')
  const {state,added}=RegexEngine.mergeBookmarks(rx.ui,pack)
  rx.ui.bookmarks=state.bookmarks;rx.ui.folders=state.folders
  saveRegex();drawRegexBookmarks();msg('已匯入 '+added.length+' 條書籤')
 }
 $('rxPasteDialog').close()
}

// ---- 事件 ----
async function openRegexPanel(){
 tab(plannerMode==='combat'?'sim':plannerMode)
 document.querySelector('main').classList.add('searching')
 for(const id of ['sim','plan','routePlan','combat'])$(id).classList.remove('active')
 $('regexOpen').classList.add('active')
 if(!rx.ui){$('rxBody').hidden=true;$('rxLoading').hidden=false;$('rxLoading').textContent='正在載入詞綴清單…'}
 try{await loadRegex()}catch(error){$('rxLoading').textContent=error.message;return}
 $('rxLoading').hidden=true;$('rxBody').hidden=false
 $('rxTemplate').replaceChildren(new Option('套用範本…',''),...RegexEngine.parseTemplates(REGEX_DATA.templates).templates.map(t=>new Option(t.name.zh,t.id)))
 drawRegex()
}
function closeRegexPanel(){
 document.querySelector('main').classList.remove('searching')
 $('regexOpen').classList.remove('active')
}
$('regexOpen').onclick=safe(openRegexPanel)
$('rxPage').onchange=()=>{rx.page=$('rxPage').value;rx.group=-1;$('rxFind').value='';rx.manual=null;saveRegex();drawRegex();$('rxList').scrollTop=0}
$('rxMode').onclick=e=>{const mode=e.target.dataset.mode;if(!mode)return;rx.ui.mode=mode;rx.manual=null;changedRegex();drawRegexList()}
$('rxLang').onclick=e=>{const lang=e.target.dataset.lang;if(!lang)return;rx.ui.lang=lang;rx.manual=null;changedRegex();drawRegexList()}
$('rxNeed').oninput=()=>{rx.ui.need=RegexEngine.sanitizeNeed(+$('rxNeed').value);rx.manual=null;changedRegex();drawRegexList()}
$('rxNeed').onblur=()=>{$('rxNeed').value=rx.ui.need}
$('rxGroup').onchange=()=>{rx.group=+$('rxGroup').value;drawRegexList();$('rxList').scrollTop=0}
liveSearch($('rxFind'),()=>{drawRegexList();$('rxList').scrollTop=0})
$('rxAll').onclick=()=>{setRegexPicks(rx.page,[...rxPicked(rx.page),...rxVisible()]);changedRegex();drawRegexList()}
$('rxClear').onclick=()=>{
 for(const page of rx.pages)if(rxPicked(page.id).length)setRegexPicks(page.id,[])
 rx.ui.custom=[];rx.ui.excludes=[];rx.manual=null;changedRegex();drawRegexList()
}
$('rxSection').ontoggle=()=>{
 const collapsed=rx.ui.collapsed.filter(id=>id!==rx.page)
 rx.ui.collapsed=$('rxSection').open?collapsed:[...collapsed,rx.page];saveRegex()
}
for(const id of ['rxList','rxSectionRows']){
 $(id).addEventListener('change',e=>{
  const row=e.target.closest('[data-row]');if(!row)return
  const page=rxPage(row.dataset.page),index=+row.dataset.row
  if(e.target.type==='checkbox'){
   const list=rxPicked(page.id);setRegexPicks(page.id,e.target.checked?[...list,index]:list.filter(i=>i!==index))
   redrawRow(row);changedRegex()
  }else if(e.target.dataset.value==='choice'){
   setRxValue(page,index,{...rxValue(page,page.entries[index]),choice:e.target.value});redrawRow(row);changedRegex()
  }
 })
 // 輸入數字時不重畫整列，游標才不會跳掉。
 $(id).addEventListener('input',e=>{
  const row=e.target.closest('[data-row]'),name=e.target.dataset.value
  if(!row||!['min','max'].includes(name))return
  const page=rxPage(row.dataset.page),index=+row.dataset.row,value={...rxValue(page,page.entries[index])}
  if(e.target.value===''||+e.target.value<0)delete value[name];else value[name]=Math.trunc(+e.target.value)
  setRxValue(page,index,value)
  row.classList.add('on');row.querySelector('[type=checkbox]').checked=true;changedRegex()
 })
 $(id).addEventListener('click',e=>{
  const row=e.target.closest('[data-row]'),button=e.target.closest('button')
  if(!row||!button)return
  const page=rxPage(row.dataset.page),index=+row.dataset.row,value=rxValue(page,page.entries[index]),{rarity,corruption}=button.dataset
  if('solo' in button.dataset){const next={...value};if(next.solo)delete next.solo;else next.solo=true;setRxValue(page,index,next)}
  else setRxValue(page,index,{...value,choice:rarity?RegexEngine.toggleRarityIn(value.choice,rarity):RegexEngine.toggleCorruptionIn(value.choice,corruption)})
  redrawRow(row);changedRegex()
 })
}
function addRegexText(kind){
 const text=$('rxText').value.trim()
 if(!text)return
 if(!rx.ui[kind].includes(text))rx.ui[kind]=[...rx.ui[kind],text]
 $('rxText').value='';rx.ui.outScope='combined';rx.manual=null;changedRegex()
}
$('rxAddCustom').onclick=()=>addRegexText('custom')
$('rxAddExclude').onclick=()=>addRegexText('excludes')
$('rxTexts').onclick=e=>{
 const {kind,index}=e.target.closest('button')?.dataset||{}
 if(kind){rx.ui[kind]=rx.ui[kind].filter((_,i)=>i!==+index);rx.manual=null;changedRegex()}
}
$('rxQuery').oninput=()=>{rx.manual=$('rxQuery').value.replace(/[\r\n\t]+/g,' ');drawRegexOutput()}
$('rxReset').onclick=()=>{rx.manual=null;drawRegexOutput()}
$('rxScope').onchange=()=>{rx.ui.outScope=$('rxScope').value;rx.manual=null;changedRegex()}
$('rxCopy').onclick=safe(async()=>{await copyRegex($('rxQuery').value);msg('已複製，貼到遊戲的倉庫搜尋框')})
$('rxSave').onclick=safe(saveRegexBookmark)
$('rxShare').onclick=safe(async()=>{
 const {mode,need,custom,excludes,numeric}=rx.ui
 await copyRegex(await RegexEngine.encodeShare(RegexEngine.shareStateOf(REGEX_GAME,rx.pages,rx.picks,numeric,{mode,need,custom,excludes})));msg('已複製目前勾選的分享碼')
})
$('rxSharePaste').onclick=()=>openRegexPaste('share')
$('rxTemplate').onchange=safe(()=>{
 const found=RegexEngine.parseTemplates(REGEX_DATA.templates).templates.find(t=>t.id===$('rxTemplate').value)
 $('rxTemplate').value=''
 if(found)applyRegexState(found.state,found.name.zh)
})
liveSearch($('rxBookmarkFind'),drawRegexBookmarks)
$('rxBookmarks').onclick=safe(e=>{
 const button=e.target.closest('button');if(!button)return
 if(button.dataset.folderAct){e.preventDefault();return folderAction(button.dataset.folderAct,button.closest('[data-folder]').dataset.folder)}
 return bookmarkAction(button.dataset.act,+button.closest('[data-bookmark]').dataset.bookmark)
})
$('rxBookmarks').addEventListener('toggle',e=>{
 if(e.target.dataset.folder==null||searchTerms($('rxBookmarkFind')).length)return
 if(RegexEngine.setFolderCollapsed(rx.ui,REGEX_GAME,e.target.dataset.folder,!e.target.open))saveRegex()
},true)
$('rxAddFolder').onclick=()=>openRegexEdit({kind:'folder'})
$('rxExport').onclick=safe(async()=>{
 const bookmarks=rx.ui.bookmarks.filter(b=>b.game===REGEX_GAME)
 if(!bookmarks.length)throw Error('沒有書籤可以匯出')
 await copyRegex(await RegexEngine.encodeBookmarks({kind:RegexEngine.BOOKMARK_PACK_KIND,v:RegexEngine.BOOKMARK_PACK_VERSION,folders:{poe1:[],poe2:rx.ui.folders.poe2},bookmarks}));msg('已複製 '+bookmarks.length+' 條書籤的書籤碼')
})
$('rxImport').onclick=()=>openRegexPaste('bookmarks')
$('rxPresets').onclick=()=>{const added=addRegexPresets();saveRegex();drawRegexBookmarks();msg(added?'已補回 '+added+' 條預設書籤':'預設書籤都還在')}
$('rxEditConfirm').onclick=()=>{try{confirmRegexEdit()}catch(error){rxError('rxEditError',error)}}
$('rxEditName').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('rxEditConfirm').click()}
$('rxPasteConfirm').onclick=async()=>{try{await confirmRegexPaste()}catch(error){rxError('rxPasteError',error)}}
