'use strict'
// 正則搜尋：預設書籤逐條對照 1.0 碑牌詞綴，產生器輸出、數值範圍與書籤存取。
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
for(const name of ['regex-engine','regex-data','regex-presets'])vm.runInThisContext(fs.readFileSync('web/'+name+'.js','utf8'))
const E=vm.runInThisContext('RegexEngine'),presets=vm.runInThisContext('regexPresets()')
const fragments=vm.runInThisContext('TABLET_FRAGMENTS'),tablets=vm.runInThisContext('TABLET_PRESETS')
const fixture=JSON.parse(fs.readFileSync('tests/fixtures/tablet-mods.json','utf8'))
// 遊戲印出的數值：範圍取上下限，1 也會印成「一」。
const rolls=line=>[1,2].flatMap(n=>{const text=line.replace(/\((\d+)—-?(\d+)\)/g,'$'+n);return /額外的1個/.test(text)?[text,text.replace('額外的1個','額外的一個')]:[text]})
// 遊戲搜尋：空白分隔的每一段都要命中任一行，! 開頭為排除。
function search(query,lines){
 return (query.match(/"[^"]*"|[^\s"]+/g)||[]).every(term=>{
  term=term.replace(/^"|"$/g,'');const not=term.startsWith('!'),re=new RegExp(not?term.slice(1):term,'i')
  return lines.some(line=>re.test(line))!==not
 })
}
const pool=type=>[...fixture.common,...fixture.types[type]]
const tablet=(type,...mods)=>['物品種類: 碑牌','稀有度: 稀有','神話 密境',type,'物品等級: 82','在地圖內加入照耀區域','剩餘10次使用',...mods]
assert.equal(Object.values(fixture.types).flat().length+fixture.common.length,86)

// 每個片段只命中一條詞綴；保險箱兩條寫法相同，遊戲搜尋本來就分不開。
const used={}
for(const {type,rows} of tablets)for(const [,left,rights] of rows)for(const name of [left,...rights])(used[name]??=new Set()).add(type)
assert.deepEqual(Object.keys(used).sort(),Object.keys(fragments).sort())
const target={}
for(const [name,types] of Object.entries(used))for(const type of types){
 const re=new RegExp(fragments[name]),hits=pool(type).filter(line=>rolls(line).some(text=>re.test(text)))
 assert.equal(hits.length,/保險箱/.test(name)?2:1,type+' '+name+'：'+hits)
 for(const line of hits)assert(rolls(line).every(text=>re.test(text)),line)
 assert(!tablet(type).some(line=>re.test(line)),name+' 命中底材文字')
 target[name]=hits
}
assert.match(target['額外 1–2 個阿茲莫里魂靈'][0],/1—2/);assert.match(target['額外 1 個阿茲莫里魂靈'][0],/1個額外/)
assert.match(target['怪物效用 10–15%'][0],/10—15/);assert.match(target['稀有怪物數量 25–35%'][0],/25—35/);assert.match(target['怪物稀有度 15–20%'][0],/15—20/)
// 每個組合：左右都有才亮，只有一邊或別種碑牌不亮。
for(const {type,rows} of tablets){
 const folder=presets.find(f=>f.folder===type)
 for(const [price,left,rights] of rows){
  const query=folder.items.find(i=>i.name===price+'　'+left).query,roll=name=>rolls(target[name][0])[0]
  if(!rights.length){assert(search(query,tablet(type,roll(left))));continue}
  for(const right of rights){
   const lines=[roll(left),roll(right)]
   assert(search(query,tablet(type,...lines)),query)
   assert(!search(query,tablet(type==='輻照碑牌'?'深淵碑牌':'輻照碑牌',...lines)),query)
  }
  if(!(/保險箱/.test(left)&&/保險箱/.test(rights[0])))assert(!search(query,tablet(type,roll(left))),query)
  assert(!search(query,tablet(type,roll(rights[0])))||/保險箱/.test(left),query)
 }
}
// 預設書籤：十個資料夾，名稱不重複，長度在遊戲上限內，語法有效。
assert.equal(presets.length,10)
for(const {folder,items} of presets){
 assert.equal(new Set(items.map(i=>i.name)).size,items.length,folder)
 for(const {name,query} of items){assert(E.charCount(query)<=250,name);search(query,['x'])}
}
const [single,triple]=presets[0].items.map(i=>i.query),map=(...lines)=>['稀有度: 稀有','換界石（階級 14）',...lines]
assert(search(single,map('物品稀有度: +60%'))&&search(single,map('怪群大小: +50%'))&&search(single,map('換界石掉落機率: +150%')))
assert(!search(single,map('物品稀有度: +59%','怪物稀有度: +59%','怪物效能: +49%','怪群大小: +49%','換界石掉落機率: +149%')))
assert(search(triple,map('物品稀有度: +40%','怪物稀有度: +40%','怪物效能: +20%'))&&!search(triple,map('物品稀有度: +40%','怪物稀有度: +40%','怪物效能: +19%')))
const general=presets[9].items.map(i=>i.query),plain=map('物品稀有度: +40%','怪物效能: +30%','換界石掉落機率: +120%')
assert(general.every(query=>search(query,plain))&&!general.slice(1).some(query=>search(query,map('物品稀有度: +39%','怪物效能: +29%','換界石掉落機率: +119%'))))

// 產生器：清單完整，每條碑牌詞綴單選都命中 1.0 的寫法，且不命中同種碑牌的其他詞綴。
const D=REGEX_DATA,catalogue=E.parseRegexCatalogue(JSON.stringify(D.catalogue),'poe2')
const labels=E.mergeLabels(catalogue.labels,E.parseLabels(JSON.stringify(D.labels)))
const pages=[...catalogue.pages,...E.algoPages('poe2',labels),E.itemModPage('poe2',D.itemMods)]
assert.equal(E.listedPages(pages).length,9)
const page=pages.find(p=>p.id==='tablet_mods'),lines=[...new Set([...fixture.common,...Object.values(fixture.types).flat()])]
const plainText=text=>text.replace(/\(\d+—-?\d+\)|[#\d一首]|\]$|前/g,'')
const build=(picks,extra={})=>E.combine({lang:'zh',mode:'any',pages:[{page,picks}],...extra})
let covered=0
for(const line of lines){
 const i=page.entries.findIndex(e=>[...e.zh,...(e.altZh||[])].some(t=>plainText(t).replace(/^你地圖內的/,'')===plainText(line)))
 if(i<0){console.log('清單沒有：'+line);continue}
 const out=build([i]);assert.equal(out.check.missing.length,0,line)
 if(!search(out.query,tablet('輻照碑牌',rolls(line)[0])))console.log('產生器漏掉：'+line+' '+out.query)
 else covered++
}
assert(covered===lines.length,'涵蓋 '+covered)
const pack=page.entries.findIndex(e=>e.id==='TowerPackSizeIncrease1'),valued=E.combine({lang:'zh',mode:'any',pages:[{page,picks:[pack],values:{TowerPackSizeIncrease1:{min:6}}}]})
assert(search(valued.query,tablet('輻照碑牌','增加6%地圖內的怪物群大小'))&&!search(valued.query,tablet('輻照碑牌','增加5%地圖內的怪物群大小')))
const none=build([pack],{mode:'none'});assert(!search(none.query,tablet('輻照碑牌','增加6%地圖內的怪物群大小')))
console.log('正則搜尋：'+Object.keys(fragments).length+' 個片段、'+presets.reduce((n,f)=>n+f.items.length,0)+' 個預設書籤、產生器涵蓋 '+covered+'/'+lines.length)
