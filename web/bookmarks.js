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
    line.textContent=(sideName[mod.side]||'未分類')+' · '+mod.text
    load.append(line)
   }
   remove.textContent='移除';remove.className='bookmark-remove';remove.dataset.remove=entry.id
   card.append(load,remove);group.append(card)
  }
  contents.append(group)
 }
}

$('browseBookmarks').onclick=()=>{
 bookmarkError('bookmarkError',null)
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
