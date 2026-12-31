# 即時搜尋：逐字篩選、刪字恢復、標亮、輸入法選字與鍵盤操作。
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
 cdp=p.context.new_cdp_session(p)
 options=lambda:p.locator('.search-options [role=option]').all_inner_texts()
 # 目標詞綴：冷 → 冷卻 → 刪字 → 清空。
 p.evaluate("loadItem(create(Object.keys(baseMap).find(n=>baseMap[n]==='Rings'),82))");p.click('#plan')
 p.click('#findGoal');everything=options()
 assert len(everything)>20
 p.keyboard.type('冰');cold=options()
 assert cold==[t for t in everything if '冰' in t] and 0<len(cold)<len(everything),cold
 assert set(p.locator('.search-options mark').all_inner_texts())=={'冰'}
 p.keyboard.type('冷');assert options()==[t for t in everything if '冰冷' in t]
 p.keyboard.press('Backspace');assert options()==cold
 p.keyboard.press('Backspace');assert options()==everything
 # 注音選字途中不篩選，選定後立即篩選。
 cdp.send('Input.imeSetComposition',{'text':'ㄅㄧㄥ','selectionStart':3,'selectionEnd':3})
 assert p.input_value('#findGoal')=='ㄅㄧㄥ' and options()==everything
 cdp.send('Input.insertText',{'text':'冰'});assert options()==cold
 p.keyboard.press('ArrowDown');p.keyboard.press('Enter')
 assert p.locator('#family option:checked').inner_text()==cold[1%len(cold)]==p.input_value('#findGoal') and not p.locator('.search-options').count()
 p.click('#findGoal');p.keyboard.type('zzz');assert '查無符合' in p.inner_text('.search-options')
 p.keyboard.press('Escape');assert p.input_value('#findGoal')==cold[1%len(cold)]
 # 基底清單。
 p.click('#sim');p.evaluate("loadItem(create('鐵鍛脛甲',82))")
 total=p.locator('#baseList button').count();p.click('#lookup')
 cdp.send('Input.imeSetComposition',{'text':'ㄧㄡ','selectionStart':2,'selectionEnd':2});assert p.locator('#baseList button').count()==total
 cdp.send('Input.insertText',{'text':'優雅'})
 assert 0<p.locator('#baseList button').count()<total and p.locator('#baseList mark').first.inner_text()=='優雅'
 p.fill('#lookup','');assert p.locator('#baseList button').count()==total
 # 通貨圖示、報價與符文。
 p.fill('#toolFind','崇高');assert p.locator('#tools button:visible').all_inner_texts()==['崇高石']
 p.fill('#toolFind','沒有這個');assert p.is_visible('#toolNone');p.fill('#toolFind','')
 assert p.is_hidden('#toolNone') and p.locator('#tools mark').count()==0
 p.click('#craftRows [data-section=socket]');p.fill('#pickFind','冰冷')
 rows=p.locator('#pickList button').all_inner_texts();assert rows and all('冰冷' in t for t in rows)
 p.keyboard.press('Escape');p.keyboard.press('Escape') # 第一次清空搜尋，第二次關閉
 p.click('#tools [data-action="0"]');p.evaluate("loadItem({...create('鐵鍛脛甲',82),rarity:2})")
 p.click('#craftRows [data-section=omen]');p.keyboard.type('右旋')
 rows=p.locator('#pickList button').all_inner_texts();assert rows and all('右旋' in t for t in rows)
 p.keyboard.press('Escape');p.keyboard.press('Escape') # 第一次清空搜尋，第二次關閉
 p.click('#settings');p.fill('#priceFind','瓦爾')
 rows=[t for t in p.locator('#prices label:visible').all_inner_texts()];assert rows and all('瓦爾' in t for t in rows)
 p.click('#configDone')
 # 對話框內的選單，Escape 只關清單。
 p.click('#openCustomBase');p.select_option('#customSockets','1');p.locator('#customAugments input').click()
 p.keyboard.press('Escape');assert p.locator('#customBaseDialog').is_visible()
 p.click('#customSlotOpen');p.keyboard.type('優雅脛甲');names=p.locator('#customPickList .pick-bases button').all_inner_texts()
 assert '優雅脛甲' in names and all('優雅脛甲' in t for t in names)
 p.locator('#customPickList .pick-bases').get_by_role('button',name='優雅脛甲',exact=True).click();assert '優雅脛甲' in p.inner_text('#customBaseOpen')
 p.locator('#customTable .table-find').click();p.keyboard.type('移動')
 rows=p.locator('#customTable .table-name').all_inner_texts();assert rows and all('移動' in t for t in rows)
 if os.environ.get('SHOT'):p.screenshot(path=os.environ['SHOT'])
 p.locator('#customTable .table-row [type=checkbox]').first.click();p.locator('#customTable .table-picked [data-drop]').wait_for();assert '移動' in p.inner_text('#customTable .table-picked')
 p.click('#applyCustomBase')
 p.click('#saveBookmark');p.fill('#bookmarkName','快跑鞋');p.click('#confirmBookmark')
 p.click('#browseBookmarks');p.fill('#bookmarkFind','移動');assert p.locator('.bookmark-entry:visible').count()==1
 p.fill('#bookmarkFind','火焰');assert p.locator('.bookmark-entry:visible').count()==0
 # 基底類型附上能力值，「智慧」與「智力」都找得到。
 p.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close());layout(false,false)")
 for part in ('鞋子','手套','頭部','胸甲'):
  p.evaluate("part=>{const s=document.querySelector('#part');s.value=part;s.dispatchEvent(new Event('change'))}",part)
  names=p.evaluate("[...document.querySelectorAll('#defence option')].map(o=>o.textContent)")
  assert names[1:7]==['護甲（力量底）','閃避值（敏捷底）','能量護盾（智慧底）','護甲與閃避值（力敏底）','護甲與能量護盾（力智底）','閃避值與能量護盾（敏智底）'],names
  assert (part=='胸甲')==('護甲、閃避值與能量護盾（力敏智底）' in names)
 for word in ('智慧','智力'):
  p.locator('input[aria-label="搜尋防禦類型"]').click();p.keyboard.type(word)
  found=p.locator('.search-options [role=option]').all_inner_texts();assert any('能量護盾（智慧底）' in t for t in found) and not any(t.startswith('護甲（') for t in found),found
  p.keyboard.press('Escape')
 assert not errors,errors
 b.close()
print('PASS live search')
