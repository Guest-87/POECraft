'use strict'
let plannerJob=null
function cancelPlanning(announce=false){
 const job=plannerJob
 if(!job)return
 plannerJob=null
 job.worker.terminate()
 if(job.kind==='batch'){
  $('batch').textContent='試算 10,000 次'
  $('batchResult').textContent='已取消試算'
 }
 $('planningProgress').hidden=true
 job.resolve(null)
 if(announce)msg('已取消背景規劃')
}
function runPlanning(kind,payload,message){
 cancelPlanning()
 $('planningProgress').hidden=false
 $('planningStatus').textContent=message
 return new Promise(resolve=>{
  let worker
  try{worker=new Worker('planning-worker.js')}catch(error){
   $('planningProgress').hidden=true
   if(kind==='batch')$('batchResult').textContent='試算無法啟動，請重試。'
   msg('無法啟動背景規劃：'+error.message);resolve(null);return
  }
  const job={worker,resolve,kind}
  plannerJob=job
  function finish(result,error){
   if(plannerJob!==job)return
   plannerJob=null;worker.terminate();$('planningProgress').hidden=true
   if(job.kind==='batch')$('batch').textContent='試算 10,000 次'
   if(error){
    if(job.kind==='batch')$('batchResult').textContent='試算失敗，請重試。'
    msg('背景規劃失敗：'+error)
   }
   resolve(result)
  }
  worker.onmessage=({data})=>{
   if(plannerJob!==job)return
   if(data.progress){$('planningStatus').textContent=data.progress;return}
   finish(data.result??null,data.error)
  }
  worker.onerror=event=>{event.preventDefault();finish(null,event.message||'工作執行錯誤')}
  worker.onmessageerror=()=>finish(null,'無法讀取規劃結果')
  try{worker.postMessage({kind,...payload})}catch(error){finish(null,error.message)}
 })
}
function planningPayload(context=planningContext()){
 // 「保留」只影響模擬，不傳給規劃，以免機率與成本比遊戲好看。
 return {item:current(),goals,need,locked:[],context,divine:prices[6],restart,grade}
}
