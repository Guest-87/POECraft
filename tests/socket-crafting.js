const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
global.document={addEventListener(){}}
for(const name of ['data','bases','socketables','instills','engine','socket-crafting','planner','abyss','advanced','workshop']){
 vm.runInThisContext(fs.readFileSync('web/'+name+'.js','utf8'),{filename:name+'.js'})
}
initPools()

const boots=create('鐵鍛脛甲',82)
const craftItem={...boots,rarity:2,sockets:[null]}
const sidereus=socketChoices(craftItem).find(choice=>choice.name==='烏特雷的星空')
assert(sidereus&&!sidereus.reason)
const sidereal=sidereus.run()
assert.equal(chronomancyScenarios(craftItem).length,0)
assert.equal(chronomancyScenarios(sidereal).length,17)
assert.equal(chronomancyScenarios({...sidereal,level:44}).length,0)
assert.equal(chronomancyScenarios({...sidereal,level:45}).length,6)
assert.equal(chronomancyScenarios({...sidereal,base:'金環'}).length,0)
assert.equal(outcomes(sidereal,3).length,0)
assert.equal(ribPool(sidereal,'prefix').length,0)
const key='chronomancy|ChronomancyCooldown'
const crafted=applyChronomancy(sidereal,key,1,[25])
assert.equal(crafted.mods[0].value,25)
assert.equal(crafted.mods[0].side,'suffix')
assert(!chronomancyScenarios(crafted).some(row=>row.family.key===key))
assert.throws(()=>applyChronomancy(sidereal,key,1,[23]))
assert.throws(()=>applyChronomancy({...sidereal,level:77},key,1,[25]))
assert.throws(()=>applyChronomancy({...sidereal,mods:Array(3).fill({id:'ColdResistance',side:'suffix'})},key,1,[25]))
const movement={...sidereal,mods:[{id:'MovementVelocity',side:'prefix'}]}
assert(!chronomancyScenarios(movement).some(row=>row.family.id==='MovementVelocity'))

const triumph=socketChoices(craftItem).find(choice=>choice.name==='瑟雷的凱旋')
assert(triumph&&!triumph.reason)
assert.equal(rareCap(triumph.run(),'suffix'),4)
assert.equal(rareCap(triumph.run(),'prefix'),3)

const life=naturalFamilies(boots).find(f=>f.id==='IncreasedLife')
const tier=life.tiers[0]
const spec={key:life.key,tierNumber:tier.displayTier,values:[ranges(tier)[0][0]]}
assert.equal(customBase(boots.base,82,2,[spec]).mods[0].key,life.key)
assert.throws(()=>customBase(boots.base,82,2,[spec,spec]),/同組/)
assert.throws(()=>customBase(boots.base,82,0,[spec]),/位置/)
assert.throws(()=>customBase(boots.base,1,2,[spec]),/物等/)
assert.throws(()=>customBase(boots.base,82,2,[{...spec,values:[1]}]),/數值/)
assert.equal(instillChoices(craftItem).length,0)
const raven={...craftItem,extra:['渡鴉所觸']}
const recipe=instillChoices(raven)[0]
assert(recipe&&!recipe.reason)
assert.equal(recipe.run().instill,recipe.name)
assert.equal(instillChoices(recipe.run())[1].run().extra.filter(s=>s.startsWith('滴注')).length,1)
console.log('PASS socket-bound Chronomancy, suffix capacity, custom base validation and Raven-Touched instilling')
const gloves={...create('結實長手套',82),rarity:2,sockets:[null,{name:'肉體符文',effect:'生命'}]}
const cadigan=socketChoices(gloves).find(choice=>choice.name==='卡迪根的頓悟')
assert(cadigan&&!cadigan.reason)
const converted=cadigan.run()
assert(converted.jewelSocket)
assert.equal(socketSlots(converted).length,0)
assert(socketChoices(converted).every(choice=>choice.reason))
const jewel=create('紅寶石',82)
const fitted=previewSocketedJewel(converted,jewel)
assert.equal(fitted.socketedJewel.base,jewel.base)
assert.equal(fitted.mods.length,0)
assert.throws(()=>previewSocketedJewel(gloves,jewel))
assert.throws(()=>previewSocketedJewel(converted,boots))
assert.equal(previewSocketedJewel(fitted,null).socketedJewel,null)
console.log('PASS augment socket conversion and independent jewel preview')
for(const [name,prefix,suffix] of [['半影戒指',5,1],['黑暗戒指',1,5],['半影項鍊',5,1],['黑暗項鍊',1,5]]){
 const item={...create(name,82),rarity:2}
 assert.equal(rareCap(item,'prefix'),prefix)
 assert.equal(rareCap(item,'suffix'),suffix)
 const narrow=prefix===1?'prefix':'suffix'
 const family=naturalFamilies(item).find(f=>f.side===narrow)
 const filled={...item,mods:[family]}
 assert(outcomes(filled,3).length>0)
 assert(outcomes(filled,3).every(row=>row.f.side!==narrow))
}
console.log('PASS Penumbra and Tenebrous slot limits')
const imported=parse('稀有度: 稀有\n鐵鍛脛甲\n--------\n插槽: S\n物品等級: 82\n--------\n可以骰出時空術師詞綴 (rune)\n--------\n{ 後綴詞綴 }\n增加25%冷卻時間恢復率')
assert(!imported.block,imported.block)
assert(chronomancyActive(imported))
assert.equal(imported.mods[0].tier,1)
assert.equal(imported.mods[0].key,key)
const english=parse('Rarity: Rare\nIron Greaves\n--------\nSockets: S\nItem Level: 82\n--------\nCan roll Chronomancy modifiers (rune)\n--------\n{ Suffix Modifier }\n25% increased Cooldown Recovery Rate')
assert(!english.block,english.block)
assert.equal(english.mods[0].text,'增加25%冷卻時間恢復率')
console.log('PASS Chinese and English modifier import with recognized augments')
const astrid=socketChoices({...craftItem,rarity:1}).find(choice=>choice.name==='阿斯垂德的創造')
assert(astrid&&!astrid.reason)
const craftedLife={...astrid.run(),mods:[{id:'IncreasedLife',side:'prefix',crafted:true}]}
const fireRule=essenceRulesFor(craftedLife).find(rule=>rule.family==='FireResistance'&&rule.mode==='upgrade')
assert(fireRule)
assert.equal(craftedCap(craftedLife),2)
assert(essenceAnalysis(craftedLife,fireRule.id).legal)
assert(!essenceAnalysis({...craftedLife,sockets:[null]},fireRule.id).legal)
const secondCraft=applyEssence(craftedLife,fireRule.id,null,[],()=>0)
assert.equal(secondCraft.mods.filter(mod=>mod.crafted).length,2)
console.log('PASS extra crafted modifier capacity on a socket-bound augment')
