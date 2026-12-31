'use strict'
// 血鍛與熔爐可由使用者指定換掉一條詞綴。多個稀有目標時，補救搜尋仍須在額度內找到這條路。
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
global.document={addEventListener(){}}
for(const name of ['data','bases','socketables','engine','socket-crafting','planner','abyss','advanced','mixed','corruption','goal-craft','step-advice','recovery','repair-search'])
 vm.runInThisContext(fs.readFileSync('web/'+name+'.js','utf8'),{filename:name+'.js'})
initPools()
const quotes=JSON.parse(fs.readFileSync('tests/recovery-prices.json','utf8')).prices
const prices=new Proxy(quotes,{get:(all,name)=>typeof name==='string'&&!(all[name]>0)?300:all[name]})
const base={...create('灰燼長杖',82),rarity:2},natural=naturalFamilies(base)
const mod=(pattern,extra={})=>{const f=natural.find(f=>pattern.test(f.title)),t=f.tiers.find(t=>t.ilvlReq<=82);return {id:f.id,key:f.key,side:f.side,value:ranges(t)[0][0],tier:t.displayTier,groups:f.groups,text:f.title,...extra}}
const suffixes=[/擊殺.*生命/,/魔力回復率/,/擊殺.*魔力/].map(p=>mod(p))
const staff={...base,mods:suffixes},blood=bloodFamilies(staff).find(f=>f.title.includes('元素解放'))
const target={key:blood.key,title:blood.title,side:'suffix',tier:0,min:0}
const prefix=pattern=>{const f=natural.find(f=>pattern.test(f.title));return {key:f.key,title:f.title,side:f.side,tier:3,min:0}}
const search=(item,goals,limit=350)=>{const graph=genericRepairGraph(item,goals,goals.length,prices,150000,[],true);return exploreRepair(graph,goals,{exit:1e4*792,limit})}
// 只有血鍛目標：指定換掉一條後綴，三個候選中一個命中。
const single=search(staff,[target])
assert.deepEqual(single.action.items,['科馬凱的血瓶'])
assert(Math.abs(single.chance-1/3)<1e-9)
assert(/選擇「.+」施加標記/.test(single.action.note)&&single.action.note.includes('永久破裂'))
// 原本這個組合在 1,000 個狀態內找不到任何達標路徑。
const several=search(staff,[target,prefix(/全部法術技能/),prefix(/額外火焰傷害/)])
assert(several.upper!=null&&several.chance>0,'several goals')
// 說明實際原因。
const fractured={...staff,mods:[{...suffixes[0],fractured:true},...suffixes.slice(1)]}
assert.equal(repairBlockReason(staff,[target]),null)
assert.match(repairBlockReason(fractured,[target]),/破裂詞綴.*不能再施加標記/)
assert.match(repairBlockReason({...staff,level:60},[target]),/物品等級 65，這件是 60/)
assert.equal(repairBlockReason(fractured,[target,prefix(/全部法術技能/)],1),null)
const high=natural.find(f=>f.side==='prefix'&&f.tiers.some(t=>t.displayTier===1&&t.ilvlReq>60))
assert.match(repairBlockReason({...staff,level:60},[{key:high.key,title:high.title,side:'prefix',tier:1,min:0}]),/需要物品等級 \d+，這件是 60/)
// 需要讓位時說明可用哪種材料指定換掉。
const advice=keepAdvice(staff,[target])
assert(advice.clear.length===3&&advice.clear.every(row=>row.reason.includes('「科馬凱的血瓶」可以指定換掉這一條，33.33% 換成目標')))
console.log('PASS chosen-modifier crafts in repair search, several rare goals and stated reasons')
