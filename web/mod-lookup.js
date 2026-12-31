'use strict'
// 詞綴查詢分頁：點標籤或打字找詞綴，展開看部位、前後綴、階級與物品等級。資料整理在 mod-index.js。
const lookupState={kind:'ordinary',target:'route',tags:new Set(),open:new Set(),part:{ordinary:'',unique:''}}
const lookupKindText={'':'',mutated:'栽培後才有',empower:'荒林強化加成',affinity:'隨機取得'}
let lookupRows=[],uniquesLoading=null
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
const lookupParts=mod=>mod.blocks?mod.blocks.flatMap(b=>b.slugs.map(slugPart)):mod.items.map(row=>row.item.part)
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
 $('lookupSideLabel').hidden=$('lookupTarget').hidden=unique
 if(unique&&!globalThis.UNIQUES){
  lookupRows=[];$('lookupTags').replaceChildren();$('lookupList').innerHTML='<p>正在載入傳奇詞綴…</p>'
  try{await loadUniques()}catch(error){$('lookupList').innerHTML='<p class="warn">'+esc(error.message)+'</p>';return}
  if(lookupState.kind!==kind)return
 }
 lookupRows=(unique?uniqueMods():ordinaryMods()).map(mod=>({mod,parts:new Set(lookupParts(mod)),text:modSearchText([mod.title,mod.english,...(mod.lines||[]),...(mod.englishLines||[])].join('\n'))}))
 const parts=[...new Set(lookupRows.flatMap(row=>[...row.parts]))]
 $('lookupPart').replaceChildren(new Option('全部部位',''),...parts.map(part=>new Option(part,part)))
 $('lookupPart').value=parts.includes(lookupState.part[kind])?lookupState.part[kind]:''
 $('lookupNote').textContent=unique?'收錄傳奇裝備上的詞綴，不含基底本身的固定詞綴。標籤依詞綴文字歸類。':'換界石詞綴未收錄。精髓、合金與液態情感的數值由材料決定。'
 drawLookup()
}
function lookupMatches(terms){
 const part=$('lookupPart').value,side=lookupState.kind==='ordinary'?$('lookupSide').value:''
 return lookupRows.filter(row=>(!part||row.parts.has(part))&&searchMatches(row.text,terms)&&(!side||visibleBlocks(row.mod).length))
}
function visibleBlocks(mod){
 const part=$('lookupPart').value,side=$('lookupSide').value
 return mod.blocks.filter(b=>(!side||b.side===side)&&(!part||b.slugs.some(slug=>slugPart(slug)===part)))
}
function drawLookup(){
 const terms=searchTerms($('lookupFind')),{tags}=lookupState,found=lookupMatches(terms)
 const chosen=()=>found.filter(({mod})=>[...tags].every(tag=>mod.tags.includes(tag)))
 const rows=chosen(),counts=new Map()
 for(const {mod} of rows)for(const tag of mod.tags)counts.set(tag,(counts.get(tag)||0)+1)
 // 沒有結果的標籤隱藏；已選的保留，才能取消。
 $('lookupTags').innerHTML=MOD_TAGS.filter(([tag])=>counts.has(tag)||tags.has(tag)).map(([tag,name])=>
  '<button data-tag="'+tag+'" aria-pressed="'+tags.has(tag)+'" class="'+(tags.has(tag)?'active':'')+'">'+name+'<small>'+(counts.get(tag)||0)+'</small></button>').join('')+
  (tags.size?'<button data-tag="">清除標籤</button>':'')
 $('lookupCount').textContent=rows.length+' 條'
 // 選了標籤時直接列出；沒選時依主要標籤分組。
 const groups=new Map()
 for(const row of rows){
  const key=tags.size?'':row.mod.tags[0]
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(row.mod)
 }
 $('lookupList').innerHTML=MOD_TAGS.map(([tag])=>tag).concat('').filter(tag=>groups.has(tag)).map(tag=>
  (tag?'<h3>'+MOD_TAG_NAMES[tag]+'<small>'+groups.get(tag).length+' 條</small></h3>':'')+groups.get(tag).map(mod=>lookupCard(mod,terms)).join('')).join('')||'<p>查無符合的詞綴</p>'
 for(const card of $('lookupList').querySelectorAll('details[open]'))fillLookupCard(card)
}
function lookupCard(mod,terms){
 const english=mod.english&&terms.length&&!searchMatches(modSearchText([mod.title,...(mod.lines||[])].join('\n')),terms)
 const lines=mod.lines?'<small>'+mod.lines.map(line=>searchHighlight(line,terms)).join(' · ')+'</small>':''
 const side=mod.blocks?[...new Set(visibleBlocks(mod).map(b=>MOD_SIDES[b.side]))].join('／'):new Set(mod.items.map(row=>row.item)).size===1?mod.items[0].item.name:new Set(mod.items.map(row=>row.item)).size+' 件傳奇'
 return '<details class="lookup-mod" data-mod="'+esc(mod.id)+'"'+(lookupState.open.has(mod.id)?' open':'')+'><summary><span>'+searchHighlight(mod.title,terms)+lines+
  (english?'<small>'+[...mod.english.split('\n'),...(mod.englishLines||[])].filter((line,n)=>!n||terms.some(term=>searchMatches(line,[term]))).map(line=>searchHighlight(line,terms)).join('\n')+'</small>':'')+(mod.untranslated?'<small>台服資料站尚無譯名，待核對</small>':'')+'</span><em>'+esc(side)+'</em></summary></details>'
}
function fillLookupCard(card){
 if(card.children.length>1)return
 const mod=lookupRows.find(row=>row.mod.id===card.dataset.mod)?.mod
 if(!mod)return
 card.insertAdjacentHTML('beforeend',mod.blocks?visibleBlocks(mod).map(block=>ordinaryBlock(mod,block)).join(''):uniqueBlock(mod))
 for(const select of card.querySelectorAll('select'))searchSelect(select)
}
// 少數部位的詞綴只出現在部分基底，例如各元素法杖。
const canTarget=block=>block.side!=='enchant'&&!block.note&&block.tiers[0].family!=='EssenceAbyss'
const lookupBases=new Map()
function basesFor(mod,block,slug){
 const key=[mod.id,mod.blocks.indexOf(block),slug].join('|')
 if(!lookupBases.has(key)){
  const all=(BASES[slug]||[]).filter(base=>baseMap[base]===slug&&!base.includes('DNT-UNUSED')&&!create(base,82).block)
  const entry=equipmentCatalog[slug]||{},limited=canTarget(block)&&Object.keys({...entry.baseWeights,...entry.basePools}).length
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
function ordinaryBlock(mod,block){
 const named=!!block.tiers[0].name,part=$('lookupPart').value
 const slugs=part?block.slugs.filter(slug=>slugPart(slug)===part):block.slugs
 const canAdd=canTarget(block)
 const level=t=>t.level==null?'—':t.level
 const bases=new Map(slugs.map(slug=>[slug,basesFor(mod,block,slug)]))
 const limits=[...bases].filter(([,{all,able}])=>block.source==='normal'&&able.length<all.length).map(([slug,{all,able}])=>{
  const left=all.filter(base=>!able.includes(base)),few=left.length<able.length
  return slugTitle(slug)+(few?'不含 ':'僅限 ')+(few?left:able).join('、')
 })
 return '<div class="lookup-block" data-block="'+mod.blocks.indexOf(block)+'"><span class="lookup-badge '+block.side+'">'+MOD_SIDES[block.side]+'</span><span class="lookup-badge">'+MOD_SOURCES[block.source]+'</span>'+
  (block.via?'<small>須先鑲嵌 '+esc(block.via)+'</small>':'')+(block.note?' <small class="warn">'+esc(block.note)+'</small>':'')+
  '<p>'+slotNames(slugs).map(esc).join('、')+'</p>'+(limits.length?'<p class="warn">部分基底才有：'+limits.map(esc).join('；')+'</p>':'')+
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
  const goal={key:family.key,title:family.title,side:family.side,tier:0,min:0}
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
 if(goals.some(g=>g.key===goal.key))throw Error('目標已存在，請移除後重新設定')
 goals.push(goal);need=goals.length;render()
 msg((combat?'已加入實戰目標：':'已加入目標：')+current().base+' · '+goal.title.replaceAll('\n','，')+(goal.tier?' T'+goal.tier+' 以上':''))
}
$('modLookupOpen').onclick=safe(openModLookup)
$('lookupKind').onclick=safe(event=>{
 const kind=event.target.closest('[data-kind]')?.dataset.kind
 if(!kind||kind===lookupState.kind)return
 lookupState.tags.clear()
 return showLookupKind(kind)
})
$('lookupTarget').onclick=event=>{
 const target=event.target.closest('[data-target]')?.dataset.target
 if(!target)return
 lookupState.target=target
 for(const button of $('lookupTarget').querySelectorAll('button'))button.classList.toggle('active',button.dataset.target===target)
}
$('lookupTags').onclick=event=>{
 const button=event.target.closest('[data-tag]')
 if(!button)return
 const {tag}=button.dataset,{tags}=lookupState
 if(!tag)tags.clear()
 else if(!tags.delete(tag))tags.add(tag)
 drawLookup();$('lookupList').scrollTop=0
}
$('lookupPart').onchange=()=>{lookupState.part[lookupState.kind]=$('lookupPart').value;drawLookup()}
$('lookupSide').onchange=drawLookup
liveSearch($('lookupFind'),()=>{drawLookup();$('lookupList').scrollTop=0})
searchSelect($('lookupPart'))
$('lookupList').addEventListener('toggle',event=>{
 const card=event.target
 if(!card.dataset?.mod)return
 lookupState.open[card.open?'add':'delete'](card.dataset.mod)
 if(card.open)fillLookupCard(card)
},true)
$('lookupList').onclick=safe(event=>{
 const button=event.target.closest('[data-add]')
 if(!button)return
 const box=button.closest('[data-block]'),mod=lookupRows.find(row=>row.mod.id===box.closest('[data-mod]').dataset.mod).mod,block=mod.blocks[box.dataset.block]
 addLookupGoal(mod,block,block.tiers[button.dataset.add],box.querySelector('select').value)
})
