'use strict'
// 台服 1.0，2026-12-28 核對 poe2db.tw/tw/Rune、Artificers_Orb。一般鞋子單槽。
const runeList=[
 ['沙漠','+#%火焰抗性',10,14,18,22],['冰川','+#%冰冷抗性',10,14,18,22],
 ['暴風','+#%閃電抗性',10,14,18,22],['鍛鐵','增加#%護甲值、閃避和能量護盾',14,16,18,20],
 ['肉體','+#最大生命',30,60,75,90],['心靈','+#最大魔力',20,30,40,50],
 ['重生','每秒回復#%生命',0.35,0.4,0.45,0.5],['啟發','增加#%魔力回復率',12,15,18,21],
 ['岩石','+#暈眩和異常狀態門檻',50,80,110,140],['遠見','增加#%藥劑的生命和魔力恢復',8,12,16,20]
].flatMap(([base,text,...values])=>values.map((v,n)=>({name:['低階','','高階','完美'][n]+base+'符文',effect:text.replace('#',v)})))
const socketNames=['巧匠石',...runeList.map(r=>r.name)]
const sections={omen:'預兆',essence:'精髓',socket:'插槽'}
const extraCraftNames=['破碎的肋骨',...['顎骨','鎖骨'].flatMap(b=>['破碎的','保存良好的','古老的'].map(p=>p+b)),'保存良好的顱骨','科馬凱的血瓶','瑞瑟瓦的血瓶','瑟薇拉的血瓶']
function partMaterials(i){
 const type=baseMap[i.base]||i.itemClass||''
 if(/Boots|Helmet|Gloves|Body.Armour|Shield|Focus|Foci|Targes|Bucklers|鞋|靴|頭盔|手套|胸甲|身體護甲|盾牌|法器/i.test(type))return {bone:'肋骨',blood:[forgeMaterials[4]]}
 if(/Amulet|項鍊/i.test(type))return {bone:'鎖骨',blood:['瑞瑟瓦的血瓶','瑟薇拉的血瓶']}
 if(/Ring|戒指/i.test(type))return {bone:'鎖骨',blood:['瑞瑟瓦的血瓶']}
 if(/Belt|腰帶/i.test(type))return {bone:'鎖骨',blood:['瑟薇拉的血瓶']}
 if(/Quiver|箭袋/i.test(type))return {bone:'顎骨',blood:[]}
 if(/Weapon|Bow|Crossbow|Sword|Axe|Mace|Staff|Stave|Wand|Sceptre|Spear|Dagger|Claw|Flail|Talisman|Trap|武器|弓|劍|斧|錘|杖|矛|匕首|爪/i.test(type))return {bone:'顎骨',blood:['科馬凱的血瓶']}
 if(/Jewel|珠寶|Ruby|Emerald|Sapphire|Diamond/i.test(type))return {bone:'顱骨',blood:[]}
 return {blood:[]}
}
function partBones(i){
 const {bone}=partMaterials(i)
 return !bone?[]:bone==='顱骨'?['保存良好的顱骨']:['破碎的','保存良好的','古老的'].map(p=>p+bone)
}
function craftTiles(i,c){
 const tile=(kind,name,disabled,title)=>'<button data-section="'+kind+'" data-material="'+esc(name)+'" '+(disabled?'disabled':'')+' title="'+esc(title||name)+'" class="'+(c?.kind===kind&&c.name===name?'active':'')+'">'+craftIcon(kind)+esc(name)+'</button>'
 const bones=partBones(i).map(name=>{
  const rows=boneChoices(i).filter(x=>x.name===name)
  const valid=rows.some(x=>!x.reason)
  return tile('bone',name,!valid,valid?name:rows[0]?.reason||'此部位詞池尚未支援')
 })
 if(i.mods.some(m=>m.desecrated)){
  const name=cleanup.join(' ＋ '),choice=boneChoices(i).find(x=>x.name===name)
  bones.push(tile('bone',name,!choice||!!choice.reason,choice?.reason))
 }
 const blood=partMaterials(i).blood.map(name=>{
  const rows=bloodChoices(i).filter(x=>x.name===name)
  return tile('blood',name,!rows.some(x=>!x.reason),rows[0]?.reason||'需要可標記的後綴及已支援的詞池')
 })
 return [...bones,...blood].join('')
}
const sides=['prefix','suffix']
let selection=null
function clearPick(){selection=null}
function socketState(i){
 const filled=i.extra.some(t=>/符文|rune/i.test(t))
 const line=i.extra.find(t=>/^插槽：/.test(t))
 return filled?'filled':!line||line==='插槽：無'?'none':/^插槽：(S|空)$/i.test(line)?'empty':'unknown'
}
function socketChoices(i){
 const state=socketState(i)
 return [{name:'巧匠石',effect:'增加一個增幅插槽'},...runeList].map(({name,effect},n)=>({
  kind:'socket',name,effect,group:n?'符文 · 護甲效果':'開啟插槽',items:[name],
  reason:i.block||(!baseMap[i.base]?.startsWith('Boots')?'此部位插槽規則待核對':'')||(state==='unknown'?'匯入插槽狀態待確認':n===0?(state!=='none'?'已經有插槽':''):state==='none'?'請先使用巧匠石':state==='filled'?'已有符文，暫不支援替換':''),
  run:()=>({...i,extra:[...i.extra.filter(t=>!t.startsWith('插槽：')),n?'插槽：'+name+' · '+effect:'插槽：空']})
 }))
}
function essenceChoice(i,r,side){
 const a=essenceAnalysis(i,r.id,side,locked),replace=r.mode==='replace'
 const effect=r.text||((a.f?.title||labels[r.family]||'未收錄')+' '+[...new Set(r.range)].join('～')+(/Resistance|Percent|Velocity|Rarity/.test(r.family)?'%':''))
 const items=[...(side?[crystalOmens[side]]:[]),r.name]
 return {kind:'essence',name:r.name,effect,items,side,rule:r,group:replace?'稀有 · 移除一條並保證新增':'魔法 → 稀有 · 保證新增',
  reason:a.reason||(a.risk?'可能移除保留詞綴':''),
  hint:replace?'先隨機移除一條'+(sideName[side]||'詞綴')+'，再加入保證詞綴。':'升級為稀有並加入保證詞綴。',
  rows:(a.removals||[]).map(m=>({remove:i.mods.indexOf(m),p:1/a.removals.length})),
  run:()=>applyEssence(i,r.id,side,locked)}
}
function boneChoices(i){
 const supported=!!baseMap[i.base]&&!!ABYSS[baseMap[i.base]]&&!jewelPool(baseMap[i.base])
 const choices=partBones(i).flatMap(name=>sides.map(side=>{
  const ancient=name.startsWith('古老'),broken=name.startsWith('破碎')
  const rows=supported?ribPool(i,side,ancient):[]
  const items=count(i,opposite(side))===3?[name]:[omen(side,'死靈術'),name]
  return {kind:'bone',name,side,items,group:'揭露'+sideName[side],effect:items.length>1?'搭配'+items[0]:'另一側已滿，省下預兆',
   hint:'列出首抽機率。揭露後選一條，可用深淵迴響之兆重骰一次。',rows,
   reason:i.block||(i.rarity!==2?'需要稀有裝備':broken&&i.level>64?'物品等級超過 64':ancient&&i.level<40?'物品等級不足 40':!supported?'此部位褻瀆規則待驗證':i.mods.some(m=>m.desecrated)?'已有褻瀆詞綴':!rows.length?'沒有可用位置或候選':''),
   open:()=>openWell(i,side,ancient,[...items])}
 }))
 const m=i.mods.find(m=>m.desecrated)
 if(m)choices.push({kind:'bone',group:'移除褻瀆',name:cleanup.join(' ＋ '),items:cleanup,effect:'移除 '+m.text,
  reason:i.block||(m.fractured||locked.includes(m)?'破裂或保留中':''),run:()=>({...i,mods:i.mods.filter(x=>x!==m)})})
 return choices
}
function bloodChoices(i){
 return partMaterials(i).blood.flatMap(name=>i.mods.filter(m=>m.side==='suffix').map(mod=>{
  const vial={'科馬凱的血瓶':'conquerors_karui_mod','艾爾德拉的血瓶':'conquerors_ezomyte_mod','瑞瑟瓦的血瓶':'conquerors_maraketh_mod','瑟薇拉的血瓶':'conquerors_vampire_mod'}[name]
  const mark={mod,grade:4,vial},base=forgePreparation(i,[mark],locked)
  const rows=base?forgePool(base,mark):[]
  return {kind:'blood',name,group:'選擇後綴 · 標記並重鑄',effect:mod.text,items:[name],rows,
   reason:i.block||(i.rarity!==2?'需要稀有裝備':i.level<65?'物品等級需達 65':!bloodFamilies(i).length?'此部位沒有已收錄的鮮血詞綴':locked.includes(mod)?'此詞綴已保留':!rows.length?'不能標記工藝、褻瀆或已有破裂的裝備':''),
   hint:'重鑄後會破裂。鮮血詞綴依列出的權重估算，實際分布待核對。',run:()=>forgeRoll(i,[mark],locked)}
 }))
}
function omenChoice(i,side,double){
 const type=[null,null,'加冕','提升','廢止','抺除'][action]
 const items=[...(side?[omen(side,type)]:[]),...(double?['大幅提升之兆']:[]),names[coinIndex(action)]]
 const draw=item=>normalize(outcomes(item,action,grade).filter(o=>!side||(action>=4?item.mods[o.remove]:o.f).side===side))
 const rows=draw(i)
 const reason=!rows.length?'沒有符合的詞綴':rows.some(o=>locked.includes(i.mods[o.remove]))?'可能移除保留詞綴':
  double&&(side?count(i,side)>1:i.mods.length>4)?'至少需要兩個符合方向的空位':''
 return {kind:'omen',side,double,items,name:items[0],rows,reason,group:'選擇一種方向',
  effect:coins[action]+(action>=4?'只移除':'只新增')+(sideName[side]||'詞綴'),
  hint:double?'新增兩條，以下為首抽機率。第二抽依第一抽結果重算。':'',
  run:()=>{const next=roll(i,action,rows);return double?roll(next,action,draw(next)):next}}
}
function choicesFor(kind,i=current()){
 if(kind==='socket')return socketChoices(i)
 if(kind==='blood')return bloodChoices(i)
 if(kind==='bone')return boneChoices(i)
 if(kind==='essence')return essenceRulesFor(i).map(r=>{
  const choice=essenceChoice(i,r)
  if(r.mode==='replace'&&choice.reason)return sides.map(s=>essenceChoice(i,r,s)).find(c=>!c.reason)||choice
  return choice
 })
 if(selection?.kind==='essence'){
  if(selection.rule.mode!=='replace')return []
  return [null,...sides].map(side=>({...essenceChoice(i,selection.rule,side),label:crystalOmens[side]||'不使用預兆',group:'結晶之兆',effect:'移除'+(sideName[side]||'任一詞綴')}))
 }
 if(selection&&selection.kind!=='omen'||!(action>=2))return []
 const {side,double}=selection||{}
 const list=sides.map(s=>omenChoice(i,s,double))
 if(side)list.push({...omenChoice(i,null,double),label:'不限方向',effect:double?'只使用大幅提升之兆':'不使用方向預兆'})
 if(action===3)list.push({...omenChoice(i,side,!double),label:'大幅提升之兆',group:'可額外搭配',toggle:true,effect:'崇高石新增兩條詞綴'})
 return list
}
function workshopPreview(i){
 if(!selection)return null
 const c=selection
 if(c.kind==='omen')return omenChoice(i,c.side,c.double)
 if(c.kind==='essence')return essenceChoice(i,c.rule,c.side)
 return choicesFor(c.kind,i).find(x=>x.name===c.name&&x.effect===c.effect&&x.side===c.side)
}
function usePick(){
 const c=workshopPreview(current())
 if(!c||c.reason)throw Error(c?.reason||'請重新選擇工藝')
 if(c.open)return c.open()
 commitStep(c.run(),c.items)
}

function craftIcon(kind){
 const [color,path]={
  omen:['#cfaf74','M2 16Q0 2 12 4T22 16L18 10 16 17 12 21 8 17 6 10Z M8 9L12 14 16 9 12 6Z'],
  essence:['#e27e63','M11 22L2 10 8 13 6 2 13 9 17 3 16 14 22 11 15 21Z M8 13L13 17 13 9M13 17L11 22'],
  socket:['#dbc79d','M12 2A10 10 0 1 0 12.01 2M12 5A7 7 0 1 1 11.99 5M12 1V6M12 18V23M1 12H6M18 12H23'],
  blood:['#eb7261','M9 2H15V5H14V9L18 14Q20 22 12 22T6 14L10 9V5H9Z M8 13H16M9 5H15M9 16L10 19'],
  bone:['#bbc38c','M3 3Q19 2 20 11L19 19 17 13Q15 7 4 7ZM5 9Q17 10 15 22L12 16 3 12ZM4 14L10 18 10 21 3 17Z']
 }[kind]
 return '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="'+color+'" fill="'+color+'" fill-opacity=".22" stroke-linejoin="round"><path fill-rule="evenodd" d="'+path+'"/></svg>'
}
function drawWorkshop(c){
 const i=current(),slot=socketState(i)
 $('tools').insertAdjacentHTML('beforeend',craftTiles(i,c))
 const hints={
  omen:c?.kind==='essence'&&c.side?crystalOmens[c.side]:c?.kind==='bone'&&c.items[0].includes('之兆')?c.items[0]:
   c?.kind==='essence'?'依精髓選擇搭配':action>=2?'選擇'+coins[action]+'的預兆':'目前通貨沒有搭配預兆',
  essence:'選擇精髓與保證詞綴',socket:{none:'先用巧匠石新增插槽',empty:'選擇符文',filled:'已鑲嵌符文',unknown:'匯入狀態待確認'}[slot],
  blood:'選擇後綴並重鑄',bone:'選擇肋骨與揭露方向'}
 $('craftRows').innerHTML=Object.entries(sections).map(([k,title])=>{
  const active=c?.kind===k
  const value=active?(k==='omen'?c.items.slice(0,-1).join(' ＋ '):k==='blood'?c.effect:c.name):hints[k]
  return '<button data-section="'+k+'" class="'+(active?'active':'')+'" aria-controls="pickPanel">'+craftIcon(k)+title+'<span>'+esc(value)+'</span>⌄</button>'
 }).join('')
 if(!c)return
 if(c.kind!=='omen')$('tools').querySelector('[data-action].active')?.classList.remove('active')
 $('batch').disabled=true
 const title=c.items.join(' ＋ ')
 $('preview').innerHTML=craftIcon(c.kind)+'<div class="band">'+esc(title)+'</div>'
 $('hint').textContent=c.reason||c.hint||c.effect
 $('apply').disabled=!!c.reason
 $('apply').textContent=c.reason?'請重新選擇工藝':(c.open?'揭露　':'使用　')+title
 if(!c.rows?.length||c.reason){
  $('sum').textContent=c.reason?'無法使用':'固定效果'
  $('odds').innerHTML='<p>'+esc(c.reason||c.effect)+'</p>'
 }else if(c.kind==='essence'){
  $('odds').insertAdjacentHTML('afterbegin','<h3>保證新增　'+esc(c.effect)+'</h3>')
 }else if(c.kind==='bone'||c.double)$('sum').textContent='首抽 · 估計機率'
 filterMods()
}
function showPicks(button){
 const kind=button.dataset.section,panel=$('pickPanel'),input=$('pickFind'),list=$('pickList')
 const choices=choicesFor(kind).filter(c=>!button.dataset.material||c.name===button.dataset.material)
 const box=button.getBoundingClientRect()
 const width=$('tools').getBoundingClientRect()
 panel.style.left=width.left+'px'
 panel.style.width=width.width+'px'
 panel.style.bottom=(innerHeight-box.top+3)+'px'
 panel.style.maxHeight=(box.top-10)+'px'
 input.value=''
 input.hidden=kind==='omen'
 function filter(){
  list.replaceChildren()
  const term=input.value.trim().toLowerCase()
  let group
  function add(text,fn,icon=kind){
   const b=document.createElement('button')
   b.innerHTML=craftIcon(icon)+'<span>'+text+'</span>'
   b.onclick=()=>{panel.hidePopover();selection=fn();render();document.querySelector('[data-section="'+kind+'"]'+(button.dataset.material?'[data-material="'+button.dataset.material+'"]':'') )?.focus({preventScroll:true})}
   list.append(b)
   return b
  }
  if(!term&&selection)add('取消工藝，回到一般通貨',()=>null)
  for(const c of choices){
   const name=c.label||c.name
   if(!(name+c.effect+c.group).toLowerCase().includes(term))continue
   if(group!==c.group){
    group=c.group
    const h=document.createElement('h3')
    h.textContent=group
    list.append(h)
   }
   const selected=c.toggle?selection?.double:c.label==='不限方向'?false:selection&&selection.kind===c.kind&&selection.side===c.side&&selection.name===c.name&&(kind==='omen'||selection.effect===c.effect)
   const b=add((c.toggle?(selected?'☑　':'☐　'):'')+esc(name)+'<small>'+esc(c.effect)+'</small>',()=>c.kind==='omen'&&!c.side&&!c.double?null:c)
   b.disabled=!!c.reason
   if(c.reason)b.insertAdjacentHTML('beforeend','<em>'+esc(c.reason)+'</em>')
   b.classList.toggle('active',!!selected)
  }
  if(!group)list.insertAdjacentHTML('beforeend','<p>'+esc(term?'查無符合的名稱或效果':kind==='blood'?'需要物品等級 65 以上、有後綴且有鮮血詞池的稀有裝備。':'目前工藝沒有可搭配的預兆。')+'</p>')
  list.scrollTop=0
 }
 input.oninput=filter
 filter()
 panel.showPopover()
 if(input.hidden)list.querySelector('button:enabled')?.focus()
 else input.focus()
}
document.addEventListener('DOMContentLoaded',()=>{
 $('craftRows').onclick=e=>{
  const button=e.target.closest('[data-section]')
  if(button)showPicks(button)
 }
 window.addEventListener('resize',()=>$('pickPanel').hidePopover())
})
