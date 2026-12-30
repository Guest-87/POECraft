const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
for(const name of ['data','bases','engine','planner','abyss','advanced','mixed','recovery'])vm.runInThisContext(fs.readFileSync('web/'+name+'.js','utf8'))
initPools()
const i=parse('Rarity: RARE\nAttuned Wand\nItem Level: 80\nImplicits: 0\n+158 to maximum Mana\n35% reduced Attribute Requirements\n+4 to Level of all Cold Spell Skills\n65% increased Mana Regeneration Rate')
assert.equal(i.block,'')
const rows=whittlingOutcomes(i)
assert(rows.length)
assert(rows.every(r=>r.remove===1))
assert(Math.abs(rows.reduce((sum,r)=>sum+r.p,0)-1)<1e-9)
for(let grade=0;grade<3;grade++)assert(whittlingOutcomes(i,grade).every(r=>r.remove===1))
const next=roll(i,5,rows,()=>.5)
assert(next.mods.length===4&&i.mods.filter((_,n)=>n!==1).every(m=>next.mods.includes(m)))
assert(whittlingOutcomes({...i,mods:i.mods.map((m,n)=>n===1?{...m,tier:null}:m)}).length===0)
const fractured={...i,mods:i.mods.map((m,n)=>n===1?{...m,fractured:true}:m)}
assert(whittlingOutcomes(fractured).every(r=>r.remove===0))
console.log('PASS Whittling Omen removes lowest required modifier level; unknown tier and fracture rules')

const family=rows.find(o=>o.f.side==='suffix'&&!i.mods.some(m=>m.key===o.f.key)&&o.f.id!=='LocalAttributeRequirements').f
assert(family)
const goal={key:family.key,id:family.id,title:family.title,tier:0,min:1}
const locked=i.mods.filter((_,n)=>n!==1),prices={'削切之兆':1,'混沌石':1}
const routes=mixedSearch(i,[goal],1,locked,prices,2,null,{stateLimit:100}).paths
assert(routes.some(r=>r.path[0].items.includes('削切之兆')))
const graph=genericRepairGraph(i,[goal],1,prices,100,locked)
assert(graph.states[0].actions.some(a=>a.items.includes('削切之兆')))
console.log('PASS Whittling Omen included in mixed path and contingent policy with locked affixes')
