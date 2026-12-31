"""使用建置產生的 web/data.js，走完一次實戰：匯入、設定目標、查價、逐步重新匯入、比較、售出。價格與市集回應為測試用假設。"""
from playwright.sync_api import sync_playwright
import functools,http.server,json,os,shutil,threading
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory='web'))
threading.Thread(target=server.serve_forever,daemon=True).start()
fixture=json.load(open('tests/recovery-prices.json',encoding='utf-8'))
def text(mods,name='測試',note=''): return '稀有度: 稀有\n'+name+'\n鐵鍛脛甲\n--------\n物品等級: 82\n--------\n'+mods+(('\n--------\n註記: ~price '+note+' divine') if note else '')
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
  p.evaluate("""quotes=>{
   names.forEach((n,k)=>{if(quotes[n]>0)prices[k]=quotes[n]});prices[6]=quotes['神聖石']||792
   window.calls=[];marketQuery.available=true
   marketQuery.search=async options=>{
    calls.push({atLeast:options.atLeast,goals:options.goals.length,scope:options.scope})
    if(window.marketFail)throw new MarketQueryError('wait','限制',30)
    return {total:9,read:3,unread:0,unmapped:[],listings:parseListings(window.listings,{amount:0,currency:'神聖石',seller:''},Date.now())}
   }
  }""",fixture['prices'])
  half='+150 最大生命\n+20% 火焰抗性\n+20% 冰冷抗性'
  p.evaluate('text=>{window.listings=text}','\n'.join(text(half,'賣'+s,n)+'\n賣家: '+s for s,n in [('甲','4'),('乙','5'),('丙','6')]))
 idle=lambda:p.wait_for_function("()=>!plannerJob&&!document.querySelector('#combatMarketNote').textContent.startsWith('正在')",timeout=100000)
 def advice():
  p.wait_for_selector('#combatNext',timeout=100000);idle();return p.inner_text('#combatAdvice')
 paste=lambda raw:p.evaluate("""text=>{const d=new DataTransfer();d.setData('text/plain',text);document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))}""",raw)
 setup()
 # 模擬中的工作不受實戰影響。
 paste(text('+33% 閃電抗性','模擬'))
 p.click('#combat')
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),'分頁不得出現水平捲軸'
 assert p.locator('#planner').is_hidden() and p.locator('#targets').is_visible() and '33%' in p.inner_text('#combatItem')
 assert p.locator('#combatItem .gear-view h3').count()==2 and p.locator('#combatItem button').count()==0
 assert p.locator('#craftPlanCreate').is_disabled()
 p.click('#combatImport');p.fill('#importText',text('+20% 火焰抗性\n+20% 冰冷抗性'));p.click('#importConfirm')
 assert '20%' in p.inner_text('#combatItem') and '33%' not in p.inner_text('#combatItem')
 for affix,low in [('最大生命','140'),('移動速度','35')]:
  p.select_option('#family',label='【普通前綴】'+affix);p.fill('#min',low);p.click('#add')
 p.fill('#craftPlanBasePaid','1');p.click('#craftPlanCreate')
 # 缺價時先列出通貨與欄位；選擇不使用後直接顯示結果，之後不再詢問。
 p.wait_for_selector('[data-skip-prices]',timeout=100000)
 assert p.locator('#combatAdvice [data-missing-price]').count()>0 and p.locator('#combatNext').count()==0
 if os.environ.get('SHOT'): p.screenshot(path=os.environ['SHOT']+'-missing.png')
 p.click('[data-skip-prices]')
 first=advice()
 assert '繼續補救平均還要' in first and '賣掉換購平均還要' in first,first
 assert p.evaluate('calls')==[{'atLeast':1,'goals':2,'scope':'type'}],p.evaluate('calls')
 assert '市集符合條件 9 筆' in p.inner_text('#combatMarketNote') and p.locator('#combatMarket').is_disabled()
 if os.environ.get('SHOT'): p.screenshot(path=os.environ['SHOT']+'-combat.png')
 # 每一步都重新匯入：列出變化、預填材料與行情，確認後才入帳。
 action=p.evaluate('combatAdvice.result.repair?.action||[]')
 paste(text('+150 最大生命\n+20% 火焰抗性\n+20% 冰冷抗性'))
 assert p.locator('#craftResult').is_visible() and '最大生命' in p.inner_text('#craftResultDiff')
 assert p.is_checked('#craftResultSame')
 assert all(name in p.inner_text('#craftResultMaterials') for name in action),action
 assert p.input_value('#craftResultPaid')!='' and '行情' in p.inner_text('#craftResultEstimate')
 if os.environ.get('SHOT'): p.screenshot(path=os.environ['SHOT']+'-result.png')
 p.fill('#craftResultPaid','0.5');p.click('#craftResultSave')
 second=advice()
 assert '1.5 D' in p.inner_text('#craftPlanTotals') and p.inner_text('#combatStage')=='已做 1 步'
 assert len(p.evaluate('calls'))==2
 assert '估計 4 D' in second and '扣除投入後盈虧 2.5 D' in second,second
 # 手動售價優先，且只適用這一步。
 p.fill('#combatSale','40');p.press('#combatSale','Tab');p.wait_for_function("()=>document.querySelector('#combatAdvice').textContent.includes('手動輸入 40 D')&&!plannerJob&&document.querySelector('#combatNext')",timeout=100000)
 assert '建議賣掉' in p.inner_text('#combatNext'),p.inner_text('#combatAdvice')
 assert len(p.evaluate('calls'))==2
 # 調整目標會寫回紀錄。離開分頁後，模擬的裝備與目標仍在。
 p.locator('#goals [data-del]').last.click()
 assert p.evaluate('readCraftPlans()[0].goals.length')==1 and '已達標' in p.inner_text('#combatAdvice')
 p.click('#sim');assert '33%' in p.inner_text('#gear') and p.evaluate('goals.length')==0
 p.click('#combat');assert '150' in p.inner_text('#combatItem') and p.input_value('#combatSale')=='40'
 p.evaluate('saveSession()');setup()
 assert '33%' in p.inner_text('#gear')
 p.click('#combat');assert '150' in p.inner_text('#combatItem') and '1.5 D' in p.inner_text('#craftPlanTotals')
 # 查不到市價時請使用者填寫。
 p.evaluate('window.marketFail=true');p.click('#combatMarket')
 p.wait_for_function("()=>document.querySelector('#combatMarketNote').textContent.includes('請等 30 秒')")
 assert '填寫目前裝備淨售價' in p.inner_text('#combatMarketNote') and p.locator('#combatMarket').is_enabled()
 # 不是同一件裝備時不入帳。
 p.click('#craftPlanImport');p.fill('#importText',text('+150 最大生命').replace('82','80'));p.click('#importConfirm')
 assert '不同' in p.inner_text('#importError');p.locator('#importDialog .close').click()
 p.fill('#craftPlanSalePrice','5');p.click('#craftPlanSell')
 assert '盈虧 3.5 D' in p.inner_text('#craftPlanProfit') and p.inner_text('#combatStage')=='已售出'
 assert p.locator('#craftPlanImport').is_disabled()
 p.click('#combatNew');assert p.locator('#combatDraft').is_visible() and '33%' in p.inner_text('#combatItem')
 # 沒有市集資料時仍給下一步，並說明缺少換購來源。
 p.evaluate("()=>{localStorage.removeItem('poecraft.market-listings.v1');window.marketFail=true}")
 p.select_option('#family',label='【普通前綴】最大生命');p.fill('#min','100');p.click('#add');p.click('#craftPlanCreate')
 # 重新開啟程式後會再問一次缺價。
 p.click('[data-skip-prices]',timeout=100000)
 alone=advice()
 assert '下一步：' in alone and '沒有可比較的來源' in alone,alone
 assert p.evaluate('readCraftPlans().length')==2 and '底材實付 未填' in p.inner_text('#craftPlanTotals')
 p.click('#routePlan');assert p.locator('#planner').is_visible() and p.locator('#combatPanel').is_hidden()
 assert not errors,errors
 b.close()
print('PASS combat tab: import, targets, market, next step, comparison, restored simulator work and settled profit')
