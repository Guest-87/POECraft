// 詞綴查詢的資料：部位、階級、來源、標籤與傳奇詞綴。
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
global.document={addEventListener(){}}
for(const name of ['live-search','data','bases','socketables','instills','engine','socket-crafting','planner','abyss','advanced','mixed','step-advice','recovery','corruption','abyss-odds','workshop','mod-index','uniques'])vm.runInThisContext(fs.readFileSync('web/'+name+'.js','utf8'))
initPools()
const mods=ordinaryMods(),uniques=uniqueMods(),find=(list,title)=>list.find(mod=>mod.title===title)
const cold=find(mods,'+#%冰冷抗性'),normal=cold.blocks.find(b=>b.source==='normal')
assert.deepEqual(cold.tags,['resistance','cold','elemental']);assert.equal(normal.side,'suffix')
assert.deepEqual(normal.tiers[0],{tier:1,level:82,ranges:[[41,45]]});assert(normal.slugs.includes('Rings')&&!normal.slugs.includes('Wands'))
assert(cold.blocks.some(b=>b.source==='essence')&&cold.blocks.some(b=>b.side==='enchant'))
// 原始資料的每一階都查得到。
const seen=new Set(mods.flatMap(mod=>mod.blocks.flatMap(b=>b.slugs.flatMap(slug=>b.tiers.map(t=>[mod.title,b.source,b.side,slug,t.level,JSON.stringify(t.ranges)].join('|'))))))
for(const [slug,entry] of Object.entries(EQUIPMENT))if(!/^Waystones/.test(slug))for(const source of ['normal','abyss','blood','otherworldly'])for(const f of entry[source])for(const t of f.tiers)
 assert(seen.has([modTitle(f.name),source,f.side,slug,t.ilvlReq,JSON.stringify(t.fixed?[]:ranges(t))].join('|')),slug+' '+f.name)
assert(mods.some(mod=>mod.blocks.some(b=>b.source==='rune'&&b.via)))
for(const mod of [...mods,...uniques]){assert(mod.tags.length&&mod.tags.every(tag=>MOD_TAG_NAMES[tag]),mod.title);assert(!/\{\d+\}|local jewel/.test(mod.title),mod.title)}
assert.equal(new Set(mods.map(m=>m.id)).size,mods.length);assert.equal(new Set(uniques.map(m=>m.id)).size,uniques.length)
console.log('PASS '+mods.length+' ordinary modifiers with slots, tiers and sources')
const glacial=find(uniques,'高階冰川親和')
assert.equal(glacial.items[0].item.name,'蒼白君主的號令');assert.deepEqual(glacial.tags,['cold']);assert.equal(glacial.lines.length,7)
for(const text of ['高級冰川親和','高階冰川親和','greater glacial'])assert(searchMatches(modSearchText(glacial.title+'\n'+glacial.english),searchTerms(text)),text)
const belt=find(uniques,'+#%冰冷抗性').items.find(row=>row.item.english==="Meginord's Girdle")
assert.equal(belt.item.part,'腰帶');assert.equal(belt.text,'+(30～45)%冰冷抗性')
// 每件傳奇的每條詞綴都能從查詢結果找回。
const rows=uniques.filter(mod=>!mod.lines).reduce((n,mod)=>n+mod.items.length,0)
assert.equal(rows,UNIQUES.items.reduce((n,item)=>n+item.mods.length,0))
assert(UNIQUES.items.length>500&&UNIQUES.items.every(item=>item.name&&item.part&&item.base))
console.log('PASS '+uniques.length+' unique modifiers on '+UNIQUES.items.length+' uniques')
