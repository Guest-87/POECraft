'use strict'
// 台服 1.0 瓦爾寶珠。遊戲沒有公布分布，四類各約 25% 為社群估計（2026-12 核對）。
// https://mobalytics.gg/poe-2/guides/vaal-corrupting
// https://conquestcapped.com/guides/path-of-exile-2/corruption/
// 沒有公開比例處一律平均：合法類別平均，類別內平均，品質值也平均。
// 無插槽飾品的第四類有來源說明無效果，也有來源不列入，因此只在其餘類別間平均。
// https://www.switchbladegaming.com/path-of-exile-2/vaal-orb-outcomes/
// https://maxroll.gg/poe2/resources/corruption-outcomes
const corruptionMaxRerolls=3
function corruptionOdds(choices,withOmen=false){
 const legal=choices.filter(c=>!c.reason&&(!withOmen||c.category!=='unchanged'))
 const key=c=>c.category==='quality'?'special':c.category,classes=new Set(legal.map(key))
 return legal.map(c=>({...c,p:1/classes.size/legal.filter(x=>key(x)===key(c)).length}))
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
 const p=Math.min(1,wanted.reduce((n,r)=>n+r.p*value(r),0)),material=withOmen?(vaal==null||omen==null?null:vaal+omen):vaal
 const expected=p>0&&base!=null&&material!=null?(base+material)/p-(salvage||0)*(1-p)/p:null
 return {withOmen,p,attempts:p>0?1/p:null,material,cost:expected}
}
