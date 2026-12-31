'use strict'
// 詞綴標籤篩選：詞綴查詢、目標詞綴表與自製基底共用。左鍵選取，右鍵排除，可選符合全部或任一。
const TAG_GROUPS=[
 ['元素／傷害',['fire','cold','lightning','physical','chaos','elemental','damage']],
 ['戰鬥／機制',['attack','caster','speed','critical','ailment','stun','minion','aura','curse','gem','charge','area','duration']],
 ['防禦／資源',['life','mana','energy_shield','armour','evasion','block','resistance','attribute','spirit','flask','charm','drop','other']]
]
const newTagFilter=()=>({mode:'all',include:new Set(),exclude:new Set()})
function tagMatches({mode,include,exclude},tags){
 const own=tags.length?tags:['other']
 if(own.some(tag=>exclude.has(tag)))return false
 return !include.size||[...include][mode==='any'?'some':'every'](tag=>own.includes(tag))
}
// 每個標籤旁的數字：全部符合時是再選它會剩幾條，任一符合時是帶有它的條數。
function countTags(filter,lists){
 const counts=new Map(),basis=filter.mode==='any'?{...filter,include:new Set()}:filter
 for(const tags of lists)if(tagMatches(basis,tags))for(const tag of tags.length?tags:['other'])counts.set(tag,(counts.get(tag)||0)+1)
 return counts
}
function drawTagFilter(node,filter,counts){
 const {mode,include,exclude}=filter,shown=tag=>counts.has(tag)||include.has(tag)||exclude.has(tag)
 const active=document.activeElement,focus=node.contains(active)?active.dataset:null
 node.innerHTML='<div class="tag-mode row"><button data-mode="all" class="'+(mode==='all'?'active':'')+'">全部符合</button><button data-mode="any" class="'+(mode==='any'?'active':'')+'">任一符合</button></div>'+
  TAG_GROUPS.map(([name,tags])=>[name,tags.filter(shown)]).filter(([,tags])=>tags.length).map(([name,tags])=>'<div class="tag-group"><span>'+name+'</span>'+tags.map(tag=>
   '<button data-tag="'+tag+'" aria-pressed="'+include.has(tag)+'" title="右鍵排除" class="'+(include.has(tag)?'active':exclude.has(tag)?'excluded':'')+'">'+(exclude.has(tag)?'不含 ':'')+MOD_TAG_NAMES[tag]+(exclude.has(tag)?'':'<small>'+(counts.get(tag)||0)+'</small>')+'</button>').join('')+'</div>').join('')+
  '<div class="tag-options"><label><input type="checkbox" data-show'+(document.body.classList.contains('hide-tags')?'':' checked')+'> 在詞綴列顯示標籤</label><small>右鍵排除</small>'+(include.size||exclude.size?'<button data-tag="">清除標籤</button>':'')+'</div>'
 if(focus)(focus.tag?node.querySelector('[data-tag="'+focus.tag+'"]'):focus.mode?node.querySelector('[data-mode="'+focus.mode+'"]'):'show' in focus?node.querySelector('[data-show]'):null)?.focus({preventScroll:true})
}
function bindTagFilter(node,filter,changed){
 const pick=(event,own,other)=>{
  const button=event.target.closest('[data-tag],[data-mode]')
  if(!button)return
  event.preventDefault()
  const {tag,mode}=button.dataset
  if(mode)filter.mode=mode
  else if(!tag){filter.include.clear();filter.exclude.clear()}
  else{other.delete(tag);if(!own.delete(tag))own.add(tag)}
  changed()
 }
 node.addEventListener('click',event=>pick(event,filter.include,filter.exclude))
 node.addEventListener('contextmenu',event=>{if(event.target.closest('[data-tag]:not([data-tag=""])'))pick(event,filter.exclude,filter.include)})
 // 顯示與否三個畫面一致。
 node.addEventListener('change',event=>{if(event.target.dataset.show!=null)document.body.classList.toggle('hide-tags',!event.target.checked)})
}
