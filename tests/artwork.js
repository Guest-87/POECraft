'use strict'
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
global.document={addEventListener(){}}
for(const file of ['data','bases','engine','planner','abyss','advanced','workshop','artwork'])vm.runInThisContext(fs.readFileSync('web/'+file+'.js','utf8'))
initPools()
const craftNames=[...new Set([...coins,...grades.slice(1).flatMap(g=>coins.filter((_,n)=>n!==4).map(c=>g+c)),'神聖石',...materials,...advancedMaterials,...socketNames,...extraCraftNames])]
for(const name of [...Object.keys(baseMap),...craftNames]){
 assert(ARTWORK[name],name)
 const url=new URL(ARTWORK[name]);assert.equal(url.hostname,'cdn.poe2db.tw');assert.equal(url.protocol,'https:');assert(url.pathname.startsWith('/image/Art/2DItems/'));assert(/\.(webp|png)$/.test(url.pathname))
}
assert.notEqual(ARTWORK['鐵鍛脛甲'],ARTWORK['鏽蝕巨盔'])
assert.notEqual(ARTWORK['紅寶石'],ARTWORK['時迭紅寶石'])
assert.notEqual(ARTWORK['保存良好的肋骨'],ARTWORK['保存良好的顱骨'])
console.log('PASS artwork references:',Object.keys(baseMap).length,'bases,',craftNames.length,'materials,',new Set(Object.values(ARTWORK)).size,'distinct images')

if(fs.existsSync('web/artwork-cache/index.js')){
 vm.runInThisContext(fs.readFileSync('web/artwork-cache/index.js','utf8'))
 for(const url of new Set(Object.values(ARTWORK))){const file=LOCAL_ARTWORK[url];assert(file?.startsWith('artwork-cache/'),url);const bytes=fs.readFileSync('web/'+file);assert(bytes.length>32);assert(/\.(?:webp|png)$/.test(file));if(file.endsWith('.webp'))assert.equal(bytes.toString('ascii',8,12),'WEBP');else assert(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))}
 console.log('PASS offline artwork cache:',Object.keys(LOCAL_ARTWORK).length,'images')
}
