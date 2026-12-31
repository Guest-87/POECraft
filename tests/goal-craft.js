'use strict'
// 目標與所需工藝：複合詞標示、符文與插槽、收尾工藝的機率與成本，以及衝突說明。價格為合成值。
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
global.document={addEventListener(){}}
for(const name of ['data','bases','socketables','instills','engine','socket-crafting','planner','abyss','advanced','corruption','goal-craft','mixed','step-advice','recovery','repair-search'])vm.runInThisContext(fs.readFileSync('web/'+name+'.js','utf8'),{filename:name+'.js'})
initPools()
const near=(a,b,e=1e-9)=>assert(Math.abs(a-b)<e*Math.max(1,Math.abs(b)),a+' ≠ '+b)
const goal=f=>f.finish?finishGoal(f):{key:f.key,title:f.title,side:f.side,tier:0,min:0}
const boots={...create('鐵鍛脛甲',82),rarity:2},families=goalFamilies(boots),finish=finishFamilies(boots)
const cooldown=goal(families.find(f=>f.key==='chronomancy|ChronomancyCooldown')),star='烏特雷的星空'

// 每個部位的複合詞都要認得，且標題列出所有屬性。
let hybrids=0
for(const slug of new Set(Object.values(baseMap))){
 const item=create(Object.keys(baseMap).find(base=>baseMap[base]===slug),82)
 for(const f of goalFamilies(item)){
  const lines=(catalogTemplates(slug,f,f.tiers[0]||{valueRange:[],statText:''})[0]||'').replace(/\n?local [a-z ]+\[\d+\]/g,'').split('\n').filter(Boolean)
  if(lines.length<2)continue
  hybrids++;assert(hybridFamily(slug,f),slug+' '+f.key)
  assert.equal(familyTitleText(slug,f).split('＋').length>=lines.length,true)
  for(const t of f.tiers)assert(hybridTierText(slug,f,t),f.key)
 }
}
assert(hybrids>100)
const stun=families.find(f=>f.id==='DefencesPercentAndStunThreshold')
assert.equal(hybridTierText('Boots_str',stun,stun.tiers[0]),'增加39～42%護甲值＋暈眩門檻+95～136')
assert(!hybridFamily('Boots_str',families.find(f=>f.id==='IncreasedLife')))
// 複合詞與單一詞綴的 key 不同，各占一個位置。
const mace=create(Object.keys(baseMap).find(b=>baseMap[b]==='One_Hand_Maces'),82),both=naturalFamilies(mace).find(f=>/物理傷害\n.*命中/.test(f.title)),plain=naturalFamilies(mace).find(f=>f.title==='增加#%物理傷害')
assert(both.key!==plain.key&&!matches({mods:[{key:both.key,value:99}]},goal(plain)))
console.log('PASS '+hybrids+' hybrid modifiers across slots')

// 使用者的例子：沒有插槽時先打洞再鑲，空插槽直接鑲，一般符文會被取代，被綁定時說明原因。
const slot=(id,extra)=>({id,...SOCKETABLES.items[id],...extra}),loose={id:'Iron_Rune',name:'鐵符文',bound:false}
assert.deepEqual(goalCraft(boots,cooldown).ways,[['巧匠石',star]])
assert.deepEqual(goalCraft({...boots,sockets:[null]},cooldown).ways,[[star]])
assert.match(goalCraft({...boots,sockets:[loose]},cooldown).note,/不能取下.*失去鐵符文/)
const bound={...boots,sockets:[slot('Serles_Triumph',{bound:true})]}
assert.match(goalCraft(bound,cooldown).reason,/插槽已被不能取下的符文佔滿/)
assert.match(repairBlockReason(bound,[cooldown]),/要先鑲「烏特雷的星空」/)
assert.equal(goalCraft({...boots,sockets:[slot('Uhtreds_Sidereus')]},cooldown),null)
assert.equal(repairBlockReason(boots,[cooldown]),null)
// 實戰的下一步可能先洗詞，順序中仍要看得到打洞與鑲符文。
const prices=new Proxy({'崇高石':1,'無效石':3,'巧匠石':2,[star]:50},{get:(t,k)=>typeof k==='string'?t[k]??(/符文$/.test(k)?4:undefined):t[k]})
const {search}=searchRepair(boots,[cooldown],1,prices,[],{exit:1e6,limit:120})
assert(search.outline.some(items=>items.includes('巧匠石')&&items.includes(star)),JSON.stringify(search.outline))
console.log('PASS cooldown boots with no socket, empty, replaceable and bound sockets')

// 其他來源都要列出材料。
const craftOf=(item,test)=>goalCraft(item,goal(goalFamilies(item).find(test)))
assert.deepEqual(craftOf(boots,f=>f.blood),{...craftOf(boots,f=>f.blood),kind:'血鍛',ways:[['艾爾德拉的血瓶']]})
assert(craftOf(boots,f=>f.abyss&&!f.blood).ways.flat().includes('保存良好的肋骨'))
assert(craftOf(boots,f=>f.essenceOnly).ways.length)
assert(craftOf(create('紅寶石',82),f=>f.liquid).ways.length)
assert(craftOf({...mace,rarity:2},f=>f.key.startsWith('destruction|')).ways[0].includes('索魯德的強權'))
for(const [test,text] of [[f=>f.blood,/只能有一條血鍛/],[f=>f.abyss&&!f.blood,/只能有一條褻瀆/],[f=>f.essenceOnly,/精髓/]])
 assert.match(goalConflict(boots,families.filter(test).slice(0,2).map(goal)),text)

// 汙染附魔：成功率與成本可直接驗算，沒中時整件重做。
const enchant=goal(finish.find(f=>f.finish==='enchant')),vaal={'瓦爾寶珠':10},{rows}=corruptionLottery(boots)
const p=rows.filter(r=>r.enchant?.id===enchant.ref).reduce((sum,r)=>sum+r.p,0),only=routeSearch(boots,[enchant],1,[],vaal,Infinity,100).paths[0]
near(only.path[0].p,p);near(only.expected,(10+(1-p)*100)/p)
assert(matches(only.path.at(-1).after,enchant)&&!matches(boots,enchant))
// 腐化之兆排除「不變」，成功率較高；便宜時應採用。
assert.deepEqual(routeSearch(boots,[enchant],1,[],{...vaal,'腐化之兆':1},Infinity,100).paths[0].path[0].items,['腐化之兆','瓦爾寶珠'])
const wrap=addInstillCost({expected:50,gross:50,craftCost:50,rebuildCost:0,saleExpected:0,swaps:0,operations:3,recovered:0,fee:100,p:1,usage:[['崇高石',2]]},{name:'x',goal:enchant,recipe:{items:['瓦爾寶珠'],cost:10,p}})
near(wrap.expected,(60+(1-p)*100)/p);near(Object.fromEntries(wrap.usage)['瓦爾寶珠'],1/p)
// 奉獻附魔：補滿詞綴後，移除到目標的機率為目標數／詞綴數。
const life=families.find(f=>f.id==='IncreasedLife'),ready={...boots,mods:[{id:life.id,key:life.key,side:life.side,value:100,tier:3}]}
const upgrade=goal(finish.find(f=>f.finish==='upgrade')),costs={...prices,'沙漠符文':4,...vaal,'崇高石':1,'瓦爾寶珠':10,'科佩克奉獻寶珠':30}
const up=routeSearch(ready,[goal(life),upgrade],2,[],costs,Infinity,100).paths[0]
near(up.path.at(-1).p,5/6);assert.equal(up.path[0].items.length,5);assert(achieved(up.path.at(-1).after,[goal(life),upgrade],2))
// 鑲嵌物為固定步驟，與需要同一插槽的符文衝突。
const rune=goal(finish.find(f=>f.id==='Desert_Rune')),fixed=routeSearch(ready,[goal(life),rune],2,[],costs,Infinity,100).paths[0]
assert.deepEqual(fixed.path.map(s=>s.items),[['巧匠石','沙漠符文']]);near(fixed.expected,6)
assert.match(goalConflict(boots,[cooldown,rune]),/「烏特雷的星空」與「沙漠符文」都要佔插槽/)
assert.match(goalConflict(boots,[enchant,goal(finish.filter(f=>f.finish==='enchant')[1])]),/一個附魔/)
assert.match(routeSearch({...ready,corrupted:true},[enchant],1,[],vaal,Infinity,100).reason,/已汙染/)
console.log('PASS special crafts, corruption odds, upgrades, sockets and conflicts')
