const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
global.document={addEventListener(){}}
for(const name of ['data','bases','socketables','currency-info','engine','socket-crafting','planner','abyss','advanced','loadout'])vm.runInThisContext(fs.readFileSync('web/'+name+'.js','utf8'))
initPools()
const idOf=name=>Object.keys(SOCKETABLES.items).find(id=>SOCKETABLES.items[id].name===name)
const wear=(slot,slug,names,extra={})=>{
 const item={...create(Object.keys(baseMap).find(b=>baseMap[b]===slug),82),rarity:2,...extra}
 return {name:slot,slot,item:names?withSocketSlots(item,names.map(name=>{const id=idOf(name);assert(SOCKETABLES.pools[slug][id],slug+' '+name);return {id,...SOCKETABLES.items[id],...SOCKETABLES.pools[slug][id]}})):item}
}
const body=wear('胸甲','Body_Armours_str',['阿茲里的活力靈魂核心','低階肉體符文'],{corrupted:true}),gloves=wear('手套','Gloves_str',['潛能湧現']),boots=wear('鞋子','Boots_str',['低階肉體符文'],{corrupted:true})
let r=loadoutReport([body,gloves,boots],{level:60})
assert.deepEqual(r.problems,[]);assert.deepEqual(r.counts,{runes:3,idols:0,corrupted:2});assert.equal(r.required,60)
assert(r.effects.includes('手套 · 潛能湧現：獲得等同於 3% 傷害的額外隨機元素傷害'));assert(r.effects.includes('胸甲 · 阿茲里的活力靈魂核心：增加 2% 最大生命'))
assert.match(loadoutReport([gloves],{level:59}).problems[0],/需要等級 60/)
// 遠古增幅共用一個名額，同名與傳承亦以全身計算。
r=loadoutReport([gloves,wear('鞋子','Boots_str',['雕紋狡詰'])]);assert.equal(r.problems.length,1);assert.match(r.problems[0],/遠古增幅.*手套.*鞋子/)
const legacies=Object.entries(SOCKETABLES.items).filter(([,x])=>x.name.startsWith('傳承．')).map(([id,x])=>({id,name:x.name}))
const pickFor=slug=>legacies.find(x=>SOCKETABLES.pools[slug][x.id]).name
assert.match(loadoutReport([wear('頭部','Helmets_str',[pickFor('Helmets_str')]),wear('鞋子','Boots_str',[pickFor('Boots_str')])]).problems[0],/阿德爾的傳承/)
assert.equal(loadoutReport([body,wear('鞋子','Boots_str',['低階肉體符文'])]).problems.length,0)
// 欄位數量：兩枚戒指合法，三枚超過。
const ring=()=>wear('戒指','Rings',null);assert.equal(loadoutReport([ring(),ring()]).problems.length,0);assert.match(loadoutReport([ring(),ring(),ring()]).problems[0],/戒指最多裝備 2 件/)
// 命定效果：聖賢智慧全部生效，狐狸魔偶只帶動同件胸甲的其他魔偶。
const idol=Object.entries(SOCKETABLES.pools.Body_Armours_str).find(([id,x])=>SOCKETABLES.items[id].kind==='Idol'&&x.bonded&&SOCKETABLES.items[id].name!=='狐狸魔偶'),idolName=SOCKETABLES.items[idol[0]].name
const foxed=[wear('胸甲','Body_Armours_str',['狐狸魔偶',idolName]),wear('頭部','Helmets_str',[Object.keys(SOCKETABLES.pools.Helmets_str).map(id=>({n:SOCKETABLES.items[id].name,k:SOCKETABLES.items[id].kind,b:SOCKETABLES.pools.Helmets_str[id].bonded})).find(x=>x.k==='Idol'&&x.b).n])]
assert.deepEqual(loadoutReport(foxed).bonded.filter(b=>b.active).map(b=>b.text.split('：')[0]),['胸甲 · '+idolName])
assert(loadoutReport(foxed,{maji:true}).bonded.every(b=>b.active))
const unclear=wear('手套','Gloves_str',null);unclear.item.extra=[...unclear.item.extra.filter(t=>!t.startsWith('插槽：')),'插槽：待確認'];unclear.item.sockets=undefined
assert.deepEqual(loadoutReport([unclear]).unknown,['手套：插槽內容待確認'])
console.log('PASS character limits, shared caps, cross-item scaling, bonded activation and unknown sockets')
