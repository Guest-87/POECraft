// 符文納入規劃與卡詞計算。價格為合成值，只供驗算。
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
global.document={addEventListener(){}}
for(const name of ['data','bases','socketables','instills','engine','socket-crafting','planner','abyss','advanced','mixed','step-advice','recovery','repair-search'])vm.runInThisContext(fs.readFileSync('web/'+name+'.js','utf8'))
initPools()
const near=(a,b,e=1e-9)=>assert(Math.abs(a-b)<e*Math.max(1,Math.abs(b)),a+' ≠ '+b)
const baseOf=slug=>Object.keys(baseMap).find(b=>baseMap[b]===slug&&!create(b,82).block)
const boots=create('鐵鍛脛甲',82),families=goalFamilies(boots),find=key=>families.find(f=>f.key===key||f.id===key)
const goal=(f,tier=0,min=0)=>({key:f.key,title:f.title,side:f.side,tier,min})
const low=(item,id)=>{const f=naturalFamilies(item).find(f=>f.id===id),t=f.tiers.at(-1);return {id:f.id,key:f.key,side:f.side,tier:t.displayTier,value:ranges(t)[0]?.[0]??0,values:ranges(t).map(r=>r[0]),text:f.title}}
const cooldown=goal(find('chronomancy|ChronomancyCooldown'),1),name='烏特雷的星空'

// 未鑲嵌也能選符文詞綴，抽選時仍不會出現。
assert(!allFamilies(boots).some(f=>f.key===cooldown.key))
assert.equal(runeForGoal(boots,cooldown.key).name,name)
assert.equal(runeForGoal(boots,find('IncreasedLife').key),null)
assert.equal(new Set(families.map(f=>f.key)).size,families.length)
const rare={...boots,rarity:2,mods:[low(boots,'IncreasedLife')]}
assert.equal(targetChance(outcomes(rare,3),cooldown),0)

// 開插槽、鑲嵌、崇高石：費用與命中率可直接驗算。
const prices={'崇高石':1,'巧匠石':2,[name]:10}
const route=mixedSearch(rare,[cooldown],1,[],prices,Infinity,5).paths[0]
const socketed=socketOption(rare,'Uhtreds_Sidereus').apply(rare),p=targetChance(outcomes(socketed,3),cooldown)
assert.deepEqual(route.path.map(s=>s.items),[['巧匠石',name],['崇高石']])
near(route.path[1].p,p);near(route.expected,(13+(1-p)*5)/p)
assert(mixedSearch(rare,[cooldown],1,[],{'崇高石':1,'巧匠石':2},Infinity,5).missing.includes(name))
assert.deepEqual(mixedSearch({...rare,sockets:[null]},[cooldown],1,[],prices,Infinity,5).paths[0].path[0].items,[name])
// 綁定的符文不能取代，一般符文可以。
const bound={id:'Serles_Triumph',...SOCKETABLES.items.Serles_Triumph},loose={id:'Iron_Rune',name:'鐵符文',bound:false}
const full=first=>({...rare,sockets:Array.from({length:baseSocketLimit(boots.base)},(_,n)=>n?bound:first)})
assert.equal(socketOption(full(bound),'Uhtreds_Sidereus'),null)
assert.match(mixedSearch(full(bound),[cooldown],1,[],prices,Infinity,5).reason,/無法達成/)
assert.equal(socketOption(full(loose),'Uhtreds_Sidereus').replaced,'鐵符文')
assert.equal(plannedRunes(socketed,[cooldown]).length,0)
// 依結果補救也會自行鑲嵌。
const repaired=searchRepair(rare,[cooldown],1,{...prices,'無效石':1,'混沌石':1},[],{fee:5,limit:120}).search
assert(repaired.upper>12&&repaired.upper<route.expected)
console.log('PASS rune-only targets, socket step cost, binding and repair')

// 沒選符文詞綴時，鑲了只會稀釋：每階原有詞綴依相同比例下降。
const life=goal(find('IncreasedLife'),2),blank={...boots,rarity:2},open=socketOption(blank,'Uhtreds_Sidereus').apply(blank)
const plain=outcomes(blank,3),mixed=outcomes(open,3)
near(targetChance(mixed,life),targetChance(plain,life)*plain.length/mixed.length)
const free=mixedSearch(blank,[life],1,[],prices,Infinity,5).paths[0]
assert(!free.path.some(s=>s.items.includes(name)))
const compared=socketComparison(blank,[life],1,[],prices,5,free)
assert.equal(compared.length,1);assert.equal(compared[0].needed,false);assert(compared[0].first>free.expected)
// 四條後綴目標需要瑟雷的凱旋。
const suffixes=naturalFamilies(boots).filter(f=>f.side==='suffix'&&f.tiers.some(t=>t.ilvlReq<=82)).slice(0,4).map(f=>goal(f))
assert(plannedRunes(blank,suffixes).includes('Serles_Triumph'))
assert(!plannedRunes(blank,suffixes.slice(0,3)).length)
console.log('PASS dilution comparison and extra suffix capacity')

// 阿德爾：換算後的來源詞綴即使骰到最低，轉化後仍達標。
const mace=create(baseOf('One_Hand_Maces'),82),chaos=goalFamilies(mace).find(f=>f.key==='aldur|附加#至#混沌傷害')
for(const want of [goal(chaos,3),goal(chaos,0,ranges(chaos.tiers.find(t=>t.displayTier===4))[0][0])]){
 const variants=aldurVariants(mace,[want])
 assert.equal(variants.length,3)
 for(const {option,goals:[g]} of variants){
  const f=naturalFamilies(mace).find(f=>f.key===g.key),t=f.tiers.find(t=>t.displayTier===g.tier),values=ranges(t).map(r=>r[0]);values[0]=Math.max(values[0],g.min)
  const item={...mace,rarity:2,mods:[{id:f.id,key:f.key,side:f.side,tier:t.displayTier,value:values[0],values,text:f.title}]}
  assert(matches(applyAldur(item,option.id),want),g.title)
 }
}
const converted=routeSearch({...mace,rarity:2},[goal(chaos,3)],1,[],{'崇高石':1,'巧匠石':2,'阿德爾的背叛':20},Infinity,5).paths[0]
assert.deepEqual(converted.path.map(s=>s.items),[['崇高石'],['巧匠石','阿德爾的背叛']])
const hit=converted.path[0].p;near(converted.expected,(1+hit*22+(1-hit)*5)/hit)
assert(matches(converted.path.at(-1).after,goal(chaos,3)))
console.log('PASS transformed damage targets keep their guaranteed tier')

// 卡位：後綴剩一格時，用褻瀆佔滿後崇高石只會出前綴，不必再花提升之兆。
const nearly={...boots,rarity:2,mods:[low(boots,'FireResistance'),low(boots,'ColdResistance')]},move=goal(find('MovementVelocity'),1),ids=new Set([find('MovementVelocity').id])
const filled=blockFill(nearly,'suffix',false,ids)
assert.equal(count(filled,'suffix'),3);assert.equal(blockFill({...nearly,mods:nearly.mods.slice(1)},'suffix',false,ids),null)
assert(directed(filled,0).every(row=>row.f.side==='prefix'))
const group=blockGroup(nearly,'prefix',ids),after={...nearly,mods:[...nearly.mods,group.mod]}
near(targetChance(directed(after,0,'prefix'),move),targetChance(directed(nearly,0,'prefix'),move)/(1-group.share))
const costs={'崇高石':1,'無效石':3,'保存良好的肋骨':.5,'右旋死靈術之兆':.5,'左旋死靈術之兆':.5,'光明之兆':1}
const solve=table=>searchRepair(nearly,[move],1,table,[],{fee:40,limit:300}).search
const {'右旋死靈術之兆':_,'左旋死靈術之兆':__,...without}=costs
assert(solve(costs).upper<solve(without).upper)
const advice=keepAdvice(filled,[move])
assert(advice.keep.length&&advice.keep.every(k=>k.sideFull&&k.kept>k.gone&&/只會出前綴/.test(k.reason)))
const crowded={...boots,rarity:2,mods:[low(boots,'MovementVelocity'),low(boots,'FireResistance')]}
assert.match(keepAdvice(crowded,[move]).clear[0].reason,/同組/)
assert.equal(keepAdvice(filled,[goal(find('FireResistance'))]).keep.length,0)
assert(stepNotes([name])[0].warn&&!stepNotes(['崇高石']).length)
console.log('PASS blocking by filled side and by group, with keep and clear advice')
