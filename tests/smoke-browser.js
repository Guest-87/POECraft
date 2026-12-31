'use strict'
// 在 Chromium 執行 smoke.js，以假的 WebView2 host 回應。不需 Windows，但不能取代 smoke.ps1。
// 需要 Playwright；SMOKE_CHANNEL=msedge 可改用已安裝的 Edge。沒有離線圖片或字型時，以占位圖片代替，只檢查介面與工藝流程。
const fs=require('node:fs'),path=require('node:path'),{chromium}=(()=>{try{return require('playwright')}catch{return require('playwright-core')}})()
const web=path.resolve(__dirname,'../web'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.ttf':'font/ttf'}
const pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64')
// 依編年史行情頁格式產生的假資料，只用來走完更新流程。
function market(unit){
 const stamp=age=>new Date(Date.now()-age*36e5+8*36e5).toISOString().slice(0,13).replace('T',' ')+':00:00 GMT+8'
 const dates=[5,4,3,2].map(stamp),chart=(title,rate)=>'c.setOption('+JSON.stringify({title:{text:title},xAxis:[{data:dates},{data:dates}],series:[{name:'rate',data:dates.map(()=>rate)},{name:'volume traded',data:dates.map(()=>500)}]})+');\n'
 const row=(name,price)=>'<tr><td>1</td><td>'+name+'</td><td>'+price+'</td><td>'+unit+'</td><td>5000</td></tr>'
 return 'TW Realm Economy 24h volume traded\n'+(unit==='崇高石'?chart('崇高石 <-> 神聖石 hour',400)+chart('崇高石 <-> 混沌石 hour',12):'')+(unit==='崇高石'?row('蛻變石',.1)+row('瓦爾寶珠',2):row('無效石',.5))
}
;(async()=>{
 const browser=await chromium.launch(process.env.SMOKE_CHANNEL?{channel:process.env.SMOKE_CHANNEL}:{}),page=await browser.newPage({viewport:{width:1440,height:900}})
 let done
 const result=new Promise(resolve=>done=resolve)
 page.on('pageerror',error=>done('test:page error '+error.message))
 await page.exposeFunction('hostMessage',message=>{
  if(message==='hotkeyCheck')return page.evaluate(()=>window.hostListener({data:'hotkeyStatus\nCtrl+N 可註冊，Windows 占用檢查通過。'}))
  if(message==='rates')return page.evaluate(data=>{for(const [kind,html] of data)window.hostListener({data:kind+'\n'+html})},[['rates',market('崇高石')],['divineRates',market('神聖石')]])
  if(typeof message==='string'&&message.startsWith('historyRates'))return page.evaluate(()=>window.hostListener({data:'historyComplete\n'}))
  if(typeof message==='string'&&message.startsWith('test:'))done(message)
 })
 await page.addInitScript(()=>{window.chrome=window.chrome||{};window.chrome.webview={postMessage:m=>window.hostMessage(m),addEventListener:(type,fn)=>{window.hostListener=fn},removeEventListener(){}}})
 await page.route('**/*',route=>{
  const url=new URL(route.request().url())
  if(url.hostname!=='poecraft.invalid')return route.abort()
  const file=path.join(web,decodeURIComponent(url.pathname)),ext=path.extname(file)
  if(file.startsWith(web+path.sep)&&fs.existsSync(file))return route.fulfill({contentType:types[ext]||'application/octet-stream',body:fs.readFileSync(file)})
  const font=path.join(web,'fonts-cache/NotoSansTC.ttf')
  if(/\.(ttf|otf|woff2?)$/.test(ext)&&fs.existsSync(font))return route.fulfill({contentType:'font/ttf',body:fs.readFileSync(font)})
  return /\.(webp|png)$/.test(ext)?route.fulfill({contentType:'image/png',body:pixel}):route.fulfill({status:404,body:''})
 })
 await page.goto('https://poecraft.invalid/index.html')
 const version='v'+fs.readFileSync(path.join(__dirname,'../VERSION'),'utf8').trim()
 await page.evaluate(version=>{for(const data of ['updateVersion\n'+version,'hotkeyValue\nCtrl+N'])window.hostListener({data})},version)
 const timer=setTimeout(()=>done('test:timeout'),110000)
 await page.evaluate(source=>{(0,eval)(source)},fs.readFileSync(path.join(__dirname,'smoke.js'),'utf8'))
 const message=await result
 clearTimeout(timer)
 if(process.env.SMOKE_SHOT)await page.screenshot({path:process.env.SMOKE_SHOT})
 await browser.close()
 console.log(message.slice(5))
 if(!message.startsWith('test:PASS'))process.exit(1)
})().catch(error=>{console.error(error);process.exit(1)})
