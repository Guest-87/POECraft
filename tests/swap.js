'use strict'
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
for(const file of ['data','bases','socketables','engine','socket-crafting','planner','abyss','advanced','mixed','recovery','repair-search','market','swap'])
 vm.runInThisContext(fs.readFileSync('web/'+file+'.js','utf8'),{filename:file+'.js'})
initPools()
const close=(a,b,t=1e-6)=>assert(Math.abs(a-b)<=t*Math.max(1,Math.abs(b)),a+' vs '+b)

// 兩步手算案例：第一步 25% 達標，未中可再做一次 50% 的補救。
const toy={generic:true,states:[
 {label:'狀態',expanded:true,actions:[{items:['A'],cost:2,edges:[[-2,.25],[1,.75]]}]},
 {label:'狀態',expanded:true,actions:[{items:['B'],cost:4,edges:[[-2,.5],[-1,.5]]}]}
]}
for(const fee of [0,1,3,7])close(repairFixedPoint(toy,fee,{}).expected,Math.min((2+.75*fee)/.25,(2+.75*4+.375*fee)/.625))
close(repairFixedPoint(toy,3,{}).expected,solveRepair(toy,3,0,2).expected)
// 失敗品可賣 1 時，停在中途出售與繼續補救由求解器取較低者。
close(repairFixedPoint(toy,3,{sale:s=>s===1?1:0}).expected,Math.min((2+.75*2)/.25,(2+3+.375*3)/.625))
// 可能回到起點的操作不需要另有直接達標的操作。
const loop={states:[{label:'狀態',expanded:true,actions:[{items:['C'],cost:1,edges:[[0,.5],[1,.5]]}]},{label:'狀態',expanded:true,actions:[{items:['D'],cost:1,edges:[[-2,1]]}]}]}
close(repairFixedPoint(loop,100,{}).expected,3)
console.log('PASS closed-form recovery values, resale choice and self loops')

// 護符只有一前一後，限用三種通貨時可完整列舉，作為搜尋結果的對照。
const slug=Object.keys(BASES).find(k=>k==='Charms'),charm=BASES[slug][0],blank=create(charm,82)
const families=naturalFamilies(blank),prefix=families.find(f=>f.side==='prefix'),suffix=families.find(f=>f.side==='suffix')
const goalOf=f=>({key:f.key,title:f.title,side:f.side,min:0,tier:0})
const goals=[goalOf(prefix),goalOf(suffix)],prices={'蛻變石':1,'增幅石':2,'無效石':5}
const full=genericRepairGraph(blank,goals,2,prices,100000)
assert.equal(full.truncated,false)
const exact=repairFixedPoint({...full,states:full.states.map(s=>({...s,expanded:true}))},.5,{})
const lazy=searchRepair(blank,goals,2,prices,[],{fee:.5,limit:100000,tolerance:1e-9})
assert(lazy.search.converged)
close(lazy.search.upper,exact.expected,1e-6)
assert(lazy.graph.states.length<full.states.length)
close(lazy.search.upper,solveRepair(lazy.graph,.5,0,40).expected,1e-4)
for(const state of lazy.graph.states)for(const a of state.actions)close(a.edges.reduce((n,e)=>n+e[1],0),1)
// 額度不足時不得宣稱收斂，且可執行上限只會偏高。
const short=searchRepair(blank,goals,2,prices,[],{fee:.5,limit:3,tolerance:1e-9})
assert(!short.search.converged&&(short.search.upper==null||short.search.upper>=lazy.search.upper-1e-9))
const partial=searchRepair(blank,goals,2,prices,[],{fee:.5,limit:40,tolerance:1e-9})
assert(!partial.search.converged&&partial.search.upper>=lazy.search.upper-1e-9)
console.log('PASS policy-guided search equals exhaustive charm enumeration',full.states.length,'→',lazy.graph.states.length)

const mod=(f,extra={})=>{const t=f.tiers.at(-1),v=ranges(t).map(([lo])=>lo);return {id:f.id,key:f.key,side:f.side,value:v[0]??0,values:v,tier:t.displayTier,text:f.title,...extra}}
const half={...blank,rarity:1,mods:[mod(prefix)]}
const done={...blank,rarity:1,mods:[mod(prefix),mod(suffix)]}
const wrong=families.find(f=>f.side==='suffix'&&f.key!==suffix.key)
const miss={...blank,rarity:1,mods:[mod(wrong)]}
const one={'增幅石':2}
const p=pool(half,1,0).filter(r=>r.f.key===suffix.key).reduce((n,r)=>n+r.p,0)
const source=(price,item=half,extra={})=>({id:'x'+price,item,price,finished:false,...extra})
// 只有一步增幅：總成本 X=(購入價+2)/p，目前同狀態裝備的補救成本=2+(1-p)X。
const X=(3+2)/p,repair=2+(1-p)*X
let r=compareSwap({item:half,goals,need:2,prices:one,sources:[source(3)]})
close(r.restart,X);close(r.repair.cost,repair);close(r.swapCost,X)
assert.equal(r.verdict,'repair')
close(r.breakEvenSale,X-repair)
assert.equal(r.saleKnown,false)
// 相同裝備賣價高於損益兩平時改為換購；恰好等於時不下結論。
assert.equal(compareSwap({item:half,goals,need:2,prices:one,sources:[source(3)],currentSale:X-repair+1}).verdict,'swap')
assert.equal(compareSwap({item:half,goals,need:2,prices:one,sources:[source(3)],currentSale:X-repair}).verdict,'close')
// 成品比半成品續作便宜時，所有失敗分支都改以成品作為重來成本。
r=compareSwap({item:half,goals,need:2,prices:one,sources:[source(3),source(4,done,{finished:true})]})
close(r.restart,4);assert(r.best.finished);close(r.repair.cost,2+(1-p)*4)
// 滿詞但只有一項達標，無可用補救時建議換購；沒有來源時不下結論。
const stuck={...blank,rarity:1,mods:[mod(prefix),mod(wrong)]}
r=compareSwap({item:stuck,goals,need:2,prices:one,sources:[source(3)]})
assert.equal(r.verdict,'swap');assert.equal(r.reason,'noRepair');assert(!r.repairCostlier&&/沒有能達標/.test(r.repairReason))
assert.equal(compareSwap({item:half,goals,need:2,prices:one,sources:[]}).verdict,'noSource')
// 失敗品售價會降低補救成本，也會影響換購後續成本。
const sold=compareSwap({item:half,goals,need:2,prices:one,sources:[source(3)],sale:i=>i.mods.length===2?1:0})
const soldX=(3+2-(1-p))/p
close(sold.restart,soldX);close(sold.repair.cost,2+(1-p)*(soldX-1))
// 滴注費用：兩邊都未滴注時不影響差額，目前裝備已滴注時只加在換購。
r=compareSwap({item:half,goals,need:2,prices:one,sources:[source(3)],instill:{cost:7,done:false}})
close(r.repair.cost,repair+7);close(r.swapCost,X+7)
r=compareSwap({item:half,goals,need:2,prices:one,sources:[source(3)],instill:{cost:7,done:true}})
close(r.repair.cost,2+(1-p)*(X+7));close(r.swapCost,X+7)
// 失敗品賣得比購入還貴時不採用轉售獲利，改以零回收並標示。
r=compareSwap({item:half,goals,need:2,prices:one,sources:[source(3)],sale:i=>i.mods.length===2?50:0})
assert(r.saleIgnored);close(r.restart,X);close(r.repair.cost,repair)
assert(!compareSwap({item:half,goals,need:2,prices:one,sources:[source(3)],sale:i=>i.mods.length===2?1:0}).saleIgnored)
console.log('PASS repair versus resale and repurchase, break-even sale, finished goods and missing sources')

const now=1e12,rates={'神聖石':800}
const listing=(item,amount,seller,extra={})=>({id:seller+amount,item,amount,currency:'神聖石',seller,listedAt:now-36e5,source:'貼上掛單',...extra})
const rows=[listing(half,1,'甲'),listing(half,9,'甲'),listing(half,2,'乙'),listing(half,3,'丙'),listing(done,20,'丁'),
 listing(half,.01,'舊',{listedAt:now-MARKET_MAX_AGE-1}),listing(half,1,'缺',{currency:'混沌石'})]
const value=(item,discount)=>valueOwnItem(rows,item,goals,rates,now,discount),group=value(half)
assert.deepEqual([group.sellers,group.stale,group.unpriced],[3,1,1])
close(group.price,800);close(group.median,1600);close(group.low,800)
close(value(half,.8).price,.8*800)
// 樣本不足只列出價格，不產生估價。
assert.equal(value(done).price,null)
assert.equal(value(done).low,16000)
assert.equal(valuationClass({...half,corrupted:true},goals),null)
assert.notEqual(valuationClass(half,goals),valuationClass(miss,goals))
assert.notEqual(valuationClass(half,goals),valuationClass({...half,mods:[mod(prefix,{fractured:true})]},goals))
const picked=purchaseCandidates([...rows,listing({...half,corrupted:true},.1,'汙')],blank,goals,2,rates,now)
assert.deepEqual(picked.rows.map(c=>[c.finished,c.price]),[[true,16000],[false,800]])
assert.deepEqual([picked.skipped.stale,picked.skipped.unpriced,picked.skipped.unsuitable],[1,1,1])
assert.equal(purchaseCandidates(rows,blank,goals,2,rates,now,4,[mod(suffix)]).rows.length,1)
assert.equal(purchaseCandidates(rows,create('鐵鍛脛甲',82),goals,2,rates,now).rows.length,0)

const text=(name,price)=>'稀有度: 稀有\n測試\n鐵鍛脛甲\n--------\n物品等級: 82\n--------\n'+name+(price?'\n--------\n註記: ~price '+price:'')
const parsed=parseListings(text('+150 最大生命','2.5 divine')+'\n'+text('+120 最大生命','30 exalted'),null,now)
assert.deepEqual(parsed.map(l=>[l.amount,l.currency,l.item.mods.length]),[[2.5,'神聖石',1],[30,'崇高石',1]])
assert.equal(parseListings(text('+150 最大生命'),{amount:3,currency:'神聖石',seller:'甲'},now)[0].amount,3)
assert.throws(()=>parseListings(text('+150 最大生命'),null,now),/標價/)
assert.throws(()=>parseListings(text('+150 最大生命')+'\n'+text('+120 最大生命'),{amount:3,currency:'神聖石'},now),/標價/)
assert.throws(()=>parseListings(text('不存在的詞綴','1 divine'),null,now),/未辨識/)
assert.throws(()=>parseListings('不是裝備',null,now),/找不到/)
assert.equal(listingPriceNote('~price 3 regal'),null)
// 同一件重複貼上、未填賣家，都不得湊成三位賣家。
const same=()=>listing(JSON.parse(JSON.stringify(half)),2,'')
let sample=valueListings([same(),same(),same()],rates,now)
assert.deepEqual([sample.sellers,sample.duplicate,sample.price],[1,2,null])
const other=value=>({...half,mods:[mod(prefix,{value,values:[value]})]})
sample=valueListings([listing(other(1),2,''),listing(other(2),3,''),listing(other(3),4,'')],rates,now)
assert.deepEqual([sample.sellers,sample.unnamed,sample.price],[1,3,null])
// 補填賣家後才計入，已知賣家的同一件不再另計未填者。
sample=valueListings([listing(half,2,''),listing(half,2,'甲'),listing(half,3,'乙'),listing(half,4,'丙')],rates,now)
assert.deepEqual([sample.sellers,sample.unnamed,sample.duplicate],[3,0,1]);close(sample.price,1600)
// 同賣家改價後採最新價格。
sample=valueListings([listing(half,1,'甲',{listedAt:now-2*36e5}),listing(half,5,'甲')],rates,now)
close(sample.low,4000)
assert.equal(purchaseCandidates([same(),same()],blank,goals,2,rates,now).skipped.duplicate,1)
const named=parseListings(text('+150 最大生命','2 divine')+'\n賣家: 小明',null,now)
assert.deepEqual([named[0].seller,named[0].item.mods.length],['小明',1])

// 估價精度：條件較差或無法比較的掛單不能直接當作這件裝備的售價。
{
 const slug='Boots_str',normal='鐵鍛脛甲',boots=(level=82,base=normal,extra=[])=>({...create(base,level),rarity:2,extra})
 const life=naturalFamilies(boots()).find(f=>/最大生命/.test(f.title)&&f.tiers.length>5),move=naturalFamilies(boots()).find(f=>/移動速度/.test(f.title))
 const junk=naturalFamilies(boots()).filter(f=>f.side==='suffix').slice(0,2),tier=n=>life.tiers.find(t=>t.displayTier===n),top=ranges(tier(1))[0]
 const affix=(f,t,at=1)=>{const v=ranges(t).map(([lo,hi])=>Math.round(lo+(hi-lo)*at));return {id:f.id,key:f.key,side:f.side,value:v[0],values:v,tier:t.displayTier,text:f.title}}
 const best=affix(life,tier(1)),goal=[goalOf(life)]
 const own=(items,item,extra={})=>valueOwnItem(items.map(([other,amount],n)=>listing(other,amount,'賣家'+n)),item,goal,rates,now)
 const item={...boots(),mods:[best]},repeat=(other,amounts)=>amounts.map(amount=>[other,amount])
 // 同階數值與較低階：三筆較差的便宜掛單不拉低這件的估價。
 const low={...boots(),mods:[affix(life,tier(5))]},weak={...boots(),mods:[affix(life,tier(1),0)]}
 let r=own([...repeat(low,[1,1,1]),...repeat(weak,[2,2]),...repeat(item,[10,11,12])],item)
 assert.equal(r.basis,'same');close(r.price,8000);assert.equal(r.excluded,5)
 // 反過來，較好的掛單只能當作上限。
 r=own(repeat(item,[10,11,12]),low)
 assert.equal(r.price,null);assert.equal(r.basis,'upper');close(r.low,8000);assert.deepEqual(r.differences,['目標詞綴數值'])
 assert.equal(own(repeat(item,[10,11,12]),weak).basis,'upper')
 // 非目標詞綴不同時不推算差價，只說明沒有調整。
 const other=n=>({...boots(),mods:[best,affix(junk[n],junk[n].tiers[0])]})
 r=own([...repeat(other(0),[5]),...repeat(item,[10,11])],other(1))
 close(r.price,4000);assert.equal(r.basis,'mixed');assert.deepEqual(r.differences,['非目標詞綴'])
 // 物品等級與品質。未跨過詞綴門檻的物等視為相同。
 const lowLevel={...boots(20),mods:[best]},quality={...boots(82,normal,['品質：+20%']),mods:[best]}
 r=own([...repeat(lowLevel,[1,1,1]),...repeat(item,[10,11,12])],item);close(r.price,8000)
 assert.deepEqual(own(repeat(lowLevel,[1,1,1]),item).differences,['物品等級'])
 r=own([...repeat(item,[1,1,1]),...repeat(quality,[10,11,12])],quality);close(r.price,8000)
 assert.deepEqual(own(repeat(item,[1,1,1]),quality).differences,['品質'])
 // 特殊基底不與普通基底混用，不同普通基底會標示。
 const special=[...specialBases].find(base=>baseMap[base]===slug),plain=BASES[slug].find(base=>base!==normal&&!specialBases.has(base))
 assert(special&&plain)
 assert.equal(own(repeat(item,[1,1,1]),{...item,base:special}),null)
 assert(own(repeat(item,[1,1,1]),{...item,base:plain}).differences.includes('基底'))
 // 規劃中的虛擬狀態沒有骰值，不宣稱數值相同。
 const planned={...boots(),mods:[{...best,values:undefined}]}
 assert.deepEqual(own(repeat(item,[10,11,12]),planned).differences,top[1]>top[0]?['目標詞綴數值']:[])
 // 背景規劃與介面使用相同估價，手動售價優先。
 const query={listings:repeat(item,[10,11,12]).map(([other,amount],n)=>listing(other,amount,'賣家'+n)),goals:goal,rates,now}
 close(marketValuer(query)(item),8000);assert.equal(marketValuer(query)(low),null)
 assert.equal(marketValuer({...query,manual:{[valuationClass(low,goal)]:5}})(low),5)
 assert.equal(marketValuer({...query,listings:query.listings.slice(1)}),null);assert.equal(marketValuer(null),null)
}
console.log('PASS listing appraisal by tier, value, level, base, quality and other affixes')

// 操作次數上限：低命中率的方案不列入建議。
const cheapBase=compareSwap({item:half,goals,need:2,prices:one,sources:[source(3)],maxOperations:.5/p})
assert.equal(cheapBase.verdict,'noSource');assert(/超過上限/.test(cheapBase.sources[0].reason));close(cheapBase.sources[0].operations,1/p)
assert(compareSwap({item:half,goals,need:2,prices:one,sources:[source(3)],maxOperations:1.1/p}).repair)
const tooLong=compareSwap({item:half,goals,need:2,prices:one,sources:[source(4,done,{finished:true})],maxOperations:.5})
assert.equal(tooLong.reason,'noRepair');assert(/超過上限/.test(tooLong.repairReason))
// 換購便宜時，兩步以上的補救做得到但比較貴，不能說成找不到方法。
const costlier=compareSwap({item:blank,goals,need:2,prices,sources:[source(.1,done,{finished:true})]})
assert.equal(costlier.reason,'noRepair');assert(costlier.repairCostlier&&/做得到/.test(costlier.repairReason),costlier.repairReason)
close(routeQuantities([{p:.5,items:['蛻變石']},{p:.5,items:['增幅石']}],0).operations,6)
close(routeQuantities([{p:.5,items:['崇高石'],recovery:1,recoveryItems:['無效石']}],0).operations,3)
// 換底重做每次都計底材費。
const renew=compareRoutes(blank,goals,2,[],[1,1,1,1,1,1],50,true,0,(()=>{let s=5;return()=>(s=s*48271%2147483647)/2147483647})(),0,10)
assert(renew.find(r=>r.name==='換同種基底').cost>10)
assert(!compareRoutes(blank,goals,2,[],[1,1,1,1,1,1],50,true,0,Math.random,0,null).some(r=>r.name==='換同種基底'))
console.log('PASS listing prices, seller dedupe, freshness, sample floor, candidate filters and pasted listings')
