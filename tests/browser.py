from playwright.sync_api import sync_playwright
from pathlib import Path
import tempfile,shutil
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
 root=Path(tmp)/'web'
 shutil.copytree('web',root)
 shutil.copyfile('tests/boots-fixture.js',root/'data.js')
 b=pw.chromium.launch(executable_path=shutil.which('chromium'))
 p=b.new_page(viewport={'width':1450,'height':900})
 p.set_default_timeout(3000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(e))
 import http.server, threading, functools
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root)))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 p.goto('http://127.0.0.1:'+str(server.server_port)+'/index.html')
 def paste(r,mods):
  s='物品種類: 鞋子\n稀有度: '+r+'\n鐵鍛脛甲\n--------\n物品等級: 82\n--------\n'+mods
  p.evaluate("""s=>{const d=new DataTransfer();d.setData('text/plain',s);document.body.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true}))}""",s)
 def goal():
  p.select_option('#family',label='最大生命')
  p.fill('#min','1')
  p.click('#add')
  p.click('#calc')
 try:
  p.click('#settings')
  for name,value in [('低階肉體精髓','3'),('破裂石','2')]:
   p.locator('#prices label').filter(has_text=name).locator('input').fill(value)
  p.click('#config .close')
  paste('魔法','+1% 火焰抗性')
  p.click('#plan')
  goal()
  p.locator('#guideSteps button').filter(has_text='低階肉體精髓').first.click()
  assert '工藝' in p.inner_text('#gear')
  p.click('#undo')
  paste('稀有','+1 最大生命\n+1% 火焰抗性\n+1% 冰冷抗性\n+1 最大魔力')
  p.click('#restart button:last-child')
  p.fill('#budget','7')
  p.fill('#rebuild','3')
  goal()
  t=p.inner_text('#guideSteps')
  assert '17 Ex' in t and '43.75%' in t,t
  p.click('[data-lock="0"]')
  p.click('#calc')
  p.evaluate('Math.random=()=>0')
  p.locator('#guideSteps button').filter(has_text='破裂石').first.click()
  assert '破裂' in p.inner_text('#gear') and '已鎖' in p.inner_text('#gear')
  p.click('#undo')
  assert '已鎖' in p.inner_text('#gear')
  assert not errors,errors
  print('PASS Chromium: paste, prices, goals, essence, undo, fracture cost and locked fracture')
 finally:
  print(errors,p.inner_text('#status'))
  b.close()
