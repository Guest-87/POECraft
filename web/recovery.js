'use strict'
// A round ends in success (-2) or replacement (-1). Only ordinary, unlocked starting bases.
function repairGraph(start,goals,prices){
 const families=allFamilies(start)
 const wanted=goals.map(g=>({g,f:families.find(f=>f.key===g.key)}))
 const blood=wanted.find(x=>x.f?.blood)
 const targets=wanted.filter(x=>x.f&&!x.f.abyss&&!x.f.essenceOnly)
 if(start.block||start.rarity!==0||start.mods.length||rareCap(start)!==3||start.level<65||!blood||targets.length!==2||
    goals.length!==3||targets[0].f.id===targets[1].f.id)return null
 const states=[],seen=new Map(),missing=new Set(),cache=new Map()
 let truncated=false
 const key=m=>m.id+(m.hit?'✓':'')+(m.crafted?'*':'')+(m.desecrated?'~':'')
 const ids=mods=>mods.map(key).sort().join(',')
 const suffix=m=>m.side==='suffix',suffixLimit=Math.max(2,targets.filter(x=>x.f.side==='suffix').length+1)
 function intern(rarity,mods){
  if(mods.filter(suffix).length>suffixLimit||mods.length>3&&mods.filter(m=>m.hit).length<2)return -1
  const id=rarity+':'+ids(mods)
  if(!seen.has(id)){
   if(states.length>=15000){truncated=true;return -1}
   seen.set(id,states.length)
   states.push({item:{...start,rarity,mods},actions:[],label:rarities[rarity]+' · '+(mods.map(m=>m.text).join('、')||'空白')})
  }
  return seen.get(id)
 }
 intern(0,[])
 function rolls(i,a,grade,side){
  const tag=[ids(i.mods),a,grade,side].join('/')
  if(cache.has(tag))return cache.get(tag)
  const eligible=pool(i,a<2?1:3,floorFor(a,grade))
  const rows=side?normalize(eligible.filter(r=>r.f.side===side)):eligible
  const result=new Map()
  for(const {f,t,p} of rows){
   const goal=targets.find(x=>x.f.key===f.key)?.g
   const chance=goal?targetChance([{f,t,p:1}],goal):0
   for(const hit of [false,true]){
    const prob=p*(hit?chance:1-chance)
    if(!prob)continue
    const m={id:f.id,key:f.key,side:f.side,hit,text:f.title+(goal?hit?'達標':'未達標':'')}
    const old=result.get(key(m))
    if(old)old.p+=prob
    else result.set(key(m),{m,p:prob})
   }
  }
  const out=[...result.values()]
  cache.set(tag,out)
  return out
 }
 for(const state of states){
  const i=state.item,mods=i.mods,good=mods.filter(m=>m.hit).length
  function offer(items,build){
   const absent=items.filter(n=>!priceOf(prices,n))
   if(absent.length){absent.forEach(n=>missing.add(n));return}
   const edges=new Map()
   build((to,p)=>{if(p>0)edges.set(to,(edges.get(to)||0)+p)})
   if(!edges.size)return
   if(Math.abs([...edges.values()].reduce((a,b)=>a+b,0)-1)>1e-7)throw Error('補救分支機率異常')
   state.actions.push({items,cost:items.reduce((v,n)=>v+priceOf(prices,n),0),edges:[...edges]})
  }
  const temp=mods.find(m=>suffix(m)&&!m.hit&&!m.crafted&&!m.desecrated)
  if(i.rarity===2&&good===2&&temp){
   for(const mark of bloodMarks(i,temp,blood.f)){
    const next=forgePreparation(i,[mark])
    if(next)offer([forgeMaterial(i,mark)],add=>{
     const p=targetChance(forgePool(next,mark),blood.g)
     add(-2,p);add(-1,1-p)
    })
   }
   continue
  }
  if(i.rarity===2&&good===1&&temp&&supportsReveal(i)){
   const target=targets.find(x=>!mods.some(m=>m.hit&&m.id===x.f.id)),side=target.f.side
   if(count(i,side)<rareCap(i)&&!mods.some(m=>m.id===target.f.id))for(const ancient of [false,true]){
    const items=[...(count(i,opposite(side))===rareCap(i)?[]:[omen(side,'死靈術')]),boneFor(i,ancient)]
    offer(items,add=>{
     const p=revealChance(ribPool(i,side,ancient),target.g)
     const m={...target.f,hit:true,desecrated:true,text:target.f.title+'達標'}
     add(intern(2,[...mods,m]),p);add(-1,1-p)
    })
   }
  }
  for(const a of actions(i).filter(a=>a<=3)){
   for(const side of a<2?[null]:[null,'prefix','suffix'])for(let grade=0;grade<3;grade++){
    const items=[...(side?[omen(side,a===2?'加冕':'提升')]:[]),grades[grade]+coins[a]]
    offer(items,add=>{
     for(const {m,p} of rolls(i,a,grade,side))add(intern(a<2?1:2,[...mods,m]),p)
    })
   }
  }
  // Only guaranteed threshold hits. A crafted affix does not grant a natural tier.
  if(i.rarity>0&&!mods.some(m=>m.crafted))for(const {f,g} of targets){
   if(g.tier||mods.some(m=>m.id===f.id))continue
   for(const rule of essenceRulesFor(i).filter(r=>r.family===f.id&&essenceFamily(i,r)?.key===f.key&&r.range[0]>=g.min)){
    for(const side of rule.mode==='upgrade'?[null]:[null,'prefix','suffix']){
     const analysis=essenceAnalysis(i,rule.id,side)
     if(!analysis.legal)continue
     const items=side?[crystalOmens[side],rule.name]:[rule.name]
     offer(items,add=>{
      const options=analysis.removals.length?analysis.removals:[null]
      for(const old of options){
       const m={id:f.id,key:f.key,hit:true,side:f.side,crafted:true,text:f.title+'達標（精髓）'}
       add(intern(2,[...mods.filter(x=>x!==old),m]),1/options.length)
      }
     })
    }
   }
  }
  if(i.rarity===0||mods.length<2)continue
  for(const side of [null,'prefix','suffix']){
   const remove=removableMods(i,side)
   if(!remove.length)continue
   offer(side?[omen(side,'廢止'),'無效石']:['無效石'],add=>{
    for(const m of remove)add(intern(i.rarity,mods.filter(x=>x!==m)),1/remove.length)
   })
   if(i.rarity!==2)continue
   for(let grade=0;grade<3;grade++){
    offer([...(side?[omen(side,'抺除')]:[]),grades[grade]+coins[5]],add=>{
     for(const old of remove){
      const reduced={...i,mods:mods.filter(x=>x!==old)}
      for(const {m,p} of rolls(reduced,3,grade,null))add(intern(2,[...reduced.mods,m]),p/remove.length)
     }
    })
   }
  }
 }
 return {states,missing:[...missing],truncated}
}

// Minimize (round expense + replacement fee) / success probability.
// The initial base is already owned. A penalty only ranks lower-effort alternatives.
function solveRepair(graph,fee,penalty=0,horizon=7){
 if(!graph||!Number.isFinite(fee)||fee<0||!Number.isFinite(penalty)||penalty<0)return null
 const {states}=graph,n=states.length
 const layers=Array.from({length:horizon+1},()=>new Array(n))
 function optimize(value){
  for(let h=1;h<=horizon;h++){
   for(let s=0;s<n;s++){
    let best=null,score=s===0?Infinity:0
    for(const a of states[s].actions){
     let cost=a.cost,p=0
     for(const [to,w] of a.edges){
      if(to===-2)p+=w
      const child=to>=0&&layers[h-1][to]
      if(child){cost+=w*child.cost;p+=w*child.p}
     }
     const v=cost-value*p
     if(v<score){best={a,p,cost};score=v}
    }
    layers[h][s]=best
   }
  }
  return layers[horizon][0]
 }
 let value=1,root,converged=false
 for(let k=0;k<50;k++){
  root=optimize(value)
  if(!root?.p){value*=10;continue}
  const v=(root.cost+fee+penalty)/root.p
  if(Math.abs(v-value)<1e-9*Math.max(v,1)){converged=true;break}
  value=v
 }
 if(!converged)return null
 const usage=new Map(),flow=[]
 let mass=new Map([[0,1/root.p]]),operations=0,recovered=0
 for(let h=horizon;h>0;h--){
  const next=new Map()
  for(const [s,visits] of mass){
   const choice=layers[h][s]
   if(!choice)continue
   const {a}=choice
   flow.push({s,h,visits,a})
   operations+=visits
   if(a.items.some(n=>/無效石|混沌石/.test(n)))recovered+=visits
   for(const name of a.items)usage.set(name,(usage.get(name)||0)+visits)
   for(const [to,p] of a.edges)if(to>=0)next.set(to,(next.get(to)||0)+p*visits)
  }
  mass=next
 }
 const swaps=(1-root.p)/root.p
 return {fee,penalty,swaps,operations,recovered,usage:[...usage],flow,layers,horizon,p:root.p,expected:root.cost/root.p+fee*swaps}
}
