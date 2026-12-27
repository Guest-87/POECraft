(async()=>{
 try{
  function check(v,msg){if(!v)throw Error(msg)}
  check($('odds').children.length===19,'pool')
  const buttons=[...$('units').children]
  check(buttons.map(b=>b.textContent).join(',')==='D,C,Ex','currency order')
  check(buttons[2].classList.contains('active')&&money(150)==='150 Ex','default Ex')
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
  $('newBase').click()
  $('base').value='優雅脛甲'
  $('make').click()
  check(current().base==='優雅脛甲','new base')
  $('grades').children[2].click()
  $('apply').click()
  check($('past').textContent.includes('完美蛻變石'),'premium')
  $('grades').children[0].click()
  receive('稀有度：稀有\n雷霆\n鐵鍛脛甲\n--------\n物品等級：82\n--------\n+145 最大生命')
  check(current().mods.length===1&&!current().block,'parse')
  $('family').value='3'
  $('add').click()
  $('goPlan').click()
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
  check(buttons[2].classList.contains('active')&&money(150)==='150 Ex','fallback')
  $('sim').click()
  selectTier('IncreasedLife')
  $('settings').click()
  $('fetch').click()
  for(let k=0;k<170&&$('source').textContent.startsWith('正在');k++)await new Promise(resolve=>setTimeout(resolve,200))
  $('config').close()
  receive('稀有度：稀有\n雷霆\n鐵鍛脛甲\n--------\n物品等級：82\n--------\n+145 最大生命\n+43% 火焰抗性\n+42% 冰冷抗性')
  check(!current().block,'rare sample')
  selectTier('MovementVelocity')
  $('add').click()
  $('goPlan').click()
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
  $('baseList').querySelector('button').click()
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
  window.chrome.webview.postMessage('test:PASS '+$('source').textContent)
 }catch(e){window.chrome.webview.postMessage('test:'+e.message)}
})()
