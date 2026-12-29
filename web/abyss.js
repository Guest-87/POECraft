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
const boneMaterials={armour:ribs,weapon:['保存良好的顎骨','古老的顎骨'],jewelry:['保存良好的鎖骨','古老的鎖骨']}
const bonesFor=i=>boneMaterials[craftCategory(baseMap[i.base])]
const cleanup=['光明之兆','無效石']
const echo='深淵迴響之兆'
const sideName={prefix:'前綴',suffix:'後綴'}
const opposite=s=>s==='prefix'?'suffix':'prefix'
const omen=(s,type)=>(s==='prefix'?'左旋':'右旋')+type+'之兆'
const materials=[...Object.values(boneMaterials).flat(),cleanup[0],echo,'大幅提升之兆','大幅廢止之兆',...['死靈術','提升','廢止','加冕','抺除'].flatMap(t=>['prefix','suffix'].map(s=>omen(s,t)))]
for(const rows of Object.values(ABYSS))for(const f of rows){
 f.abyss=true
 f.key='abyss|'+f.name
 f.title=specialNames[f.name]||f.zh||f.name+'（待核對）'
}
// 台服 Boots_str 鮮血標記池（1.0.1）。其他防禦類型待資料核對。
const bloodRows=[['GrantedSkill','賦予技能：分解'],['ImmuneToChill','免疫冰緩'],['CannotBeFrozen','無法被冰凍']].map(([id,title])=>({id,key:'blood|'+id,name:title,title,side:'suffix',blood:true,abyss:true,tiers:[{displayTier:1,ilvlReq:65,valueRange:[1,1],statText:title,weight:1}]}))
const bloodFamilies=i=>{const slug=baseMap[i.base];if(slug==='Quivers')return [];return globalThis.BLOOD?.[slug]||(slug==='Boots_str'?bloodRows:[])}
const allFamilies=i=>[...(POOLS[baseMap[i.base]]||[]),...(ABYSS[baseMap[i.base]]||[]),...bloodFamilies(i)]
function normalize(list){
 const total=list.reduce((v,x)=>v+x.p,0)
 return list.map(x=>({...x,p:x.p/total}))
}
function directed(i,grade,side){
 const rows=outcomes(i,3,grade)
 return side?normalize(rows.filter(x=>x.f.side===side)):rows
}
function ribPool(i,side,ancient=false){
 if(i.block||i.rarity!==2||count(i,side)>=3||i.mods.some(m=>m.desecrated))return []
 const available=ABYSS[baseMap[i.base]]
 if(!available?.length)return []
 const special=available.flatMap(f=>f.tiers.map(t=>({f,t})))
 return normalize([...pool(i,3,ancient?40:0),...special]
  .filter(({f,t})=>f.side===side&&t.ilvlReq<=i.level&&!i.mods.some(m=>m.id===f.id))
  .map(({f,t})=>({f,t,p:t.weight})))
}
function reveal(i,side,ancient,rng=Math.random){
 let pool=ribPool(i,side,ancient)
 const offers=[]
 while(pool.length&&offers.length<3){
  const m=roll(i,3,pool,rng).mods.at(-1)
  offers.push({...m,desecrated:true,text:'褻瀆 · '+m.text})
  pool=normalize(pool.filter(x=>x.f.id!==m.id))
 }
 return offers
}
function targetChance(list,g){
 let p=0
 for(const {f,t,p:weight} of list){
  if(f.key!==g.key||g.tier&&t.displayTier>g.tier)continue
  const [lo,hi]=ranges(t)[0]||[0,0]
  const scale=lo%1||hi%1?10:1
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
   if(s===other&&count(i,s)!==2||s===side&&count(i,s)>=2)continue
   const seen=new Set()
   for(const {f} of ribPool(i,s)){
    if(protectedIds.has(f.id)||seen.has(f.id)||f.abyss)continue
    seen.add(f.id)
    const after={...i,mods:[...i.mods,{id:f.id,side:s,desecrated:true}]}
    const aim=s===side&&count(i,other)<3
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
