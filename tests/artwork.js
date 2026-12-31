'use strict'
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
global.document={addEventListener(){}}
for(const file of ['data','bases','socketables','engine','planner','abyss','advanced','corruption','workshop','artwork','currency-info'])vm.runInThisContext(fs.readFileSync('web/'+file+'.js','utf8'))
initPools()
const craftNames=[...new Set([...coins,...grades.slice(1).flatMap(g=>coins.filter((_,n)=>n!==4).map(c=>g+c)),'神聖石',...materials,...advancedMaterials,...socketNames,...extraCraftNames])]
const specifiedOmens=['左旋提升之兆','右旋提升之兆','催化喜悅之兆','削切之兆','左旋抺除之兆','右旋抺除之兆','左旋廢止之兆','右旋廢止之兆','左旋結晶之兆','右旋結晶之兆','大幅提升之兆','祝福之兆','聖化之兆']
const specifiedAbyss=[...['顎骨','肋骨','鎖骨'].flatMap(b=>['破碎的','保存良好的','古老的'].map(p=>p+b)),'保存良好的顱骨','保存良好的脊椎','畸變的鎖骨','深淵迴響之兆','領主之兆','諸侯之兆','黑血者之兆','腐敗之兆','光明之兆','左旋死靈術之兆','右旋死靈術之兆']
assert.equal(specifiedOmens.length,13)
assert.equal(specifiedAbyss.length,20)
for(const name of [...specifiedOmens,...specifiedAbyss])assert(craftNames.includes(name),name)
for(const name of [...Object.keys(baseMap),...craftNames]){
 assert(ARTWORK[name],name)
 const url=new URL(ARTWORK[name]);assert.equal(url.hostname,'cdn.poe2db.tw');assert.equal(url.protocol,'https:');assert(url.pathname.startsWith('/image/Art/2DItems/'));assert(/\.(webp|png)$/.test(url.pathname))
}
for(const name of craftNames){
 const card=CURRENCY_INFO[name]
 assert(card?.properties?.length&&card.effects?.length,name+' currency description')
}
assert(CURRENCY_INFO['永恆金錠'].properties.some(p=>p.includes('50')))
assert(CURRENCY_INFO['永恆金錠'].effects.join(' ').includes('完美熔爐標記'))
assert(CURRENCY_INFO['低階冰川符文'].effects.some(p=>p.includes('冰冷抗性')))
console.log('PASS offline currency descriptions:',craftNames.length)
assert.notEqual(ARTWORK['鐵鍛脛甲'],ARTWORK['鏽蝕巨盔'])
assert.notEqual(ARTWORK['紅寶石'],ARTWORK['時迭紅寶石'])
assert.notEqual(ARTWORK['保存良好的肋骨'],ARTWORK['保存良好的顱骨'])
console.log('PASS artwork references:',Object.keys(baseMap).length,'bases,',craftNames.length,'materials,',new Set(Object.values(ARTWORK)).size,'distinct images')

if(fs.existsSync('web/artwork-cache/index.js')){
 vm.runInThisContext(fs.readFileSync('web/artwork-cache/index.js','utf8'))
 for(const url of new Set(Object.values(ARTWORK))){const file=LOCAL_ARTWORK[url];assert(file?.startsWith('artwork-cache/'),url);const bytes=fs.readFileSync('web/'+file);assert(bytes.length>32);assert(/\.(?:webp|png)$/.test(file));if(file.endsWith('.webp'))assert.equal(bytes.toString('ascii',8,12),'WEBP');else assert(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))}
 console.log('PASS offline artwork cache:',Object.keys(LOCAL_ARTWORK).length,'images')
}
