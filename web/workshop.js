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
const extraCraftNames=[...qualityMaterials,...finishingOmens,'煉金石',...Object.values(homogenisingOmens),...Object.values(alchemyOmens),'瓦爾寶珠','腐化之兆','削切之兆','破碎的肋骨',...['顎骨','鎖骨'].flatMap(b=>['破碎的','保存良好的','古老的'].map(p=>p+b)),'保存良好的顱骨','科馬凱的血瓶','瑞瑟瓦的血瓶','瑟薇拉的血瓶',...vaalCraftNames,chanceOrb,...Object.values(chanceOmens),foresightLock]
// 依部位決定顯示哪些工藝，不合部位的整項隱藏。部位可用、只是目前狀態不能用的仍顯示並註明原因。
function partCrafts(i){
 const slug=baseMap[i.base]||'',historic=slug==='Historic_Jewels'
 const instill=slug==='Amulets'||isRavenTouched(i)
 return {
  rare:!magicOnly(slug),
  alchemy:!magicOnly(slug)&&!historic,
  essence:!historic&&essenceRulesFor(i).some(r=>!r.liquid),
  liquid:instill||jewelPool(slug),instill,
  // 戒指、項鍊等部位平常沒有插槽，裝備上已有插槽時才顯示。
  socket:baseSocketLimit(i.base)>0||!!i.jewelSocket||socketSlots(i)?.length!==0,
  quality:!!qualityMaterial(i),
  enchant:(globalThis.EQUIPMENT?.[slug]?.corruptions||[]).length>0,
  siphon:/^(Rings|Amulets|Belts)$/.test(slug)
 }
}
const rareCoins=[2,3,5]
function craftTiles(i,c){
 const fits=partCrafts(i)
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
 const after=vaalChoices(i).filter(c=>c.name===extractionOrb?fits.socket:c.name===siphoner?fits.siphon:fits.enchant)
 const div=finishingChoices(i)
 const alchemy=alchemyReason(i)
 return [...(fits.alchemy?[tile('alchemy','煉金石',!!alchemy,alchemy)]:[]),...bones,...blood,tile('finishing','神聖石',!div.some(c=>!c.reason),div[0]?.reason),tile('corruption','瓦爾寶珠',!vaal.some(c=>!c.reason),vaal[0]?.reason||'最後工藝 · 系統抽選結果'),
  ...(i.corrupted?after:after.filter(c=>c.name===extractionOrb&&!c.reason)).map(c=>tile('vaal',c.name,!!c.reason,c.reason)),
  ...(i.rarity===0&&fits.alchemy?[tile('chance',chanceOrb,!!chanceChoices(i)[0].reason,chanceChoices(i)[0].reason)]:[]),
  tile('foresight',foresightLock,!!foresightChoice(i).reason,foresightChoice(i).reason)].join('')
}
const sides=['prefix','suffix']
let selection=null
let socketTarget=null
function clearPick(){selection=null}
function selectFinishing(){selection={kind:'finishing',mode:'divine',name:'神聖石'};render()}
function selectAlchemy(){selection=alchemyChoices(current())[0];render()}
function selectCorruption(){selection={kind:'corruption',name:'瓦爾寶珠'};render()}
function selectDirect(kind,name){selection={kind,name,mode:null};render()}
function emptySocketCount(i){
 const slots=socketSlots(i)
 return slots===null?null:slots.filter(s=>!s).length
}
function socketState(i){
 const slots=socketSlots(i)
 return slots===null?'unknown':slots.some(s=>!s)?'empty':slots.length?'filled':'none'
}
function socketChoices(i){
 const slots=socketSlots(i),limit=baseSocketLimit(i.base)
 const available=globalThis.SOCKETABLES?baseAugments(i.base):runeList.map(r=>({...r,id:r.name,kind:'Rune'}))
 const group={Rune:'符文',SoulCore:'靈魂核心',UniqueRune:'特殊符文',Idol:'魔偶'}
 const reason=i.block||(i.jewelSocket?'手套插槽已轉為珠寶插槽':!limit?'此基底沒有已核對的增幅插槽':slots===null?'匯入插槽狀態待確認':'')
 const insertion=Number.isInteger(socketTarget)&&socketTarget>=0&&socketTarget<(slots?.length||0)?socketTarget:slots?.indexOf(null)??-1
 const open={kind:'socket',name:'巧匠石',effect:'增加一個增幅插槽',group:'開啟插槽',items:['巧匠石'],
  reason:reason||(slots?.length>=limit?'已達插槽上限':''),run:()=>withSocketSlots(i,[...slots,null])}
 return [open,...available.map(r=>{
  const upgrade=isUpgradeAugment(r)
  const target=upgrade?slots?.findIndex(s=>s?.id&&SOCKETABLES.items[s.id]?.kind==='Rune'&&/^(低階|高階)/.test(s.name)||s?.id&&SOCKETABLES.items[s.id]?.kind==='Rune'&&!/^(完美|高階|低階)/.test(s.name)):null
  const next=upgrade&&target>=0?available.find(a=>a.name===(slots[target].name.startsWith('低階')?slots[target].name.slice(2):slots[target].name.startsWith('高階')?'完美'+slots[target].name.slice(2):'高階'+slots[target].name)):null
  const jewelConversion=r.id===jewelSocketAugment
  const structural=isStructuralAugment(r)
  const aldur=aldurElements[r.id]?aldurConversion(i,r.id):null
  const missing=upgrade?!next?'沒有已核對的可升級符文':'':insertion<0?'請先開啟空插槽或點選要替換的插槽':slots[insertion]?.bound||slots[insertion]&&!slots[insertion].id?'此增幅已綁定或來源待確認':r.unique&&slots.some((s,n)=>n!==insertion&&s?.id===r.id)?'已鑲嵌同名特殊增幅':aldur?aldur.reason:structural?'額外詞綴容量或詞綴轉換效果待核對':''
  return {kind:'socket',name:r.name,effect:r.effect,group:group[r.kind]||'增幅',items:[r.name],
   reason:reason||missing,hint:(aldur?(aldur.changes.length?'轉化：'+aldur.changes.map(c=>c.mod.text+' → '+c.next.text).join('；')+'。轉化後數值以階級內相對位置估計，之後新增的詞綴不受影響。':'目前沒有可轉化的詞綴，之後新增的詞綴不會轉化。'):'')+(jewelConversion?'摧毀所有增幅插槽及其中的增幅，開啟一個珠寶插槽。':r.bound?'插槽綁定，鑲嵌後不能替換。':'一般增幅可覆蓋。')+(r.bonded?' 命定效果（聖賢智慧條件）：'+r.bonded:''),
   run:()=>{
    socketTarget=null
    if(jewelConversion){
     const converted=withSocketSlots(i,[])
     return {...converted,jewelSocket:true,extra:[...converted.extra,'珠寶插槽：空']}
    }
    const updated=[...slots]
    updated[upgrade?target:insertion]=upgrade?next:r
    return withSocketSlots(aldur?applyAldur(i,r.id):i,updated)
   }}
 })]
}
function corruptionChoices(i,withOmen=false){
 const slug=baseMap[i.base],catalog=globalThis.EQUIPMENT?.[slug]?.corruptions||[]
 const jewel=jewelPool(slug),qualityOnly=magicOnly(slug),caster=/^(Wands|Sceptres|Staves)$/.test(slug)
 const reason=i.block||(withOmen&&qualityOnly?'此部位的腐化之兆搭配待核對':'')||((!catalog.length&&!qualityOnly)||i.rarity>2?'此部位的瓦爾寶珠結果尚待核對':i.mods.some(m=>m.forgemark)?'請先重鑄標記':'')
 const finish=next=>({...next,corrupted:true,block:'已汙染 · 一般工藝已停止',extra:[...next.extra,'已汙染']})
 const scenario=(effect,run,unavailable='',category='unchanged',detail={})=>({category,...detail,kind:'corruption',name:'瓦爾寶珠',effect,group:'汙染結果',items:withOmen?['腐化之兆','瓦爾寶珠']:['瓦爾寶珠'],withOmen,
  reason:reason||unavailable,hint:'瓦爾寶珠應作最後一步。',run:(rng=Math.random)=>finish(run(rng))})
 const quality=qualityState(i)
 const qualityChoices=()=>Array.from({length:Math.min(23,quality.amount+10)-Math.max(0,quality.amount-10)+1},(_,n)=>Math.max(0,quality.amount-10)+n)
  .map(amount=>scenario('品質變為 '+amount+'%',()=>setQuality(i,amount,quality.tag),'','quality',{amount}))
 if(qualityOnly)return quality.amount<=23?qualityChoices():[scenario('品質變動',()=>i,'額外品質超過 23%，汙染上限待核對')]
 // 錯亂精髓：「物品受腐化時，獲得兩個附魔」。依文字解讀為固定得到兩個附魔，取代其他結果。
 if(!reason&&i.mods.some(m=>m.id==='CorruptionIntertactions')){
  const rows=enchantRows(i),parts=rows.map(enchant=>({effect:'附魔：'+enchantRange(enchant),enchant}))
  return parts.flatMap((a,n)=>parts.slice(n+1).filter(b=>enchantGroup(a.enchant.id)!==enchantGroup(b.enchant.id)).map(b=>
   scenario(a.effect+' ＋ '+b.effect,rng=>({...i,corruptionEnchants:[rollEnchant(a.enchant,rng),rollEnchant(b.enchant,rng)]}),'','enchant',{parts:[a,b]})))
 }
 const choices=withOmen?[]:[scenario('原有詞綴不變',()=>i)]
 if(caster&&quality.amount<=23)choices.push(...qualityChoices().filter(c=>c.effect!=='品質變為 '+quality.amount+'%'))
 if(jewel&&i.rarity===2){
  const cap=Math.max(rareCap(i,'prefix'),rareCap(i,'suffix'),count(i,'prefix'),count(i,'suffix'))+1
  const additions=pool(i,cap),removable=i.mods.map((m,n)=>({m,n})).filter(({m})=>!m.fractured)
  if(additions.length)choices.push(scenario('新增一條詞綴（可超過一般上限）',rng=>roll(i,3,additions,rng),'','special'))
  if(removable.length)choices.push(scenario('移除一條詞綴',rng=>{
   const {n}=removable[Math.floor(rng()*removable.length)]
   return {...i,mods:i.mods.filter((_,index)=>index!==n)}
  },typeof locked!=='undefined'&&locked.length?'可能移除保留詞綴，請先解除保留':'','special'))
 }
 for(const enchant of enchantRows(i)){
  choices.push(scenario('附魔：'+enchantRange(enchant),rng=>({...i,corruptionEnchants:[rollEnchant(enchant,rng)]}),'','enchant',{enchant}))
 }
 const sockets=socketSlots(i)
 if(!i.jewelSocket&&baseSocketLimit(i.base)&&!/^(Wands|Sceptres|Staves|Quivers)$/.test(slug)){
  choices.push(scenario('增加一個插槽（可以超過一般上限）',()=>withSocketSlots(i,[...sockets,null]),sockets===null?'插槽內容待確認':'','special'))
 }
 // 混沌石式移除再新增，連續 1～3 次；後一次可能換掉前一次新增的詞綴。
 if(i.rarity>0&&i.mods.some(m=>!m.fractured))for(let count=1;count<=corruptionMaxRerolls;count++){
  choices.push(scenario('重新抽選詞綴 '+count+' 次',rng=>{
   let next=i
   for(let n=0;n<count;n++){
    const eligible=next.mods.filter(m=>!m.fractured),removed=eligible[Math.floor(rng()*eligible.length)]
    next={...next,mods:next.mods.filter(m=>m!==removed)}
    const options=pool(next,i.rarity===2?rareCap(i):1)
    if(!options.length)throw Error('此情境沒有完整合法替換詞綴')
    next=roll(next,i.rarity===2?3:1,options,rng)
   }
   return next
  },typeof locked!=='undefined'&&locked.length?'可能移除保留詞綴，請先解除保留':'','reroll'))
 }
 return choices
}
function corruptionLottery(i,withOmen=false){
 const choices=corruptionChoices(i,withOmen)
 const blocked=choices.find(choice=>choice.reason&&(choice.reason.includes('保留')||choice.reason.includes('插槽內容')))
 if(blocked)return {rows:[],reason:blocked.reason}
 const rows=corruptionOdds(choices,withOmen)
 return {rows,reason:rows.length?'':choices[0]?.reason||'沒有完整的汙染候選'}
}
function corruptionPreview(i,withOmen){
 const {rows,reason}=corruptionLottery(i,withOmen)
 return {
  kind:'corruption',name:'瓦爾寶珠',withOmen,items:withOmen?['腐化之兆','瓦爾寶珠']:['瓦爾寶珠'],
  outcomes:rows,reason,hint:'各類結果機率平均，類內也平均，屬估計。汙染不可逆。',
  run:(rng=Math.random)=>{
   if(!rows.length)throw Error(reason)
   let draw=rng()
   const row=rows.find(choice=>(draw-=choice.p)<0)||rows.at(-1)
   return row.run(rng)
  }
 }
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
 const q=qualityState(i),{gain,infuserGain,corrupt}=qualityAssumptions,plan=(name,to,g,from=q.amount)=>({name,from,to,gain:g})
 const choice=(name,ok,plan,run)=>({kind:'quality',name,effect:'依每次增量假設提高品質',group:'品質工藝',items:[name],plan,
  reason:ok?'':i.block||'已達上限或裝備不適用',hint:'每次增量隨物品等級變化，未公布完整數值，請在右側填入實際看到的增量。',run})
 const normal=names.map(name=>{
  const next=qualityChange(i,name,gain),type=catalystTypes.find(c=>name.endsWith(c.name))
  return choice(name,next,plan(name,qualityLimit(i),gain,type&&q.tag!==type.tag?0:q.amount),()=>next)
 })
 const infuser=qualityInfusers[material]
 if(!infuser)return normal
 const limit=Math.min(QUALITY_HARD_CAP,qualityLimit(i)+10)
 return [...normal,{...choice(infuser,infuseQuality(i,infuser,infuserGain),plan(infuser,limit,infuserGain),(rng=Math.random)=>infuseQuality(i,infuser,infuserGain,rng()<corrupt)),infuser:true}]
}
function drawQualityAssumptions(c){
 const box=document.createElement('div'),{from,to,gain}=c.plan,rate=qualityAssumptions.corrupt
 box.id='qualityAssumptions'
 box.innerHTML='<label>每次增加品質（%） <input type="number" id="qualityGain" min="1" max="20" step="1" value="'+gain+'"></label>'+
  (c.infuser?'<label>每次汙染機率假設（%） <input type="number" id="qualityCorrupt" min="0" max="100" step="any" value="'+num(rate*100)+'"></label>':'')
 const plan=c.infuser?infuserPlan(from,to,gain,rate):{uses:qualityPlan(from,to,gain)},uses=plan.expectedUses??plan.uses
 const cost=itemListCost([c.name]),text=[from+'% → '+to+'% 需 '+plan.uses+' 個']
 if(c.infuser)text.push('補滿機率 '+pct(plan.reach),'補滿且未汙染 '+pct(plan.clean),'平均使用 '+formatQuantity(uses)+' 個')
 text.push(cost==null?'缺少行情':'平均費用 '+formatDivineCost(cost*uses))
 box.insertAdjacentHTML('beforeend','<p>'+esc(text.join(' · '))+'</p><p>'+(c.infuser?'增量與汙染率皆未公布，以上依填入的假設計算。':'物品等級 82 約每個 1%，較低等級每個更多。')+'</p>')
 $('odds').append(box)
 $('qualityGain').onchange=e=>{if(e.target.value&&e.target.validity.valid){qualityAssumptions[c.infuser?'infuserGain':'gain']=+e.target.value;render()}}
 if(c.infuser)$('qualityCorrupt').onchange=e=>{if(e.target.value&&e.target.validity.valid){qualityAssumptions.corrupt=+e.target.value/100;render()}}
}
function drawSanctifyOdds(i){
 const hit=goals.length?sanctifyOdds(i,goals,need,locked):null
 $('odds').insertAdjacentHTML('beforeend','<p>'+(hit?'聖化後達標機率 '+(hit.high-hit.low<1e-12?pct(hit.low):pct(hit.low)+'～'+pct(hit.high)+'（四捨五入與進位兩種說法）')+(hit.samples?'（抽樣 '+hit.samples+' 次）':''):'新增目標詞綴可試算聖化達標機率。')+'</p><p>倍率 0.78 至 1.22，每條詞綴各抽一次，以 45 個等距值等機率估計。品質請先補滿，聖化後無法再改。</p>')
}
function catalystChoice(i,side){
 const rows=catalystRows(i,grade,side),items=[...(side?[omen(side,'提升')]:[]),'催化喜悅之兆',names[coinIndex(3)]]
 return {kind:'omen',name:'催化喜悅之兆',catalysing:true,side,items,rows,group:'催化喜悅之兆',label:'催化喜悅之兆'+(side?' ＋ '+sideName[side]:''),
  effect:'消耗全部催化劑品質並提高對應詞綴權重',reason:rows.length?'':'需要已確認的催化品質及詞綴標籤',hint:'權重倍率為社群估計，施作時品質歸零。',run:()=>setQuality(roll(i,3,rows),0)}
}
// 兩側皆滿時從新增側移除，為玩家回報。其餘合法組合的相對機率未公布。
function liquidOdds(i,rule){
 const a=liquidAnalysis(i,rule,null,locked)
 if(!a.legal)return {rows:[],variants:[]}
 const removed=new Map(),added=new Map()
 for(const b of a.branches){
  removed.set(b.removed,(removed.get(b.removed)||0)+b.p)
  added.set(b.rule.text,(added.get(b.rule.text)||0)+b.p)
 }
 return {rows:[...removed].map(([m,p])=>({remove:i.mods.indexOf(m),p})),variants:[...added].map(([text,p])=>({text,p}))}
}
function essenceChoice(i,r,side){
 const a=essenceAnalysis(i,r.id,side,locked),replace=r.mode==='replace'
 const effect=r.text||((a.f?.title||labels[r.family]||'未收錄')+' '+[...new Set(r.range)].join('～')+(/Resistance|Percent|Velocity|Rarity/.test(r.family)?'%':''))
 const items=[...(side?[crystalOmens[side]]:[]),r.name]
 return {kind:'essence',name:r.name,effect,items,side,rule:r,group:replace?'稀有 · 移除一條並保證新增':'魔法 → 稀有 · 保證新增',
  reason:a.reason||(a.risk?'可能移除保留詞綴':''),
  hint:a.variants?(replace?'先隨機移除一條'+(sideName[side]||'詞綴')+'，再':'升級為稀有並')+'加入力量、敏捷或智慧其中一種。抽選比例未公布，以等機率估計。':abyssEssence(r)?'加入深淵領主印記；印記方向與揭露階級提升依經驗估計。':fractureEssence(r)?'移除一條詞綴並加入破裂工藝詞綴（+20% 最大品質）。':replace?'先隨機移除一條'+(sideName[side]||'詞綴')+'，再加入保證詞綴。':'升級為稀有並加入保證詞綴。',
  rows:(a.removals||[]).map(m=>({remove:i.mods.indexOf(m),p:1/a.removals.length})),
  ...(a.variants?{variants:a.variants.map(v=>({text:essenceText(v.rule,v.rule.text),p:1/a.variants.length}))}:{}),
  run:()=>applyEssence(i,r.id,side,locked)}
}
function rollHistoric(i,rng=Math.random){
 const existing=i.historic||[]
 if(i.destroyed||i.historicBlocked||existing.length>=4)throw Error('此珠寶無法再褻瀆')
 if(rng()<abyssAssumptions.destroy[existing.length])return {...i,destroyed:true,block:'珠寶已被摧毀，請復原或建立新基底。'}
 const pool=historicPool.filter(([template])=>!existing.some(mod=>mod.template===template))
 const [template,lo,hi]=pool[Math.floor(rng()*pool.length)]
 const value=lo+Math.floor(rng()*(hi-lo+1))
 const text=template.replace('{0}',value)
 return {...i,historic:[...existing,{template,value,text}],extra:[...i.extra,'褻瀆 · '+text]}
}
function boneChoices(i){
 if(i.base==='不朽恨意')return [{kind:'bone',name:'保存良好的顱骨',items:['保存良好的顱骨'],group:'不穩定的褻瀆',effect:'最多四次褻瀆，摧毀機率遞增',reason:i.destroyed?'珠寶已被摧毀':i.historicBlocked?'特殊狀態或詞綴數量待核對':(i.historic||[]).length>=4?'已達四次褻瀆上限':'',historic:true,hint:'官方只說明摧毀機率隨次數上升，沒有公布數值。',run:()=>rollHistoric(i)}]
 const supported=supportsReveal(i)
 const choices=partBones(i).flatMap(name=>[null,...sides].map(side=>{
  const ancient=name.startsWith('古老'),broken=name.startsWith('破碎')
  const variant=name==='畸變的鎖骨'?'altered':null
  const branches=supported?desecrationBranches(i,side,ancient,variant):[]
  const rows=branches.flatMap(b=>b.rows.map(r=>({...r,p:r.p*b.p})))
  const items=side?[omen(side,'死靈術'),name]:[name]
  return {kind:'bone',name,side,items,group:'褻瀆',effect:side?'只揭露'+sideName[side]:'不限方向（未使用預兆）',
   hint:(i.mods.length===totalRareCap(i)?'滿詞褻瀆將先移除一條隨機可移除詞綴，方向預兆的替換分布為估計。':'列出首抽機率。')+'揭露後選一條，可用深淵迴響之兆重骰一次。',rows,
   reason:i.block||(i.rarity!==2?'需要稀有裝備':broken&&i.level>64?'物品等級超過 64':ancient&&i.level<40?'物品等級不足 40':!supported?'此部位褻瀆規則待驗證':i.mods.some(m=>m.desecrated)?'已有褻瀆詞綴':branches.some(b=>locked.includes(b.removed))?'可能移除保留詞綴':!rows.length||branches.some(b=>!b.rows.length)?'沒有可用位置或候選':''),
   open:()=>openWell(i,side,ancient,[...items],variant)}
 }))
 for(const name of partBones(i)){
  const ancient=name.startsWith('古老'),broken=name.startsWith('破碎')
  const valid=!i.block&&i.rarity===2&&supported&&!(broken&&i.level>64)&&!(ancient&&i.level<40)&&!i.mods.some(m=>m.desecrated||m.forgemark)
  const variants=Object.keys(factionOmens).filter(()=>name!=='畸變的鎖骨'&&['顎骨','鎖骨'].includes(partMaterials(i).bone))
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
  const counts=Math.min(6,totalRareCap(i))
  const effect='腐敗之兆 · 擲出 1～'+counts+' 條褻瀆詞綴'
  choices.push({kind:'bone',name,omenOnly:true,putrefaction:true,items:['腐敗之兆',name],label:effect,group:'腐敗之兆',effect,
   reason:!valid||locked.length||i.mods.some(m=>m.fractured)?'裝備不適用或含保留／破裂詞綴':typeof socketPoolWarning==='function'?socketPoolWarning(i):'',
   hint:'取代所有詞綴並汙染。官方只說明最多六條，條數分布未知。',
   open:()=>openPutrefaction(i,abyssAssumptions.putrefactionCount||1+Math.floor(Math.random()*counts),['腐敗之兆',name])})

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
function homogenisingChoice(i){
 const rows=homogenisingRows(i,action,grade),name=homogenisingOmens[action]
 return {kind:'omen',homogenising:true,name,items:[name,names[coinIndex(action)]],rows,group:'相同種類',
  effect:coins[action]+'只新增與現有詞綴共用標籤的詞綴',reason:rows.length?'':'需要已確認標籤的現有詞綴及合法候選',
  hint:'依共用標籤判定，原有相對權重不變，屬社群解讀。',run:()=>roll(i,action,rows)}
}
function alchemyChoices(i){
 const reason=alchemyReason(i)
 return [null,...sides].map(side=>({kind:'alchemy',name:'煉金石',side,group:'煉金石預兆',
  label:side?alchemyOmens[side]:'不使用預兆',items:[...(side?[alchemyOmens[side]]:[]),'煉金石'],reason,
  effect:side?'先填滿'+sideName[side]+'，再補至四條':'隨機四條詞綴',rows:reason?[]:alchemyRows({...i,rarity:2,mods:[]},side),
  hint:'原有詞綴不保留。以下為首抽機率，後續依前一抽結果重算。',run:()=>applyAlchemy(i,side)}))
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
 // 傳奇只封鎖一般工藝。已汙染、聖化等特殊狀態仍不可滴注。
 const uniqueOnly=i.rarity===3&&i.block==='此基底或稀有度目前只供檢視'
 const reason=uniqueOnly?'':i.block,list=instillsOf(i),capacity=instillCapacity(i)
 const rule=capacity>1?(list.length<capacity?'加入第 '+(list.length+1)+'／'+capacity+' 個滴注。':'已滿 '+capacity+' 個，隨機取代其中一個。'):list.length?'取代原有滴注。':''
 return (globalThis.INSTILLS||[]).map(recipe=>({
  kind:'liquid',recipeId:recipe.id,name:recipe.name,items:recipe.items,group:'滴注核心天賦',
  effect:recipe.items.join(' ＋ '),reason:reason||(list.includes(recipe.name)?'已滴注此核心天賦':''),
  hint:'保證分配 '+recipe.name+'，使用三個液態情感。'+rule,
  run:()=>applyInstill(i,recipe.name)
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
   label:withOmen?'腐化之兆':'不使用預兆',effect:withOmen?'排除原有詞綴不變':'依暫估分布抽選',group:'瓦爾寶珠預兆',
   reason:withOmen&&magicOnly(baseMap[i.base])?'此部位的腐化之兆搭配待核對':'',
   items:withOmen?['腐化之兆','瓦爾寶珠']:['瓦爾寶珠']}))
 }
 if(kind==='omen'&&selection?.kind==='chance')return chanceChoices(i)
 if(kind==='omen'&&selection?.kind==='finishing')return finishingChoices(i).map(c=>({...c,label:c.mode==='divine'?'不使用預兆':c.items[0],group:'神聖石預兆'}))
 if(kind==='omen'&&selection?.kind==='bone'&&(selection.open))return boneChoices(i).filter(c=>c.name===selection.name).map(c=>c.variant||c.putrefaction?c:({...c,label:c.side?omen(c.side,'死靈術'):'不限方向',group:'死靈術之兆'}))
 if(kind==='liquid'){if(baseMap[i.base]==='Amulets'||typeof isRavenTouched==='function'&&isRavenTouched(i))return instillChoices(i);const rules=essenceRulesFor(i).filter(r=>r.liquid);return rules.filter((r,n)=>rules.findIndex(x=>x.name===r.name)===n).map(r=>{
  const choice=essenceChoice(i,r,null),odds=liquidOdds(i,r);return {...choice,...odds,kind:'liquid',effect:rules.filter(x=>x.name===r.name).map(x=>x.text).join(' 或 '),hint:'每個合法的移除與新增組合等機率，屬估計。新增側已滿時只會移除同側詞綴。'}
 })}
 if(kind==='essence')return essenceRulesFor(i).filter(r=>!r.liquid).filter((r,n,a)=>!(abyssEssence(r)||ambiguousEssence(i,r))||a.findIndex(x=>x.name===r.name)===n).map(r=>{
  const choice=essenceChoice(i,r)
  if(r.mode==='replace'&&choice.reason)return sides.map(s=>essenceChoice(i,r,s)).find(c=>!c.reason)||choice
  return choice
 })
 if(selection?.kind==='essence'){
  if(selection.rule.mode!=='replace')return []
  return [null,...sides].map(side=>({...essenceChoice(i,selection.rule,side),label:crystalOmens[side]||'不使用預兆',group:'結晶之兆',effect:'移除'+(sideName[side]||'任一詞綴')}))
 }
 if(kind==='alchemy'||kind==='omen'&&selection?.kind==='alchemy')return alchemyChoices(i)
 if(selection&&selection.kind!=='omen'||!(action>=2))return []
 const {side,double}=selection||{}
 const list=sides.map(s=>omenChoice(i,s,double))
 if(side)list.push({...omenChoice(i,null,double),label:'不限方向',effect:double?'只使用'+(action===4?'大幅廢止之兆':'大幅提升之兆'):'不使用方向預兆'})
 if(action===3&&['catalyst','refined'].includes(qualityMaterial(i)))list.push(...[null,...sides].map(side=>catalystChoice(i,side)))
 if(homogenisingOmens[action])list.push(homogenisingChoice(i))
 if(action===5)list.push(whittlingChoice(i))
 if(action===3||action===4)list.push({...omenChoice(i,side,!double),label:action===4?'大幅廢止之兆':'大幅提升之兆',group:'可額外搭配',toggle:true,effect:action===4?'無效石移除兩條詞綴':'崇高石新增兩條詞綴'})
 return list
}
function workshopPreview(i){
 if(!selection)return null
 const c=selection
 if(c.kind==='blood')return forgeSelection(i,c)
 if(c.kind==='alchemy')return alchemyChoices(i).find(x=>x.side===c.side)
 if(c.kind==='omen')return c.homogenising?homogenisingChoice(i):c.catalysing?catalystChoice(i,c.side):c.whittling?whittlingChoice(i):omenChoice(i,c.side,c.double)
 if(c.kind==='essence')return essenceChoice(i,c.rule,c.side)
 if(c.kind==='liquid')return choicesFor('liquid',i).find(x=>c.recipeId?x.recipeId===c.recipeId:x.name===c.name)
 if(c.kind==='finishing')return finishingChoices(i).find(x=>x.mode===c.mode)
 if(c.kind==='corruption')return corruptionPreview(i,!!c.withOmen)
 if(c.kind==='vaal')return vaalChoices(i).find(x=>x.name===c.name)
 if(c.kind==='chance')return chanceChoices(i).find(x=>x.mode===(c.mode||null))
 if(c.kind==='foresight')return foresightChoice(i)
 return (c.kind==='bone'?boneChoices(i):choicesFor(c.kind,i)).find(x=>x.name===c.name&&x.effect===c.effect&&x.side===c.side&&(!['finishing','quality'].includes(c.kind)||x.label===c.label))
}
function usePick(){
 const c=workshopPreview(current())
 if(!c||c.reason)throw Error(c?.reason||'請重新選擇工藝')
 if(c.open)return withForesight(current(),c.items,c.open)
 if(c.kind==='blood')return commitStep(c.run(),c.items,'已施加標記', {kind:'blood',name:c.name})
 commitStep(withForesight(current(),c.items,()=>c.run()),c.items)
}

// 顯示已固定的下一次結果；揭露類工藝仍在揭露視窗選擇。
function drawForesight(i,items,run){
 if(i.foresee==null||!run)return
 let text
 try{
  const next=withForesight(i,items,run),{added,removed,properties}=craftRecordDiff(i,next)
  text=next.destroyed?['裝備被摧毀']:[...removed.map(t=>'移除 '+t),...added.map(t=>'新增 '+t),...properties]
 }catch(error){text=[error.message]}
 $('odds').insertAdjacentHTML('afterbegin','<div id="foresight"><h3>預覽結果</h3><p>'+text.map(esc).join('<br>')+(text.length?'':'沒有變化')+'</p></div>')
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
const historicTargets=new Set()
const historicInputs={jewel:''}
const percentInput=(key,label,value)=>'<label>'+label+' <input type="number" min="0" max="100" step="any" data-abyss-rate="'+key+'" value="'+num(value*100)+'"></label>'
function drawAbyssAssumptions(c,i){
 const box=document.createElement('div')
 box.id='abyssAssumptions'
 const done=i.historic?.length||0
 if(c.historic)box.innerHTML='<h3>摧毀率假設（%）</h3>'+[0,1,2,3].slice(done).map(k=>percentInput('destroy'+k,'第 '+(k+1)+' 次',abyssAssumptions.destroy[k])).join('')+
  '<label>不朽恨意單價（D） <input type="number" min="0" step="any" id="historicJewel" value="'+esc(historicInputs.jewel)+'" placeholder="未知"></label><div id="historicOdds" role="status"></div><h3>想要的詞綴</h3>'+
  historicPool.filter(([t])=>!i.historic?.some(m=>m.template===t)).map(([t,lo,hi])=>'<label class="corruption-result"><input type="checkbox" value="'+esc(t)+'" '+(historicTargets.has(t)?'checked':'')+'> '+esc(t.replace('{0}',lo+'～'+hi))+'</label>').join('')
 else if(c.putrefaction)box.innerHTML='<label>褻瀆詞綴條數 <select id="putrefactionCount"><option value="">未知（等機率暫估）</option>'+Array.from({length:Math.min(6,totalRareCap(i))},(_,k)=>'<option '+(abyssAssumptions.putrefactionCount===k+1?'selected':'')+'>'+(k+1)+'</option>').join('')+'</select></label><button id="putrefactionRun">依條數試算目標命中率</button><div id="putrefactionOdds" role="status"></div>'
 else box.innerHTML=percentInput('otherworldly','異界詞綴出現率假設（%）',abyssAssumptions.otherworldly)
 $('odds').prepend(box)
 const refreshHistoric=()=>{
  if(!$('historicOdds'))return
  const wanted=historicPool.filter(([t])=>historicTargets.has(t)&&!i.historic?.some(m=>m.template===t)).length
  if(!wanted){$('historicOdds').textContent='勾選詞綴後計算命中率。';return}
  const jewel=historicInputs.jewel===''?null:+historicInputs.jewel,cranium=itemListCost(['保存良好的顱骨'])
  const r=historicPlan(done,wanted,abyssAssumptions.destroy,{jewel,cranium})
  const decreasing=abyssAssumptions.destroy.some((v,k,a)=>k>done&&v<a[k-1])
  $('historicOdds').innerHTML='<p>命中任一所選詞綴 '+pct(r.p)+' · 摧毀 '+pct(r.destroyed)+' · 平均 '+formatQuantity(r.used)+' 顆顱骨<br>'+
   (done?'不含目前珠寶的取得成本':r.expected==null?'期望成本未知，缺'+[jewel==null?'珠寶單價':'',cranium==null?'顱骨行情':''].filter(Boolean).join('、'):'期望成本 '+formatDivineCost(r.expected))+'</p>'+
   (decreasing?'<p class="warn">摧毀率應隨次數上升，請檢查假設。</p>':'')
 }
 box.querySelectorAll('[data-abyss-rate]').forEach(input=>input.addEventListener('change',()=>{
  if(!input.validity.valid||input.value==='')return
  const key=input.dataset.abyssRate,value=+input.value/100
  if(key==='otherworldly'){abyssAssumptions.otherworldly=value;render()}
  else{abyssAssumptions.destroy[+key.slice(-1)]=value;refreshHistoric()}
 }))
 box.querySelectorAll('[type=checkbox]').forEach(input=>input.addEventListener('change',()=>{input.checked?historicTargets.add(input.value):historicTargets.delete(input.value);refreshHistoric()}))
 $('historicJewel')?.addEventListener('input',e=>{historicInputs.jewel=e.target.validity.valid?e.target.value:'';refreshHistoric()})
 $('putrefactionCount')?.addEventListener('change',e=>{abyssAssumptions.putrefactionCount=+e.target.value||null})
 $('putrefactionRun')?.addEventListener('click',safe(()=>{
  if(!goals.length)throw Error('請先新增目標詞綴')
  const rows=putrefactionOdds(i,goals,need),chosen=rows.find(r=>r.count===abyssAssumptions.putrefactionCount)
  $('putrefactionOdds').innerHTML='<p><b>命中 '+pct(chosen?chosen.p:rows.reduce((sum,r)=>sum+r.p,0)/rows.length)+'</b>（'+(chosen?chosen.count+' 條':'各條數平均估計')+'）</p>'+rows.map(r=>'<div class="line"><span>'+r.count+' 條</span>'+pct(r.p)+' ± '+pct(r.error)+'</div>').join('')
 }))
 refreshHistoric()
}
const corruptionTargets=new Set()
const corruptionInputs={base:'',salvage:'',minimum:''}
function corruptionCostHtml(i){
 const number=key=>corruptionInputs[key]!==''&&Number.isFinite(+corruptionInputs[key])&&+corruptionInputs[key]>=0?+corruptionInputs[key]:null
 const options={base:number('base'),salvage:number('salvage')??0,minimum:number('minimum'),vaal:itemListCost(['瓦爾寶珠']),omen:itemListCost(['腐化之兆'])}
 return [false,true].map(withOmen=>{
  const {rows}=corruptionLottery(i,withOmen)
  if(!rows.length)return ''
  const plan=corruptionPlan(rows,corruptionTargets,options,withOmen),title=withOmen?'腐化之兆 ＋ 瓦爾寶珠':'瓦爾寶珠'
  if(!(plan.p>0))return '<p>'+title+'：無法得到所選結果</p>'
  const missing=[options.base==null?'底材成本':null,options.vaal==null?'瓦爾寶珠行情':null,withOmen&&options.omen==null?'腐化之兆行情':null].filter(Boolean)
  return '<p><b>'+title+'</b><br>命中 '+pct(plan.p)+' · 平均 '+formatQuantity(plan.attempts)+' 件<br>'+
   (missing.length?'期望成本未知，缺 '+missing.join('、'):'期望成本 '+formatDivineCost(plan.cost))+'</p>'
 }).join('')
}
function drawCorruptionOdds(c){
 const i=current(),box=$('odds')
 if(!c.outcomes.length){box.innerHTML='<p>'+esc(c.reason)+'</p>';return}
 const results=new Map()
 for(const o of c.outcomes)for(const {effect} of corruptionParts(o))results.set(effect,(results.get(effect)||0)+o.p)
 const effects=new Set(results.keys()),double=c.outcomes.some(o=>o.parts)
 for(const effect of [...corruptionTargets])if(!effects.has(effect))corruptionTargets.delete(effect)
 box.innerHTML='<div id="corruptionPlan"><p>勾選想要的結果，計算平均件數與期望成本。'+(double?'此腰帶固定得到兩個附魔，任一個符合即算命中。':'')+'</p>'+
  [['base','每件底材成本（D）'],['salvage','失敗品淨售價（D）'],['minimum','附魔最低數值']].map(([key,label])=>
   '<label>'+label+' <input type="number" min="0" step="any" data-corruption-input="'+key+'" value="'+esc(corruptionInputs[key])+'" placeholder="'+(key==='base'?'未知':'選填')+'"></label>').join('')+
  '<div id="corruptionCost" role="status"></div></div>'+
  [...results].map(([effect,p])=>'<label class="corruption-result"><input type="checkbox" value="'+esc(effect)+'" '+(corruptionTargets.has(effect)?'checked':'')+'> '+esc(effect)+' <small>'+pct(p)+'</small></label>').join('')
 const refresh=()=>{$('corruptionCost').innerHTML=corruptionTargets.size?corruptionCostHtml(i):''}
 box.querySelectorAll('input').forEach(input=>input.addEventListener('input',()=>{
  if(input.dataset.corruptionInput)corruptionInputs[input.dataset.corruptionInput]=input.validity.valid?input.value:''
  else if(input.checked)corruptionTargets.add(input.value)
  else corruptionTargets.delete(input.value)
  refresh()
 }))
 refresh()
}
function drawWorkshop(c){
 const i=current(),slot=socketState(i),fits=partCrafts(i)
 if(!fits.rare)for(const n of rareCoins)$('tools').querySelector('[data-action="'+n+'"]')?.remove()
 $('tools').insertAdjacentHTML('beforeend',craftTiles(i,c))
 const hints={
  omen:c?.kind==='chance'?(c.mode?chanceOmens[c.mode]:'可搭配機會石預兆'):c?.kind==='alchemy'?(c.side?alchemyOmens[c.side]:'可搭配煉金預兆'):c?.kind==='corruption'?(c.withOmen?'腐化之兆':'可搭配腐化之兆'):c?.kind==='finishing'?(c.mode==='divine'?'可搭配神聖石預兆':c.items[0]):c?.kind==='essence'&&c.side?crystalOmens[c.side]:c?.kind==='bone'&&(c.open||c.putrefaction)?(c.items.length>1?c.items.slice(0,-1).join(' ＋ '):'可選擇深淵預兆'):
   c?.kind==='essence'?'依精髓選擇搭配':action>=2?'選擇'+coins[action]+'的預兆':'目前通貨沒有搭配預兆',
  essence:'選擇精髓與保證詞綴',liquid:fits.instill?'使用液態情感選擇核心天賦':'選擇珠寶專屬工藝',quality:qualityState(i).amount+'% · 選擇品質工藝',socket:{none:'先用巧匠石新增插槽',empty:'選擇符文',filled:'已鑲嵌符文',unknown:'匯入狀態待確認'}[slot],
  blood:'選擇後綴並重鑄',bone:'選擇肋骨與揭露方向'}
 $('craftRows').innerHTML=Object.entries(sections).filter(([k])=>k==='omen'||fits[k]).map(([k,title])=>{
  if(k==='liquid'&&fits.instill)title='滴注'
  const active=c?.kind===k||k==='omen'&&(c?.kind==='alchemy'&&c.side||c?.kind==='finishing'&&c.mode!=='divine'||c?.kind==='corruption'&&c.withOmen||c?.kind==='chance'&&c.mode)
  const value=active?(k==='omen'?c.items.slice(0,-1).join(' ＋ '):k==='blood'?c.effect:c.name):hints[k]
  return '<button data-section="'+k+'" '+(pendingForgeMarks(i).length?'disabled ':'')+'class="'+(active?'active':'')+'" aria-controls="pickPanel">'+craftIcon(k,active?c.items[0]:undefined)+title+'<span>'+esc(value)+'</span>⌄</button>'
 }).join('')
 filterTools()
 if(!c)return
 if(c.kind!=='omen')$('tools').querySelector('[data-action].active')?.classList.remove('active')
 $('batch').disabled=true
 const title=c.items.join(' ＋ ')
 $('preview').innerHTML=c.items.map(name=>currencyCard(name,c.kind)).join('')
 $('hint').textContent=c.reason||c.hint||c.effect
 $('apply').disabled=!!c.reason
 $('apply').textContent=c.reason?(c.kind==='blood'?'選擇可標記的詞綴':'請重新選擇工藝'):(c.open?'揭露　':'使用　')+title
 if(c.kind==='corruption'){
  $('sum').textContent='汙染結果 · 社群估計'
  drawCorruptionOdds(c)
  filterMods()
  $('apply').textContent=c.reason?'目前無法使用':'模擬使用　瓦爾寶珠'
  return
 }
 if(['vaal','chance'].includes(c.kind)&&!c.reason){
  $('sum').textContent='各結果 · 估計機率'
  const line=(text,p)=>'<div class="line"><span>'+esc(text)+'</span>'+pct(p)+'</div>'
  $('odds').innerHTML=c.outcomes.map(o=>line(o.effect,o.p)).join('')+(c.notes?'<h3>移除機率（估計）</h3>'+c.notes.map(n=>line(n.text,n.p)).join(''):'')
 }else if(!c.rows?.length||c.reason){
  $('sum').textContent=c.reason?'無法使用':c.kind==='quality'?'依每次增量假設':c.kind==='corruption'||c.putrefaction?'情境試算 · 機率未知':c.kind==='finishing'?'數值工藝':'固定效果'
  $('odds').innerHTML='<p>'+esc(c.reason||c.effect)+'</p>'
 }else if(c.kind==='essence'||c.kind==='liquid'){
  $('odds').insertAdjacentHTML('afterbegin',c.variants?.length>1?'<h3>新增其中一條（估計）</h3>'+c.variants.map(v=>'<div class="line"><span>'+esc(v.text)+'</span>'+pct(v.p)+'</div>').join('')+'<h3>移除機率（估計）</h3>':'<h3>保證新增　'+esc(c.effect)+'</h3>')
 }else if(c.kind==='bone'||c.kind==='alchemy'||c.double)$('sum').textContent='首抽 · 估計機率'
 if(!c.reason&&c.kind==='quality')drawQualityAssumptions(c)
 if(!c.reason&&c.mode==='sanctify')drawSanctifyOdds(i)
 if(!c.reason&&(c.historic||c.putrefaction||c.name==='畸變的鎖骨'&&!c.variant))drawAbyssAssumptions(c,i)
 filterMods()
}
// 通貨圖示與下方工藝列一起篩選。
function filterTools(){
 const terms=searchTerms($('toolFind'))
 $('toolNone').hidden=filterItems([...$('tools').children,...$('craftRows').children],terms)>0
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
 function filter(){
  list.replaceChildren()
  const terms=searchTerms(input)
  let group
  function add(text,fn,icon=kind,material){
   const b=document.createElement('button')
   b.innerHTML=craftIcon(icon,material)+'<span>'+text+'</span>'
   b.onclick=()=>{panel.hidePopover();selection=fn();render();document.querySelector('[data-section="'+kind+'"]'+(button.dataset.material?'[data-material="'+button.dataset.material+'"]':'') )?.focus({preventScroll:true})}
   list.append(b)
   return b
  }
  if(!terms.length&&selection)add('取消工藝，回到一般通貨',()=>null)
  for(const c of choices){
   const name=c.label||c.name
   if(!searchMatches([name,c.effect,c.group].join('\n'),terms))continue
   if(group!==c.group){
    group=c.group
    const h=document.createElement('h3')
    h.innerHTML=searchHighlight(group,terms)
    list.append(h)
   }
   const selected=c.kind==='corruption'?!!selection?.withOmen===!!c.withOmen:c.kind==='alchemy'?selection?.side===c.side:['finishing','chance'].includes(c.kind)?selection?.mode===c.mode:c.toggle?selection?.double:c.label==='不限方向'?false:selection&&selection.kind===c.kind&&selection.side===c.side&&selection.name===c.name&&(kind==='omen'||selection.effect===c.effect)
   const b=add((c.toggle?(selected?'☑　':'☐　'):'')+searchHighlight(name,terms)+'<small>'+searchHighlight(c.effect,terms)+(c.items?.some(n=>retiredOmens.has(n))?' · 已停止掉落':'')+'</small>',()=>c.kind==='omen'&&!c.side&&!c.double&&!c.whittling&&!c.catalysing&&!c.homogenising?null:c,kind,c.toggle||c.kind==='alchemy'&&c.side?c.label:c.kind==='corruption'&&c.withOmen?'腐化之兆':c.kind==='chance'&&c.mode?c.label:c.recipeId?c.items[0]:c.name)
   b.disabled=!!c.reason
   if(c.reason)b.insertAdjacentHTML('beforeend','<em>'+esc(c.reason)+'</em>')
   b.classList.toggle('active',!!selected)
  }
  if(!group)list.insertAdjacentHTML('beforeend','<p>'+esc(terms.length?'查無符合的名稱或效果':kind==='blood'?'需要物品等級 65 以上、有後綴且有鮮血詞池的稀有裝備。':'目前工藝沒有可搭配的預兆。')+'</p>')
  list.scrollTop=0
 }
 liveSearch(input,filter)
 filter()
 panel.showPopover()
 input.focus()
}
document.addEventListener('DOMContentLoaded',()=>{
 liveSearch($('toolFind'),filterTools)
 $('craftRows').onclick=e=>{
  const button=e.target.closest('[data-section]')
  if(button)showPicks(button)
 }
 window.addEventListener('resize',()=>$('pickPanel').hidePopover())
})
