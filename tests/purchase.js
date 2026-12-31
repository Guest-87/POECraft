'use strict'
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
for(const file of ['data','bases','socketables','engine','socket-crafting','planner','abyss','advanced','mixed','recovery','repair-search','market','swap','purchase'])
 vm.runInThisContext(fs.readFileSync('web/'+file+'.js','utf8'),{filename:file+'.js'})
initPools()
const close=(a,b,t=1e-6)=>assert(Math.abs(a-b)<=t*Math.max(1,Math.abs(b)),a+' vs '+b)

// 手算案例：每次花 2，25% 達標，失敗再付 3 重買。總成本 = 購入 3 + 2 + 5K，K 為失敗次數。
const toy={generic:true,states:[{label:'起點',actions:[{items:['A'],cost:2,edges:[[-2,.25],[1,.75]]}]},{label:'失敗',actions:[]}]}
const policy=solveRepair(toy,3,0,1),report=repairProfit(policy,1,{outlay:3})
close(report.cost,20);close(report.breakEven,20)
let r=priceProfit(report,20)
close(r.profit,0);close(r.roi,0)
// 售價 20 可負擔失敗 0 至 3 次，剛好打平不算虧損。
close(r.loss,.75**4);close(priceProfit(report,19.99).loss,.75**3);close(priceProfit(report,4.99).loss,1)
close(priceProfit(report,30).profit,10);close(priceProfit(report,30).roi,.5)
assert.deepEqual(priceProfit(report,null).loss,null)
assert.deepEqual(report.quantiles,[15,45,55])
// 達標後的固定費用只付一次。
close(repairProfit(policy,1,{outlay:3,finishing:7}).cost,27)
close(lossProbability(repairProfit(policy,1,{outlay:3,finishing:7}),27),.75**4)
// 失敗品賣 1：淨成本 = 3 + 2 + 4K，投入仍以毛支出計。
const salvage={[repairSalvageKey(toy,1)]:1},resale=repairProfit(solveRepair(toy,3,0,1,salvage),1,{outlay:3})
close(resale.cost,17);close(resale.invested,20);close(resale.recovered,3)
close(priceProfit(resale,17).loss,.75**4);close(priceProfit(resale,27).roi,10/20)
// 失敗品賣得比每輪支出高時，改用抽樣，結果仍符合期望。
const rich=repairProfit(solveRepair(toy,3,0,1,{[repairSalvageKey(toy,1)]:5.5}),1,{outlay:3})
assert(rich.samples>0);close(rich.cost,3.5);assert.equal(lossProbability(rich,5),0)
close(lossProbability(rich,4.9),.25,.02)
// 保留原裝備只做一次：25% 達標，回本價需涵蓋失敗的支出。
const kept=repairProfit(solveKeepRepair(toy,1),1,{outlay:3})
close(kept.cost,5);close(kept.breakEven,20);close(priceProfit(kept,20).profit,0)
close(priceProfit(kept,20).loss,.75);close(priceProfit(kept,4).loss,1)
assert.equal(kept.quantiles[0],null)
console.log('PASS closed-form profit, return, break-even price and loss chance with resale and single attempts')

// 失敗支出不只一種時，以獨立亂數模擬核對抽樣分布。
const varied={generic:true,states:[
 {label:'起點',actions:[{items:['A'],cost:1,edges:[[-2,.2],[1,.5],[2,.3]]}]},
 {label:'可續作',actions:[{items:['B'],cost:4,edges:[[-2,.5],[2,.5]]}]},{label:'失敗',actions:[]}]}
const mixed=repairProfit(solveRepair(varied,2,0,2),1,{outlay:2})
let seed=7,hits=0,sum=0
const random=()=>{seed=(seed*48271)%2147483647;return seed/2147483647}
const runs=200000
for(let n=0;n<runs;n++){
 let cost=2
 for(;;){
  cost+=1
  const x=random()
  if(x<.2)break
  if(x<.7){cost+=4;if(random()<.5)break}
  cost+=2
 }
 sum+=cost;if(cost>12)hits++
}
assert(mixed.samples>0);close(mixed.cost,sum/runs,.02)
close(lossProbability(mixed,12),hits/runs,.02)
console.log('PASS sampled loss chance matches an independent simulation',lossProbability(mixed,12).toFixed(3),(hits/runs).toFixed(3))

const charm=BASES.Charms[0],blank=create(charm,82),families=naturalFamilies(blank)
const prefix=families.find(f=>f.side==='prefix'),suffix=families.find(f=>f.side==='suffix')
const mod=(f,extra={})=>{const t=f.tiers.at(-1),v=ranges(t).map(([lo])=>lo);return {id:f.id,key:f.key,side:f.side,value:v[0]??0,values:v,tier:t.displayTier,text:f.title,...extra}}
const goals=[prefix,suffix].map(f=>({key:f.key,title:f.title,side:f.side,min:0,tier:0}))
const half={...blank,rarity:1,mods:[mod(prefix)]},done={...half,mods:[mod(prefix),mod(suffix)]},broken={...half,mods:[mod(prefix,{fractured:true})]}
assert.deepEqual([blank,broken,half,done].map(item=>purchaseKind(item,goals,2)),['white','fractured','partial','finished'])
const now=1e12,rates={'神聖石':800}
const listing=(item,amount,seller,extra={})=>({id:seller,item,amount,currency:'崇高石',seller,listedAt:now-36e5,source:'貼上掛單',...extra})
const rows=[listing(blank,1,'白'),listing(blank,9,'白貴'),listing(broken,5,'破'),listing(half,3,'半'),listing(done,40,'甲'),listing(done,50,'乙'),
 listing({...done,corrupted:true},1,'汙'),listing(blank,1,'舊',{listedAt:now-MARKET_MAX_AGE-1}),listing(blank,1,'缺',{currency:'混沌石'})]
const picked=purchaseSources(rows,blank,goals,2,rates,now)
// 已汙染的成品仍可直接購買，但不能作為售價依據。
assert.deepEqual(picked.sources.map(s=>[s.kind,s.price]),[['white',1],['fractured',5],['partial',3],['finished',1]])
assert.deepEqual([picked.skipped.stale,picked.skipped.unpriced],[1,1])
assert.equal(finishedValuation(rows,blank,goals,2,rates,now).price,null)
const enough=finishedValuation([...rows,listing(done,60,'丙')],blank,goals,2,rates,now,.9)
assert.equal(enough.sellers,3);close(enough.price,36)

const prices={'蛻變石':1,'增幅石':2}
const sources=picked.sources.filter(s=>!s.finished),compare=(list,extra={})=>comparePurchases({goals,need:2,prices,divine:1,sources:list,...extra})
const p=pool(half,1,0).filter(row=>row.f.key===suffix.key).reduce((n,row)=>n+row.p,0)
r=compare([sources[2]])
// 半成品只差一步增幅：總成本 = (購入 3 + 2) / 命中率。
close(r.rows[0].total,5/p);close(r.rows[0].report.breakEven,5/p);close(r.rows[0].swaps,1/p-1)
close(lossProbability(r.rows[0].report,5),1-p);close(lossProbability(r.rows[0].report,14.9),(1-p)**2)
// 各來源獨立求解的最小值，與允許換買別種來源的共同解相同。
const all=compare(sources),shared=compareSwap({item:half,goals,need:2,prices,sources})
close(Math.min(...all.rows.filter(row=>!row.failed&&!row.dominated).map(row=>row.total)),shared.restart,1e-3)
assert.equal(all.best,all.rows[0].id)
// 成品便宜時為最佳，購入價已不低於成品者不必再算續作。
const cheap=compare([...sources,{id:'done',kind:'finished',item:done,price:4,finished:true}])
assert.equal(cheap.best,'done')
assert(cheap.rows.find(row=>row.kind==='fractured').dominated)
close(cheap.rows.find(row=>row.kind==='partial').overFinished,1)
close(priceProfit(cheap.rows[0].report,3).loss,1);close(priceProfit(cheap.rows[0].report,5).roi,.25)
// 沒有通貨行情時只能購買成品，缺價不得以零計算。
const unpriced=compare([sources[0],{id:'done',kind:'finished',item:done,price:400,finished:true}],{prices:{}})
assert(unpriced.rows.find(row=>row.kind==='white').failed&&unpriced.missing.length)
assert.equal(unpriced.best,'done')
// 失敗品估價高到可以反覆獲利時改以零計算並標示。
const wrong={...half,mods:[mod(prefix),mod(families.find(f=>f.side==='suffix'&&f.key!==suffix.key))]}
const loop=compare([sources[2]],{sale:marketValuer({goals,manual:{[valuationClass(wrong,goals)]:50}})})
assert(loop.rows[0].saleIgnored);close(loop.rows[0].total,5/p)
const partial=compare([sources[2]],{sale:marketValuer({goals,manual:{[valuationClass(wrong,goals)]:1}})})
close(partial.rows[0].total,(5-(1-p))/p);assert(partial.rows[0].report.recovered>0)
console.log('PASS white, fractured, half-finished and finished purchases, missing prices and resale loops')
