const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
for(const name of ['data','bases','engine','planner','abyss','advanced','mixed','recovery'])vm.runInThisContext(fs.readFileSync('web/'+name+'.js','utf8'))
initPools()
assert(Object.keys(equipmentCatalog).length>=63)
let tested=0
for(const [slug,entry] of Object.entries(equipmentCatalog)){
 for(const name of Object.keys(entry.bases))assert.equal(baseMap[name],slug,name)
 const base=Object.keys(entry.bases).find(name=>!entry.basePools?.[name])
 const normal=create(base,82)
 const odds=outcomes(normal,0)
 assert(odds.length,slug)
 assert(Math.abs(odds.reduce((sum,o)=>sum+o.p,0)-1)<1e-8,slug)
 let item=roll(normal,0,odds,()=>.22)
 for(const action of [1,2,3,3,3,3]){
  const candidates=outcomes(item,action)
  if(!candidates.length)continue
  item=roll(item,action,candidates,()=>.71)
  assert(item.mods.length<=rareCap(item)*2,slug)
  assert.equal(new Set(item.mods.map(m=>m.id)).size,item.mods.length,slug)
 }
 if(magicOnly(slug))assert.equal(item.rarity,1,slug)
 if(!slug.startsWith('Boots')){
  const available=essenceRulesFor(normal).find(r=>essenceAnalysis({...normal,rarity:1},r.id).legal)
  if(available){
   const result=applyEssence({...normal,rarity:1},available.id,null,[],()=>.4)
   assert.equal(result.rarity,2,slug)
   assert(result.mods[0].crafted,slug)
  }
 }
 tested++
}
const helmet=create('鏽蝕巨盔',82)
assert(bloodFamilies(helmet).length===3)
const amulet=create('赤紅項鍊',82)
assert(bloodFamilies(amulet).some(f=>f.factions.includes('conquerors_maraketh_mod')))
assert(bloodFamilies(amulet).some(f=>f.factions.includes('conquerors_vampire_mod')))
assert(ribPool({...helmet,rarity:2},'prefix').length)
assert(ribPool({...amulet,rarity:2},'suffix').length)
console.log('PASS',tested,'catalog pools, Taiwan bases, odds, rarity limits, essence, blood and desecration')

const priceMap=Object.fromEntries([...coins,...grades.slice(1).flatMap(g=>coins.map(c=>g+c)),...materials,...advancedMaterials].map(name=>[name,1]))
function goalFor(f){return {key:f.key,title:f.title,tier:0,min:0}}
function routeFor(item,goals,map=priceMap){const result=mixedSearch(item,goals,goals.length,[],map,Infinity,0,{stateLimit:4000});assert(result.paths.length,item.base+' '+goals.map(g=>g.title));return result.paths[0]}
for(const [slug,bone,forge] of [['Helmets_str','保存良好的肋骨','無救皮革'],['Body_Armours_str','保存良好的肋骨','無救皮革'],['Gloves_dex','保存良好的肋骨','無救皮革'],['Rings','保存良好的鎖骨','燦燿金錠'],['Belts','保存良好的鎖骨','無救皮革'],['Amulets','保存良好的鎖骨','燦燿金錠'],['Bows','保存良好的顎骨','緋紅鐵錠'],['Tower_Shields','保存良好的肋骨','無救皮革'],['Quivers','保存良好的顎骨','緋紅鐵錠']]){
 const i=create(Object.keys(equipmentCatalog[slug].bases).find(name=>!equipmentCatalog[slug].basePools?.[name]),82),rare={...i,rarity:2}
 assert.equal(boneFor(i),bone);assert.equal(forgeMaterial(i,{grade:1}),forge)
 const f=POOLS[slug].find(f=>f.tiers.some(t=>t.ilvlReq<=82&&t.weight>0&&ranges(t)[0][1]>=0))
 assert(achieved(routeFor(i,[goalFor(f)]).path.at(-1).after,[goalFor(f)],1))
 const abyss=ABYSS[slug].find(f=>f.tiers.some(t=>t.ilvlReq<=82&&t.weight>0&&ranges(t)[0][1]>=0))
 const abyssRoute=routeFor(rare,[goalFor(abyss)])
 assert(abyssRoute.path.some(s=>s.items.includes(bone)||s.items.includes(boneFor(i,true))))
 const blood=bloodFamilies(i).find(f=>bloodMarks(i,null,f).length&&ranges(f.tiers[0])[0][1]>=0)
 if(blood){const junk=POOLS[slug].find(f=>f.side==='suffix'&&f.id!==blood.id),prepared={...rare,mods:[{id:junk.id,key:junk.key,side:'suffix',value:1,tier:1}]};const route=routeFor(prepared,[goalFor(blood)]);assert(route.path.some(s=>s.forge?.some(m=>m.grade===4&&s.items.includes(forgeMaterial(i,m)))))}
}
// Same material carries a different guarantee depending on the actual slot.
const helmRule=essenceRulesFor(helmet).find(r=>r.name==='高階肉體精髓'&&r.family==='IncreasedLife')
assert.equal(helmRule.range[0],120)
const life=POOLS.Helmets_str.find(f=>f.id==='IncreasedLife'),blood=bloodFamilies(helmet).find(f=>f.id==='ShrinesBecomeVampireShrines'),abyss=ABYSS.Helmets_str.find(f=>f.id==='PresenceRadius')
const junk=POOLS.Helmets_str.find(f=>f.side==='suffix'&&f.id!==blood.id&&f.id!==abyss.id)
const start={...helmet,rarity:1,mods:[{id:junk.id,key:junk.key,side:junk.side,value:1,tier:1}]}
const goals=[{...goalFor(life),min:120},goalFor(blood),goalFor(abyss)],mixedPrices={...Object.fromEntries(Object.keys(priceMap).map(n=>[n,100])),'高階肉體精髓':.01,'艾爾德拉的血瓶':1,'右旋死靈術之兆':.01,'古老的肋骨':.01,'深淵迴響之兆':.01,'光明之兆':.01,'無效石':.01}
const mixed=routeFor(start,goals,mixedPrices),usage=routeQuantities(mixed.path,0)
assert(achieved(mixed.path.at(-1).after,goals,3))
assert(mixed.path.some(s=>s.items.includes('高階肉體精髓'))&&mixed.path.some(s=>s.items.includes('艾爾德拉的血瓶'))&&mixed.path.some(s=>s.items.includes(boneFor(helmet))||s.items.includes(boneFor(helmet,true))))
assert(Math.abs(mixed.expected-usage.totals.reduce((v,[name,n])=>v+mixedPrices[name]*n,0))<1e-8)
console.log('PASS mixed helmet crafting:',mixed.path.map(s=>s.title).join(' → '),mixed.expected.toFixed(4))
const jewel=create(Object.keys(equipmentCatalog.Ruby.bases)[0],82)
assert.equal(rareCap(jewel),2);assert.equal(forgeMaterial(jewel,{grade:0}),'粗劣血石');assert.equal(forgeMaterial(jewel,{grade:1}),null)
assert(ribPool({...jewel,rarity:2},'prefix').length>0)
const jewelAbyss=ABYSS.Ruby.find(f=>f.tiers.some(t=>t.weight>0&&ranges(t)[0][1]>=0));const jewelReveal=routeFor({...jewel,rarity:2},[goalFor(jewelAbyss)])
assert(jewelReveal.path.some(s=>s.items.includes('保存良好的顱骨')))
const timeLost=create(Object.keys(equipmentCatalog['Time-Lost_Ruby'].bases)[0],82);assert(ribPool({...timeLost,rarity:2},'prefix').length>0);assert(ribPool({...timeLost,rarity:2},'prefix').every(row=>!row.f.abyss))
const jGoals=POOLS.Ruby.filter(f=>f.side==='prefix').slice(0,3).map(goalFor)
assert(mixedSearch(jewel,jGoals,3,[],priceMap,Infinity,0).reason)
const flask=create(Object.keys(equipmentCatalog.Life_Flasks.bases)[0],82),flaskGoals=['prefix','suffix'].map(side=>goalFor(POOLS.Life_Flasks.find(f=>f.side===side&&f.tiers.some(t=>t.ilvlReq<=82&&ranges(t)[0][1]>=0))))
const flaskRoute=routeFor(flask,flaskGoals)
assert(flaskRoute.path.every(s=>s.after.rarity<=1&&s.after.mods.length<=2))
assert(flaskRoute.path.every(s=>!s.items.some(n=>/富豪石|崇高石|褻瀆|血瓶|破裂石/.test(n))))
const dual= bloodFamilies(amulet).find(f=>f.factions.length===1),mark=bloodMarks(amulet,{side:'suffix'},dual)
assert.equal(mark.length,1)
assert.equal(forgeMaterial(amulet,mark[0]),dual.factions[0]==='conquerors_maraketh_mod'?'瑞瑟瓦的血瓶':'瑟薇拉的血瓶')
console.log('PASS cross-equipment mixed routes, distinct vial factions, jewel/flask capacity and materials')

const essenceOnly=allFamilies(helmet).find(f=>f.essenceOnly&&essenceRulesFor(helmet).some(r=>r.mode==='upgrade'&&essenceFamily(helmet,r)?.key===f.key&&!ambiguousEssence(helmet,r)))
assert(essenceOnly);{const rule=essenceRulesFor(helmet).find(r=>r.mode==='upgrade'&&essenceFamily(helmet,r)?.key===essenceOnly.key&&!ambiguousEssence(helmet,r));const chosenGoal=goalFor(essenceOnly);const route=routeFor({...helmet,rarity:1},[chosenGoal],{[rule.name]:1});assert.deepEqual(route.path[0].items,[rule.name]);assert(achieved(route.path.at(-1).after,[chosenGoal],1))}
const belt80=create('華麗腰帶',80),fire=allFamilies(belt80).find(f=>f.id==='FireResistance');const impossible=mixedSearch(belt80,[{...goalFor(fire),tier:1}],1,[],priceMap,Infinity,0);assert.equal(impossible.expanded,0);assert.match(impossible.reason,/物品等級/)

const belt=create('華麗腰帶',82),beltLife=allFamilies(belt).find(f=>f.id==='IncreasedLife'),beltFire=allFamilies(belt).find(f=>f.id==='FireResistance'),beltBlood=bloodFamilies(belt).find(f=>f.id==='AdditionalCharm')
const beltGoals=[{...goalFor(beltLife),min:120},{...goalFor(beltFire),tier:1},goalFor(beltBlood)]
const graphPrices={'蛻變石':1,'高階蛻變石':2,'增幅石':1,'富豪石':1,'崇高石':1,'無效石':1,'混沌石':1,'高階肉體精髓':2,'瑟薇拉的血瓶':2}
const graph=repairGraph(belt,beltGoals,graphPrices),policy=solveRepair(graph,1)
assert(policy&&graph.states.some(s=>s.actions.some(a=>a.items.includes('瑟薇拉的血瓶'))))
for(const state of graph.states)for(const action of state.actions){assert(Math.abs(action.edges.reduce((sum,[,p])=>sum+p,0)-1)<1e-7);if(action.items.includes('瑟薇拉的血瓶')){assert(state.item.mods.some(m=>m.id==='FireResistance'&&m.hit));assert(state.item.mods.some(m=>m.side==='suffix'&&!m.hit))}}
assert(Math.abs(policy.expected-policy.usage.reduce((sum,[name,n])=>sum+graphPrices[name]*n,0)-policy.swaps)<1e-7)
console.log('PASS belt adaptive policy with one prefix, one preserved suffix and one blood suffix')

const qualityBase={...create(Object.keys(EQUIPMENT.Amulets.bases)[0],82),rarity:2}
const amuletWithSuffix=roll(qualityBase,3,outcomes(qualityBase,3).filter(r=>r.f.side==='suffix'),()=>0)
const breach=essenceRulesFor(qualityBase).find(r=>fractureEssence(r))
assert(breach&&essenceAnalysis(amuletWithSuffix,breach.id).legal)
const quality=applyEssence(amuletWithSuffix,breach.id,null,[],()=>0)
assert(quality.mods.some(m=>m.crafted&&m.fractured&&m.value===20))
let full={...create('鐵鍛脛甲',82),rarity:2}
for(let n=0;n<6;n++)full=roll(full,3,outcomes(full,3),()=>0)
const branches=desecrationBranches(full,null)
assert.equal(branches.length,6)
assert(Math.abs(branches.reduce((v,b)=>v+b.p,0)-1)<1e-9)
assert(branches.every(b=>b.rows.length&&b.item.mods.length===5&&b.rows.every(r=>r.f.side===b.removed.side)))
console.log('PASS fractured quality essence and six full-item desecration removal branches')

const grasp=create('貪婪鎧甲',82)
assert.equal(baseMap[grasp.base],'Body_Armours_Grasping_Mail')
assert.equal(baseMap['符鍛貪婪鎧甲'],'Body_Armours_Grasping_Mail')
// 戒指詞綴可出現；法術傷害只屬創世之樹，所有戒指的一般詞池同樣不含。
assert(outcomes(grasp,0).some(r=>r.f.id==='IncreasedAccuracy'))
assert(!outcomes(grasp,0).some(r=>r.f.title.includes('法術傷害')))
assert(!outcomes(create('金環',82),0).some(r=>r.f.title.includes('法術傷害')))
let alloyBoot={...create('鐵鍛脛甲',82),rarity:2}
alloyBoot=roll(alloyBoot,3,outcomes(alloyBoot,3).filter(r=>r.f.side==='prefix'),()=>0)
const alloy=essenceRulesFor(alloyBoot).find(r=>r.name==='秘能合金')
assert(alloy?.alloy&&essenceAnalysis(alloyBoot,alloy.id).legal)
const alloyMade=applyEssence(alloyBoot,alloy.id,null,[],()=>0)
assert(alloyMade.mods.some(m=>m.crafted&&m.value===10&&m.text.includes('精魂')))
const abyssRule=essenceRulesFor(alloyBoot).find(abyssEssence)
const a=essenceAnalysis(alloyBoot,abyssRule.id)
assert(a.legal&&a.branches.length===2&&Math.abs(a.branches.reduce((n,b)=>n+b.p,0)-1)<1e-9)
const marked=applyEssence(alloyBoot,abyssRule.id,null,[],()=>0)
const abyssMark=marked.mods.find(m=>m.abyssMark)
assert(abyssMark)
const replacement=desecrationBranches(marked,null)[0]
assert(replacement.boosted&&replacement.removed===abyssMark&&replacement.rows.length)
assert.equal(replacement.item.mods.length,0)
assert(replacement.rows.every(r=>r.f.side===abyssMark.side))
const forgeItem={...create('鐵鍛脛甲',82),rarity:2,mods:[]}
let staged=forgeItem
for(let n=0;n<3;n++)staged=roll(staged,3,outcomes(staged,3).filter(r=>r.f.side==='suffix'),()=>0)
for(const mod of [...staged.mods]){const mark=forgeMarks(staged,mod).find(m=>m.grade===2);staged=addForgeMark(staged,mark)}
assert.equal(pendingForgeMarks(staged).length,3)
assert.equal(actions(staged).length,0)
const forged=reforgePending(staged,[],()=>0)
assert.equal(forged.mods.filter(m=>m.fractured).length,3)
assert.equal(pendingForgeMarks(forged).length,0)
console.log('PASS alloy crafting, Grasping Mail ring affixes without Genesis Tree families, Abyss mark replacement and three-stage forge')
