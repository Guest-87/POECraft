'use strict'
// 同一資料夾視為一名角色，只檢查勾選「裝備中」的書籤。
// 「僅限」以角色計算，超過時相關裝備失效；命定效果需聖賢智慧，或胸甲內狐狸魔偶帶動同件其他魔偶。
// https://conquestcapped.com/guides/path-of-exile-2/runes/ https://ninthskygames.com/en/poe2/guides/poe2-runes-soul-cores-idols-guide
const loadoutCapacity={戒指:2,護符:3,藥劑:2,珠寶:Infinity,其他:Infinity}
const loadoutKind=slot=>slot.kind||globalThis.SOCKETABLES?.items[slot.id]?.kind
function socketLimit(name){
 if(name.startsWith('傳承．'))return {key:'阿德爾的傳承',max:1}
 const line=globalThis.CURRENCY_INFO?.[name]?.properties?.find(text=>/^僅限[:：]/.test(text)),match=line?.match(/^僅限[:：]\s*(\d+)\s*(.*)$/)
 return match?{key:match[2]||name,max:+match[1]}:null
}
// 台服效果文字中跨裝備計數的增幅。頭盔護甲值不在模擬資料內，因此只列出條件。
const loadoutScaling=[
 {match:/裝備的物品中每鑲嵌一個符文，即獲得等同於(\d+)%傷害的額外隨機元素傷害/,count:'runes',text:n=>'獲得等同於 '+n+'% 傷害的額外隨機元素傷害'},
 {match:/你裝備中每鑲嵌一個魔偶即\+(\d+)精魂/,count:'idols',text:n=>'+'+n+' 精魂'},
 {match:/每裝備一件已汙染物品，即增加(\d+)%技能速度/,count:'corrupted',text:n=>'增加 '+n+'% 技能速度'},
 {match:/每裝備一件已汙染物品，即增加(\d+)%精魂/,count:'corrupted',text:n=>'增加 '+n+'% 精魂'},
 {match:/每一裝備的已汙染物品\+(\d+)%混沌抗性/,count:'corrupted',text:n=>'+'+n+'% 混沌抗性'},
 {match:/每一個已裝備的已汙染物品，增加(\d+)%最大生命/,count:'corrupted',text:n=>'增加 '+n+'% 最大生命'},
 {match:/裝備的頭盔(?:上)?每有/,count:null,text:()=>'依頭盔實際護甲值計算，請以遊戲內數值為準'}
]
function loadoutReport(entries,{level=null,maji=false}={}){
 const problems=[],unknown=[],effects=[],bonded=[],sockets=[]
 const bySlot=new Map()
 for(const entry of entries){
  bySlot.set(entry.slot,[...(bySlot.get(entry.slot)||[]),entry])
  const slots=socketSlots(entry.item)
  if(!slots)unknown.push(entry.name+'：插槽內容待確認')
  for(const slot of (slots||[]).filter(s=>s&&!s.id))unknown.push(entry.name+'：無法辨識鑲嵌物「'+(slot.name==='鑲嵌物待確認'?slot.effect.replace(/\n/g,' ／ '):slot.name)+'」')
  for(const socket of (slots||[]).filter(s=>s?.id))sockets.push({entry,socket})
 }
 for(const [slot,list] of bySlot){
  const max=loadoutCapacity[slot]??1
  if(list.length>max)problems.push(slot+'最多裝備 '+max+' 件：'+list.map(e=>e.name).join('、'))
 }
 const limited=new Map()
 for(const row of sockets){
  const limit=socketLimit(row.socket.name)
  if(!limit)continue
  const group=limited.get(limit.key)||{...limit,rows:[]}
  group.rows.push(row);limited.set(limit.key,group)
 }
 for(const {key,max,rows} of limited.values())if(rows.length>max)
  problems.push('「'+key+'」全身僅限 '+max+' 個，目前 '+rows.length+' 個：'+rows.map(r=>r.entry.name+'（'+r.socket.name+'）').join('、')+'。這些裝備會失效。')
 const required=sockets.map(r=>({...r,level:SOCKETABLES.items[r.socket.id]?.level||r.socket.level||1})).sort((a,b)=>b.level-a.level)[0]
 if(required&&level!=null&&required.level>level)problems.push('角色等級 '+level+' 不足，'+required.entry.name+'的'+required.socket.name+'需要等級 '+required.level)
 const counts={
  runes:sockets.filter(r=>/Rune$/.test(loadoutKind(r.socket)||'')).length,
  idols:sockets.filter(r=>loadoutKind(r.socket)==='Idol').length,
  corrupted:entries.filter(e=>e.item.corrupted).length
 }
 for(const {entry,socket} of sockets){
  for(const rule of loadoutScaling){
   const match=(socket.effect||'').match(rule.match)
   if(match)effects.push(entry.name+' · '+socket.name+'：'+rule.text(rule.count?+match[1]*counts[rule.count]:null))
  }
  if(!socket.bonded)continue
  const fox=socket.id!=='Fox_Idol'&&loadoutKind(socket)==='Idol'&&sockets.some(r=>r.entry===entry&&r.socket.name==='狐狸魔偶'&&/其他魔偶會獲得其命定詞綴/.test(r.socket.effect))
  bonded.push({active:maji||fox,text:entry.name+' · '+socket.name+'：'+socket.bonded.replace(/\n/g,' ／ ')})
 }
 return {problems,unknown,effects,bonded,counts,required:required?.level||null}
}
