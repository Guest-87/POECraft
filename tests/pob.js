// POB 匯出碼：解碼限制、裝備組合、詞綴辨識與未辨識內容。樣本為自行編寫，格式依 PoE2 版 POB 實際匯出內容。
const fs=require('node:fs'),vm=require('node:vm'),zlib=require('node:zlib'),assert=require('node:assert/strict')
for(const name of ['data','bases','socketables','instills','engine','socket-crafting','planner','abyss','advanced','mixed','corruption','loadout','mod-extra','uniques','implicits','pob'])vm.runInThisContext(fs.readFileSync('web/'+name+'.js','utf8'))
vm.runInThisContext(fs.readFileSync('web/bookmarks.js','utf8').match(/^const equipmentSlots=.*$/m)[0])
initPools()
const xml=fs.readFileSync('tests/fixtures/pob-build.xml','utf8')
const encode=text=>zlib.deflateSync(Buffer.from(text)).toString('base64').replaceAll('+','-').replaceAll('/','_')
;(async()=>{
 assert.equal(await pobDecode(encode(xml)),xml)
 assert.equal(await pobDecode('\n'+encode(xml).replace(/(.{76})/g,'$1\r\n')+' '),xml)
 for(const bad of ['','hello','A'.repeat(200),encode(xml).slice(0,300),'x'.repeat(POB_LIMIT.code+1)])await assert.rejects(pobDecode(bad))
 await assert.rejects(pobDecode(encode('0'.repeat(POB_LIMIT.xml+10))),/過長/)
 assert.throws(()=>pobBuild('<!DOCTYPE a [<!ENTITY b "c">]><PathOfBuilding2/>'))
 assert.throws(()=>pobBuild(xml.slice(0,-40)),/不完整/)
 assert.throws(()=>pobBuild('<PathOfBuilding><Items/></PathOfBuilding>'),/流亡黯道 1/)
 assert.throws(()=>pobBuild('<Other/>'))
 for(const [text,site] of [['https://pobb.in/Ab_c-123','pobbin'],['pobb.in/Ab_c-123/raw','pobbin'],['https://poe2db.tw/tw/pob/Ab_c-123','poe2db'],['https://poe.ninja/poe2/pob/Ab_c-123?x=1','ninja'],['poe.ninja/poe2/pob/raw/Ab_c-123','ninja'],['https://pastebin.com/Ab_c-123','pastebin']])assert.deepEqual(pobLink(text),{site,id:'Ab_c-123'})
 for(const text of ['https://evil.example/pobb.in/abcdef','https://pobb.in.evil.example/abcdef','https://pobb.in/../x','https://poe.ninja/poe1/pob/2e66d',encode(xml)])assert.equal(pobLink(text),null)

 const build=pobBuild(xml),rows=pobEquipment(build),by=name=>rows.find(r=>r.pobSlot===name)
 assert.deepEqual([build.className,build.level,build.active,build.sets.map(s=>s.title)],['刺客',92,'1',['Default','Budget']])
 assert.deepEqual(rows.map(r=>r.pobSlot),['Boots','Weapon 1','Weapon 1 Swap','Ring 1','Belt','Jewel 2',"Prospero's Coin 1"])

 const boots=by('Boots')
 assert.deepEqual([boots.slot,boots.equipped,boots.item.base,boots.item.block,boots.unknown,boots.notes],['鞋子',true,ENGLISH_BASES['Iron Greaves'],'',[],[]])
 assert.deepEqual(boots.item.mods.map(m=>[m.side,m.value,!!m.fractured]),[['prefix',127,false],['suffix',40,false],['suffix',31,true]])
 assert.equal(qualityState(boots.item).amount,20)
 assert.deepEqual(boots.item.sockets.map(s=>s?.id||null),['Greater_Iron_Rune',null])
 assert(outcomes(boots.item,3).length)

 const ring=by('Ring 1')
 assert.deepEqual(ring.unknown,['<img src=x onerror=alert(1)> unknown modifier'])
 assert(ring.item.block&&ring.item.mods.length===2)
 assert.deepEqual(qualityState(ring.item),{amount:20,tag:'cold'})
 assert.deepEqual(ring.item.implicitRolls[0].bounds,[[6,15]])

 const unique=by('Weapon 1')
 assert.equal(unique.item.name,'貝爾蒙德之災')
 assert(unique.item.corrupted&&unique.item.block)
 assert.deepEqual(unique.item.mods.map(m=>m.text),['增加200%物理傷害','Completely unknown line'])
 assert.deepEqual(unique.unknown,['Completely unknown line'])

 const swap=by('Weapon 1 Swap')
 assert.deepEqual([swap.swap,swap.equipped,swap.item.mods.length,swap.item.block],[true,false,2,''])
 assert(by('Belt').error)
 assert.match(by("Prospero's Coin 1").notes[0],/未收錄的基底/)

 const second=pobEquipment(build,'2')
 assert.deepEqual(second.map(r=>[r.pobSlot,r.equipped]),[['Weapon 1 Swap',true],['Ring 2',true],['Jewel 1',true]])
 assert.equal(second[1].item.level,82)
 assert.match(second[1].notes[0],/物品等級/)

 // 複合詞分成多行、順序與詞池不同，仍合併為一條。數值落在多個家族時不猜。
 const slug=Object.keys(POOLS).find(k=>POOLS[k].some(f=>f.tiers[0].englishTemplate?.split('\n').length===2&&f.tiers.every(t=>!t.fixed))),family=POOLS[slug].find(f=>f.tiers[0].englishTemplate?.split('\n').length===2&&f.tiers.every(t=>!t.fixed))
 const english=Object.keys(ENGLISH_BASES).find(n=>baseMap[ENGLISH_BASES[n]]===slug&&!equipmentCatalog[slug]?.basePools?.[ENGLISH_BASES[n]]),tier=family.tiers[0]
 const lines=tier.englishTemplate.replace(/\{(\d+)\}/g,(_,n)=>'('+ranges(tier)[+n].join('-')+')').split('\n').reverse().map(t=>'{tags:a}{range:0}{'+family.side+'}'+t)
 const hybrid=pobItem('Rarity: RARE\nTest\n'+english+'\nItem Level: 100\nImplicits: 0\n'+lines.join('\n'))
 assert.deepEqual([hybrid.item.mods.map(m=>m.key),hybrid.unknown],[[family.key],[]],slug+' '+family.key)

 assert.deepEqual(pobLine('{range:1,0}Adds (1-5) to (10-20) Cold Damage').text,'Adds 5 to 10 Cold Damage')
 assert.equal(pobLine('{range:0.5}(9.1-13) Life Regeneration per second').text,'11.1 Life Regeneration per second')
 assert.equal(pobLine('{range:0}+(-3-3)% to X').text,'-3% to X')
 assert(pobLine('+(1-3) to Y').estimated)
 // 賦予技能被列成 Rune，也算進 Sockets 的數量；真正未收錄的鑲嵌物仍要警告並寫出名稱。
 const worn=(text,slot)=>[{name:'測試',slot,item:pobItem(text).item}],wornOld=(item,slot)=>[{name:'測試',slot,item:repairPobSockets(item)}]
 const shield='Rarity: UNIQUE\nRedblade Banner\nHeraldric Tower Shield\nItem Level: 81\nSockets: S\nRune: Raise Shield\nImplicits: 1\nGrants Skill: Raise Shield'
 const belt='Rarity: UNIQUE\nByrnabas\nWide Belt\nItem Level: 81\nSockets: S\nRune: Storm Caster\nImplicits: 1\nGrants Skill: Level 18 Storm Caster'
 assert.deepEqual(socketSlots(pobItem(shield).item),[]);assert.deepEqual(socketSlots(pobItem(belt).item),[])
 for(const [text,slot] of [[shield,'副手武器／盾牌'],[belt,'腰帶']])assert.deepEqual(loadoutReport(worn(text,slot)).unknown,[])
 const stale=(text,...names)=>withSocketSlots(pobItem(text).item,names.map(name=>({name,effect:'效果待確認'})))
 assert.deepEqual(loadoutReport([...wornOld(stale(shield,'Raise Shield'),'副手武器／盾牌'),...wornOld(stale(belt,'Storm Caster'),'腰帶')]).unknown,[])
 assert.deepEqual(repairPobSockets(stale(shield,'Raise Shield')).sockets,[]);assert.deepEqual(repairPobSockets(stale(belt,'Storm Caster')).sockets,[])
 assert.deepEqual(loadoutReport(wornOld(stale(shield,'Mystery Rune'),'副手武器／盾牌')).unknown,['測試：無法辨識鑲嵌物「Mystery Rune」'])
 const wand=pobItem('Rarity: RARE\nTest Branch\nSiphoning Wand\nItem Level: 82\nSockets: S S S\nRune: Greater Iron Rune\nRune: Power Siphon\nRune: Elemental Discharge\nImplicits: 2\nGrants Skill: Level 20 Power Siphon\nGrants Skill: Level 20 Elemental Discharge\nTrigger Elemental Discharge when you Consume Ignite')
 assert.deepEqual([wand.item.sockets.map(s=>s.id),wand.unknown,wand.item.block],[['Greater_Iron_Rune'],[],''])
 assert.deepEqual([wand.item.mods[0].blood,wand.item.mods[0].side],[true,'suffix']);assert(wand.item.extra.includes('賦予技能：等級 20 元素解放'))
 const torc=pobItem('Rarity: RARE\nTest Torc\nSolar Amulet\nItem Level: 82\nImplicits: 0\n{prefix}{fractured}{custom}20% to Maximum Quality')
 assert.deepEqual([torc.unknown,torc.item.mods[0].fractured,torc.item.mods[0].crafted],[[],true,true])
 // 手套已轉成珠寶插槽：不留增幅插槽，珠寶另列一件；沒有名稱的珠寶以基底為名。
 const inlaid='Rarity: UNIQUE\nBlueflame Bracers\nGoldcast Cuffs\nItem Level: 79\nSockets: S S S\nRune: Cadigan\'s Epiphany\nRune: Emerald\nRune: Frostflame\nImplicits: 2\n{enchant}{rune}Destroys all Augment Sockets on the item to create a Jewel Socket\nGrants Skill: Level 18 Frostflame'
 const jewel='Rarity: RARE\nRARE Ab3dEf7h\nEmerald\nItem Level: 80\nImplicits: 0\n5% increased Projectile Speed'
 const pair=pobEquipment(pobBuild('<PathOfBuilding2><Items activeItemSet="1"><Item id="1">'+inlaid+'</Item><Item id="2">'+jewel+'</Item><ItemSet id="1"><Slot name="Gloves" itemId="1"/><Slot name="Gloves Abyssal Socket 1" itemId="2"/></ItemSet></Items></PathOfBuilding2>'))
 assert.deepEqual(pair.map(r=>[r.slot,r.item.name]),[['手套','藍焰護腕'],['珠寶','綠寶石']])
 assert.deepEqual([pair[0].item.sockets,pair[0].item.jewelSocket,pair[0].item.socketedJewel.base,pair[0].notes],[[],true,'綠寶石',[]])
 assert(!pair[0].item.extra.some(t=>/Destroys|鑲嵌/.test(t)))
 const epiphany={...pobAugment(pair[0].item.base,"Cadigan's Epiphany")},before=withSocketSlots({...pair[0].item,jewelSocket:undefined,socketedJewel:undefined,extra:['Grants Skill: Level 18 Frostflame','鑲嵌效果：Destroys all Augment Sockets on the item to create a Jewel Socket']},[epiphany,...['Emerald','Frostflame'].map(name=>({name,effect:'效果待確認'}))])
 const mended=repairPobSockets(before);assert.deepEqual([mended.jewelSocket,mended.sockets,mended.extra],[true,[],['Grants Skill: Level 18 Frostflame','珠寶插槽：綠寶石']])
 assert.equal(pobTranslate(pobLine('Storm Skills have +1 to Limit')),'風暴技能上限+1')
 const gazeBoots='Rarity: RARE\nVortex League\nSandsworn Sandals\nItem Level: 82\nSockets: S\nRune: Tecrod\'s Gaze\nImplicits: 0'
 assert.equal(pobItem(gazeBoots).item.sockets[0].name,'特克羅德的邪眼');assert.equal(repairPobSockets(stale(gazeBoots,"Tecrod's Gaze")).sockets[0].id,'Tecrods_Gaze')
 assert.equal(loadoutReport(worn(gazeBoots,'鞋子'),{level:59}).problems.length,1)
 assert.equal(pobSkill('Grants Skill: Level 18 Chaos Bolt'),'賦予技能：等級 18 '+IMPLICITS.skills['Chaos Bolt'])
 const charm=pobItem('Rarity: NORMAL\nThawing Charm\nItem Level: 60\nImplicits: 1\nUsed when you become Frozen')
 assert.match(charm.item.extra.join(),/冰凍/)
 assert.equal(pobTranslate(pobLine('Notable Passive Skills in Radius also grant {x}'.replace('{x}','10% increased Attack Speed'))),'範圍內核心天賦也會賦予 增加10%攻擊速度')
 console.log('PASS POB decoding limits, item sets, jewels, sockets, hybrid grouping and unrecognised text')
})().catch(error=>{console.error(error);process.exitCode=1})
