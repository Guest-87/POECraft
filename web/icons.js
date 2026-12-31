// Inventory art is loaded from the installed local cache; missing files use the local symbols.
const artFiles=new Map(Object.entries(globalThis.ARTWORK||{}))
const localArtFiles=new Map(Object.entries(globalThis.LOCAL_ARTWORK||{}))
const failedArt=new Set()
let artSequence=Date.now()
const assetVersions=new Map()
const artSession=artSequence
const artEscape=s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function artSource(url){return url+'?cache='+(assetVersions.get(url)||artSession)}
function taggedFallback(name,kind,html){
 return html.replace(/^<([a-zA-Z]+)/,'<$1 data-art-name="'+artEscape(name)+'" data-art-kind="'+artEscape(kind)+'"')
}
function artImage(name,kind='material'){
 const url=localArtFiles.get(artFiles.get(name))
 if(!url||failedArt.has(new URL(artSource(url),document.baseURI).href))return ''
 return '<img class="art" alt="" draggable="false" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="'+artEscape(artSource(url))+'" data-art-name="'+artEscape(name)+'" data-art-kind="'+artEscape(kind)+'">'
}
function materialIcon(name,kind='material'){
 const art=artImage(name,kind)
 return art||taggedFallback(name,kind,materialFallback(name,kind))
}
function materialFallback(name,kind){
 const coin=coins.findIndex(c=>name===c||name==='高階'+c||name==='完美'+c)
 if(coin>=0)return orbFallback(coin)
 if(typeof craftGlyph==='function'&&['omen','essence','socket','blood','bone','corruption'].includes(kind))return craftGlyph(kind)
 return '<span class="art material-placeholder" aria-hidden="true">◈</span>'
}
document.addEventListener('error',event=>{
 const target=event.target
 if(!(target instanceof HTMLImageElement)||!target.dataset.artName)return
 failedArt.add(target.src)
 const {artName,artKind}=target.dataset
 target.outerHTML=taggedFallback(artName,artKind,artKind==='base'?baseFallback(artName):materialFallback(artName,artKind))
},true)
function refreshArtwork(filename){
 // Replace only affected icons. Do not render or invalidate an active craft plan.
 const urlForName=name=>localArtFiles.get(artFiles.get(name))
 const changed=new Set()
 const nodes=[...document.querySelectorAll('[data-art-name]')].filter(node=>{
  const url=urlForName(node.dataset.artName)
  if(!url||filename&&url.split('/').at(-1)!==filename)return false
  if(filename||node.tagName!=='IMG'||node.complete&&!node.naturalWidth){changed.add(url);return true}
  return false
 })
 for(const url of changed){
  failedArt.delete(new URL(artSource(url),document.baseURI).href)
  assetVersions.set(url,++artSequence)
 }
 for(const node of nodes){
  const {artName,artKind}=node.dataset
  const html=artImage(artName,artKind)
  if(html)node.outerHTML=html
 }
}
function updateArtworkMap(mapping){
 for(const [url,path] of Object.entries(mapping)){
  if(/^artwork-cache\/[a-f0-9]{32}\.(?:webp|png)$/.test(path))localArtFiles.set(url,path)
 }
 refreshArtwork()
}
async function refreshCachedFonts(){
 if(!document.fonts||typeof FontFace==='undefined')return
 for(const [name,file,weight] of [['Fontin','Fontin-Regular.ttf','400'],['Fontin','Fontin-Bold.ttf','700'],['Fontin SmallCaps','Fontin-SmallCaps.ttf','400']]){
  try{
   const face=new FontFace(name,'url(fonts-cache/'+file+'?cache='+(++artSequence)+')',{weight})
   await face.load()
   document.fonts.add(face)
  }catch{}
 }
}
const bootTypes={
 Boots_str:'護甲',Boots_dex:'閃避值',Boots_int:'能量護盾',
 Boots_str_dex:'護甲與閃避值',Boots_str_int:'護甲與能量護盾',Boots_dex_int:'閃避值與能量護盾'
}
const metals=['#dfba7d','#a9c682','#c4b7da','#cc9259','#c7c5bb','#8db9ae']
const sigils=[
 'M15 37L32 13 49 37 32 51Z M15 37H49 M32 13V51',
 'M32 13V51M13 32H51M23 23L41 41M23 41L41 23',
 'M14 22L23 30 32 15 41 30 50 22 44 41H20Z M22 46H42',
 'M32 10L38 25 51 31 38 37 32 54 26 37 13 31 26 25Z M32 20V44',
 'M47 32A15 15 0 1 1 17 32A15 15 0 1 1 47 32 M18 46L46 18',
 'M15 33Q29 5 45 23T32 38Q21 22 18 39T49 31 M32 13V20 M32 44V51'
]
function iconDefs(){
 const colors=[...metals,'#87b2a7','#d7cfc1','#a997d3','#f0bc52','#9db2c4','#e28256']
 const gradients=colors.map((c,i)=>'<linearGradient id="g'+i+'" x1="0" y1="0" x2="1" y2=".5"><stop stop-color="#211c16"/><stop offset=".21" stop-color="'+c+'"/><stop offset=".34" stop-color="#f7e6bf"/><stop offset=".55" stop-color="'+c+'"/><stop offset=".83" stop-color="#302618"/><stop offset="1" stop-color="'+c+'"/></linearGradient>').join('')
 return '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'+gradients+
 '<linearGradient id="leather"><stop stop-color="#100f0d"/><stop offset=".45" stop-color="#615446"/><stop offset=".68" stop-color="#332b23"/><stop offset="1" stop-color="#0d0c0a"/></linearGradient>'+
 '<radialGradient id="stone" cx=".38" cy=".3" r=".7"><stop stop-color="#524940"/><stop offset=".55" stop-color="#29251f"/><stop offset="1" stop-color="#090808"/></radialGradient></defs></svg>'
}
function bootIcon(name){return artImage(name,'base')||taggedFallback(name,'base',baseFallback(name))}
function baseFallback(name){
 const n=Object.keys(bootTypes).indexOf(baseMap[name])
 if(n<0)return '<span aria-hidden="true" class="art base-placeholder">◇</span>'
 const g='url(#g'+n+')'
 const boot='<g stroke="'+g+'" stroke-width="1.2" stroke-linejoin="round">'+
 '<path fill="url(#leather)" d="M11 9L47 12 39 51Q46 63 65 66L70 73 67 79H35L24 74V79H8L7 67 14 48Z"/>'+
 '<path fill="'+g+'" d="M6 7L52 10 47 22 37 20 30 27 13 20Z M6 69L39 76H70L67 81 35 81 24 76V81H7Z"/>'+
 '<path fill="#211c16" d="M10 10L49 13 45 18 34 17 29 23 14 17Z"/>'+
 '<path fill="url(#stone)" d="M16 22L30 29 43 23 38 47 25 57 13 46Z M11 51L25 59 39 52 47 61 33 71 7 66Z"/>'+
 '<path fill="'+g+'" d="M19 27L28 33 39 28 28 50Z M42 72L54 63 65 67 70 73Z"/>'+
 '<path fill="none" d="M13 36L26 44 41 36 M11 56L26 64 41 56 M17 11L29 16 41 13"/>'+
 '<path fill="#30251b" d="M29 13L34 17 29 22 24 17Z"/></g>'
 return '<svg class="art" viewBox="0 0 108 92" aria-hidden="true"><g transform="translate(41 0) scale(.87)" opacity=".75">'+boot+'</g><g transform="translate(4 6)">'+boot+'</g></svg>'
}
function orbIcon(n,grade=0){
 if(n==null)return ''
 const name=(n===4?'':grades[grade]||'')+coins[n]
 return artImage(name,'material')||taggedFallback(name,'material',orbFallback(n))
}
function orbFallback(n){
 const g='url(#g'+(6+n)+')'
 return '<svg class="art" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="'+g+'"/><circle cx="32" cy="32" r="24" stroke="#150e0b" stroke-width="2" fill="url(#stone)"/><circle cx="32" cy="32" r="21" stroke="'+g+'" fill="none" stroke-dasharray="2 4"/><path d="'+sigils[n]+'" stroke="'+g+'" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" fill="none"/></svg>'
}
document.body.insertAdjacentHTML('afterbegin',iconDefs())
