'use strict'
// 台服 1.0，2026-12-28 核對 poe2db.tw/tw/Rune、Artificers_Orb。一般鞋子單槽。
const runeList=[
 ['沙漠','+#%火焰抗性',10,14,18,22],['冰川','+#%冰冷抗性',10,14,18,22],
 ['暴風','+#%閃電抗性',10,14,18,22],['鍛鐵','增加#%護甲值、閃避和能量護盾',14,16,18,20],
 ['肉體','+#最大生命',30,60,75,90],['心靈','+#最大魔力',20,30,40,50],
 ['重生','每秒回復#%生命',0.35,0.4,0.45,0.5],['啟發','增加#%魔力回復率',12,15,18,21],
 ['岩石','+#暈眩和異常狀態門檻',50,80,110,140],['遠見','增加#%藥劑的生命和魔力恢復',8,12,16,20]
].flatMap(([base,text,...values])=>values.map((v,n)=>({name:['低階','','高階','完美'][n]+base+'符文',effect:text.replace('#',v)})))
const socketNames=['巧匠石',...new Set(globalThis.SOCKETABLES?Object.values(SOCKETABLES.items).map(r=>r.name):runeList.map(r=>r.name))]
const sections={omen:'預兆',essence:'精髓',liquid:'液態情感',socket:'插槽',quality:'品質'}
const extraCraftNames=[...qualityMaterials,...finishingOmens,'瓦爾寶珠','腐化之兆','削切之兆','破碎的肋骨',...['顎骨','鎖骨'].flatMap(b=>['破碎的','保存良好的','古老的'].map(p=>p+b)),'保存良好的顱骨','科馬凱的血瓶','瑞瑟瓦的血瓶','瑟薇拉的血瓶']
function craftTiles(i,c){
 const tile=(kind,name,disabled,title)=>'<button data-section="'+kind+'" data-material="'+esc(name)+'" '+(disabled?'disabled':'')+' title="'+esc(title||name)+'" class="'+(c?.kind===kind&&c.name===name?'active':'')+'">'+craftIcon(kind,name)+esc(name)+'</button>'
 const bones=partBones(i).map(name=>{
  const rows=boneChoices(i).filter(x=>x.name===name)
  const valid=rows.some(x=>!x.reason)
  return tile('bone',name,i.mods.some(m=>m.forgemark)||!valid,valid?name:rows[0]?.reason||'此部位詞池尚未支援')
 })
 if(i.mods.some(m=>m.desecrated)){
  const name=cleanup.join(' ＋ '),choice=boneChoices(i).find(x=>x.name===name)
  bones.push(tile('bone',name,i.mods.some(m=>m.forgemark)||!choice||!!choice.reason,choice?.reason))
 }
 const blood=[...new Set([...forgeMarks(i,null).map(mark=>forgeMaterial(i,mark)),...partMaterials(i).blood])].map(name=>{
  const rows=bloodChoices(i).filter(x=>x.name===name)
  return tile('blood',name,!rows.some(x=>!x.reason),rows[0]?.reason||'需要可標記的詞綴及已支援的詞池')
 })
 const vaal=corruptionChoices(i)
 const div=finishingChoices(i)
 return [...bones,...blood,tile('finishing','神聖石',!div.some(c=>!c.reason),div[0]?.reason),tile('corruption','瓦爾寶珠',!vaal.some(c=>!c.reason),vaal[0]?.reason||'最後工藝 · 手動試算結果')].join('')
}
const sides=['prefix','suffix']
let selection=null
let socketTarget=null
function clearPick(){selection=null}
function selectFinishing(){selection={kind:'finishing',mode:'divine',name:'神聖石'};render()}
function selectCorruption(){selection={kind:'corruption',name:'瓦爾寶珠'};render()}
function baseSocketLimit(base){
 const type=baseMap[base]||''
 if(/Body.Armour|Bow|Crossbow|Two.Hand|Staff|Stave|Talisman/i.test(type))return 2
 if(/Boots|Helmet|Gloves|Shield|Focus|Foci|Targes|Bucklers|Wand|Sceptre|Trap|Spear|Sword|Axe|Mace|Dagger|Claw|Flail/i.test(type))return 1
 return 0
}
function emptySocketCount(i){
 const slots=socketSlots(i)
 return slots===null?null:slots.filter(s=>!s).length
}
function socketState(i){
 const slots=socketSlots(i)
 return slots===null?'unknown':slots.some(s=>!s)?'empty':slots.length?'filled':'none'
}
function socketChoices(i){
 const slots=socketSlots(i),limit=baseSocketLimit(i.base),data=globalThis.SOCKETABLES?.pools?.[baseMap[i.base]]
 const available=data?Object.entries(data).map(([id,r])=>({...r,...SOCKETABLES.items[id],id})):runeList.map(r=>({...r,id:r.name,kind:'Rune'}))
 const group={Rune:'符文',SoulCore:'靈魂核心',UniqueRune:'特殊符文',Idol:'魔偶'}
 const reason=i.block||(i.jewelSocket?'手套插槽已轉為珠寶插槽':!limit?'此基底沒有已核對的增幅插槽':slots===null?'匯入插槽狀態待確認':'')
 const insertion=Number.isInteger(socketTarget)&&socketTarget>=0&&socketTarget<(slots?.length||0)?socketTarget:slots?.indexOf(null)??-1
 const open={kind:'socket',name:'巧匠石',effect:'增加一個增幅插槽',group:'開啟插槽',items:['巧匠石'],
  reason:reason||(slots?.length>=limit?'已達插槽上限':''),run:()=>withSocketSlots(i,[...slots,null])}
 return [open,...available.map(r=>{
  const upgrade=r.id==='Artificers_Rune'||r.effect==='升級插槽中的符文'
  const target=upgrade?slots?.findIndex(s=>s?.id&&SOCKETABLES.items[s.id]?.kind==='Rune'&&/^(低階|高階)/.test(s.name)||s?.id&&SOCKETABLES.items[s.id]?.kind==='Rune'&&!/^(完美|高階|低階)/.test(s.name)):null
  const next=upgrade&&target>=0?available.find(a=>a.name===(slots[target].name.startsWith('低階')?slots[target].name.slice(2):slots[target].name.startsWith('高階')?'完美'+slots[target].name.slice(2):'高階'+slots[target].name)):null
  const jewelConversion=r.id==='Cadigans_Epiphany'
  const structural=r.id!=='Serles_Triumph'&&/允許\+1條(?:前綴|後綴)|詞綴.*(?:轉換|轉化)|Transforms.*modifiers/i.test(r.effect+' '+r.english)
  const missing=upgrade?!next?'沒有已核對的可升級符文':'':insertion<0?'請先開啟空插槽或點選要替換的插槽':slots[insertion]?.bound||slots[insertion]&&!slots[insertion].id?'此增幅已綁定或來源待確認':r.unique&&slots.some((s,n)=>n!==insertion&&s?.id===r.id)?'已鑲嵌同名特殊增幅':structural?'額外詞綴容量或詞綴轉換效果待核對':''
  return {kind:'socket',name:r.name,effect:r.effect,group:group[r.kind]||'增幅',items:[r.name],
   reason:reason||missing,hint:(jewelConversion?'摧毀所有增幅插槽及其中的增幅，開啟一個珠寶插槽。':r.bound?'插槽綁定，鑲嵌後不能替換。':'一般增幅可覆蓋。')+(r.bonded?' 命定效果（聖賢智慧條件）：'+r.bonded:''),
   run:()=>{
    socketTarget=null
    if(jewelConversion){
     const converted=withSocketSlots(i,[])
     return {...converted,jewelSocket:true,extra:[...converted.extra,'珠寶插槽：空']}
    }
    const updated=[...slots]
    updated[upgrade?target:insertion]=upgrade?next:r
    return withSocketSlots(i,updated)
   }}
 })]
}
// PoE2DB 1.0 non-unique equipment corruption outcomes. The distribution
// between outcome classes is unknown, so the user chooses a conditional scenario.
function corruptionChoices(i,withOmen=false){
 const slug=baseMap[i.base],catalog=globalThis.EQUIPMENT?.[slug]?.corruptions||[]
 const jewel=jewelPool(slug),qualityOnly=magicOnly(slug),caster=/^(Wands|Sceptres|Staves)$/.test(slug)
 const reason=i.block||(withOmen&&qualityOnly?'此部位的腐化之兆搭配待核對':'')||((!catalog.length&&!qualityOnly)||i.rarity>2?'此部位的瓦爾寶珠結果尚待核對':i.mods.some(m=>m.forgemark)?'請先重鑄標記':'')
 const finish=next=>({...next,corrupted:true,block:'已汙染 · 一般工藝已停止',extra:[...next.extra,'已汙染']})
 const scenario=(effect,run,unavailable='')=>({kind:'corruption',name:'瓦爾寶珠',effect,group:'汙染結果 · 手動情境試算',items:withOmen?['腐化之兆','瓦爾寶珠']:['瓦爾寶珠'],withOmen,
  reason:reason||unavailable,hint:'選定結果的情境試算。實際結果機率未知，瓦爾寶珠應作最後一步。',run:()=>finish(run())})
 const quality=qualityState(i)
 const qualityChoices=()=>Array.from({length:Math.min(23,quality.amount+10)-Math.max(0,quality.amount-10)+1},(_,n)=>Math.max(0,quality.amount-10)+n)
  .map(amount=>scenario('品質變為 '+amount+'%',()=>setQuality(i,amount,quality.tag)))
 if(qualityOnly)return quality.amount<=23?qualityChoices():[scenario('品質變動',()=>i,'額外品質超過 23%，汙染上限待核對')]
 const choices=withOmen?[]:[scenario('原有詞綴不變',()=>i)]
 if(caster&&quality.amount<=23)choices.push(...qualityChoices().filter(c=>c.effect!=='品質變為 '+quality.amount+'%'))
 if(jewel&&i.rarity===2){
  const cap=Math.max(rareCap(i,'prefix'),rareCap(i,'suffix'),count(i,'prefix'),count(i,'suffix'))+1
  const additions=pool(i,cap),removable=i.mods.map((m,n)=>({m,n})).filter(({m})=>!m.fractured)
  if(additions.length)choices.push(scenario('新增一條詞綴（可超過一般上限）',()=>roll(i,3,additions)))
  if(removable.length)choices.push(scenario('移除一條詞綴',()=>{
   const {n}=removable[Math.floor(Math.random()*removable.length)]
   return {...i,mods:i.mods.filter((_,index)=>index!==n)}
  },typeof locked!=='undefined'&&locked.length?'可能移除保留詞綴，請先解除保留':''))
 }
 for(const enchant of catalog.filter(row=>row.level<=i.level&&row.weight>0)){
  choices.push(scenario('附魔：'+enchant.template.replace(/\{(\d+)\}/g,(_,n)=>enchant.ranges[+n].join('～')),()=>{
   const values=enchant.ranges.map(([lo,hi])=>{
    const scale=10**Math.max(...[lo,hi].map(v=>(String(v).split('.')[1]||'').length))
    return (Math.round(lo*scale)+Math.floor(Math.random()*(Math.round((hi-lo)*scale)+1)))/scale
   })
   const text=enchant.template.replace(/\{(\d+)\}/g,(_,n)=>String(values[+n]))
   return {...i,corruptionEnchant:{id:enchant.id,values,text}}
  }))
 }
 const sockets=socketSlots(i)
 if(!i.jewelSocket&&baseSocketLimit(i.base)&&!/^(Wands|Sceptres|Staves|Foci|Quivers)$/.test(slug)){
  choices.push(scenario('增加一個插槽（可以超過一般上限）',()=>withSocketSlots(i,[...sockets,null]),sockets===null?'插槽內容待確認':''))
 }
 const maximum=Math.min(Math.floor(i.mods.length/2),i.mods.filter(m=>!m.fractured).length)
 for(let count=1;count<=maximum;count++){
  choices.push(scenario('重新抽選 '+count+' 條詞綴（估計詞池）',()=>{
   const mods=[...i.mods],eligible=mods.filter(m=>!m.fractured)
   for(let n=0;n<count;n++){
    const index=Math.floor(Math.random()*eligible.length)
    mods.splice(mods.indexOf(eligible.splice(index,1)[0]),1)
   }
   let next={...i,mods}
   for(let n=0;n<count;n++){
    const options=pool(next,i.rarity===2?rareCap(i):1)
    if(!options.length)throw Error('此情境沒有完整合法替換詞綴')
    next=roll(next,i.rarity===2?3:1,options)
   }
   return next
  },typeof locked!=='undefined'&&locked.length?'可能移除保留詞綴，請先解除保留':''))
 }
 return choices
}
function finishingChoices(i){
 return [['divine','重骰所有已確認數值',['神聖石']],['blessed','只重骰固定詞綴',['祝福之兆','神聖石']],['sanctify','聖化 · 目前數值乘 78%～122%',['聖化之兆','神聖石']]].map(([mode,effect,items])=>{
  const a=numericAnalysis(i,mode,locked),reason=a.reason||(mode==='blessed'&&!a.implicit.length?'沒有已確認的固定詞綴範圍':'')
  const maximum=mode==='blessed'&&!reason?implicitMaximumChance(i):null
  const expected=maximum?usageDivineCost(items.map(name=>[name,1/maximum]),0,0):null
  const cost=maximum?'；全固定詞最高值機率 '+pct(maximum)+'，平均 '+formatQuantity(1/maximum)+' 次'+(expected!=null?'，期望 '+num(expected)+' D':''):''
  const details=[...(a.mutable||[]).map(s=>s.template+' ['+s.bounds.map(b=>b.join('～')).join(' / ')+']'),...(a.implicit||[]).map(s=>s.template+' ['+s.bounds.map(b=>b.join('～')).join(' / ')+']')]
  return {kind:'finishing',name:'神聖石',label:items.join(' ＋ '),effect,items,mode,group:'神聖石及預兆',reason,
   hint:mode==='sanctify'?'倍率及數值捨入為估計；聖化後結束一般工藝。':details.join('；')+cost,run:()=>applyNumeric(i,mode,locked)}
 })
}
function qualityChoices(i){
 const material=qualityMaterial(i),names=material==='catalyst'?catalystTypes.map(c=>c.name):material==='refined'?catalystTypes.map(c=>'精製'+c.name):material?[material]:[]
 const normal=names.flatMap(name=>[1,2,3,4,5,10,20].map(gain=>{
  const next=qualityChange(i,name,gain)
  return {kind:'quality',name,label:name+' · 情境 +'+gain+'%',effect:next?'品質 '+qualityState(next).amount+'%':'無合法提升',group:'每顆品質增量 · 依實際工藝自行選擇',items:[name],
   reason:next?'':'已達上限或裝備不適用',hint:'各物品等級的實際增量尚未完整驗證；請依遊戲數值選擇情境。',run:()=>next}
 }))
 const infuser=qualityInfusers[material]
 if(!infuser)return normal
 return [...normal,...[1,2,5,10].flatMap(gain=>[false,true].map(corrupt=>{
  const next=infuseQuality(i,infuser,gain,corrupt)
  return {kind:'quality',name:infuser,label:infuser+' · +'+gain+'%'+(corrupt?'／汙染':'／未汙染'),effect:next?'品質 '+qualityState(next).amount+'%':'無合法提升',
   group:'灌注器 · 手動情境，汙染機率未知',items:[infuser],reason:next?'':'不適用或已達額外品質上限',hint:'此情境僅試算條件結果，不推算未知汙染機率。',run:()=>next}
 }))]
}
function catalystChoice(i,side){
 const rows=catalystRows(i,grade,side),items=[...(side?[omen(side,'提升')]:[]),'催化喜悅之兆',names[coinIndex(3)]]
 return {kind:'omen',name:'催化喜悅之兆',catalysing:true,side,items,rows,group:'催化喜悅之兆',label:'催化喜悅之兆'+(side?' ＋ '+sideName[side]:''),
  effect:'消耗全部催化劑品質並提高對應詞綴權重',reason:rows.length?'':'需要已確認的催化品質及詞綴標籤',hint:'權重倍率為社群估計，施作時品質歸零。',run:()=>setQuality(roll(i,3,rows),0)}
}
function essenceChoice(i,r,side){
 const a=essenceAnalysis(i,r.id,side,locked),replace=r.mode==='replace'
 const effect=r.text||((a.f?.title||labels[r.family]||'未收錄')+' '+[...new Set(r.range)].join('～')+(/Resistance|Percent|Velocity|Rarity/.test(r.family)?'%':''))
 const items=[...(side?[crystalOmens[side]]:[]),r.name]
 return {kind:'essence',name:r.name,effect,items,side,rule:r,group:replace?'稀有 · 移除一條並保證新增':'魔法 → 稀有 · 保證新增',
  reason:a.reason||(a.risk?'可能移除保留詞綴':''),
  hint:abyssEssence(r)?'加入深淵領主印記；印記方向與揭露階級提升依經驗估計。':fractureEssence(r)?'移除一條詞綴並加入破裂工藝詞綴（+20% 最大品質）。':replace?'先隨機移除一條'+(sideName[side]||'詞綴')+'，再加入保證詞綴。':'升級為稀有並加入保證詞綴。',
  rows:(a.removals||[]).map(m=>({remove:i.mods.indexOf(m),p:1/a.removals.length})),
  run:()=>applyEssence(i,r.id,side,locked)}
}
function openHistoric(i){
 const panel=$('historicDialog'),list=$('historicResults'),existing=i.historic||[]
 list.replaceChildren()
 $('historicHint').textContent='已褻瀆 '+existing.length+' / 4 次。後續摧毀機率上升，實際百分比及揭露分布尚未知。請選擇欲模擬的結果分支。'
 for(const [template,lo,hi] of historicPool){
  if(existing.some(m=>m.template===template))continue
  const label=document.createElement('label'),value=document.createElement('input'),choose=document.createElement('button')
  label.textContent=template.replace('{0}','['+lo+'–'+hi+']')
  value.type='number';value.min=lo;value.max=hi;value.value=lo;value.step='1'
  choose.textContent='模擬取得'
  choose.onclick=safe(()=>{
   if(!value.validity.valid||value.value==='')throw Error('請輸入詞綴合法數值')
   const text=template.replace('{0}',value.value)
   panel.close();commitStep({...i,historic:[...existing,{template,value:+value.value,text}],extra:[...i.extra,'褻瀆 · '+text]},['保存良好的顱骨'])
  })
  label.append(value,choose);list.append(label)
 }
 $('historicDestroy').onclick=safe(()=>{panel.close();commitStep({...i,destroyed:true,block:'珠寶已被摧毀，請復原或建立新基底。'},['保存良好的顱骨'])})
 panel.showModal()
}
function boneChoices(i){
 if(i.base==='不朽恨意')return [{kind:'bone',name:'保存良好的顱骨',items:['保存良好的顱骨'],group:'不穩定的褻瀆',effect:'最多四次褻瀆，摧毀機率遞增',reason:i.destroyed?'珠寶已被摧毀':i.historicBlocked?'特殊狀態或詞綴數量待核對':(i.historic||[]).length>=4?'已達四次褻瀆上限':'',hint:'選擇已知結果分支，摧毀及揭露機率仍待驗證。',open:()=>openHistoric(i)}]
 const supported=supportsReveal(i)
 const choices=partBones(i).flatMap(name=>[null,...sides].map(side=>{
  const ancient=name.startsWith('古老'),broken=name.startsWith('破碎')
  const branches=supported?desecrationBranches(i,side,ancient):[]
  const rows=branches.flatMap(b=>b.rows.map(r=>({...r,p:r.p*b.p})))
  const items=side?[omen(side,'死靈術'),name]:[name]
  return {kind:'bone',name,side,items,group:'褻瀆',effect:side?'只揭露'+sideName[side]:'不限方向（未使用預兆）',
   hint:(i.mods.length===totalRareCap(i)?'滿詞褻瀆將先移除一條隨機可移除詞綴，方向預兆的替換分布為估計。':'列出首抽機率。')+'揭露後選一條，可用深淵迴響之兆重骰一次。',rows,
   reason:i.block||(i.rarity!==2?'需要稀有裝備':broken&&i.level>64?'物品等級超過 64':ancient&&i.level<40?'物品等級不足 40':!supported?'此部位褻瀆規則待驗證':i.mods.some(m=>m.desecrated)?'已有褻瀆詞綴':branches.some(b=>locked.includes(b.removed))?'可能移除保留詞綴':!rows.length||branches.some(b=>!b.rows.length)?'沒有可用位置或候選':''),
   open:()=>openWell(i,side,ancient,[...items])}
 }))
 for(const name of partBones(i)){
  const ancient=name.startsWith('古老'),broken=name.startsWith('破碎')
  const valid=!i.block&&i.rarity===2&&supported&&!(broken&&i.level>64)&&!(ancient&&i.level<40)&&!i.mods.some(m=>m.desecrated||m.forgemark)
  const variants=Object.keys(factionOmens).filter(()=>name!=='畸變的鎖骨'&&['顎骨','鎖骨'].includes(partMaterials(i).bone))
  if(name==='畸變的鎖骨')variants.push('otherworldly')
  for(const variant of variants)for(const side of [null,...sides]){
   const branches=valid?desecrationBranches(i,side,ancient,variant):[]
   const items=[...(side?[omen(side,'死靈術')]:[]),...(variant==='otherworldly'?[]:[variant]),name]
   const label=(variant==='otherworldly'?'異界詞綴情境':variant)+(side?' ＋ '+sideName[side]:'')
   choices.push({kind:'bone',name,side,variant,omenOnly:variant!=='otherworldly',items,label,group:'深淵專屬詞綴',
    effect:label,rows:branches.flatMap(b=>b.rows.map(r=>({...r,p:r.p*b.p}))),
    reason:!branches.length||branches.some(b=>!b.rows.length||locked.includes(b.removed))?'無安全合法的候選':'',
    hint:variant==='otherworldly'?'畸變鎖骨的異界詞出現率未知，僅比較指定異界結果情境。':'指定族群保證效果；同族群三選一的抽樣機率為估計。',
    open:()=>openWell(i,side,ancient,[...items],variant)})
  }
  for(let n=1;n<=Math.min(6,totalRareCap(i));n++){
   const effect='腐敗之兆 · '+n+' 條褻瀆代表情境'
   choices.push({kind:'bone',name,omenOnly:true,putrefaction:true,items:['腐敗之兆',name],label:effect,group:'腐敗之兆',effect,
    reason:!valid||locked.length||i.mods.some(m=>m.fractured)?'裝備不適用或含保留／破裂詞綴':'',
    hint:'移除全部原詞、代表性抽選並汙染；實際詞綴數量及聯合機率未知。',
    run:()=>putrefaction(i,n)})
  }
 }
 const m=i.mods.find(m=>m.desecrated)
 if(m)choices.push({kind:'bone',group:'移除褻瀆',name:cleanup.join(' ＋ '),items:cleanup,effect:'移除 '+m.text,
  reason:i.block||(m.fractured||locked.includes(m)?'破裂或保留中':''),run:()=>({...i,mods:i.mods.filter(x=>x!==m)})})
 return choices
}
function bloodChoices(i){
 const pending=pendingForgeMarks(i)
 return i.mods.filter(mod=>!mod.forgemark).flatMap(mod=>forgeMarks(i,mod).map(mark=>{
  const name=forgeMaterial(i,mark),base=forgePreparation(i,[...pending,mark],locked)
  const rows=base&&forgeFeasible(base,[...pending,mark])?forgePool(base,mark):[]
  return {kind:'blood',name,mark,modIndex:i.mods.indexOf(mod),effect:mod.text,items:[name],rows,
   reason:i.block||(locked.includes(mod)?'此詞綴已保留':!rows.length?'此詞綴或物品等級無法使用此標記':''),
   hint:'點選裝備詞綴後使用通貨，再點重鑄台揭露所有已標記詞綴。',run:()=>addForgeMark(i,mark,locked)}
 }))
}
function forgeSelection(i,c){
 const choices=bloodChoices(i).filter(x=>x.name===c.name)
 const chosen=choices.find(x=>x.modIndex===c.modIndex&&!x.reason)
 if(chosen)return chosen
 return {kind:'blood',name:c.name,items:[c.name],effect:'請點選裝備上的詞綴',reason:'請點選可標記的詞綴',rows:[]}
}
function selectForgeMaterial(name){selection={kind:'blood',name};render()}
function selectForgeAffix(index){
 if(selection?.kind!=='blood')return
 const chosen=bloodChoices(current()).find(c=>c.name===selection.name&&c.modIndex===index&&!c.reason)
 if(!chosen)return
 selection={kind:'blood',name:selection.name,modIndex:index};render()
}
function omenChoice(i,side,double){
 const type=[null,null,'加冕','提升','廢止','抺除'][action]
 const doubleName=action===4?'大幅廢止之兆':'大幅提升之兆'
 const items=[...(side?[omen(side,type)]:[]),...(double?[doubleName]:[]),names[coinIndex(action)]]
 const draw=item=>normalize(outcomes(item,action,grade).filter(o=>!side||(action>=4?item.mods[o.remove]:o.f).side===side))
 const rows=draw(i)
 const reason=!rows.length?'沒有符合的詞綴':rows.some(o=>locked.includes(i.mods[o.remove]))?'可能移除保留詞綴':
  double&&action===4&&rows.length<2?'至少需要兩條符合方向且可移除的詞綴':
  double&&action!==4&&(side?count(i,side)>rareCap(i,side)-2:i.mods.length>totalRareCap(i)-2)?'至少需要兩個符合方向的空位':''
 return {kind:'omen',side,double,items,name:items[0],rows,reason,group:'選擇一種方向',
  effect:coins[action]+(action>=4?'只移除':'只新增')+(sideName[side]||'詞綴'),
  hint:double?(action===4?'移除兩條':'新增兩條')+'，以下為首抽機率。第二抽依第一抽結果重算。':'',
  run:()=>{const next=roll(i,action,rows);return double?roll(next,action,draw(next)):next}}
}
function whittlingChoice(i){
 const rows=whittlingOutcomes(i,grade),items=['削切之兆',names[coinIndex(5)]]
 return {kind:'omen',whittling:true,name:'削切之兆',effect:'只移除需求等級最低的詞綴，再抽選新詞綴',group:'指定移除規則',
  items,rows,reason:!rows.length?'需要所有可移除詞綴的確定需求等級':rows.some(o=>locked.includes(i.mods[o.remove]))?'可能移除保留詞綴':'',run:()=>roll(i,5,rows)}
}
function instillChoices(i){
 const amulet=baseMap[i.base]==='Amulets'
 const raven=typeof isRavenTouched==='function'&&isRavenTouched(i)
 if(!amulet&&!raven)return []
 const ravenUnique=raven&&/^(驚懼飛掠|觀鳥者)$/.test(i.name||'')
 const reason=(ravenUnique&&!i.corrupted&&!i.sanctified?'':i.block)|| (i.rarity>2&&!ravenUnique?'此傳奇項鍊的滴注容量待核對':'')
 return (globalThis.INSTILLS||[]).map(recipe=>({
  kind:'liquid',recipeId:recipe.id,name:recipe.name,items:recipe.items,group:'滴注核心天賦',
  effect:recipe.items.join(' ＋ '),reason,
  hint:'保證分配 '+recipe.name+'，使用三個液態情感，取代原有滴注。',
  run:()=>({...i,instill:recipe.name,extra:[...i.extra.filter(line=>!instilledPassiveFromLine(line)),'滴注核心天賦：'+recipe.name]})
 }))
}
function choicesFor(kind,i=current()){
 if(kind==='finishing')return finishingChoices(i)
 if(kind==='quality')return qualityChoices(i)
 if(kind==='corruption')return corruptionChoices(i)
 if(kind==='socket')return socketChoices(i)
 if(kind==='blood')return bloodChoices(i)
 if(kind==='bone')return boneChoices(i).filter(c=>!c.side&&!c.omenOnly)
 if(kind==='omen'&&selection?.kind==='corruption'){
  return [false,true].map(withOmen=>({kind:'corruption',name:'瓦爾寶珠',withOmen,
   label:withOmen?'腐化之兆':'不使用預兆',effect:selection.effect||'選擇汙染結果',group:'瓦爾寶珠預兆',
   reason:withOmen&&magicOnly(baseMap[i.base])?'此部位的腐化之兆搭配待核對':'',
   items:withOmen?['腐化之兆','瓦爾寶珠']:['瓦爾寶珠']}))
 }
 if(kind==='omen'&&selection?.kind==='finishing')return finishingChoices(i).map(c=>({...c,label:c.mode==='divine'?'不使用預兆':c.items[0],group:'神聖石預兆'}))
 if(kind==='omen'&&selection?.kind==='bone'&&(selection.open||selection.putrefaction))return boneChoices(i).filter(c=>c.name===selection.name).map(c=>c.variant||c.putrefaction?c:({...c,label:c.side?omen(c.side,'死靈術'):'不限方向',group:'死靈術之兆'}))
 if(kind==='liquid'){if(baseMap[i.base]==='Amulets'||typeof isRavenTouched==='function'&&isRavenTouched(i))return instillChoices(i);const rules=essenceRulesFor(i).filter(r=>r.liquid);return rules.filter((r,n)=>rules.findIndex(x=>x.name===r.name)===n).map(r=>{
  const choice=essenceChoice(i,r,null);return {...choice,kind:'liquid',effect:rules.filter(x=>x.name===r.name).map(x=>x.text).join(' 或 '),hint:'移除並新增工藝詞綴；可用的移除／新增組合分布為估計。'}
 })}
 if(kind==='essence')return essenceRulesFor(i).filter(r=>!r.liquid).filter((r,n,a)=>!abyssEssence(r)||a.findIndex(abyssEssence)===n).map(r=>{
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
 if(side)list.push({...omenChoice(i,null,double),label:'不限方向',effect:double?'只使用'+(action===4?'大幅廢止之兆':'大幅提升之兆'):'不使用方向預兆'})
 if(action===3&&['catalyst','refined'].includes(qualityMaterial(i)))list.push(...[null,...sides].map(side=>catalystChoice(i,side)))
 if(action===5)list.push(whittlingChoice(i))
 if(action===3||action===4)list.push({...omenChoice(i,side,!double),label:action===4?'大幅廢止之兆':'大幅提升之兆',group:'可額外搭配',toggle:true,effect:action===4?'無效石移除兩條詞綴':'崇高石新增兩條詞綴'})
 return list
}
function workshopPreview(i){
 if(!selection)return null
 const c=selection
 if(c.kind==='blood')return forgeSelection(i,c)
 if(c.kind==='omen')return c.catalysing?catalystChoice(i,c.side):c.whittling?whittlingChoice(i):omenChoice(i,c.side,c.double)
 if(c.kind==='essence')return essenceChoice(i,c.rule,c.side)
 if(c.kind==='liquid')return choicesFor('liquid',i).find(x=>c.recipeId?x.recipeId===c.recipeId:x.name===c.name)
 if(c.kind==='finishing')return finishingChoices(i).find(x=>x.mode===c.mode)
 if(c.kind==='corruption'){const outcomes=corruptionChoices(i,c.withOmen);return outcomes.find(x=>x.effect===c.effect)||{kind:'corruption',name:'瓦爾寶珠',withOmen:!!c.withOmen,items:c.withOmen?['腐化之兆','瓦爾寶珠']:['瓦爾寶珠'],effect:'請於右側選擇想試算的汙染結果',reason:'請先選擇汙染結果'}}
 return (c.kind==='bone'?boneChoices(i):choicesFor(c.kind,i)).find(x=>x.name===c.name&&x.effect===c.effect&&x.side===c.side&&(!['finishing','quality'].includes(c.kind)||x.label===c.label))
}
function usePick(){
 const c=workshopPreview(current())
 if(!c||c.reason)throw Error(c?.reason||'請重新選擇工藝')
 if(c.open)return c.open()
 if(c.kind==='blood')return commitStep(c.run(),c.items,'已施加標記', {kind:'blood',name:c.name})
 commitStep(c.run(),c.items)
}

function craftIcon(kind,name){
 return artImage(name||{omen:'左旋提升之兆',essence:'肉體精髓',liquid:'稀釋的液態憤怒',socket:'巧匠石',quality:'護甲片',finishing:'神聖石',blood:'艾爾德拉的血瓶',bone:'保存良好的肋骨',corruption:'瓦爾寶珠'}[kind],kind)||craftGlyph(kind)
}
function craftGlyph(kind){
 const [color,path]={
  omen:['#cfaf74','M2 16Q0 2 12 4T22 16L18 10 16 17 12 21 8 17 6 10Z M8 9L12 14 16 9 12 6Z'],
  essence:['#e27e63','M11 22L2 10 8 13 6 2 13 9 17 3 16 14 22 11 15 21Z M8 13L13 17 13 9M13 17L11 22'],
  socket:['#dbc79d','M12 2A10 10 0 1 0 12.01 2M12 5A7 7 0 1 1 11.99 5M12 1V6M12 18V23M1 12H6M18 12H23'],
  blood:['#eb7261','M9 2H15V5H14V9L18 14Q20 22 12 22T6 14L10 9V5H9Z M8 13H16M9 5H15M9 16L10 19'],
  corruption:['#a85b57','M12 1L22 8L19 20L5 20L2 8Z M12 1L12 23 M2 8L22 8'],
  bone:['#bbc38c','M3 3Q19 2 20 11L19 19 17 13Q15 7 4 7ZM5 9Q17 10 15 22L12 16 3 12ZM4 14L10 18 10 21 3 17Z']
 }[kind]||['#c7a56b','M12 1L22 12L12 23L2 12Z']
 return '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="'+color+'" fill="'+color+'" fill-opacity=".22" stroke-linejoin="round"><path fill-rule="evenodd" d="'+path+'"/></svg>'
}
function drawWorkshop(c){
 const i=current(),slot=socketState(i)
 $('tools').insertAdjacentHTML('beforeend',craftTiles(i,c))
 const hints={
  omen:c?.kind==='corruption'?(c.withOmen?'腐化之兆':'可搭配腐化之兆'):c?.kind==='finishing'?(c.mode==='divine'?'可搭配神聖石預兆':c.items[0]):c?.kind==='essence'&&c.side?crystalOmens[c.side]:c?.kind==='bone'&&(c.open||c.putrefaction)?(c.items.length>1?c.items.slice(0,-1).join(' ＋ '):'可選擇深淵預兆'):
   c?.kind==='essence'?'依精髓選擇搭配':action>=2?'選擇'+coins[action]+'的預兆':'目前通貨沒有搭配預兆',
  essence:'選擇精髓與保證詞綴',liquid:baseMap[i.base]==='Amulets'||isRavenTouched(i)?'選擇項鍊滴注核心天賦':'選擇珠寶專屬工藝',quality:qualityState(i).amount+'% · 選擇品質工藝',socket:{none:'先用巧匠石新增插槽',empty:'選擇符文',filled:'已鑲嵌符文',unknown:'匯入狀態待確認'}[slot],
  blood:'選擇後綴並重鑄',bone:'選擇肋骨與揭露方向'}
 $('craftRows').innerHTML=Object.entries(sections).map(([k,title])=>{
  const active=c?.kind===k||k==='omen'&&(c?.kind==='finishing'&&c.mode!=='divine'||c?.kind==='corruption'&&c.withOmen)
  const value=active?(k==='omen'?c.items.slice(0,-1).join(' ＋ '):k==='blood'?c.effect:c.name):hints[k]
  return '<button data-section="'+k+'" '+(pendingForgeMarks(i).length?'disabled ':'')+'class="'+(active?'active':'')+'" aria-controls="pickPanel">'+craftIcon(k,active?c.items[0]:undefined)+title+'<span>'+esc(value)+'</span>⌄</button>'
 }).join('')
 if(!c)return
 if(c.kind!=='omen')$('tools').querySelector('[data-action].active')?.classList.remove('active')
 $('batch').disabled=true
 const title=c.items.join(' ＋ ')
 $('preview').innerHTML=c.items.map(name=>currencyCard(name,c.kind)).join('')
 $('hint').textContent=c.reason||c.hint||c.effect
 $('apply').disabled=!!c.reason
 $('apply').textContent=c.reason?(c.kind==='blood'?'選擇可標記的詞綴':'請重新選擇工藝'):(c.open?'揭露　':'使用　')+title
 if(c.kind==='corruption'){
  $('sum').textContent='可能結果 · 機率尚待確認'
  if(jewelPool(baseMap[i.base])&&i.rarity===2&&i.mods.length===4&&i.mods.every(m=>!m.fractured&&!m.crafted&&!m.desecrated)){
   $('hint').textContent+=(c.withOmen?' 腐化之兆排除無變化類別，其他分布待核對。':' 社群指南估計無變化、重抽詞綴、附魔、增減詞綴四類各約 25%，類內分布尚待確認。')
  }
  $('odds').innerHTML=corruptionChoices(i,c.withOmen).map((outcome,n)=>'<button class="corruption-result '+(selection.effect===outcome.effect?'active':'')+'" data-corruption-result="'+n+'" '+(outcome.reason?'disabled':'')+'>'+esc(outcome.effect)+(outcome.reason?'<small>'+esc(outcome.reason)+'</small>':'')+'</button>').join('')
  $('apply').textContent=c.reason?'請先選擇汙染結果':'模擬使用　瓦爾寶珠'
  return
 }
 if(!c.rows?.length||c.reason){
  $('sum').textContent=c.reason?'無法使用':c.kind==='corruption'||c.kind==='quality'||c.putrefaction?'情境試算 · 機率未知':c.kind==='finishing'?'數值工藝':'固定效果'
  $('odds').innerHTML='<p>'+esc(c.reason||c.effect)+'</p>'
 }else if(c.kind==='essence'||c.kind==='liquid'){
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
  function add(text,fn,icon=kind,material){
   const b=document.createElement('button')
   b.innerHTML=craftIcon(icon,material)+'<span>'+text+'</span>'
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
   const selected=c.kind==='corruption'?!!selection?.withOmen===!!c.withOmen:c.kind==='finishing'?selection?.mode===c.mode:c.toggle?selection?.double:c.label==='不限方向'?false:selection&&selection.kind===c.kind&&selection.side===c.side&&selection.name===c.name&&(kind==='omen'||selection.effect===c.effect)
   const b=add((c.toggle?(selected?'☑　':'☐　'):'')+esc(name)+'<small>'+esc(c.effect)+'</small>',()=>c.kind==='omen'&&!c.side&&!c.double&&!c.whittling&&!c.catalysing?null:c,kind,c.toggle?c.label:c.kind==='corruption'&&c.withOmen?'腐化之兆':c.recipeId?c.items[0]:c.name)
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
 $('odds').addEventListener('click',e=>{
  const b=e.target.closest('[data-corruption-result]')
  if(b&&!b.disabled&&selection?.kind==='corruption'){selection=corruptionChoices(current(),selection.withOmen)[+b.dataset.corruptionResult];render()}
 })
 window.addEventListener('resize',()=>$('pickPanel').hidePopover())
})
