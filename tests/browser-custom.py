# 自製基底：格子選部位、選基底、勾選詞綴與數值、插槽、稀有度與物等限制。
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
 def until(script):
  for _ in range(100):
   if p.evaluate(script):return
   p.wait_for_timeout(20)
  raise AssertionError(script)
 # 每個支援的部位都選得到，不含換界石等不支援的種類。
 p.click('#openCustomBase');p.click('#customSlotOpen')
 bad=p.evaluate("""()=>{const shown=new Set([...document.querySelectorAll('#customPickList [data-slug]')].map(e=>e.dataset.slug))
  return Object.keys(BASES).filter(slug=>!!usableBases(slug).length!==shown.has(slug))}""")
 assert not bad,bad
 text=p.inner_text('#customPickList');assert '換界石' not in text and '碑牌' not in text and '聖物' not in text
 # 每個部位都能建立，列出的詞綴預設值都合法。
 bad=p.evaluate("""()=>{const bad=[];for(const slug of Object.keys(BASES))if(usableBases(slug).length){
  Object.assign(custom,{base:usableBases(slug)[0],level:82,rarity:magicOnly(slug)?1:2,affixes:[],sockets:[]})
  for(const row of customRows(customItem()))for(const t of row.tiers)try{customItem([customTier(row.key,t.displayTier)])}catch(e){bad.push(slug+' '+row.key+' '+e.message)}
 }return bad}""")
 assert not bad,bad[:8]
 # 部位、能力值與基底。
 p.fill('#customPickFind','智力');slots=p.locator('#customPickList .slot-part [data-slug]').evaluate_all('els=>els.map(e=>e.dataset.slug)');assert slots and all('int' in s for s in slots),slots
 p.fill('#customPickFind','');p.locator('.slot-part [data-slug=Gloves_str]').click()
 assert '手套 · 護甲（力量底）' in p.inner_text('#customPickList h3');p.locator('.pick-bases button').first.click()
 assert p.locator('#customPicker').is_hidden() and p.evaluate("custom.base===usableBases('Gloves_str')[0]")
 # 勾選詞綴，改階級與數值。
 row=lambda title:p.locator('#customTable .table-row').filter(has=p.locator('.table-name',has_text=title)).first
 picked=lambda n:until("document.querySelectorAll('#customTable .table-picked [data-drop]').length===%d"%n)
 life=row('最大生命');life.locator('[type=checkbox]').click();picked(1);assert '前綴 1／3' in p.inner_text('#customTable .table-picked')
 life.locator('.table-open').click();life.locator('[type=radio][value="2"]').click();assert p.evaluate('custom.affixes[0].tierNumber')==2
 value=life.locator('[data-value="0"]');high=value.get_attribute('max');value.fill(high);value.press('Tab');assert p.evaluate('custom.affixes[0].values[0]')==float(high)
 value.fill('9999');value.press('Tab');assert '數值' in p.inner_text('#customTable .table-note') and value.input_value()==high
 # 同組與數量限制說明原因。
 p.evaluate("""()=>{for(const r of customRows(customItem()))if(r.side==='prefix')try{setCustomTier(r.key)}catch{};customTable.draw()}""");picked(3)
 assert p.locator('#customTable .prefix .table-row:not(.picked):not(.blocked)').count()==0
 reasons=p.locator('#customTable .prefix .blocked').evaluate_all('els=>els.map(e=>e.title)');assert reasons and all('同組' in t or '最多 3 條' in t for t in reasons)
 p.locator('#customTable .prefix .blocked [type=checkbox]').first.click(force=True);until("document.querySelector('#customTable .table-note').classList.contains('warn')");picked(3)
 # 稀有度與物等改變時移除不合法的詞綴並說明。
 p.select_option('#customRarity','1');picked(1);assert '已移除' in p.inner_text('#customTable .table-note')
 p.select_option('#customRarity','2');p.fill('#customLevel','10');p.locator('#customLevel').press('Tab');picked(0)
 assert p.evaluate('customRows(customItem()).every(r=>r.tiers.every(t=>t.ilvlReq<=10))')
 p.fill('#customLevel','82');p.locator('#customLevel').press('Tab')
 p.evaluate("""()=>{setCustomTier(customRows(customItem())[0].key);customTable.draw()}""");picked(1)
 p.select_option('#customSockets','2');p.click('#applyCustomBase')
 assert p.evaluate("current().mods.length===1&&current().rarity===2&&socketSlots(current()).length===2&&current().base===custom.base")
 # 最近使用；藥劑沒有稀有與插槽。
 p.click('#openCustomBase');p.click('#customSlotOpen');assert p.locator('.slot-recent [data-slug=Gloves_str]').count()==1
 p.locator('.slot-grid [data-slug=Life_Flasks]').click();p.locator('.pick-bases button').first.click()
 state=(p.input_value('#customRarity'),p.is_hidden('#customSocketLabel'),p.evaluate('custom.base'),p.evaluate('customItem().block'))
 assert p.input_value('#customRarity')=='1' and p.is_hidden('#customSocketLabel') and p.evaluate("document.querySelector('#customRarity').options[2].disabled"),state
 # 只有一種基底的部位直接選好。
 p.click('#customSlotOpen');p.locator('.slot-grid [data-slug=Ruby]').click();assert p.locator('#customPicker').is_hidden() and p.is_enabled('#applyCustomBase')
 assert not errors,errors
 b.close()
print('PASS custom base')
