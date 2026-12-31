'use strict'
const fs=require('node:fs')
const vm=require('node:vm')
const path=require('node:path')
const root=path.resolve(__dirname,'..')
for(const file of ['data','bases','engine']){
 const fullPath=path.join(root,'web',file+'.js')
 vm.runInThisContext(fs.readFileSync(fullPath,'utf8'),{filename:fullPath})
}
initPools()
for(const [slug,entry] of Object.entries(equipmentCatalog)){
 const model=entry.weightModel
 const tiers=entry.normal.flatMap(family=>family.tiers)
 const weights=tiers.map(tier=>tier.weight)
 if(weights.some(weight=>!Number.isFinite(weight)||weight<0))throw Error(slug+'：詞綴權重格式不正確')
 const overrideProblems=Object.entries(entry.baseWeights||{}).filter(([,baseWeights])=>
  baseWeights.length!==tiers.length||baseWeights.some(weight=>!Number.isFinite(weight)||weight<0))
 if(overrideProblems.length)throw Error(slug+'：基底權重長度或數值不正確')
 const unresolved=Object.entries({...entry.bases,...entry.specialBases}).map(([base])=>({
  base,status:weightModelStatus({base})
 })).filter(row=>row.status!=='calibrated')
 if(model?.status==='calibrated'&&!unresolved.length)continue
 const totals=tiers.reduce((counts,tier)=>{
  if(tier.weight<=1)counts.placeholder++
  return counts
 },{placeholder:0})
 const report={slug,version:model?.version??null,status:model?.status??'fallback',
  matched:model?.matched??null,tiers:tiers.length,weightsAtMostOne:totals.placeholder,unresolved}
 console.log(JSON.stringify(report))
}
