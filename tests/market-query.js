'use strict'
// 查詢條件、掛單轉換與限流。掛單樣本取自 2026-12-31 台服市集的公開回應，已移除賣家與物品識別碼。
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
for(const file of ['data','bases','socketables','instills','engine','socket-crafting','planner','abyss','advanced','mixed','recovery','repair-search','base-stats','item-stats','market','market-query'])
 vm.runInThisContext(fs.readFileSync('web/'+file+'.js','utf8'),{filename:file+'.js'})
initPools()
const plain=value=>JSON.parse(JSON.stringify(value))
const same=(a,b)=>assert.deepEqual(plain(a),b)
const samples=JSON.parse(fs.readFileSync('tests/fixtures/trade-listings.json','utf8'))
// MarketClient 傳回的格式。
const row=(sample,seller='市集賣家 a')=>({amount:sample.price.amount,currency:sample.price.currency,seller,item:{...sample.item,sockets:sample.item.sockets?.length||0,socketed:[]}})
const groups=[{id:'pseudo',entries:[{id:'pseudo.pseudo_total_life',text:'#最大生命'}]},{id:'explicit',entries:[
 ['3299347043','#最大生命'],['2250533757','增加#%移動速度'],['4220027924','#%冰冷抗性'],['1062208444','增加#%[Armour|護甲值] (部分)'],['2866361420','增加#%[Armour|護甲值]'],['210067635','增加#%[Attack|攻擊]速度 (部分)'],['681332047','增加#%[Attack|攻擊]速度'],['915769802','[StunThreshold|暈眩門檻]#'],
 ['3639275092','增加#%[Attributes|能力值]需求'],['1940865751','附加#至#[Physical|物理]傷害']].map(([id,text])=>({id:'explicit.stat_'+id,text,type:'explicit'}))}]
const index=tradeStatIndex(groups)

const greaves=create('鐵鍛脛甲',82)
const goal=(item,id,extra)=>{const f=allFamilies(item).find(f=>f.id===id);return {key:f.key,title:f.title,side:f.side,min:0,tier:0,...extra}}
const life=goal(greaves,'IncreasedLife',{tier:3}),speed=goal(greaves,'MovementVelocity',{min:30})
let built=buildTradeQuery({item:greaves,goals:[life,speed],scope:'type'},index)
same(built,{unmapped:[],query:{query:{status:{option:'available'},stats:[{type:'and',filters:[{id:'explicit.stat_3299347043',value:{min:100}},{id:'explicit.stat_2250533757',value:{min:30}}]}],
 filters:{type_filters:{filters:{rarity:{option:'rare'},category:{option:'armour.boots'}}},misc_filters:{filters:{corrupted:{option:'false'},sanctified:{option:'false'}}},equipment_filters:{filters:{ar:{min:1},ev:{max:0},es:{max:0}}}}},sort:{price:'asc'}}})
built=buildTradeQuery({item:greaves,scope:'base',rarity:'normal',minLevel:82},{})
same(built.query.query,{status:{option:'available'},type:'鐵鍛脛甲',stats:[{type:'and',filters:[]}],filters:{type_filters:{filters:{rarity:{option:'normal'},ilvl:{min:82}}},misc_filters:{filters:{corrupted:{option:'false'},sanctified:{option:'false'}}}}})
// 複合詞綴拆成兩個條件；降低類以負值上限表示；任選數量改用 count。
same(tradeGoalFilters(greaves,goal(greaves,'DefencesPercentAndStunThreshold',{tier:1}),index),[{id:'explicit.stat_1062208444',value:{min:39}},{id:'explicit.stat_915769802',value:{min:95}}])
same(tradeGoalFilters(greaves,goal(greaves,'LocalAttributeRequirements',{tier:1}),index),[{id:'explicit.stat_3639275092',value:{max:-35}}])
same(buildTradeQuery({item:greaves,goals:[life,speed],atLeast:1},index).query.query.stats,[{type:'count',value:{min:1},filters:[{id:'explicit.stat_3299347043',value:{min:100}},{id:'explicit.stat_2250533757',value:{min:30}}]}])
// 武器的攻擊速度只影響武器本身，手套的攻擊速度影響角色，市集條件不同。
// 市集以 20% 品質計算物理傷害與防禦，條件加上品質；元素傷害不受影響。
const statQuery=(stat,atLeast=1)=>buildTradeQuery({item:create(BASES.Spears[0],82),goals:[statGoal(stat,300)],atLeast},index).query.query.filters
same([statQuery('pdps').type_filters.filters.quality,statQuery('pdps').equipment_filters.filters.pdps],[{min:20},{min:300}])
assert.equal(statQuery('edps').type_filters.filters.quality,undefined)
assert(marketSearchText(create(BASES.Spears[0],82),[statGoal('dps',300)],false).includes('品質　20% 以上'))
const speedId=base=>{const item=create(base,82);return tradeGoalFilters(item,goal(item,'IncreasedAttackSpeed'),index)[0].id}
same([speedId(BASES.Spears[0]),speedId(BASES.Gloves_dex[0])],['explicit.stat_210067635','explicit.stat_681332047'])
const fire=goal(greaves,'FireResistance',{tier:1})
same(buildTradeQuery({item:greaves,goals:[life,fire]},index).unmapped,[fire.title])
// 偽屬性直接採用市集條件，不附加品質；任選數量時也能使用。
built=buildTradeQuery({item:greaves,goals:[life,statGoal('life',150),statGoal('elemental',80)]},index)
assert.equal(built.query.query.filters.type_filters.filters.quality,undefined)
same([built.unmapped,built.query.query.stats],[[],[{type:'and',filters:[{id:'explicit.stat_3299347043',value:{min:100}},{id:'pseudo.pseudo_total_life',value:{min:150}},{id:'pseudo.pseudo_total_elemental_resistance',value:{min:80}}]}]])
same(buildTradeQuery({item:greaves,goals:[life,statGoal('mana',90)],atLeast:1},index).query.query.stats[0].filters[1],{id:'pseudo.pseudo_total_mana',value:{min:90}})
same(buildTradeQuery({item:greaves,goals:[statGoal('armour',500)]},index).query.query.filters.equipment_filters.filters.ar,{min:500})
for(const slug of Object.keys(POOLS))if(slug!=='Historic_Jewels'&&!/Waystones|Tablet|Relic/.test(slug))assert(tradeCategory(slug),slug+' has no market category')
console.log('PASS same base, same type, goals, hybrid, negative, count and defence filters')

const listings=samples.map(s=>tradeListing(row(s),1000))
assert(listings.every(Boolean))
same(listings.map(l=>[l.item.base,l.item.level,l.amount,l.currency,l.item.mods.length]),[['圖騰脛甲',71,1,'混沌石',6],['塔薩里奧脛甲',80,1,'混沌石',6],['塔薩里奧脛甲',82,2,'混沌石',6],['壁壘脛甲',81,2,'混沌石',6],['瓦爾脛甲',79,4,'混沌石',5]])
// 合併成 +207 的暈眩門檻分回兩條，總和不變且都在各自階級內。
const hybrid=listings[0].item.mods.find(m=>m.id==='DefencesPercentAndStunThreshold'),stun=listings[0].item.mods.find(m=>m.id==='StunThreshold')
assert.equal(hybrid.values[1]+stun.values[0],207);assert(hybrid.values[1]>=64&&hybrid.values[1]<=94&&stun.values[0]>=125&&stun.values[0]<=163)
same(listings[1].item.mods.map(m=>[!!m.fractured,!!m.desecrated,!!m.crafted]),[[true,false,false],[true,false,false],[false,false,false],[false,false,false],[false,true,false],[false,false,true]])
// 工藝詞綴依數值列出可能階級，能比對目標階級。
assert(matches(listings[0].item,life)&&!matches(listings[0].item,{...life,tier:2}))
assert.equal(qualityState(listings[0].item).amount,20)
const changed=change=>{const s=structuredClone(samples[4]);change(s.item,s);return tradeListing(row(s),1000)}
assert.equal(changed(i=>{i.baseType='不存在的基底'}),null)
assert.equal(changed(i=>{i.explicitMods[0].description='無法辨識的詞綴'}),null)
assert.equal(changed(i=>{i.identified=false}),null)
assert.equal(changed(i=>{i.mirrored=true}),null)
assert.equal(changed(i=>{i.forgemarked=true}),null)
assert.equal(changed((i,s)=>{s.price.amount=0}),null)
assert.equal(shareTradeLine('+500最大生命',[{magnitudes:[{min:'1',max:'5'}]},{magnitudes:[{min:'1',max:'5'}]}]),null)
assert.equal(tradeListing({amount:1,currency:'exalted',seller:'',item:{baseType:'鐵鍛脛甲',rarity:'Normal',ilvl:82}},5).item.rarity,0)
console.log('PASS market listings, merged lines, special affixes and unreadable items')

;(async()=>{
 const saved=new Map(),store={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)}
 let time=1e12,sent=[],search=()=>({ok:true,data:{total:9,rows:samples.map((s,n)=>row(s,'市集賣家 '+n))}})
 const send=async request=>{
  sent.push(request.op)
  if(request.op==='leagues')return {ok:true,data:[{id:'專家模式 測試',realm:'poe2'},{id:'測試聯盟',realm:'poe2'},{id:'標準模式',realm:'poe2'}]}
  if(request.op==='stats')return {ok:true,data:groups}
  assert.equal(request.league,'測試聯盟')
  return search()
 }
 const query=createMarketQuery({send,store,now:()=>time})
 const found=await query.search({item:greaves,goals:[life],scope:'type'})
 same([found.total,found.read,found.unread,found.listings.length,found.listings[0].listedAt],[9,5,0,5,time])
 await query.search({item:greaves,goals:[life]})
 same(sent,['stats','leagues','search','search'])
 // 重開後沿用已存的詞綴表，一週後更新。
 sent=[];await createMarketQuery({send,store,now:()=>time}).search({item:greaves,goals:[life]})
 same(sent,['leagues','search'])
 sent=[];await createMarketQuery({send,store,now:()=>time+8*864e5}).search({item:greaves,goals:[life]})
 same(sent,['stats','leagues','search'])
 // 受限後不再送出查詢，重開程式也一樣，時間到才恢復。
 search=()=>({ok:false,kind:'wait',seconds:90,error:'限制'})
 await assert.rejects(query.search({item:greaves}),e=>e.kind==='wait'&&e.seconds===90&&/請等 90 秒/.test(marketQueryMessage(e)))
 sent=[];const reopened=createMarketQuery({send,store,now:()=>time})
 await assert.rejects(reopened.search({item:greaves}),e=>e.kind==='wait'&&e.seconds===90)
 same(sent,[])
 time+=90000;assert.equal(reopened.waitSeconds(),0)
 search=()=>({ok:false,kind:'refused',seconds:0,error:'台服市集拒絕這次查詢（HTTP 403）。'})
 await assert.rejects(reopened.search({item:greaves}),e=>/手動貼上/.test(marketQueryMessage(e)))
 // 同時只進行一次查詢；沒有桌面程式時明確回報。
 search=()=>({ok:true,data:{total:0,rows:[]}})
 const first=reopened.search({item:greaves})
 await assert.rejects(reopened.search({item:greaves}),e=>e.kind==='busy')
 assert.equal((await first).listings.length,0)
 await assert.rejects(createMarketQuery({}).search({item:greaves}),e=>e.kind==='unavailable')
 console.log('PASS one search per call, cached stat list, waiting and refusal')
})().catch(error=>{console.error(error);process.exit(1)})
