'use strict'
// 卡詞說明：哪些非目標詞先留著比較有利、擋掉了什麼，以及哪些佔住了目標需要的位置。
// 與路線規劃使用同一套抽選機率，只用來說明，不會改變搜尋結果。
const nextExaltChance=(item,g)=>targetChance(directed(item,0),g)
// 標記由使用者選擇要換掉的詞，血鍛目標也只能這樣取得。
function directSwap(item,mod,g,f){
 return forgeMarks(item,mod).map(mark=>{
  const prepared=forgePreparation(item,[mark])
  return prepared&&{material:forgeMaterial(item,mark),p:targetChance(forgePool(prepared,mark),g)}
 }).filter(row=>row?.p>0).sort((a,b)=>b.p-a.p)[0]||null
}
// 找不到做法時指出實際原因；規則上可行時傳回 null，由呼叫端說明缺價或搜尋上限。
function repairBlockReason(item,goals,need=goals.length){
 if(item.block)return item.block
 const families=goalFamilies(item),open=goals.filter(g=>!g.instill&&!g.stat&&!matches(item,g)).map(g=>({g,f:families.find(f=>f.key===g.key)}))
 if(need===goals.length){const conflict=goalConflict(item,goals);if(conflict)return conflict+'。'}
 const reasons=[],fractured=item.mods.find(m=>m.fractured),name=m=>'「'+(m.text||m.key)+'」'
 for(const {g,f} of open){
  const title='「'+g.title+'」'
  if(!f){reasons.push(title+'不在這件裝備的詞池');continue}
  const same=item.mods.find(m=>m.fractured&&modGroupConflict(m,f))
  if(same){reasons.push(title+'與破裂詞綴'+name(same)+'同組，不能並存');continue}
  if(f.blood){
   if(fractured)reasons.push(title+'只能靠血鍛取得，但裝備已有破裂詞綴'+name(fractured)+'，不能再施加標記')
   else if(item.level<65)reasons.push(title+'只能靠血鍛取得，需要物品等級 65，這件是 '+item.level)
   else if(!bloodMarks(item,null,f).length)reasons.push(title+'沒有這個部位可用的血瓶')
   continue
  }
  const tiers=(f.tiers||[]).filter(t=>(!g.tier||t.displayTier<=g.tier)&&(!g.min||(ranges(t)[0]?.[1]??0)>=g.min)),level=Math.min(...tiers.map(t=>t.ilvlReq))
  if(f.tiers?.length&&!tiers.length)reasons.push(title+'沒有階級能達到指定數值')
  else if(level>item.level&&Number.isFinite(level))reasons.push(title+'需要物品等級 '+level+'，這件是 '+item.level)
 }
 if(goals.length-reasons.length<need)return reasons.join('；')+'。'
 if(open.filter(x=>x.f?.blood).length>1&&need===goals.length)return '一件裝備只能有一條血鍛詞綴，請只保留一個血鍛目標。'
 if(need===goals.length)for(const side of ['prefix','suffix']){
  const wanted=goals.filter(g=>g.side===side&&!g.instill&&!g.stat),fixed=item.mods.filter(m=>m.side===side&&m.fractured&&!wanted.some(g=>matches({mods:[m]},g)))
  if(wanted.length+fixed.length>Math.max(3,rareCap(item,side)))return sideName[side]+'目標加上不能移除的破裂詞綴超過容量。'
 }
 return null
}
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
   const {g,f}=same||full,swap=directSwap(item,mod,g,f)
   if(!mod.fractured)result.clear.push({mod,text,goal:g.title,reason:(same?'同組詞，會擋住「'+g.title+'」':sideName[mod.side]+'已滿，要讓出一個位置給「'+g.title+'」')+
    (swap?'。用「'+swap.material+'」可以指定換掉這一條，'+(swap.p*100).toFixed(2)+'% 換成目標':'')})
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
// 這一步可能移除哪些已達成的目標。依遊戲規則計算，破裂的詞綴不會被移除。
function targetRisks(item,items,goals){
 const wanted=goals.filter(g=>!g.stat&&!g.finish&&!g.instill&&matches(item,g))
 if(!wanted.length||item.block)return []
 const sideOf=kind=>['prefix','suffix'].find(side=>items.includes(omen(side,kind)))||null
 const even=mods=>mods.map(mod=>({mod,p:1/mods.length}))
 const chaos=grades.findIndex(g=>items.includes(g+coins[5])),rule=essenceRulesFor(item).find(r=>items.includes(r.name))
 let removed=[]
 if(items.includes('光明之兆'))removed=[]
 else if(items.includes(coins[4]))removed=even(removableMods(item,sideOf('廢止')))
 else if(chaos>=0)removed=items.includes('削切之兆')?whittlingOutcomes(item,chaos).map(o=>({mod:item.mods[o.remove],p:o.p})):even(removableMods(item,sideOf('抺除')))
 else if(rule){
  const a=essenceAnalysis(item,rule.id,Object.keys(crystalOmens).find(side=>items.includes(crystalOmens[side]))||null)
  if(a.legal)removed=a.branches?a.branches.map(b=>({mod:b.removed,p:b.p})):even(a.removals)
 }else if([false,true].some(ancient=>revealMaterials(item,ancient).some(name=>items.includes(name)))&&item.rarity===2&&item.mods.length===totalRareCap(item)&&!item.mods.some(m=>m.abyssMark))
  removed=even(removableMods(item,sideOf('死靈術')))
 return wanted.map(goal=>({goal,p:removed.filter(x=>x.mod.key===goal.key).reduce((sum,x)=>sum+x.p,0)})).filter(row=>row.p>1e-12)
}
function targetRiskText(item,items,goals,lead=''){
 const rows=targetRisks(item,items,goals)
 return rows.length?lead+'此步可能移除已有的目標：'+rows.map(({goal,p})=>'「'+goal.title.replace(/\n/g,'＋')+'」'+(100*p).toFixed(2)+'%').join('、')+'。':''
}
