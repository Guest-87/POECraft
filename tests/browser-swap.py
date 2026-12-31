"""使用建置產生的 web/data.js，檢查貼上掛單、自動估價及換購建議。價格為測試用假設。"""
from playwright.sync_api import sync_playwright
import functools,http.server,json,os,shutil,threading
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory='web'))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE') or shutil.which('chromium'))
 p=b.new_page(viewport={'width':1360,'height':1400},device_scale_factor=float(os.environ.get('SCALE','1')))
 p.set_default_timeout(15000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.route('**/*',lambda r:r.continue_() if '127.0.0.1' in r.request.url else r.abort())
 p.goto('http://127.0.0.1:%d/index.html'%server.server_port)
 fixture=json.load(open('tests/recovery-prices.json',encoding='utf-8'))
 def text(mods,note=''): return '稀有度: 稀有\n測試\n鐵鍛脛甲\n--------\n物品等級: 82\n--------\n'+mods+(('\n--------\n註記: '+note) if note else '')
 current='+150 最大生命\n+20% 火焰抗性\n+20% 冰冷抗性'
 def load():
  p.evaluate("""([raw,quotes])=>{
   names.forEach((n,k)=>{if(quotes[n]>0)prices[k]=quotes[n]});prices[6]=quotes['神聖石']||792
   loadItem(parse(raw))
   for(const [id,min] of [['IncreasedLife',140],['MovementVelocity',35]]){
    const f=allFamilies(current()).find(f=>f.id===id)
    goals.push({key:f.key,title:f.title,side:f.side,tier:1,min})
   }
   need=2;render();tab('route')
  }""",[text(current),fixture['prices']])
  p.locator('#restart button').nth(1).click()
 def swap():
  p.click('#swapRun');p.wait_for_function("()=>!plannerJob&&document.querySelector('#swapVerdict')",timeout=90000)
  return p.inner_text('#swapResults')
 load()
 assert '缺少可換購的來源' in swap()
 p.locator('#swapPanel summary').first.click()
 p.click('#marketOpen')
 assert p.locator('#marketSite').is_disabled()
 assert '最大生命' in p.inner_text('#marketSaleSearch') and '移動速度' in p.inner_text('#marketBuySearch')
 p.fill('#marketText',text(current));p.click('#marketAdd')
 assert '標價' in p.inner_text('#marketError')
 for seller,amount in [('甲','2'),('乙','3')]:
  p.fill('#marketText',text(current));p.fill('#marketAmount',amount);p.fill('#marketSeller',seller);p.click('#marketAdd')
 assert '樣本不足' in p.inner_text('#marketSaleValue')
 p.fill('#marketText',text(current));p.fill('#marketAmount','4');p.fill('#marketSeller','丙');p.click('#marketAdd')
 assert '估計 2 D' in p.inner_text('#marketSaleValue')
 assert '條件相同或更好' in p.inner_text('#marketSaleValue')
 # 只差非目標詞綴時沿用最低價，並說明差價未調整。
 other=p.evaluate("raw=>valuationText(currentValuation(parse(raw)))",text(current.replace('冰冷','閃電')))
 assert '估計 2 D' in other and '非目標詞綴不同，樣本不足以判斷差價，未調整' in other,other
 # 含標價註記的多件掛單可一次貼上。
 finished='+150 最大生命\n增加 35% 移動速度'
 p.fill('#marketText',text(finished,'~price 2.05 divine')+'\n'+text(finished,'~price 9 divine').replace('150','151'));p.click('#marketAdd')
 assert p.inner_text('#marketError')=='',p.inner_text('#marketError')
 # 重複貼上同一件只留一筆。
 p.fill('#marketText',text(finished,'~price 2.05 divine'));p.click('#marketAdd')
 assert p.locator('#marketList li').count()==5
 if os.environ.get('SHOT'): p.screenshot(path=os.environ['SHOT']+'-market.png')
 p.locator('#marketDialog .close').click()
 # 成品 2.05 D、目前裝備估 2 D，差額 0.05 D，低於補救成本。
 result=swap()
 assert '建議出售目前裝備並換購' in result and '成品' in result,result
 assert '換購淨追加成本 0.05 D' in result,result
 if os.environ.get('SHOT'): p.screenshot(path=os.environ['SHOT']+'-swap.png')
 # 確認目前裝備賣不掉時，換購需付全額，改為繼續補救。
 p.fill('#swapCurrentSale','0')
 assert p.inner_text('#swapResults')==''
 result=swap()
 assert '建議繼續補救' in result and '崇高石' in result,result
 if os.environ.get('SHOT'): p.screenshot(path=os.environ['SHOT']+'-repair.png')
 # 掛單跨重新整理保留，換基底後目標改變不沿用結果。
 p.reload();load()
 assert p.evaluate('readListings().length')==5
 p.locator('#swapPanel summary').first.click();p.click('#marketOpen')
 p.evaluate("writeListings(readListings().map(r=>({...r,listedAt:Date.now()-73*36e5})))")
 p.click('#marketClear')
 assert p.locator('#marketList li').count()==0
 assert not errors,errors
 b.close()
print('PASS pasted listings, automatic valuation, swap and repair recommendations, expiry and persistence')
