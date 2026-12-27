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
  function push(next,items,p,label,empirical=false){
   if(!(p>0))return
   const absent=items.filter(n=>!priceOf(prices,n))
   if(absent.length){absent.forEach(n=>missing.add(n));return}
   const cost=items.reduce((s,n)=>s+priceOf(prices,n),0)
   if(queue.length+paths.length>=800){truncated=true;return}
   if(path.reduce((n,x)=>n+x.cost,0)+cost<=budget+1e-9)
    queue.push({i:next,path:[...path,{cost,p,empirical,title:items.join('＋')+' '+label}]})
  }
  const bone=i.mods.find(m=>m.desecrated)
  if(bone&&!locked.includes(bone)&&!goals.some(g=>matches({mods:[bone]},g)))
   push({...i,mods:i.mods.filter(m=>m!==bone)},cleanup,1,'移除卡詞')
  for(const g of goals){
   const f=allFamilies(i).find(x=>x.key===g.key)
   if(!f)continue
   if(matches(i,g)){
    const target=i.mods.find(m=>m.key===g.key),a=fractureAnalysis(i,target)
    if(a.legal&&a.p)push({...i,mods:i.mods.map(m=>m===target?{...m,fractured:true}:m)},['破裂石'],a.p,'鎖定'+g.title)
    continue
   }
   // 混沌石各移除結果具有不同詞池，只在本步可完成時合併。
   if(!f.abyss&&i.rarity===2&&!bone&&!removableMods(i).some(m=>locked.includes(m))&&
      goals.filter(t=>matches(i,t)).length===need-1){
    for(let k=0;k<grades.length;k++){
     const name=grades[k]+coins[5]
     if(!priceOf(prices,name)){missing.add(name);continue}
     const rows=outcomes(i,5,k).filter(o=>o.f.key===g.key&&!goals.some(t=>matches({mods:[i.mods[o.remove]]},t)))
     const p=targetChance(rows,g)
     if(p>0){
      const mods=i.mods.filter((_,n)=>n!==rows[0].remove)
      mods.push({id:f.id,key:f.key,side:f.side,value:g.min,tier:g.tier})
      push({...i,mods},[name],p,g.title)
     }
    }
   }
   const existing=i.mods.find(m=>m.id===f.id)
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
      const next=add(2)
      // 僅最後一步可合併不同的移除結果。
      if(safe.length&&achieved(next,goals,need)){
       next.mods=next.mods.filter(m=>m!==safe[0])
       push(next,items,safe.length/a.removals.length,g.title)
      }
     }
    }
   }
   if(!f.abyss)for(const a of actions(i).filter(a=>a<=3)){
    for(let k=0;k<grades.length;k++){
     const name=grades[k]+coins[a],rows=outcomes(i,a,k),next=add(a===0?1:a===2?2:i.rarity)
     push(next,[name],targetChance(rows,g),g.title)
     if(a===3)push(next,[omen(f.side,'提升'),name],targetChance(directed(i,k,f.side),g),g.title)
    }
   }
   if(i.rarity!==2||bone)continue
   for(const ancient of [false,true]){
    if(ancient&&i.level<40)continue
    const items=s=>[...(count(i,opposite(s))===3?[]:[omen(s,'死靈術')]),ribs[+ancient]]
    push(add(2,true),items(f.side),revealChance(ribPool(i,f.side,ancient),g),g.title,true)
    const s=opposite(f.side)
    if(count(i,s)!==2||f.abyss||path.length>=3)continue
    // 卡滿另一側後，指定一個非目標群組作為暫用詞。
    const rows=ribPool(i,s,ancient)
    const blocker=rows.find(r=>!goals.some(t=>allFamilies(i).find(x=>x.key===t.key)?.id===r.f.id))?.f
    if(blocker)push({...i,mods:[...i.mods,{...blocker,desecrated:true}]},items(s),
     revealChance(rows,{key:blocker.key,min:-Infinity}),'卡位 '+blocker.title,true)
   }
  }
 }
 const rank=(a,b)=>(a.expected??Infinity)-(b.expected??Infinity)||b.within-a.within||a.total-b.total
 paths.sort(rank)
 return {paths,truncated,missing:[...missing]}
}
