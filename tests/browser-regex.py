# 正則搜尋：勾選、數值、模式、書籤增刪改移、預設書籤、分享碼與重開後保留。
from playwright.sync_api import sync_playwright
import functools,http.server,os,shutil,threading
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory='web'))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE') or shutil.which('chromium'))
 c=b.new_context(viewport={'width':1450,'height':900},permissions=['clipboard-read','clipboard-write'],device_scale_factor=2 if os.environ.get('SHOTS') else 1)
 p=c.new_page();p.set_default_timeout(10000)
 errors=[];p.on('pageerror',lambda e:errors.append(e));requests=[];p.on('request',lambda r:requests.append(r.url));p.on('dialog',lambda d:d.accept())
 url='http://127.0.0.1:%d/index.html'%server.server_port;p.goto(url)
 shot=lambda name:os.environ.get('SHOTS') and p.screenshot(path=os.environ['SHOTS']+'/'+name+'.png')
 query=lambda:p.input_value('#rxQuery')
 clip=lambda:p.evaluate('navigator.clipboard.readText()')
 row=lambda text:p.locator('#rxList .rx-row').filter(has_text=text).first
 folder=lambda name:p.locator('.rx-folder[data-folder="%s"]'%name)
 mark=lambda name:p.locator('.rx-bookmark').filter(has=p.locator('b',has_text=name)).first
 status=lambda:p.inner_text('#status')
 def pick(id,value):p.select_option(id,value)
 def opened():
  p.click('#regexOpen');p.locator('#rxBody').wait_for()
 # 清單開啟分頁才載入，其他欄位隱藏。
 assert not any('regex-data' in u for u in requests);opened()
 assert not p.locator('#library').is_visible() and p.locator('#rxPage option').count()==9 and p.locator('#rxQuery').input_value()==''
 # 預設書籤：十個資料夾，點一下就複製。
 assert p.locator('.rx-folder:not([data-folder=""])').count()==10 and p.inner_text('#rxBookmarkCount')=='52 條',p.inner_text('#rxBookmarkCount')
 folder('譫妄碑牌').locator('summary').click();assert folder('譫妄碑牌').locator('.rx-bookmark').count()==6
 mark('裂鏡碎片生成量').locator('.rx-copy').click();p.locator('#status',has_text='已複製').wait_for()
 assert clip()=='"譫妄碑牌" "裂鏡碎片" "生成傳奇|破碎之鏡|變動詞|隨"',clip()
 # 勾選與數值條件。
 row('物品稀有度').locator('[type=checkbox]').check();row('怪物群大小').locator('[type=checkbox]').check()
 one=query();assert '"碑牌"' in one and '|' in one,one
 pack=row('地圖內的怪物群大小').locator('[data-value=min]');pack.click();pack.type('6');assert query()!=one and '[6-9]' in query(),query()
 assert p.evaluate("document.activeElement.dataset.value")=='min'
 p.click('#rxMode [data-mode=all]');assert '|' not in query().split(' ')[0];p.click('#rxMode [data-mode=none]');assert query().split(' ')[-1].startswith('"!');p.click('#rxMode [data-mode=any]')
 shot('正則搜尋')
 p.click('#rxCopy');p.locator('#status',has_text='倉庫搜尋框').wait_for();assert clip()==query()
 # 存成書籤、清除、載回、更新、改名換資料夾、刪除。
 saved=query();p.click('#rxSave');assert not p.locator('#rxEditText').is_visible();p.fill('#rxEditName','我的碑牌');p.click('#rxEditConfirm');assert p.inner_text('#rxBookmarkCount')=='53 條'
 p.click('#rxClear');assert query()=='' and p.locator('.rx-row.on').count()==0
 mark('我的碑牌').locator('[data-act=load]').click();assert query()==saved,query()
 row('物品稀有度').locator('[type=checkbox]').uncheck();changed=query();mark('我的碑牌').locator('[data-act=update]').click();assert mark('我的碑牌').locator('code').inner_text()==changed!=saved
 p.click('#rxAddFolder');p.fill('#rxEditName','譫妄碑牌');p.click('#rxEditConfirm');assert '同名' in p.inner_text('#rxEditError');p.fill('#rxEditName','自用');p.click('#rxEditConfirm')
 mark('我的碑牌').locator('[data-act=edit]').click();p.fill('#rxEditName','常用');pick('#rxEditFolder','自用');p.click('#rxEditConfirm');assert folder('自用').locator('.rx-bookmark').count()==1
 # 手動輸入的字串存成自訂書籤。
 p.fill('#rxQuery','"測試|字串"');p.click('#rxSave');assert p.input_value('#rxEditText')=='"測試|字串"';p.fill('#rxEditName','自訂');pick('#rxEditFolder','自用');p.click('#rxEditConfirm')
 names=lambda:folder('自用').locator('.rx-copy b').all_inner_texts()
 assert names()==['常用','自訂'];mark('自訂').locator('[data-act=up]').click();assert names()==['自訂','常用']
 p.click('#rxReset');assert query()==changed
 # 換清單：換界石數值條件、物品詞綴數值、搜尋與過長提示。
 p.click('#rxClear');pick('#rxPage','waystone_mods');sec=p.locator('#rxSectionRows .rx-row');assert sec.count()==11
 sec.nth(0).locator('[type=checkbox]').check();assert '階級' in query(),query()
 sec.last.locator('[data-corruption=uncorrupted]').click();assert '!' in query(),query();shot('換界石')
 p.click('#rxClear');pick('#rxPage','item_mod_values_poe2');p.fill('#rxFind','最大生命');life=p.locator('#rxList .rx-row').first;life.locator('[data-value=min]').fill('80');assert '生命' in query() and '[89]' in query(),query()
 p.get_by_text('自訂文字、範本與分享碼').click();p.fill('#rxText','頭盔');p.click('#rxAddCustom');assert '頭盔' in query();p.locator('#rxTexts button').click();assert '頭盔' not in query()
 p.click('#rxClear');pick('#rxPage','gem_names');assert '還有' in p.inner_text('#rxList');p.fill('#rxFind','冰');assert p.locator('#rxList mark').count()>0
 p.click('#rxAll')
 long=p.inner_text('#rxLength'),p.inner_text('#rxMessages');assert int(long[0].split(' ')[0])<=250 or '超過' in long[1],long
 # 分享碼往返。
 want=query();p.click('#rxShare');p.locator('#status',has_text='分享碼').wait_for();code=clip();p.click('#rxClear')
 p.click('#rxSharePaste');p.fill('#rxPasteText','壞掉');p.click('#rxPasteConfirm');p.locator('#rxPasteError').wait_for();p.fill('#rxPasteText',code);p.click('#rxPasteConfirm');p.locator('#rxPasteDialog').wait_for(state='hidden');assert query()==want
 pick('#rxTemplate','poe2_waystone_danger');assert query().startswith('"!'),query()
 # 書籤匯出、刪除資料夾、還原預設、匯入。
 total=p.inner_text('#rxBookmarkCount');assert total=='54 條'
 p.click('#rxExport');p.locator('#status',has_text='書籤碼').wait_for();code=clip()
 folder('總督碑牌').locator('[data-folder-act=delete]').click();assert p.inner_text('#rxBookmarkCount')=='43 條'
 p.click('#rxPresets');assert p.inner_text('#rxBookmarkCount')==total and folder('總督碑牌').count()==1;p.click('#rxPresets');assert p.inner_text('#rxBookmarkCount')==total
 p.click('#rxImport');p.fill('#rxPasteText',code);p.click('#rxPasteConfirm');p.locator('#rxPasteDialog').wait_for(state='hidden');assert p.inner_text('#rxBookmarkCount')=='108 條'
 p.fill('#rxBookmarkFind','阿茲莫里 24');assert p.locator('.rx-bookmark').count()==2,p.locator('.rx-bookmark').count();p.fill('#rxBookmarkFind','')
 # 重新開啟後保留，刪掉的預設書籤不會自動長回來。
 folder('神廟碑牌').locator('[data-folder-act=delete]').click();count=p.inner_text('#rxBookmarkCount');kept=query();p.reload();opened()
 assert p.inner_text('#rxBookmarkCount')==count and folder('神廟碑牌').count()==0 and query()==kept,(query(),kept)
 # 與其他分頁互相切換。
 p.click('#modLookupOpen');assert p.locator('#modLookup').is_visible() and not p.locator('#regexPanel').is_visible();opened();assert not p.locator('#modLookup').is_visible();p.click('#sim');assert p.locator('#library').is_visible() and not p.locator('#regexPanel').is_visible()
 opened();p.set_viewport_size({'width':1100,'height':760});assert p.evaluate("document.documentElement.scrollWidth<=innerWidth&&document.getElementById('rxBody').scrollWidth<=document.getElementById('rxBody').clientWidth");shot('窄視窗')
 # 壞掉的存檔另存備份。
 p.evaluate("localStorage.setItem('poecraft.regex.v1','{壞')");p.reload();opened();assert p.inner_text('#rxBookmarkCount')=='52 條' and p.evaluate("localStorage.getItem('poecraft.regex.v1.broken')")=='{壞'
 assert not errors,errors
 b.close()
print('PASS browser-regex')
