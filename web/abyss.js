'use strict'
const specialNames={
 'Cold and Chaos Resistances':'冰冷和混沌抗性',
 'Fire and Chaos Resistances':'火焰和混沌抗性',
 'Lightning and Chaos Resistances':'閃電和混沌抗性',
 'Corrupted Blood cannot be inflicted on you':'無法對你造成腐化之血',
 'Dexterity and Intelligence':'敏捷與智慧',
 'Strength and Intelligence':'力量與智慧',
 'Strength and Dexterity':'力量與敏捷',
 'metres to Dodge Roll distance':'閃避翻滾距離（公尺）',
 'increased Life Regeneration Rate while moving':'移動時增加生命回復率',
 'increased Mana Cost Efficiency if you have Dodge Rolled Recently':'若你近期有閃避翻滾，增加魔力消耗效用',
 'increased Mana Regeneration Rate while stationary':'處於靜止狀態時，增加魔力回復率',
 'reduced Duration of Bleeding on You':'減少你身上的流血持續時間',
 'reduced Poison Duration on you':'減少你身上的中毒持續時間',
 'reduced Ignite Duration on you':'減少你身上的點燃持續時間',
 'reduced Slowing Potency of Debuffs on You':'減少你身上的減益效果緩速程度'
}
const ribs=['保存良好的肋骨','古老的肋骨']
function partMaterials(i){
 const type=baseMap[i.base]||i.itemClass||''
 if(/Waystones|換界石/i.test(type))return {bone:'脊椎',blood:[]}
 if(/Boots|Helmet|Gloves|Body.Armour|Shield|Focus|Foci|Targes|Bucklers|鞋|靴|頭盔|手套|胸甲|身體護甲|盾牌|法器/i.test(type))return {bone:'肋骨',blood:['艾爾德拉的血瓶']}
 if(/Amulet|項鍊/i.test(type))return {bone:'鎖骨',blood:['瑞瑟瓦的血瓶','瑟薇拉的血瓶']}
 if(/Ring|戒指/i.test(type))return {bone:'鎖骨',blood:['瑞瑟瓦的血瓶']}
 if(/Belt|腰帶/i.test(type))return {bone:'鎖骨',blood:['瑟薇拉的血瓶']}
 if(/Quiver|箭袋/i.test(type))return {bone:'顎骨',blood:[]}
 if(/Weapon|Bow|Crossbow|Sword|Axe|Mace|Staff|Stave|Wand|Sceptre|Spear|Dagger|Claw|Flail|Talisman|Trap|武器|弓|劍|斧|錘|杖|矛|匕首|爪/i.test(type))return {bone:'顎骨',blood:['科馬凱的血瓶']}
 if(/Jewel|珠寶|Ruby|Emerald|Sapphire|Diamond/i.test(type))return {bone:'顱骨',blood:[]}
 return {blood:[]}
}
function partBones(i){
 const {bone}=partMaterials(i)
 return !bone?[]:['顱骨','脊椎'].includes(bone)?['保存良好的'+bone]:[...['破碎的','保存良好的','古老的'].map(p=>p+bone),...(bone==='鎖骨'?['畸變的鎖骨']:[])]
}
const bloodVialFaction={'科馬凱的血瓶':'conquerors_karui_mod','艾爾德拉的血瓶':'conquerors_ezomyte_mod','瑞瑟瓦的血瓶':'conquerors_maraketh_mod','瑟薇拉的血瓶':'conquerors_vampire_mod'}
const boneFor=(i,ancient=false)=>partBones(i).find(n=>n.startsWith(ancient?'古老的':'保存良好的'))
const revealMaterials=(i,ancient=false)=>partBones(i).filter(n=>ancient?n.startsWith('古老的')&&i.level>=40:n.startsWith('保存良好的')||i.level<=64&&n.startsWith('破碎的'))
// Rare time-lost jewels accept a cranium but zero-weight exclusive abyss affixes remain unavailable.
// 權杖沒有深淵專屬詞綴，褻瀆只會揭露一般詞綴；族群預兆因此沒有候選。
const supportsReveal=i=>!!partMaterials(i).bone&&(!!ABYSS[baseMap[i.base]]?.length||baseMap[i.base]==='Sceptres')&&(partMaterials(i).bone!=='顱骨'||/^(Time-Lost_)?(Ruby|Emerald|Sapphire|Diamond)$/.test(baseMap[i.base]))
const factionOmens={'領主之兆':'ulaman_mod','諸侯之兆':'amanamu_mod','黑血者之兆':'kurgal_mod'}
const cleanup=['光明之兆','無效石']
const echo='深淵迴響之兆'
const sideName={prefix:'前綴',suffix:'後綴'}
const opposite=s=>s==='prefix'?'suffix':'prefix'
const omen=(s,type)=>(s==='prefix'?'左旋':'右旋')+type+'之兆'
const materials=[...['肋骨','顎骨','鎖骨'].flatMap(b=>['破碎的','保存良好的','古老的'].map(p=>p+b)),'保存良好的顱骨','保存良好的脊椎','畸變的鎖骨','腐敗之兆',...Object.keys(factionOmens),cleanup[0],echo,'大幅提升之兆','大幅廢止之兆',...['死靈術','提升','廢止','加冕','抺除'].flatMap(t=>['prefix','suffix'].map(s=>omen(s,t)))]
for(const rows of Object.values(ABYSS))for(const f of rows){
 f.abyss=true
 f.key='abyss|'+f.name
 f.title=f.localizedTitle||specialNames[f.name]||f.name+'（待核對）'
 if(f.groups)sharedModGroups.set(f.key,f.groups)
}
// 台服 Boots_str 鮮血標記池（1.0.1）。其他防禦類型待資料核對。
const bloodRows=[['GrantedSkill','賦予技能：分解'],['ImmuneToChill','免疫冰緩'],['CannotBeFrozen','無法被冰凍']].map(([id,title])=>({id,key:'blood|'+id,name:title,title,side:'suffix',blood:true,abyss:true,tiers:[{displayTier:1,ilvlReq:65,valueRange:[1,1],statText:title,weight:1}]}))
for(const entry of Object.values(globalThis.EQUIPMENT||{}))for(const f of entry.blood){
 f.blood=true;f.abyss=true;f.key='blood|'+f.id+'|'+f.name;f.title=f.localizedTitle
}
for(const entry of Object.values(globalThis.EQUIPMENT||{}))for(const f of entry.otherworldly||[]){f.abyss=true;f.otherworldly=true;f.key='otherworldly|'+f.id+'|'+f.name;f.title=f.localizedTitle}
const otherworldlyFamilies=i=>globalThis.EQUIPMENT?.[baseMap[i.base]]?.otherworldly||[]
const bloodFamilies=i=>baseMap[i.base]==='Boots_str'?bloodRows:(globalThis.EQUIPMENT?.[baseMap[i.base]]?.blood||[])
const allFamilies=i=>[...naturalFamilies(i),...(typeof socketFamilies==='function'?[...socketFamilies(i),...i.mods.map(convertedFamily).filter(Boolean)]:[]),...(ABYSS[baseMap[i.base]]||[]),...otherworldlyFamilies(i),...bloodFamilies(i),...(typeof essenceTargets==='function'?essenceTargets(i):[])]
// 含尚未鑲嵌的符文詞綴，只用來查詢目標，不代表目前就能洗出。
const goalFamilies=i=>typeof slotClassPools!=='function'?allFamilies(i):[...allFamilies({...i,importingPools:slotClassPools(i).map(p=>p.socket)}),...betrayalFamilies(i)]
function normalize(list){
 const total=list.reduce((v,x)=>v+x.p,0)
 return list.map(x=>({...x,p:x.p/total}))
}
function directed(i,grade,side){
 const rows=outcomes(i,3,grade)
 return side?normalize(rows.filter(x=>x.f.side===side)):rows
}
function ribPool(i,side,ancient=false,boosted=false,variant=null){
 if(typeof socketPoolWarning==='function'&&socketPoolWarning(i))return []
 if(!supportsReveal(i)||i.block||i.mods.some(m=>m.forgemark)||i.rarity!==2||side&&count(i,side)>=rareCap(i,side)||i.mods.some(m=>m.desecrated))return []
 const special=(variant==='otherworldly'?otherworldlyFamilies(i):ABYSS[baseMap[i.base]]).flatMap(f=>f.tiers.map(t=>({f,t})))
 const faction=factionOmens[variant]
 if(faction&&!['顎骨','鎖骨'].includes(partMaterials(i).bone))return []
 const floor=Math.max(ancient?40:0,boosted?Math.floor(i.level*.4):0)
 return normalize(averageSocketRows([...(variant?[]:pool(i,rareCap(i),floor)),...special]
  .filter(({f,t})=>(!side||f.side===side)&&count(i,f.side)<rareCap(i,f.side)&&(!faction||t.tags?.includes(faction))&&t.ilvlReq<=i.level&&(!ancient||t.ilvlReq>=40)&&(!boosted||t.ilvlReq>=Math.min(floor,Math.max(...f.tiers.filter(t=>t.ilvlReq<=i.level&&t.weight>0).map(t=>t.ilvlReq))))&&t.weight>0&&!i.mods.some(m=>modGroupConflict(m,f)))
  .map(({f,t})=>({f,t,p:t.weight}))))
}
function desecrationBranches(i,side,ancient=false,variant=null){
 if(variant==='altered'){
  const rate=typeof abyssAssumptions==='undefined'?.5:abyssAssumptions.otherworldly
  const pools=[[null,1-rate],['otherworldly',rate]].map(([kind,p])=>({rows:desecrationBranches(i,side,ancient,kind),p})).filter(x=>x.rows.length&&x.p>0)
  const total=pools.reduce((sum,x)=>sum+x.p,0)
  return pools.flatMap(x=>x.rows.map(row=>({...row,p:row.p*x.p/total})))
 }
 const marker=i.mods.find(m=>m.abyssMark)
 if(marker){
  if(side&&side!==marker.side)return []
  const item={...i,mods:i.mods.filter(m=>m!==marker)}
  return [{item,removed:marker,p:1,side:marker.side,boosted:true,rows:ribPool(item,marker.side,ancient,true,variant)}]
 }
 if(i.mods.length<totalRareCap(i))return [{item:i,p:1,rows:ribPool(i,side,ancient,false,variant)}].filter(b=>b.rows.length)
 const removable=i.mods.filter(m=>!isFixed(m)&&(!side||side===m.side))
 return removable.map(mod=>{
  const item={...i,mods:i.mods.filter(m=>m!==mod)}
  return {item,removed:mod,p:1/removable.length,rows:ribPool(item,side,ancient,false,variant)}
 })
}
function reveal(i,side,ancient,rng=Math.random,preparedRows=null){
 let pool=preparedRows||ribPool(i,side,ancient)
 const offers=[]
 while(pool.length&&offers.length<3){
  const m=roll(i,3,pool,rng).mods.at(-1)
  offers.push({...m,desecrated:true,text:'褻瀆 · '+m.text})
  pool=normalize(pool.filter(x=>x.f.id!==m.id))
 }
 return offers
}
function putrefactionOffers(i,rng=Math.random){
 return reveal({...i,mods:i.mods.map(m=>({...m,desecrated:false}))},null,false,rng)
}
function finishPutrefaction(i){
 return {...i,corrupted:true,block:'腐敗之兆 · 已汙染',extra:[...i.extra,'已汙染']}
}
// 保留的詞綴占用位置，其餘才由褻瀆詞綴取代。
const putrefactionLimit=i=>Math.max(0,Math.min(6,totalRareCap(i)-keptMods(i).length))
function putrefaction(i,count,rng=Math.random){
 if(i.block||!supportsReveal(i)||i.rarity!==2||i.mods.some(m=>m.fractured||m.forgemark||m.desecrated)||!Number.isInteger(count)||count<1||count>putrefactionLimit(i))throw Error('此裝備無法模擬腐敗之兆')
 let next={...i,mods:keptMods(i)}
 for(let n=0;n<count;n++){
  const prepared={...next,mods:next.mods.map(m=>({...m,desecrated:false}))}
  const rows=ribPool(prepared,null)
  if(!rows.length)throw Error('沒有足夠合法褻瀆詞綴')
  const rolled=roll(prepared,3,rows,rng).mods.at(-1)
  next={...next,mods:[...next.mods,{...rolled,desecrated:true,text:'褻瀆 · '+rolled.text}]}
 }
 return finishPutrefaction(next)
}
function targetChance(list,g){
 let p=0
 for(const {f,t,p:weight} of list){
  if(f.key!==g.key||g.tier&&t.displayTier>g.tier)continue
  const [lo,hi]=ranges(t)[0]||[0,0]
  const scale=10**Math.max(...[lo,hi].map(v=>(String(v).split('.')[1]||'').length))
  const first=Math.max(Math.round(lo*scale),Math.ceil(g.min*scale))
  p+=weight*Math.max(0,Math.round(hi*scale)-first+1)/(Math.round(hi*scale)-Math.round(lo*scale)+1)
 }
 return p
}
// Compare the next Exalted Orb conditional on a specific family already being revealed.
function blocking(i,g,goals,grade){
 const families=allFamilies(i)
 const wanted=families.find(f=>f.key===g.key)
 const protectedIds=new Set(goals.map(x=>families.find(f=>f.key===x.key)?.id))
 const side=wanted.side,other=opposite(side)
 const direct=targetChance(directed(i,grade),g)
 const aimed=targetChance(directed(i,grade,side),g)
 const plans=[]
 if(direct>0){
  for(const s of [other,side]){
   if(s===other&&count(i,s)!==rareCap(i,s)-1||s===side&&count(i,s)>=rareCap(i,s)-1)continue
   const seen=new Set()
   for(const {f} of ribPool(i,s)){
    if(protectedIds.has(f.id)||seen.has(f.id)||f.abyss)continue
    seen.add(f.id)
    const after={...i,mods:[...i.mods,{id:f.id,side:s,desecrated:true}]}
    const aim=s===side&&count(i,other)<rareCap(i,other)
    const p=targetChance(directed(after,grade,aim?side:null),g)
    if(p>(aim?aimed:direct)+1e-10)plans.push({side:s,blocker:f,p,aim})
   }
  }
 }
 return {direct,aimed,plans:plans.sort((a,b)=>b.p-a.p)}
}
function removal(i,side,locked,target){
 const candidates=i.mods.filter(m=>m.side===side&&!m.fractured)
 if(!candidates.length||candidates.some(m=>locked.includes(m)))return null
 if(target&&!candidates.includes(target))return null
 return {candidates,p:target?1/candidates.length:1}
}
