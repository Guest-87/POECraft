'use strict'
let selectedBase=''
function layout(plan,targets,route=false,combat=false){
 document.querySelector('main').classList.toggle('planning',plan)
 document.querySelector('main').classList.toggle('route-planning',route||combat)
 document.querySelector('main').classList.toggle('combat',combat)
 $('library').hidden=plan
 $('work').hidden=route||combat
 $('craft').hidden=plan
 $('targets').hidden=!plan&&!targets
 $('backOdds').hidden=plan
 $('bench').hidden=plan||targets
 $('planner').hidden=!plan||combat
 $('combatPanel').hidden=!combat
 $('targetActions').hidden=plan
}
$('backOdds').onclick=()=>layout(false,false)
$('history').onclick=()=>$('record').showModal()
function refreshBaseSockets(value=+$('baseSockets').value){
 const select=$('baseSockets'),limit=baseSocketLimit(selectedBase)?MAX_SOCKETS:0
 select.replaceChildren(...Array.from({length:limit+1},(_,n)=>new Option(String(n),String(n))))
 select.value=String(Math.min(value,limit))
 $('baseSocketLabel').hidden=!limit
}
$('baseQualityType').replaceChildren(...catalystTypes.map(c=>new Option(c.label,c.tag)))
function filterBases(){
 refreshBaseSockets()
 const base={base:selectedBase,mods:[],extra:[]},kind=qualityMaterial(base)
 $('baseQuality').max=qualityLimit(base);$('baseQualityLabel').hidden=!kind
 if(+$('baseQuality').value>+$('baseQuality').max)$('baseQuality').value=$('baseQuality').max
 $('baseQualityTypeLabel').hidden=!['catalyst','refined'].includes(kind)
 const terms=searchTerms($('lookup')),type=$('defence').value,part=$('part').value
 const list=Object.keys(baseMap).filter(n=>(!part||basePart(baseMap[n])===part)&&(!type||baseMap[n]===type)&&searchMatches(n,terms))
 $('baseCount').textContent=list.length+' 種'
 $('baseList').innerHTML=list.map(n=>'<button data-base="'+esc(n)+'" class="'+(n===selectedBase?'active':'')+'">'+bootIcon(n)+'<span>'+searchHighlight(n,terms)+(specialBases.has(n)?'<small> · 特殊基底</small>':'')+'</span></button>').join('')||'<p>查無符合的基底</p>'
 $('startBase').disabled=!list.includes(selectedBase)
 $('startBase').textContent=$('startBase').disabled?'請選擇基底':'建立 '+selectedBase
}
function syncBase(item){
 selectedBase=baseMap[item.base]?item.base:''
 $('baseLevel').value=item.level
 $('baseQuality').value=qualityState(item).amount
 $('baseQualityType').value=qualityState(item).tag||'life'
 refreshBaseSockets(socketSlots(item)?.length||0)
 if(selectedBase){
  $('part').value=basePart(baseMap[item.base]);refreshDefences()
  if($('defence').value&&$('defence').value!==baseMap[item.base])$('defence').value=''
  if(!searchMatches(selectedBase,searchTerms($('lookup'))))$('lookup').value=''
 }
 filterBases()
 const active=$('baseList').querySelector('.active')
 if(active)active.scrollIntoView({block:'nearest'})
}
const basePart=k=>k==='Historic_Jewels'?'珠寶':equipmentCatalog[k]?.part||(k?.startsWith('Boots')?'鞋子':'其他')
// 防具依防禦類型分底：能量護盾就是智慧底。遊戲寫「智慧」，也有人搜尋「智力」。
const defenceTypes={str:['護甲','力量底'],dex:['閃避值','敏捷底'],int:['能量護盾','智慧底'],str_dex:['護甲與閃避值','力敏底'],str_int:['護甲與能量護盾','力智底'],dex_int:['閃避值與能量護盾','敏智底'],str_dex_int:['護甲、閃避值與能量護盾','力敏智底']}
const attributeOf=slug=>slug.match(/^(?:Boots|Gloves|Helmets|Body_Armours)_((?:str|dex|int)(?:_(?:dex|int))*)$/)?.[1]||''
const baseTypeName=slug=>{const type=defenceTypes[attributeOf(slug)];return type?type[0]+'（'+type[1]+'）':equipmentCatalog[slug]?.title||(slug==='Historic_Jewels'?'歷史珠寶':slug)}
const baseTypeSearch=slug=>attributeOf(slug).split('_').map(a=>({str:'力量底',dex:'敏捷底',int:'智慧底 智力底'})[a]||'').join(' ')
function refreshDefences(){
 const old=$('defence').value,part=$('part').value
 $('defence').replaceChildren(new Option('所有基底類型',''))
 for(const k of Object.keys(BASES).filter(k=>basePart(k)===part)){
  const option=new Option(baseTypeName(k),k);option.dataset.search=baseTypeSearch(k);$('defence').add(option)
 }
 $('defence').value=[...$('defence').options].some(o=>o.value===old)?old:''
}
 for(const part of new Set(Object.keys(BASES).map(basePart)))$('part').add(new Option(part,part))
 $('part').value='鞋子'
 refreshDefences()
 $('part').onchange=()=>{refreshDefences();selectedBase='';filterBases()}
$('defence').onchange=filterBases
liveSearch($('lookup'),filterBases)
$('baseList').onclick=e=>{
 const b=e.target.closest('[data-base]')
 if(!b)return
 selectedBase=b.dataset.base
 filterBases()
}
$('startBase').onclick=safe(()=>{
 let item=create(selectedBase,+$('baseLevel').value);const sockets=baseSocketLimit(selectedBase)?+$('baseSockets').value:0,quality=+$('baseQuality').value
 const material=qualityMaterial(item)
 if(material&&(!Number.isInteger(quality)||quality<0||quality>qualityLimit(item)))throw Error('品質超出基底可設定範圍')
 if(material&&quality)item=setQuality(item,quality,['catalyst','refined'].includes(material)?$('baseQualityType').value:null)
 if(sockets)item.extra.push('插槽：'+Array(sockets).fill('S').join(' '))
 loadItem(item)
})
function filterMods(){
 const list=[...$('odds').querySelectorAll('details,.corruption-result')]
 $('noMatch').hidden=!list.length||filterItems(list,searchTerms($('findMod')),el=>el.querySelector('summary span')||el)>0
}
liveSearch($('findMod'),filterMods)
function currencyCard(name,kind='material'){
 const info=globalThis.CURRENCY_INFO?.[name]
 const properties=info?.properties||[]
 const effects=info?.effects||[]
 return '<article class="currency-card" data-currency-card="'+esc(name)+'"><div class="currency-title">'+esc(name)+'</div>'+
  '<div class="currency-card-body"><div class="currency-properties"><small>可堆疊通貨</small>'+properties.map(value=>'<div>'+esc(value).replace(/(\d+\s*\/\s*\d+|\d+)$/,'<b>$1</b>')+'</div>').join('')+'</div>'+materialIcon(name,kind)+'</div>'+
  (effects.length?'<div class="currency-effects">'+effects.map(value=>'<p>'+esc(value).replaceAll('\n','<br>')+'</p>').join('')+'</div>':'<p class="currency-unavailable">通貨說明尚未收錄</p>')+'</article>'
}
function updatePreview(i){
 $('stepCount').textContent=log.length+' 步'
 $('planBill').innerHTML=$('total').innerHTML
 $('gear').dataset.rarity=i.rarity
 $('preview').innerHTML=action==null?'':currencyCard(names[coinIndex(action)])
 $('apply').textContent=action==null?'暫無可用通貨':'使用　'+names[coinIndex(action)]
 $('past').textContent=log.length?$('past').textContent:'尚無模擬紀錄'
 filterMods()
}
// 選項少且固定的選單（稀有度、階級、數量、計價通貨）維持一般下拉。
searchSelect($('family'),$('findGoal'))
for(const id of ['part','defence','baseQualityType','instillGoal','statGoal','socketJewelName','craftPlanList','craftResultCurrency','bookmarkFolder','bookmarkSlot'])searchSelect($(id))
loadItem(create('鐵鍛脛甲',82))
msg('台服 · 1.0.0')

// Both dialogs use the same bound inputs for single and composite modifiers.
function openJewelSocketDialog(){
 const item=current(),menu=$('socketJewelName')
 const choices=readBookmarks().entries.filter(({item})=>item&&!item.block&&jewelPool(baseMap[item.base])&&item.rarity<=2)
 menu.replaceChildren(new Option('空插槽',''),...choices.map((entry,index)=>new Option(entry.name,String(index))))
 $('socketJewelError').textContent=''
 $('applySocketJewel').onclick=()=>{
  try{
   const jewel=menu.value===''?null:choices[+menu.value].item
   commitStep(previewSocketedJewel(item,jewel),[],'已更新珠寶插槽情境')
   $('jewelSocketDialog').close()
  }catch(error){$('socketJewelError').textContent=error.message}
 }
 $('jewelSocketDialog').showModal()
}
