'use strict'
let steps=[]
function expense(items){
 const value=itemListCost(items),context=planningContext()
 if(value==null)return ''
 return formatDivineCost(value)+(context.enabled&&context.limit!=null&&value*prices[6]>context.limit?'（超過預算）':'')
}
function stepButton(title,items,fn){
 const index=steps.push(fn)-1
 const quoted=expense(items)
 const counts=new Map()
 for(const name of items)counts.set(name,(counts.get(name)||0)+1)
 return '<button data-step="'+index+'">'+esc(title)+'<small>'+[...counts].map(([name,count])=>'<span class="guide-material">'+materialIcon(name)+esc(materialLabel(name))+(count>1?' × '+count:'')+'</span>').join(' ＋ ')+(quoted?' · 合計 '+esc(quoted):'')+'</small></button>'
}
function commitStep(next,items,label=null,nextSelection=null){
 if(items.some(n=>!names.includes(n)))throw Error('查無工藝材料')
 // 保留標記不寫進紀錄，另外記在 locked。
 const kept=[],mods=next.mods.map(m=>{
  const {kept:flag,...plain}=m,own=flag?plain:m
  if(flag||locked.includes(m))kept.push(own)
  return own
 })
 if(kept.length!==locked.length)throw Error('無法保留指定詞綴')
 next={...next,mods}
 locked=kept
 clearPick()
 selection=nextSelection
 historyItems.push(next);historyLocks.push([...locked])
 log.push(items.map(n=>names.indexOf(n)))
 render()
 msg(label||'已模擬 '+items.join(' ＋ '))
 refreshCraftAnalysis()
}
function refreshCraftAnalysis(){
 if(plannerMode==='steps')safe(showGuide)()
 else if(plannerMode==='route')safe(showRoutePlan)()
}
function wellStep(i,side,ancient,reason,material=boneFor(i,ancient)){
 const items=count(i,opposite(side))===rareCap(i,opposite(side))?[]:[omen(side,'死靈術')]
 items.push(material)
 return stepButton(reason,items,()=>openWell(simItem(),side,ancient,[...items]))
}
// 腐敗之兆的每條未揭露詞綴依序三選一。全部揭露後才套用並計入材料。
function openPutrefaction(i,count,items){
 let next={...i,mods:keptMods(i)}
 const start=next.mods.length
 const draw=()=>{
  const offers=putrefactionOffers(next)
  if(!offers.length)throw Error('沒有足夠合法褻瀆詞綴')
  $('well').querySelector('p').textContent='腐敗之兆：第 '+(next.mods.length-start+1)+'／'+count+' 條。條數及三選一分布為估計。'
  $('offers').replaceChildren(...offers.map(mod=>{
   const b=document.createElement('button')
   b.textContent=mod.text+(goals.some(g=>matches({mods:[mod]},g))?'　✓ 命中目標':'')
   b.onclick=safe(()=>{
    next={...next,mods:[...next.mods,mod]}
    if(next.mods.length-start<count)return draw()
    $('well').close();commitStep(finishPutrefaction(next),items)
   })
   return b
  }))
 }
 $('again').disabled=true
 $('again').textContent='腐敗之兆不提供重骰'
 draw()
 $('well').showModal()
}
function openWell(i,side,ancient,items,variant=null){
  const branches=desecrationBranches(i,side,ancient,variant)
  if(!branches.length||branches.some(b=>!b.rows.length))throw Error(nothingLeft(i,'褻瀆沒有合法結果'))
  let sample=Math.random()
  const prepared=branches.find(branch=>(sample-=branch.p)<0)||branches.at(-1)
  let rerolled=false
  const draw=()=>{
   const picks=reveal(prepared.item,prepared.side||side,ancient,Math.random,prepared.rows)
   if(!picks.length)throw Error('沒有合法的褻瀆候選')
   $('offers').replaceChildren()
   for(const mod of picks){
    const b=document.createElement('button')
    const next={...prepared.item,mods:[...prepared.item.mods,mod]}
    const hit=goals.some(g=>matches(next,g)&&!matches(i,g))
    b.textContent=mod.text+(hit?'　✓ 命中目標':'')
    for(const g of goals.filter(g=>!matches(next,g))){
     const before=targetChance(directed(i,grade),g)
     const after=targetChance(directed(next,grade),g)
     if(before>0)b.textContent+='　／　下一顆崇高石 · '+g.title+' '+pct(before)+' → '+pct(after)
    }
    b.onclick=safe(()=>{$('well').close();commitStep(next,items)})
    $('offers').append(b)
   }
  }
  $('well').querySelector('p').textContent=(prepared.removed?'已模擬移除 '+prepared.removed.text+'。':'')+'以經驗權重抽樣三選一，實際揭露機率未知。'
  $('again').disabled=false
  $('again').textContent=materialLabel(echo)+' · 重骰一次'
  $('again').onclick=safe(()=>{
   if(rerolled)return
   rerolled=true
   $('again').disabled=true
   items.push(echo)
   draw()
  })
  draw()
  $('well').showModal()
}
async function showGuide(){
 const result=await buildGuide(goals,need)
 if(result===false)return false
 collapseGuideBranches()
 return true
}
function collapseGuideBranches(){
 const box=$('guideSteps'),children=[...box.children]
 let branch=null,body=null
 for(const node of children){
  if(node.matches('.planner-notes,h3')){branch=null;body=null;continue}
  if(node.matches('div.card')&&node.querySelector('b')){
   branch=document.createElement('section');branch.className='guide-branch'
   const button=document.createElement('button');button.className='guide-branch-toggle';button.type='button';button.setAttribute('aria-expanded','false')
   button.append(...[...node.childNodes].map(child=>child.cloneNode(true)))
   body=document.createElement('div');body.className='guide-branch-body';body.hidden=true
   button.onclick=()=>{
    const panel=button.nextElementSibling,open=panel.hidden
    for(const other of box.querySelectorAll('.guide-branch-toggle')){other.setAttribute('aria-expanded','false');other.nextElementSibling.hidden=true}
    panel.hidden=!open;button.setAttribute('aria-expanded',String(open))
   }
   node.before(branch);branch.append(button,body);node.remove();continue
  }
  if(branch&&body){body.append(node);if(node.matches('button[data-step]')){branch=null;body=null}}
 }
}
async function buildGuide(goals,need){
 const i=current(),box=$('guideSteps')
 // 機率依遊戲規則計算；實際執行的模擬步驟才套用保留。
 const simulate=run=>{const sim=simItem();return run(sim,mod=>sim.mods[i.mods.indexOf(mod)])}
 const reforge=marks=>simulate((sim,own)=>{
  const chosen=marks.map(mark=>({...mark,mod:own(mark.mod)}))
  if(chosen.some(mark=>mark.mod.kept))throw Error('要重鑄的詞綴已保留，請先取消保留')
  return forgeRoll(sim,chosen)
 })
 steps=[]
 box.replaceChildren()
 const say=(s,warning=false,target=box)=>{
  const p=document.createElement('p')
  p.textContent=s
  if(warning)p.className='warn'
  target.append(p)
 }
 const add=html=>box.insertAdjacentHTML('beforeend',html)
 const bone=i.mods.find(m=>m.desecrated)
 const done=goals.length&&achieved(i,goals,need)
 if(i.block)return say(i.block,true)
 if(socketPoolWarning(i))return say(socketPoolWarning(i),true)
 if(pendingForgeMarks(i).length)return say('已有熔爐標記，請回做裝模擬使用重鑄台。',true)
 if(!goals.length)return say('請先新增目標詞綴。要找深淵專屬詞，請選清單下方「褻瀆」項目。')
 if(locked.length)say(keepNote+'按下步驟模擬時，保留的詞綴不會變動。')
 const context=planningContext()
 if(context.limit==null)return say('預算開關已開啟，請設定預算及所選通貨匯率。')
 const notes=document.createElement('details')
 notes.className='planner-notes'
 notes.innerHTML='<summary>注意事項</summary><div></div>'
 box.append(notes)
 const noteBody=notes.lastElementChild
 const note=s=>say(s,false,noteBody)
 note(weightModelLabel(i)+'；特殊揭露及重鑄另依各自分布。')
 noteBody.insertAdjacentHTML('beforeend','<h3>前綴 '+count(i,'prefix')+'/'+(magicOnly(baseMap[i.base])?1:rareCap(i,'prefix'))+'　後綴 '+count(i,'suffix')+'/'+(magicOnly(baseMap[i.base])?1:rareCap(i,'suffix'))+' <small>詞綴容量上限</small></h3>')
 const {priceMap,rebuild,limit}=context
 const computed=await runPlanning('guide',{...planningPayload(context),done},'正在背景分析工藝…')
 if(!computed||plannerMode!=='steps')return false
 const {advanced,result,known}=computed
 // DPS 與防禦目標改以選定的詞綴組合逐步分析。
 if(computed.goals){goals=computed.goals;need=computed.need}
 if(computed.statReason)say(computed.statReason,true)
 if(computed.statLabel)add(comboText(computed.statLabel))
 for(const route of advanced.routes)if(route.targetIndex>=0)route.target=i.mods[route.targetIndex]
 const fracture=fractureAnalysis(i)
 note('破裂準備 · 先做好目標詞，再補至四條可破裂詞，建議在褻瀆前破裂。可破裂 '+fracture.eligible.length+' 條，褻瀆 '+i.mods.filter(m=>m.desecrated).length+' 條。'+(fracture.reason||'命中後再做其他詞，失敗無法復原。'))
 if(i.fractureHit===false)return say('破裂未命中，停止追加。'+(restart?'請換底重做。':'保留原裝備，不能重試。'),true)
 if(!done){
  note('依裝備狀態搜尋，不限制成功步驟數，安全清除錯詞可在原裝備各步重試。'+(result.truncated?'部分候選達到搜尋或驗算上限。':'')+(context.priced?'':'依期望通貨用量比較。')+(rebuild==null?'其他失敗即停。':'其他失敗換底。'))
  if(context.needsBase)say('未填換底費用，以下只計算單輪，不含換底重做。請在「價格設定」填寫，確定免費才填 0。',true)
  for(const empirical of [false,true]){
   const quoted=known?.paths.filter(r=>r.path.some(x=>x.empirical)===empirical)||[]
   const candidates=quoted.length?quoted:result.paths.filter(r=>r.path.some(x=>x.empirical)===empirical)
   if(context.preference===2)candidates.sort((a,b)=>(b.within??-1)-(a.within??-1))
   if(context.preference===1)candidates.sort((a,b)=>b.reach-a.reach||b.p-a.p)
   const used=quoted.length?context.rebuildActual:rebuild
   const best=candidates.find(r=>routeQuantities(r.path,used).operations<=context.maxOperations)
   if(!best&&candidates.length)say('路線平均操作次數超過上限 '+formatQuantity(context.maxOperations)+' 次，未列入建議。可降低目標或提高上限。',true)
   if(!best)continue
   const heading=empirical?'深淵、重鑄及組合工藝估計（另列）':context.preference===2?'預算內成功率優先':context.preference===1?'單輪成功率優先':best.expected==null?'單輪候選':'已比較路線最低期望'
   const quantities=routeQuantities(best.path,quoted.length?context.rebuildActual:rebuild),amount=formatDivineCost(usageDivineCost(quantities.totals,quantities.rebuilds,context.rebuildD))
   add('<div class="card"><b>'+heading+' · '+(quoted.length||context.priced?'成本優先':'用量優先')+'</b><br>'+esc(best.path.map(x=>(x.items||[]).map(materialLabel).join('＋')+' '+x.label+' ('+pct(x.p)+')').join(' → '))+'<br>'+(amount?(quantities.complete?'期望總成本 ':'單輪期望支出 ')+esc(amount):'材料用量見下方')+(context.enabled?' · 預算內達標 '+(best.within==null?'超出計算限制':pct(best.within)):'')+'</div>')
   add('<details class="card"><summary>各步預估用量</summary>'+quantities.steps.map((step,index)=>'<p>第 '+(index+1)+' 步 · '+esc(best.path[index].label.split('；')[0])+' · 平均 '+formatQuantity(step.attempts)+' 次，原地重試 '+formatQuantity(step.retries)+' 次<br>'+esc(step.usage.map(([name,count])=>materialLabel(name)+' × '+formatQuantity(count)).join('、'))+'</p>').join('')+'</details>')
   const firstStep=best.path[0]
   const marks=firstStep.forge?.map(mark=>({...mark,mod:i.mods[firstStep.before.mods.indexOf(mark.mod)]}))
   if(marks?.every(mark=>mark.mod))add(stepButton('模擬標記並重鑄（不可逆破裂）',marks.map(m=>forgeMaterial(i,m)),()=>commitStep(reforge(marks),marks.map(m=>forgeMaterial(i,m)))))
   else{
    const first=best.path[0],currency=first.items.at(-1)
    const a=coins.findIndex(coin=>currency===coin||grades.some(g=>currency===g+coin))
    const tier=grades.findIndex(g=>currency===g+coins[a]),side=sides.find(s=>first.items.includes(omen(s,a===3?'提升':'加冕')))
    const rune=socketSlots(i)&&Object.keys(SOCKETABLES.items).find(id=>SOCKETABLES.items[id].name===currency),option=rune&&!aldurElements[rune]&&socketOption(i,rune)
    if(option){box.insertAdjacentHTML('beforeend',stepNotesHtml(first.items));add(stepButton('執行第一步 · '+first.label,first.items,()=>commitStep(option.apply(i),first.items)))}
    if(a>=0&&a<=3&&tier>=0&&first.items.length===(side?2:1)){
     const options=a===3?directed(i,tier,side):outcomes(i,a,tier).filter(o=>!side||o.f.side===side)
     if(options.length)add(stepButton('執行第一步 · '+first.label,first.items,()=>commitStep(roll(i,a,normalize(options)),first.items)))
    }
   }
  }
  if(!result.paths.length)note(result.reason||'目前搜尋沒有達成全部指定目標的候選。')
  if(context.enabled&&result.missing.length)note('混合搜尋缺價 · '+result.missing.join('、'))
 }
 const advice=keepAdvice(i,goals,need)
 if(advice.keep.length)add('<h3>先留著卡位</h3>'+advice.keep.slice(0,3).map(k=>'<p>「'+esc(k.text)+'」先不要洗：'+esc(k.reason)+'。下一顆崇高石命中「'+esc(k.goal)+'」'+pct(k.gone)+' → '+pct(k.kept)+'。</p>').join(''))
 note('以下為單項操作。移除與破裂按等機率估算，未經實測。')
 noteBody.insertAdjacentHTML('beforeend','<div class="card"><b>混合工藝有限搜尋</b><br>'+esc(advanced.message)+'<br><small>'+esc(advanced.version)+'。深淵揭露機率未驗證，不列入最低成本結論。</small></div>')
 for(const route of advanced.routes){
  const estimate=expense(route.materials)
  const expected=context.priced&&route.expected!=null?divineMoney(route.expected):null
  add('<div class="card"><b>'+esc(route.title)+'</b><br>'+esc(route.materials.map(materialLabel).join('＋'))+'<br>目前分支成功率 '+(route.p==null?'待資料':pct(route.p))+(estimate?'　單次 '+esc(estimate):'')+(expected?'　期望 '+esc(expected):'')+(context.enabled&&route.within!=null?'　預算內 '+pct(route.within):'')+esc(targetRiskText(i,route.materials,goals,'　'))+(route.stop?'<br><small>'+esc(route.stop)+'</small>':'')+'</div>')
  if(route.kind==='fracture')say('未命中 '+pct(1-route.p)+'。破裂到其他詞綴時不可再破裂。')
  if(context.enabled&&route.cost>limit){say('超過預算，停止。',true);continue}
  if(route.kind==='essence')add(stepButton('執行 · '+route.title,route.materials,()=>commitStep(simulate(sim=>applyEssence(sim,route.rule,route.side)),route.materials)))
  if(route.kind==='fracture')add(stepButton('執行 · '+route.title,route.materials,()=>commitStep(simulate((sim,own)=>applyFracture(sim,own(route.target))),route.materials)))
  if(route.kind==='exalt')add(stepButton('執行 · '+route.title,route.materials,()=>commitStep(roll(i,3,directed(i,grade)),route.materials)))
 }
 if(bone){
  say('目前褻瀆詞綴　'+bone.text+'。再次褻瀆前，先決定是否保留。')
  if(!goals.some(g=>matches({mods:[bone]},g))){
   add(stepButton('移除暫用詞，保留其他詞綴',cleanup,()=>{
    if(locked.includes(bone))throw Error('這條詞綴已保留，請先取消保留')
    commitStep({...i,mods:i.mods.filter(m=>m!==bone)},cleanup)
   }))
  }else say('褻瀆詞綴已達成目標，不建議移除。')
 }
 for(const kind of ['divine','blessed','sanctify']){
  const analysis=numericAnalysis(i,kind)
  if(analysis.reason||kind==='blessed'&&!analysis.implicit.length)continue
  const items=kind==='divine'?['神聖石']:[kind==='blessed'?'祝福之兆':'聖化之兆','神聖石']
  const branches=numericGoalBranches(i,goals,kind),p=branches.filter(b=>achieved(b.item,goals,need)).reduce((sum,b)=>sum+b.p,0)
  add(stepButton('模擬 '+items.join('＋')+(kind==='blessed'?' · 固定詞綴':p?' · 達標 '+pct(p):' · 數值重骰'),items,()=>commitStep(applyNumeric(simItem(),kind),items)))
 }
 for(const prep of catalystPreparations(i,goals))add(stepButton('模擬 '+prep.label,prep.items,()=>commitStep(prep.next,prep.items)))
 if(qualityState(i).tag&&qualityState(i).amount){
  for(const side of [null,'prefix','suffix']){
   const opts=catalystRows(i,grade,side)
   if(!opts.length)continue
   const items=[...(side?[omen(side,'提升')]:[]),'催化喜悅之兆',grades[grade]+coins[3]]
   add(stepButton('模擬催化喜悅 · '+(sideName[side]||'不限方向'),items,()=>commitStep(setQuality(roll(i,3,opts),0),items)))
  }
 }
 const liquids=essenceRulesFor(i).filter(r=>r.liquid)
 for(const rule of liquids.filter((r,n)=>liquids.findIndex(x=>x.name===r.name)===n)){
  const branches=liquidGoalBranches(i,rule,goals)
  const p=branches.filter(b=>achieved(b.next,goals,need)).reduce((sum,b)=>sum+b.p,0)
  if(branches.length&&p)add(stepButton('模擬 '+rule.name+' · 達標 '+pct(p)+'（估計）',[rule.name],()=>commitStep(applyEssence(simItem(),rule.id),[rule.name])))
 }
 if(done)return say('已達標，停止追加通貨。')
 const pending=goals.filter(g=>!matches(i,g))
 const must=need-goals.filter(g=>matches(i,g)).length
 if(pending.filter(g=>{const f=rows().find(f=>f.key===g.key);return f?.abyss&&!f.blood}).length>pending.length-must+1)
  return say('一般褻瀆只允許一條褻瀆詞綴。請減少必要目標。',true)
 if(magicOnly(baseMap[i.base])){
  say('藥劑與護符最多一前一後，僅比較合法魔法工藝。')
  for(const a of actions(i)){const opts=outcomes(i,a,grade);if(opts.length)add(stepButton('模擬 '+names[coinIndex(a)],[names[coinIndex(a)]],()=>{
   const sim=simItem(),rows=outcomes(sim,a,grade)
   if(!rows.length)throw Error(nothingLeft(sim,'沒有可用結果'))
   commitStep(roll(sim,a,rows),[names[coinIndex(a)]])
  }))}
  return
 }
 if(i.rarity<2){
  const a=i.rarity===0?0:2,items=[names[coinIndex(a)]]
  say('褻瀆需要稀有裝備。升級後重新檢查前後綴，先留空位給褻瀆。')
  add(stepButton('模擬升級至'+rarities[i.rarity+1],items,()=>commitStep(roll(i,a,outcomes(i,a,grade)),items)))
  return
 }
 if(supportsReveal(i)&&i.mods.length===totalRareCap(i))say('詞綴已滿。直接褻瀆可能移除現有詞綴，先評估騰出空位。',true)
 if(!i.mods.some(m=>m.fractured)){
  const junk=i.mods.filter(m=>!goals.some(g=>matches({mods:[m]},g)))
  const choices=junk.flatMap(mod=>forgeMarks(i,mod).filter(mark=>{
   const prepared=forgePreparation(i,[mark])
   return prepared&&forgePool(prepared,mark).length
  }))
  if(choices.length){
   add('<h3>熔爐標記與重鑄</h3>')
   say('逐條選擇工藝材料，再一次重鑄所有標記。結果成為破裂詞綴，無法再標記。')
   const panel=document.createElement('div')
   panel.className='card'
   const controls=[]
   for(const mod of junk){
    const available=choices.filter(mark=>mark.mod===mod)
    if(!available.length)continue
    const label=document.createElement('label'),select=document.createElement('select')
    label.textContent=mod.text||mod.key
    select.add(new Option('不標記',''))
    available.forEach((mark,n)=>select.add(new Option(forgeMaterial(i,mark),String(n))))
    label.append(select);panel.append(label)
    controls.push({mod,select,available})
   }
   const button=document.createElement('button')
   const selected=()=>controls.filter(x=>x.select.value!=='').map(x=>x.available[Number(x.select.value)])
   function refresh(){
    const marks=selected(),items=marks.map(m=>forgeMaterial(i,m))
    button.disabled=!forgePreparation(i,marks)
    const quote=expense(items)
    button.textContent=marks.length?'重鑄 '+marks.length+' 條'+(quote?' · '+quote:''):'選擇要重鑄的詞綴'
   }
   for(const {select} of controls)select.onchange=refresh
   button.onclick=safe(()=>{const marks=selected();commitStep(reforge(marks),marks.map(m=>forgeMaterial(i,m)))})
   panel.append(button);box.append(panel);refresh()
  }
 }
 if(pending.length>1)note('以下分別比較剩餘目標的下一步，還需達成 '+must+' 項。每一步都會重算。')
 for(const g of pending){
  const f=rows().find(x=>x.key===g.key),s=f.side,other=opposite(s)
  const existing=i.mods.find(m=>m.id===f.id)
  add('<h3>'+esc(g.title)+'<small>'+sideName[s]+'</small></h3>')
  if(f.essenceOnly){say('此專屬精髓目標可使用上方精髓操作，無一般詞綴階級。');continue}
  if(f.blood){say('血鍛專屬目標，使用 '+bloodMarks(i,null,f).map(m=>forgeMaterial(i,m)).join('／')+' 替換一條後綴，再重鑄。結果不可逆。');continue}
  if(!f.tiers.some(t=>t.ilvlReq<=i.level&&(!g.tier||t.displayTier<=g.tier)&&(ranges(t)[0]?.[1]??0)>=g.min)){
   say('物品等級或數值限制使此目標無法達成。',true);continue
  }
  if(existing||count(i,s)===rareCap(i,s)){
   say(existing?'同組已被「'+existing.text+'」占用，不能再新增。請先核對現有階級。':sideName[s]+'已滿，必須先騰出位置。',true)
   const rem=removal(i,s,[],existing)
   if(!rem){say('此側的詞綴無法移除。');continue}
   if(bone?.side===s){say('先處理上方褻瀆詞綴。');continue}
   const items=[omen(s,'廢止'),'無效石']
   say('隨機移除其中一條　'+rem.candidates.map(m=>m.text).join('、')+(existing?'。移除同組詞的估計機率 '+pct(rem.p):''),true)
   add(stepButton('模擬移除一條'+sideName[s],items,()=>{
    const open=rem.candidates.filter(m=>!locked.includes(m)),m=open[Math.floor(Math.random()*open.length)]
    if(!m)throw Error('除了保留的詞綴，沒有可以變動的詞綴')
    commitStep({...i,mods:i.mods.filter(x=>x!==m)},items)
   }))
   continue
  }
  const {direct,aimed,plans}=blocking(i,g,goals,grade)
  const ex=names[coinIndex(3)]
  if(!f.abyss){
   const fill=plans.find(p=>p.side===other)
   const block=plans.find(p=>p.side===s)
   if(fill||block){
    const tips=[]
    if(fill)tips.push('卡滿'+sideName[other]+' → '+pct(fill.p))
    if(block)tips.push('暫卡「'+block.blocker.title+'」'+(block.aim?'再指定'+sideName[s]:'')+' → '+pct(block.p))
    add('<div class="card"><b>卡詞後的崇高石命中率</b><br>'+tips.map(esc).join('<br>')+'<br><small>僅計卡詞成功後的下一顆，不含揭露及重試。下方可模擬三選一。</small></div>')
   }
   if(count(i,other)===rareCap(i,other))say(sideName[other]+'已卡滿，崇高石只能新增'+sideName[s]+'，省下'+omen(s,'提升')+'。')
   const choices=[{p:direct,items:[ex],side:null}]
   if(aimed>direct+1e-10)choices.push({p:aimed,items:[omen(s,'提升'),ex],side:s})
   const cost=c=>c.items.reduce((v,n)=>v+(priceOf(priceMap,n)||Infinity),0)
   choices.sort((a,b)=>context.preference===0?cost(a)/a.p-cost(b)/b.p:context.preference===2?Number(cost(a)>limit)-Number(cost(b)>limit)||b.p-a.p:b.p-a.p)
   for(const c of choices)if(c.p>0)add(stepButton((c.side?'指定'+sideName[s]:'直接新增')+' · 單步命中 '+pct(c.p),c.items,()=>commitStep(roll(i,3,directed(i,grade,c.side)),c.items)))
  }
  if(bone){if(f.abyss)say('褻瀆位置已占用，目前無法再揭露。');continue}
  if(!supportsReveal(i)){if(f.abyss)say('此部位褻瀆規則尚待核對。');continue}
  add('<h3>深淵褻瀆 · 靈魂之井</h3>')
  if($('guide').checked)say('三選一先找目標。沒有合適選項時，可用深淵迴響之兆重骰一次。揭露權重為經驗估計。')
  if(!f.abyss&&goals.some(x=>{const family=rows().find(k=>k.key===x.key);return family?.abyss&&!family.blood}))say('另有褻瀆專屬目標。暫用詞會占用唯一褻瀆位置，後續需移除。',true)
  for(const side of [other,s]){
   const best=plans.find(p=>p.side===side)
   if(!best)continue
   const filler=side===other
   const items=[...(count(i,opposite(side))===rareCap(i,opposite(side))?[]:[omen(side,'死靈術')]),boneFor(i),...(best.aim?[omen(s,'提升')]:[]),ex,...cleanup]
   const title=filler?'卡滿'+sideName[side]:'卡同組詞 · '+best.blocker.title
   add('<div class="card"><b>'+esc(title)+'</b><ol><li>褻瀆'+sideName[side]+'，'+(filler?'選一條暫用詞，避開其餘目標群組。':'若有「'+esc(best.blocker.title)+'」可暫選，排除同組。')+'</li><li>'+(best.aim?omen(s,'提升')+' ＋ ':'')+ex+'。卡詞後單步 '+pct(best.aim?aimed:direct)+' → '+pct(best.p)+'。</li><li>若要騰回位置，用光明之兆 ＋ 無效石。若新增錯詞，這一步不會移除該錯詞。</li></ol><small>含移除、未含重骰 · '+esc(expense(items))+'</small></div>')
   if(filler)add(wellStep(i,side,false,'模擬卡滿'+sideName[side]))
  }
  if(f.abyss)say('褻瀆專屬目標。崇高石無法新增此詞綴。若兩次揭露都未命中，可用 '+cleanup.map(materialLabel).join('與')+' 移除後再試。')
  if(!plans.length&&!f.abyss)say('沒有能提高下一步命中率的安全卡位。可直接揭露目標。')
  if(ribPool(i,s).length){
   for(const ancient of [false,true])for(const material of revealMaterials(i,ancient))add(wellStep(i,s,ancient,material===boneFor(i)?'揭露'+sideName[s]+' · 找目標或暫用詞':material+' · 揭露'+sideName[s],material))
  }
 }
}
$('guideSteps').onclick=safe(e=>{
 const button=e.target.closest('[data-step]')
 if(button)steps[button.dataset.step]()
})
