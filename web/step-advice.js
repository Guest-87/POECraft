'use strict'
// 卡詞說明：哪些非目標詞先留著比較有利、擋掉了什麼，以及哪些佔住了目標需要的位置。
// 與路線規劃使用同一套抽選機率，只用來說明，不會改變搜尋結果。
const nextExaltChance=(item,g)=>targetChance(directed(item,0),g)
function keepAdvice(item,goals,need=goals.length){
 const result={keep:[],clear:[]}
 if(item.rarity!==2||item.block||achieved(item,goals,need))return result
 const families=goalFamilies(item),familyOf=g=>families.find(f=>f.key===g.key)
 const pending=goals.filter(g=>!g.instill&&!g.stat&&!matches(item,g)).map(g=>({g,f:familyOf(g)})).filter(x=>x.f)
 if(!pending.length)return result
 for(const mod of item.mods.filter(m=>!m.forgemark&&!goals.some(g=>matches({mods:[m]},g)))){
  const without={...item,mods:item.mods.filter(m=>m!==mod)},text=mod.text||mod.title||mod.key
  // 低階的同組詞，或佔滿目標側的詞，目標出現前一定要讓位。
  const same=pending.find(({f})=>modGroupConflict(mod,f)),full=pending.find(({f})=>f.side===mod.side&&count(item,f.side)>=rareCap(item,f.side))
  if(same||full){
   if(!mod.fractured)result.clear.push({mod,text,goal:(same||full).g.title,reason:same?'同組詞，會擋住「'+same.g.title+'」':'佔住'+sideName[mod.side]+'最後的位置，「'+full.g.title+'」進不來'})
   continue
  }
  let best=null
  for(const {g,f} of pending){
   const kept=nextExaltChance(item,g),gone=nextExaltChance(without,g)
   if(kept>gone*1.0001&&(!best||kept/gone>best.kept/best.gone))best={g,f,kept,gone}
  }
  if(!best)continue
  const sideFull=mod.side!==best.f.side&&count(item,mod.side)>=rareCap(item,mod.side)
  const share=directed(without,0).filter(row=>modGroupConflict(mod,row.f)).reduce((sum,row)=>sum+row.p,0)
  result.keep.push({mod,text,goal:best.g.title,kept:best.kept,gone:best.gone,sideFull,
   reason:sideFull?'佔滿'+sideName[mod.side]+'，崇高石只會出'+sideName[best.f.side]:'佔住這一組，擋掉原本 '+(share*100).toFixed(2)+'% 會洗到的同組詞'})
 }
 result.keep.sort((a,b)=>Number(b.sideFull)-Number(a.sideFull)||b.kept/b.gone-a.kept/a.gone)
 return result
}
// 路線與實戰共用的步驟提醒。
function stepNotes(items,label=''){
 const notes=[]
 for(const name of items){
  const rune=Object.values(globalThis.SOCKETABLES?.items||{}).find(r=>r.name===name)
  if(rune?.bound)notes.push({warn:true,text:'「'+name+'」鑲上後不能取下，也不能換成別的符文，請確認這件要做到底再鑲。'})
 }
 if(label.startsWith('卡位：'))notes.push({text:'揭露後選一條不屬於目標群組的詞先留著，不要洗掉。佔滿這一側後，崇高石只會出在目標側。'})
 if(label.startsWith('卡同組詞：'))notes.push({text:'有出現這條就先選它並留著，之後不會再洗到同一組，目標的機率會提高。'})
 return notes
}
