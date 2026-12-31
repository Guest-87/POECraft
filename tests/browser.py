from playwright.sync_api import sync_playwright
from pathlib import Path
import os,tempfile,shutil
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
 root=Path(tmp)/'web'
 shutil.copytree('web',root)
 shutil.copyfile('tests/boots-fixture.js',root/'data.js')
 b=pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE') or shutil.which('chromium'))
 p=b.new_page(viewport={'width':1450,'height':900})
 p.set_default_timeout(10000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(e))
 import http.server, threading, functools
 class TestHandler(http.server.SimpleHTTPRequestHandler):
  def log_request(self,code='-',size='-'):
   if str(code).startswith(('4','5')): super().log_request(code,size)
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(TestHandler,directory=str(root)))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 remote_requests=[]
 p.on('request', lambda request: remote_requests.append(request.url) if request.url.startswith('https://cdn.poe2db.tw/') else None)
 p.route('https://cdn.poe2db.tw/**', lambda route: route.abort())
 p.goto('http://127.0.0.1:'+str(server.server_port)+'/index.html')
 # Build a rare base through the UI, then socket and simulate a Chronomancy suffix.
 p.click('#openCustomBase')
 p.select_option('#customRarity','2')
 p.click('#applyCustomBase')
 assert '稀有' in p.inner_text('#gear')
 p.click('#craftRows [data-section=socket]')
 p.fill('#pickFind','巧匠石')
 p.locator('#pickList button').filter(has_text='巧匠石').click()
 p.click('#apply')
 p.click('#craftRows [data-section=socket]')
 p.fill('#pickFind','烏特雷的星空')
 p.locator('#pickList button').filter(has_text='烏特雷的星空').click()
 p.click('#apply')
 assert '烏特雷的星空' in p.inner_text('#gear')
 assert '平均機率' in p.inner_text('#sum')
 p.evaluate("""()=>{
  const rows=outcomes(current(),3)
  const index=rows.findIndex(o=>o.f.key==='chronomancy|ChronomancyCooldown'&&o.t.displayTier===1)
  const values=[(index+.5)/rows.length,.2]
  const before=Math.random
  Math.random=()=>values.length?values.shift():before()
 }""")
 p.click('#apply')
 assert '增加25%冷卻時間恢復率' in p.inner_text('#gear')
 p.click('#undo')
 assert '增加25%冷卻時間恢復率' not in p.inner_text('#gear')
 p.reload()
 # 視窗寬度不足時，狀態文字移到分頁下方，不會被擠短。
 size=p.viewport_size;p.set_viewport_size({'width':1212,'height':741})
 assert p.evaluate("$('status').textContent.includes('已還原')&&$('status').scrollWidth<=$('status').clientWidth&&$('status').getBoundingClientRect().top>=$('sim').getBoundingClientRect().bottom-1&&document.documentElement.scrollWidth<=innerWidth")
 p.set_viewport_size(size)
 # 重開後還原上次裝備，以下改用全新基底。
 assert '烏特雷的星空' in p.inner_text('#gear')
 p.evaluate("loadItem(create('鐵鍛脛甲',82))")
 # Verify first launch, dismissal, skipped versions, downgrade and retained preferences.
 p.evaluate("showReleaseNotes('v0.0.4')")
 assert p.locator('#releaseNotesDialog').is_visible()
 assert p.locator('#releaseNotesContents h3').all_inner_texts()==['v0.0.4','v0.0.3','v0.0.2','v0.0.1']
 # 開啟時停在最上方，關閉按鈕固定可見。
 assert p.evaluate("$('releaseNotesDialog').scrollTop===0&&$('releaseNotesContents').scrollTop===0&&$('releaseNotesDialog').querySelector('.close').getBoundingClientRect().bottom<=innerHeight")
 p.locator('#releaseNotesDialog .close').click()
 p.wait_for_function("()=>localStorage.getItem('poecraft.releaseNotes.readVersion')==='0.0.4'")
 p.reload()
 p.evaluate("showReleaseNotes('v0.0.4');showReleaseNotes('v0.0.3')")
 assert p.locator('#releaseNotesDialog').is_hidden()
 p.evaluate("localStorage.setItem('poecraft.releaseNotes.readVersion','0.0.2');showReleaseNotes('v0.0.4')")
 assert p.locator('#releaseNotesContents h3').all_inner_texts()==['v0.0.4','v0.0.3']
 p.keyboard.press('Escape')
 p.wait_for_function("()=>localStorage.getItem('poecraft.releaseNotes.readVersion')==='0.0.4'")
 assert p.locator('#gear .art').count()==1
 if (root/'artwork-cache/index.js').exists():
  art=p.locator('#gear img.art')
  assert art.get_attribute('src').startswith('artwork-cache/')
  assert art.evaluate('(img) => img.decode().then(() => img.naturalWidth)')>0
  # Simulate an absent first-run image, then restore it without reloading or rebuilding the item.
  image_path=art.get_attribute('src').split('?')[0]
  original=root/image_path
  saved=original.with_suffix(original.suffix+'.held')
  original.rename(saved)
  p.reload()
  p.locator('#gear [data-art-name]:not(img)').wait_for(state='visible')
  before=p.evaluate('JSON.stringify(current())')
  saved.rename(original)
  p.evaluate('(file)=>refreshArtwork(file)',original.name)
  refreshed=p.locator('#gear img[data-art-name]')
  assert refreshed.evaluate('(img) => img.decode().then(() => img.naturalWidth)')>0
  assert p.evaluate('JSON.stringify(current())')==before,'artwork update must preserve the item'
 else:
  p.locator('#gear svg.art').wait_for(state='visible')
 assert p.locator('#tools [data-action] .art').count()==6
 assert p.locator('#preview [data-currency-card="蛻變石"]').is_visible()
 assert '堆疊數量' in p.inner_text('#preview') and '普通物品' in p.inner_text('#preview')
 if (root/'fonts-cache/Fontin-Regular.ttf').exists():
  assert p.evaluate("""async()=>{const latin=await document.fonts.load('16px Fontin','PoECraft');const zh=await document.fonts.load('16px \"Noto Sans TC Offline\"','裝備');return latin.length>0&&zh.length>0&&latin.every(f=>f.status==='loaded')&&zh.every(f=>f.status==='loaded')}""")

 def paste(r,mods,level=82):
  s='物品種類: 鞋子\n稀有度: '+r+'\n鐵鍛脛甲\n--------\n物品等級: '+str(level)+'\n--------\n'+mods
  p.evaluate("""s=>{const d=new DataTransfer();d.setData('text/plain',s);document.body.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true}))}""",s)
 def goal():
  p.select_option('#family',label='【普通前綴】最大生命')
  p.fill('#min','1')
  p.click('#add')
  assert p.locator('#goals .goal-side').inner_text()=='前綴'
  p.click('#calc')
  p.wait_for_function("()=>!plannerJob", timeout=60000)
 try:
  p.click('#settings')
  assert p.locator('#configClose').is_visible() and p.locator('#configDone').is_visible() and p.locator('#fetch').is_visible()
  p.locator('#configBody').evaluate('(el)=>el.scrollTop=el.scrollHeight')
  assert p.locator('#configClose').is_visible() and p.locator('#configDone').is_visible() and p.locator('#fetch').is_visible()
  p.click('#configClose')
  assert p.locator('#config').is_hidden()
  p.click('#settings')
  for name,value in [('低階肉體精髓','3'),('破裂石','2'),('鮮紅皮革','1'),('艾爾德拉的血瓶','2'),('神聖石','1')]:
   p.locator('#prices label').filter(has_text=name).locator('input').fill(value)
  p.click('#configDone')
  p.evaluate("()=>{prices[0]=2;render()}")
  p.click('#apply')
  assert '2 D' in p.inner_text('#total')
  assert '×1' in p.inner_text('#currencyUsage')
  assert p.locator('#currencyUsage [aria-label="蛻變石 × 1"]').count()==1
  p.click('#currencyHistory summary')
  assert '蛻變石' in p.inner_text('#currencySteps')
  p.click('#undo')
  assert '0 D' in p.inner_text('#total') and p.locator('#currencyHistory').is_hidden()
  p.evaluate("()=>{prices[0]=null;render()}")
  before=p.inner_text('#gear')
  p.click('#paste')
  assert p.locator('#importDialog').is_visible()
  p.fill('#importText','無法辨識的裝備')
  p.click('#importConfirm')
  assert p.locator('#importError').is_visible() and p.locator('#importDialog').is_visible()
  assert p.inner_text('#gear')==before
  compact='Rarity: MAGIC\nIron Greaves\nItem Level: 75\nLevelReq: 75\nImplicits: 0\n+1 to maximum Life'
  p.fill('#importText',compact)
  assert not p.evaluate("""()=>{const d=new DataTransfer();d.setData('text/plain','test');const e=new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true});document.querySelector('#importText').dispatchEvent(e);return e.defaultPrevented}""")
  assert p.inner_text('#gear')==before
  p.click('#importConfirm')
  assert not p.locator('#importDialog').is_visible()
  assert '鐵鍛脛甲' in p.inner_text('#gear') and '+1 最大生命' in p.inner_text('#gear') and '物品等級 75' in p.inner_text('#gear')
  p.click('#paste')
  p.fill('#importText','其他文字')
  p.locator('#importDialog .close').click()
  assert '+1 最大生命' in p.inner_text('#gear')
  paste('魔法','+1% 火焰抗性')
  p.click('#plan')
  groups=['普通前綴','普通後綴','符文前綴','符文後綴','褻瀆前綴','血鍛後綴','鑲嵌物']
  assert p.locator('#family optgroup').evaluate_all('(groups)=>groups.map(g=>g.label)')==groups
  headings=lambda:p.locator('.search-options h3').all_inner_texts()
  p.fill('#findGoal','移動')
  assert p.locator('.search-options [role=option]').all_inner_texts()[:3]==['【普通前綴】移動速度','【符文前綴 · 複合】時空術師 · 增加#%移動速度＋減少#%你身上的減益效果緩速程度（需鑲 烏特雷的星空）','【符文前綴】時空術師 · 衝刺移動速度（需鑲 烏特雷的星空）']
  p.press('#findGoal','Enter')
  assert p.locator('#family option:checked').inner_text()=='【普通前綴】移動速度'
  p.fill('#findGoal','火焰 抗性')
  assert headings()==['普通後綴','鑲嵌物'] and p.locator('.search-options [role=option]').all_inner_texts()[0]=='【普通後綴】火焰抗性'
  # 打法略有不同時也能找到。
  p.fill('#findGoal','冷卻回覆')
  assert '【符文後綴】時空術師 · 冷卻時間恢復率（需鑲 烏特雷的星空）' in p.locator('.search-options [role=option]').all_inner_texts()
  p.fill('#findGoal','褻瀆')
  assert headings()==['褻瀆前綴']
  p.fill('#findGoal','血鍛')
  assert headings()==['血鍛後綴']
  p.fill('#findGoal','nonexistent-affix')
  assert '查無符合' in p.inner_text('.search-options')
  p.fill('#findGoal','')
  assert headings()==groups
  p.press('#findGoal','Escape')
  assert p.locator('#family optgroup').evaluate_all('(groups)=>groups.map(g=>g.label)')==groups and p.locator('#add').is_enabled()
  goal()
  execute=p.locator('#guideSteps button[data-step]').filter(has_text='低階肉體精髓').first
  execute.evaluate('(el)=>{const panel=el.closest(".guide-branch-body");if(panel&&panel.hidden)panel.previousElementSibling.click()}')
  execute.click()
  assert '工藝' in p.inner_text('#gear')
  p.click('#undo')
  paste('魔法','+1% 冰冷抗性')
  p.click('#routePlan')
  assert p.inner_text('#plannerTitle')=='路線規劃' and p.locator('#work').is_hidden()
  assert p.locator('#preference').is_hidden() and p.locator('#budgetFields').is_hidden()
  assert p.locator('#units button.active').inner_text()=='D'
  for affix in ['【普通前綴】最大生命','【普通後綴】火焰抗性']:
   p.select_option('#family',label=affix)
   p.fill('#min','1')
   p.click('#add')
  p.click('#calc')
  p.wait_for_function("()=>!plannerJob", timeout=60000)
  assert p.locator('#routeSteps .route-step').count()>=2
  assert '起始裝備' in p.inner_text('#routeSteps') and '代表達標裝備' in p.inner_text('#routeSteps')
  assert p.locator('#routeSteps .route-material').count()>=2
  assert '預算內達標率' not in p.inner_text('#routeSteps') and '失敗處理' in p.inner_text('#routeSteps')
  assert '預估通貨總用量' in p.inner_text('#routeSteps')
  assert not p.locator('#routeSteps details.planner-notes').evaluate('(el) => el.open')
  assert all('顆' not in card for card in p.locator('.route-choice').all_inner_texts())
  assert p.evaluate("routeMaterial('崇高石').includes('1 D/顆')")
  assert not p.evaluate("routeMaterial('左旋提升之兆').includes('D/顆')")
  assert p.evaluate('routeQuantities([{p:.5},{p:.5}], 0).steps.map(s=>s.attempts)')==[4,2]
  assert p.evaluate('routeQuantities([{p:.5,recovery:1},{p:.5,recovery:1}], 0).steps.map(s=>s.attempts)')==[2,2]
  p.click('#calculateRouteBudget')
  p.wait_for_function("()=>!plannerJob", timeout=60000)
  assert 'P50' in p.inner_text('#routeBudgetResult') or '缺少行情' in p.inner_text('#routeBudgetResult')
  p.click('#repairRun')
  p.wait_for_function("()=>!plannerJob", timeout=60000)
  p.click('#calculateRepairBudget')
  p.wait_for_function("()=>!plannerJob", timeout=60000)
  stages=p.locator('#repairResults details').filter(has_text='逐步期望用量與通貨支出')
  stages.locator('summary').click()
  assert '每輪第 1 步' in stages.inner_text() and '通貨支出' in stages.inner_text()
  repair_budget=p.inner_text('#repairBudgetResult')
  assert all(label in repair_budget for label in ['P50','P90','P95','毛支出'])
  p.click('#openRouteSimulator')
  p.wait_for_function("()=>!plannerJob", timeout=60000)
  assert p.inner_text('#plannerTitle')=='步驟模擬' and p.locator('#guideSteps').is_visible()
  notes=p.locator('#guideSteps details.planner-notes')
  assert not notes.evaluate('(el) => el.open')
  notes.locator('summary').click()
  assert '混合工藝有限搜尋' in notes.inner_text()
  notes.locator('summary').click()
  assert not notes.evaluate('(el) => el.open')
  paste('稀有','+1 最大生命\n+1% 火焰抗性\n+1% 冰冷抗性\n+1 最大魔力')
  p.click('#restart button:last-child')
  p.check('#budgetEnabled')
  assert p.locator('#preference').is_visible() and p.locator('#budgetFields').is_visible()
  p.fill('#budget','7')
  assert not p.locator('#baseCost').evaluate('(el) => el.open')
  p.click('#baseCost summary')
  p.fill('#rebuild','3')
  goal()
  t=p.inner_text('#guideSteps')
  assert '17 D' in t and '43.75%' in t,t
  p.click('[data-lock="0"]')
  p.click('#calc')
  p.wait_for_function("()=>!plannerJob", timeout=60000)
  p.evaluate('Math.random=()=>0')
  execute=p.locator('#guideSteps button[data-step]').filter(has_text='破裂石').first
  execute.evaluate('(el)=>{const panel=el.closest(".guide-branch-body");if(panel&&panel.hidden)panel.previousElementSibling.click()}')
  execute.click()
  assert '破裂' in p.inner_text('#gear') and '已保留' in p.inner_text('#gear')
  p.click('#undo')
  assert '已保留' in p.inner_text('#gear')
  paste('稀有','+1 最大生命\n+1% 火焰抗性',40)
  p.select_option('#family',label='【普通前綴】移動速度')
  p.fill('#min','1')
  p.click('#add')
  p.click('#calc')
  p.wait_for_function("()=>!plannerJob", timeout=60000)
  selectors=p.locator('#guideSteps .card select')
  assert selectors.count()==2
  for select in selectors.all():select.select_option('0')
  p.get_by_role('button',name='重鑄 2 條',exact=False).click()
  assert p.inner_text('#gear').count('破裂')>=2
  p.click('#undo')
  paste('稀有','+1 最大生命\n+1% 火焰抗性')
  p.select_option('#family',label='【血鍛後綴】賦予技能：分解（需 艾爾德拉的血瓶）')
  p.fill('#min','1')
  p.click('#add')
  assert p.locator('#goals .goal-side').inner_text()=='後綴'
  p.click('#calc')
  p.wait_for_function("()=>!plannerJob", timeout=60000)
  execute=p.locator('#guideSteps button[data-step]').filter(has_text='模擬標記並重鑄').first
  execute.evaluate('(el)=>{const panel=el.closest(".guide-branch-body");if(panel&&panel.hidden)panel.previousElementSibling.click()}')
  execute.click()
  assert '賦予技能：分解' in p.inner_text('#gear') and '破裂' in p.inner_text('#gear')
  if Path('web/data.js').exists():
   shutil.copyfile('web/data.js',root/'data.js')
   p.reload()
   p.evaluate("""()=>{
    let i={...create('鐵鍛脛甲',82),rarity:2}
    for(let n=0;n<3;n++)i=roll(i,3,outcomes(i,3).filter(o=>o.f.side==='suffix'),()=>0)
    loadItem(i)
   }""")
   p.click('[data-material="不死皮革"]')
   for n in range(3):
    p.locator('#gear [data-mark]').first.click()
    p.click('#apply')
    assert p.locator('#gear .marked').count()==n+1
    assert p.locator('#reforgeBench').inner_text()==f'重鑄台（{n+1} 個標記）'
   assert p.evaluate('()=>log.flat().length')==3
   p.click('#reforgeBench')
   assert p.inner_text('#gear').count('破裂')==3
   assert p.evaluate('()=>log.flat().length')==3
   p.click('#undo')
   assert p.locator('#gear .marked').count()==3
   for n in range(3):p.click('#undo')
   assert p.locator('#gear .marked').count()==0
   p.evaluate("""()=>{
    let i={...create(Object.keys(equipmentCatalog.Rings.bases)[0],82),rarity:2}
    for(let n=0;n<3;n++)i=roll(i,3,outcomes(i,3).filter(o=>o.f.side==='suffix'),()=>0)
    loadItem(i)
   }""")
   for material in ['永恆金錠','永恆金錠','瑞瑟瓦的血瓶']:
    p.click('[data-material="'+material+'"]')
    p.locator('#gear [data-mark]').first.click();p.click('#apply')
   assert p.locator('#gear .marked').count()==3 and '鮮血標記' in p.inner_text('#gear')
   p.click('#reforgeBench')
   assert p.evaluate('()=>current().mods.filter(m=>m.fractured).length')==3
   assert p.evaluate('()=>log.flat().length')==3
   p.evaluate("()=>loadItem({...create('鐵鍛脛甲',82),rarity:2})")
   p.click('[data-material="保存良好的肋骨"]')
   p.locator('#pickList button:enabled').filter(has_text='保存良好的肋骨').first.click()
   assert p.evaluate('()=>selection.items.length')==1
   p.click('[data-section="omen"]')
   p.locator('#pickList button:enabled').filter(has_text='左旋死靈術之兆').first.click()
   assert p.evaluate('()=>selection.items.length')==2
   p.click('#apply')
   p.locator('#offers button').first.click()
   assert '褻瀆' in p.inner_text('#gear')
   p.evaluate("()=>loadItem(create('不朽恨意',82))")
   p.click('[data-material="保存良好的顱骨"]')
   p.locator('#pickList button:enabled').filter(has_text='保存良好的顱骨').first.click()
   p.evaluate('Math.random=()=>.75')
   p.click('#apply')
   assert '褻瀆' in p.inner_text('#gear') and p.evaluate('()=>current().historic.length')==1
   p.click('[data-material="保存良好的顱骨"]')
   p.locator('#pickList button:enabled').filter(has_text='保存良好的顱骨').first.click()
   p.evaluate('Math.random=()=>0')
   p.click('#apply')
   assert '珠寶已被摧毀' in p.inner_text('#gear')
   p.click('#undo')
   assert p.evaluate('()=>current().historic.length')==1
   p.evaluate("()=>loadItem(create('鐵鍛脛甲',82))")
   p.select_option('#baseSockets','1')
   p.click('#startBase')
   assert '插槽：S' in p.inner_text('#gear')
   p.click('#paste')
   p.fill('#importText','Rarity: MAGIC\nDragonscale Boots\nItem Level: 75\nLevelReq: 75\nImplicits: 0\n+153 to maximum Life')
   p.click('#importConfirm')
   assert not p.locator('#importDialog').is_visible()
   assert '龍鱗長靴' in p.inner_text('#gear') and '+153 最大生命' in p.inner_text('#gear')
   assert p.locator('#tools button[data-action="1"]').is_enabled()
   p.click('#paste')
   p.fill('#importText','Rarity: MAGIC\nDrakeskin Boots\nItem Level: 81\nSockets: S\nLevelReq: 80\nImplicits: 0\n+145 to maximum Life\n+39% to Lightning Resistance')
   p.click('#importConfirm')
   assert '龍膚長靴' in p.inner_text('#gear') and '插槽：S' in p.inner_text('#gear')
   assert '未分類' not in p.inner_text('#gear') and '暫停試算' not in p.inner_text('#gear')
   assert p.locator('#gear .prefix em').inner_text()=='P1 [140–159]'
   assert p.locator('#gear .suffix em').inner_text()=='S2 [36–40]'
   assert '階級尚未' not in p.inner_text('#gear')
   assert p.locator('#tools button[data-action="2"]').is_enabled()
   p.click('#paste')
   p.fill('#importText','Rarity: MAGIC\nBulwark Greaves\nItem Level: 71\nLevelReq: 65\nImplicits: 0\n+159 to maximum Life\n+38% to Lightning Resistance')
   p.click('#importConfirm')
   assert '+159 最大生命' in p.inner_text('#gear') and '+38% 閃電抗性' in p.inner_text('#gear')
   p.click('#saveBookmark')
   assert p.locator('#saveBookmarkDialog').is_visible()
   assert p.locator('#bookmarkSlot').input_value()=='鞋子'
   p.fill('#bookmarkName','測試鞋')
   p.fill('#saveFolderName','閃電流派')
   p.click('#addSaveFolder')
   assert p.locator('#bookmarkFolder option:checked').inner_text()=='閃電流派'
   p.click('#confirmBookmark')
   assert not p.locator('#saveBookmarkDialog').is_visible()
   p.click('#browseBookmarks')
   assert p.get_by_text('閃電流派',exact=False).first.is_visible()
   assert p.locator('#bookmarkContents .bookmark-slot summary').all_inner_texts()[:4]==['頭部\u30000','胸甲\u30000','手套\u30000','鞋子\u30001']
   assert '測試鞋' in p.inner_text('#bookmarkContents')
   p.locator('#bookmarkDialog .close').click()
   p.reload()
   p.click('#browseBookmarks')
   p.locator('#bookmarkFolders button').filter(has_text='閃電流派').click()
   p.locator('#bookmarkContents .bookmark-load').filter(has_text='測試鞋').click()
   assert not p.locator('#bookmarkDialog').is_visible()
   assert '壁壘脛甲' in p.inner_text('#gear') and '+159 最大生命' in p.inner_text('#gear') and '+38% 閃電抗性' in p.inner_text('#gear')
  fire=42 if Path('web/data.js').exists() else 1
  life=150 if Path('web/data.js').exists() else 1
  paste('稀有',f'+{fire}% 火焰抗性')
  assert not p.evaluate('()=>current().block'),p.inner_text('#gear')
  p.click('#routePlan')
  p.uncheck('#budgetEnabled')
  p.select_option('#family',label='【普通前綴】最大生命')
  p.fill('#min','1')
  p.click('#add')
  p.click('#combat')
  p.fill('#craftPlanName','實戰鞋子')
  p.fill('#craftPlanBasePaid','2.5')
  p.click('#craftPlanCreate')
  p.click('#craftPlanImport')
  p.fill('#importText',f'稀有度: 稀有\n鐵鍛脛甲\n--------\n物品等級: 82\n--------\n+{fire}% 火焰抗性\n+{life} 最大生命')
  p.click('#importConfirm')
  assert '新增' in p.inner_text('#craftResultDiff') and '最大生命' in p.inner_text('#craftResultDiff')
  assert '最大生命' not in p.inner_text('#combatItem')
  p.evaluate("()=>{document.querySelectorAll('#craftResultMaterials button').forEach(b=>b.click())}")
  p.select_option('#craftResultCurrency',label='崇高石')
  p.fill('#craftResultCount','2')
  p.click('#craftResultAdd')
  p.fill('#craftResultPaid','1.25')
  p.click('#craftResultSave')
  assert '同一件' in p.inner_text('#craftResultError')
  p.check('#craftResultSame')
  p.click('#craftResultSave')
  assert '3.75 D' in p.inner_text('#craftPlanTotals') and '崇高石 × 2' in p.inner_text('#craftPlanMaterials')
  p.reload()
  p.click('#combat')
  assert p.locator('#craftPlanList option:checked').inner_text()=='實戰鞋子'
  assert '3.75 D' in p.inner_text('#craftPlanTotals')
  p.click('#craftPlanLoad')
  assert '已符合目標' in p.inner_text('#routeSteps')
  p.click('#combat')
  p.click('#craftPlanUndo')
  assert '2.5 D' in p.inner_text('#craftPlanTotals') and not p.locator('#craftPlanHistory li').count()
  p.click('#routePlan')
  p.evaluate("""()=>{
    $('guide').checked=false;$('guide').dispatchEvent(new Event('change'))
    $('budgetEnabled').checked=true;$('budgetEnabled').dispatchEvent(new Event('change'))
    $('budget').value='321';$('budget').dispatchEvent(new Event('input'))
    $('units').children[1].click()
    $('preference').children[1].click()
    $('restart').children[1].click()
    $('grades').children[2].click()
  }""")
  p.reload()
  assert p.evaluate("()=>!$('guide').checked&&$('budgetEnabled').checked&&$('budget').value==='321'&&unit===1&&preference===1&&restart&&grade===2"),'preferences after reload'
  assert not remote_requests,remote_requests
  assert not errors,errors
  print('PASS Chromium: paste, prices, goals, essence, undo, fracture cost, locked fracture, multiple marks and blood reforge')
 finally:
  print(errors,p.inner_text('#status'))
  b.close()
