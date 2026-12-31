'use strict'

const BOOKMARK_STORAGE='poecraft.bookmarks.v1'
const FAVORITES_FOLDER='favorites'
const equipmentSlots=['頭部','胸甲','手套','鞋子','主手武器','副手武器／盾牌','項鍊','戒指','腰帶','珠寶','護符','藥劑','其他']
let activeBookmarkFolder='all'
let bookmarkDraft=null

function readBookmarks(){
 const raw=localStorage.getItem(BOOKMARK_STORAGE)
 if(!raw)return {version:1,folders:[{id:FAVORITES_FOLDER,name:'我的最愛'}],entries:[]}
 const data=JSON.parse(raw)
 if(data.version!==1||!Array.isArray(data.folders)||!Array.isArray(data.entries)||!data.folders.some(f=>f.id===FAVORITES_FOLDER))throw Error('書籤資料無法讀取')
 for(const entry of data.entries)if(typeof repairPobSockets==='function')entry.item=repairPobSockets(entry.item)
 return data
}

function writeBookmarks(data){
 localStorage.setItem(BOOKMARK_STORAGE,JSON.stringify(data))
}

function snapshotItem(item){
 return JSON.parse(JSON.stringify(item))
}

function inferEquipmentSlot(item){
 if(baseMap[item.base]?.startsWith('Boots'))return '鞋子'
 const part=typeof basePart==='function'?basePart(baseMap[item.base]):null
 if(part&&equipmentSlots.includes(part))return part
 const type=item.itemClass||''
 const classes=[[/頭盔|頭部|helmet/i,'頭部'],[/胸甲|body armou?r/i,'胸甲'],[/手套|gloves/i,'手套'],[/鞋子|長靴|靴|boots/i,'鞋子'],[/盾|箭袋|聚能器|shield|quiver|focus/i,'副手武器／盾牌'],[/武器|劍|斧|錘|矛|弓|杖|匕首|weapon|sword|axe|bow|staff|wand|sceptre|dagger|mace|spear|crossbow/i,'主手武器'],[/項鍊|護身符|amulet/i,'項鍊'],[/戒指|ring/i,'戒指'],[/腰帶|belt/i,'腰帶'],[/珠寶|jewel/i,'珠寶'],[/護符|charm/i,'護符'],[/藥劑|flask/i,'藥劑']]
 return classes.find(([re])=>re.test(type))?.[1]||'其他'
}

function newBookmarkFolder(data,name){
 const trimmed=name.trim()
 if(!trimmed)throw Error('請輸入資料夾名稱')
 if(data.folders.some(f=>f.name.toLowerCase()===trimmed.toLowerCase()))throw Error('已有同名資料夾')
 const folder={id:crypto.randomUUID(),name:trimmed}
 data.folders.push(folder)
 writeBookmarks(data)
 return folder.id
}

function bookmarkError(id,error){
 const box=$(id)
 box.textContent=error?.message||''
 box.hidden=!error
}

function populateBookmarkFolders(data,selected){
 const menu=$('bookmarkFolder')
 menu.replaceChildren(...data.folders.map(f=>new Option(f.name,f.id)))
 menu.value=data.folders.some(f=>f.id===selected)?selected:FAVORITES_FOLDER
}

function renderLoadout(folder,entries){
 const box=document.createElement('section'),worn=entries.filter(e=>e.equipped)
 box.id='loadoutPanel';box.className='card'
 const add=(tag,text,className)=>{const node=document.createElement(tag);node.textContent=text;if(className)node.className=className;box.append(node);return node}
 add('b','角色配裝檢查 · 裝備中 '+worn.length+' 件')
 const level=document.createElement('input'),maji=document.createElement('input')
 level.type='number';level.min=1;level.max=100;level.step=1;level.value=folder.level??'';level.placeholder='選填';level.dataset.loadout='level'
 maji.type='checkbox';maji.checked=!!folder.maji;maji.dataset.loadout='maji'
 add('label','角色等級 ').append(level)
 add('label','').append(maji,' 已配置聖賢智慧（薩滿）')
 if(!worn.length){add('p','勾選下方書籤的「裝備中」，即可檢查全身限制與跨裝備效果。');return box}
 const report=loadoutReport(worn,{level:folder.level??null,maji:!!folder.maji})
 if(report.problems.length)for(const text of report.problems)add('p',text,'warn')
 else add('p','未發現全身限制衝突。','ok')
 for(const text of report.unknown)add('p',text,'warn')
 add('p','符文 '+report.counts.runes+' 個 · 魔偶 '+report.counts.idols+' 個 · 已汙染裝備 '+report.counts.corrupted+' 件'+(report.required>1?' · 增幅需求等級 '+report.required:''))
 for(const text of report.effects)add('p',text)
 for(const [active,title] of [[true,'生效的命定效果'],[false,'未生效的命定效果（需要聖賢智慧）']]){
  const rows=report.bonded.filter(r=>r.active===active)
  if(!rows.length)continue
  const details=add('details','');details.open=active
  const summary=document.createElement('summary');summary.textContent=title+' '+rows.length+' 項';details.append(summary)
  for(const row of rows){const p=document.createElement('p');p.textContent=row.text;details.append(p)}
 }
 add('small','僅限數量以全身計算是依玩家攻略的說明。裝備本身的等級與屬性需求、武器切換未計入。')
 return box
}

function renderBookmarkLibrary(){
 const data=readBookmarks()
 const folders=$('bookmarkFolders'),contents=$('bookmarkContents')
 folders.replaceChildren();contents.replaceChildren()
 if(activeBookmarkFolder!=='all'&&!data.folders.some(f=>f.id===activeBookmarkFolder))activeBookmarkFolder='all'
 for(const folder of [{id:'all',name:'全部書籤'},...data.folders]){
  const count=data.entries.filter(e=>folder.id==='all'||e.folderId===folder.id).length
  const button=document.createElement('button')
  button.dataset.folder=folder.id
  button.classList.toggle('active',folder.id===activeBookmarkFolder)
  button.textContent=folder.name+'　'+count
  folders.append(button)
 }
 const entries=data.entries.filter(e=>activeBookmarkFolder==='all'||e.folderId===activeBookmarkFolder)
 const title=document.createElement('h3')
 title.textContent=activeBookmarkFolder==='all'?'全部書籤':data.folders.find(f=>f.id===activeBookmarkFolder).name
 contents.append(title)
 if(activeBookmarkFolder!=='all')contents.append(renderLoadout(data.folders.find(f=>f.id===activeBookmarkFolder),entries))
 for(const slot of equipmentSlots){
  const list=entries.filter(e=>e.slot===slot)
  const group=document.createElement('details'),summary=document.createElement('summary')
  group.className='bookmark-slot';group.open=list.length>0
  summary.textContent=slot+'　'+list.length
  group.append(summary)
  if(!list.length){
   const empty=document.createElement('p');empty.textContent='尚無書籤';group.append(empty)
  }
  for(const entry of list){
   const card=document.createElement('div'),load=document.createElement('button'),name=document.createElement('b'),info=document.createElement('small'),remove=document.createElement('button')
   card.className='bookmark-entry';load.className='bookmark-load';load.dataset.entry=entry.id
   name.textContent=entry.name
   const folder=data.folders.find(f=>f.id===entry.folderId)
   info.textContent=[entry.item.base,rarities[entry.item.rarity]||'未知','物品等級 '+entry.item.level,activeBookmarkFolder==='all'?folder?.name:null].filter(Boolean).join(' · ')
   load.insertAdjacentHTML('afterbegin',bootIcon(entry.item.base))
   load.append(name,info)
   for(const mod of entry.item.mods){
    const line=document.createElement('small')
    line.textContent=(sideName[mod.side]||(entry.item.rarity===3?'傳奇':'未分類'))+' · '+mod.text
    load.append(line)
   }
   remove.textContent='移除';remove.className='bookmark-remove';remove.dataset.remove=entry.id
   card.append(load,remove)
   if(activeBookmarkFolder!=='all'){
    const label=document.createElement('label'),box=document.createElement('input')
    box.type='checkbox';box.checked=!!entry.equipped;box.dataset.equip=entry.id
    label.append(box,' 裝備中');card.append(label)
   }
   group.append(card)
  }
  contents.append(group)
 }
 filterBookmarks()
}
function filterBookmarks(){
 const terms=searchTerms($('bookmarkFind'))
 for(const group of $('bookmarkContents').querySelectorAll('.bookmark-slot')){
  const shown=filterItems(group.querySelectorAll('.bookmark-entry'),terms,entry=>entry.querySelector('.bookmark-load'))
  group.hidden=!!terms.length&&!shown
 }
}
liveSearch($('bookmarkFind'),filterBookmarks)

$('browseBookmarks').onclick=()=>{
 bookmarkError('bookmarkError',null)
 $('bookmarkFind').value=''
 $('bookmarkDialog').showModal()
 try{renderBookmarkLibrary()}catch(error){bookmarkError('bookmarkError',error)}
}
$('bookmarkFolders').onclick=e=>{
 const button=e.target.closest('[data-folder]')
 if(!button)return
 activeBookmarkFolder=button.dataset.folder
 try{renderBookmarkLibrary();bookmarkError('bookmarkError',null)}catch(error){bookmarkError('bookmarkError',error)}
}
$('addFolder').onclick=()=>{
 try{
  activeBookmarkFolder=newBookmarkFolder(readBookmarks(),$('folderName').value)
  $('folderName').value='';renderBookmarkLibrary();bookmarkError('bookmarkError',null)
 }catch(error){bookmarkError('bookmarkError',error)}
}
$('bookmarkContents').onclick=e=>{
 const load=e.target.closest('[data-entry]'),remove=e.target.closest('[data-remove]')
 try{
  const data=readBookmarks()
  if(load){
   const entry=data.entries.find(x=>x.id===load.dataset.entry)
   if(!entry)throw Error('找不到此書籤')
   loadItem(snapshotItem(entry.item));$('bookmarkDialog').close()
  }else if(remove&&confirm('要移除此裝備書籤嗎？')){
   data.entries=data.entries.filter(x=>x.id!==remove.dataset.remove)
   writeBookmarks(data);renderBookmarkLibrary()
  }
 }catch(error){bookmarkError('bookmarkError',error)}
}
$('bookmarkContents').onchange=e=>{
 const {equip,loadout}=e.target.dataset
 if(!equip&&!loadout)return
 try{
  const data=readBookmarks()
  if(equip){
   const entry=data.entries.find(x=>x.id===equip)
   if(!entry)throw Error('找不到此書籤')
   entry.equipped=e.target.checked
  }else{
   const folder=data.folders.find(f=>f.id===activeBookmarkFolder)
   if(loadout==='maji')folder.maji=e.target.checked
   else{
    if(!e.target.validity.valid)throw Error('請輸入 1 至 100 的角色等級')
    folder.level=e.target.value===''?null:+e.target.value
   }
  }
  writeBookmarks(data);renderBookmarkLibrary();bookmarkError('bookmarkError',null)
 }catch(error){bookmarkError('bookmarkError',error)}
}
$('saveBookmark').onclick=()=>{
 bookmarkDraft=snapshotItem(current())
 bookmarkError('saveBookmarkError',null)
 $('bookmarkName').value=bookmarkDraft.name||bookmarkDraft.base
 $('bookmarkSummary').textContent=bookmarkDraft.base+' · 物品等級 '+bookmarkDraft.level+' · '+bookmarkDraft.mods.length+' 條詞綴'
 $('bookmarkSlot').replaceChildren(...equipmentSlots.map(s=>new Option(s,s)))
 $('bookmarkSlot').value=inferEquipmentSlot(bookmarkDraft)
 $('saveFolderName').value=''
 $('saveBookmarkDialog').showModal()
 try{populateBookmarkFolders(readBookmarks(),activeBookmarkFolder)}catch(error){bookmarkError('saveBookmarkError',error)}
 $('bookmarkName').focus();$('bookmarkName').select()
}
$('addSaveFolder').onclick=()=>{
 try{
  const data=readBookmarks(),id=newBookmarkFolder(data,$('saveFolderName').value)
  $('saveFolderName').value='';populateBookmarkFolders(data,id);bookmarkError('saveBookmarkError',null)
 }catch(error){bookmarkError('saveBookmarkError',error)}
}
$('confirmBookmark').onclick=()=>{
 try{
  const name=$('bookmarkName').value.trim()
  if(!name)throw Error('請輸入裝備名稱')
  const data=readBookmarks(),folderId=$('bookmarkFolder').value,slot=$('bookmarkSlot').value
  if(!data.folders.some(f=>f.id===folderId)||!equipmentSlots.includes(slot)||!bookmarkDraft)throw Error('請選擇有效的資料夾及部位')
  data.entries.push({id:crypto.randomUUID(),name,folderId,slot,item:snapshotItem(bookmarkDraft)})
  writeBookmarks(data);activeBookmarkFolder=folderId
  $('saveBookmarkDialog').close();msg('已加入裝備書籤：'+name)
 }catch(error){bookmarkError('saveBookmarkError',error)}
}
