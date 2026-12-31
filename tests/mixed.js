// 合成詞池只供驗算，不代表台服行情或權重。
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
require('./boots-fixture.js')
for(const name of ['bases','engine','planner','abyss','advanced','mixed'])vm.runInThisContext(fs.readFileSync('web/'+name+'.js','utf8'))
initPools()
const base=create('鐵鍛脛甲',82)
const [life,fire,move,cold,light,mana]=POOLS.Boots_str.map(f=>({...f,value:1,min:1}))
const magic={...base,rarity:1,mods:[cold]}
const prices={'低階肉體精髓':2,'崇高石':1,'完美崇高石':.5,'富豪石':1}
const routes=mixedSearch(magic,[life,fire],2,[],prices,50,3).paths
// 精髓必出生命，再從四組中抽火抗。富豪石先命中任一目標皆只有 1/5。
assert.equal(routes[0].expected,19)
assert.match(routes[0].path[1].title,/完美崇高石/)
assert.equal(routes[0].path[0].before,magic)
assert.equal(routes[0].path[0].after,routes[0].path[1].before)
assert.deepEqual(routes[0].path[0].items,['低階肉體精髓'])
assert(achieved(routes[0].path.at(-1).after,[life,fire],2))
assert.equal(mixedSearch(magic,[life,fire],2,[],prices,1,3).paths.length,0)
assert.equal(mixedSearch(magic,[life,fire],1,[],prices,2,null).paths[0].expected,2)
const rare={...base,rarity:2,mods:[life,cold,light,mana]}
const ribPrices={'保存良好的肋骨':1,'左旋死靈術之兆':1,'右旋死靈術之兆':1,'崇高石':2}
const abyssGoal={...ABYSS.Boots_str[0],min:1}
assert.equal(mixedSearch(rare,[abyssGoal],1,[],ribPrices,10,null).paths[0].p,1)
assert(mixedSearch(rare,[move],1,[],ribPrices,10,0).paths.some(r=>r.path.some(x=>x.title.includes('卡位'))))
assert(!mixedSearch(rare,[{...move,min:30}],1,[cold],{'浮誇精髓':1},10,0).paths.length)
assert(mixedSearch({...rare,mods:[life,cold,light]},[life,{...move,min:30}],2,[],{'左旋結晶之兆':1,'浮誇精髓':1},10,0).paths.every(r=>!r.path[0].title.includes('左旋')))
console.log('PASS mixed grades, need, budget pruning, reveal, blocking and protected goals')
const chaos=mixedSearch(rare,[move],1,[],{'高階混沌石':1},10,0).paths
assert.equal(chaos.length,1)
assert.equal(chaos[0].p,1/3)
assert.equal(mixedSearch(rare,[move],1,[life],{'高階混沌石':1},10,0).paths.length,0)
const raw='稀有度: 稀有\n鐵鍛脛甲\n--------\n物品等級: 82\n--------\n'
assert(parse(raw+'+1 最大生命 (破裂)').block)
const fixed=parse(raw+'{ 破裂 前綴 }\n+1 最大生命\n{ 後綴 }\n+1% 火焰抗性')
assert(!fixed.block)
assert(outcomes(fixed,5).every(o=>o.remove===1))
assert(!fractureAnalysis(fixed).legal)
console.log('PASS chaos removal, uncertain marker and imported fracture')

// 兩個不同後綴按順序抽出：2 × 1/3 × 1/2 = 1/3。
const doubleBase={...base,rarity:2,mods:[life,mana]}
const doublePrices={'大幅提升之兆':1,'右旋提升之兆':1,'崇高石':1}
const double=mixedSearch(doubleBase,[fire,cold],2,[],doublePrices,30,0).paths.find(r=>r.path.length===1&&r.path[0].title.includes('右旋提升之兆'))
assert.equal(double.p,1/3)
assert.equal(double.expected,9)
assert(!mixedSearch({...doubleBase,mods:[life,mana,cold,light]},[fire,move],2,[],doublePrices,30,0).paths.some(r=>r.path.length===1&&r.path[0].title.includes('右旋提升之兆')))

// 前綴已滿、後綴起初全空：錯詞是唯一可移除後綴，可安全還原並重試。
const cleanBase={...base,rarity:2,mods:[life,move,mana]}
const cleanPrices={'崇高石':1,'右旋提升之兆':1,'右旋廢止之兆':1,'無效石':1}
const clean=mixedSearch(cleanBase,[fire],1,[life],cleanPrices,4,null).paths.find(r=>r.path[0].recovery===2)
assert.equal(clean.total,1)
assert(Math.abs(clean.expected-7)<1e-10)
assert(Math.abs(clean.within-5/9)<1e-10)
const partial=mixedSearch({...cleanBase,mods:[...cleanBase.mods,cold]},[fire],1,[life],cleanPrices,10,null).paths.find(r=>r.path[0].recovery)
assert.equal(partial.path[0].recoverP,.5)
assert.equal(partial.expected,null)
assert(!mixedSearch({...cleanBase,mods:[...cleanBase.mods,cold]},[fire],1,[life,cold],cleanPrices,10,null).paths.some(r=>r.path[0].recovery))
const directedChaos=mixedSearch(rare,[fire],1,[life],{'混沌石':1,'右旋抺除之兆':1},10,null).paths
assert(directedChaos.some(r=>r.path[0].title.includes('右旋抺除之兆')))
assert(!directedChaos.some(r=>r.path[0].title.startsWith('混沌石')))
// 首步花 2，命中 1/2，重建 1；末步花 1，命中 1/3，安全清除花 2。
const combined=retryStats([{cost:2,p:.5},{cost:1,p:1/3,recovery:2}],6,1)
assert(Math.abs(combined.expected-12)<1e-10)
assert(Math.abs(combined.within-(.5*5/9+.5*.5/3))<1e-10)
const essenceMixed=mixedSearch({...base,rarity:2,mods:[life,cold]},[{...move,min:30},fire],2,[life],{'右旋結晶之兆':1,'浮誇精髓':1,'崇高石':1},20,0).paths
assert(essenceMixed.some(r=>r.path.length===2&&r.path[0].title.includes('浮誇精髓')))
console.log('PASS two-mod exalt, safe local retry, directional chaos with protected prefix')

// 深淵首次 3/4，未命中才支付重骰，兩次皆失敗才清除。
const echoStep={cost:2,p:15/16,reroll:{firstP:3/4,cost:1},recovery:2}
assert.equal(retryStats([echoStep],2,null).within,3/4)
assert.equal(retryStats([echoStep],3,null).within,15/16)
assert.equal(retryStats([echoStep],7,null).within,63/64)
assert(Math.abs(retryStats([echoStep],7,null).expected-38/15)<1e-10)
const echoBase={...base,rarity:2,mods:[cold]}
const echoPrices={'保存良好的肋骨':1,'左旋死靈術之兆':1,'深淵迴響之兆':1,'光明之兆':1,'無效石':1}
const echoRoute=mixedSearch(echoBase,[move],1,[cold],echoPrices,7,null).paths.find(r=>r.path[0].reroll&&r.path[0].recovery)
assert(echoRoute)
assert(Math.abs(echoRoute.expected-38/15)<1e-10)
assert(Math.abs(echoRoute.within-63/64)<1e-10)

const multiple=[{cost:1,p:.5,recovery:1},{cost:1,p:.5,recovery:1}]
assert.equal(retryStats(multiple,2,null).within,.25)
assert.equal(retryStats(multiple,4,null).within,.5)
assert.equal(retryStats(multiple,4,null).expected,6)
const partialStep={cost:1,p:.5,recovery:2,recoverP:.5}
assert.equal(retryStats([partialStep],4,null).within,.625)
assert.equal(retryStats([partialStep],4,null).expected,null)
assert.equal(retryStats([partialStep],4,0).within,.75)
assert.equal(retryStats([partialStep],4,0).expected,4)
const multiBase={...base,rarity:2,mods:[]}
const multiPrices={'左旋提升之兆':1,'右旋提升之兆':1,'崇高石':1,'左旋廢止之兆':1,'右旋廢止之兆':1,'無效石':1}
assert(mixedSearch(multiBase,[life,fire],2,[],multiPrices,20,null).paths.some(r=>r.path.length===2&&r.path.every(s=>s.recovery!=null)&&Number.isFinite(r.expected)))

const forgeBase={...base,level:40,rarity:2,mods:[life,cold]}
const marks=[{mod:life,grade:0},{mod:cold,grade:0}]
assert.equal(forgePreparation(forgeBase,marks).mods.length,0)
assert.equal(forgePreparation(forgeBase,marks,[life]),null)
assert.equal(forgePreparation({...forgeBase,level:82},marks),null)
assert.equal(forgePreparation(forgeBase,[marks[0],marks[0]]),null)
const reforged=forgeRoll(forgeBase,marks,[],()=>.5)
assert.equal(reforged.mods.length,2)
assert(reforged.mods.every(m=>m.fractured))
assert.equal(forgePreparation(reforged,[{mod:reforged.mods[0],grade:0}]),null)
assert.equal(forgeBase.mods.filter(m=>m.fractured).length,0)
assert(mixedSearch(forgeBase,[move,fire],2,[],{'鮮紅皮革':1},20,0).paths.some(r=>r.path[0].forge?.length===2&&r.path[0].p===1/9&&r.expected===18))
const bloodBase={...base,rarity:2,mods:[cold,life]},blood=bloodFamilies(bloodBase)[0]
assert.equal(forgePreparation(bloodBase,[{mod:life,grade:4}]),null)
const bloodRoll=forgeRoll(bloodBase,[{mod:cold,grade:4}],[life],()=>0)
assert.equal(bloodRoll.mods[0],life)
assert.equal(bloodRoll.mods[1].key,blood.key)
assert(bloodRoll.mods[1].fractured)
const importedMulti=parse(raw+'{ 破裂 前綴 }\n+1 最大生命\n{ 破裂 後綴 }\n+1% 火焰抗性')
assert(!importedMulti.block)
assert.equal(importedMulti.mods.filter(m=>m.fractured).length,2)
const bloodRoute=mixedSearch(bloodBase,[{...blood,min:1}],1,[life],{'艾爾德拉的血瓶':2},10,0).paths[0]
assert.equal(bloodRoute.p,1/3)
assert.equal(bloodRoute.expected,null)
console.log('PASS conditional echoes, multi-stage recovery, one-time multi-mark reforge and blood suffix')
