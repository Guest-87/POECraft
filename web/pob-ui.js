'use strict'
// 介面：預覽後才寫入，一次寫入資料夾與全部裝備，失敗時書籤不變。
let pobSource=null,pobRows=[],pobRequest=0
const pobWaiting=new Map()
function pobError(error){
 $('pobError').textContent=error?.message||'';$('pobError').hidden=!error
}
function pobReset(){
 pobSource=null;pobRows=[];pobRequest++
 $('pobPreview').hidden=true;$('pobSave').disabled=true;$('pobRead').disabled=false;$('pobStatus').textContent=''
 pobError(null)
}
function receivePobReply(text){
 let reply
 try{reply=JSON.parse(text)}catch{return}
 const waiting=pobWaiting.get(reply?.id)
 if(!waiting)return
 pobWaiting.delete(reply.id);clearTimeout(waiting.timer)
 if(reply.ok&&typeof reply.data==='string')waiting.resolve(reply.data)
 else waiting.reject(Error(reply.error||'無法下載 POB'))
}
function pobDownload(link){
 const bridge=globalThis.chrome?.webview
 if(!bridge)throw Error('下載連結只能在 Windows 程式使用，請改貼 POB 匯出碼')
 return new Promise((resolve,reject)=>{
  const id=++pobRequest,timer=setTimeout(()=>{pobWaiting.delete(id);reject(Error('下載逾時，請改貼 POB 匯出碼'))},30000)
  pobWaiting.set(id,{resolve,reject,timer})
  bridge.postMessage('pobFetch\n'+JSON.stringify({id,site:link.site,code:link.id}))
 })
}
function pobFolderName(data,name){
 const used=new Set(data.folders.map(f=>f.name.toLowerCase())),base=name.slice(0,72)
 if(!used.has(base.toLowerCase()))return base
 for(let n=2;;n++)if(!used.has((base+' ('+n+')').toLowerCase()))return base+' ('+n+')'
}
const pobRowName=row=>row.item.name+(row.swap?'（第二組武器）':'')
function renderPob(){
 pobRows=pobEquipment(pobSource,$('pobSet').value)
 const list=$('pobList'),good=pobRows.filter(row=>!row.error),unknown=pobRows.reduce((n,row)=>n+(row.unknown?.length||0),0),failed=pobRows.length-good.length
 list.replaceChildren()
 for(const row of pobRows){
  const line=document.createElement('li'),name=document.createElement('b'),info=document.createElement('small')
  name.textContent=row.slot+'　'+(row.error?row.title:pobRowName(row));line.append(name)
  info.textContent=row.error?'':[row.item.base,rarities[row.item.rarity],row.item.mods.length+' 條詞綴'].filter(Boolean).join(' · ');line.append(info)
  for(const text of row.error?['無法匯入：'+row.error]:[...row.notes,...row.unknown.map(t=>'未辨識：'+t)]){
   const warn=document.createElement('small');warn.className='warn';warn.textContent=text;line.append(warn)
  }
  list.append(line)
 }
 $('pobStatus').textContent=[pobSource.className,pobSource.level&&'等級 '+pobSource.level,'共 '+good.length+' 件裝備',unknown&&unknown+' 條詞綴未辨識，會保留原文',failed&&failed+' 件無法匯入'].filter(Boolean).join(' · ')
 $('pobPreview').hidden=false;$('pobSave').disabled=!good.length
}
$('openPob').onclick=()=>{
 pobReset();$('pobCode').value='';$('pobDialog').showModal();$('pobCode').focus()
}
$('pobCode').oninput=pobReset
$('pobRead').onclick=async()=>{
 pobReset()
 const request=pobRequest,text=$('pobCode').value
 let ticket=request
 $('pobRead').disabled=true;$('pobStatus').textContent='讀取中…'
 try{
  const link=pobLink(text)
  // poe.ninja 會以驗證頁擋下程式下載，不繞過。
  if(!link&&/^(?:https?:\/\/)?(?:www\.)?poe\.ninja\//i.test(text.trim()))throw Error('poe.ninja 不允許程式下載，請在該網頁複製 POB 匯出碼後貼上')
  if(!link&&/^(?:https?:\/\/|www\.)/i.test(text.trim()))throw Error('不支援這個網址，請使用 pobb.in 或 poe2db.tw 的 POB 連結，或直接貼上匯出碼')
  const download=link?pobDownload(link):null
  ticket=pobRequest
  const build=pobBuild(await pobDecode(download?await download:text))
  // 傳奇名稱與詞綴的繁中資料；載入失敗時保留英文。
  await loadUniques().catch(()=>{})
  if(ticket!==pobRequest)return
  if(!build.jewels.length&&!build.sets.some(s=>s.slots.length))throw Error('這份 POB 沒有穿戴中的裝備')
  pobSource=build
  $('pobSet').replaceChildren(...build.sets.map((s,n)=>new Option(s.title||'裝備組合 '+(n+1),s.id)))
  $('pobSet').value=build.active;$('pobSetLabel').hidden=build.sets.length<2
  $('pobFolder').value=pobFolderName(readBookmarks(),[build.className||'POB 匯入',build.level&&'Lv.'+build.level].filter(Boolean).join(' '))
  renderPob()
 }catch(error){if(ticket===pobRequest){pobReset();pobError(error)}}
 finally{if(ticket===pobRequest)$('pobRead').disabled=false}
}
$('pobSet').onchange=()=>{try{renderPob();pobError(null)}catch(error){pobError(error)}}
$('pobSave').onclick=()=>{
 try{
  const name=$('pobFolder').value.trim(),rows=pobRows.filter(row=>!row.error)
  if(!name)throw Error('請輸入資料夾名稱')
  if(!pobSource||!rows.length)throw Error('沒有可匯入的裝備')
  const data=readBookmarks()
  if(data.folders.some(f=>f.name.toLowerCase()===name.toLowerCase()))throw Error('已有同名資料夾')
  const folder={id:crypto.randomUUID(),name,...(pobSource.level?{level:pobSource.level}:{})}
  data.folders.push(folder)
  for(const row of rows)data.entries.push({id:crypto.randomUUID(),name:pobRowName(row),folderId:folder.id,slot:row.slot,equipped:row.equipped,item:snapshotItem(row.item)})
  try{writeBookmarks(data)}catch{throw Error('本機儲存空間不足，沒有匯入任何裝備')}
  activeBookmarkFolder=folder.id;$('bookmarkFind').value=''
  $('pobDialog').close();renderBookmarkLibrary();bookmarkError('bookmarkError',null)
  msg('已從 POB 匯入 '+rows.length+' 件裝備到「'+name+'」')
 }catch(error){pobError(error)}
}
