# 插槽數量與部位專屬工藝的介面檢查。
from playwright.sync_api import sync_playwright
import functools,http.server,os,shutil,threading
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory='web'))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE') or shutil.which('chromium'))
 p=b.new_page(viewport={'width':1450,'height':900});p.set_default_timeout(10000)
 errors=[];p.on('pageerror',lambda e:errors.append(e))
 p.goto('http://127.0.0.1:%d/index.html'%server.server_port)
 # 建立基底：0 至 5，無插槽部位不顯示。
 assert p.locator('#baseSockets option').all_inner_texts()==list('012345')
 p.select_option('#baseSockets','5');p.click('#startBase')
 assert p.locator('.gear-socket').count()==5 and p.input_value('#baseSockets')=='5'
 p.evaluate("loadItem(create(BASES.Rings[1],82))");assert p.is_hidden('#baseSocketLabel')
 p.evaluate("loadItem(create('鐵鍛脛甲',82))")
 # 自製基底：各格不同增幅，減少數量時保留前面的格子。
 p.click('#openCustomBase');p.select_option('#customSockets','5')
 def fill(n,text):
  p.locator('#customAugments input').nth(n).click();p.keyboard.type(text);p.keyboard.press('Enter')
 fill(0,'完美肉體');fill(1,'烏特雷');fill(4,'完美沙漠')
 affix=p.locator('#customBaseDialog input[aria-label="搜尋詞綴"]');affix.click();p.keyboard.type('時空術師');p.keyboard.press('Enter');p.click('#addCustomAffix')
 assert p.locator('#customMods li').count()==1
 p.select_option('#customSockets','3');assert p.locator('#customMods li').count()==1
 p.locator('#customAugments input').nth(1).click();p.keyboard.type('空插槽');p.keyboard.press('Enter')
 assert p.locator('#customMods li').count()==0
 p.click('#applyCustomBase')
 assert p.locator('.gear-socket').count()==3 and p.locator('.gear-socket.filled').count()==1
 # 點選其中一格只替換該格，書籤保留完整插槽。
 p.locator('.gear-socket').nth(2).click();p.keyboard.type('完美沙漠');p.locator('#pickList button:enabled').click();p.click('#apply')
 assert p.evaluate("socketSlots(current()).map(s=>s?.name||null)")==['完美肉體符文',None,'完美沙漠符文']
 p.click('#saveBookmark');p.click('#confirmBookmark');p.evaluate("loadItem(create('鐵鍛脛甲',82))")
 p.click('#browseBookmarks');p.locator('.bookmark-load').click()
 assert p.locator('.gear-socket').count()==3 and p.locator('.gear-socket.filled').count()==2
 p.click('#openCustomBase');box=p.locator('#customBaseDialog input[aria-label="搜尋基底"]');box.click();p.keyboard.type('赤紅項鍊');p.keyboard.press('Enter')
 assert p.is_hidden('#customSocketLabel') and not p.locator('#customAugments label').count()
 p.locator('#customBaseDialog .close').click()
 assert not errors,errors
 b.close()
print('PASS socket counts')
