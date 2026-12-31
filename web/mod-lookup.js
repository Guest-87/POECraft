'use strict'
// 詞綴查詢分頁：點標籤或打字找詞綴，展開看部位、前後綴、階級與物品等級。資料整理在 mod-index.js。
const lookupFilter=newTagFilter()
const lookupState={kind:'ordinary',target:'route',tags:lookupFilter.include,open:new Set(),closed:new Set(),part:{ordinary:'',unique:''}}
const lookupKindText={'':'',mutated:'栽培後才有',empower:'荒林強化加成',affinity:'隨機取得'}
// lookupRows 是整區的列，lookupShown 是目前部位看得到的列。
let lookupRows=[],lookupShown=[],uniquesLoading=null
// 傳奇資料開啟該區時才載入，不拖慢啟動。
function loadUniques(){
 return uniquesLoading??=new Promise((resolve,reject)=>{
  if(globalThis.UNIQUES)return resolve()
  const script=document.createElement('script')
  script.src='uniques.js';script.onload=resolve
  script.onerror=()=>{uniquesLoading=null;script.remove();reject(Error('傳奇詞綴資料載入失敗，請再試一次'))}
  document.head.append(script)
 })
}
const slugTitle=slug=>equipmentCatalog[slug]?.title||slug
const slugPart=slug=>slug==='Charms'?'護符':basePart(slug)
// 部位選單的值是部位名稱，或「slug:」加上細分類型，例如力量手套。
const inPart=(slug,part)=>!part||(part.startsWith('slug:')?slug===part.slice(5):slugPart(slug)===part)
function openModLookup(){
 // 實戰分頁會暫換裝備與目標，先回到模擬的內容。
 tab(plannerMode==='combat'?'sim':plannerMode)
 document.querySelector('main').classList.add('looking')
 for(const id of ['sim','plan','routePlan','combat'])$(id).classList.remove('active')
 $('modLookupOpen').classList.add('active')
 showLookupKind(lookupState.kind)
}
function closeModLookup(){
 document.querySelector('main').classList.remove('looking')
 $('modLookupOpen').classList.remove('active')
}
async function showLookupKind(kind){
 lookupState.kind=kind
 for(const button of $('lookupKind').children)button.classList.toggle('active',button.dataset.kind===kind)
 const unique=kind==='unique'
 for(const id of ['lookupSideLabel','lookupSourceLabel','lookupLevels','lookupTarget'])$(id).hidden=unique
 if(unique&&!globalThis.UNIQUES){
  lookupRows=[];$('lookupTags').replaceChildren();$('lookupList').innerHTML='<p>正在載入傳奇詞綴…</p>'
  try{await loadUniques()}catch(error){$('lookupList').innerHTML='<p class="warn">'+esc(error.message)+'</p>';return}
  if(lookupState.kind!==kind)return
 }
 lookupRows=unique?uniqueRows():ordinaryRows()
 fillPartMenu(unique)
 $('lookupNote').textContent=unique?'收錄傳奇裝備上的詞綴，不含基底本身的固定詞綴。標籤依詞綴文字歸類。':'數值為最高階的範圍。沒選部位時，數字涵蓋所有部位，部位之間不同就以範圍表示，點詞綴可看各部位的每一階。換界石詞綴未收錄。'
 if(!unique)$('lookupSource').replaceChildren(new Option('全部來源',''),...MOD_SECTIONS.filter(([id])=>lookupRows.some(row=>row.section===id)).map(([id,name])=>new Option(name,id)))
 showLookupPart()
}
function fillPartMenu(unique){
 const options=[new Option('全部部位','')]
 if(unique)options.push(...[...new Set(lookupRows.flatMap(row=>row.mod.items.map(x=>x.item.part)))].map(part=>new Option(part,part)))
 else{
  const parts=new Map()
  for(const slug of Object.keys(equipmentCatalog)){
   if(/^Waystones/.test(slug))continue
   const part=slugPart(slug)
   parts.set(part,[...(parts.get(part)||[]),slug])
  }
  for(const [part,slugs] of parts){
   options.push(new Option(part,part))
   if(slugs.length>1)options.push(...slugs.map(slug=>new Option(slugTitle(slug),'slug:'+slug)))
  }
 }
 const saved=lookupState.part[lookupState.kind]
 $('lookupPart').replaceChildren(...options)
 $('lookupPart').value=options.some(option=>option.value===saved)?saved:''
}
// 一條詞綴在每個來源各佔一列，前綴與後綴分開。
function ordinaryRows(){
 const rows=[]
 for(const mod of ordinaryMods()){
  const own=new Map()
  for(const block of mod.blocks){
   const section=modSection(block),key=section+'|'+block.side
   if(!own.has(key))own.set(key,{key:mod.id+'|'+key,mod,section,side:block.side,blocks:[],tags:mod.tags,text:modSearchText(mod.title+'\n'+mod.english)})
   own.get(key).blocks.push(block)
  }
  rows.push(...own.values())
 }
 for(const mod of augmentMods())rows.push({key:mod.id,mod,section:mod.section,side:'',effects:mod.effects})
 return rows
}
const uniqueRows=()=>uniqueMods().map(mod=>({key:mod.id,mod,section:mod.tags[0],side:'',tags:mod.tags,items:mod.items,text:modSearchText([mod.title,mod.english,...(mod.lines||[]),...(mod.englishLines||[])].join('\n'))}))
function showLookupPart(){
 const part=$('lookupPart').value
 lookupState.part[lookupState.kind]=part
 lookupShown=lookupRows.flatMap(row=>{
  if(row.items)return !part||row.items.some(x=>x.item.part===part)?[row]:[]
  if(row.blocks){
   const blocks=row.blocks.map(block=>({block,slugs:block.slugs.filter(slug=>inPart(slug,part))})).filter(b=>b.slugs.length)
   return blocks.length?[{...row,shown:blocks}]:[]
  }
  const effects=row.effects.map(effect=>({...effect,slugs:effect.slugs.filter(slug=>inPart(slug,part))})).filter(effect=>effect.slugs.length)
  if(!effects.length)return []
  const found=new Set(effects.flatMap(effect=>effect.tags)),tags=MOD_TAGS.map(([tag])=>tag).filter(tag=>found.has(tag))
  return [{...row,effects,tags:tags.length?tags:['other'],text:modSearchText([row.mod.title,row.mod.english,...effects.flatMap(e=>[e.text,e.english])].join('\n'))}]
 })
 drawLookup()
}
function drawLookup(){
 const terms=searchTerms($('lookupFind')),{tags,kind}=lookupState,ordinary=kind==='ordinary'
 const side=ordinary?$('lookupSide').value:'',from=ordinary?$('lookupSource').value:''
 const low=ordinary&&$('lookupLow').value!==''?+$('lookupLow').value:0,high=ordinary&&$('lookupHigh').value!==''?+$('lookupHigh').value:Infinity
 // 物等範圍內至少有一階才列出；鑲嵌物與材料沒有物等，設了範圍就不列。
 const inLevel=row=>!low&&high===Infinity||!!row.shown?.some(({block})=>block.tiers.some(t=>t.level!=null&&t.level>=low&&t.level<=high))
 const found=lookupShown.filter(row=>(!side||row.side===side)&&(!from||row.section===from)&&inLevel(row)&&searchMatches(row.text,terms)),rows=found.filter(row=>tagMatches(lookupFilter,row.tags))
 const sections=new Map()
 for(const row of rows){
  // 選了標籤時，傳奇區直接列出，不再依主要標籤分組。
  const section=!ordinary&&tags.size?'':row.section
  if(!sections.has(section))sections.set(section,[])
  sections.get(section).push(row)
 }
 // 沒有結果的標籤隱藏；已選的保留，才能取消。
 drawTagFilter($('lookupTags'),lookupFilter,countTags(lookupFilter,found.map(row=>row.tags)))
 $('lookupCount').textContent=rows.length+' 條'
 const list=ordinary?MOD_SECTIONS:[...MOD_TAGS.map(([tag,name])=>[tag,name,'','']),['','符合的詞綴','','']]
 $('lookupList').innerHTML=list.filter(([id])=>sections.has(id)).map(section=>lookupSection(section,sections.get(section[0]),terms)).join('')||'<p>查無符合的詞綴</p>'
 for(const card of $('lookupList').querySelectorAll('.lookup-mod[open]'))fillLookupCard(card)
 lookupFoldText()
}
function lookupColumn(id,side,name,icon,rows,body){
 const key=id+'|'+side
 return '<details class="lookup-col '+(side||'both')+'" data-col="'+esc(key)+'"'+(lookupState.closed.has(key)?'':' open')+'><summary>'+(icon?artImage(icon):'')+'<span>'+esc(name)+'</span><small>'+rows.length+' 條</small></summary>'+body+'</details>'
}
function lookupSection([id,name,icon,note],rows,terms){
 const hint=note?'<p class="lookup-hint">'+esc(note)+'</p>':''
 let columns
 if(rows[0].side==='prefix'||rows[0].side==='suffix')columns=['prefix','suffix'].map(side=>{
  const own=rows.filter(row=>row.side===side)
  return own.length?lookupColumn(id,side,name+' '+MOD_SIDES[side],icon,own,affixRows(own,terms)):''
 }).join('')
 else{
  // 不分前後綴的來源平分成左右兩欄，由上往下讀。
  const half=Math.ceil(rows.length/2),part=list=>'<div>'+list.map(row=>lookupCard(row,terms)).join('')+'</div>'
  columns=lookupColumn(id,'',name,icon,rows,'<div class="lookup-halves">'+part(rows.slice(0,half))+part(rows.slice(half))+'</div>')
 }
 return '<div class="lookup-section" data-section="'+esc(id)+'">'+hint+columns+'</div>'
}
// 同一件裝備上同組的詞綴只能有一條，照編年史放在「互斥」下。
function affixRows(rows,terms){
 const slots=new Map(),groups=new Map()
 for(const row of rows)for(const {block,slugs} of row.shown)for(const slug of block.group?slugs:[]){
  const key=block.group+'|'+slug
  if(!slots.has(key))slots.set(key,{group:block.group,rows:new Set()})
  slots.get(key).rows.add(row)
 }
 for(const {group,rows:set} of slots.values())if(set.size>1)groups.set(group,new Set([...(groups.get(group)||[]),...set]))
 const done=new Set()
 return rows.map(row=>{
  if(done.has(row))return ''
  const set=[...groups.values()].find(set=>set.has(row)),rest=set?rows.filter(other=>set.has(other)&&!done.has(other)):[row]
  for(const member of rest)done.add(member)
  if(rest.length<2)return lookupCard(row,terms)
  return '<div class="lookup-exclusive">'+'<div class="lookup-line">互斥</div>'+rest.map(member=>lookupCard(member,terms)).join('')+'</div>'
 }).join('')
}
const lookupPills=tags=>tags.filter(tag=>tag!=='other').map(tag=>'<i class="lookup-pill" data-tag="'+tag+'">'+MOD_TAG_NAMES[tag]+'</i>').join('')
// 各部位最高階的數值範圍，依 # 的順序填入。
function topValues(row){
 if(!row.shown)return []
 const best=row.shown.map(({block})=>block.tiers[0].name?block.tiers.reduce((a,b)=>(b.ranges[0]?.[1]||0)>(a.ranges[0]?.[1]||0)?b:a).ranges:block.tiers[0].ranges)
 return best[0].map((_,n)=>[Math.min(...best.map(r=>r[n][0])),Math.max(...best.map(r=>r[n][1]))])
}
function lookupTitle(row,terms){
 const values=topValues(row)
 return row.mod.title.split('#').map((text,n)=>(n?'<b>'+(values[n-1]?values[n-1][0]===values[n-1][1]?values[n-1][0]:'('+values[n-1].join('—')+')':'#')+'</b>':'')+searchHighlight(text,terms)).join('')
}
function lookupCard(row,terms){
 const {mod,effects}=row
 let body,english='',side=''
 if(effects){
  const part=$('lookupPart').value
  body='<span class="lookup-name">'+artImage(mod.title)+searchHighlight(mod.title,terms)+'</span>'+effects.map(effect=>'<span class="lookup-effect">'+(part&&effects.length===1?'':'<small>'+esc(slotSummary(effect.slugs))+'</small> ')+searchHighlight(effect.text,terms)+'</span>').join('')
  if(terms.length&&!searchMatches(modSearchText([mod.title,...effects.map(e=>e.text)].join('\n')),terms))english=[mod.english,...effects.map(e=>e.english)]
 }else{
  body=lookupTitle(row,terms)+(mod.lines?'<small>'+mod.lines.map(line=>searchHighlight(line,terms)).join(' · ')+'</small>':'')
  if(mod.english&&terms.length&&!searchMatches(modSearchText([mod.title,...(mod.lines||[])].join('\n')),terms))english=[...mod.english.split('\n'),...(mod.englishLines||[])]
  if(row.items){const items=new Set(mod.items.map(x=>x.item));side='<em>'+esc(items.size===1?mod.items[0].item.name:items.size+' 件傳奇')+'</em>'}
 }
 if(english)english='<small>'+english.filter((line,n)=>line&&(!n||terms.some(term=>searchMatches(line,[term])))).map(line=>searchHighlight(line,terms)).join('\n')+'</small>'
 return '<details class="lookup-mod" data-row="'+esc(row.key)+'"'+(lookupState.open.has(row.key)?' open':'')+'><summary><span>'+body+' '+lookupPills(row.tags)+english+(mod.untranslated?'<small>台服資料站尚無譯名，待核對</small>':'')+'</span>'+side+'</summary></details>'
}
function fillLookupCard(card){
 if(card.children.length>1)return
 const row=lookupShown.find(row=>row.key===card.dataset.row)
 if(!row)return
 card.insertAdjacentHTML('beforeend',row.shown?row.shown.map(({block,slugs})=>ordinaryBlock(row.mod,block,slugs)).join(''):row.effects?augmentBlock(row):uniqueBlock(row.mod))
 for(const select of card.querySelectorAll('select'))searchSelect(select)
}
// 鑲嵌物的效果多半整類裝備共用，先用大類稱呼。
const slotKinds=[['所有裝備',()=>true],['所有武器',slug=>weaponSlug.test(slug)],['所有防具',slug=>!weaponSlug.test(slug)],
 ['物理武器',slug=>weaponSlug.test(slug)&&!/^(?:Wands|Staves|Sceptres)/.test(slug)],['法杖、長杖',slug=>/^(?:Wands|Staves)/.test(slug)],['盾牌、法器',slug=>/^(?:Tower_Shields|Targes|Bucklers|Crest_Shields|Foci)/.test(slug)]]
function slotSummary(slugs){
 const pools=Object.keys(SOCKETABLES.pools),names=[]
 let left=[...slugs]
 for(const [name,test] of slotKinds){
  const all=pools.filter(test)
  if(all.length&&all.every(slug=>left.includes(slug))){names.push(name);left=left.filter(slug=>!all.includes(slug))}
 }
 return [...names,...slotNames(left).map(name=>name.replace('（全部類型）',''))].join('、')
}
function augmentBlock({mod,effects}){
 const [,,id]=mod.id.split('|'),others=lookupShown.filter(row=>row.effects&&row.mod!==mod&&row.mod.id.endsWith('|'+id))
 const table=rows=>'<table><thead><tr><th>部位</th><th>效果</th></tr></thead><tbody>'+rows.map(row=>'<tr><td>'+slotNames(row.slugs).map(esc).join('、')+'</td><td>'+esc(row.text).replaceAll('\n','<br>')+(row.english?'<br><small>'+esc(row.english).replaceAll('\n','<br>')+'</small>':'')+'</td></tr>').join('')+'</tbody></table>'
 return '<div class="lookup-block"><p>'+esc(MOD_SECTION_NAMES[mod.section])+' · '+esc(mod.english)+' · 需求等級 '+mod.level+(mod.bound?' · 鑲嵌後綁定':'')+'</p>'+table(effects)+
  others.map(row=>'<p>'+(row.section==='bonded'?'命定效果（需要聖賢智慧）':'鑲嵌效果')+'</p>'+table(row.effects)).join('')+'</div>'
}
// 少數部位的詞綴只出現在部分基底，例如各元素法杖。
const canTarget=block=>!/^(?:minion|caster)$/.test(block.source)&&!block.note&&block.tiers[0].family!=='EssenceAbyss'
const lookupBases=new Map()
function basesFor(mod,block,slug){
 const key=[mod.id,mod.blocks.indexOf(block),slug].join('|')
 if(!lookupBases.has(key)){
  const all=(BASES[slug]||[]).filter(base=>baseMap[base]===slug&&!base.includes('DNT-UNUSED')&&!create(base,82).block)
  const entry=equipmentCatalog[slug]||{},limited=canTarget(block)&&(block.source==='upgrade'||Object.keys({...entry.baseWeights,...entry.basePools}).length)
  lookupBases.set(key,{all,able:limited?all.filter(base=>lookupFamily(create(base,82),mod,block,block.tiers[0])):all})
 }
 return lookupBases.get(key)
}
function slotNames(slugs){
 const names=[],done=new Set()
 for(const slug of slugs){
  const part=slugPart(slug),same=Object.keys(equipmentCatalog).filter(other=>slugPart(other)===part)
  if(done.has(part))continue
  // 各種防禦類型都有時，只寫部位。貪婪鎧甲用戒指詞池，另外列出。
  const kinds=same.filter(other=>other!=='Body_Armours_Grasping_Mail')
  if(kinds.length>1&&kinds.every(other=>slugs.includes(other))){
   done.add(part);names.push(part+'（全部類型）')
   if(slugs.includes('Body_Armours_Grasping_Mail')&&part==='胸甲')names.push(slugTitle('Body_Armours_Grasping_Mail'))
  }else names.push(slugTitle(slug))
 }
 return names
}
function ordinaryBlock(mod,block,slugs){
 const named=!!block.tiers[0].name
 const canAdd=canTarget(block)
 const level=t=>t.level==null?'—':t.level
 const bases=new Map(slugs.map(slug=>[slug,basesFor(mod,block,slug)]))
 const limits=[...bases].filter(([,{all,able}])=>block.source==='normal'&&able.length<all.length).map(([slug,{all,able}])=>{
  const left=all.filter(base=>!able.includes(base)),few=left.length<able.length
  return slugTitle(slug)+(few?'不含 ':'僅限 ')+(few?left:able).join('、')
 })
 return '<div class="lookup-block" data-block="'+mod.blocks.indexOf(block)+'"><span class="lookup-badge '+block.side+'">'+MOD_SIDES[block.side]+'</span><span class="lookup-badge">'+esc(MOD_SECTION_NAMES[modSection(block)])+'</span>'+
  (block.note?' <small class="warn">'+esc(block.note)+'</small>':'')+
  '<p class="lookup-slots">'+slotNames(slugs).map(esc).join('、')+'</p>'+(limits.length?'<p class="warn">部分基底才有：'+limits.map(esc).join('；')+'</p>':'')+
  '<table><thead><tr><th>'+(named?'材料':'階級')+'</th><th>數值範圍</th>'+(named?'':'<th>物品等級</th>')+(canAdd?'<th></th>':'')+'</tr></thead><tbody>'+block.tiers.map((t,n)=>
   '<tr><td>'+(named?esc(t.name):t.tier?'T'+t.tier:'—')+'</td><td>'+(t.ranges.length?t.ranges.map(modRange).join(' / '):'固定效果')+'</td>'+(named?'':'<td>'+level(t)+'</td>')+
   (canAdd?'<td><button data-add="'+n+'">＋ 加入目標</button></td>':'')+'</tr>').join('')+'</tbody></table>'+
  (canAdd?'<div class="lookup-add"><span>裝備</span><select data-base aria-label="加入目標的裝備"><option value="">目前裝備</option>'+slugs.map(slug=>
   '<optgroup label="新建 '+esc(slugTitle(slug))+'">'+bases.get(slug).able.map(base=>'<option>'+esc(base)+'</option>').join('')+'</optgroup>').join('')+'</select><small>選其他基底會建立物等 82 的新裝備，並取代目前裝備。</small></div>':'')+'</div>'
}
function uniqueBlock(mod){
 return '<div class="lookup-block">'+(mod.lines?'<p>裝備帶有「'+esc(MOD_TAG_NAMES[mod.tags[0]])+'」標籤詞綴的物品，每多一件就多一項加成：</p><ol class="lookup-lines">'+mod.lines.map(line=>'<li>'+esc(line)+'</li>').join('')+'</ol>':'')+
  '<table><thead><tr><th>傳奇裝備</th><th>部位</th><th>詞綴與數值範圍</th><th>需求等級</th></tr></thead><tbody>'+mod.items.map(({item,text,kind})=>
  '<tr><td>'+esc(item.name)+'<br><small>'+esc(item.base)+'</small></td><td>'+esc(item.part)+'</td><td>'+esc(text).replaceAll('\n','<br>')+(kind?' <small>（'+(kind==='affinity'&&mod.title.startsWith('高階')?'隨機取得 0 至 1 個高階親和':lookupKindText[kind])+'）</small>':'')+'</td><td>'+(item.level||'—')+'</td></tr>').join('')+'</tbody></table></div>'
}
// 目標清單與查詢用同一份詞池，以來源、前後綴與敘述對應。
function lookupFamily(item,mod,block,row){
 const slug=baseMap[item.base]
 if(block.side==='enchant'){
  const kind=block.source==='upgrade'?'upgrade':'enchant',title=mod.title.replace(/\n/g,'＋')
  // 升級後改為固定數值的附魔，查詢表仍以 # 表示。
  const loose=text=>text.replace(/[\d.]+/g,'#'),list=finishFamilies(item).filter(f=>f.finish===kind)
  return list.find(f=>f.title===title)||list.find(f=>loose(f.title)===loose(title))
 }
 const kind=f=>f.socketCraft?'rune':f.blood?'blood':f.otherworldly?'otherworldly':f.abyss?'abyss':'normal'
 const families=goalFamilies(item).filter(f=>f.side===block.side)
 const plain=text=>text.replace(/\([^)]*\)|[#%+\d.點]/g,'')
 const same=f=>plain(f.title||'')===plain(mod.title)||modTitle(f.name||'')===mod.title||f.tiers.some(t=>catalogTemplates(slug,f,t).some(text=>modTitle(text)===mod.title))
 if(row.name){
  // 材料與自然詞綴的敘述可能略有不同，例如「+#力量」與「+#點力量」；同群組只有一條時視為同一條。
  const own=families.filter(f=>f.id===row.family&&(f.essenceOnly||kind(f)==='normal'))
  return own.find(f=>f.essenceOnly&&same(f))||families.find(f=>kind(f)==='normal'&&same(f))||(own.length===1?own[0]:null)
 }
 return families.find(f=>!f.essenceOnly&&kind(f)===block.source&&same(f))
}
function addLookupGoal(mod,block,row,base){
 const combat=lookupState.target==='combat'
 const fits=item=>{
  const family=lookupFamily(item,mod,block,row)
  if(!family)throw Error(item.base+'沒有這條詞綴，請在「裝備」選擇適用的基底')
  const goal=familyGoal(item,family)
  if(family.finish)return goal
  if(row.tier){
   const tier=family.tiers.find(t=>t.ilvlReq===row.level&&(!row.ranges.length||JSON.stringify(ranges(t))===JSON.stringify(row.ranges)))
   if(!tier)throw Error(item.base+'沒有這個階級')
   goal.tier=tier.displayTier
  }else if(!family.essenceOnly&&row.ranges.length)goal.min=row.ranges[0][0]
  return goal
 }
 const fresh=base?create(base,82):null
 if(fresh?.block)throw Error(fresh.block)
 // 先確認能加入，再更動裝備。
 if(fresh)fits(fresh)
 if(combat){
  tab('combat')
  if(fresh){openCraftPlan(null);applyWorkspace(itemWorkspace(fresh));renderCombat()}
  else if(activeCraftPlan()?.sale)throw Error('這筆實戰已售出，請先開始新的實戰')
 }else if(fresh)loadItem(fresh)
 const goal=fits(current())
 addGoal(goal)
 msg((combat?'已加入實戰目標：':'已加入目標：')+current().base+' · '+goal.title.replaceAll('\n','，')+(goal.tier?' T'+goal.tier+' 以上':''))
}
$('modLookupOpen').onclick=safe(openModLookup)
$('lookupKind').onclick=safe(event=>{
 const kind=event.target.closest('[data-kind]')?.dataset.kind
 if(!kind||kind===lookupState.kind)return
 lookupFilter.include.clear();lookupFilter.exclude.clear()
 return showLookupKind(kind)
})
$('lookupTarget').onclick=event=>{
 const target=event.target.closest('[data-target]')?.dataset.target
 if(!target)return
 lookupState.target=target
 for(const button of $('lookupTarget').querySelectorAll('button'))button.classList.toggle('active',button.dataset.target===target)
}
const refilterLookup=()=>{drawLookup();$('lookupList').scrollTop=0}
bindTagFilter($('lookupTags'),lookupFilter,refilterLookup)
$('lookupLow').oninput=$('lookupHigh').oninput=refilterLookup
const lookupColumns=()=>[...$('lookupList').querySelectorAll('.lookup-col')]
function lookupFoldText(){const list=lookupColumns();$('lookupFold').textContent=list.length&&list.every(col=>!col.open)?'全部展開':'全部收合'}
$('lookupFold').onclick=()=>{
 const list=lookupColumns(),close=list.some(col=>col.open)
 for(const col of list)lookupState.closed[close?'add':'delete'](col.dataset.col)
 if(close)lookupState.open.clear()
 refilterLookup()
}
$('lookupPart').onchange=()=>{showLookupPart();$('lookupList').scrollTop=0}
$('lookupSide').onchange=$('lookupSource').onchange=()=>{drawLookup();$('lookupList').scrollTop=0}
liveSearch($('lookupFind'),()=>{drawLookup();$('lookupList').scrollTop=0})
searchSelect($('lookupPart'));searchSelect($('lookupSource'))
$('lookupList').addEventListener('toggle',event=>{
 const card=event.target
 if(card.dataset?.col){lookupState.closed[card.open?'delete':'add'](card.dataset.col);return lookupFoldText()}
 if(!card.dataset?.row)return
 lookupState.open[card.open?'add':'delete'](card.dataset.row)
 if(card.open)fillLookupCard(card)
},true)
$('lookupList').onclick=safe(event=>{
 const button=event.target.closest('[data-add]')
 if(!button)return
 const box=button.closest('[data-block]'),{mod}=lookupRows.find(row=>row.key===box.closest('[data-row]').dataset.row),block=mod.blocks[box.dataset.block]
 addLookupGoal(mod,block,block.tiers[button.dataset.add],box.querySelector('select').value)
})
