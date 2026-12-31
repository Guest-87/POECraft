'use strict'
// 揭露模型逐次抽不同群組，命中目標便選取。只供經驗比較。
function revealChance(rows,g){
 const groups=new Map()
 for(const {f,p} of rows)groups.set(f.id,(groups.get(f.id)||0)+p)
 const id=rows.find(r=>r.f.key===g.key)?.f.id,hit=targetChance(rows,g)
 if(!hit)return 0
 let result=hit
 for(const [a,x] of groups)if(a!==id){
  result+=x*hit/(1-x)
  for(const [b,y] of groups)if(b!==id&&b!==a)result+=x*y*hit/((1-x)*(1-x-y))
 }
 return Math.min(1,result)
}

// 重鑄或破裂留下的詞綴無法移除。先算出它們擋住多少目標，避免把死路當成可補救。
function fracturedBlocker(item,goals,need,available){
 const fixed=item.mods.filter(m=>m.fractured&&!goals.some(g=>matches({mods:[m]},g)))
 if(!fixed.length)return ''
 const families=goalFamilies(item),room={},open=goals.filter(g=>!matches(item,g)).map(g=>({g,f:families.find(f=>f.key===g.key)})).filter(x=>x.f)
 for(const side of ['prefix','suffix'])room[side]=Math.max(0,available[side]-item.mods.filter(m=>m.side===side&&(m.fractured||goals.some(g=>matches({mods:[m]},g)))).length)
 const free=open.filter(({f})=>!fixed.some(m=>m.id===f.id||modGroupConflict(m,f)))
 const reachable=goals.length-open.length+['prefix','suffix'].reduce((sum,side)=>sum+Math.min(room[side],free.filter(x=>x.f.side===side).length),0)
 return reachable<need?'破裂詞綴無法移除：'+fixed.map(m=>m.text||m.title||m.key).join('、')+'。剩餘位置最多達成 '+reachable+' 項，請換底重做或降低目標數。':''
}

// 阿德爾轉化可能留下兩條同組詞綴，只禁止再增加重複。
const repeatedGroups=item=>item.mods.length-new Set(item.mods.map(m=>m.id)).size
function searchStateKey(item,locked){
 const mods=item.mods.map(m=>JSON.stringify([m.id,m.key,m.side,m.tier,m.value,!!m.crafted,!!m.fractured,!!m.desecrated,!!m.abyssMark,locked.indexOf(m),m.bloodPrep?.map(v=>[v.mod.key,v.p])]))
 return item.rarity+'|'+socketKey(item)+'|'+JSON.stringify(qualityState(item))+'|'+mods.sort().join('|')
}
const socketKey=item=>typeof socketStateKey==='function'?socketStateKey(item):''
function searchHeap(progressFirst=false){
 const data=[]
 const less=(a,b)=>progressFirst&&a.remaining!==b.remaining?a.remaining<b.remaining:a.score<b.score||a.score===b.score&&a.remaining<b.remaining
 return {get length(){return data.length},push(value){
  data.push(value)
  let n=data.length-1
  while(n>0){const parent=(n-1)>>1;if(!less(data[n],data[parent]))break;[data[n],data[parent]]=[data[parent],data[n]];n=parent}
 },pop(){
  const first=data[0],last=data.pop()
  if(data.length){
   data[0]=last
   for(let n=0;;){let child=n*2+1;if(child>=data.length)break;if(child+1<data.length&&less(data[child+1],data[child]))child++;if(!less(data[child],data[n]))break;[data[child],data[n]]=[data[n],data[child]];n=child}
  }
  return first
 }}
}

// 卡詞：以褻瀆揭露的非目標詞補滿該側。實際留下哪個群組由玩家選擇，計算時只算佔用位置。
function blockFill(i,side,ancient,goalIds){
 if(count(i,side)!==rareCap(i,side)-1)return null
 const groups=new Set(ribPool(i,side,ancient).map(r=>r.f.id)),wanted=[...groups].filter(id=>goalIds.has(id)).length
 if(groups.size<=wanted||Math.min(3,groups.size)<=wanted)return null
 return {...i,mods:[...i.mods,{id:'blocker',key:'blocker',side,value:0,desecrated:true,text:'暫留的'+sideName[side]+'卡位詞'}]}
}
// 同側仍有兩個以上空位時，挑出最常出現的非目標群組先佔住。
function blockGroup(i,side,goalIds){
 if(count(i,side)>rareCap(i,side)-2)return null
 const shares=new Map()
 for(const {f,p} of directed(i,0,side))if(!goalIds.has(f.id))shares.set(f.key,(shares.get(f.key)||0)+p)
 const rows=ribPool(i,side),key=[...shares].sort((a,b)=>b[1]-a[1]).find(([key])=>rows.some(r=>r.f.key===key))?.[0]
 if(!key)return null
 const f=rows.find(r=>r.f.key===key).f
 return {f,rows,share:shares.get(key),mod:{id:f.id,key:f.key,side,value:0,tier:Math.max(...f.tiers.map(t=>t.displayTier)),groups:f.groups,desecrated:true,text:f.title+'（暫留卡位）'}}
}

// 以成本下界優先展開裝備狀態，而非限制路線長度；保留成本、首次命中率及最低預算的較佳分支。
function mixedSearch(start,goals,need,locked,prices,budget,rebuild,options={}){
 const paths=[],missing=new Set(),queue=searchHeap(options.progressFirst),states=new Map()
 const cap=magicOnly(baseMap[start.base])?1:Math.max(rareCap(start,'prefix'),rareCap(start,'suffix'))
 const families=goalFamilies(start),familyOf=g=>families.find(f=>f.key===g.key)
 const wanted=goals.map(familyOf).filter(Boolean)
 // 目標需要的符文。未鑲嵌時由搜尋決定在哪一步鑲。
 const runes=typeof plannedRunes==='function'?plannedRunes(start,goals):[],openable=runes.filter(id=>socketOption(start,id))
 const unreachable=goals.filter(g=>{
  if(matches(start,g))return false
  if(numericGoalBranches(start,[g],'sanctify',locked).some(b=>matches(b.item,g)))return false
  const f=wanted.find(f=>f.key===g.key)
  if(!f||f.key.startsWith('aldur|'))return true
  if(f.socketCraft&&!openable.includes(runeForGoal(start,g.key)?.id)&&!allFamilies(start).some(x=>x.key===f.key))return true
  const natural=f.tiers.some(t=>t.ilvlReq<=start.level&&t.weight>0&&(!g.tier||t.displayTier<=g.tier)&&(ranges(t)[0]?.[1]??0)>=g.min)
  if(f.blood)return !natural||start.mods.some(m=>m.fractured)||!bloodMarks(start,null,f).length
  if(f.abyss)return !natural||!supportsReveal(start)
  return !natural&&(g.tier||!essenceRulesFor(start).some(r=>supportedEssence(r)&&essenceFamily(start,r)?.key===g.key&&(r.liquid?r.range[1]:r.range[0])>=g.min))
 })
 if(goals.length-unreachable.length<need)return {paths,missing:[],truncated:false,expanded:0,reason:'物品等級、數值門檻或工藝限制使目標無法達成：'+unreachable.map(g=>g.title).join('、')}
 if(need===goals.length&&!supportsReveal(start)&&wanted.some(f=>f.abyss&&!f.blood))return {paths,missing:[],truncated:false,expanded:0,reason:'此部位的褻瀆規則尚未核對，不能計算該專屬目標。'}
 const capacityGoal=goals.map(g=>essenceRulesFor(start).find(r=>r.capacitySide&&essenceFamily(start,r)?.key===g.key)).find(Boolean)
 const available=capacityGoal?{prefix:rareCap(start,'prefix')+Number(capacityGoal.capacitySide==='prefix'&&rareCap(start,'prefix')===2),suffix:rareCap(start,'suffix')+Number(capacityGoal.capacitySide==='suffix'&&rareCap(start,'suffix')===2)}:{prefix:magicOnly(baseMap[start.base])?1:rareCap(start,'prefix'),suffix:magicOnly(baseMap[start.base])?1:rareCap(start,'suffix')}
 if(openable.includes('Serles_Triumph'))available.suffix++
 if(need>available.prefix+available.suffix||need===goals.length&&(new Set(wanted.map(f=>f.id)).size<wanted.length||['prefix','suffix'].some(side=>wanted.filter(f=>f.side===side).length>available[side])||wanted.filter(f=>f.blood).length>1||wanted.filter(f=>f.abyss&&!f.blood).length>1))return {paths,missing:[],truncated:false,expanded:0,reason:'目標超過此部位的詞綴容量或存在互斥工藝。'}
 const blocked=fracturedBlocker(start,goals,need,available)
 if(blocked)return {paths,missing:[],truncated:false,expanded:0,reason:blocked}
 const reset=locked.length?null:rebuild,resetCost=Number.isFinite(reset)&&reset>=0?reset:0
 const stateLimit=options.stateLimit??12000
 const initial={i:start,path:[],score:0,total:0,reach:1,p:1,empirical:false,remaining:need-goals.filter(g=>matches(start,g)).length}
 queue.push(initial)
 states.set(searchStateKey(start,locked)+'|false',[initial])
 let truncated=false,expanded=0
 while(queue.length){
  const entry=queue.pop()
  if(entry.discarded)continue
  const {i,path}=entry
  if(achieved(i,goals,need)){
   if(path.length)paths.push({path,...retryStats(path,Infinity,reset),score:entry.score,reach:entry.reach})
   continue
  }
  if(expanded>=stateLimit){truncated=true;break}
  expanded++
  function push(next,items,p,label,empirical=false,recovery=null,reroll=null,forge=null,recoverP=1,recoveryItems=[]){
   if(weightModelStatus(start)!=='calibrated'&&typeof equipmentCatalog!=='undefined'&&equipmentCatalog[baseMap[start.base]]?.weightModel)empirical=true
   if(!(p>0))return
   const nextCap=side=>next.rarity===2?rareCap(next,side):next.rarity
   if(['prefix','suffix'].some(side=>count(next,side)>nextCap(side))||repeatedGroups(next)>repeatedGroups(i))return
   p=Math.min(1,p)
   const absent=items.filter(n=>!priceOf(prices,n))
   if(absent.length){absent.forEach(n=>missing.add(n));return}
   const cost=items.reduce((s,n)=>s+priceOf(prices,n),0)
   const total=entry.total+cost
   if(total>budget+1e-9)return
   const loop=recovery==null?0:(1-p)*recoverP,exit=1-loop,advance=recovery!=null&&recoverP===1?1:p/exit
   const attempt=cost+(reroll?(1-reroll.firstP)*reroll.cost:0)
   const stageCost=(attempt+(1-p)*(recovery||0))/exit
   const score=(entry.score+stageCost+(1-advance)*resetCost)/advance
   if(!Number.isFinite(score))return
   const step={cost,p,empirical,recovery,recoveryItems,reroll,forge,recoverP,items,label,before:i,after:next,title:items.join('＋')+' '+label}
   const candidate={i:next,path:[...path,step],score,total,reach:entry.reach*advance,p:entry.p*p,empirical:entry.empirical||empirical,remaining:need-goals.filter(g=>matches(next,g)).length}
   // 同一狀態不可無限來回；完全達標的候選保留不同補救政策供比較。
   if(candidate.remaining<=0){queue.push(candidate);return}
   const key=searchStateKey(next,locked)+'|'+candidate.empirical
   const labels=states.get(key)||[]
   const dominates=(a,b)=>a.score<=b.score+1e-9&&a.total<=b.total+1e-9&&a.reach>=b.reach-1e-12&&a.p>=b.p-1e-12
   if(labels.some(old=>dominates(old,candidate)))return
   const kept=labels.filter(old=>{if(dominates(candidate,old)){old.discarded=true;return false}return true})
   if(queue.length>30000){truncated=true;return}
   kept.push(candidate);states.set(key,kept);queue.push(candidate)
  }
  if(goals.filter(g=>i.mods.some(m=>m.key===g.key)).length>=need)for(const kind of ['divine','sanctify']){
   const branches=numericGoalBranches(i,goals,kind,locked).filter(b=>achieved(b.item,goals,need))
   if(!branches.length)continue
   const p=branches.reduce((sum,b)=>sum+b.p,0)
   push(branches[0].item,kind==='divine'?['神聖石']:['聖化之兆','神聖石'],p,kind==='divine'?'重骰數值直到達標':'聖化（不可逆）',true,kind==='divine'&&p<1?0:null)
  }
  // 1.0 已停掉落的均勻預兆，只在已有價格時比較。
  for(const a of [2,3])if(actions(i).includes(a)&&priceOf(prices,homogenisingOmens[a]))for(let k=0;k<grades.length;k++){
   const rows=homogenisingRows(i,a,k)
   for(const g of goals.filter(g=>!matches(i,g))){
    const f=rows.find(r=>r.f.key===g.key)?.f,p=targetChance(rows,g)
    if(f&&p)push({...i,rarity:2,mods:[...i.mods,{id:f.id,key:f.key,side:f.side,value:g.min,tier:g.tier}]},[homogenisingOmens[a],grades[k]+coins[a]],p,g.title+' · 相同種類',true)
   }
  }
  for(const id of openable){
   const option=!hasSocketAugment(i,id)&&socketOption(i,id)
   if(option)push(option.apply(i),option.items,1,'鑲嵌 '+option.name+(option.replaced?'（取代並失去'+option.replaced+'）':''),id!=='Serles_Triumph')
  }
  for(const prep of catalystPreparations(i,goals))push(prep.next,prep.items,1,prep.label,true)
  if(qualityState(i).amount&&qualityState(i).tag)for(let k=0;k<grades.length;k++)for(const side of [null,'prefix','suffix']){
   const rows=catalystRows(i,k,side)
   for(const g of goals.filter(g=>!matches(i,g))){
    const f=rows.find(r=>r.f.key===g.key)?.f,p=targetChance(rows,g)
    if(!f||!p)continue
    const next=setQuality({...i,mods:[...i.mods,{id:f.id,key:f.key,side:f.side,value:g.min,tier:g.tier}]},0)
    push(next,[...(side?[omen(side,'提升')]:[]),'催化喜悅之兆',grades[k]+coins[3]],p,g.title+' · 消耗品質',true)
   }
  }
  function revealRoute(next,items,rows,g,label){
   const p=revealChance(rows,g)
   if(!p)return
   const recovery=cleanup.every(n=>priceOf(prices,n))?cleanup.reduce((sum,n)=>sum+priceOf(prices,n),0):null
   push(next,items,p,label,true)
   if(p<1&&recovery!=null)push(next,items,p,label+'；未中用 '+cleanup.join('＋')+' 後重試',true,recovery,null,null,1,cleanup)
   if(p>=1)return
   const extra=priceOf(prices,echo)
   if(extra==null){missing.add(echo);return}
   const reroll={firstP:p,cost:extra,items:[echo]}
   const hit=1-(1-p)**2
   const title=label+'；未中用 '+echo+' 重骰一次'
   push(next,items,hit,title,true,null,reroll)
   if(recovery!=null)push(next,items,hit,title+'；再未中用 '+cleanup.join('＋')+' 後重試',true,recovery,reroll,null,1,cleanup)
  }
  const bone=i.mods.find(m=>m.desecrated)
  const goalIds=new Set(goals.map(g=>families.find(f=>f.key===g.key)?.id))
  const pendingFamilies=goals.filter(g=>!matches(i,g)).map(g=>({g,f:families.find(f=>f.key===g.key)})).filter(x=>x.f)
  const needsBlood=pendingFamilies.some(x=>x.f.blood)
  const abyssRule=essenceRulesFor(i).find(abyssEssence)
  if(abyssRule&&pendingFamilies.some(x=>x.f.abyss&&!x.f.blood))for(const side of [null,'prefix','suffix']){
   const a=essenceAnalysis(i,abyssRule.id,side,locked)
   if(!a.legal||a.risk)continue
   for(const branch of a.branches){
    if(goals.some(g=>matches({mods:[branch.removed]},g)))continue
    push(branch.next,[...(side?[crystalOmens[side]]:[]),abyssRule.name],branch.p,'準備深淵領主印記',true)
   }
  }
  const liquids=essenceRulesFor(i).filter(r=>r.liquid&&goals.some(g=>!matches(i,g)&&essenceFamily(i,r)?.key===g.key))
  for(const rule of liquids.filter((r,n)=>liquids.findIndex(x=>x.name===r.name)===n)){
   for(const b of liquidGoalBranches(i,rule,goals,locked)){
    if(!goals.some(g=>!matches(i,g)&&matches(b.next,g)))continue
    if(goals.some(g=>matches({mods:[b.removed]},g)))continue
    push(b.next,[rule.name],b.p,b.rule.text,true)
   }
  }
  const prep=i.mods.find(m=>m.bloodPrep)
  if(prep){
   // 暫用後綴只保留其候選分布；完成稀有度前置後立即替換為血鍛結果。
   if(i.rarity===2){
    for(const {f,g} of pendingFamilies.filter(x=>x.f.blood)){
     for(const mark of bloodMarks(i,prep,f)){
      const marks=[mark],next=forgePreparation(i,marks,locked)
      if(!next)continue
      const p=targetChance(forgePool(next,mark),g)
      push({...next,mods:[...next.mods,{id:f.id,key:f.key,side:f.side,value:g.min,tier:g.tier,fractured:true}]},[forgeMaterial(i,mark)],p,'重鑄 任意暫用後綴 → '+g.title,true,null,null,marks)
     }
    }
   }else if(i.rarity===1){
    for(const {f,g} of pendingFamilies.filter(x=>!x.f.abyss&&x.f.side==='prefix'))for(const a of actions(i).filter(a=>a===1||a===2))for(let k=0;k<grades.length;k++){
     for(const directedSide of a===2?[false,true]:[false]){
      let p=0
      for(const variant of prep.bloodPrep){
       const concrete={...i,mods:i.mods.map(m=>m===prep?variant.mod:m)}
       const rows=outcomes(concrete,a,k)
       p+=variant.p*targetChance(directedSide?normalize(rows.filter(o=>o.f.side==='prefix')):rows,g)
      }
      const next={...i,rarity:a===2?2:1,mods:[...i.mods,{id:f.id,key:f.key,side:f.side,tier:g.tier,value:g.min}]}
      const items=directedSide?[omen('prefix','加冕'),grades[k]+coins[a]]:[grades[k]+coins[a]]
      push(next,items,p,g.title)
     }
    }
   }
   continue
  }
  // 血鍛必須先有一條可替換後綴；升級稀有度時也允許非目標詞作為後續工藝材料。
  function filler(action,side=null){
   const outcomesForAction=outcomes(i,action,0)
   const rows=side?normalize(outcomesForAction.filter(o=>o.f.side===side)):outcomesForAction
   const byFamily=new Map()
   for(const row of rows){
    if(goalIds.has(row.f.id))continue
    const previous=byFamily.get(row.f.key)
    if(previous)previous.p+=row.p
    else byFamily.set(row.f.key,{...row})
   }
   const materials=side?[omen(side,action===2?'加冕':'提升'),coins[action]]:[coins[action]]
   if(needsBlood&&!i.mods.some(m=>m.fractured)&&(!i.mods.some(m=>m.side==='suffix'&&!m.crafted&&!m.desecrated&&!locked.includes(m)&&!goals.some(g=>matches({mods:[m]},g))))){
    const suffixes=[...byFamily.values()].filter(({f})=>f.side==='suffix'&&!families.some(x=>!x.abyss&&x.id===f.id&&x.side==='prefix'))
    const total=suffixes.reduce((sum,row)=>sum+row.p,0)
    if(total>0){
     const variants=suffixes.map(({f,t,p})=>({p:p/total,mod:{id:f.id,key:f.key,side:'suffix',value:ranges(t)[0]?.[0]??0,tier:t.displayTier}})).sort((a,b)=>a.mod.key.localeCompare(b.mod.key))
     const mod={id:'bloodPrep',key:'bloodPrep',side:'suffix',text:'任意可替換後綴（血鍛前置）',bloodPrep:variants}
     const next={...i,rarity:action===0?1:action===2?2:i.rarity,mods:[...i.mods,mod]}
     push(next,materials,total,'準備暫用後綴：任意可替換詞綴')
    }
   }
   for(const {f,t,p} of byFamily.values()){
    const value=ranges(t)[0]?.[0]??0
    const mod={id:f.id,key:f.key,side:f.side,value,tier:t.displayTier,text:f.title+'（暫用詞）'}
    const next={...i,rarity:action===0?1:action===2?2:i.rarity,mods:[...i.mods,mod]}
    push(next,materials,p,'準備暫用'+sideName[f.side]+'：'+f.title)
   }
  }
  const ordinaryPending=pendingFamilies.filter(x=>!x.f.abyss)
  if(i.rarity<2){
   const upgrade=i.rarity===0?0:2
   if(actions(i).includes(upgrade)&&(needsBlood||!ordinaryPending.some(({g})=>targetChance(outcomes(i,upgrade),g)>0)))filler(upgrade)
  }
  if(needsBlood&&i.rarity===2&&!i.mods.some(m=>m.fractured)&&count(i,'suffix')<rareCap(i,'suffix')&&
     !i.mods.some(m=>m.side==='suffix'&&!m.crafted&&!m.desecrated&&!locked.includes(m)&&!goals.some(g=>matches({mods:[m]},g)))){
   filler(3,'suffix')
   filler(3)
  }
  if(bone&&!locked.includes(bone)&&!goals.some(g=>matches({mods:[bone]},g)))
   push({...i,mods:i.mods.filter(m=>m!==bone)},cleanup,1,'移除卡詞')
  if(i.rarity===2&&!i.mods.some(m=>m.fractured)){
   const pending=goals.filter(g=>!matches(i,g)).map(g=>({g,f:familyOf(g)})).filter(x=>x.f&&(!x.f.abyss||x.f.blood))
   const junk=i.mods.filter(m=>!locked.includes(m)&&!goals.some(g=>matches({mods:[m]},g)))
   const choices=pending.flatMap(({g,f})=>junk.filter(m=>m.side===f.side).flatMap(mod=>(f.blood?bloodMarks(i,mod,f):forgeMarks(i,mod).filter(m=>m.grade!==4)).map(mark=>({...mark,g,f}))).filter(mark=>forgePreparation(i,[mark],locked)))
   function plan(marks){
    let next=forgePreparation(i,marks,locked),p=1
    if(!next)return
    const items=marks.map(m=>forgeMaterial(i,m))
    for(const [index,mark] of marks.entries()){
     const rows=forgeSequencePool(next,mark,marks.slice(index+1))
     p*=targetChance(rows,mark.g)
     if(!(p>0))return
     next={...next,mods:[...next.mods,{id:mark.f.id,key:mark.f.key,side:mark.f.side,value:mark.g.min,tier:mark.g.tier,fractured:true}]}
    }
    push(next,items,p,'重鑄 '+marks.map(m=>(m.mod.text||m.mod.title||m.mod.key)+' → '+m.g.title).join('、'),true,null,null,marks)
   }
   const limit=Math.min(junk.length,need-goals.filter(g=>matches(i,g)).length)
   let combinationCount=0
   function combinations(marks,from){
    if(combinationCount>=1024){truncated=true;return}
    if(marks.length){plan(marks);combinationCount++}
    if(marks.length>=limit)return
    for(let n=from;n<choices.length&&combinationCount<1024;n++){
     const mark=choices[n]
     if(marks.some(m=>m.mod===mark.mod||m.f.id===mark.f.id||m.grade===4&&mark.grade===4))continue
     combinations([...marks,mark],n+1)
    }
   }
   combinations([],0)
   if(combinationCount>=1024)truncated=true
  }
  // 大幅提升之兆：兩次逐序抽選，第二次重新排除已占群組並檢查空位。
  if(i.rarity===2&&i.mods.length<=totalRareCap(i)-2&&need-goals.filter(g=>matches(i,g)).length===2){
   const pending=goals.filter(g=>!matches(i,g)).map(g=>({g,f:familyOf(g)})).filter(x=>x.f&&!x.f.abyss)
   const addGoal=(item,{g,f})=>({...item,mods:[...item.mods,{id:f.id,key:f.key,side:f.side,tier:g.tier,value:g.min}]})
   for(let a=0;a<pending.length;a++)for(let b=a+1;b<pending.length;b++){
    const first=pending[a],second=pending[b]
    if(first.f.id===second.f.id)continue
    for(const side of [null,'prefix','suffix']){
     if(side&&(first.f.side!==side||second.f.side!==side||count(i,side)>rareCap(i,side)-2))continue
     for(let k=0;k<grades.length;k++){
      const probability=(item,goal)=>targetChance(directed(item,k,side),goal.g)
      const afterFirst=addGoal(i,first),afterSecond=addGoal(i,second)
      const p=probability(i,first)*probability(afterFirst,second)+probability(i,second)*probability(afterSecond,first)
      if(p>0){
       const next=addGoal(afterFirst,second),items=['大幅提升之兆',...(side?[omen(side,'提升')]:[]),grades[k]+coins[3]],label=first.g.title+'、'+second.g.title
       push(next,items,Math.min(1,p),label)
       if(side&&p<1&&!removableMods(i,side).length){
        const recoveryItems=['大幅廢止之兆',omen(side,'廢止'),'無效石']
        const recovery=recoveryItems.reduce((sum,n)=>sum+(priceOf(prices,n)||Infinity),0)
        if(Number.isFinite(recovery))push(next,items,p,label+'；未中用 '+recoveryItems.join('＋')+' 清除兩詞重試',true,recovery,null,null,1,recoveryItems)
        else recoveryItems.filter(n=>!priceOf(prices,n)).forEach(n=>missing.add(n))
       }
      }
     }
    }
   }
  }
  for(const g of goals){
   const f=familyOf(g)
   if(!f)continue
   if(f.blood)continue
   if(matches(i,g)){
    const target=i.mods.find(m=>m.key===g.key),a=fractureAnalysis(i,target)
    if(a.legal&&a.p)push({...i,mods:i.mods.map(m=>m===target?{...m,fractured:true}:m)},['破裂石'],a.p,'鎖定'+g.title)
    continue
   }
   // 混沌石中間步驟保留每個安全移除結果的實際詞池；終點可合併命中分支。
   if(!f.abyss&&i.rarity===2&&!bone){
    for(let k=0;k<grades.length;k++){
     const name=grades[k]+coins[5]
     if(!priceOf(prices,name)){missing.add(name);continue}
     for(const side of [null,'prefix','suffix','lowest']){
     const candidates=side==='lowest'?[]:removableMods(i,side)
     if(side!=='lowest'&&(!candidates.length||candidates.some(m=>locked.includes(m))))continue
     const raw=side==='lowest'?whittlingOutcomes(i,k):outcomes(i,5,k).filter(o=>candidates.includes(i.mods[o.remove]))
       .map(o=>({...o,p:o.p*removableMods(i).length/candidates.length}))
     if(!raw.length||raw.some(o=>locked.includes(i.mods[o.remove])))continue
     const rows=raw.filter(o=>o.f.key===g.key&&!goals.some(t=>matches({mods:[i.mods[o.remove]]},t)))
     const items=side==='lowest'?['削切之兆',name]:side?[omen(side,'抺除'),name]:[name]
     const after=remove=>({...i,mods:[...i.mods.filter((_,n)=>n!==remove),{id:f.id,key:f.key,side:f.side,value:g.min,tier:g.tier}]})
     if(rows.length&&achieved(after(rows[0].remove),goals,need))push(after(rows[0].remove),items,targetChance(rows,g),g.title)
     else for(const remove of new Set(rows.map(o=>o.remove)))push(after(remove),items,targetChance(rows.filter(o=>o.remove===remove),g),g.title+'（移除 '+(i.mods[remove].text||i.mods[remove].title||i.mods[remove].key)+'）')
     }
    }
   }
   const existing=i.mods.find(m=>m.id===f.id)
   if(!existing&&i.rarity>0&&count(i,f.side)===(i.rarity===2?rareCap(i,f.side):1)){
    const candidates=removableMods(i,f.side)
    if(candidates.length&&!candidates.some(m=>locked.includes(m)))for(const m of candidates){
     if(m.desecrated||goals.some(t=>matches({mods:[m]},t)))continue
     push({...i,mods:i.mods.filter(x=>x!==m)},[omen(f.side,'廢止'),'無效石'],1/candidates.length,'騰位：移除 '+(m.text||m.title||m.key))
     const all=removableMods(i);if(!all.some(m=>locked.includes(m)))push({...i,mods:i.mods.filter(x=>x!==m)},['無效石'],1/all.length,'騰位：移除 '+(m.text||m.title||m.key))
    }
   }
   if(existing){
    if(!existing.fractured&&!locked.includes(existing)&&!existing.desecrated){
     for(const side of [null,f.side]){
      const pool=removableMods(i,side)
      if(pool.some(m=>locked.includes(m)))continue
      push({...i,mods:i.mods.filter(m=>m!==existing)},side?[omen(side,'廢止'),'無效石']:['無效石'],1/pool.length,'移除同組')
     }
    }
    continue
   }
   const add=(rarity,desecrated=false)=>({...i,rarity,mods:[...i.mods,{id:f.id,key:f.key,side:f.side,tier:g.tier,value:g.min,desecrated}]})
   if(!g.tier)for(const rule of essenceRulesFor(i).filter(r=>!r.liquid&&r.family===f.id&&essenceFamily(i,r)?.key===f.key&&r.range[0]>=g.min)){
    for(const side of rule.mode==='upgrade'?[null]:[null,'prefix','suffix']){
     const a=essenceAnalysis(i,rule.id,side,locked)
     if(!a.legal||a.risk)continue
     const hit=a.hit??1,estimated=!!a.variants
     if(!hit)continue
     const items=side?[crystalOmens[side],rule.name]:[rule.name]
     if(!a.removals.length)push(applyEssence(i,rule.id,side,locked,()=>0,true),items,hit,g.title,estimated)
     else {
      const safe=a.removals.filter(m=>!goals.some(t=>matches({mods:[m]},t)))
      const nextFor=m=>applyEssence(i,rule.id,side,locked,()=>(a.removals.indexOf(m)+0.5)/a.removals.length,true)
      if(safe.length&&achieved(nextFor(safe[0]),goals,need))
       push(nextFor(safe[0]),items,hit*safe.length/a.removals.length,g.title,estimated)
      else for(const m of safe)
       push(nextFor(m),items,hit/a.removals.length,g.title+'（移除 '+(m.text||m.title||m.key)+'）',estimated)
     }
    }
   }
   if(f.essenceOnly)continue
   if(!f.abyss)for(const a of actions(i).filter(a=>a<=3)){
    for(let k=0;k<grades.length;k++){
     const name=grades[k]+coins[a],rows=outcomes(i,a,k),next=add(a===0?1:a===2?2:i.rarity)
     push(next,[name],targetChance(rows,g),g.title)
     if(a===2||a===3){
      const aimed=normalize(rows.filter(o=>o.f.side===f.side))
      const materials=[omen(f.side,a===2?'加冕':'提升'),name]
      const p=targetChance(aimed,g)
      push(next,materials,p,g.title)
      // 有舊詞時僅在不危及保留詞與已達標詞的情況計算補救失敗分支。
      const old=removableMods(i,f.side)
      if(a===3&&p>0&&p<1&&!old.some(m=>locked.includes(m)||goals.some(t=>matches({mods:[m]},t))||m.desecrated)){
       const cleanupItems=[omen(f.side,'廢止'),'無效石']
       const recovery=cleanupItems.reduce((sum,n)=>sum+(priceOf(prices,n)||Infinity),0)
       if(Number.isFinite(recovery)){
        const attemptItems=count(i,opposite(f.side))===rareCap(i,opposite(f.side))?[name]:materials
        const recoverP=1/(old.length+1)
        const label=g.title+'；未中用 '+cleanupItems.join('＋')+(recoverP===1?' 後重試':'（'+(100*recoverP).toFixed(2)+'% 還原，未還原則停損）')
        push(next,attemptItems,p,label,false,recovery,null,null,recoverP,cleanupItems)
       }
       else cleanupItems.filter(n=>!priceOf(prices,n)).forEach(n=>missing.add(n))
      }
     }
     // 魔法裝備只有目標側可新增時，錯詞可由該側無效石清除，保留另一側。
     if(a===1&&rows.length&&rows.every(o=>o.f.side===f.side)&&count(i,f.side)===0){
      const p=targetChance(rows,g),cleanupItems=[omen(f.side,'廢止'),'無效石']
      const recovery=cleanupItems.reduce((sum,n)=>sum+(priceOf(prices,n)||Infinity),0)
      if(p>0&&p<1&&Number.isFinite(recovery))push(next,[name],p,g.title+'；未中用 '+cleanupItems.join('＋')+' 後重試',false,recovery,null,null,1,cleanupItems)
     }
    }
   }
   if(i.rarity!==2||bone||!supportsReveal(i))continue
   for(const ancient of [false,true])for(const material of revealMaterials(i,ancient)){
    for(const [faction,tag] of Object.entries(factionOmens)){
     if(!f.tiers.some(t=>t.tags?.includes(tag)))continue
     const branches=desecrationBranches(i,f.side,ancient,faction)
     if(!branches.length||branches.some(b=>!b.rows.length||locked.includes(b.removed)))continue
     const materials=[faction,omen(f.side,'死靈術'),material]
     for(const branch of branches){
      if(branch.removed&&goals.some(t=>matches({mods:[branch.removed]},t)))continue
      const probability=branch.p*revealChance(branch.rows,g),added=add(2,true).mods.at(-1)
      push({...branch.item,mods:[...branch.item.mods,added]},materials,probability,g.title+'（指定族群褻瀆）',true)
     }
    }
    const items=s=>[...(count(i,opposite(s))===rareCap(i,opposite(s))?[]:[omen(s,'死靈術')]),material]
    if(i.mods.some(m=>m.abyssMark)){
     const branch=desecrationBranches(i,null,ancient)[0]
     if(branch&&!locked.includes(branch.removed)){
      const p=revealChance(branch.rows,g),next={...branch.item,mods:[...branch.item.mods,add(2,true).mods.at(-1)]}
      push(next,[material],p,g.title+'（消耗深淵領主印記）',true)
      const extra=priceOf(prices,echo)
      if(p>0&&p<1&&extra!=null)push(next,[material],1-(1-p)**2,g.title+'（深淵領主印記與重骰）',true,null,{firstP:p,cost:extra,items:[echo]})
     }
     continue
    }
    if(i.mods.length===totalRareCap(i)){
     for(const side of [null,f.side]){
      const branches=desecrationBranches(i,side,ancient)
      if(branches.some(b=>locked.includes(b.removed)||!b.rows.length))continue
      const materials=side?[omen(side,'死靈術'),material]:[material]
      for(const branch of branches){
       if(goals.some(t=>matches({mods:[branch.removed]},t)))continue
       const p=branch.p*revealChance(branch.rows,g)
       const added=add(2,true).mods.at(-1)
       const next={...branch.item,mods:[...branch.item.mods,added]}
       push(next,materials,p,g.title+'（滿詞替換 '+(branch.removed.text||branch.removed.key)+'）',true)
      }
     }
     continue
    }
    revealRoute(add(2,true),items(f.side),ribPool(i,f.side,ancient),g,g.title)
    if(count(i,opposite(f.side))!==rareCap(i,opposite(f.side)))revealRoute(add(2,true),[material],ribPool(i,null,ancient),g,g.title+'（不限方向）')
    const s=opposite(f.side)
    if(f.abyss)continue
    // 卡滿另一側，崇高石就只會出在目標側。三個選項至少有一個不是目標群組時必定可行。
    const filler=blockFill(i,s,ancient,goalIds)
    if(filler)push(filler,items(s),1,'卡位：'+sideName[s]+'暫留任一非目標詞',true)
    // 先佔住同側權重最高的群組，之後就不會再洗到。
    const block=ancient?null:blockGroup(i,f.side,goalIds)
    if(block)revealRoute({...i,mods:[...i.mods,block.mod]},items(f.side),block.rows,{key:block.f.key,min:-Infinity},'卡同組詞：暫留 '+block.f.title)
   }
  }
 }
 if(!paths.length&&truncated&&!options.progressFirst){
  const fallback=mixedSearch(start,goals,need,locked,prices,budget,rebuild,{...options,progressFirst:true});
  return {...fallback,truncated:true,expanded:expanded+fallback.expanded,missing:[...new Set([...missing,...fallback.missing])]}
 }
 const rank=(a,b)=>Number(a.expected==null)-Number(b.expected==null)||(a.expected??a.score)-(b.expected??b.score)||(b.within??-1)-(a.within??-1)||a.total-b.total
 if(Number.isFinite(budget)){
  let assessed=paths
  if(paths.length>500){
   const retained=new Set()
   for(const estimate of [false,true]){
    const group=paths.filter(r=>r.path.some(s=>s.empirical)===estimate)
    for(const compare of [rank,(a,b)=>a.total-b.total,(a,b)=>b.p-a.p,(a,b)=>b.reach-a.reach]){
     for(const route of [...group].sort(compare).slice(0,75))retained.add(route)
    }
   }
   assessed=[...retained];truncated=true
  }
  for(const route of assessed)Object.assign(route,retryStats(route.path,budget,reset))
  return {paths:assessed.sort(rank),truncated,expanded,missing:[...missing]}
 }
 paths.sort(rank)
 return {paths,truncated,expanded,missing:[...missing]}
}

// 滴注、鑲嵌物與汙染附魔不占詞綴，因此與詞綴路線分開計算，再插入為固定步驟。goals 中的 instill 欄位標示這類目標。
function instillGoalPlan(item,goals,need,prices,options={}){
 const finishing=goals.filter(g=>g.instill)
 if(!finishing.length)return null
 const affixes=goals.filter(g=>!g.instill),open=finishing.filter(g=>!matches(item,g)),done=!open.length
 const plan={goal:finishing[0],goals:finishing,affixes,done,name:finishing.map(g=>g.title).join('、'),
  withNeed:need-finishing.length,withoutNeed:need<=affixes.length?need:null}
 // 只有滴注時不需要其他模組。
 if(finishing.length===1&&!finishing[0].finish){
  const missing=new Set(),quotes=[],goal=finishing[0]
  if(!done)for(const items of goal.recipes){
   const absent=items.filter(name=>!priceOf(prices,name))
   if(absent.length)absent.forEach(name=>missing.add(name))
   else quotes.push({items,cost:items.reduce((sum,name)=>sum+priceOf(prices,name),0),p:1})
  }
  const recipe=quotes.sort((a,b)=>a.cost-b.cost)[0]||null
  return {...plan,recipe,missing:recipe||done?[]:[...missing],reason:'',usable:done||!!recipe&&!item.block}
 }
 // 目標需要的符文會先佔用插槽，已達標的詞綴也會影響奉獻寶珠的結果。
 let ready=item
 if(!done)for(const id of plannedRunes(item,affixes))ready=socketOption(ready,id)?.apply(ready)||ready
 const missingMods=affixes.filter(g=>!g.stat&&!matches(item,g)).map(g=>({id:g.key,key:g.key,side:g.side,value:g.min,tier:g.tier,text:g.title}))
 if(ready.mods.length+missingMods.length<=totalRareCap(ready)&&missingMods.length)ready={...ready,rarity:Math.max(ready.rarity,ready.mods.length+missingMods.length>2?2:1),mods:[...ready.mods,...missingMods]}
 const quote=done?{recipe:null,missing:[],reason:''}:finishRecipe(ready,open,prices,{...options,affixes},options.base||0)
 return {...plan,...quote,open,options:{...options,affixes},prices,usable:done||!!quote.recipe&&!item.block}
}
// 失敗換底會連同滴注一起損失，所以放在最後；聖化或汙染後不能滴注，須排在其前。
function insertInstill(path,start,plan){
 const at=path.findIndex(step=>step.after.sanctified||step.after.corrupted),index=at<0?path.length:at
 const before=index?path[index-1].after:start,fixed={empirical:false,recovery:null,recoveryItems:[],reroll:null,forge:null,recoverP:1}
 if(plan.open){
  // 依這條路線的完成品重算，插槽與補位才正確。
  const base=path.reduce((sum,s)=>sum+s.cost/s.p,0),{recipe}=finishRecipe(before,plan.open,plan.prices,plan.options,base)
  if(!recipe||index<path.length)return null
  return [...path,...recipe.steps.map(s=>({...fixed,cost:s.cost,p:s.p,empirical:s.p<1,items:s.items,label:s.label+(s.warn?'；'+s.warn:''),title:s.label,before:s.before,after:s.after}))]
 }
 const mark=item=>applyInstill(item,plan.goal.instill)
 const step={...fixed,cost:plan.recipe.cost,p:1,items:plan.recipe.items,
  label:plan.goal.title,title:plan.recipe.items.join('＋')+' '+plan.goal.title,before,after:mark(before),instill:plan.goal.instill}
 return [...path.slice(0,index),step,...path.slice(index).map(s=>({...s,before:mark(s.before),after:mark(s.after)}))]
}
// 阿德爾符文：先洗出其他元素的同階詞綴，達標後再鑲嵌轉化。
function aldurRoutes(start,goals,need,locked,prices,budget,rebuild,limit=6){
 const paths=[],missing=new Set(),reset=locked.length?null:rebuild
 let truncated=false,expanded=0
 for(const {option,goals:list} of aldurVariants(start,goals,limit)){
  const absent=option.items.filter(name=>!priceOf(prices,name))
  if(absent.length){absent.forEach(name=>missing.add(name));continue}
  const cost=option.items.reduce((sum,name)=>sum+priceOf(prices,name),0)
  if(cost>budget)continue
  const finish=item=>({...option.apply(item),mods:item.mods.map(m=>{
   const g=list.find(g=>g.becomes&&matches({mods:[m]},g))?.becomes
   return g?{id:g.key,key:g.key,side:g.side,value:g.min,tier:g.tier,text:g.title+(g.min?' ≥ '+g.min:'')}:m
  })})
  const step=before=>({cost,p:1,empirical:true,recovery:null,recoveryItems:[],reroll:null,forge:null,recoverP:1,items:option.items,label:'鑲嵌 '+option.name+'，轉化為目標元素',title:option.name,before,after:finish(before)})
  const add=path=>{
   const full=[...path,step(path.at(-1)?.after||start)],stats=retryStats(full,budget,reset)
   paths.push({path:full,...stats,score:stats.expected??full.reduce((sum,s)=>sum+s.cost,0),total:full.reduce((sum,s)=>sum+s.cost,0),p:full.reduce((p,s)=>p*s.p,1),reach:routeQuantities(full,reset).reach})
  }
  if(achieved(start,list,need)){add([]);continue}
  const result=mixedSearch(start,list,need,locked,prices,budget-cost,rebuild,{stateLimit:4000})
  result.missing.forEach(name=>missing.add(name));truncated||=result.truncated;expanded+=result.expanded
  for(const route of result.paths.filter(r=>!r.path.some(s=>s.after.sanctified)).slice(0,20))add(route.path)
 }
 return {paths,missing:[...missing],truncated,expanded}
}
// 比較鑲與不鑲、以及一開始就鑲的成本。cost 含需要的符文，noCost 為路線自行決定時機的成本。
function socketComparison(start,goals,need,locked,prices,rebuild,best){
 if(typeof slotClassPools!=='function'||best?.expected==null)return []
 const needed=plannedRunes(start,goals),reset=locked.length?null:rebuild
 return slotClassPools(start).flatMap(pool=>{
  const option=socketOption(start,pool.socket)
  if(!option)return []
  const socketed=option.apply(start),use=needed.includes(pool.socket)
  if(use&&option.items.some(name=>!priceOf(prices,name)))return []
  const cost=use?option.items.reduce((sum,name)=>sum+priceOf(prices,name),0):0
  const costs=mixedSearch(socketed,goals,need,locked,prices,Infinity,rebuild).paths.slice(0,20).map(route=>
   use?retryStats([{cost,p:1,recovery:null,recoverP:1,items:option.items},...route.path],Infinity,reset).expected:route.expected).filter(v=>v!=null)
  if(!costs.length)return []
  const at=best.path.findIndex(step=>step.items.includes(option.name))
  return [{name:option.name,label:pool.label,needed:use,first:Math.min(...costs),best:best.expected,at,tiers:outcomes({...socketed,rarity:2,mods:[]},3).filter(row=>row.f.socketCraft).length}]
 })
}
function routeSearch(start,goals,need,locked,prices,budget,rebuild,options={}){
 if(typeof aldurVariants!=='function'||options.plain)return affixSearch(start,goals,need,locked,prices,budget,rebuild,options)
 const started=Date.now(),result=affixSearch(start,goals,need,locked,prices,budget,rebuild,options)
 // 只有轉化才能取得的目標一定比較；一般元素目標在時間足夠時才加比兩組。
 const required=goals.some(g=>g.key.startsWith('aldur|')&&!matches(start,g))
 if(goals.some(g=>g.instill||g.stat)||!required&&Date.now()-started>4000)return result
 const extra=aldurRoutes(start,goals,need,locked,prices,budget,rebuild,required?6:2)
 if(!extra.paths.length)return {...result,...(required?{reason:'此目標需要鑲嵌阿德爾符文轉化。請核對插槽、符文行情，以及是否有其他元素的目標會一起被轉走。'}:{}),missing:[...new Set([...result.missing,...extra.missing])]}
 const paths=[...result.paths,...extra.paths].sort((a,b)=>Number(a.expected==null)-Number(b.expected==null)||(a.expected??a.score)-(b.expected??b.score))
 return {paths,missing:[...new Set([...result.missing,...extra.missing])],truncated:result.truncated||extra.truncated,expanded:result.expanded+extra.expanded}
}
function affixSearch(start,goals,need,locked,prices,budget,rebuild,options={}){
 const plan=instillGoalPlan(start,goals,need,prices,{locked})
 if(!plan)return mixedSearch(start,goals,need,locked,prices,budget,rebuild,options)
 const paths=[],missing=new Set(plan.missing),reasons=[],reset=locked.length?null:rebuild
 let truncated=false,expanded=0
 const collect=result=>{result.missing.forEach(name=>missing.add(name));truncated||=result.truncated;expanded+=result.expanded;if(result.reason)reasons.push(result.reason);return result.paths}
 const finish=path=>{const full=insertInstill(path,start,plan);if(!full)return null;const stats=retryStats(full,budget,reset);return {path:full,...stats,score:stats.expected??0,total:full.reduce((sum,step)=>sum+step.cost,0),...(plan.recipe?.p<1?{p:full.reduce((p,s)=>p*s.p,1),reach:routeQuantities(full,reset).reach}:{})}}
 if(plan.done)paths.push(...collect(mixedSearch(start,plan.affixes,plan.withNeed,locked,prices,budget,rebuild,options)))
 else if(plan.usable&&plan.recipe.cost<=budget){
  if(achieved(start,plan.affixes,plan.withNeed)){const full=finish([]);if(full)paths.push({p:1,reach:1,...full})}
  else for(const route of collect(mixedSearch(start,plan.affixes,plan.withNeed,locked,prices,budget-plan.recipe.cost,rebuild,options))){
   const full=finish(route.path)
   if(full)paths.push({...route,...full,score:(route.score+plan.recipe.cost)/plan.recipe.p})
  }
 }else reasons.push(start.block||(plan.recipe?plan.name+'的費用超過預算。':plan.reason?plan.reason+'。':plan.name+'的材料缺少行情。'))
 if(!plan.done&&plan.withoutNeed)paths.push(...collect(mixedSearch(start,plan.affixes,plan.withoutNeed,locked,prices,budget,rebuild,options)))
 paths.sort((a,b)=>Number(a.expected==null)-Number(b.expected==null)||(a.expected??a.score)-(b.expected??b.score))
 return {paths,truncated,expanded,missing:[...missing],...(paths.length?{}:{reason:reasons[0]})}
}
