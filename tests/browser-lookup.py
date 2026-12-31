# 詞綴查詢：標籤、即時搜尋、展開內容、傳奇區與加入目標。
from playwright.sync_api import sync_playwright
import functools,http.server,os,shutil,threading
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory='web'))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE') or shutil.which('chromium'))
 p=b.new_page(viewport={'width':1450,'height':900});p.set_default_timeout(10000)
 errors=[];p.on('pageerror',lambda e:errors.append(e));requests=[];p.on('request',lambda r:requests.append(r.url))
 p.goto('http://127.0.0.1:%d/index.html'%server.server_port)
 shot=lambda name:os.environ.get('SHOTS') and p.screenshot(path=os.environ['SHOTS']+'/'+name+'.png')
 cards=lambda:p.locator('.lookup-mod summary>span').evaluate_all('els=>els.map(e=>e.textContent)')
 count=lambda:p.locator('.lookup-mod').count()
 card=lambda title:p.locator('.lookup-mod').filter(has=p.locator('summary>span',has_text=title)).first
 def expand(title):
  row=card(title);row.locator('summary').click();row.locator('.lookup-block').first.wait_for();return row
 p.evaluate("loadItem(create(BASES.Rings.find(n=>baseMap[n]==='Rings'),82))")
 p.click('#modLookupOpen');total=count()
 assert total>1500 and not p.locator('#library').is_visible() and not any('uniques.js' in u for u in requests)
 # 標籤可多選，只留同時具有的詞綴。
 p.click('#lookupTags [data-tag=cold]');cold=count();assert 0<cold<total
 p.click('#lookupTags [data-tag=resistance]');both=count();assert 0<both<cold
 assert p.locator('#lookupTags [data-tag=minion] small').count()==0 or int(p.inner_text('#lookupTags [data-tag=minion] small'))>0
 row=expand('+(41—45)%冰冷抗性')
 text=row.inner_text();assert '後綴' in text and '基礎' in text and 'T1' in text and '41～45' in text and '82' in text and '戒指' in text and '手套（全部類型）' in text,text
 shot('ordinary')
 # 加入目標：目前裝備可直接加入，重複時拒絕。
 row.locator('[data-add="1"]').first.click()
 assert p.evaluate("goals.length===1&&goals[0].tier===2&&goals[0].title==='+#%冰冷抗性'&&current().base===BASES.Rings[0]"),p.inner_text('#status')
 row.locator('[data-add="0"]').first.click();assert '已存在' in p.inner_text('#status') and p.evaluate('goals.length')==1
 p.click('#lookupTags [data-tag=""]')
 # 右鍵排除、任一符合與物等範圍。
 tag=lambda t:p.locator('#lookupTags [data-tag="%s"]'%t)
 tag('cold').click(button='right');assert count()==total-cold and '不含' in tag('cold').inner_text();tag('cold').click(button='right');assert count()==total
 tag('cold').click();p.click('#lookupTags [data-mode=any]');tag('fire').click();assert count()>cold;p.click('#lookupTags [data-mode=all]');assert 0<count()<cold;tag('').click()
 p.fill('#lookupLow','80');assert 0<count()<total;p.fill('#lookupLow','');assert count()==total
 p.click('#lookupFold');assert p.locator('.lookup-col[open]').count()==0;p.click('#lookupFold');assert p.locator('.lookup-col:not([open])').count()==0
 # 逐字搜尋：冷 → 冷卻 → 刪字，沒有結果的標籤隱藏。
 p.click('#lookupFind');p.keyboard.type('冷');one=cards();assert one and all('冷' in t for t in one)
 p.keyboard.type('卻');two=cards();assert 0<len(two)<len(one) and all('冷卻' in t for t in two) and '冷卻' in p.locator('.lookup-mod mark').all_inner_texts()
 assert p.locator('#lookupTags button').count()<20
 p.keyboard.press('Backspace');assert cards()==one
 p.fill('#lookupFind','');assert count()==total
 cdp=p.context.new_cdp_session(p);p.click('#lookupFind')
 cdp.send('Input.imeSetComposition',{'text':'ㄌㄥ','selectionStart':2,'selectionEnd':2});assert count()==total
 cdp.send('Input.insertText',{'text':'冷'});assert cards()==one
 p.fill('#lookupFind','movement speed');assert '移動速度' in ''.join(cards())
 # 不適用的部位要選基底，會建立新裝備。
 p.fill('#lookupFind','移動速度');row=expand('%移動速度')
 block=row.locator('.lookup-block').first;block.locator('[data-add="0"]').click();assert '沒有這條詞綴' in p.inner_text('#status') and p.evaluate('goals.length')==1
 block.locator('select').evaluate("e=>{e.value='鐵鍛脛甲';e.dispatchEvent(new Event('change',{bubbles:true}))}")
 block.locator('[data-add="0"]').click();assert p.evaluate("current().base==='鐵鍛脛甲'&&goals.length===1&&goals[0].tier===1"),p.inner_text('#status')
 # 只有部分基底能有的詞綴會註明，選單也只列可用的基底。
 p.fill('#lookupFind','+#全部火焰法術技能等級'.replace('#','').replace('+',''));row=expand('全部火焰法術技能等級');assert '部分基底才有' in row.inner_text();shot('limited')
 # 篩選部位與前後綴。
 p.fill('#lookupFind','')
 p.locator('#lookupPart').evaluate("e=>{e.value='戒指';e.dispatchEvent(new Event('change',{bubbles:true}))}");rings=count();assert 0<rings<total
 p.select_option('#lookupSide','prefix');assert 0<count()<rings
 p.select_option('#lookupSide','');p.locator('#lookupPart').evaluate("e=>{e.value='';e.dispatchEvent(new Event('change',{bubbles:true}))}")
 pick=lambda select,value:p.locator(select).evaluate("(e,v)=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))}",value)
 # 編年史版面：每個來源左前綴、右後綴，可收合，同組放在互斥下。
 pick('#lookupPart','爪');box=lambda s:p.locator('[data-section="%s"]'%s)
 assert box('normal').locator('.lookup-col.prefix .lookup-mod').count()==8 and box('normal').locator('.lookup-col.suffix .lookup-mod').count()==13
 left,right=[box('normal').locator('.lookup-col.'+side).bounding_box() for side in ('prefix','suffix')]
 assert left['x']+left['width']<=right['x'] and abs(left['y']-right['y'])<2
 # 列上只有詞綴與標籤，不顯示階級數、等級與比重。
 assert p.locator('#modLookup .lookup-mod summary>em').count()==0 and '比重' not in p.locator('#modLookup').text_content()
 thrud=box('rune:索魯德的強權');assert thrud.locator('.lookup-exclusive .lookup-mod').count()==4 and '毀滅' not in thrud.inner_text()
 shot('claws')
 box('normal').locator('.lookup-col.prefix>summary').click();assert not box('normal').locator('.lookup-col.prefix .lookup-mod').first.is_visible()
 p.click('#lookupTags [data-tag=fire]');assert not box('normal').locator('.lookup-col.prefix .lookup-mod').first.is_visible()
 box('normal').locator('.lookup-col.prefix>summary').click();p.click('#lookupTags [data-tag=""]')
 # 細分部位、鑲嵌物與來源篩選。
 pick('#lookupPart','slug:Gloves_str');assert p.locator('[data-section="rune:克洛爾的狩獵"]').count()==1 and box('normal').locator('.lookup-mod').count()>10
 pick('#lookupPart','')
 for source in ['upgrade','corruption','essence','abyss','Rune','UniqueRune','SoulCore','Idol','bonded']:
  pick('#lookupSource',source);assert p.locator('.lookup-section').count()==1 and count()>10,source
 pick('#lookupSource','Idol');row=expand('特盧達納魔偶');assert '命定效果' in row.inner_text() and '權杖' in row.inner_text();shot('idol')
 # 選了部位，鑲嵌物只用該部位的效果搜尋與顯示。
 pick('#lookupPart','權杖');p.fill('#lookupFind','中毒影響');assert count()==0
 pick('#lookupPart','爪');assert count()==1
 p.fill('#lookupFind','');pick('#lookupPart','');pick('#lookupSource','')
 # 傳奇區。
 p.click('[data-kind=unique]');p.wait_for_selector('.lookup-mod');assert count()>1000
 for word in ['高級冰川親和','高階冰川親和','Greater Glacial']:
  p.fill('#lookupFind',word);assert count()==1 and '高階冰川親和' in cards()[0],(word,cards())
 expand('高階冰川親和');text=card('高階冰川親和').inner_text();assert '蒼白君主的號令' in text and '珠寶' in text
 shot('affinity')
 p.fill('#lookupFind','');p.click('#lookupTags [data-tag=cold]');p.fill('#lookupFind','冰冷抗性')
 row=expand('+#%冰冷抗性');assert '梅吉諾德的力量泉源' in row.inner_text() and '(30～45)' in row.inner_text()
 shot('unique')
 # 離開後版面還原，再加入實戰。
 p.click('#sim');assert p.locator('#library').is_visible() and not p.locator('#modLookup').is_visible()
 p.click('#modLookupOpen');p.click('[data-kind=ordinary]');p.click('[data-target=combat]');p.fill('#lookupFind','最大生命')
 row=p.locator('[data-row="n|+#最大生命|normal|prefix"]');row.locator('summary').click();row.locator('.lookup-block').first.wait_for();row.locator('[data-add="0"]').first.click()
 assert p.locator('#combatPanel').is_visible() and p.evaluate("combatStash&&goals.length===2&&combatStash.goals.length===1"),p.inner_text('#status')
 p.click('#modLookupOpen');assert p.locator('#modLookup').is_visible() and p.evaluate('!combatStash&&goals.length===1')
 # 一般區每一列都能對應到目標，不能時才報錯。
 missing=p.evaluate("""()=>{const bad=[];let n=0
  for(const mod of ordinaryMods())for(const block of mod.blocks){if(!canTarget(block))continue
   for(const slug of block.slugs){
    // 貪婪鎧甲的升級表含戒指附魔，但汙染表沒有對應的原始附魔，無從升級，因此不提供這個基底。
    if(block.source==='upgrade'&&slug==='Body_Armours_Grasping_Mail'&&!basesFor(mod,block,slug).able.length)continue
    n++;const base=basesFor(mod,block,slug).able[0];if(!base||!lookupFamily(create(base,82),mod,block,block.tiers[0]))bad.push([slug,block.source,mod.title].join('|'))}}
  return {n,bad}}""")
 assert missing['n']>4000 and not missing['bad'],missing['bad'][:20]
 p.set_viewport_size({'width':1100,'height':760});p.fill('#lookupFind','');shot('narrow')
 assert not errors,errors
 b.close()
print('PASS modifier lookup tags, live search, unique affinities and goals')
