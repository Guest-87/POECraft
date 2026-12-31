const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
global.document={addEventListener(){}}
for(const name of ['data','bases','engine','planner','abyss','advanced','mixed','recovery'])vm.runInThisContext(fs.readFileSync('web/'+name+'.js','utf8'))
initPools()
const near=(a,b)=>assert(Math.abs(a-b)<1e-9,a+' ≠ '+b)
const ring={...create('金光戒指',82),rarity:2}
const mod=key=>{const f=naturalFamilies(ring).find(f=>f.id===key),t=f.tiers[0];return {id:f.id,key:f.key,side:f.side,tier:t.displayTier,value:ranges(t)[0][0]}}
const fire={...ring,mods:[mod('FireResistance')]},rows=homogenisingRows(fire,3)
assert(rows.length&&rows.length<outcomes(fire,3).length)
near(rows.reduce((n,r)=>n+r.p,0),1)
const tags=modTags(fire,fire.mods[0])
assert(tags.includes('fire')&&rows.every(r=>r.t.tags.some(t=>tags.includes(t))))
assert(rows.some(r=>r.f.id==='ColdResistance')&&!rows.some(r=>r.f.id==='IncreasedLife'))
// 篩選後相對權重不變
const plain=outcomes(fire,3),pick=id=>[rows,plain].map(list=>list.filter(r=>r.f.id===id).reduce((n,r)=>n+r.p,0))
const [cold,coldPlain]=pick('ColdResistance'),[light,lightPlain]=pick('LightningResistance')
near(cold/light,coldPlain/lightPlain)
assert.equal(homogenisingRows(ring,3).length,0)
assert.equal(homogenisingRows({...fire,mods:[{...fire.mods[0],key:'未知'}]},3).length,0)
assert(homogenisingRows({...fire,rarity:1},2).length)
assert.equal(homogenisingRows(fire,5).length,0)
for(let n=0;n<40;n++)for(const [side,want] of [['prefix',[3,1]],['suffix',[1,3]],[null,null]]){
 const item=applyAlchemy({...ring,rarity:1,mods:[mod('IncreasedLife')]},side)
 assert(item.rarity===2&&item.mods.length===4&&new Set(item.mods.map(m=>m.id)).size===4)
 if(want)assert.deepEqual([count(item,'prefix'),count(item,'suffix')],want)
}
const jewel=applyAlchemy(create('紅寶石',82),'prefix')
assert.deepEqual([count(jewel,'prefix'),count(jewel,'suffix')],[2,2])
const dark=applyAlchemy(create('黑暗戒指',82),'prefix')
assert.deepEqual([count(dark,'prefix'),count(dark,'suffix')],[1,3])
assert.throws(()=>applyAlchemy(ring),/普通或魔法/)
assert.throws(()=>applyAlchemy(create(BASES.Charms[0],82)),/稀有/)
const goal={key:mod('ColdResistance').key,title:'冰冷抗性',tier:0,min:0},prices={'崇高石':1,'均勻喜悅之兆':1}
const routes=mixedSearch(fire,[goal],1,[],prices,3,0,{stateLimit:20}).paths
assert(routes.some(r=>r.path[0].items.includes('均勻喜悅之兆')))
assert(!mixedSearch(fire,[goal],1,[],{'崇高石':1},3,0,{stateLimit:20}).paths.some(r=>r.path.some(s=>s.items.includes('均勻喜悅之兆'))))
const same=genericRepairGraph(fire,[goal],1,prices,30).states[0].actions.find(a=>a.items.includes('均勻喜悅之兆'))
near(same.edges.reduce((n,e)=>n+e[1],0),1)
console.log('PASS homogenising tags, alchemy counts and directional alchemy omens')
