# 詞綴表：與下拉選單、目標清單同步，衝突的詞綴不能同時勾，實戰分頁也能用。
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
 load=lambda slug,level=82:p.evaluate("([s,l])=>loadItem(create(BASES[s].find(n=>baseMap[n]===s&&!create(n,l).block),l))",[slug,level])
 row=lambda title,section='':p.locator(("#modTable .table-section[data-section='%s'] "%section if section else '')+'.table-row').filter(has=p.locator('.table-name',has_text=title)).first
 box=lambda r:r.locator('[type=checkbox]')
 keys=lambda:p.evaluate('goals.map(g=>g.key)')
 def until(script):
  for _ in range(100):
   if p.evaluate(script):return
   p.wait_for_timeout(20)
  raise AssertionError(script)
 def click(r,count):
  box(r).click();until('goals.length===%d'%count)
 # 全部部位：每條可達成的目標都在表內，不重複、有分區。
 bad=p.evaluate("""()=>{const bad=[];for(const slug of Object.keys(BASES))for(const level of [20,82]){
  const base=BASES[slug].find(n=>baseMap[n]===slug&&!create(n,level).block);if(!base)continue
  loadItem(create(base,level));const list=tableRows(current()),keys=new Set(list.map(r=>r.key))
  if(keys.size!==list.length)bad.push(slug+' 重複')
  for(const f of rows())if((sideName[f.side]||f.finish)&&!keys.has(f.key)&&(f.essenceOnly||f.finish==='socket'||f.tiers.some(t=>t.ilvlReq<=level)))bad.push(slug+' 缺少 '+f.key)
  for(const r of list)if(!MOD_SECTION_NAMES[r.section]||!r.title||/undefined|NaN|[{|]/.test(r.title+JSON.stringify(tableBest(r)))||r.tiers.some((t,n)=>t.ilvlReq>level||n&&t.displayTier<=r.tiers[n-1].displayTier))bad.push(slug+' '+r.key)
 }return bad}""")
 assert not bad,bad[:10]
 load('Gloves_str');p.click('#routePlan')
 assert p.locator('#family').count()==1 and p.locator('#add').is_visible()
 p.click('#modTableOpen')
 assert p.locator('#modTable .table-rail button').first.inner_text().startswith('一般') and p.locator('#modTable .table-cols').first.locator('.table-col').count()==2
 # 勾選、改階級、取消。
 life=row('最大生命','normal');click(life,1)
 assert box(life).is_checked() and '最大生命' in p.locator('#goals').text_content() and '最大生命' in p.inner_text('#modTable .table-picked')
 life.locator('.table-open').click()
 labels=life.locator('.table-tier>span').all_inner_texts();assert labels[:2]==['不限階級','T1'] and labels[2]=='T2 以上',labels
 life.locator("[type=radio][value='2']").click();assert p.evaluate('goals.length===1&&goals[0].tier===2') and 'T2 以上' in life.locator('.table-name').inner_text()
 # 未勾選的詞綴選了階級就會勾起來。
 armour=row('護甲','normal');armour.locator('.table-open').click();armour.locator("[type=radio][value='1']").click()
 assert p.evaluate('goals.length===2&&goals[1].tier===1') and box(armour).is_checked()
 # 前綴滿三條後，其餘前綴不能勾並說明原因。
 free=lambda side:p.locator('#modTable .table-section[data-section=normal] .table-col.%s .table-row:not(.picked):not(.blocked)'%side)
 click(free('prefix').first,3);assert free('prefix').count()==0
 blocked=p.locator('#modTable .table-section[data-section=normal] .prefix .table-row.blocked').first
 box(blocked).click(force=True);until("document.querySelector('#modTable .table-note').textContent!==''")
 assert '只會出現一條' in p.inner_text('#modTable .table-note') or '前綴最多 3 條' in p.inner_text('#modTable .table-note');assert len(keys())==3 and not box(blocked).is_checked()
 click(life,2);assert free('prefix').count()>0 and p.inner_text('#modTable .table-note')==''
 # 同組：框在一起，勾一條後其餘不能勾，跨來源也一樣。
 group=p.locator('#modTable .table-group').first;assert '物品上只會出現一條' in group.locator('p').first.inner_text()
 p.evaluate('goals=[];need=1;render()');members=p.locator('#modTable .table-group').first.locator('.table-row')
 click(members.first,1);assert all('blocked' in c for c in members.evaluate_all('els=>els.slice(1).map(e=>e.className)'))
 assert '同組' in members.nth(1).get_attribute('title')
 cross=p.evaluate("""()=>{goals=[];const list=tableRows(current());for(const a of list)for(const b of list)if(a.section!==b.section&&modGroupConflict(a.family,b.family)){addTableGoal(a.key);const reason=tableConflict(current(),b.family);goals=[];return reason}}""")
 assert '同組' in cross
 for source,text in (('blood','只能有一條血鍛'),('abyss','只能有一條褻瀆')):
  reason=p.evaluate("""source=>{goals=[];const list=tableRows(current()).filter(r=>r.section===source);for(const a of list)for(const b of list)if(a!==b&&!modGroupConflict(a.family,b.family)){addTableGoal(a.key);const r=tableConflict(current(),b.family);goals=[];return r}}""",source)
  assert text in reason,reason
 # 汙染附魔、奉獻附魔與鑲嵌物也能勾，並說明需要的工藝。兩個附魔不能並存。
 p.evaluate('goals=[];need=1;render()')
 enchants=p.locator('#modTable .table-section[data-section=corruption] .table-row');click(enchants.first,1)
 assert p.evaluate("goals[0].finish==='enchant'") and 'blocked' in enchants.nth(1).get_attribute('class') and '一個' in enchants.nth(1).get_attribute('title')
 enchants.first.locator('.table-open').click();assert '瓦爾寶珠' in enchants.first.locator('.table-tiers').inner_text()
 click(enchants.first,0);click(p.locator('#modTable .table-section[data-section=Rune] .table-row').first,1);assert p.evaluate("goals[0].finish==='socket'")
 p.evaluate('goals=[];need=1;render()')
 # 搜尋即時篩選，中文、標籤與英文都可以。
 p.evaluate('render()');total=p.locator('#modTable .table-row').count()
 p.click('#modTable .table-find');p.keyboard.type('冰');some=p.locator('#modTable .table-row').count();assert 0<some<total
 p.keyboard.type('冷');assert 0<p.locator('#modTable .table-row').count()<=some and p.locator('#modTable .table-name mark').first.inner_text()=='冰冷'
 p.fill('#modTable .table-find','maximum life');assert row('最大生命').count()==1
 p.fill('#modTable .table-find','沒有這種詞');assert '查無符合' in p.inner_text('#modTable .table-list')
 p.fill('#modTable .table-find','');assert p.locator('#modTable .table-row').count()==total
 # 前後綴、物等範圍與標籤篩選。
 rows_in=lambda:p.locator('#modTable .table-row').evaluate_all('els=>els.map(e=>e.dataset.key)')
 p.locator('#modTable [data-side=prefix]').click();assert p.locator('#modTable .table-col.suffix').count()==0 and 0<len(rows_in())<total;p.locator('#modTable [data-side=""]').click()
 levels=p.locator('#modTable .table-levels input');levels.nth(0).fill('60');levels.nth(1).fill('70')
 if life.locator('.table-tier').count()==0:life.locator('.table-open').click()
 shown=life.locator('.table-tier small').all_inner_texts();assert shown and all(60<=int(t.split()[-1])<=70 for t in shown),shown
 levels.nth(0).fill('');levels.nth(1).fill('');assert len(rows_in())==total
 tags=lambda key:set(p.evaluate("k=>tableRows(current()).find(r=>r.key===k).tags",key));tag=lambda t:p.locator('#modTable .tag-filter [data-tag="%s"]'%t)
 p.locator('#modTable .table-tag-menu summary').click()
 tag('cold').click();cold=rows_in();assert cold and all('cold' in tags(k) for k in cold)
 left=int(tag('damage').locator('small').inner_text());tag('damage').click();both=rows_in();assert len(both)==left and all({'cold','damage'}<=tags(k) for k in both)
 p.locator('#modTable .tag-filter [data-mode=any]').click();either=rows_in();assert len(either)>=len(cold) and all({'cold','damage'}&tags(k) for k in either)
 tag('damage').click(button='right');rest=rows_in();assert rest and all('cold' in tags(k) and 'damage' not in tags(k) for k in rest) and '不含' in tag('damage').inner_text()
 p.locator('#modTable [data-show]').uncheck();assert p.locator('#modTable .table-tags').first.is_hidden();p.locator('#modTable [data-show]').check()
 p.locator('#modTable .tag-filter [data-tag=""]').click();assert len(rows_in())==total
 p.locator('#modTable .table-find').click();assert p.locator('#modTable .tag-filter').is_hidden()
 p.locator('#modTable .table-fold').click();assert p.locator('#modTable .table-section[open]').count()==0
 p.locator('#modTable .table-fold').click();assert p.locator('#modTable .table-section:not([open])').count()==0
 # 左側來源跳到該區。
 p.locator('#modTable .table-rail button',has_text='褻瀆').click()
 until("document.querySelector('#modTable .table-rail .active').dataset.jump==='abyss'||document.querySelector('#modTable .table-list').scrollTop+document.querySelector('#modTable .table-list').clientHeight>=document.querySelector('#modTable .table-list').scrollHeight-2")
 # 下拉選單新增的目標，表內也會勾起；目標清單移除後取消。
 p.locator('#modTableDialog .close').click()
 key=p.evaluate("(()=>{const s=document.querySelector('#family');s.value=[...s.options][3].value;s.dispatchEvent(new Event('change'));return rows()[s.value].key})()")
 p.click('#add');assert keys()==[key]
 p.click('#modTableOpen');assert p.evaluate("[...document.querySelectorAll('.table-row.picked')].map(e=>e.dataset.key)")==[key]
 p.locator('#modTable .table-picked [data-drop]').click();assert keys()==[] and p.locator('#modTable .table-row.picked').count()==0
 p.locator('#modTableDialog .close').click()
 # 物等限制：低物等只列能有的階級。
 load('Gloves_str',20);p.click('#modTableOpen');assert p.locator('#modTable .table-section[data-section=normal] .table-range small').count()>0
 p.locator('#modTableDialog .close').click()
 # 實戰分頁使用自己的裝備與目標。
 load('Rings');p.click('#combat')
 if p.locator('#modTableOpen').is_visible():
  p.click('#modTableOpen');click(p.locator('#modTable .table-row').first,1);p.locator('#modTableDialog .close').click()
  chosen=keys();p.click('#routePlan');assert keys()==[];p.click('#combat');assert keys()==chosen
 else: raise AssertionError('實戰分頁沒有詞綴表按鈕')
 assert not errors,errors
 b.close()
