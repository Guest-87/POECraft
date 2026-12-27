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
