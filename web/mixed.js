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

// 只沿指定命中的分支前進。相同群組、同樣達標的不同數值不改變後續詞池。
function mixedSearch(start,goals,need,locked,prices,budget,rebuild){
 const paths=[],missing=new Set(),queue=[{i:start,path:[]}]
 let truncated=false,expanded=0
 while(queue.length){
  const {i,path}=queue.shift()
  if(achieved(i,goals,need)){
   if(path.length)paths.push({path,...retryStats(path,budget,locked.length?null:rebuild)})
   continue
  }
  if(path.length>=4||++expanded>800){truncated=true;continue}
  function push(next,items,p,label,empirical=false,recovery=null,reroll=null,forge=null,recoverP=1){
   if(!(p>0))return
   const absent=items.filter(n=>!priceOf(prices,n))
   if(absent.length){absent.forEach(n=>missing.add(n));return}
   const cost=items.reduce((s,n)=>s+priceOf(prices,n),0)
   if(queue.length+paths.length>=800){truncated=true;return}
   if(path.reduce((n,x)=>n+x.cost,0)+cost<=budget+1e-9)
    queue.push({i:next,path:[...path,{cost,p,empirical,recovery,reroll,forge,recoverP,items,label,before:i,after:next,title:items.join('＋')+' '+label}]})
  }
  function revealRoute(next,items,rows,g,label){
   const p=revealChance(rows,g)
   if(!p)return
   const recovery=cleanup.every(n=>priceOf(prices,n))?cleanup.reduce((sum,n)=>sum+priceOf(prices,n),0):null
   push(next,items,p,label,true)
   if(p<1&&recovery!=null)push(next,items,p,label+'；未中用 '+cleanup.join('＋')+' 後重試',true,recovery)
   if(p>=1)return
   const extra=priceOf(prices,echo)
   if(extra==null){missing.add(echo);return}
   const reroll={firstP:p,cost:extra}
   const hit=1-(1-p)**2
   const title=label+'；未中用 '+echo+' 重骰一次'
   push(next,items,hit,title,true,null,reroll)
   if(recovery!=null)push(next,items,hit,title+'；再未中用 '+cleanup.join('＋')+' 後重試',true,recovery,reroll)
  }
  const bone=i.mods.find(m=>m.desecrated)
  if(bone&&!locked.includes(bone)&&!goals.some(g=>matches({mods:[bone]},g)))
   push({...i,mods:i.mods.filter(m=>m!==bone)},cleanup,1,'移除卡詞')
  if(i.rarity===2&&!i.mods.some(m=>m.fractured)){
   const pending=goals.filter(g=>!matches(i,g)).map(g=>({g,f:allFamilies(i).find(f=>f.key===g.key)})).filter(x=>x.f&&(!x.f.abyss||x.f.blood))
   const junk=i.mods.filter(m=>!locked.includes(m)&&!goals.some(g=>matches({mods:[m]},g)))
   const choices=pending.flatMap(({g,f})=>junk.filter(m=>m.side===f.side).flatMap(mod=>(f.blood?[4]:[0,1,2,3]).map(grade=>({g,f,mod,grade}))).filter(mark=>forgePreparation(i,[mark],locked)))
   function plan(marks){
    let next=forgePreparation(i,marks,locked),p=1
    if(!next)return
    const items=marks.map(m=>forgeMaterials[m.grade])
    for(const mark of marks){
     const rows=forgePool(next,mark)
     p*=targetChance(rows,mark.g)
     if(!(p>0))return
     next={...next,mods:[...next.mods,{id:mark.f.id,key:mark.f.key,side:mark.f.side,value:mark.g.min,tier:mark.g.tier,fractured:true}]}
    }
    push(next,items,p,'重鑄 '+marks.map(m=>(m.mod.text||m.mod.title||m.mod.key)+' → '+m.g.title).join('、'),true,null,null,marks)
   }
   for(const mark of choices)plan([mark])
   if(need-goals.filter(g=>matches(i,g)).length>=2){
    for(let a=0;a<choices.length;a++)for(let b=a+1;b<choices.length;b++){
     const first=choices[a],second=choices[b]
     if(first.mod===second.mod||first.f.id===second.f.id)continue
     plan([first,second])
    }
   }
  }
  // 大幅提升之兆：兩次逐序抽選，第二次重新排除已占群組並檢查空位。
  if(i.rarity===2&&i.mods.length<=4&&need-goals.filter(g=>matches(i,g)).length===2){
   const pending=goals.filter(g=>!matches(i,g)).map(g=>({g,f:allFamilies(i).find(f=>f.key===g.key)})).filter(x=>x.f&&!x.f.abyss)
   const addGoal=(item,{g,f})=>({...item,mods:[...item.mods,{id:f.id,key:f.key,side:f.side,tier:g.tier,value:g.min}]})
   for(let a=0;a<pending.length;a++)for(let b=a+1;b<pending.length;b++){
    const first=pending[a],second=pending[b]
    if(first.f.id===second.f.id)continue
    for(const side of [null,'prefix','suffix']){
     if(side&&(first.f.side!==side||second.f.side!==side||count(i,side)>1))continue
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
        if(Number.isFinite(recovery))push(next,items,p,label+'；未中用 '+recoveryItems.join('＋')+' 清除兩詞重試',true,recovery)
        else recoveryItems.filter(n=>!priceOf(prices,n)).forEach(n=>missing.add(n))
       }
      }
     }
    }
   }
  }
  for(const g of goals){
   const f=allFamilies(i).find(x=>x.key===g.key)
   if(!f)continue
   if(f.blood)continue
   if(matches(i,g)){
    const target=i.mods.find(m=>m.key===g.key),a=fractureAnalysis(i,target)
    if(a.legal&&a.p)push({...i,mods:i.mods.map(m=>m===target?{...m,fractured:true}:m)},['破裂石'],a.p,'鎖定'+g.title)
    continue
   }
   // 混沌石各移除結果具有不同詞池，只在本步可完成時合併。
   if(!f.abyss&&i.rarity===2&&!bone&&
      goals.filter(t=>matches(i,t)).length===need-1){
    for(let k=0;k<grades.length;k++){
     const name=grades[k]+coins[5]
     if(!priceOf(prices,name)){missing.add(name);continue}
     for(const side of [null,'prefix','suffix']){
     const candidates=removableMods(i,side)
     if(!candidates.length||candidates.some(m=>locked.includes(m)))continue
     const rows=outcomes(i,5,k).filter(o=>candidates.includes(i.mods[o.remove]))
       .map(o=>({...o,p:o.p*removableMods(i).length/candidates.length}))
       .filter(o=>o.f.key===g.key&&!goals.some(t=>matches({mods:[i.mods[o.remove]]},t)))
     const p=targetChance(rows,g)
     if(p>0){
      const mods=i.mods.filter((_,n)=>n!==rows[0].remove)
      mods.push({id:f.id,key:f.key,side:f.side,value:g.min,tier:g.tier})
      push({...i,mods},side?[omen(side,'抺除'),name]:[name],p,g.title)
     }
     }
    }
   }
   const existing=i.mods.find(m=>m.id===f.id)
   if(!existing&&i.rarity===2&&count(i,f.side)===3){
    const candidates=removableMods(i,f.side)
    if(candidates.length&&!candidates.some(m=>locked.includes(m)))for(const m of candidates){
     if(m.desecrated||goals.some(t=>matches({mods:[m]},t)))continue
     push({...i,mods:i.mods.filter(x=>x!==m)},[omen(f.side,'廢止'),'無效石'],1/candidates.length,'騰位：移除 '+(m.text||m.title||m.key))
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
   if(!g.tier)for(const rule of ESSENCE_RULES.filter(r=>r.family===f.id&&r.range[0]>=g.min)){
    for(const side of rule.mode==='upgrade'?[null]:[null,'prefix','suffix']){
     const a=essenceAnalysis(i,rule.id,side,locked)
     if(!a.legal||a.risk)continue
     const items=side?[crystalOmens[side],rule.name]:[rule.name]
     if(!a.removals.length)push(applyEssence(i,rule.id,side,locked,()=>0),items,1,g.title)
     else {
      const safe=a.removals.filter(m=>!goals.some(t=>matches({mods:[m]},t)))
      const nextFor=m=>applyEssence(i,rule.id,side,locked,()=>(a.removals.indexOf(m)+0.5)/a.removals.length)
      if(safe.length&&achieved(nextFor(safe[0]),goals,need))
       push(nextFor(safe[0]),items,safe.length/a.removals.length,g.title)
      else for(const m of safe)
       push(nextFor(m),items,1/a.removals.length,g.title+'（移除 '+(m.text||m.title||m.key)+'）')
     }
    }
   }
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
        const attemptItems=count(i,opposite(f.side))===3?[name]:materials
        const recoverP=1/(old.length+1)
        const label=g.title+'；未中用 '+cleanupItems.join('＋')+(recoverP===1?' 後重試':'（'+(100*recoverP).toFixed(2)+'% 還原，未還原則停損）')
        push(next,attemptItems,p,label,false,recovery,null,null,recoverP)
       }
       else cleanupItems.filter(n=>!priceOf(prices,n)).forEach(n=>missing.add(n))
      }
     }
    }
   }
   if(i.rarity!==2||bone)continue
   for(const ancient of [false,true]){
    if(ancient&&i.level<40)continue
    const items=s=>[...(count(i,opposite(s))===3?[]:[omen(s,'死靈術')]),ribs[+ancient]]
    revealRoute(add(2,true),items(f.side),ribPool(i,f.side,ancient),g,g.title)
    const s=opposite(f.side)
    if(count(i,s)!==2||f.abyss||path.length>=3)continue
    // 卡滿另一側後，指定一個非目標群組作為暫用詞。
    const rows=ribPool(i,s,ancient)
    const blocker=rows.find(r=>!goals.some(t=>allFamilies(i).find(x=>x.key===t.key)?.id===r.f.id))?.f
    if(blocker)revealRoute({...i,mods:[...i.mods,{...blocker,desecrated:true}]},items(s),rows,
     {key:blocker.key,min:-Infinity},'卡位 '+blocker.title)
   }
  }
 }
 const rank=(a,b)=>(a.expected??Infinity)-(b.expected??Infinity)||b.within-a.within||a.total-b.total
 paths.sort(rank)
 return {paths,truncated,missing:[...missing]}
}
