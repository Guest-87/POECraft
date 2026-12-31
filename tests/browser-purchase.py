"""使用建置產生的 web/data.js，檢查購買方式比較、做裝盈虧及實際售出紀錄。價格為測試用假設。"""
from playwright.sync_api import sync_playwright
import functools,http.server,json,os,shutil,threading
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory='web'))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE') or shutil.which('chromium'))
 p=b.new_page(viewport={'width':1360,'height':1500},device_scale_factor=float(os.environ.get('SCALE','1')))
 p.set_default_timeout(15000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.route('**/*',lambda r:r.continue_() if '127.0.0.1' in r.request.url else r.abort())
 p.goto('http://127.0.0.1:%d/index.html'%server.server_port)
 fixture=json.load(open('tests/recovery-prices.json',encoding='utf-8'))
 def text(mods,note='',rarity='稀有'): return '稀有度: '+rarity+'\n'+('測試\n' if rarity=='稀有' else '')+'鐵鍛脛甲\n--------\n物品等級: 82\n'+('--------\n'+mods if mods else '')+(('\n--------\n註記: ~price '+note+' divine') if note else '')
 p.evaluate("""([raw,quotes])=>{
  names.forEach((n,k)=>{if(quotes[n]>0)prices[k]=quotes[n]});prices[6]=quotes['神聖石']||792
  loadItem(parse(raw))
  for(const [id,min] of [['IncreasedLife',140],['MovementVelocity',35]]){
   const f=allFamilies(current()).find(f=>f.id===id)
   goals.push({key:f.key,title:f.title,side:f.side,tier:1,min})
  }
  need=2;render();tab('route')
 }""",[text('+150 最大生命\n+20% 火焰抗性\n+20% 冰冷抗性'),fixture['prices']])
 def deal():
  p.click('#dealRun');p.wait_for_function("()=>!plannerJob&&document.querySelector('#dealVerdict')",timeout=110000)
  return p.inner_text('#dealResults')
 result=deal()
 assert '沒有可比較的取得方式' in result and result.count('價格未知')==4,result
 finished='+150 最大生命\n增加 35% 移動速度'
 fractured='{ 已破裂 前綴詞綴 }\n+150 最大生命\n{ 後綴詞綴 }\n+20% 火焰抗性\n{ 後綴詞綴 }\n+20% 冰冷抗性'
 listings=[text(finished,'20')+'\n賣家: 甲',text(finished,'22')+'\n賣家: 乙',text(fractured,'1.5'),text('','0.05','普通')]
 p.locator('#swapPanel summary').first.click();p.click('#marketOpen')
 p.fill('#marketText','\n'.join(listings));p.click('#marketAdd')
 assert p.inner_text('#marketError')=='',p.inner_text('#marketError')
 assert p.locator('#marketList li').count()==4
 p.locator('#marketDialog .close').click()
 result=deal()
 kinds=p.eval_on_selector_all('.deal-source','rows=>rows.map(r=>r.dataset.kind)')
 assert kinds==['white','fractured','finished'],kinds
 # 成品只有兩位賣家，不足以估價，盈虧維持未知，但回本價仍可計算。
 assert '樣本不足' in result and '售價未知' in result and '回本價' in result,result
 assert '沒有可用掛單，價格未知' in result
 assert '實際支出超過直接購買成品的機率' in result
 # 填入售價後立即更新，不必重跑搜尋。
 p.locator('#baseCost summary').click();p.fill('#salePrice','30')
 result=p.inner_text('#dealResults')
 assert '手動輸入 30 D' in result and '售出後期望獲利' in result and '售價未知' not in result,result
 assert p.evaluate('plannerJob')is None
 if os.environ.get('SHOT'): p.locator('#dealResults').screenshot(path=os.environ['SHOT']+'-deal.png')
 p.fill('#salePrice','0.01')
 assert '售出後期望虧損' in p.inner_text('#dealResults')
 # 目前裝備的補救方案同樣顯示盈虧，並計入既有投入。
 p.fill('#originalCost','2');p.fill('#priorCost','1');p.fill('#salePrice','30')
 assert p.inner_text('#dealResults')==''
 p.locator('#restart button').nth(1).click();p.fill('#rebuild','1')
 p.click('#repairRun');p.wait_for_selector('#calculateRepairBudget',timeout=110000)
 p.click('#calculateRepairBudget');p.wait_for_function("()=>!plannerJob&&document.querySelector('#repairProfitResult .route-overall')",timeout=60000)
 profit=p.inner_text('#repairProfitResult')
 assert '既有投入 3 D' in profit and '虧損機率' in profit and '手動輸入 30 D' in profit,profit
 before=profit;p.fill('#salePrice','3')
 profit=p.inner_text('#repairProfitResult')
 assert profit!=before and '100.00%' in profit,profit
 if os.environ.get('SHOT'): p.locator('#repairPanel').screenshot(path=os.environ['SHOT']+'-repair.png')
 # 實際售出後鎖定紀錄，取消後可繼續入帳。
 p.click('#craftJournalOpen');p.locator('#craftJournal details summary').last.click()
 p.fill('#craftPlanBasePaid','2');p.click('#craftPlanCreate')
 assert '目前回本價 2 D' in p.inner_text('#craftPlanProfit')
 p.click('#craftPlanSell');assert '淨收入' in p.inner_text('#craftPlanError')
 p.fill('#craftPlanSalePrice','1.5');p.click('#craftPlanSell')
 assert '盈虧 -0.5 D' in p.inner_text('#craftPlanProfit') and '-25.00%' in p.inner_text('#craftPlanProfit'),p.inner_text('#craftPlanProfit')
 assert '實際虧損比例 1 / 1' in p.inner_text('#craftPlanSummary')
 assert p.locator('#craftPlanImport').is_disabled()
 if os.environ.get('SHOT'): p.locator('#craftJournal').screenshot(path=os.environ['SHOT']+'-journal.png')
 p.click('#craftPlanUnsell')
 assert p.locator('#craftPlanImport').is_enabled() and p.inner_text('#craftPlanSummary')==''
 assert not errors,errors
 b.close()
print('PASS purchase comparison, unknown prices, instant repricing, repair profit and recorded sales')
