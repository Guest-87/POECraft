'use strict'

// 1.0.0 鞋子工藝資料。只收錄已由 poe2db.tw/tw/Essence_league 核對的台服名稱與數值。
// 完美一般精髓在鞋子上沒有對應效果；腐化精髓則是稀有裝備的移除後保證新增工藝。
const ADVANCED_DATA_VERSION='poe2db.tw 台服 1.0.0 · 2026-12-28 核對'
const ESSENCE_RULES=[
 ['lesser-life','低階肉體精髓','upgrade','IncreasedLife',[30,39]],
 ['life','肉體精髓','upgrade','IncreasedLife',[80,99]],
 ['greater-life','高階肉體精髓','upgrade','IncreasedLife',[100,119]],
 ['lesser-mana','低階心智精髓','upgrade','IncreasedMana',[25,34]],
 ['mana','心智精髓','upgrade','IncreasedMana',[65,79]],
 ['greater-mana','高階心智精髓','upgrade','IncreasedMana',[80,89]],
 ['lesser-defence','低階強化精髓','upgrade','DefencesPercent',[27,42]],
 ['defence','強化精髓','upgrade','DefencesPercent',[56,67]],
 ['greater-defence','高階強化精髓','upgrade','DefencesPercent',[68,79]],
 ['lesser-chaos','低階毀滅精髓','upgrade','ChaosResistance',[4,7]],
 ['chaos','毀滅精髓','upgrade','ChaosResistance',[8,11]],
 ['greater-chaos','高階毀滅精髓','upgrade','ChaosResistance',[16,19]],
 ['lesser-fire','低階隔絕精髓','upgrade','FireResistance',[11,15]],
 ['fire','隔絕精髓','upgrade','FireResistance',[21,25]],
 ['greater-fire','高階隔絕精髓','upgrade','FireResistance',[31,35]],
 ['lesser-cold','低階解凍精髓','upgrade','ColdResistance',[11,15]],
 ['cold','解凍精髓','upgrade','ColdResistance',[21,25]],
 ['greater-cold','高階解凍精髓','upgrade','ColdResistance',[31,35]],
 ['lesser-lightning','低階接地精髓','upgrade','LightningResistance',[11,15]],
 ['lightning','接地精髓','upgrade','LightningResistance',[21,25]],
 ['greater-lightning','高階接地精髓','upgrade','LightningResistance',[31,35]],
 ['lesser-rarity','低階豐裕精髓','upgrade','ItemFoundRarityIncrease',[6,10]],
 ['rarity','豐裕精髓','upgrade','ItemFoundRarityIncrease',[11,14]],
 ['greater-rarity','高階豐裕精髓','upgrade','ItemFoundRarityIncrease',[15,18]],
 ['hysteria','浮誇精髓','replace','MovementVelocity',[30,30]]
].map(([id,name,mode,family,range])=>({id,name,mode,family,range,crafted:true}))

const crystalOmens={prefix:'左旋結晶之兆',suffix:'右旋結晶之兆'}
const advancedMaterials=[...ESSENCE_RULES.map(x=>x.name),...Object.values(crystalOmens),'破裂石']

function essenceRule(id){return ESSENCE_RULES.find(x=>x.id===id||x.name===id)}
function essenceFamily(i,rule){
 return allFamilies(i).find(f=>f.id===rule.family)||{
  id:rule.family,key:'essence|'+rule.id,title:rule.name+'保證詞綴',side:rule.family==='MovementVelocity'?'prefix':'suffix',tiers:[]
 }
}
function removableMods(i,side){return i.mods.filter(m=>!m.fractured&&(!side||m.side===side))}
function essenceAnalysis(i,id,omenSide=null,locked=[]){
 const rule=essenceRule(id)
 if(!rule)return {legal:false,reason:'未知精髓'}
 const f=essenceFamily(i,rule)
 if(i.block)return {legal:false,reason:i.block,rule,f}
 if(i.mods.some(m=>m.crafted))return {legal:false,reason:'一件物品只能有一條工藝詞綴；請先移除既有精髓工藝詞綴',rule,f}
 if(i.mods.some(m=>m.id===f.id))return {legal:false,reason:'同組詞綴已存在，無法再加入保證詞綴',rule,f}
 if(rule.mode==='upgrade'){
  if(i.rarity!==1)return {legal:false,reason:'此精髓只能將魔法物品升級成稀有物品',rule,f}
  if(count(i,f.side)>=3)return {legal:false,reason:(f.side==='prefix'?'前綴':'後綴')+'沒有空位',rule,f}
  return {legal:true,rule,f,removals:[],risk:0,success:1}
 }
 if(i.rarity!==2)return {legal:false,reason:'此精髓只能對稀有物品使用',rule,f}
 if(omenSide&&!crystalOmens[omenSide])return {legal:false,reason:'結晶之兆方向無效',rule,f}
 const removals=removableMods(i,omenSide)
 if(!removals.length)return {legal:false,reason:omenSide?'指定方向沒有可移除詞綴':'沒有可移除詞綴',rule,f}
 const openAfter=count(i,f.side)-Number(removals.some(m=>m.side===f.side))<3
 if(!openAfter)return {legal:false,reason:'移除方向不會為保證詞綴騰出位置',rule,f,removals}
 const threatened=removals.filter(m=>locked.includes(m))
 return {legal:true,rule,f,removals,threatened,risk:threatened.length/removals.length,success:1}
}
function essenceValue(rule,rng=Math.random){
 const [lo,hi]=rule.range
 return lo+Math.floor(rng()*(hi-lo+1))
}
function applyEssence(i,id,omenSide=null,locked=[],rng=Math.random){
 const a=essenceAnalysis(i,id,omenSide,locked)
 if(!a.legal)throw Error(a.reason)
 let removed=null,mods=[...i.mods]
 if(a.removals.length){
  removed=a.removals[Math.floor(rng()*a.removals.length)]
  mods=mods.filter(m=>m!==removed)
  if(locked.includes(removed))throw Error('結果會移除指定保留詞綴')
 }
 const value=essenceValue(a.rule,rng)
 mods.push({id:a.f.id,key:a.f.key,side:a.f.side,value,tier:null,crafted:true,fracturable:!!a.f.tiers?.length,essence:a.rule.id,
  text:a.f.title+' '+value+(a.f.id.includes('Resistance')||a.f.id.includes('Percent')||a.f.id==='MovementVelocity'?'%':'')})
 return {...i,rarity:2,mods,essenceRemoved:removed}
}

function fractureEligible(m){
 return !!(m&&m.side&&m.key&&!m.fractured&&!m.desecrated&&m.fracturable!==false&&(!m.crafted||m.fracturable===true))
}
function fractureAnalysis(i,target=null,locked=[]){
 if(i.block)return {legal:false,reason:i.block,eligible:[]}
 if(i.rarity!==2)return {legal:false,reason:'破裂石只能用於稀有物品',eligible:[]}
 if(i.mods.some(m=>m.fractured))return {legal:false,reason:'物品已有破裂詞綴，不能再次使用破裂石',eligible:[]}
 const eligible=i.mods.filter(fractureEligible)
 if(eligible.length<4)return {legal:false,reason:'至少需要四條可破裂詞綴',eligible}
 const wanted=typeof target==='string'?eligible.filter(m=>m.key===target):target&&eligible.includes(target)?[target]:[]
 const protectedFailure=eligible.filter(m=>locked.includes(m)&&!wanted.includes(m))
 return {legal:true,eligible,wanted,p:wanted.length/eligible.length,
  failure:1-wanted.length/eligible.length,protectedFailure,
  note:'褻瀆、既有破裂及未確認資格的特殊工藝詞不列入可破裂候選；已對應一般詞綴池的精髓工藝可破裂'}
}
function applyFracture(i,target=null,rng=Math.random){
 const a=fractureAnalysis(i,target)
 if(!a.legal)throw Error(a.reason)
 const chosen=a.eligible[Math.floor(rng()*a.eligible.length)]
 return {...i,mods:i.mods.map(m=>m===chosen?{...m,fractured:true,text:'破裂 · '+m.text}:m),fractureHit:a.wanted.includes(chosen)}
}

// 有限狀態的期望成本求解器。允許失敗分支回到舊狀態，透過值迭代求目前模型內最低期望成本。
function solveExpectedGraph({start,states,terminal,actions,iterations=400,tolerance=1e-10}){
 const values=new Map(states.map(s=>[s,0])),policy=new Map()
 let lastDelta=Infinity
 for(let round=0;round<iterations;round++){
  let delta=0
  for(const s of states){
   if(terminal(s))continue
   let best=Infinity,bestAction=null
   for(const a of actions(s)){
    if(!(a.cost>=0)||!a.outcomes?.length)continue
    let v=a.cost,valid=true
    for(const o of a.outcomes){
     const next=values.get(o.state)
     if(!(o.p>=0)||next===undefined){valid=false;break}
     v+=o.p*next
    }
    if(valid&&v<best){best=v;bestAction=a}
   }
   const old=values.get(s)
   values.set(s,best);if(bestAction)policy.set(s,bestAction)
   if(Number.isFinite(old)&&Number.isFinite(best))delta=Math.max(delta,Math.abs(old-best))
  }
   lastDelta=delta
   if(delta<tolerance)break
 }
 const cost=values.get(start),reachable=Number.isFinite(cost)&&lastDelta<tolerance&&!!policy.get(start)
 return {cost:reachable?cost:Infinity,policy,values,reachable}
}

function priceOf(prices,name){const v=prices instanceof Map?prices.get(name):prices?.[name];return v>0?v:null}
function valueChance(range,min){
 const [lo,hi]=range
 return min<=lo?1:min>hi?0:null
}
function advancedPlan(i,goals,need,locked,prices,budget,replaceBase=false,grade=0){
 const missing=goals.filter(g=>!matches(i,g)),routes=[],missingPrices=new Set()
 const considered=goals
 for(const g of considered){
  const family=allFamilies(i).find(f=>f.key===g.key)
  if(!family)continue
  for(const rule of (missing.includes(g)?ESSENCE_RULES.filter(r=>r.family===family.id):[])){
   const a=essenceAnalysis(i,rule.id,null,locked),price=priceOf(prices,rule.name)
   const chance=valueChance(rule.range,g.min||0)
   if(a.legal&&chance!==0&&!price)missingPrices.add(rule.name)
   if(a.legal&&chance!==0)routes.push({kind:'essence',title:rule.name+'保證「'+g.title+'」',materials:[rule.name],risk:a.risk||0,
    legal:true,p:chance,cost:price,expected:price&&chance===1?price:null,
    stop:chance==null?'保證數值範圍涵蓋門檻，但缺少數值 roll 分布；不估成功率或重試成本':null,rule:rule.id})
   if(rule.mode==='replace')for(const side of ['prefix','suffix']){
    const x=essenceAnalysis(i,rule.id,side,locked),omen=crystalOmens[side],op=priceOf(prices,omen)
    if(x.legal&&x.risk===0&&chance!==0&&!op)missingPrices.add(omen)
    if(x.legal&&x.risk===0&&chance!==0)routes.push({kind:'essence',title:omen+'指定移除後使用'+rule.name,
     materials:[omen,rule.name],legal:true,p:chance,cost:price&&op?price+op:null,
     expected:price&&op&&chance===1?price+op:null,rule:rule.id,side})
   }
  }
  const existing=i.mods.find(m=>m.key===g.key&&m.value>=g.min)
  if(existing&&!existing.fractured){
   const f=fractureAnalysis(i,existing,locked),price=priceOf(prices,'破裂石')
   if(!price)missingPrices.add('破裂石')
   if(f.legal)routes.push({kind:'fracture',title:'以破裂石鎖定「'+g.title+'」',materials:['破裂石'],p:f.p,cost:price,
    expected:price&&replaceBase&&f.p?price/f.p:null,
    stop:replaceBase?'失敗後更換同種基底，重做前置詞綴再試':'破裂到其他詞綴即停止；破裂不可逆，不能在原基底重試',target:existing})
  }
  if(missing.includes(g)&&!family.abyss){
   const p=targetChance(directed(i,grade),g),name=(grades[grade]||'')+'崇高石',price=priceOf(prices,name)
   if(!price)missingPrices.add(name)
   if(p>0)routes.push({kind:'exalt',title:'直接新增「'+g.title+'」',materials:[name],p,cost:price,
    expected:null,stop:'只顯示下一步；錯詞會改變後續詞池，未把 1/p 當成完整重試成本'})
  }
 }
 routes.sort((a,b)=>Number(a.expected==null)-Number(b.expected==null)||(a.expected??a.cost??Infinity)-(b.expected??b.cost??Infinity)||b.p-a.p)
 let status=routes.length?'ok':missing.length?'unreachable':'done',message=routes.length?'只比較已建模且合法的鞋子路線，不宣稱全域最優':missing.length?'目前狀態沒有可達的已建模路線':'目前已達標，沒有合法或必要的後續工藝'
 if(missingPrices.size){status=routes.some(r=>r.expected!=null)?status:'missing-price';message+='；缺價：'+[...missingPrices].join('、')}
 if(Number.isFinite(budget)&&budget>0&&routes.every(r=>(r.cost??Infinity)>budget)){status='over-budget';message+='；所有已知單步成本均超過預算'}
 return {status,routes,missingPrices:[...missingPrices],message,need,version:ADVANCED_DATA_VERSION,limits:['深淵揭露分布未經遊戲樣本驗證，不納入最低成本結論','多步崇高石錯詞分支只列下一步，不以固定機率無限重試','基底成本目前為零，允許更換時仍計重做材料']}
}
