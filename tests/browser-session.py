"""檢查底材價提示、操作次數上限，以及重開後還原裝備、步驟、目標與價格。價格為測試用假設。"""
from playwright.sync_api import sync_playwright
import functools,http.server,json,os,shutil,threading
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory='web'))
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%d/index.html'%server.server_port
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE') or shutil.which('chromium'))
 context=b.new_context(viewport={'width':1360,'height':1200},device_scale_factor=float(os.environ.get('SCALE','1')))
 # 以假的 WebView2 橋接檢查行情更新，不連線。
 context.add_init_script("""window.chrome={...window.chrome,webview:{sent:[],listeners:[],postMessage(m){this.sent.push(m)},addEventListener(k,f){this.listeners.push(f)}}}""")
 context.route('**/*',lambda r:r.continue_() if '127.0.0.1' in r.request.url else r.abort())
 errors=[]
 def open_page():
  page=context.new_page();page.set_default_timeout(15000);page.on('pageerror',lambda e:errors.append(str(e)));page.goto(url);return page
 p=open_page()
 quotes=json.load(open('tests/recovery-prices.json',encoding='utf-8'))['prices']
 p.evaluate("""quotes=>{
  names.forEach((n,k)=>{if(k!==3&&quotes[n]>0)setMarketQuote(n,k,quotes[n])});setMarketQuote('神聖石',6,792)
  loadItem(create('鐵鍛脛甲',82))
  for(const id of ['IncreasedLife','MovementVelocity','ColdResistance']){
   const f=allFamilies(current()).find(f=>f.id===id);goals.push({key:f.key,title:f.title,side:f.side,tier:1,min:0})
  }
  need=3;refreshPrices();tab('route')
 }""",quotes)
 def route():
  p.click('#calc');p.wait_for_function("()=>!plannerJob&&document.querySelector('#routeSteps').textContent",timeout=90000)
  return p.inner_text('#routeSteps')
 # 換底但沒有底材價：先詢問，不當成 0 元。
 p.locator('#restart button').nth(1).click()
 assert '請填寫換底費用' in route() and p.locator('.route-choice').count()==0
 if os.environ.get('SHOT'): p.screenshot(path=os.environ['SHOT']+'-ask.png')
 p.click('#routeSteps [data-ask-base]')
 assert p.evaluate("document.activeElement.id")=='swapBasePrice'
 # 確認免費時，過多次操作的路線不列入建議。
 p.fill('#rebuild','0');p.fill('#maxOperations','500')
 result=route()
 assert '超過上限 500 次' in result,result
 assert p.evaluate('routeCandidates.every(r=>r.usage.operations<=500)')
 p.fill('#maxOperations','2000');p.fill('#rebuild','0.05');result=route()
 assert p.locator('.route-choice').count()>0 and p.evaluate('routeCandidates.every(r=>r.usage.operations<=2000)')
 if os.environ.get('SHOT'): p.screenshot(path=os.environ['SHOT']+'-route.png')
 # 白底可沿用「白底價」。
 p.fill('#rebuild','');p.evaluate("$('swapBasePrice').value='0.07'")
 assert p.evaluate('planningContext().rebuildD')==0.07

 # 模擬兩步並保留、輸入手動價格後重開。
 p.click('#sim');p.click('#apply');p.click('#apply');p.locator('[data-lock="0"]').click()
 p.evaluate("()=>{$('config').showModal()}")
 p.fill('#price6','800');p.fill('#price5','33')
 p.evaluate("()=>{$('config').close();$('salePrice').value='12';$('salePrice').dispatchEvent(new Event('input',{bubbles:true}))}")
 state="JSON.stringify([historyItems,historyLocks.map((l,n)=>l.map(m=>historyItems[n].mods.indexOf(m))),log,goals,need,prices,locked.length,$('salePrice').value,$('swapBasePrice').value,[...manualPrices].sort()])"
 before=p.evaluate(state);p.wait_for_timeout(400);p.close()
 p=open_page()
 assert p.evaluate(state)==before,(before,p.evaluate(state))
 assert '已還原' in p.inner_text('#status') and '手動報價 2 項' in p.evaluate("$('source').textContent")
 assert p.evaluate('locked[0]===current().mods[0]'),'locks keep object identity'
 p.click('#undo');assert p.evaluate('log.length')==1 and p.evaluate('current().mods.length')==1
 # 更新行情不覆蓋手動報價，清除後才改用行情。
 assert p.evaluate("()=>{setMarketQuote('神聖石',6,900);setMarketQuote('蛻變石',0,.5);return [prices[6],prices[0]]}")==[800,.5]
 p.evaluate("$('clearManualPrices').click()")
 assert p.evaluate("()=>{setMarketQuote('神聖石',6,900);refreshPrices();return [prices[5],prices[6]]}")==[None,900]
 # 每次開啟都在背景更新一次，剛更新過也一樣。
 assert p.evaluate('chrome.webview.sent').count('rates')==1
 p.evaluate("()=>{quotesAt=Date.now()-5*36e5;savePrices()}");p.close();p=open_page()
 assert p.evaluate('chrome.webview.sent').count('rates')==1 and '正在背景更新' in p.evaluate("$('source').textContent")
 # 失敗時沿用上次價格並說明時間；手填價格與計算結果都保留。
 send=lambda kind,text:p.evaluate("([kind,text])=>chrome.webview.listeners.forEach(f=>f({data:kind+'\\n'+text}))",[kind,text])
 p.evaluate("()=>{setManualPrices([['無效石',77]]);$('guideSteps').textContent='計算結果'}")
 kept=p.evaluate('JSON.stringify(prices)')
 send('error','行情連線失敗，請手動輸入匯率')
 assert p.evaluate('JSON.stringify(prices)')==kept and '沿用上次價格' in p.inner_text('#status') and '5 小時前' in p.inner_text('#status')
 assert p.evaluate("$('fetch').disabled")==False
 # 背景更新完成不清除畫面上的計算結果。
 p.evaluate("fetchRates(true)");send('rates','');assert '沒有可用成交' in p.inner_text('#status')
 assert p.evaluate("$('guideSteps').textContent")=='計算結果'
 p.evaluate("()=>{quietPrices=true;prices[0]=.7;refreshPrices(quietPrices)}")
 assert p.evaluate("$('guideSteps').textContent")=='計算結果' and p.evaluate("prices[names.indexOf('無效石')]")==77
 # 過長紀錄合併最早步驟，通貨總量不變。
 assert p.evaluate("()=>{const r=compactHistory([0,1,2,3,4],[[],[],[],[],[]],[['a'],['b'],['c'],['d']],2);return JSON.stringify([r.items,r.steps,r.locks.length])}")=='[[0,3,4],[["a","b","c"],["d"]],3]'
 # 已移除的悉妮蔻拉的髮絲：舊工作仍能開啟並保留花費，但沒有按鈕、價格欄與下一步預覽。
 p.close();p=context.new_page();p.goto(url+'?x')
 p.evaluate("""()=>{sessionReady=false;const item={...create('鐵鍛脛甲',82),rarity:0},name='悉妮蔻拉的髮絲'
  localStorage.setItem(SESSION_STORAGE,JSON.stringify({version:1,items:[item,{...item,foresee:7}],locks:[[],[]],steps:[[name]],goals:[],need:1,fields:{}}))
  localStorage.setItem(PRICE_STORAGE,JSON.stringify({version:1,rows:{[name]:{price:1584,title:'上次行情'},'神聖石':{price:792,title:'上次行情'}}}))}""")
 p.close();p=open_page()
 assert '已還原' in p.inner_text('#status') and '悉妮蔻拉的髮絲' in p.locator('#currencyUsage').inner_html(),p.inner_text('#status')
 assert p.evaluate("priceOf(Object.fromEntries(names.map((n,k)=>[n,prices[k]])),'悉妮蔻拉的髮絲')")==1584
 assert p.locator('#tools [data-material=悉妮蔻拉的髮絲]').count()==0 and '預覽' not in p.inner_text('#tools')
 p.locator('#tools button[data-action]:not([disabled])').first.click();assert p.locator('#foresight').count()==0
 p.click('#apply');assert p.evaluate('log.length')==2;p.click('#undo');p.click('#undo');assert p.evaluate('log.length')==0
 p.evaluate("$('config').showModal()");row=p.locator('#prices label',has_text='悉妮蔻拉的髮絲');assert not row.is_visible()
 p.evaluate("()=>{$('priceFind').value='髮絲';filterPrices()}");assert not row.is_visible() and p.locator('#priceNone').is_visible()
 p.evaluate("()=>{$('priceFind').value='';filterPrices()}");assert not row.is_visible()
 # 損壞資料不得阻擋啟動。
 p.close();p=context.new_page();p.goto(url+'?x');p.evaluate("()=>{sessionReady=false;localStorage.setItem(SESSION_STORAGE,'{\"version\":1,\"items\":[{}]}');localStorage.setItem(PRICE_STORAGE,'x')}");p.close()
 p=open_page()
 assert '無法還原' in p.inner_text('#status') and p.evaluate('current().base')=='鐵鍛脛甲'
 assert not errors,errors
 b.close()
print('PASS base price prompt, operation limit, restored item, steps, goals, prices and damaged data')
