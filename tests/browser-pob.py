"""POB 匯入介面：貼匯出碼、預覽、寫入新書籤資料夾、連結下載、過期回應與錯誤處理。"""
from playwright.sync_api import sync_playwright
import base64,functools,http.server,json,os,shutil,threading,zlib
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory='web'))
threading.Thread(target=server.serve_forever,daemon=True).start()
xml=open('tests/fixtures/pob-build.xml',encoding='utf-8').read()
code=base64.urlsafe_b64encode(zlib.compress(xml.encode())).decode()
if os.environ.get('POB_SAMPLE'):code=open(os.environ['POB_SAMPLE']).read()
sample=bool(os.environ.get('POB_SAMPLE'))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE') or shutil.which('chromium'))
 p=b.new_page(viewport={'width':1360,'height':860},device_scale_factor=2 if os.environ.get('POB_SHOTS') else 1);p.set_default_timeout(15000)
 errors=[];p.on('pageerror',lambda e:errors.append(e));p.on('dialog',lambda d:errors.append(d.message))
 p.add_init_script("window.sent=[];window.chrome=window.chrome||{};window.chrome.webview={postMessage:m=>window.sent.push(m),addEventListener:(t,fn)=>{window.host=fn}}")
 p.goto('http://127.0.0.1:%d/index.html'%server.server_port)
 before=p.evaluate("JSON.stringify(current())")
 p.click('#browseBookmarks');p.click('#openPob')
 def shot(name):
  if os.environ.get('POB_SHOTS'):p.screenshot(path=os.path.join(os.environ['POB_SHOTS'],name+'.png'))
 # 錯誤內容不會建立資料夾。
 p.fill('#pobCode','不是匯出碼');p.click('#pobRead');p.wait_for_selector('#pobError:visible')
 assert p.is_disabled('#pobSave')
 p.fill('#pobCode','https://example.com/abc');p.click('#pobRead');assert '不支援' in p.inner_text('#pobError')
 p.fill('#pobCode','https://poe.ninja/poe2/pob/2e66d');p.click('#pobRead');assert '複製 POB 匯出碼' in p.inner_text('#pobError')
 p.fill('#pobCode',code);p.click('#pobRead');p.wait_for_selector('#pobPreview:visible');shot('pob-預覽')
 if not sample:
  status=p.inner_text('#pobStatus');assert '刺客' in status and '等級 92' in status and '1 件無法匯入' in status,status
  text=p.inner_text('#pobList');assert '貝爾蒙德之災' in text and '未辨識：Completely unknown line' in text and '<img src=x' in text
  assert not p.locator('#pobList img').count()
  p.select_option('#pobSet','2');assert p.locator('#pobList li').count()==3
  p.select_option('#pobSet','1')
 count=p.locator('#pobList li').count()
 folder=p.input_value('#pobFolder');assert folder.endswith(' Lv.92') or sample
 p.click('#pobSave');p.wait_for_selector('#pobDialog',state='hidden')
 data=p.evaluate("JSON.parse(localStorage.getItem('poecraft.bookmarks.v1'))")
 made=data['folders'][-1];entries=[e for e in data['entries'] if e['folderId']==made['id']]
 assert made['name']==folder and (sample or made['level']==92 and len(entries)==count-1==6)
 assert p.locator('#bookmarkFolders button.active').inner_text().startswith(folder)
 p.wait_for_timeout(300);shot('pob-書籤')
 # 不影響模擬中的裝備；從書籤開啟後可直接試算。
 assert p.evaluate("JSON.stringify(current())")==before
 if not sample:
  p.click('.bookmark-load:has-text("Test Greaves")');assert p.evaluate("current().mods.length")==3 and p.evaluate("outcomes(current(),3).length")>0
  p.click('#browseBookmarks')
  # 同名資料夾自動加編號；手動改成同名則拒絕，不寫入。
  p.click('#openPob');p.fill('#pobCode','https://pobb.in/Ab_c-123');p.click('#pobRead')
  request=json.loads(p.evaluate("sent.filter(m=>m.startsWith('pobFetch')).at(-1)").split('\n',1)[1])
  assert request['site']=='pobbin' and request['code']=='Ab_c-123'
  reply=lambda **k:p.evaluate("text=>host({data:'pobReply\\n'+text})",json.dumps(k))
  reply(id=request['id']+99,ok=True,data='x');assert p.is_hidden('#pobPreview')
  reply(id=request['id'],ok=True,data=code);p.wait_for_selector('#pobPreview:visible')
  assert p.input_value('#pobFolder')==folder+' (2)'
  p.fill('#pobFolder',folder);p.click('#pobSave');assert '同名' in p.inner_text('#pobError')
  assert len(p.evaluate("JSON.parse(localStorage.getItem('poecraft.bookmarks.v1')).folders"))==len(data['folders'])
  # 改了輸入後，前一次下載的回應不採用。
  p.fill('#pobCode','https://pobb.in/other-one');p.click('#pobRead')
  late=json.loads(p.evaluate("sent.filter(m=>m.startsWith('pobFetch')).at(-1)").split('\n',1)[1])
  p.fill('#pobCode','x');reply(id=late['id'],ok=True,data=code);p.wait_for_timeout(300);assert p.is_hidden('#pobPreview') and p.is_enabled('#pobRead')
  p.fill('#pobCode','https://pobb.in/other-one');p.click('#pobRead')
  late=json.loads(p.evaluate("sent.filter(m=>m.startsWith('pobFetch')).at(-1)").split('\n',1)[1])
  reply(id=late['id'],ok=False,error='找不到這份 POB');p.wait_for_selector('#pobError:visible');assert '找不到' in p.inner_text('#pobError')
 assert not errors,errors
 b.close()
print('PASS POB import dialog, preview, bookmark folder, links, stale replies and errors')
