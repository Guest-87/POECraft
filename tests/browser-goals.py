"""選到需要特殊工藝的目標時，實戰與路線規劃都列出那個工藝；複合詞、汙染附魔與衝突說明。價格為測試用假設。"""
from playwright.sync_api import sync_playwright
import functools,http.server,json,os,shutil,threading
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory='web'))
threading.Thread(target=server.serve_forever,daemon=True).start()
fixture=json.load(open('tests/recovery-prices.json',encoding='utf-8'))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE') or shutil.which('chromium'))
 p=b.new_page(viewport={'width':1360,'height':1100},device_scale_factor=float(os.environ.get('SCALE','1')))
 p.set_default_timeout(15000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.route('**/*',lambda r:r.continue_() if '127.0.0.1' in r.request.url else r.abort())
 url='http://127.0.0.1:%d/index.html'%server.server_port
 def setup():
  p.goto(url)
 setup()
 shot=lambda name:os.environ.get('SHOT') and p.screenshot(path=os.environ['SHOT']+'-'+name+'.png',full_page=True)
 p.evaluate("quotes=>{names.forEach((n,k)=>{prices[k]=quotes[n]>0?quotes[n]:300});prices[6]=792}",fixture['prices'])
 paste=lambda raw:p.evaluate("""text=>{const d=new DataTransfer();d.setData('text/plain',text);document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))}""",raw)
 boots='稀有度: 稀有\n測試\n鐵鍛脛甲\n--------\n物品等級: 82\n--------\n+20% 火焰抗性\n+20% 冰冷抗性'
 p.click('#combat');p.evaluate("$('combatNew').click()");paste(boots)
 # 複合詞自成一區，列出兩項屬性與各自範圍，用第二項也搜得到。
 p.fill('#findGoal','暈眩門檻');row=p.locator('.search-options [role=option]',has_text='【複合前綴】')
 assert row.inner_text()=='【複合前綴】增加#%護甲值＋暈眩門檻+#';row.click()
 assert '增加39～42%護甲值＋暈眩門檻+95～136' in p.locator('#tier option').all_inner_texts()[1]
 p.click('#add');assert p.evaluate('goals.length')==1 and '增加#%護甲值＋暈眩門檻+#' in p.inner_text('#goals')
 p.locator('#goals [data-del]').click()
 # 使用者的例子：鞋子選冷卻回復，沒有插槽。
 p.fill('#findGoal','冷卻回復');p.locator('.search-options [role=option]',has_text='冷卻時間恢復率').first.click();p.click('#add')
 assert '（需 巧匠石＋烏特雷的星空）' in p.inner_text('#goals')
 p.click('#craftPlanCreate');p.wait_for_selector('#combatNext',timeout=100000)
 text=p.inner_text('#combatAdvice')
 assert '這些目標需要的工藝' in text and '巧匠石' in text and '不能取下' in text,text
 assert p.evaluate("combatAdvice.result.repair.outline.some(x=>x.includes('烏特雷的星空'))")
 shot('goals-combat')
 # 必要的符文缺價時請使用者填價；選擇不使用就說明無法計算。
 p.evaluate("()=>{prices[names.indexOf('烏特雷的星空')]=null}");p.click('#combatRun');p.wait_for_selector('#combatAdvice [data-missing-price=烏特雷的星空]')
 assert p.locator('#combatAdvice [data-missing-price]').count()==1 and '一定要用到' in p.inner_text('#combatAdvice')
 p.click('#combatAdvice [data-skip-prices]');p.wait_for_function("()=>document.querySelector('#combatNext')?.textContent==='無法計算下一步'",timeout=100000)
 p.evaluate('()=>{skipUnpriced=false}');p.click('#combatRun');p.wait_for_selector('#combatAdvice [data-skip-prices]')
 p.fill('#combatAdvice [data-missing-price]','1');p.click('#combatAdvice [data-apply-prices]');p.wait_for_selector('#combatNext',timeout=100000)
 # 詞綴達標、只剩汙染時，下一步就是瓦爾寶珠。
 p.evaluate("()=>{const f=finishFamilies(current()).find(f=>f.finish==='enchant');$('combatNew').click();goals=[finishGoal(f)];need=1;render()}")
 p.click('#craftPlanCreate');p.wait_for_function("()=>/瓦爾寶珠/.test(document.querySelector('#combatNext')?.textContent)",timeout=60000)
 assert '重做' in p.inner_text('#combatAdvice')
 # 路線規劃：步驟依序為鑲嵌、詞綴、汙染；兩個符文搶同一插槽時指出衝突。
 p.click('#routePlan')
 p.evaluate("""raw=>{loadItem(parse(raw));const pick=f=>({key:f.key,title:f.title,side:f.side,tier:0,min:0})
  goals=[pick(goalFamilies(current()).find(f=>f.key==='chronomancy|ChronomancyCooldown')),finishGoal(finishFamilies(current()).find(f=>f.finish==='enchant'))];need=2;$('rebuild').value='1';render()}""",boots)
 p.click('#calc');p.wait_for_selector('.route-step',timeout=100000)
 steps=p.locator('.route-step h3').all_inner_texts()
 assert '烏特雷的星空' in steps[0] and steps[-1].startswith('汙染') and '這些目標需要的工藝' in p.inner_text('#routeSteps'),steps
 shot('goals-route')
 p.click('#repairRun');p.wait_for_function("()=>!plannerJob&&document.querySelector('#repairResults').textContent.includes('成功率')",timeout=100000)
 p.evaluate("()=>{goals[1]=finishGoal(finishFamilies(current()).find(f=>f.id==='Desert_Rune'));$('rebuild').value='1';render();$('rebuild').value='1'}")
 p.click('#calc');p.wait_for_function("()=>!plannerJob&&document.querySelector('#routeSteps').textContent.includes('都要佔插槽')",timeout=60000)
 # 關閉再開後仍保留收尾目標。
 p.evaluate('saveSession()');setup();assert p.evaluate("goals.map(g=>g.finish||'')")==['','socket']
 assert not errors,errors
 b.close()
print('PASS special crafts in combat and route, hybrid targets, required prices, corruption and socket conflicts')
