const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
global.document={addEventListener(){}}
for(const name of ['data','bases','socketables','engine','socket-crafting','planner','abyss','advanced','mixed','recovery'])vm.runInThisContext(fs.readFileSync('web/'+name+'.js','utf8'))
initPools()
const near=(a,b)=>assert(Math.abs(a-b)<1e-9,a+' ≠ '+b)
const family=(i,id)=>allFamilies(i).find(f=>f.id===id)
const mod=(i,id,n=0,extra={})=>{const f=family(i,id),t=f.tiers[n];return {id:f.id,key:f.key,side:f.side,tier:t.displayTier,value:ranges(t)[0]?.[0]??0,text:f.title,...extra}}
const goalOf=(i,id,min=0,tier=0)=>{const f=family(i,id);return {key:f.key,title:f.title,side:f.side,min,tier}}
// 無限精髓：三種屬性等機率，已占用的屬性排除後重新分配。
const boots=create('鐵鍛脛甲',82),magic={...boots,rarity:1,mods:[mod(boots,'IncreasedLife')]}
const rule=essenceRulesFor(magic).find(r=>r.name==='高階無限精髓'&&r.family==='Strength'),a=essenceAnalysis(magic,rule.id)
assert(a.legal&&a.variants.length===3);near(a.hit,1/3)
const made=[0,.4,.9].map(x=>applyEssence(magic,rule.id,null,[],()=>x).mods.at(-1))
assert.deepEqual(made.map(m=>m.id),['Strength','Dexterity','Intelligence'])
assert.match(made[1].text,/敏捷/);assert.doesNotMatch(made[1].text,/力量/)
const strong={...magic,mods:[mod(boots,'Strength')]},left=essenceAnalysis(strong,rule.id)
assert.equal(left.variants.length,2);assert.equal(left.hit,0);assert.notEqual(applyEssence(strong,rule.id,null,[],()=>0).mods.at(-1).id,'Strength')
const amulet=create('赤紅項鍊',82),rareAmulet={...amulet,rarity:2,mods:[mod(amulet,'IncreasedLife'),mod(amulet,'FireResistance')]}
const perfect=essenceRulesFor(amulet).find(r=>r.name==='完美無限精髓'&&r.family==='PercentageDexterity')
assert.match(applyEssence(rareAmulet,perfect.id,null,[],()=>.5).mods.at(-1).text,/敏捷/)
assert(allFamilies(amulet).some(f=>f.id==='PercentageDexterity'))
// 路線與補救策略皆採 1/3，且標為估計。
const strength=goalOf(boots,'Strength',25),price={'高階無限精髓':1}
const direct=mixedSearch(magic,[strength],1,[],price,Infinity,2).paths[0]
near(direct.p,1/3);near(direct.expected,1/(1/3)+2*2);assert(direct.path[0].empirical)
near(solveRepair(genericRepairGraph(magic,[strength],1,price),2).expected,direct.expected)
console.log('PASS either-attribute essences, exclusions and planning odds')

// 熔爐未命中後留下破裂詞綴：仍有空位的目標可續做，位置或同組被占則提示換底。
const rare=(mods)=>({...boots,rarity:2,mods}),fractured={fractured:true}
const wrong=rare([mod(boots,'ColdResistance',0,fractured)])
const fire=goalOf(boots,'FireResistance'),lightning=goalOf(boots,'LightningResistance'),chaos=goalOf(boots,'ChaosResistance'),life=goalOf(boots,'IncreasedLife')
const exalts={'崇高石':1,'無效石':1,'左旋提升之兆':1,'右旋提升之兆':1,'左旋廢止之兆':1,'右旋廢止之兆':1}
assert.equal(fracturedBlocker(wrong,[fire,lightning],2,{prefix:3,suffix:3}),'')
assert(mixedSearch(wrong,[fire],1,[],exalts,Infinity,5).paths.length)
const three=mixedSearch(wrong,[fire,lightning,chaos],3,[],exalts,Infinity,5)
assert.equal(three.paths.length,0);assert.match(three.reason,/最多達成 2 項/)
assert.match(fracturedBlocker(rare([mod(boots,'FireResistance',family(boots,'FireResistance').tiers.length-1,fractured)]),[{...fire,tier:1}],1,{prefix:3,suffix:3}),/換底/)
// 重鑄失手的狀態須有後續動作，並保留破裂詞綴。
const start=rare([mod(boots,'IncreasedMana'),mod(boots,'ColdResistance')]),grade=forgeMarks(start,start.mods[1]).find(m=>m.grade===2)
const forgePrices={...exalts,[forgeMaterial(start,grade)]:1},graph=genericRepairGraph(start,[fire,life],2,forgePrices,600)
const missed=graph.states.filter(s=>s.item.mods.some(m=>m.fractured&&m.key!==fire.key)&&s.actions.length)
assert(missed.length);assert(missed.every(s=>s.actions.every(x=>x.edges.every(([to])=>to<0||graph.states[to].item.mods.some(m=>m.fractured)))))
console.log('PASS forge misses continue around fractured modifiers or stop')

// 腥紅材料只升同詞綴一階，補救圖須保留此必中步驟。
const low={...create('鐵鍛脛甲',30),rarity:2},rows=family(low,'IncreasedLife').tiers.filter(t=>t.ilvlReq<=30)
const weak={...low,mods:[{...mod(low,'IncreasedLife'),tier:rows.at(-1).displayTier,value:ranges(rows.at(-1))[0][0]}]}
const up=forgeMarks(weak,weak.mods[0]).find(m=>m.grade===3),wanted={...life,tier:rows.at(-1).displayTier-1}
const upgrade=genericRepairGraph(weak,[wanted],1,{[forgeMaterial(weak,up)]:3},50)
near(solveRepair(upgrade,1).expected,3)
console.log('PASS crimson tier upgrade in recovery')

assert.deepEqual(['扭曲項鍊','歪曲護身符','赤紅項鍊'].map(b=>[rareCap(create(b,82),'prefix'),rareCap(create(b,82),'suffix')]),[[2,3],[3,2],[3,3]])
console.log('PASS twisted amulet affix capacity')
