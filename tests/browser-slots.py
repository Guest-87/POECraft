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
 # 部位專屬工藝：每個部位只出現適用的列與通貨。
 view=lambda slug,extra='':p.evaluate('''([slug,extra])=>{
  const base=BASES[slug].find(b=>!create(b,82).block)||BASES[slug][0]
  loadItem(Object.assign({...create(base,82),rarity:magicOnly(slug)?1:2},extra?eval('('+extra+')')(base):{}))
  return {rows:[...$('craftRows').children].map(b=>b.dataset.section),tiles:[...$('tools').children].map(b=>b.dataset.material||'#'+b.dataset.action),
   title:$('craftRows').querySelector('[data-section=liquid]')?.textContent||''}}''',[slug,extra])
 armour=['omen','essence','socket','quality']
 for slug,rows in {'Boots_str':armour,'Body_Armours_int':armour,'Bows':armour,'Wands':armour,'Tower_Shields':armour,'Foci':armour[:3],
  'Rings':['omen','essence','quality'],'Amulets':['omen','essence','liquid','quality'],'Belts':['omen','essence'],'Quivers':['omen','essence'],
  'Ruby':['omen','liquid','quality'],'Time-Lost_Diamond':['omen','liquid','quality'],'Life_Flasks':['omen','quality'],'Charms':['omen'],'Historic_Jewels':['omen']}.items():
  assert view(slug)['rows']==rows,(slug,view(slug)['rows'])
 assert view('Amulets')['title'].startswith('滴注') and view('Ruby')['title'].startswith('液態情感')
 assert p.is_hidden('#baseSocketLabel')
 flask=view('Life_Flasks')['tiles'];assert not {'#2','#3','#5','煉金石','機會石'}&set(flask) and {'#1','#4'}<=set(flask)
 # 目標、自製基底與機率清單的階級一律由 T1 開始，「不限階級」在最上面。
 tiers=p.evaluate('''()=>{const bad=[];let n=0
  const check=(name,list)=>{n++;if(list.some((t,k)=>k&&t<=list[k-1])||list[0]!==1)bad.push(name+' '+list)}
  for(const slug of ['Gloves_str','Boots_str','Helmets_str','Body_Armours_str','Rings','Wands']){
   loadItem(create(BASES[slug].find(b=>baseMap[b]===slug&&!create(b,82).block),82))
   for(const option of $('family').options){$('family').value=option.value;$('family').dispatchEvent(new Event('change',{bubbles:true}))
    const list=[...$('tier').options];// 汙染附魔、奉獻附魔與鑲嵌物沒有階級，只顯示範圍且不能選。
    if(rows()[option.value]?.finish){if(list.length!==1||!$('tier').disabled||!/^(範圍 .|固定效果)/.test(list[0].text))bad.push(option.text);continue}
    if(list[0].text!=='不限階級')bad.push(option.text)
    if(list.length>1)check(option.text,list.slice(1).map(o=>+o.value))}}
  let glove={...create(BASES.Gloves_str[0],82),rarity:2};glove=withSocketSlots(glove,[{id:'Kolrs_Hunt',...SOCKETABLES.items.Kolrs_Hunt,...SOCKETABLES.pools.Gloves_str.Kolrs_Hunt}])
  const own=new Map();for(const {family,tier} of customBaseChoices(glove))own.set(family.key,[...(own.get(family.key)||[]),tier.displayTier])
  for(const [key,list] of own)check(key,list)
  loadItem(glove);document.querySelector('#tools [data-action="3"]').click()
  const odds=[...document.querySelectorAll('#odds details')].map(d=>[...d.querySelectorAll('.line span')].map(e=>+e.textContent.match(/^T(\\d+)/)[1]))
  for(const list of odds)check('機率',list)
  loadItem(create(BASES.Rings[0],1));const low=[...$('tier').options].at(1).text
  return {n,bad,odds:odds.length,low}}''')
 assert not tiers['bad'] and tiers['n']>300 and tiers['odds']>20 and '需物等' in tiers['low'],tiers
 # 戒指已有插槽時才顯示插槽列與萃取石。
 assert 'socket' in view('Rings',"()=>({sockets:[null]})")['rows']
 corrupted="()=>({corrupted:true,block:'已汙染',extra:['已汙染']})"
 ring,boots=view('Rings',corrupted),view('Boots_str',corrupted)
 assert {'瓦爾虹吸器','卡瑪薩奉獻寶珠'}<=set(ring['tiles']) and '萃取石' not in ring['tiles']
 assert '萃取石' in boots['tiles'] and '瓦爾虹吸器' not in boots['tiles']
 # 部位可用但狀態不能用：保留顯示並說明原因。
 assert boots['rows']==armour
 p.click('#craftRows [data-section=quality]');assert '已汙染' in p.inner_text('#pickList') and not p.locator('#pickList button:enabled').count()
 if os.environ.get('SHOT'):p.keyboard.press('Escape');view('Rings');p.screenshot(path=os.environ['SHOT'])
 assert not errors,errors
 b.close()
print('PASS socket counts and slot-specific crafts')
