'use strict'
// 遊戲未公布下列機率。預設值只是暫估，可在預覽區改成自己的實測值，計算會使用同一組假設。
// 不朽恨意：官方只說明摧毀機率隨次數上升。畸變的鎖骨：只說明有機率出現異界詞綴。腐敗之兆：最多六條。
// https://poe2db.tw/tw/Undying_Hate https://poe2db.tw/tw/Desecrated_Modifiers
const abyssAssumptions={destroy:[.5,.5,.5,.5],otherworldly:.5,putrefactionCount:null}
function historicPlan(done,wanted,rates=abyssAssumptions.destroy,{jewel=null,cranium=null}={}){
 let alive=1,hit=0,used=0,destroyed=0
 const size=historicPool.length
 for(let k=done;k<4&&alive>0;k++){
  used+=alive
  destroyed+=alive*rates[k]
  alive*=1-rates[k]
  const chance=Math.min(1,wanted/(size-k))
  hit+=alive*chance
  alive*=1-chance
 }
 return {p:hit,destroyed,exhausted:alive,used,expected:hit>0&&jewel!=null&&cranium!=null?(jewel+used*cranium)/hit:null}
}
// 每條未揭露詞綴以三選一揭露，優先選取目標。一次模擬可得到所有條數的條件命中率。
function putrefactionOdds(i,goals,need,samples=600,rng=Math.random){
 const counts=putrefactionLimit(i),hits=Array(counts).fill(0)
 const families=allFamilies(i),goalIds=new Set(goals.map(g=>families.find(f=>f.key===g.key)?.id))
 for(let n=0;n<samples;n++){
  let next={...i,mods:keptMods(i)}
  for(let k=0;k<counts;k++){
   const offers=putrefactionOffers(next,rng)
   if(!offers.length)break
   const pick=offers.find(m=>goals.some(g=>matches({mods:[m]},g)))||offers.find(m=>!goalIds.has(m.id))||offers[0]
   next={...next,mods:[...next.mods,pick]}
   if(achieved(next,goals,need)){for(let c=k;c<counts;c++)hits[c]++;break}
  }
 }
 return hits.map((h,k)=>({count:k+1,p:h/samples,error:1.96*Math.sqrt(h/samples*(1-h/samples)/samples)}))
}
