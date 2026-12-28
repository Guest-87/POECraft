(async()=>{
 try{
  function check(v,msg){if(!v)throw Error(msg)}
  check($('odds').children.length===19,'pool')
  const buttons=[...$('units').children]
  check(buttons.map(b=>b.textContent).join(',')==='D,C,Ex','currency order')
  check(buttons[0].classList.contains('active')&&$('preference').hidden&&$('budgetFields').hidden,'default D and budget disabled')
  function selectTier(id){
   $('family').value=rows().findIndex(f=>f.id===id)
   $('family').dispatchEvent(new Event('change'))
   $('tier').value='1'
   return $('tier').selectedOptions[0].textContent
  }
  check(selectTier('MovementVelocity')==='T1 以上（35%）','fixed')
  check(selectTier('DefencesPercentAndStunThreshold').includes('39～42% / 95～136'),'hybrid')
  check(selectTier('ColdResistance').includes('41～45%'),'percentage')
  check(selectTier('IncreasedLife')==='T1 以上（140～159）','life range')
  $('tier').value='0'
  $('apply').click()
  check(current().rarity===1,'transmute')
  $('undo').click()
  check(current().rarity===0,'undo')
  $('add').click()
  $('batch').click()
  check($('batchResult').textContent.includes('10,000'),'batch')
  $('baseList').querySelector('[data-base="優雅脛甲"]').click()
  $('startBase').click()
  check(current().base==='優雅脛甲','new base')
  $('grades').children[2].click()
  $('apply').click()
  check($('past').textContent.includes('完美蛻變石'),'premium')
  $('grades').children[0].click()
  receive('稀有度：稀有\n雷霆\n鐵鍛脛甲\n--------\n物品等級：82\n--------\n+145 最大生命')
  check(current().mods.length===1&&!current().block,'parse')
  $('family').value='3'
  $('add').click()
  $('plan').click()
  $('budgetEnabled').checked=true
  $('budgetEnabled').dispatchEvent(new Event('change'))
  buttons[2].click()
  $('calc').click()
  check($('routes').children.length>1,'routes')
  $('settings').click()
  $('price5').value=25
  $('price5').dispatchEvent(new Event('input',{bubbles:true}))
  $('config').close()
  $('price6').value=750
  $('price6').dispatchEvent(new Event('input',{bubbles:true}))
  buttons[0].click()
  check(+$('budget').value===0.2&&money(750)==='1 D','divine rate')
  buttons[1].click()
  check(+$('budget').value===6,'currency')
  buttons[2].click()
  check(+$('budget').value===150,'round trip')
  buttons[0].click()
  $('price6').value=''
  $('price6').dispatchEvent(new Event('input',{bubbles:true}))
  check(buttons[0].classList.contains('active')&&planningContext().limit==null,'missing D rate')
  $('budgetEnabled').checked=false
  $('budgetEnabled').dispatchEvent(new Event('change'))
  check($('preference').hidden&&planningContext().limit===Infinity,'unpriced planning')
  $('sim').click()
  selectTier('IncreasedLife')
  $('settings').click()
  $('fetch').click()
  for(let k=0;k<160&&!$('source').textContent.includes('神聖石直接成交');k++)await new Promise(resolve=>setTimeout(resolve,200))
  $('config').close()
  receive('稀有度：稀有\n雷霆\n鐵鍛脛甲\n--------\n物品等級：82\n--------\n+145 最大生命\n+43% 火焰抗性\n+42% 冰冷抗性')
  check(!current().block,'rare sample')
  selectTier('MovementVelocity')
  $('add').click()
  $('plan').click()
  $('calc').click()
  const guide=$('guideSteps')
  function take(label){
   const b=[...guide.querySelectorAll('button')].find(x=>x.textContent.includes(label))
   check(!!b,label)
   b.click()
  }
  take('模擬卡滿後綴')
  check($('well').open&&$('offers').children.length===3,'well')
  $('again').click()
  check($('again').disabled,'one echo')
  $('offers').children[0].click()
  check(current().mods.length===4&&log[0].length===3&&guide.textContent.includes('後綴已卡滿'),'block')
  take('移除暫用詞')
  check(current().mods.length===3&&log[1].length===2,'cleanup')
  $('reset').click()
  $('calc').click()
  check(guide.textContent.includes('卡同組詞'),'block family')
  $('sim').click()
  check(!$('library').hidden&&$('baseList').children.length===87,'base library')
  $('lookup').value='優雅'
  $('lookup').dispatchEvent(new Event('input'))
  $('baseList').querySelector('[data-base="優雅脛甲"]').click()
  check(selectedBase==='優雅脛甲'&&current().base==='鐵鍛脛甲','preview without resetting')
  $('lookup').value=''
  syncBase(current())
  $('switchGoals').click()
  check(!$('targets').hidden&&$('bench').hidden,'target view')
  $('backOdds').click()
  $('findMod').value='移動速度'
  $('findMod').dispatchEvent(new Event('input'))
  check($('odds').querySelectorAll('details:not([hidden])').length===1,'mod filter')
  $('findMod').value=''
  filterMods()
  check($('tools').querySelectorAll('svg').length===6&&$('preview').querySelector('svg'),'icons')
  receive('Rarity: MAGIC\nBulwark Greaves\nItem Level: 71\nLevelReq: 65\nImplicits: 0\n+159 to maximum Life\n+38% to Lightning Resistance')
  check(current().mods[0].text==='+159 最大生命'&&current().mods[1].text==='+38% 閃電抗性','localized import')
  localStorage.removeItem(BOOKMARK_STORAGE)
  $('saveBookmark').click()
  $('bookmarkName').value='測試鞋'
  $('saveFolderName').value='測試角色'
  $('addSaveFolder').click()
  check($('bookmarkSlot').value==='鞋子','bookmark slot')
  $('confirmBookmark').click()
  check(readBookmarks().entries.length===1,'bookmark storage')
  loadItem(create('鐵鍛脛甲',82))
  $('browseBookmarks').click()
  $('bookmarkContents').querySelector('[data-entry]').click()
  check(current().base==='壁壘脛甲'&&current().mods.length===2,'bookmark restore')
  check($('gear').textContent.includes('P1 [140–159]')&&$('gear').textContent.includes('S2 [36–40]'),'tier range preview')
  receive('稀有度：稀有\n雷霆\n鐵鍛脛甲\n--------\n物品等級：82\n--------\n+145 最大生命')
  selectTier('FireResistance')
  $('tier').value='0'
  $('min').value='1'
  $('add').click()
  $('routePlan').click()
  $('calc').click()
  check($('routeSteps').querySelectorAll('.route-step').length>0,'route guide')
  check(!$('baseCost').open&&!$('routeSteps').querySelector('details.planner-notes').open,'collapsed planner panels')
  check(!$('routeSteps').querySelector('.route-choice').textContent.includes('顆'),'route card D')
  check($('routeSteps').textContent.includes('起始裝備')&&$('routeSteps').textContent.includes('代表達標裝備'),'route snapshots')
  localStorage.removeItem(BOOKMARK_STORAGE)
  loadItem(create('鐵鍛脛甲',82))
  for(const id of ['IncreasedLife','MovementVelocity','ImmuneToChill']){
   selectTier(id)
   $('add').click()
  }
  $('restart').children[1].click()
  for(const n of ['蛻變石','高階增幅石','高階富豪石','艾爾德拉的血瓶','神聖石']){
   const idx=names.indexOf(n)
   if(!prices[idx])prices[idx]=n==='神聖石'?800:1
  }
  $('repairRun').click()
  check($('repairOutcome')&&$('repairResults').textContent.includes('最低估計支出'),'repair cost')
  const first=[...$('repairOutcome').options].find(o=>o.value&&!o.disabled)
  $('repairOutcome').value=first.value
  $('repairOutcome').dispatchEvent(new Event('change',{bubbles:true}))
  check($('repairPrev')&&$('repairResults').textContent.includes('第 2 步'),'branch')
  $('repairPrev').click()
  check(!$('repairPrev'),'back')
  $('planner').scrollTop=0
  window.chrome.webview.postMessage('test:PASS '+$('source').textContent)
 }catch(e){window.chrome.webview.postMessage('test:'+e.message)}
})()
