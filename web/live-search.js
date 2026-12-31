'use strict'
// 全程式共用的即時搜尋。每打一個字就篩選，不需 Enter；空白分隔的多個詞須同時符合。
//   liveSearch(input,filter)      輸入時呼叫 filter，注音或拼音選字完成前不觸發
//   searchTerms(input 或文字)      目前生效的搜尋詞，選字途中維持選字前的內容
//   searchMatches(text,terms)     是否符合
//   searchHighlight(text,terms)   轉成安全的 HTML，符合的字包在 <mark>
//   filterItems(elements,terms)   隱藏不符合的元素並標亮，回傳符合數量
//   searchSelect(select)          將下拉選單改成可打字搜尋的清單，原 select 的 value 與 change 照常使用
//                                 option.dataset.search 可放不顯示的別名

// 長度不變，標亮時才能對回原文位置。
const foldSearch=text=>String(text).replace(/[\s\S]/g,c=>{
 const code=c.charCodeAt(0)
 if(code>=0xff01&&code<=0xff5e)c=String.fromCharCode(code-0xfee0)
 else if(code===0x3000)c=' '
 const lower=c.toLowerCase()
 return lower.length===1?lower:c
})
const composingSearch=new WeakMap(),searchFilters=new WeakMap()
function searchTerms(source){
 const text=typeof source==='string'?source:composingSearch.get(source)??source.value
 return foldSearch(text).split(/\s+/).filter(Boolean)
}
function searchMatches(text,terms){
 const folded=foldSearch(text)
 return terms.every(term=>folded.includes(term))
}
// 找不到時的寬鬆比對：回復、恢復、回覆視為相同，並容許中間夾字，例如「冷卻回復」找到「冷卻時間恢復率」。
const looseFold=text=>foldSearch(text).replace(/[覆複]/g,'復').replace(/恢/g,'回')
function looseMatches(text,terms){
 const folded=looseFold(text)
 return terms.every(term=>{
  let at=0
  return (looseFold(term).match(/[\s\S]{1,2}/g)||[]).every(part=>{const found=folded.indexOf(part,at);at=found+part.length;return found>=0})
 })
}
// 依序回傳 [文字, 是否符合]。
function searchParts(text,terms){
 text=String(text)
 const folded=foldSearch(text),hit=new Uint8Array(text.length),parts=[]
 for(const term of terms)for(let at=folded.indexOf(term);at>=0;at=folded.indexOf(term,at+1))hit.fill(1,at,at+term.length)
 for(let from=0,to;from<text.length;from=to){
  for(to=from+1;to<text.length&&hit[to]===hit[from];)to++
  parts.push([text.slice(from,to),!!hit[from]])
 }
 return parts
}
function searchHighlight(text,terms){
 const safe=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 return searchParts(text,terms).map(([part,hit])=>hit?'<mark>'+safe(part)+'</mark>':safe(part)).join('')
}
function liveSearch(input,filter){
 const bound=searchFilters.has(input)
 searchFilters.set(input,filter)
 if(bound)return
 const run=()=>searchFilters.get(input)()
 // 選字中的文字會先出現在 input.value，選定後才採用。
 input.addEventListener('compositionstart',()=>composingSearch.set(input,input.value))
 input.addEventListener('compositionend',()=>{composingSearch.delete(input);run()})
 input.addEventListener('input',event=>{if(!event.isComposing&&!composingSearch.has(input))run()})
}
function markMatches(root,terms){
 for(const mark of root.querySelectorAll('mark'))mark.replaceWith(mark.textContent)
 root.normalize()
 if(!terms.length)return
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[]
 while(walker.nextNode())nodes.push(walker.currentNode)
 for(const node of nodes){
  const parts=searchParts(node.data,terms)
  if(parts.some(([,hit])=>hit))node.replaceWith(...parts.map(([part,hit])=>{
   if(!hit)return part
   const mark=document.createElement('mark');mark.textContent=part
   return mark
  }))
 }
}
function filterItems(elements,terms,label=element=>element){
 let shown=0
 for(const element of elements){
  const source=label(element),match=searchMatches(source.textContent,terms)
  element.hidden=!match
  if(match){shown++;markMatches(source,terms)}
 }
 return shown
}

let openSearchSelect=null
function searchSelect(select,input=document.createElement('input')){
 if(!select||select.dataset.searchSelect!=null)return
 select.dataset.searchSelect=''
 const name=select.getAttribute('aria-label')||select.labels?.[0]?.firstChild?.textContent.trim()||'選項'
 // 不用 search 類型：Escape 會清空它並重新開啟清單。
 input.type='text';input.autocomplete='off';input.spellcheck=false
 input.classList.add('search-select')
 for(const [key,value] of [['role','combobox'],['aria-label','搜尋'+name],['aria-autocomplete','list'],['aria-expanded','false']])input.setAttribute(key,value)
 if(!input.isConnected)select.before(input)
 select.classList.add('search-select-native');select.tabIndex=-1;select.setAttribute('aria-hidden','true')
 let panel=null,active=-1
 function sync(){
  input.disabled=select.disabled
  if(panel)return draw()
  // 選字中不改寫輸入框，避免中斷輸入法。
  if(!composingSearch.has(input))input.value=select.selectedOptions[0]?.textContent||''
  input.placeholder='搜尋'+name+'…'
 }
 // 程式直接指定 value 時不會有事件，需另行更新顯示文字。
 const native=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value')
 Object.defineProperty(select,'value',{configurable:true,get(){return native.get.call(this)},set(value){native.set.call(this,value);sync()}})
 new MutationObserver(sync).observe(select,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['disabled']})
 select.addEventListener('change',sync)
 function place(){
  const box=input.getBoundingClientRect(),below=innerHeight-box.bottom-8,above=box.top-8,up=below<220&&above>below
  const width=Math.min(Math.max(box.width,260),innerWidth-16)
  Object.assign(panel.style,{width:width+'px',left:Math.max(8,Math.min(box.left,innerWidth-width-8))+'px',maxHeight:Math.min(420,up?above:below)+'px',
   top:up?'auto':box.bottom+2+'px',bottom:up?innerHeight-box.top+2+'px':'auto'})
 }
 function draw(){
  const terms=searchTerms(input),rows=[]
  const wording=option=>option.textContent+' '+(option.dataset.search||''),match=[...select.options].some(option=>searchMatches(wording(option),terms))?searchMatches:looseMatches
  let group=null
  active=-1
  ;[...select.options].forEach((option,index)=>{
   const text=option.textContent
   if(!match(wording(option),terms))return
   const heading=option.parentElement.label
   if(heading&&heading!==group)rows.push('<h3>'+searchHighlight(heading,[])+'</h3>')
   group=heading
   if(active<0&&!option.disabled&&(terms.length||option.selected))active=index
   rows.push('<button type="button" tabindex="-1" role="option" id="searchOption'+index+'" data-index="'+index+'" aria-selected="'+option.selected+'"'+(option.disabled?' disabled':'')+'>'+searchHighlight(text,terms)+'</button>')
  })
  panel.innerHTML=rows.join('')||'<p>查無符合的項目</p>'
  panel.scrollTop=0
  mark()
 }
 function mark(){
  panel.querySelector('.active')?.classList.remove('active')
  const row=panel.querySelector('[data-index="'+active+'"]')
  input.toggleAttribute('aria-activedescendant',!!row)
  if(!row)return
  row.classList.add('active');input.setAttribute('aria-activedescendant',row.id)
  row.scrollIntoView({block:'nearest'})
 }
 function open(clear){
  if(input.disabled)return
  if(panel)return draw()
  openSearchSelect?.()
  if(clear){input.placeholder=input.value||input.placeholder;input.value=''}
  panel=document.createElement('div')
  panel.className='search-options';panel.id='searchOptions';panel.popover='manual';panel.setAttribute('role','listbox')
  // 放在對話框內才能操作；不放在 label 內，避免點選時又觸發輸入框。
  ;(input.closest('dialog')||document.body).append(panel)
  panel.onmousedown=event=>event.preventDefault()
  panel.onclick=event=>{const row=event.target.closest('[data-index]');if(row)choose(+row.dataset.index)}
  panel.showPopover()
  openSearchSelect=close
  input.setAttribute('aria-expanded','true');input.setAttribute('aria-controls',panel.id)
  window.addEventListener('resize',close);document.addEventListener('scroll',moved,true)
  place();draw()
 }
 function moved(event){if(event.target!==panel)input.isConnected?place():close()}
 function close(){
  if(!panel)return
  panel.remove();panel=null;openSearchSelect=null
  input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');input.removeAttribute('aria-controls')
  window.removeEventListener('resize',close);document.removeEventListener('scroll',moved,true)
  sync()
 }
 function choose(index){
  select.selectedIndex=index
  close()
  select.dispatchEvent(new Event('change',{bubbles:true}))
 }
 liveSearch(input,()=>open(false))
 input.addEventListener('focus',()=>{if(!panel)input.select()})
 input.addEventListener('click',()=>{if(!panel)open(true)})
 input.addEventListener('blur',close)
 input.addEventListener('keydown',event=>{
  if(event.isComposing||event.keyCode===229)return
  if(event.key==='Escape'&&panel){event.preventDefault();event.stopPropagation();close();input.select()}
  else if(event.key==='Enter'){
   event.preventDefault()
   if(panel&&active>=0){choose(active);if(input.isConnected)input.select()}
   else if(!panel)open(true)
  }else if(event.key==='ArrowDown'||event.key==='ArrowUp'){
   event.preventDefault()
   if(!panel)return open(true)
   const rows=[...panel.querySelectorAll('[data-index]:enabled')].map(row=>+row.dataset.index),at=rows.indexOf(active)
   if(rows.length){active=rows[at<0?0:(at+(event.key==='ArrowDown'?1:-1)+rows.length)%rows.length];mark()}
  }
 })
 sync()
}
