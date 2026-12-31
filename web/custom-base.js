'use strict'
// 自製基底：先用格子選部位，再選基底，然後在詞綴表勾選詞綴、階級與數值。規則由 customBase 檢查。
const SLOT_GROUPS=[
 [['單手武器',['Claws','Daggers','Wands','One_Hand_Swords','One_Hand_Axes','One_Hand_Maces','Sceptres','Spears','Flails']],
  ['防具',[['胸甲','Body_Armours'],['頭部','Helmets'],['手套','Gloves'],['鞋子','Boots']]],
  ['珠寶',['Ruby','Emerald','Sapphire','Diamond','Time-Lost_Ruby','Time-Lost_Emerald','Time-Lost_Sapphire','Time-Lost_Diamond','Historic_Jewels']]],
 [['雙手武器',['Two_Hand_Swords','Two_Hand_Axes','Two_Hand_Maces','Bows','Crossbows','Staves','Quarterstaves','Talismans','Traps']],
  ['副手',['Tower_Shields','Targes','Crest_Shields','Bucklers','Foci','Quivers']],
  ['飾品',['Amulets','Rings','Belts']],
  ['藥劑與護符',['Life_Flasks','Mana_Flasks','Charms']]]
]
const attributeNames={str:'力',dex:'敏',int:'智'}
const attributeMarks=slug=>attributeOf(slug).split('_').filter(Boolean).map(a=>'<i class="'+a+'">'+attributeNames[a]+'</i>').join('')
const slotSlugs=slot=>Array.isArray(slot)?Object.keys(BASES).filter(slug=>slug.startsWith(slot[1]+'_')):[slot]
const slotLabel=slug=>{const type=attributeOf(slug);return type?basePart(slug)+' · '+baseTypeName(slug):baseTypeName(slug)}
let customUsable=null
// 換界石等模擬不支援的基底不列。
const usableBases=slug=>{
 customUsable??=Object.fromEntries(Object.keys(BASES).map(slug=>[slug,BASES[slug].filter(base=>baseMap[base]===slug&&!base.includes('DNT-UNUSED')&&!create(base,82).block)]))
 return customUsable[slug]||[]
}
const recentSlotsKey='poecraft.recent-slots.v1'
function recentSlots(add){
 let list=[]
 try{list=JSON.parse(localStorage.getItem(recentSlotsKey))||[]}catch{}
 list=(Array.isArray(list)?list:[]).filter(slug=>BASES[slug])
 if(add){list=[add,...list.filter(slug=>slug!==add)].slice(0,6);try{localStorage.setItem(recentSlotsKey,JSON.stringify(list))}catch{}}
 return list
}
const custom={base:'',level:82,rarity:2,affixes:[],sockets:[],stage:'',slugs:[]}
const customItem=(affixes=custom.affixes)=>customBase(custom.base,custom.level,custom.rarity,affixes,custom.sockets)
const customCap=(item,side)=>item.rarity===2?rareCap(item,side):item.rarity
function customRows(item){
 return [...naturalFamilies(item),...socketFamilies(item)].filter(f=>sideName[f.side]).flatMap(f=>{
  const tiers=tableTiers(item,f).filter(t=>t.weight>0)
  return tiers.length?[tableEntry(item,f,tableSource(item,f),tiers)]:[]
 })
}
function customConflict(item,family){
 const same=item.mods.find(mod=>modGroupConflict(mod,family)),cap=customCap(item,family.side)
 if(same)return '與已選的「'+same.text.replaceAll('\n','，')+'」同組，物品上只會出現一條'
 if(!item.rarity)return '普通裝備沒有詞綴，請將稀有度改成魔法或稀有'
 return count(item,family.side)>=cap?sideName[family.side]+'最多 '+cap+' 條，請先取消一條':''
}
const customPick=key=>custom.affixes.find(affix=>affix.key===key)
function customTier(key,tierNumber){
 const item=customItem([]),row=customRows(item).find(row=>row.key===key),tier=tierNumber?row?.tiers.find(t=>t.displayTier===tierNumber):row?.tiers[0]
 if(!tier)throw Error('目前的物品等級沒有這條詞綴或階級')
 return {key,tierNumber:tier.displayTier,values:ranges(tier).map(([lo])=>lo)}
}
function setCustomTier(key,tierNumber){
 const affix=customTier(key,tierNumber),old=customPick(key)
 if(!old){const item=customItem(),reason=customConflict(item,customRows(item).find(row=>row.key===key).family);if(reason)throw Error(reason)}
 const next=old?custom.affixes.map(a=>a===old?affix:a):[...custom.affixes,affix]
 customItem(next);custom.affixes=next
}
const customTable=modTablePanel($('customTable'),{
 item:()=>{if(!$('customBaseDialog').open||custom.stage||!custom.base)return null;try{return customItem()}catch(error){return {block:error.message,mods:[]}}},
 rows:item=>item.block?[]:customRows(item),
 picked:customPick,
 conflict:(item,row)=>customConflict(item,row.family),
 toggle:key=>{if(customPick(key))custom.affixes=custom.affixes.filter(affix=>affix.key!==key);else setCustomTier(key)},
 setTier:setCustomTier,
 setValue(key,index,value){
  const old=customPick(key),next=custom.affixes.map(a=>a===old?{...a,values:a.values.map((v,n)=>n===index?value:v)}:a)
  customItem(next);custom.affixes=next
 },
 tiers(row,pick){
  const tier=pick&&row.tiers.find(t=>t.displayTier===pick.tierNumber),bounds=tier?ranges(tier):[]
  return row.tiers.map(t=>tableTier(row,t,pick&&{tier:pick.tierNumber},'T'+t.displayTier)+(t!==tier?'':'<div class="table-values">'+bounds.map(([lo,hi],n)=>
   '<label>'+(bounds.length>1?'數值 '+(n+1):'數值')+' <input type="number" step="any" min="'+lo+'" max="'+hi+'" value="'+pick.values[n]+'" data-value="'+n+'"'+(lo===hi?' disabled':'')+'><small>'+modRange([lo,hi])+'</small></label>').join('')+'</div>')).join('')
 },
 label:pick=>' <em>T'+pick.tierNumber+(pick.values.length?' · '+pick.values.join(' / '):'')+'</em>',
 chips(){try{return customItem().mods.map(mod=>sideName[mod.side][0]+' · '+mod.text.replaceAll('\n','，'))}catch{return []}},
 drop:n=>{custom.affixes=custom.affixes.filter((_,index)=>index!==n)},
 status(){
  try{const item=customItem();return item.rarity?['prefix','suffix'].map(side=>sideName[side]+' '+count(item,side)+'／'+customCap(item,side)).join('　'):'普通裝備沒有詞綴'}catch{return ''}
 }
})
// 更換等級、稀有度或符文後，保留仍然合法的詞綴，並說明移除了哪些。
function keepCustomAffixes(){
 const kept=[],lost=[]
 const names=new Map(custom.affixes.map(affix=>[affix.key,affix.key]))
 try{for(const row of [...goalFamilies(create(custom.base,100))])if(names.has(row.key))names.set(row.key,row.title)}catch{}
 for(const affix of custom.affixes)try{customItem([...kept,affix]);kept.push(affix)}catch{lost.push(names.get(affix.key))}
 custom.affixes=kept
 return lost.length?'已移除不再適用的詞綴：'+lost.join('、').replaceAll('\n','，'):''
}
function drawCustomBase(note=''){
 const {base,stage}=custom,slug=baseMap[base]
 $('customSlotOpen').innerHTML='<small>部位</small> '+(base?esc(slotLabel(slug)):'請選擇');$('customBaseOpen').innerHTML='<small>基底</small> '+esc(base||'請選擇')
 $('customSlotOpen').classList.toggle('active',stage==='slot');$('customBaseOpen').classList.toggle('active',stage==='base')
 $('customPicker').hidden=!stage;$('customTable').hidden=!!stage
 $('customLevel').value=custom.level
 $('customRarity').options[2].disabled=!!base&&magicOnly(slug);$('customRarity').value=String(custom.rarity)
 drawCustomSockets()
 let error=''
 try{if(!base)throw Error('請選擇基底');customItem()}catch(failure){error=failure.message}
 $('applyCustomBase').disabled=!!error;$('customError').textContent=stage?'':error
 if(stage)drawCustomPicker()
 else customTable.change(()=>note)
}
function drawCustomSockets(){
 const limit=custom.base?baseSocketLimit(custom.base):0,available=limit?customAugments(custom.base):[]
 $('customSocketLabel').hidden=!limit;$('customSockets').value=String(custom.sockets.length)
 $('customAugments').hidden=!custom.sockets.length||!!custom.stage
 $('customAugments').replaceChildren(...custom.sockets.map((id,index)=>{
  const label=document.createElement('label'),select=document.createElement('select')
  label.textContent='插槽 '+(index+1)+' '
  select.append(new Option('空插槽',''),...available.map(r=>new Option(r.name+' · '+r.effect.replace(/\n/g,' ／ '),r.id)))
  select.value=id||''
  select.onchange=()=>{
   const old=custom.sockets[index];custom.sockets[index]=select.value||null
   try{customItem([])}catch(error){custom.sockets[index]=old;drawCustomBase();$('customError').textContent=error.message;return}
   drawCustomBase(keepCustomAffixes())
  }
  label.append(select);searchSelect(select)
  return label
 }))
}
// 搜尋同時比對部位與基底名稱，打出基底全名可以直接選。
function drawCustomPicker(){
 const terms=searchTerms($('customPickFind')),slot=custom.stage==='slot',slugButton=(slug,text)=>'<button data-slug="'+esc(slug)+'" title="'+esc(slotLabel(slug))+'" class="'+(baseMap[custom.base]===slug?'active':'')+'">'+text+'</button>'
 const baseButtons=list=>list.map(base=>'<button data-base="'+esc(base)+'" class="'+(base===custom.base?'active':'')+'">'+bootIcon(base)+'<span>'+searchHighlight(base,terms)+(specialBases.has(base)?'<small> · 特殊基底</small>':'')+'</span></button>').join('')
 const fits=slug=>searchMatches(slotLabel(slug)+' '+baseTypeSearch(slug),terms)
 $('customPickFind').placeholder=slot?'搜尋部位或基底名稱…':'搜尋基底名稱…'
 if(!slot){
  const list=custom.slugs.flatMap(slug=>{
   const bases=usableBases(slug).filter(base=>searchMatches(base,terms))
   return bases.length?['<h3>'+esc(slotLabel(slug))+'</h3><div class="pick-bases">'+baseButtons(bases)+'</div>']:[]
  })
  $('customPickList').innerHTML=list.join('')||'<p>查無符合的基底</p>'
  return
 }
 const recent=recentSlots().filter(fits),group=([name,slots])=>{
  const plain=[],split=[]
  for(const entry of slots){
   const slugs=slotSlugs(entry).filter(slug=>usableBases(slug).length&&fits(slug))
   if(!slugs.length)continue
   if(!Array.isArray(entry))plain.push(slugButton(entry,searchHighlight(baseTypeName(entry),terms)))
   else split.push('<div class="slot-part"><button data-slugs="'+esc(slugs.join())+'">'+entry[0]+'</button>'+slugs.map(slug=>slugButton(slug,attributeMarks(slug)||esc(baseTypeName(slug)))).join('')+'</div>')
  }
  return plain.length||split.length?'<h3>'+name+'</h3>'+split.join('')+(plain.length?'<div class="slot-grid">'+plain.join('')+'</div>':''):''
 }
 const found=terms.length?Object.keys(baseMap).filter(base=>usableBases(baseMap[base]).includes(base)&&searchMatches(base,terms)).slice(0,60):[]
 const columns=SLOT_GROUPS.map(list=>'<div>'+list.map(group).join('')+'</div>').join('')
 $('customPickList').innerHTML=((recent.length?'<h3>最近使用</h3><div class="slot-recent">'+recent.map(slug=>slugButton(slug,esc(slotLabel(slug)))).join('')+'</div>':'')+
  (columns.includes('<button')?'<div class="slot-columns">'+columns+'</div>':'')+(found.length?'<h3>基底</h3><div class="pick-bases">'+baseButtons(found)+'</div>':''))||'<p>查無符合的部位或基底</p>'
}
function pickCustom(stage,slugs=custom.slugs){
 custom.stage=stage;custom.slugs=slugs;$('customPickFind').value='';drawCustomBase()
 if(stage){$('customPickList').scrollTop=0;$('customPickFind').focus()}
}
$('openCustomBase').onclick=()=>{
 const base=[selectedBase,current()?.base].find(base=>baseMap[base]&&usableBases(baseMap[base]).includes(base))||''
 Object.assign(custom,{base,level:+$('baseLevel').value||82,rarity:base&&magicOnly(baseMap[base])?1:2,affixes:[],stage:base?'':'slot',slugs:base?[baseMap[base]]:[],
  sockets:base&&base===selectedBase&&baseSocketLimit(base)?Array(+$('baseSockets').value).fill(null):[]})
 $('customPickFind').value=''
 $('customBaseDialog').showModal();customTable.reset();drawCustomBase()
}
$('customSockets').replaceChildren(...Array.from({length:MAX_SOCKETS+1},(_,n)=>new Option(String(n),String(n))))
$('customSlotOpen').onclick=()=>pickCustom(custom.stage==='slot'&&custom.base?'':'slot')
$('customBaseOpen').onclick=()=>custom.slugs.length?pickCustom(custom.stage==='base'&&custom.base?'':'base'):pickCustom('slot')
$('customPickList').onclick=event=>{
 const button=event.target.closest('button')
 if(!button)return
 const {slug,slugs,base}=button.dataset
 if(slugs)return pickCustom('base',slugs.split(','))
 if(slug){
  const bases=usableBases(slug)
  recentSlots(slug)
  // 只有一種基底的部位不必再選。
  if(bases.length>1)return pickCustom('base',[slug])
  return chooseCustomBase(bases[0])
 }
 if(base)chooseCustomBase(base)
}
function chooseCustomBase(base){
 const slug=baseMap[base],same=baseMap[custom.base]===slug
 recentSlots(slug)
 Object.assign(custom,{base,stage:'',slugs:[slug],rarity:magicOnly(slug)?Math.min(custom.rarity,1):custom.rarity})
 // 同部位換基底時保留選好的內容，其他部位重新開始。
 if(!same){custom.affixes=[];custom.sockets=[];customTable.reset()}
 drawCustomBase(same?keepCustomAffixes():'')
}
$('customSockets').onchange=()=>{custom.sockets=Array.from({length:+$('customSockets').value},(_,n)=>custom.sockets[n]||null);drawCustomBase(keepCustomAffixes())}
$('customRarity').onchange=()=>{custom.rarity=+$('customRarity').value;drawCustomBase(keepCustomAffixes())}
$('customLevel').onchange=()=>{
 const level=$('customLevel').valueAsNumber
 custom.level=Number.isFinite(level)?Math.min(100,Math.max(1,Math.round(level))):custom.level
 drawCustomBase(keepCustomAffixes())
}
$('applyCustomBase').onclick=()=>{
 try{loadItem(customItem());$('customBaseDialog').close()}catch(error){$('customError').textContent=error.message}
}
liveSearch($('customPickFind'),()=>{$('customPickList').scrollTop=0;drawCustomPicker()})
