const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
for(const name of ['data','bases','engine','planner','abyss','advanced'])vm.runInThisContext(fs.readFileSync('web/'+name+'.js','utf8'))
initPools()
const header=base=>'稀有度: 稀有\n測試裝備\n'+base+'\n--------\n物品等級: 100\n--------\n'
let checked=0,failures=[]
for(const [slug,entry] of Object.entries(equipmentCatalog)){
 const base=BASES[slug].find(n=>!specialBases.has(n)&&!equipmentCatalog[slug]?.basePools?.[n])
 const item=create(base,100)
 for(const [mode,families] of [['褻瀆',ABYSS[slug]||[]],['鮮血',bloodFamilies(item)]]){
  for(const f of families){
   for(const t of f.tiers){
    const template=catalogTemplates(slug,f,t)[0]||legacyTemplate(t)||(f.blood?t.statText:null)
    if(!template){failures.push([slug,mode,f.id,f.name,'no template']);continue}
    const values=t.fixed?[]:ranges(t).map(([lo,hi])=>Math.min(lo,hi))
    const source=template.replace(/\{(\d+)\}/g,(_,n)=>String(values[+n]))
    const meta='{ '+mode+' '+(f.side==='prefix'?'前綴':'後綴')+'詞綴 (階級: '+t.displayTier+') }'
    const imported=parse(header(base)+meta+'\n'+source)
    if(imported.block||imported.mods[0]?.key!==f.key){
     failures.push([slug,mode,f.id,f.name,source,imported.block,imported.mods[0]?.key])
    }else checked++
   }
  }
 }
 for(const r of entry.essences.filter(r=>r.ranges.length>1&&!r.special)){
  const source=r.template.replace(/\{(\d+)\}/g,(_,n)=>String(r.ranges[+n][0]))
  const meta='{ 工藝 '+(r.side==='prefix'?'前綴':'後綴')+'詞綴 }'
  const imported=parse(header(base)+meta+'\n'+source)
  if(imported.block||imported.mods[0]?.id!==r.family){
   failures.push([slug,'精髓',r.family,r.name,source,imported.block,imported.mods[0]?.key])
  }else checked++
 }
}
console.log('Special tiers verified:',checked,'failures:',failures.length)
if(failures.length)console.log(JSON.stringify(failures.slice(0,35),null,2))
assert.equal(failures.length,0)
