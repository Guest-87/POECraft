const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
for(const name of ['data','bases','engine','planner','abyss','advanced','mixed'])vm.runInThisContext(fs.readFileSync('web/'+name+'.js','utf8'))
initPools()
const base=create('鐵鍛脛甲',82)
assert.throws(()=>parse('私人文字'))
assert.throws(()=>create('鐵鍛脛甲',101))
// PoB／交易工具的精簡英文匯出沒有分隔線，需求等級及固定詞綴數量為獨立欄位。
const compact='Rarity: MAGIC\nDragonscale Boots\nItem Level: 75\nLevelReq: 75\nImplicits: 0\n+153 to maximum Life'
const imported=parse(compact)
assert.equal(imported.base,'龍鱗長靴')
assert.equal(imported.level,75)
assert.equal(imported.rarity,1)
assert.equal(imported.block,'')
assert.equal(imported.mods.length,1)
assert.equal(imported.mods[0].value,153)
assert.equal(imported.mods[0].side,'prefix')
assert.equal(imported.mods[0].tier,1)
assert.equal(imported.mods[0].tierSource,'inferred')
assert.equal(imported.mods[0].text,'+153 最大生命')
assert.equal(imported.extra[0],'需求等級：75')
const translated=parse('Rarity: MAGIC\nBulwark Greaves\nItem Level: 71\nLevelReq: 65\nImplicits: 0\n+159 to maximum Life\n+38% to Lightning Resistance')
assert.equal(translated.block,'')
assert.deepEqual(translated.mods.map(m=>m.text),['+159 最大生命','+38% 閃電抗性'])
const socketed='Rarity: MAGIC\nDrakeskin Boots\nItem Level: 81\nSockets: S\nLevelReq: 80\nImplicits: 0\n+145 to maximum Life\n+39% to Lightning Resistance'
const socketItem=parse(socketed)
assert.equal(socketItem.base,'龍膚長靴')
assert.equal(socketItem.block,'')
assert.equal(socketItem.mods.length,2)
assert.deepEqual(socketItem.mods.map(m=>m.side),['prefix','suffix'])
assert.deepEqual(socketItem.mods.map(m=>m.tier),[1,2])
assert(parse(socketed.replace('+39%','+41%')).block)
assert(socketItem.extra.includes('插槽：S'))
assert.deepEqual(actions(socketItem),[2,4])
assert(parse(socketed.replace('Sockets: S','Sockets: S S')).extra.includes('插槽：S S'))
assert.equal(parse(socketed.replace('Item Level: 81\nSockets: S','Sockets: S\nItem Level: 81')).block,'')
assert(parse('Rarity: MAGIC\nDrakeskin Boots\n--------\nSockets: S\n--------\nItem Level: 81\n--------\n+145 to maximum Life').extra.includes('插槽：S'))
assert.deepEqual(actions(imported),[1,2,4])
assert.equal(parse(compact.replaceAll('\n','\\\n')).block,'')
assert.equal(parse(compact.replace('Implicits: 0','Implicits: 1\n5% increased Movement Speed')).mods.length,1)
assert(parse(compact.replace('Implicits: 0','Implicits: 2')).block)
assert(parse(compact.replace('Dragonscale Boots','Runeforged Dragonscale Boots')).block)
assert.equal(Object.keys(ENGLISH_BASES).length,Object.keys(baseMap).length)
for(const [english,zh] of Object.entries(ENGLISH_BASES))assert.equal(parse('Rarity: NORMAL\n'+english+'\nItem Level: 82\nImplicits: 0').base,zh)
const fullPriceMap=Object.fromEntries([...coins,...grades.slice(1).flatMap(g=>coins.map(c=>g+c)),...materials,...advancedMaterials].map(n=>[n,1]))
const buildGoals=ids=>ids.map(id=>{const f=allFamilies(base).find(row=>row.id===id);return {key:f.key,title:f.title,tier:f.blood?0:1,min:0}})
const sixGoals=buildGoals(['IncreasedLife','MovementVelocity','IncreasedMana','FireResistance','ColdResistance','LightningResistance'])
const sixRoute=mixedSearch(base,sixGoals,6,[],fullPriceMap,Infinity,0,{stateLimit:6000}).paths[0]
assert(sixRoute&&sixRoute.path.length>4&&achieved(sixRoute.path.at(-1).after,sixGoals,6))
const bloodGoals=buildGoals(['IncreasedLife','MovementVelocity','ImmuneToChill'])
const bloodRoute=mixedSearch(base,bloodGoals,3,[],fullPriceMap,Infinity,0,{stateLimit:6000}).paths[0]
assert(bloodRoute&&achieved(bloodRoute.path.at(-1).after,bloodGoals,3))
assert(bloodRoute.path.some(step=>step.label.includes('準備暫用後綴')))
const prepStep=bloodRoute.path.find(step=>step.after.mods.some(m=>m.bloodPrep)&&!step.before.mods.some(m=>m.bloodPrep))
assert(prepStep&&prepStep.p>0.5)
assert(Math.abs(prepStep.after.mods.find(m=>m.bloodPrep).bloodPrep.reduce((sum,v)=>sum+v.p,0)-1)<1e-10)
const quantity=routeQuantities([{p:.5,cost:1,items:['崇高石'],recovery:2,recoveryItems:['無效石','右旋廢止之兆']}],null)
assert.equal(quantity.steps[0].attempts,2)
assert.equal(quantity.steps[0].retries,1)
assert.deepEqual(quantity.totals,[['崇高石',2],['無效石',1],['右旋廢止之兆',1]])
const item='物品種類: 鞋子\n稀有度: 稀有\n風暴 足跡\n鐵鍛脛甲\n--------\n物品等級: 82\n--------\n'
const rare=parse(item+'{ 前綴詞綴 (階級: 1) }\n+150(140-159) 最大生命\n{ 後綴詞綴 (階級: 1) }\n+43(41-45)% 火焰抗性')
assert.equal(rare.block,'')
assert.equal(rare.mods[0].tier,1)
assert.equal(parse(item+'+150 最大生命').mods[0].tier,1)
assert.equal(parse(item+'{ 工藝 前綴詞綴 }\n+150 最大生命').mods[0].tier,null)
const lifeFamily=POOLS.Boots_str.find(f=>f.id==='IncreasedLife')
const originalLifeTiers=lifeFamily.tiers
try{
 lifeFamily.tiers=[...originalLifeTiers,{...originalLifeTiers[0],displayTier:2,ilvlReq:80}]
 const ambiguous=parse(item+'+150 最大生命')
 assert.equal(ambiguous.mods[0].tier,null)
 assert.deepEqual(ambiguous.mods[0].tierCandidates,[1,2])
 assert(!matches(ambiguous,{key:lifeFamily.key,min:150,tier:1}))
 assert(matches(ambiguous,{key:lifeFamily.key,min:150,tier:2}))
 assert.equal(parse(item.replace('82','75')+'+150 最大生命').mods[0].tier,1)
}finally{lifeFamily.tiers=originalLifeTiers}
assert.equal(actions(parse(item+'已汙染')).length,0)
assert.equal(actions(parse(item.replace('鐵鍛脛甲','未知武器')+'+120 最大生命')).length,0)
assert.equal(actions(parse(item+'無法辨識')).length,0)
assert.equal(outcomes(base,0).reduce((a,b)=>a+b.t.weight,0),113550)
assert.equal(outcomes(rare,3).reduce((a,b)=>a+b.t.weight,0),96550)
for(const name of Object.keys(baseMap)){
 for(const lvl of [1,60,82,100]){
  let i=create(name,lvl)
  for(const a of [0,1,2,3,3,3,5,4]){
   const o=outcomes(i,a)
   if(!o.length&&!baseMap[name].startsWith('Boots_'))break
   assert.ok(Math.abs(o.reduce((n,v)=>n+v.p,0)-1)<1e-8,name+' '+lvl+' '+a)
   assert(o.every(r=>!r.t||r.t.ilvlReq<=lvl))
   i=roll(i,a,o,()=>.421)
   assert(count(i,'prefix')<=3&&count(i,'suffix')<=3)
   assert.equal(i.mods.length,new Set(i.mods.map(m=>m.id)).size)
  }
 }
}
for(const [grade,weight] of [[1,50000],[2,20100]]){
 assert.equal(outcomes(base,0,grade).reduce((s,k)=>s+k.t.weight,0),weight)
}
assert.equal(outcomes(create('鐵鍛脛甲',45),0,2).reduce((s,k)=>s+k.t.weight,0),16300)
assert.equal(pool(base,3,35).reduce((s,k)=>s+k.t.weight,0),62050)
assert.equal(pool(base,3,50).reduce((s,k)=>s+k.t.weight,0),36450)
const goal={key:POOLS.Boots_str.find(f=>f.id==='MovementVelocity').key,min:35}
const results=compareRoutes(rare,[goal],1,[rare.mods[0]],[1,1,1,1,1,1],3,true,0,()=>.6)
assert.equal(results.length,1)
assert.equal(results[0].loss,0)
assert(results[0].cost<=3)
assert.throws(()=>compareRoutes(base,[{...goal,min:40}],1,[],[],100,false,0))
const stamps=['2026-12-27 10:00:00 GMT+8']
const chart={title:{text:'崇高石 <-> 混沌石 hour'},xAxis:[{data:stamps},{data:stamps}],series:[{name:'rate',data:[23]},{name:'volume traded',data:['200']}]}
const html='.setOption('+JSON.stringify(chart)+');'
const t=Date.parse('2026-12-27T10:00:00+08:00')
assert.equal(rates(html,t+36e5).C.v,23)
assert.deepEqual(rates(html,t),{})
assert.deepEqual(rates(html,t+108e5),{})
const dailyHTML='TW Realm Economy 24h volume traded <tr><td>2 蛻變石</td><td>1 崇高石</td><td>1,000</td></tr>'
assert.equal(daily(dailyHTML,{C:{v:28}})['蛻變石'],0.5)
assert.deepEqual(daily(dailyHTML,{}),{})
const divineHTML='TW Realm Economy 24h volume traded <tr><td>1 光明之兆</td><td>14 神聖石</td><td>19,000</td></tr><tr><td>1 蛻變石</td><td>1 神聖石</td><td>2</td></tr>'
assert.deepEqual(daily(divineHTML,{DIV:{v:792}},'神聖石'),{'光明之兆':14})
console.log('PASS import, weights, '+Object.keys(baseMap).length+' bases, 4 levels, 6 currencies, planning and prices')
const boots=parse(item+'+145 最大生命\n+43% 火焰抗性\n+42% 冰冷抗性')
const movement={key:POOLS.Boots_str.find(f=>f.id==='MovementVelocity').key,min:35,tier:1}
const advice=blocking(boots,movement,[movement],0)
assert(advice.direct>0&&advice.aimed>advice.direct)
assert(advice.plans.some(x=>x.side==='suffix'&&Math.abs(x.p-advice.aimed)<1e-8))
assert(advice.plans.some(x=>x.side==='prefix'&&x.p>advice.aimed))
assert(advice.plans.every(x=>x.blocker.id!=='MovementVelocity'))
assert.equal(removal(boots,'suffix',[boots.mods[1]]),null)
assert.equal(ribPool(base,'prefix').length,0)
for(const k of Object.keys(ABYSS)){
 if(!ABYSS[k].length||!BASES[k]?.length)continue
 const i={...create(BASES[k][0],82),rarity:2}
 if(k.startsWith('Boots_'))assert(ABYSS[k].every(f=>specialNames[f.name]))
 else assert(ABYSS[k].every(f=>f.title))
 for(const side of ['prefix','suffix']){
  const offers=reveal(i,side,false,()=>.71)
  const pool=ribPool(i,side)
  if(!pool.length){assert.equal(offers.length,0);continue}
  assert.equal(new Set(offers.map(x=>x.id)).size,Math.min(3,new Set(pool.map(o=>o.f.id)).size))
  assert(offers.every(x=>x.side===side&&x.desecrated))
  assert.equal(ribPool({...i,mods:[offers[0]]},opposite(side)).length,0)
  assert(Math.abs(ribPool(i,side).reduce((v,x)=>v+x.p,0)-1)<1e-8)
 }
}
const withBlock={...boots,mods:boots.mods.concat(reveal(boots,'suffix',false,()=>.34)[0])}
assert.equal(count(withBlock,'suffix'),3)
assert(directed(withBlock,0).every(o=>o.f.side==='prefix'))
assert.equal(ribPool(withBlock,'prefix').length,0)
console.log('PASS directional omens, blocker groups, reveal pools, slot limits, locked removals')
const magicLife={...create('鐵鍛脛甲',82),rarity:1,mods:[rare.mods[1]]}
assert(essenceAnalysis(magicLife,'greater-life').legal)
const essenceLife=applyEssence(magicLife,'greater-life',null,[],()=>0)
assert.equal(essenceLife.rarity,2)
assert.equal(essenceLife.mods.at(-1).value,100)
const four={...boots,mods:boots.mods.concat({id:'IncreasedMana',key:POOLS.Boots_str.find(f=>f.id==='IncreasedMana').key,side:'prefix',value:80,text:'最大魔力 80'})}
assert.equal(fractureAnalysis(four,four.mods[0]).p,.25)
const fracturedFour=applyFracture(four,four.mods[0],()=>0)
assert(fracturedFour.mods[0].fractured)
assert(outcomes(fracturedFour,4).every(o=>o.remove!==0))
assert.equal(removal(fracturedFour,'prefix',[],fracturedFour.mods[0]),null)
console.log('PASS essence guarantees, crafted conflicts and fracture eligibility')

// Other equipment uses its own real class pools and materials, not shoe rules.
if(globalThis.CRAFT_BASES){
 const priceMap=Object.fromEntries([...coins,...grades.slice(1).flatMap(g=>coins.map(c=>g+c)),...materials,...advancedMaterials].map(name=>[name,1]))
 for(const [slug,slot,bone,forge] of [
  ['Helmets_str','頭部','保存良好的肋骨','無救皮革'],['Body_Armours_str','胸甲','保存良好的肋骨','無救皮革'],
  ['Gloves_dex','手套','保存良好的肋骨','無救皮革'],['Rings','戒指','保存良好的鎖骨','燦燿金錠'],
  ['Amulets','項鍊','保存良好的鎖骨','燦燿金錠'],['Belts','腰帶','保存良好的鎖骨','無救皮革'],
  ['Bows','主手武器','保存良好的顎骨','緋紅鐵錠'],['Shields_str','副手武器／盾牌','保存良好的肋骨','無救皮革']
 ]){
  const i=create(BASES[slug][0],82),normal=POOLS[slug].find(f=>f.side==='prefix'&&f.tiers.some(t=>t.ilvlReq<=82))
  assert.equal(baseSlot(slug),slot);assert.equal(bonesFor(i)[0],bone);assert.equal(forgeMaterialsFor(i)[1],forge)
  const g={key:normal.key,title:normal.title,tier:0,min:0}
  const routes=mixedSearch(i,[g],1,[],priceMap,Infinity,0,{stateLimit:1000}).paths
  assert(routes.length&&achieved(routes[0].path.at(-1).after,[g],1),slug)
  const rare={...i,rarity:2,mods:[]},special=ABYSS[slug].find(f=>f.tiers.some(t=>t.ilvlReq<=82))
  assert(special,slug)
  const abyssGoal={key:special.key,title:special.title,tier:0,min:0}
  const abyssRoute=mixedSearch(rare,[abyssGoal],1,[],priceMap,Infinity,0,{stateLimit:1000}).paths[0]
  assert(abyssRoute?.path.some(step=>step.items.some(n=>bonesFor(i).includes(n))),slug)
  const blood=bloodFamilies(i).find(f=>bloodGrades(i,f).length&&ranges(f.tiers[0])[0][1]>=0)
  assert(blood,slug)
  const junk=POOLS[slug].find(f=>f.side==='suffix'&&f.id!==blood.id),prepared={...rare,mods:[{id:junk.id,key:junk.key,side:'suffix',tier:1,value:1}]}
  const goal={key:blood.key,title:blood.title,tier:0,min:0}
  const route=mixedSearch(prepared,[goal],1,[],priceMap,Infinity,0,{stateLimit:1000}).paths[0]
  assert(route?.path.some(step=>step.forge?.some(mark=>mark.grade>=4)),slug)
  assert(route.path.at(-1).after.mods.some(m=>m.key===goal.key&&m.fractured))
 }
 const helmet=create(BASES.Helmets_str[0],82),ring=create(BASES.Rings[0],82)
 const magic=i=>({...i,rarity:1,mods:[]})
 assert.equal(applyEssence(magic(helmet),'高階肉體精髓',null,[],()=>0).mods[0].value,120)
 assert.equal(applyEssence(magic(ring),'低階肉體精髓',null,[],()=>0).mods[0].value,20)
 const bow=create(BASES.Bows[0],82),effect=essenceRulesFor(bow).find(r=>r.name==='低階磨礪精髓')
 assert(effect&&effect.ranges.length===2)
 assert.deepEqual(applyEssence(magic(bow),effect.id,null,[],()=>0).mods[0].values,[4,7])
 const hLife=POOLS.Helmets_str.find(f=>f.id==='IncreasedLife'),hBlood=bloodFamilies(helmet).find(f=>f.id==='ShrinesBecomeVampireShrines'),hAbyss=ABYSS.Helmets_str.find(f=>f.id==='PresenceRadius')
 const temporary=POOLS.Helmets_str.find(f=>f.side==='suffix'&&f.id!==hBlood.id&&f.id!==hAbyss?.id)
 const hybridStart={...helmet,rarity:1,mods:[{id:temporary.id,key:temporary.key,side:'suffix',value:1,tier:1}]}
 const hybridGoals=[{key:hLife.key,title:hLife.title,tier:0,min:120},{key:hBlood.key,title:hBlood.title,tier:0,min:0},{key:hAbyss.key,title:hAbyss.title,tier:0,min:0}]
 const hybridPrices={...priceMap,'高階肉體精髓':.01}
 const hybrid=mixedSearch(hybridStart,hybridGoals,3,[],hybridPrices,Infinity,0,{stateLimit:6000}).paths[0]
 assert(hybrid&&achieved(hybrid.path.at(-1).after,hybridGoals,3))
 assert(hybrid.path.some(s=>s.items.includes('高階肉體精髓')))
 assert(hybrid.path.some(s=>s.items.includes('艾爾德拉的血瓶')))
 assert(hybrid.path.some(s=>s.items.some(n=>bonesFor(helmet).includes(n))))
 const quantities=routeQuantities(hybrid.path,0)
 assert(Math.abs(hybrid.expected-quantities.totals.reduce((sum,[name,count])=>sum+hybridPrices[name]*count,0))<1e-8)
 console.log('PASS mixed helmet route: '+hybrid.path.map(s=>s.title).join(' → ')+'; expected '+hybrid.expected.toFixed(4))
 console.log('PASS eight non-boot equipment classes, contextual bones, forge materials, blood routes and essence ranges')
}
