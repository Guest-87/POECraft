"""以假的桌面程式回應檢查「價格設定」的查市集：帶入、保留手填、範圍、限流與拒絕。掛單樣本見 fixtures。"""
from playwright.sync_api import sync_playwright
import functools,http.server,json,os,shutil,threading
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory='web'))
threading.Thread(target=server.serve_forever,daemon=True).start()
samples=json.load(open('tests/fixtures/trade-listings.json',encoding='utf-8'))
stats=[('3299347043','#最大生命'),('2250533757','增加#%移動速度'),('4220027924','#%冰冷抗性'),('3372524247','#%火焰抗性'),('1062208444','增加#%護甲值 (部分)')]
sent=[]
state={'reply':None}
def white(base,amount,currency,seller): return {'amount':amount,'currency':currency,'seller':seller,'item':{'baseType':base,'rarity':'Normal','ilvl':82,'identified':True,'sockets':0,'socketed':[]}}
def rare(index,seller,amount): return {'amount':amount,'currency':'divine','seller':seller,'item':{**samples[index]['item'],'sockets':0,'socketed':[]}}
def host(message):
 if not message.startswith('marketQuery\n'):
  sent.append(message.split('\n')[0]);return None
 request=json.loads(message.split('\n',1)[1]);sent.append(request)
 if request['op']=='leagues': data=[{'id':'測試聯盟','realm':'poe2'}]
 elif request['op']=='stats': data=[{'id':'explicit','entries':[{'id':'explicit.stat_'+i,'text':t} for i,t in stats]}]
 else:
  reply=state['reply']
  if 'ok' in reply: return {**reply,'id':request['id']}
  data=reply
 return {'id':request['id'],'ok':True,'data':data}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE') or shutil.which('chromium'))
 context=b.new_context(viewport={'width':1360,'height':1000},device_scale_factor=float(os.environ.get('SCALE','1')))
 errors=[]
 def open_page():
  p=context.new_page();p.set_default_timeout(15000)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.route('**/*',lambda r:r.continue_() if '127.0.0.1' in r.request.url else r.abort())
  p.expose_function('hostMessage',host)
  p.add_init_script("""window.chrome=window.chrome||{};window.chrome.webview={addEventListener:(t,f)=>{window.hostListener=f},
   postMessage:async m=>{const reply=await window.hostMessage(m);if(reply)window.hostListener({data:'marketReply\\n'+JSON.stringify(reply)})}}""")
  p.goto('http://127.0.0.1:%d/index.html'%server.server_port)
  p.evaluate("()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close()}")
  return p
 p=open_page()
 p.evaluate("""()=>{prices[6]=800;prices[5]=20
  loadItem(parse('稀有度: 稀有\\n測試\\n鐵鍛脛甲\\n--------\\n物品等級: 82\\n--------\\n+150 最大生命\\n+32% 冰冷抗性'))
  tab('route')}""")
 searches=lambda:[s for s in sent if isinstance(s,dict) and s['op']=='search']
 def query(target,reply):
  state['reply']=reply;before=len(searches());p.click(target)
  p.wait_for_function("()=>!queryRunning");return searches()[-1] if len(searches())>before else None
 button=lambda id:'#baseCost [data-price-query=%s]'%id
 # 四個按鈕左右並排成兩列，寬度相同。
 boxes=[p.locator(s).bounding_box() for s in ['#calc','#repairRun','#swapRun','#dealRun']]
 assert boxes[0]['y']==boxes[1]['y']<boxes[2]['y']==boxes[3]['y'] and len({round(x['width']) for x in boxes})==1,boxes
 assert [p.inner_text(s) for s in ['#repairRun','#swapRun']]==['繼續修 vs 換白底重做','繼續修 vs 買半成品']
 p.click('#baseCost summary')
 # 沒有行情時不送出查詢。
 p.evaluate("()=>{prices[6]=null}")
 assert query(button('swapBasePrice'),{}) is None and '請先更新台服行情' in p.inner_text('#baseCost [data-market-status]')
 p.evaluate("()=>{prices[6]=800}")
 # 白底：採最低掛價並換算，只送一次搜尋。特殊基底不混用。
 whites={'total':3,'rows':[white('塔薩里奧脛甲',1,'divine','a'),white('鐵鍛脛甲',80,'chaos','b'),white('壁壘脛甲',90,'chaos','c')]}
 request=query(button('swapBasePrice'),whites)
 q=request['query']['query']
 assert q['filters']['type_filters']['filters']=={'rarity':{'option':'normal'},'ilvl':{'min':82},'category':{'option':'armour.boots'}} and 'type' not in q,q
 assert p.input_value('#swapBasePrice') and p.evaluate("priceOrigin('swapBasePrice')")=='市集查價'
 cheapest=p.evaluate("()=>+$('swapBasePrice').value")
 assert cheapest<=2,cheapest
 # 同基底查詢只找相同名稱。手填的價格不被覆蓋。
 p.click('#baseCost [data-trade-scope=base]')
 p.fill('#swapBasePrice','0.5')
 assert p.inner_text('#swapBasePriceNote')=='' and p.evaluate("priceOrigin('swapBasePrice')")=='手動輸入'
 request=query(button('swapBasePrice'),{'total':1,'rows':[white('鐵鍛脛甲',80,'chaos','b')]})
 assert request['query']['query']['type']=='鐵鍛脛甲' and 'category' not in request['query']['query']['filters']['type_filters']['filters']
 assert p.input_value('#swapBasePrice')=='0.5' and '保留你填的價格。市集估 2 D' in p.inner_text('#swapBasePriceNote')
 p.click('#baseCost [data-trade-scope=type]')
 # 沒有目標時以相似裝備估計目前售價。
 similar={'total':40,'rows':[rare(0,'甲',3),rare(1,'乙',4),rare(2,'丙',5)]}
 request=query(button('swapCurrentSale'),similar)
 assert request['query']['query']['stats'][0]['filters'],request
 assert '相似裝備' in p.inner_text('#swapCurrentSaleNote'),p.inner_text('#swapCurrentSaleNote')
 # 成品必須先有目標；估價隨折算比例更新，改寫後視為手動輸入。
 assert query(button('salePrice'),similar) is None and '請先新增目標' in p.inner_text('#baseCost [data-market-status]')
 p.evaluate("""()=>{for(const [id,tier] of [['IncreasedLife',3],['ColdResistance',3]]){const f=allFamilies(current()).find(f=>f.id===id)
  goals.push({key:f.key,title:f.title,side:f.side,tier,min:0})}need=2;render()}""")
 p.evaluate("()=>localStorage.removeItem('poecraft.market-listings.v1')")
 request=query(button('salePrice'),similar)
 assert [f['id'] for f in request['query']['query']['stats'][0]['filters']]==['explicit.stat_3299347043','explicit.stat_4220027924']
 assert p.input_value('#salePrice')=='3',p.inner_text('#salePriceNote')
 assert p.evaluate('readListings().length')==3
 p.fill('#swapDiscount','50');assert p.input_value('#salePrice')=='1.5'
 p.fill('#swapDiscount','100');assert p.input_value('#salePrice')=='3'
 if os.environ.get('SHOT'): p.locator('#planner').screenshot(path=os.environ['SHOT']+'-price.png')
 # 樣本不足時不帶入。
 p.evaluate("()=>{localStorage.removeItem('poecraft.market-listings.v1');$('swapCurrentSale').value=''}")
 query(button('swapCurrentSale'),{'total':1,'rows':[rare(0,'甲',3)]})
 assert p.input_value('#swapCurrentSale')=='' and '樣本不足' in p.inner_text('#swapCurrentSaleNote')
 # 掛單清單的查詢會加入清單，也共用範圍選擇。
 p.click('#marketOpen')
 assert '與同類型基底' in p.inner_text('#marketSaleSearch')
 request=query('#marketBuyQuery',similar)
 assert request['query']['query']['stats'][0]['type']=='count' and p.locator('#marketList li').count()==3
 assert '已加入 3 筆' in p.inner_text('#marketDialog [data-market-status]')
 p.click('#marketDialog [data-trade-scope=base]')
 assert '同類型' not in p.inner_text('#marketSaleSearch') and p.locator('#baseCost [data-trade-scope=base]').evaluate("e=>e.classList.contains('active')")
 if os.environ.get('SHOT'): p.locator('#marketDialog').screenshot(path=os.environ['SHOT']+'-market.png')
 p.locator('#marketDialog .close').click()
 # 重開後保留來源說明與範圍。
 p.evaluate('saveSession()');p.close();p=open_page()
 assert p.input_value('#salePrice')=='3' and p.evaluate("priceOrigin('salePrice')")=='市集查價' and p.evaluate('tradeScope')=='base'
 p.evaluate("()=>{prices[6]=800;tab('route')}")
 if not p.locator('#baseCost').evaluate('e=>e.open'): p.click('#baseCost summary')
 # 拒絕時開啟官方市集與貼上視窗。
 query(button('salePrice'),{'ok':False,'kind':'refused','seconds':0,'error':'台服市集拒絕這次查詢（HTTP 403）。'})
 assert p.locator('#marketDialog').evaluate('e=>e.open') and 'openMarket' in sent and '手動貼上' in p.inner_text('#marketDialog [data-market-status]')
 p.locator('#marketDialog .close').click()
 # 受限時顯示等待時間並停用按鈕，不自動重查。
 query(button('salePrice'),{'ok':False,'kind':'wait','seconds':3,'error':'限制'})
 assert '秒後再查' in p.inner_text('#baseCost [data-market-status]') and p.locator(button('salePrice')).is_disabled()
 count=len(searches());p.wait_for_function("()=>!document.querySelector('#baseCost [data-price-query]').disabled",timeout=8000)
 assert len(searches())==count and p.inner_text('#baseCost [data-market-status]')==''
 # 切到實戰再回來，價格來源與按鈕版面都要還原；實戰期間保存的也是模擬的價格。
 p.click('#combat')
 assert p.input_value('#salePrice')=='' and p.evaluate("marketQuotes.size")==0
 assert p.evaluate("sessionSnapshot().quoted.salePrice.value")=='3'
 p.click('#routePlan')
 assert p.input_value('#salePrice')=='3' and p.evaluate("priceOrigin('salePrice')")=='市集查價' and p.inner_text('#salePriceNote')
 assert p.evaluate("$('planActions').children.length===4&&$('planActions').nextElementSibling.id")=='planningProgress'
 # 步驟模擬只顯示共用的成本欄位。
 p.click('#plan')
 assert p.locator('#swapBasePrice').is_visible() and not p.locator('#salePrice').is_visible() and not p.locator('#repairRun').is_visible()
 assert not errors,errors
 b.close()
server.shutdown()
print('PASS market prices fill, manual prices kept, scope, similar items, waiting and refusal')
