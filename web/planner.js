function matches(i,g){
 if(g.finish)return matchesFinish(i,g)
 if(g.instill)return instillsOf(i).includes(g.instill)
 if(g.stat)return (itemStat(i,g.stat)??-Infinity)>=g.min-1e-9
 return i.mods.some(m=>!m.forgemark&&m.key===g.key&&m.value>=g.min&&(!g.tier||(m.tier?m.tier<=g.tier:m.tierCandidates?.length&&m.tierCandidates.every(t=>t<=g.tier))))
}
function achieved(i,goals,need){return goals.filter(g=>matches(i,g)).length>=need}
function compareRoutes(start,goals,need,locked,prices,limit,restart,sort,random=Math.random,grade=0,rebuild=0){
 if(!goals.length)throw Error('請先新增目標')
 if(start.block)throw Error(start.block)
 if(!Number.isFinite(limit)||limit<=0)throw Error('請設定正數預算')
 if(achieved(start,goals,need))throw Error('目前已達標，無須消耗通貨')
 const rows=naturalFamilies(start),cap=side=>magicOnly(baseMap[start.base])?1:rareCap(start,side)
 const possible=goals.filter(g=>g.stat||matches(start,g)||rows.find(f=>f.key===g.key)?.tiers.some(t=>
   t.ilvlReq<=start.level&&(!g.tier||t.displayTier<=g.tier)&&ranges(t)[0][1]>=g.min))
 if(possible.length<need)throw Error('物品等級或數值限制使目標無法達成')
 if(need===goals.length){
  const wanted=goals.filter(g=>!g.stat).map(g=>rows.find(f=>f.key===g.key))
  if(new Set(wanted.map(f=>f.id)).size<wanted.length||['prefix','suffix'].some(s=>wanted.filter(f=>f.side===s).length>cap(s)))
   throw Error('目標互斥或超過可用位置')
 }
 const strategies=[
  ['只新增詞綴','依序升級稀有度並補滿空位，未達標就停止。',false,false],
  ['補滿後重抽','補滿詞綴後以混沌石重抽，達標或預算不足就停止。',true,false],
  ['重抽優先','升至稀有後直接使用混沌石，達標或預算不足就停止。',true,true]
 ]
 if(restart&&!locked.length&&rebuild!=null)strategies.push(['換同種基底','補滿未達標就從同等級普通基底重做。',false,false,true])
 const results=[],samples=600

 for(const [name,explain,replace,early,renew] of strategies){
  if(locked.length&&replace)continue
  let hits=0,loss=0,spent=0,capped=0
  const missing=new Set(),use=new Map()
  for(let n=0;n<samples;n++){
   let i=start,cost=0,damaged=false
   for(let step=0;step<36;step++){
    let a
    if(i.rarity===0)a=0
    else if(i.rarity===1){
     if(i.mods.length<2)a=1
     else if(!magicOnly(baseMap[i.base]))a=2
     else if(replace)a=4
     else if(renew){cost+=rebuild;i=create(start.base,start.level);a=0}
     else break
    }
    else if(i.mods.length<totalRareCap(i)&&!(early&&i.mods.length))a=3
    else if(replace)a=5
    else if(renew){cost+=rebuild;i=create(start.base,start.level);a=0}
    else break
    if(!(prices[a]>0)){missing.add(coins[a]);break}
    if(cost+prices[a]>limit+1e-8)break
    let next=i
    if(a===5){
     const removable=i.mods.filter(m=>!m.fractured)
     if(!removable.length)break
     const removed=removable[Math.floor(random()*removable.length)]
     next={...i,mods:i.mods.filter(m=>m!==removed)}
    }
    const choices=a===4?outcomes(next,a,grade):pool(next,a<2?1:rareCap(next),floorFor(a,grade))
    if(!choices.length)break
    i=roll(next,a,choices,random)
    cost+=prices[a]
    use.set(a,(use.get(a)||0)+1)
    if(start.mods.some(m=>!i.mods.includes(m)))damaged=true
    if(achieved(i,goals,need)){hits++;break}
    if(step===35)capped++
   }
   spent+=cost
   if(damaged)loss++
  }
  results.push({name,explain,missing:[...missing],hits,samples,capped,loss:loss/samples,
   cost:spent/samples,perHit:hits?spent/hits:Infinity,use:[...use].map(([a,n])=>[coins[a],n/samples])})
 }
 if(!results.length)throw Error('保留限制下沒有可用的操作')
 return results.sort((a,b)=>Number(!!a.missing.length)-Number(!!b.missing.length)||
  (sort===0?a.perHit-b.perHit:sort===1?a.loss-b.loss:b.hits-a.hits)||b.hits-a.hits)
}
