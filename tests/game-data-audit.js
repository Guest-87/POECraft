// 2026-12-31 以編年史、台服交易資料與第二份遊戲資料核對後的更正，見 docs/工藝權重稽核.md。
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
global.document={addEventListener(){}}
for(const name of ['data','bases','socketables','instills','engine','socket-crafting','planner','abyss','advanced','mixed','recovery'])vm.runInThisContext(fs.readFileSync('web/'+name+'.js','utf8'))
initPools()
const near=(a,b)=>assert(Math.abs(a-b)<1e-9,a+' ≠ '+b),sum=rows=>rows.reduce((n,r)=>n+r.p,0)
const baseOf=slug=>BASES[slug].find(b=>!create(b,82).block)
const rare=(slug,mods=[])=>({...create(baseOf(slug),82),rarity:2,mods})
const placed=(item,test)=>{const f=allFamilies(item).find(test),t=f.tiers[0],values=ranges(t).map(b=>b[1]);return {id:f.id,key:f.key,side:f.side,tier:t.displayTier,value:values[0]??0,values,text:f.title}}
const read=(slug,meta,line)=>parse('稀有度: 稀有\n'+baseOf(slug)+'\n--------\n物品等級: 82\n--------\n{ '+meta+' }\n'+line)

// 畫面文字不得殘留來源的內部標記。
for(const [slug,entry] of Object.entries(EQUIPMENT))for(const kind of ['normal','abyss','blood','liquids','corruptions','essences','otherworldly'])for(const f of entry[kind]||[])for(const row of [f,...f.tiers||[]])
 for(const field of ['localizedTitle','template','statText','text','englishTemplate'])assert(!/\[\w+\||local jewel effect|Mage's Legacy|賦予技能：$/.test(row[field]||''),slug+' '+row[field])
assert(!/\[\w+\||local maximum mods|display additional socketable/.test(JSON.stringify(SOCKETABLES)))

// 沒有互斥群組的三種詞綴可抽選，也能由台服文字匯入。
const evasion='閃避值的{0}%也會賦予元素傷害減免',recoup='承受的元素傷害的{0}%補償為生命',impale='+{0}你可以在目標身上施加的最大穿刺數量'
const having=(kind,name)=>Object.keys(EQUIPMENT).filter(s=>EQUIPMENT[s][kind]?.some(f=>f.name===name)).map(s=>s.replace('Body_Armours_','')).sort()
assert.deepEqual(having('blood',evasion),['Grasping_Mail','dex','dex_int','str_dex','str_dex_int'])
assert.deepEqual(having('blood',recoup),['Grasping_Mail','dex_int','int','str_dex_int','str_int'])
assert.deepEqual(having('abyss',impale),['Daggers','Traps'])
assert(ribPool(rare('Daggers'),'suffix').some(r=>r.f.name===impale))
for(const [slug,meta,line,name] of [
 ['Body_Armours_dex','後綴詞綴 "鮮血之"','閃避值的12%也會賦予元素傷害減免',evasion],
 ['Body_Armours_int','後綴詞綴 "鮮血之"','承受的元素傷害的18%補償為生命',recoup],
 ['Daggers','褻瀆後綴詞綴','+25你可以在目標身上施加的最大穿刺數量',impale]]){
 const item=read(slug,meta,line);assert.equal(item.block,'',line+item.block);assert.equal(item.mods.length,1);assert(item.mods[0].key?.endsWith(name),line)
}

// 腰帶遺產分成十四種，總權重不變，各自可匯入。
const legacies=EQUIPMENT.Belts.blood.filter(f=>f.id==='MagesLegacy')
assert.equal(legacies.length,14);near(legacies.reduce((n,f)=>n+f.tiers[0].weight,0),1)
const legacy=read('Belts','後綴詞綴 "鮮血之"','紫晶之遺');assert.equal(legacy.block,'');assert(legacy.mods[0].key.endsWith('紫晶之遺'))
assert(EQUIPMENT.Amulets.blood.some(f=>f.name==='賦予技能：咒符之力'))

// 遊戲內的深淵印記文字比編年史多「帶有」，兩種寫法都要認得。
for(const line of ['帶有深淵領主印記','深淵領主印記','Bears the Mark of the Abyssal Lord']){const item=read('Rings','工藝後綴詞綴',line);assert.equal(item.block,'',line);assert.equal(item.mods[0].abyssMark,true)}

// 複合詞綴同時佔用兩個群組，兩個方向都互斥。
const ring=rare('Rings'),both=placed(ring,f=>f.abyss&&f.name==='+{0}點力量與敏捷')
const natural=(item,id)=>pool(item,3).filter(r=>r.f.id===id).length
assert(natural(ring,'Strength')&&natural(ring,'Dexterity')&&natural(ring,'Intelligence'))
const taken={...ring,mods:[{...both,desecrated:true}]}
assert.equal(natural(taken,'Strength'),0);assert.equal(natural(taken,'Dexterity'),0);assert(natural(taken,'Intelligence'))
near(sum(pool(taken,3)),1)
const agile={...ring,mods:[placed(ring,f=>f.id==='Dexterity'&&!f.abyss)]},names=ribPool(agile,'suffix').map(r=>r.f.name)
assert(!names.includes('+{0}點力量與敏捷')&&!names.includes('+{0}點敏捷與智慧')&&names.includes('+{0}點力量與智慧'))
const boots=rare('Boots_dex'),shoe={...boots,mods:[{...placed(boots,f=>f.abyss&&f.name==='Strength and Dexterity'),desecrated:true}]}
assert.equal(natural(shoe,'Dexterity'),0);assert(natural(boots,'Dexterity'))
for(const [slug,entry] of Object.entries(EQUIPMENT))for(const f of entry.abyss||[])if(/^\+\{0\}點..與..$/.test(f.name))assert.equal(f.groups?.length,2,slug+f.name)

// 靈魂增幅的三種百分比上限為 15，另三條射手詞綴採台服交易文字。
for(const id of ['SoulLife','SoulMana','SoulSpirit'])assert.deepEqual(soulFamilies.find(f=>f.key.endsWith('|'+id)).tiers[0].valueRange,[[1,15]])
console.log('PASS game data audit: missing modifiers, legacies, paired groups and text')
