"""使用建置產生的 web/data.js，檢查 DPS、防禦與偽屬性目標的介面、各項規劃及重開還原。價格為測試用假設。"""
from playwright.sync_api import sync_playwright
import functools,http.server,json,os,shutil,threading
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory='web'))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE') or shutil.which('chromium'))
 p=b.new_page(viewport={'width':1360,'height':1400},device_scale_factor=float(os.environ.get('SCALE','1')))
 p.set_default_timeout(20000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.route('**/*',lambda r:r.continue_() if '127.0.0.1' in r.request.url else r.abort())
 p.goto('http://127.0.0.1:%d/index.html'%server.server_port)
 quotes=json.load(open('tests/recovery-prices.json',encoding='utf-8'))['prices']
 def shot(name):
  if os.environ.get('SHOT'): p.screenshot(path=os.environ['SHOT']+'-'+name+'.png')
 def load(item):
  p.evaluate("""([source,quotes])=>{names.forEach((n,k)=>{if(quotes[n]>0)prices[k]=quotes[n]});prices[6]=quotes['神聖石']||792;loadItem(eval(source));render()}""",[item,quotes])
 def wait(selector):
  p.wait_for_function("s=>!plannerJob&&document.querySelector(s)?.textContent.trim()",arg=selector,timeout=90000)
  return p.inner_text(selector)
 def goal(stat,value):
  p.evaluate("tab('targets')") if p.locator('#targets').is_hidden() else None
  p.select_option('#statGoal',stat);p.fill('#statMin',str(value));p.click('#addStatGoal')
 # 武器列出支援的偽屬性與三種 DPS；沒有支援項目的裝備不顯示。
 load("create('短弓',82)")
 p.evaluate("$('targets').hidden=false")
 assert p.locator('#statGoal option').all_inner_texts()==['總敏捷','全能力（三種相加）','總 DPS','物理 DPS','元素 DPS']
 p.select_option('#statGoal','pdps')
 assert '物理 DPS 13.1' in p.inner_text('#statNow'),p.inner_text('#statNow')
 load("create(BASES.Life_Flasks[0],82)")
 assert p.locator('#statGoalBox').is_hidden()
 # 戒指：即時搜尋後加入總元素抗性，計入複合詞、固定詞綴與單詞，並可和單條詞綴合用。
 load("parse('物品種類: 戒指\\n稀有度: 稀有\\n測試\\n金環\\n--------\\n物品等級: 82\\n--------\\n+9%全元素抗性 (固定)\\n--------\\n+100 最大生命\\n+30% 火焰抗性')")
 p.evaluate("$('targets').hidden=false")
 box=p.get_by_role('combobox',name='搜尋偽屬性')
 box.click();shot('menu');box.fill('元素')
 rows=p.locator('.search-options [role=option]').all_inner_texts()
 assert set(rows)=={'總元素抗性','總抗性（元素與混沌）','全元素抗性（三種取最低）','元素抗性種類數'},rows
 p.locator('.search-options [role=option]',has_text='總元素抗性').click()
 assert '目前 總元素抗性 57%' in p.inner_text('#statNow'),p.inner_text('#statNow')
 assert p.inner_text('#addStatGoal')=='＋ 新增偽屬性'
 p.fill('#statMin','80');p.click('#addStatGoal');assert '○ 總元素抗性 ≥ 80' in p.inner_text('#goals')
 p.evaluate("(()=>{const f=naturalFamilies(current()).find(f=>f.id==='IncreasedLife');goals.push({key:f.key,title:f.title,side:f.side,min:0,tier:3});need=2;render()})()")
 shot('pseudo')
 p.evaluate("tab('route')")
 # 起始裝備在頁面最上方，計算前後都在。
 top=lambda:p.locator('#routeItem .gear-title').inner_text()=='起始裝備' and '金環' in p.inner_text('#routeItem') and p.locator('#routeItem').bounding_box()['y']<p.locator('#budgetPanel').bounding_box()['y']<p.locator('#calc').bounding_box()['y']<p.locator('#routeSteps').bounding_box()['y']
 assert top() and p.locator('#routeSteps .route-item').count()==0;shot('top')
 p.click('#calc');result=wait('#routeSteps');assert top();assert '保證 總元素抗性' in result,result[:500]
 p.evaluate("saveSession()");p.reload()
 assert p.evaluate("goals.map(g=>g.stat||g.key.split('|')[0])")==['elemental','IncreasedLife']
 # 防具目標換成詞綴組合後規劃，並說明成本偏高估。
 load("create('鐵鍛脛甲',82)")
 p.evaluate("$('targets').hidden=false")
 goal('armour',250);shot('goal')
 assert '○ 護甲 ≥ 250' in p.inner_text('#goals'),p.inner_text('#goals')
 p.evaluate("restart=true;tab('route')");p.locator('#restart button').nth(1).click()
 p.locator('#baseCost summary').click();p.fill('#rebuild','0.01')
 p.click('#calc');result=wait('#routeSteps')
 assert '以詞綴組合規劃' in result and '保證 護甲' in result and '期望總成本' in result,result[:600]
 shot('route')
 # 路線最後的裝備以最低數值計算仍達標。
 assert p.evaluate("routeCandidates.every(r=>/保證 護甲 (\\d+)/.exec(r.combo)[1]>=250)")
 p.click('#repairRun');result=wait('#repairResults')
 assert '以詞綴組合規劃' in result,result[:400]
 # 步驟模擬使用同一種組合。
 p.evaluate("tab('steps')");assert p.locator('#routeItem').is_hidden();p.click('#calc');result=wait('#guideSteps')
 assert '以詞綴組合規劃' in result,result[:400]
 # 購買與換購比較。成品以實際總值判斷，不限組合。
 p.evaluate("""()=>{
  const f=id=>naturalFamilies(current()).find(f=>f.id===id),mod=(id,value)=>({id,key:f(id).key,side:'prefix',tier:1,value,values:[value],text:f(id).title+value,fractured:false})
  addListings([['甲',3],['乙',4],['丙',5]].map(([seller,amount],n)=>({item:{...current(),rarity:2,mods:[mod('BaseLocalDefences',180+n),mod('DefencesPercent',95)]},amount,currency:'神聖石',seller,listedAt:Date.now(),source:'測試'})))
  tab('route')
 }""")
 p.click('#dealRun');result=wait('#dealResults')
 assert '成品售價　估計 3 D' in result and '以詞綴組合規劃' in result,result[:600]
 p.click('#swapRun');result=wait('#swapResults')
 assert '以詞綴組合規劃' in result and '成品' in result,result[:600]
 shot('swap')
 # 達不到的目標說明上限。
 p.evaluate("goals=[statGoal('armour',5000)];need=1;render();tab('route')")
 p.click('#calc');result=wait('#routeSteps');assert '找不到保證達標的組合' in result,result[:300]
 p.evaluate("tab('steps')");p.click('#calc');assert '找不到保證達標的組合' in wait('#guideSteps')
 # 達標判定與重開還原。
 p.evaluate("goals=[statGoal('armour',50)];need=1;render();saveSession()")
 assert '✓ 護甲 ≥ 50' in p.inner_text('#goals')
 p.evaluate("tab('steps')");p.click('#calc');assert '已達標' in wait('#guideSteps')
 p.reload()
 assert p.evaluate("goals.map(g=>[g.stat,g.min]).flat()")==['armour',50]
 assert not errors,errors
 b.close()
print('PASS stat goals in targets, routes, steps, repair, purchases, swaps and session restore')
