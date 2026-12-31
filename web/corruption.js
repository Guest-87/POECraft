'use strict'
// 台服 1.0 瓦爾寶珠。遊戲沒有公布分布，四類各約 25% 為社群估計（2026-12 核對）。
// https://mobalytics.gg/poe-2/guides/vaal-corrupting
// https://conquestcapped.com/guides/path-of-exile-2/corruption/
// 無插槽飾品的第四類有兩種說法：無效果，或不存在。機率以區間呈現，不挑一種當成事實。
// https://www.switchbladegaming.com/path-of-exile-2/vaal-orb-outcomes/
// https://maxroll.gg/poe2/resources/corruption-outcomes
const corruptionClasses=['unchanged','reroll','enchant','special']
const corruptionClassNames={unchanged:'原有詞綴不變',reroll:'重抽詞綴',enchant:'汙染附魔',special:'插槽／品質／增減詞綴',quality:'品質'}
const corruptionMaxRerolls=3
function qualityShiftChance(from,to){
 // 「±10%、限制在 0～23%」：一種讀法為超出部分停在邊界，另一種為可達品質等機率。
 const shifts=Array.from({length:21},(_,n)=>Math.min(23,Math.max(0,from+n-10)))
 const reachable=new Set(shifts)
 const clamped=shifts.filter(v=>v===to).length/shifts.length,even=reachable.has(to)?1/reachable.size:0
 return [Math.min(clamped,even),Math.max(clamped,even)]
}
function corruptionOdds(choices,withOmen=false,quality=0){
 const legal=choices.filter(c=>!c.reason)
 if(!legal.length)return []
 if(legal.every(c=>c.category==='quality'))return legal.map(c=>{
  const [low,high]=qualityShiftChance(quality,c.amount)
  return {...c,p:1/legal.length,low,high}
 })
 const present=corruptionClasses.filter(k=>(!withOmen||k!=='unchanged')&&legal.some(c=>c.category===k||k==='special'&&c.category==='quality'))
 const total=withOmen?3:4
 // 類別無法生效時，下限視為無變化，上限視為重新分配至其餘類別。
 const classLow=1/total,classHigh=1/present.length
 return legal.map(c=>{
  const key=c.category==='quality'?'special':c.category
  const size=legal.filter(x=>(x.category==='quality'?'special':x.category)===key).length
  const [qLow,qHigh]=c.category==='quality'?qualityShiftChance(quality,c.amount):[1/size,1/size]
  let high=classHigh*qHigh
  if(key==='unchanged')high=classLow*(total-present.length+1)
  return {...c,p:classHigh/size,low:classLow*qLow,high:Math.max(classHigh/size,high)}
 })
}
function discreteChance([lo,hi],minimum){
 const scale=10**Math.max(...[lo,hi].map(v=>(String(v).split('.')[1]||'').length))
 const a=Math.round(Math.min(lo,hi)*scale),b=Math.round(Math.max(lo,hi)*scale)
 return Math.max(0,b-Math.max(a,Math.ceil(minimum*scale-1e-9))+1)/(b-a+1)
}
// 每次嘗試都要一件新的底材；汙染後不能回頭。未達標的裝備可用單件淨售價扣回。
function corruptionPlan(rows,effects,{base=null,vaal=null,omen=null,salvage=0,minimum=null}={},withOmen=false){
 const wanted=rows.filter(r=>effects.has(r.effect))
 const value=r=>Number.isFinite(minimum)&&r.enchant?.ranges.length?discreteChance(r.enchant.ranges[0],minimum):1
 const sum=key=>Math.min(1,wanted.reduce((n,r)=>n+r[key]*value(r),0))
 const low=sum('low'),high=sum('high'),material=withOmen?(vaal==null||omen==null?null:vaal+omen):vaal
 const expected=p=>p>0&&base!=null&&material!=null?(base+material)/p-(salvage||0)*(1-p)/p:null
 return {withOmen,low,high,attempts:[high>0?1/high:null,low>0?1/low:null],material,cost:[expected(high),expected(low)]}
}
