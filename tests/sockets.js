// 自製基底 0 至 5 個插槽、各格增幅，以及匯入時的實際插槽數。
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
global.document={addEventListener(){}}
for(const n of ['data','bases','socketables','instills','engine','socket-crafting','planner','abyss','advanced','mixed','recovery','corruption','abyss-odds','workshop'])vm.runInThisContext(fs.readFileSync('web/'+n+'.js','utf8'))
initPools();global.locked=[]
const baseOf=slug=>BASES[slug].find(b=>!create(b,82).block),idOf=name=>Object.keys(SOCKETABLES.items).find(id=>SOCKETABLES.items[id].name===name)
// 能開插槽的部位與有增幅資料的部位一致，每個部位都能選到 5 格並填入增幅。
for(const slug of new Set(Object.values(baseMap))){
 const base=BASES[slug][0],can=baseSocketLimit(base)>0
 assert.equal(can,!!SOCKETABLES.pools[slug],slug)
 if(create(baseOf(slug)||base,82).block)continue
 if(!can){assert.throws(()=>customBase(baseOf(slug),82,1,[],[null]),/沒有插槽/);continue}
 const rune=customAugments(baseOf(slug)).find(r=>r.kind==='Rune'&&!r.unique)
 for(let n=0;n<=5;n++){
  const item=customBase(baseOf(slug),82,2,[],Array.from({length:n},(_,k)=>k%2?null:rune.id))
  assert.equal(socketSlots(item).length,n);assert.equal(emptySocketCount(item),Math.floor(n/2))
  assert.deepEqual(socketSlots(JSON.parse(JSON.stringify(item))),socketSlots(item))
 }
 assert.throws(()=>customBase(baseOf(slug),82,2,[],Array(6).fill(null)),/最多 5/)
}
const boots=baseOf('Boots_str'),chrono=idOf('烏特雷的星空')
assert.throws(()=>customBase(boots,82,2,[],['Masterwork_Rune']),/無法鑲嵌/)
assert(!customAugments(baseOf('Gloves_str')).some(r=>r.id==='Cadigans_Epiphany'))
// 職業符文帶來的詞綴只有在鑲嵌後才能選。
const family=customBaseChoices(customBase(boots,82,2,[],[null,chrono])).find(c=>c.family.key==='chronomancy|ChronomancyCooldown'&&c.tier.displayTier===1)
const affix={key:family.family.key,tierNumber:1,values:[30]}
assert.equal(customBase(boots,82,2,[affix],[null,chrono]).mods.length,1)
assert.throws(()=>customBase(boots,82,2,[affix],[null]),/衝突/)
// 已超過巧匠石上限時不能再開，但空格仍可鑲嵌。
const five=customBase(boots,82,2,[],Array(5).fill(null)),choices=socketChoices(five)
assert(choices[0].reason)
const filled=choices.find(c=>c.name==='完美肉體符文').run()
assert.equal(socketSlots(filled).length,5);assert.equal(emptySocketCount(filled),4)
// 匯入：保留實際數量，同名增幅合併成一行時拆回各格，有多種拆法則維持待確認。
const imported=(sockets,...runes)=>parse(['稀有度: 稀有','測試',baseOf('Body_Armours_str'),'--------','物品等級: 82','--------','插槽: '+sockets,'--------',...runes].join('\n'))
assert.equal(socketSlots(imported('S S S S S')).length,5)
const life=SOCKETABLES.pools.Body_Armours_str[idOf('完美肉體符文')],value=+life.effect.match(/\d+/)[0]
const line=n=>life.effect.replace(String(value),String(value*n))+' (rune)'
const triple=imported('S S S',line(3))
assert.deepEqual(socketSlots(triple).map(s=>s?.name),Array(3).fill('完美肉體符文'))
assert.equal(emptySocketCount(imported('S S S S',line(3))),1)
assert.deepEqual(socketSlots(imported('S S',line(1))).map(s=>s?.name),['完美肉體符文',undefined])
console.log('PASS custom sockets, five-slot items and combined rune import')
