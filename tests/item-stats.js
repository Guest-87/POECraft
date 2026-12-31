'use strict'
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
for(const file of ['data','bases','socketables','engine','socket-crafting','planner','abyss','advanced','mixed','recovery','repair-search','base-stats','item-stats','market','swap'])
 vm.runInThisContext(fs.readFileSync('web/'+file+'.js','utf8'),{filename:file+'.js'})
initPools()
const close=(a,b,t=1e-6)=>assert(Math.abs(a-b)<=t*Math.max(1,Math.abs(b)),a+' vs '+b)
const text=(kind,base,mods,quality='')=>'物品種類: '+kind+'\n稀有度: 稀有\n測試\n'+base+(quality?'\n--------\n品質: +'+quality+'% (augmented)':'')+'\n--------\n物品等級: 82\n--------\n'+mods

// 手算：短弓 7 至 14、每秒 1.25 次。附加 20 至 30、增加 100%（50+50）、品質 20%、攻速 10%。
let i=parse(text('弓','短弓','附加 20 至 30 物理傷害\n增加 50% 物理傷害\n增加 10% 攻擊速度\n附加 25 至 40 火焰傷害','20'))
assert(i.mods.every(m=>m.key),JSON.stringify(i.mods))
let s=itemStats(i)
const speed=1.38,low=Math.round(27*1.5*1.2),high=Math.round(44*1.5*1.2)
close(s.speed,speed);close(s.pdps,(low+high)/2*speed);close(s.edps,32.5*speed);close(s.dps,s.pdps+s.edps)
// 鐵鍛脛甲護甲 57，附加 100、增加 50%，品質 10%。
i=parse(text('鞋子','鐵鍛脛甲','+100 護甲值\n增加 50% 護甲值','10'))
s=itemStats(i);assert.equal(s.armour,Math.round(157*1.5*1.1));assert.equal(s.defence,s.armour)
// 汙染附魔的本地數值也計入。
s=itemStats({...i,corruptionEnchants:[{text:'增加20%護甲值'}]});assert.equal(s.armour,Math.round(157*1.7*1.1))
// 混合詞綴計入，英文文字與法術、攻擊附加等非本地文字不混入。
assert.deepEqual(statLine('增加 20% 物理傷害'),[[10,'20',1]]);assert.deepEqual(statLine('20% increased Physical Damage'),[[10,'20',1]])
assert.deepEqual(statLine('攻擊附加 1 至 5 物理傷害'),[]);assert.deepEqual(statLine('增加 20% 護甲值破壞'),[]);assert.deepEqual(statLine('增加20%盟友的攻擊速度'),[])
assert.deepEqual(statLine('增加 30% 護甲值和能量護盾').map(r=>r[0]),[15,17]);assert.deepEqual(statLine('減少 5% 攻擊速度'),[[11,'5',-1]])
assert.deepEqual(statLine('Adds 3 to 7 Cold Damage').map(r=>r[0]),[4,5])
// 詞池中每一條本地護甲、傷害詞綴都要能辨識。
for(const [slug,entry] of Object.entries(equipmentCatalog)){
 const base=(BASES[slug]||[]).find(b=>baseStats(create(b,82)))
 if(!base)continue
 for(const f of naturalFamilies(create(base,82)))if(['BaseLocalDefences','DefencesPercent','DefencesPercentAndStunThreshold','BaseLocalDefencesAndLife','BaseLocalDefencesAndMana','BaseLocalDefencesAndDefencePercent','LocalPhysicalDamagePercent','LocalIncreasedPhysicalDamagePercentAndAccuracyRating'].includes(f.id))
  assert(familyStats(base,f)?.length,slug+' '+f.key)
}
// 鑲嵌符文計入；缺少基礎資料時為未知，不以零代替。
const bow=create('短弓',82),rune=Object.entries(SOCKETABLES.pools[baseMap['短弓']]).find(([,r])=>/^增加\d+%物理傷害$/.test(r.effect.replace(/\s/g,'')))
if(rune)assert(itemStats(withSocketSlots(bow,[{...SOCKETABLES.items[rune[0]],...rune[1]}])).pdps>itemStats(bow).pdps)
assert.equal(itemStat({...bow,base:'不存在的基底'},'dps'),null);assert.equal(matches({...bow,base:'不存在的基底'},statGoal('dps',1)),false)
assert.equal(matches(bow,statGoal('pdps',13)),true);assert.equal(matches(bow,statGoal('pdps',13.2)),false)
console.log('PASS weapon and defence totals, local affix recognition, runes and missing bases')

// 偽屬性：複合詞、單詞、固定詞綴與符文相加，命定、最大抗性、百分比、召喚物與條件式文字不計。
const fieldsOf=line=>statLine(line).map(([field,value,sign])=>[field,sign*value])
assert.deepEqual(fieldsOf('+27(20-30)%火焰抗性'),[[18,27]]);assert.deepEqual(fieldsOf('+13% to Cold and Chaos Resistances'),[[19,13],[21,13]])
assert.deepEqual(fieldsOf('-20%全元素抗性'),[[18,-20],[19,-20],[20,-20]]);assert.deepEqual(fieldsOf('+13點力量與智慧'),[[24,13],[26,13]])
assert.deepEqual(fieldsOf('+5 to all Attributes'),[[24,5],[25,5],[26,5]]);assert.deepEqual(fieldsOf('30% increased Movement Speed'),[[28,30]])
for(const line of ['命定: +20最大生命 (符文)','+2%最大火焰抗性','-10%最大全元素抗性','增加5%最大生命','召喚物+20%混沌抗性','每1力量+1護甲值','衝刺時增加8%移動速度','裝備的頭盔上每有8點護甲，+1最大生命','此武器的攻擊穿透25%的元素抗性','增加10%力量'])assert.deepEqual(statLine(line),[],line)
// 台服市集的實際掛單：以相同數值的偽屬性條件找到，計算結果須一致。
for(const {base,lines,totals} of JSON.parse(fs.readFileSync('tests/fixtures/trade-pseudo.json','utf8'))){
 const found=itemStats({...create(base,82),extra:lines})
 for(const [stat,value] of Object.entries(totals))assert.equal(found[stat],value,stat+' '+base+' '+lines.join('、'))
}
// 催化後的數值才是遊戲與市集顯示的數值。
const ring=parse(text('戒指','金環','+120 最大生命\n+45% 火焰抗性')),gilded=setQuality(ring,20,'life')
assert.deepEqual([itemStat(ring,'life'),itemStat(gilded,'life'),itemStat(gilded,'fire')],[120,144,45])
// 只列出部位支援的項目；裝備上已有的數值也算支援。
const offered=base=>pseudoChoices(create(base,82))
assert(['elemental','life','mana','allAttributes'].every(k=>offered('金環').includes(k))&&!offered('金環').includes('movement'))
assert(offered('鐵鍛脛甲').includes('movement')&&!offered('鐵鍛脛甲').includes('allAttributes')&&!offered('鐵鍛脛甲').includes('dexterity'))
assert.deepEqual(offered('短弓'),['dexterity','attributes']);assert(pseudoChoices({...create('短弓',82),extra:['+20最大生命 (符文)']}).includes('life'))
console.log('PASS pseudo stats match real market listings and are offered only where supported')

// 目標換成詞綴組合：以各階最低數值重算，每一組都必須達標。
const lowest=(item,goals)=>({...item,rarity:2,mods:goals.filter(g=>!g.stat&&!g.instill).map(g=>{
 const f=allFamilies(item).find(f=>f.key===g.key),t=f.tiers.filter(t=>t.ilvlReq<=item.level&&(!g.tier||t.displayTier<=g.tier)).at(-1),v=ranges(t).map(r=>r[0])
 return {id:f.id,key:f.key,side:f.side,tier:t.displayTier,value:Math.max(v[0],g.min),values:[Math.max(v[0],g.min),...v.slice(1)],text:''}})})
// 較高階的下限有時較低，「此階以上」的每一種結果都要達標。
for(const [base,stat,min] of [['短弓','dps',120],['短弓','edps',60],['鐵鍛脛甲','armour',250]]){
 const item=create(base,82),goal=statGoal(stat,min)
 for(const v of statVariants(item,[goal],1).variants){
  let made=[[]]
  for(const g of v.goals){
   const f=allFamilies(item).find(f=>f.key===g.key)
   made=made.flatMap(mods=>f.tiers.filter(t=>t.ilvlReq<=82&&t.displayTier<=g.tier).map(t=>{const values=ranges(t).map(r=>r[0]);return [...mods,{id:f.id,key:f.key,side:f.side,tier:t.displayTier,value:values[0],values,text:''}]}))
  }
  assert(made.every(mods=>matches({...item,rarity:2,mods},goal)),v.label)
 }
}
for(const [base,stat,min] of [['短弓','dps',120],['短弓','pdps',60],['短弓','edps',150],['鐵鍛脛甲','armour',250],['鐵鍛脛甲','defence',350],['鐵鍛脛甲','elemental',70],['金環','allElemental',12],['金環','resistCount',3],[BASES.Wands[0],'mana',150],[BASES.Body_Armours_str[0],'life',200]]){
 const item=create(base,82),goal=statGoal(stat,min),{variants}=statVariants(item,[goal],1)
 assert(variants.length>1,base+stat)
 for(const v of variants){
  const made=lowest(item,v.goals)
  assert.equal(v.need,v.goals.length);assert(achieved(made,v.goals,v.need));assert(matches(made,goal),v.label)
  assert(['prefix','suffix'].every(side=>v.goals.filter(g=>g.side===side).length<=3))
 }
}
// 其他目標占用欄位並一併保留；已有的詞綴直接沿用。
const boots=create('鐵鍛脛甲',82),fam=naturalFamilies(boots),life=fam.find(f=>f.id==='IncreasedLife'),move=fam.find(f=>f.id==='MovementVelocity')
const extra=[life,move].map(f=>({key:f.key,title:f.title,side:f.side,min:0,tier:3}))
let r=statVariants(boots,[...extra,statGoal('armour',150)],3)
assert(r.variants.length);for(const v of r.variants){assert(v.goals.filter(g=>g.side==='prefix').length<=3);assert(extra.every(g=>v.goals.includes(g)))}
const flat=fam.find(f=>f.id==='BaseLocalDefences'),owned={...boots,rarity:2,mods:[{id:flat.id,key:flat.key,side:'prefix',tier:1,value:175,values:[175],text:''}]}
r=statVariants(owned,[statGoal('armour',300)],1)
assert(r.variants[0].goals.some(g=>g.key===flat.key&&g.tier===1))
// 無法達成、只要求部分目標及缺少基底資料時說明原因。
assert.match(statVariants(create('鐵鍛脛甲',82),[statGoal('armour',5000)],1).reason,/最低保證/)
assert.match(statVariants(boots,[...extra,statGoal('armour',150)],2).reason,/全部/)
assert.match(statVariants({...boots,base:'不存在的基底'},[statGoal('armour',150)],1).reason,/缺少基礎數值/)
// 單詞與複合詞的搭配都要列出，並可和單條詞綴目標合用。
const plate=create(BASES.Body_Armours_str[0],82),ids=v=>v.goals.map(g=>g.key.split('|')[0])
r=statVariants(plate,[statGoal('life',200)],1)
assert(r.variants.some(v=>ids(v).length===1)&&r.variants.some(v=>ids(v).includes('IncreasedLife')&&ids(v).includes('BaseLocalDefencesAndLife')))
const single=naturalFamilies(plate).find(f=>f.id==='IncreasedLife'),both=[{key:single.key,title:single.title,side:'prefix',min:0,tier:3},statGoal('life',200)]
r=statVariants(plate,both,2)
assert(r.variants.length&&r.variants.every(v=>v.goals.includes(both[0])&&v.goals.length>1))
assert.match(statVariants(boots,[statGoal('elemental',90),statGoal('life',150),statGoal('armour',200)],3).reason,/位置不足/)
console.log('PASS stat goals expand to guaranteed affix combinations within slots')

// 組合可直接交給製作路線；期望成本與單獨搜尋該組合相同。
const prices=JSON.parse(fs.readFileSync('tests/recovery-prices.json','utf8')).prices
const cost=v=>routeSearch(boots,v.goals,v.need,[],prices,Infinity,10).paths[0]?.expected??Infinity
const easy=Math.min(...statVariants(boots,[statGoal('armour',100)],1).variants.map(cost)),hard=Math.min(...statVariants(boots,[statGoal('armour',250)],1).variants.map(cost))
assert(easy>0&&easy<hard&&Number.isFinite(hard))
// 掛單以總值比較：組合不同但總值相近視為相同條件。
const goal=[statGoal('armour',200)],pct=fam.find(f=>f.id==='DefencesPercent')
const made=(list)=>({...boots,rarity:2,mods:list.map(([f,value])=>({id:f.id,key:f.key,side:f.side,tier:1,value,values:[value],text:''}))})
const a=made([[flat,190],[pct,20]]),b=made([[flat,100],[pct,90]])
assert.deepEqual(Object.values(listingDifference(a,b,goal)).map(set=>[...set]),[[],[],[]])
assert.deepEqual([...listingDifference(made([[flat,190],[pct,100]]),b,goal).better],['目標護甲'])
console.log('PASS stat goals in route search and listing comparison')

// 台服市集掛單標示的數值。市集的 DPS 與防禦以至少 20% 品質計算。
for(const row of JSON.parse(fs.readFileSync('tests/fixtures/trade-stats.json','utf8'))){
 const sum=addStatLines(new Float64Array(STAT_FIELDS),row.lines.flatMap(statLines)),base=BASE_STATS[row.base]
 const own=statTotals(base,sum,row.quality),market=statTotals(base,sum,Math.max(20,row.quality)),near=(x,y)=>assert(Math.abs(x-y)<.011,JSON.stringify([row,x,y]))
 if(row.speed){near(own.speed,row.speed);near(own.pdps,(row.physical[0]+row.physical[1])/2*row.speed);near(market.pdps,row.pdps);near(market.edps,row.edps)}
 else{near(own.armour,row.armour);near(market.armour,row.market)}
}
console.log('PASS weapon and armour values match real market listings')
