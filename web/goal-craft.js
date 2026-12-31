'use strict'
// 目標與工藝的對應：每條目標需要哪個工藝、互相衝突時的原因，以及達標後才做的收尾工藝（滴注、鑲嵌物、汙染附魔）。
// 收尾目標沿用滴注的欄位：instill 有值代表不占詞綴、由 instillGoalPlan 排在詞綴之後。finish 說明是哪一種。

// 複合詞：一條詞綴同時給兩種以上屬性，仍只占一個位置。
const plainRange=text=>text.replace(/\n?local [a-z ]+\[\d+\]/g,'').trim()
function familyLines(slug,f){
 const template=f.tiers[0]&&(catalogTemplates(slug,f,f.tiers[0])[0]||f.tiers[0].template)
 const lines=plainRange(template||f.title||'').replace(/\{\d+\}/g,'#').split('\n').filter(Boolean)
 return lines.length>1?lines:plainRange(f.title||'').split('\n')
}
const hybridFamily=(slug,f)=>!f.finish&&familyLines(slug,f).length>1
function familyTitleText(slug,f){
 const lines=familyLines(slug,f)
 return lines.length<2?f.title:(f.title.includes(' · ')?f.title.split(' · ')[0]+' · ':'')+lines.join('＋')
}
// 複合詞的每項屬性各自標出範圍。
function hybridTierText(slug,f,t){
 const template=plainRange(catalogTemplates(slug,f,t)[0]||t.template||''),bounds=ranges(t)
 return template&&template.replace(/\{(\d+)\}/g,(token,n)=>!bounds[n]?token:[...new Set(bounds[n])].join('～')).split('\n').join('＋')
}

// 可直接當目標的收尾工藝。阿德爾符文會轉走其他詞綴，另由混沌目標處理。
const finishCache=new Map()
function finishFamilies(item){
 const slug=baseMap[item.base]
 if(!slug||typeof enchantRows!=='function')return []
 const key=slug+'|'+item.level
 if(!finishCache.has(key)){
  const enchants=enchantRows(item),upgrades=magicOnly(slug)?[]:enchants.map(upgradedEnchant).filter(Boolean)
  const tier=row=>[{displayTier:1,ilvlReq:row.level,valueRange:row.ranges,fixed:!row.ranges.length,template:row.template,statText:row.template.replace(/\{(\d+)\}/g,(_,n)=>'('+row.ranges[n].join('～')+')')}]
  const title=row=>row.template.replace(/\{\d+\}/g,'#').replace(/\n/g,'＋')
  finishCache.set(key,[
   ...enchants.map(row=>({key:'enchant|'+row.id,id:row.id,finish:'enchant',side:'instill',title:title(row),tiers:tier(row)})),
   ...upgrades.map(row=>({key:'upgrade|'+row.id,id:row.id,finish:'upgrade',side:'instill',title:title(row),tiers:tier(row)})),
   ...(baseSocketLimit(item.base)?customAugments(item.base).filter(r=>!aldurElements[r.id]):[]).map(r=>({key:'socket|'+r.id,id:r.id,finish:'socket',side:'instill',title:r.name+'：'+r.effect.replace(/\n/g,'＋'),tiers:[]}))
  ])
 }
 return finishCache.get(key)
}
const finishNames={enchant:'汙染附魔',upgrade:'奉獻附魔',socket:'鑲嵌物'}
const finishGoal=(f,min=0)=>({key:f.key,finish:f.finish,ref:f.id,instill:f.title,recipes:[],title:finishNames[f.finish]+' '+f.title,side:'instill',tier:0,min})
// 由目標清單的一列建立目標，清單與詞綴查詢共用。
const familyGoal=(item,f,{tier=0,min=0}={})=>f.finish?finishGoal(f,min):{key:f.key,title:familyTitleText(baseMap[item.base],f),side:f.side,tier,min}
function matchesFinish(item,g){
 if(g.finish==='socket')return hasSocketAugment(item,g.ref)
 return enchantsOf(item).some(e=>e.id===g.ref&&!!e.upgraded===(g.finish==='upgrade')&&(!g.min||(e.values?.[0]??Infinity)>=g.min))
}

// 收尾步驟：[{items,p,label,apply,warn}]。無法完成時傳回 reason。
// 滴注與鑲嵌須在汙染前做完；汙染或奉獻失敗時整件重做。
function finishSteps(start,goals,{locked=[],withOmen=false,affixes=[]}={}){
 const steps=[],sockets=goals.filter(g=>g.finish==='socket'),enchants=goals.filter(g=>g.finish==='enchant'||g.finish==='upgrade')
 let item=start
 const step=(items,label,apply,p=1,warn='')=>{const before=item;item=apply(item);steps.push({items,label,p,warn,before,after:item})}
 for(const g of goals.filter(g=>!g.finish&&!matches(item,g)))step(g.items||g.recipes[0]||[],g.title,i=>applyInstill(i,g.instill))
 for(const g of sockets.filter(g=>!matches(item,g))){
  const option=socketOption(item,g.ref)
  if(!option)return {steps,reason:'「'+g.title+'」需要一個插槽，但插槽已被綁定的符文佔滿'}
  if(option.replaced&&sockets.some(other=>other!==g&&SOCKETABLES.items[other.ref]?.name===option.replaced&&matches(item,other)))return {steps,reason:'插槽不夠放下所有指定的鑲嵌物'}
  step(option.items,'鑲嵌 '+option.name+(option.replaced?'（取代並失去'+option.replaced+'）':''),option.apply)
 }
 const open=enchants.filter(g=>!matches(item,g))
 if(!open.length)return {steps,item}
 if(enchants.length>1)return {steps,reason:'瓦爾寶珠只會給一個附魔，請只保留一個汙染目標'}
 const g=open[0],row=enchantRows(item).find(r=>r.id===g.ref),upgraded=g.finish==='upgrade'
 if(!row)return {steps,reason:'「'+g.title+'」在這件裝備不會出現'}
 if(item.corrupted&&!(upgraded&&enchantsOf(item).some(e=>e.id===g.ref&&!e.upgraded)))return {steps,reason:'裝備已汙染，不能再取得「'+g.title+'」'}
 if(locked.length)return {steps,reason:'汙染可能改掉保留的詞綴，請先解除保留'}
 const wanted=item.mods.filter(m=>affixes.some(a=>matches({...item,mods:[m]},a)))
 if(upgraded){
  const cap=totalRareCap(item)
  if(wanted.length>=cap)return {steps,reason:'奉獻寶珠一定會隨機移除一條詞綴，詞綴全是目標時留不住'}
  // 先補滿不要的詞綴，被移除的才比較可能不是目標。
  if(!item.corrupted&&item.mods.length<cap){
   const fill=[...(item.rarity===0?['煉金石']:item.rarity===1?['富豪石']:[])],have=item.rarity===0?4:item.mods.length+fill.length
   while(have+fill.filter(n=>n==='崇高石').length<cap)fill.push('崇高石')
   step(fill,'補滿其他詞綴，降低奉獻寶珠移除目標的機率',i=>{
    const mods=[...i.mods]
    for(const side of ['prefix','suffix'])while(mods.filter(m=>m.side===side).length<rareCap(i,side))mods.push({id:'filler'+mods.length,key:'filler|'+mods.length,side,value:0,text:'任一非目標詞'})
    return {...i,rarity:2,mods}
   })
  }
 }
 if(!item.corrupted){
  // 補位詞沒有實際詞綴資料，不影響附魔的機率。
  const {rows,reason}=corruptionLottery({...item,mods:item.mods.filter(m=>!m.key?.startsWith('filler|'))},withOmen)
  if(!rows.length)return {steps,reason:reason||'此部位無法汙染'}
  const min=upgraded?0:g.min
  const p=rows.reduce((sum,r)=>sum+(corruptionParts(r).some(part=>part.enchant?.id===g.ref)?r.p*(min&&row.ranges[0]?discreteChance(row.ranges[0],min):1):0),0)
  if(!(p>0))return {steps,reason:'「'+g.title+'」達不到指定數值'}
  step([...(withOmen?['腐化之兆']:[]),'瓦爾寶珠'],'汙染：取得附魔「'+enchantRange(row)+'」',i=>({...i,corrupted:true,extra:[...i.extra,'已汙染'],
   corruptionEnchants:[{id:row.id,values:row.ranges.map(([lo],n)=>n?lo:Math.max(lo,min)),text:enchantRange(row)}]}),p,'汙染後不能再用一般通貨。沒中就要整件重做。')
 }
 if(upgraded){
  const next=upgradedEnchant(row),removable=item.mods.filter(m=>!m.fractured),safe=removable.filter(m=>!wanted.includes(m))
  const hit=g.min&&next.ranges[0]?discreteChance(next.ranges[0],g.min):1,p=removable.length?safe.length/removable.length*hit:0
  if(!(p>0))return {steps,reason:removable.length?'奉獻寶珠達不到指定數值，或一定會移除目標':'奉獻寶珠需要有可移除的詞綴'}
  step([sacrificeOrb(item)],'升級附魔為「'+enchantRange(next)+'」，並隨機移除一條詞綴',i=>({...i,mods:i.mods.filter(m=>m!==safe[0]),
   corruptionEnchants:enchantsOf(i).map(e=>e.id===row.id?{id:row.id,upgraded:true,values:next.ranges.map(([lo],n)=>n?lo:Math.max(lo,g.min)),text:enchantRange(next)}:e)}),p,'每條附魔只能升級一次。移除到目標就要整件重做。')
 }
 return {steps,item}
}
// 收尾工藝的報價。base 為做到收尾前的成本，用來決定要不要加腐化之兆。
function finishRecipe(item,goals,prices,options={},base=0){
 const missing=new Set(),quotes=[],hasEnchant=goals.some(g=>g.finish==='enchant'||g.finish==='upgrade')
 let reason=''
 // 滴注有多組配方時取最便宜的一組。
 const priced=goals.map(g=>{
  if(g.finish||matches(item,g))return g
  const rows=g.recipes.map(items=>({items,absent:items.filter(n=>!priceOf(prices,n)),cost:items.reduce((sum,n)=>sum+(priceOf(prices,n)||0),0)})).sort((a,b)=>a.absent.length-b.absent.length||a.cost-b.cost)
  return {...g,items:rows[0]?.items}
 })
 for(const withOmen of hasEnchant?[false,true]:[false]){
  const plan=finishSteps(item,priced,{...options,withOmen})
  if(plan.reason){reason||=plan.reason;continue}
  const items=plan.steps.flatMap(s=>s.items),absent=items.filter(name=>!priceOf(prices,name))
  if(absent.length){if(!withOmen)absent.forEach(name=>missing.add(name));continue}
  const steps=plan.steps.map(s=>({...s,cost:s.items.reduce((sum,name)=>sum+priceOf(prices,name),0)}))
  let reach=1,cost=0
  for(const s of steps){cost+=reach*s.cost;reach*=s.p}
  quotes.push({items,steps,cost,p:reach,total:(base+cost)/reach})
 }
 const recipe=quotes.sort((a,b)=>a.total-b.total)[0]||null
 return {recipe,missing:recipe?[]:[...missing],reason:recipe||missing.size?'':reason}
}

// 每條尚未達成的目標需要的工藝。ways 中任一種即可，每種為一次使用的材料。
function goalCraft(item,g){
 if(g.stat||matches(item,g))return null
 if(g.finish){
  const plan=finishSteps(item,[g])
  return {kind:finishNames[g.finish],ways:plan.reason?[]:[plan.steps.flatMap(s=>s.items)],reason:plan.reason||'',last:true,
   note:g.finish==='socket'?(SOCKETABLES.items[g.ref]?.bound?'鑲上後不能取下或替換':''):'汙染後不能再用一般通貨，必須最後做'+(g.finish==='upgrade'?'；奉獻寶珠還會隨機移除一條詞綴':'')}
 }
 if(g.instill)return {kind:'滴注',ways:g.recipes,reason:'',last:true,note:''}
 const f=goalFamilies(item).find(f=>f.key===g.key&&(!g.side||f.side===g.side)),rune=f?.socketCraft&&runeForGoal(item,g.key)
 if(!f)return null
 if(rune){
  if(hasSocketAugment(item,rune.id))return null
  const option=socketOption(item,rune.id)
  return {kind:'符文',ways:option?[option.items]:[],note:'鑲上後不能取下或替換'+(option?.replaced?'，會取代並失去'+option.replaced:''),last:!!aldurElements[rune.id],
   reason:option?'':'要先鑲「'+rune.name+'」，但插槽已被不能取下的符文佔滿',rune:rune.id}
 }
 if(f.blood)return {kind:'血鍛',ways:bloodMarks(item,null,f).map(mark=>[forgeMaterial(item,mark)]).filter(([name])=>name),reason:'這個部位沒有已核對的血瓶',note:'指定換掉一條後綴，重鑄後永久破裂，之後不能再標記'}
 if(f.otherworldly)return {kind:'褻瀆',ways:[['畸變的鎖骨']],reason:'',note:'一件只能有一條褻瀆詞綴'}
 if(f.abyss)return {kind:'褻瀆',ways:[false,true].flatMap(ancient=>revealMaterials(item,ancient)).map(name=>[name]),reason:'',note:'一件只能有一條褻瀆詞綴'}
 if(f.essenceOnly){
  const names=[...new Set(essenceRulesFor(item).filter(r=>supportedEssence(r)&&essenceFamily(item,r)?.key===g.key&&(!g.min||(r.range?.[1]??0)>=g.min)).map(r=>r.name))]
  return {kind:f.liquid?'液態情感':'精髓',ways:names.map(name=>[name]),reason:'沒有材料能達到指定數值',note:f.liquid?'':'一件只能有一條精髓工藝詞綴'}
 }
 return null
}
// 目標清單旁的簡短說明。
function craftLabel(craft){
 if(!craft)return ''
 if(!craft.ways.length)return craft.reason?'（'+craft.reason+'）':''
 const [first]=craft.ways
 return '（需 '+first.join('＋')+(craft.ways.length>1?' 等 '+craft.ways.length+' 種之一':'')+'）'
}
// 規則上不能並存的目標組合。沒有衝突時傳回空字串。
function goalConflict(item,goals){
 const families=goalFamilies(item),slug=baseMap[item.base]
 const rows=goals.filter(g=>!g.stat&&!g.instill).map(g=>({g,f:families.find(f=>f.key===g.key),title:'「'+g.title.replace(/\n/g,'＋')+'」'})).filter(x=>x.f)
 const list=xs=>xs.map(x=>x.title).join('與')
 for(let a=0;a<rows.length;a++)for(let b=a+1;b<rows.length;b++)
  if(![rows[a],rows[b]].some(x=>x.f.key.startsWith('aldur|'))&&modGroupConflict(rows[a].f,rows[b].f))return list([rows[a],rows[b]])+'屬於同一組，一件裝備只能有其中一條'
 const blood=rows.filter(x=>x.f.blood),reveal=rows.filter(x=>x.f.abyss&&!x.f.blood),essence=rows.filter(x=>x.f.essenceOnly&&!x.f.liquid)
 if(blood.length>1)return list(blood)+'都要靠血鍛，一件裝備只能有一條血鍛詞綴'
 if(reveal.length>1)return list(reveal)+'都要靠褻瀆，一件裝備只能有一條褻瀆詞綴'
 if(essence.length>craftedCap(item))return list(essence)+'都要靠精髓，一件裝備只能有 '+craftedCap(item)+' 條精髓工藝詞綴'
 // 依序鑲入所有需要的符文與鑲嵌物，放不下就是衝突。
 const needed=[...new Map(goals.filter(g=>!g.stat&&!matches(item,g)).flatMap(g=>{
  const id=g.finish==='socket'?g.ref:!g.instill&&goalCraft(item,g)?.rune
  return id?[[id,g]]:[]
 }))],kept=new Set([...goals.filter(g=>g.finish==='socket'&&matches(item,g)).map(g=>g.ref),...rows.map(x=>x.f.socketCraft&&runeForGoal(item,x.g.key)?.id).filter(id=>id&&hasSocketAugment(item,id))])
 const names=[...new Set([...kept,...needed.map(([id])=>id)])].map(id=>SOCKETABLES.items[id].name)
 let next=item
 for(const [id,g] of needed){
  const option=socketOption(next,id),name=SOCKETABLES.items[id].name
  const lost=option?.replaced&&[...kept].some(other=>SOCKETABLES.items[other]?.name===option.replaced)
  if(!option||lost)return names.length>1?'「'+names.join('」與「')+'」都要佔插槽，這件裝備放不下'
   :'「'+g.title.replace(/\n/g,'＋')+'」要先鑲「'+name+'」，但插槽已被不能取下的符文佔滿'
  next=option.apply(next);kept.add(id)
 }
 const finishing=goals.filter(g=>g.finish)
 return finishing.length?finishSteps(item,finishing,{affixes:goals.filter(g=>!g.instill)}).reason||'':''
}
