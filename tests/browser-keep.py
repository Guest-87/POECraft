"""保留：模擬中的每一種工藝都不得變動保留的詞綴，規劃則不受保留影響。價格為測試用假設。"""
from playwright.sync_api import sync_playwright
import functools,http.server,json,os,shutil,threading
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory='web'))
threading.Thread(target=server.serve_forever,daemon=True).start()
fixture=json.load(open('tests/recovery-prices.json',encoding='utf-8'))
# 逐一執行畫面上能選到的工藝（含預兆組合），每項重複數次。
SWEEP="""([keep,extra,times])=>{
 Object.assign(current(),extra)
 locked=keep.map(n=>current().mods[n]);historyLocks[log.length]=[...locked]
 const want=locked.map(m=>JSON.stringify(m)),bad=[],used=new Set(),reasons=new Set()
 const check=(name,next)=>{
  used.add(name)
  const left=next.mods.map(({kept,...m})=>JSON.stringify(m))
  if(!want.every(text=>left.includes(text)))bad.push(name)
 }
 const item=simItem()
 const all=[...['finishing','quality','corruption','socket','liquid','essence','alchemy'].flatMap(kind=>{selection=null;return choicesFor(kind,item)}),...boneChoices(item),...bloodChoices(item),...vaalChoices(item),
  corruptionPreview(item,false),corruptionPreview(item,true)]
 for(const e of essenceRulesFor(item).filter(r=>r.mode==='replace'))for(const side of sides)all.push(essenceChoice(item,e,side))
 for(const a of actions(item)){
  action=a;selection=null
  for(const side of [null,...sides])for(const double of [false,true])if(double?a===3||a===4:a>=2)all.push(omenChoice(item,side,double))
  if(a===5)all.push(whittlingChoice(item))
  const rows=outcomes(item,a)
  if(rows.length)for(let n=0;n<times*4;n++)check(coins[a],roll(item,a,rows))
 }
 for(const c of all){
  if(c.reason){reasons.add(c.reason);continue}
  const name=c.kind+' '+(c.label||c.name)
  if(c.kind==='bone'&&c.open){
   if(c.putrefaction)for(let n=0;n<times;n++)check(name,putrefaction(item,1+n%putrefactionLimit(item)))
   else for(const b of desecrationBranches(item,c.side,c.name.startsWith('古老'),c.variant))check(name,b.item)
   continue
  }
  for(let n=0;n<times;n++){let next;try{next=c.run()}catch(e){bad.push(name+' '+e.message);break}
   check(name,next);if(c.kind==='blood')check('重鑄',reforgePending(next))}
 }
 selection=null
 return {bad:[...new Set(bad)],used:[...used],reasons:[...reasons]}
}"""
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE') or shutil.which('chromium'))
 p=b.new_page(viewport={'width':1360,'height':1000},device_scale_factor=float(os.environ.get('SCALE','1')))
 p.set_default_timeout(15000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.route('**/*',lambda r:r.continue_() if '127.0.0.1' in r.request.url else r.abort())
 p.goto('http://127.0.0.1:%d/index.html'%server.server_port)
 shot=lambda name:os.environ.get('SHOT') and p.screenshot(path=os.environ['SHOT']+'-'+name+'.png')
 p.evaluate("quotes=>{names.forEach((n,k)=>{prices[k]=quotes[n]>0?quotes[n]:300});prices[6]=792}",fixture['prices'])
 # 依詞池組出稀有裝備，每側取前幾類的最低階。
 make=lambda base,pre,suf,rarity=2:p.evaluate("""([base,pre,suf,rarity])=>{let item={...create(base,82),rarity}
  for(const [side,n] of [['prefix',pre],['suffix',suf]])for(let k=0;k<n;k++)item=roll(item,3,normalize(pool({...item,rarity:2},rareCap({...item,rarity:2})).filter(o=>o.f.side===side)),()=>.3)
  loadItem({...item,rarity});return current().mods.length}""",[base,pre,suf,rarity])
 seen=set()
 enchant={'corrupted':True,'block':'已汙染 · 一般工藝已停止'}
 for base,keep in [('鐵鍛脛甲',[0,3]),('鐵鍛脛甲',[1,2,4]),('紅寶石',[0,2]),('紅寶石',[1]),('調和法杖',[1,4])]:
  jewel=base=='紅寶石'
  assert make(base,2 if jewel else 3,2 if jewel else 3)==(4 if jewel else 6)
  r=p.evaluate(SWEEP,[keep,{},12]);assert not r['bad'],r['bad'];seen|=set(r['used'])
  assert not [x for x in r['reasons'] if '請先解除' in x or '可能移除保留' in x],r['reasons']
 assert make('鐵鍛脛甲',1,1)==2
 r=p.evaluate(SWEEP,[[0],{},12]);assert not r['bad'],r['bad'];seen|=set(r['used'])
 assert make('鐵鍛脛甲',1,1,1)==2
 r=p.evaluate(SWEEP,[[0],{},12]);assert not r['bad'],r['bad'];seen|=set(r['used'])
 # 已汙染：奉獻寶珠會移除一條，瓦爾虹吸器會改動所有詞綴。
 for base,n in [('鐵鍛脛甲',3),('金光戒指',3)]:
  make(base,n,n)
  row=p.evaluate("enchantRows(current()).filter(r=>upgradedEnchant(r)).map(r=>rollEnchant(r,()=>.5))[0]")
  r=p.evaluate(SWEEP,[[0,4],{**enchant,'corruptionEnchants':[row]},12]);assert not r['bad'],r['bad'];seen|=set(r['used'])
 for word in ['無效石','混沌石','崇高石','削切之兆','essence','liquid','blood','重鑄','bone 腐敗之兆','corruption','finishing','alchemy','奉獻寶珠','瓦爾虹吸器','socket','策匠石']:
  assert any(word in name for name in seen),(word,sorted(seen))
 print('sweep',len(seen))
 # 破裂石只從未保留的詞綴挑選，門檻仍以整件裝備計算；保留不算破裂。
 make('鐵鍛脛甲',2,2)
 assert p.evaluate("""()=>{locked=[current().mods[0],current().mods[1],current().mods[2]];const f=fractureAnalysis(simItem());return [f.legal,f.eligible.length,simItem().mods.some(m=>m.fractured),fractureAnalysis(current()).eligible.length]}""")==[True,1,False,4]
 # 畫面操作：保留後使用無效石，保留的詞綴留在裝備上，按鈕與外框都看得出來。
 make('鐵鍛脛甲',2,2);p.evaluate("()=>{locked=[];historyLocks=[[]];action=4;render()}")
 p.click('#sim');keep=p.evaluate('current().mods[0].text')
 p.click('[data-lock="0"]')
 line=p.locator('#gear .kept');assert line.count()==1 and keep.split()[0] in line.inner_text() and '已保留' in line.inner_text(),(keep,line.all_inner_texts())
 assert p.evaluate("getComputedStyle(document.querySelector('#gear .kept')).borderColor")!=p.evaluate("""()=>{const d=document.createElement('div');d.className='line marked';$('gear').append(d);const c=getComputedStyle(d).borderColor;d.remove();return c}""")
 shot('gear')
 p.click('#tools [data-action="4"]');assert '保留的詞綴不會變動' in p.inner_text('#hint')
 assert p.evaluate('options.length')==3 and abs(p.evaluate('options[0].p')-1/3)<1e-9
 for left in (3,2,1):
  p.click('#apply');assert p.evaluate('current().mods.length')==left and p.evaluate('current().mods[0].text')==keep
 assert p.evaluate("current().mods.every(m=>!('kept' in m))") and p.evaluate('locked[0]===current().mods[0]')
 p.click('#tools [data-action="4"]')
 assert p.locator('#apply').is_disabled() and '除了保留的詞綴，沒有可以變動的詞綴' in p.inner_text('#hint')
 # 復原會還原當時的保留，取消保留後無效石照常可用。
 p.click('#undo');assert p.locator('#gear .kept').count()==1
 p.click('[data-lock="0"]');assert p.locator('#gear .kept').count()==0 and p.evaluate('options.length')==2
 # 規劃與實戰不看保留，機率與成本不變；起始裝備旁說明只用於模擬。
 make('鐵鍛脛甲',2,2);p.evaluate("()=>{locked=[current().mods[0]];historyLocks=[[...locked]];render()}")
 payload=p.evaluate("JSON.stringify(planningPayload())")
 assert '"kept"' not in payload and p.evaluate('planningPayload().locked.length')==0
 # 目標已在裝備上時，路線的隨機移除步驟列出風險；破裂後不再列出。
 risk="""([items,fractured])=>{const item={...current(),mods:current().mods.map((m,n)=>n===0?{...m,fractured}:m)},m=item.mods[0]
  return targetRisks(item,items,[{key:m.key,title:m.text,side:m.side,tier:0,min:0}]).map(x=>+x.p.toFixed(6))}"""
 assert p.evaluate(risk,[['無效石'],False])==[.25] and p.evaluate(risk,[['無效石'],True])==[]
 assert p.evaluate(risk,[['左旋抺除之兆','混沌石'],False])==[.5] and p.evaluate(risk,[['右旋廢止之兆','無效石'],False])==[]
 assert p.evaluate(risk,[['光明之兆','無效石'],False])==[] and p.evaluate(risk,[['崇高石'],False])==[]
 # 10,000 次試算套用保留。混沌石可換掉三條，保留的目標必定留下。
 p.evaluate("()=>{const m=current().mods[0];goals=[{key:m.key,title:m.text,side:m.side,tier:0,min:0}];need=1;action=5;render()}")
 p.click('#backOdds') if p.locator('#backOdds').is_visible() else None
 p.evaluate("$('batch').click()");p.wait_for_function("()=>/單步達標/.test($('batchResult').textContent)",timeout=60000)
 text=p.evaluate("$('batchResult').textContent");assert '10000 / 10,000' in text and '已依保留計算' in text,text
 p.evaluate("()=>{locked=[];historyLocks=[[]];render();$('batch').click()}");p.wait_for_function("()=>/單步達標 [0-9]{4} /.test($('batchResult').textContent)",timeout=60000)
 assert '保留' not in p.evaluate("$('batchResult').textContent")
 # 路線頁：說明保留的範圍，並標出可能移除既有目標的步驟。
 make('鐵鍛脛甲',3,1)
 p.evaluate("""()=>{const m=current().mods[0];locked=[m];historyLocks=[[m]]
  const row=pool({...current(),mods:[m]},rareCap(current())).find(o=>o.f.side==='prefix'&&!current().mods.some(x=>modGroupConflict(x,o.f)))
  goals=[familyGoal(current(),goalFamilies(current()).find(f=>f.key===m.key)),familyGoal(current(),goalFamilies(current()).find(f=>f.key===row.f.key))];need=2;render()}""")
 p.click('#routePlan');p.wait_for_selector('#routeItem [data-keep-note]')
 # 起始裝備沿用模擬的樣式並置中，但只供檢視，也不標示保留。
 assert p.evaluate("""()=>{const box=$('routeItem'),view=box.querySelector('.gear-view'),mid=r=>(r.left+r.right)/2
  const lines=[...view.querySelectorAll('.line span')]
  return lines.length>0&&!box.querySelector('button,.kept')&&[view,...lines].every(el=>Math.abs(mid(el.getBoundingClientRect())-mid(box.getBoundingClientRect()))<2)}""")
 p.click('#calc');p.wait_for_selector('.route-step',timeout=100000)
 assert p.locator('[data-target-risk]').count()>=1 and '此步可能移除已有的目標' in p.locator('[data-target-risk]').first.inner_text()
 shot('route')
 assert not errors,errors
 b.close()
server.shutdown()
print('PASS keep')
