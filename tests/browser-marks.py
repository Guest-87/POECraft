"""缺價提示與「不使用缺價通貨計算」，以及指定換掉一條詞綴的血瓶，在實戰與路線規劃都可用。價格為測試用假設。"""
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
 p.evaluate("quotes=>{names.forEach((n,k)=>{prices[k]=n==='科馬凱的血瓶'?null:quotes[n]>0?quotes[n]:300});prices[6]=quotes['神聖石']||792}",fixture['prices'])
 # 三條後綴佔滿長杖，血鍛目標仍要能以血瓶指定換掉其中一條。
 staff='稀有度: 稀有\n焰杖\n灰燼長杖\n--------\n物品等級: 82\n--------\n每個被擊殺的敵人，獲得43生命\n增加63%魔力回復率\n每個被擊殺的敵人，獲得45魔力'
 paste=lambda raw:p.evaluate("""text=>{const d=new DataTransfer();d.setData('text/plain',text);document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))}""",raw)
 p.click('#combat')
 def blood(raw):
  p.evaluate("$('combatNew').click()");paste(raw);p.evaluate("goals=[];need=1;render()")
  p.select_option('#family',label='【血鍛後綴】消耗點燃時，觸發元素解放（需 科馬凱的血瓶）');p.click('#add');p.click('#craftPlanCreate')
 blood(staff);p.wait_for_selector('[data-missing-price]',timeout=100000)
 assert p.locator('[data-missing-price]').count()==1 and '科馬凱的血瓶' in p.inner_text('.missing-price')
 assert '指定換掉這一條' not in p.inner_text('.missing-price') and '科馬凱的血瓶' in p.inner_text('.combat-keep')
 p.click('[data-skip-prices]');p.wait_for_function("()=>document.querySelector('#combatNext')?.textContent==='無法計算下一步'")
 assert '科馬凱的血瓶' in p.inner_text('#combatAdvice')
 p.locator('.missing-price summary').click();p.fill('[data-missing-price]','2');p.click('[data-apply-prices]')
 p.wait_for_function("()=>document.querySelector('#combatNext')?.textContent==='下一步：科馬凱的血瓶'",timeout=100000)
 assert p.evaluate("prices[names.indexOf('科馬凱的血瓶')]===2*prices[6]&&manualPrices.has('科馬凱的血瓶')")
 assert '施加標記' in p.inner_text('#combatAdvice') and '永久破裂' in p.inner_text('#combatAdvice')
 if os.environ.get('SHOT'): p.screenshot(path=os.environ['SHOT']+'-blood.png')
 # 已有破裂詞綴時不能再標記，要說明這個原因。
 blood(staff.replace('每個被擊殺的敵人，獲得43生命\n增加63%魔力回復率\n每個被擊殺的敵人，獲得45魔力','{ 已破裂 後綴詞綴 }\n增加63%魔力回復率\n{ 後綴詞綴 }\n每個被擊殺的敵人，獲得45魔力'))
 p.wait_for_selector('#combatNext',timeout=100000)
 assert '不能再施加標記' in p.inner_text('#combatAdvice'),p.inner_text('#combatAdvice')
 p.click('#routePlan')
 # 路線規劃同樣先問缺價：不使用時說明無法計算，填價後找到血瓶。
 p.evaluate("""raw=>{skipUnpriced=false;manualPrices.delete('科馬凱的血瓶');prices[names.indexOf('科馬凱的血瓶')]=null
  loadItem(parse(raw));const f=goalFamilies(current()).find(f=>f.key.startsWith('blood|')&&f.title.includes('元素解放'))
  goals=[{key:f.key,title:f.title,side:f.side,tier:0,min:0}];need=1;render()}""",staff)
 p.click('#repairRun');p.wait_for_selector('#planner [data-skip-prices]',timeout=100000)
 assert p.locator('#planner [data-missing-price=科馬凱的血瓶]').count()==1
 p.click('#planner [data-skip-prices]');p.wait_for_function("()=>!plannerJob&&document.querySelector('#planner').textContent.includes('無法計算')",timeout=100000)
 p.locator('#planner .missing-price summary').click();p.fill('#planner [data-missing-price=科馬凱的血瓶]','2');p.click('#planner [data-apply-prices]')
 p.wait_for_function("()=>!plannerJob&&!document.querySelector('#planner').textContent.includes('無法計算')&&/血瓶/.test(document.querySelector('#planner').innerText)",timeout=100000)
 if os.environ.get('SHOT'): p.screenshot(path=os.environ['SHOT']+'-route.png')
 assert not errors,errors
 b.close()
print('PASS missing prices, skip, fill in, blood vial and fractured reason in combat and route')
