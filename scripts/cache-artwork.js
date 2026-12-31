'use strict'
// The publicly referenced inventory art is cached for this desktop installation.
// The downloaded image files are excluded from version control.
const fs=require('node:fs')
const path=require('node:path')
const crypto=require('node:crypto')
require('../web/artwork.js')
const output=path.resolve(__dirname,'../web/artwork-cache')
fs.mkdirSync(output,{recursive:true})
const urls=[...new Set(Object.values(globalThis.ARTWORK))]
const map={}
let completed=0,downloaded=0
const failed=[]
function fileName(url){
 const parsed=new URL(url)
 if(parsed.origin!=='https://cdn.poe2db.tw'||!parsed.pathname.startsWith('/image/Art/2DItems/')||!/\.(?:webp|png)$/.test(parsed.pathname))throw Error('無效圖片網址 '+url)
 return crypto.createHash('sha256').update(url).digest('hex').slice(0,32)+path.extname(parsed.pathname)
}
function validImage(bytes,ext){
 return bytes.length>32&&bytes.length<=2*1024*1024&&(ext==='.webp'?bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP':bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))
}
function existing(file){
 try{return validImage(fs.readFileSync(file),path.extname(file))}catch{return false}
}
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function retrieve(url){
 const name=fileName(url),file=path.join(output,name)
 if(!existing(file)){
  let error
  for(let attempt=0;attempt<3;attempt++){
   try{
    const response=await fetch(url,{signal:AbortSignal.timeout(25000),redirect:'error'})
    if(!response.ok)throw Error('HTTP '+response.status)
    if(Number(response.headers.get('content-length'))>2*1024*1024)throw Error('圖片過大')
    const bytes=Buffer.from(await response.arrayBuffer())
    if(!validImage(bytes,path.extname(file)))throw Error('圖片格式或大小不符')
    fs.writeFileSync(file,bytes)
    downloaded++
    await delay(80)
    error=null;break
   }catch(e){error=e;await delay(500*(attempt+1))}
  }
  if(error){failed.push({url,reason:error.message});return}
 }
 map[url]='artwork-cache/'+name
}
async function main(){
 const queue=urls.slice()
 await Promise.all(Array.from({length:6},async()=>{
  while(queue.length){
   await retrieve(queue.shift())
   if(++completed%50===0||completed===urls.length)console.log('圖片快取 '+completed+'/'+urls.length+'，新增 '+downloaded+'，失敗 '+failed.length)
  }
 }))
 const ordered=Object.fromEntries(urls.filter(url=>map[url]).map(url=>[url,map[url]]))
 fs.writeFileSync(path.join(output,'index.js'),'// Local inventory art cache. Art © Grinding Gear Games.\nglobalThis.LOCAL_ARTWORK='+JSON.stringify(ordered)+';\n')
 if(failed.length){console.error(JSON.stringify(failed,null,2));process.exitCode=1}
 else console.log('圖片已全部存入本機，共 '+urls.length+' 張。')
}
main().catch(error=>{console.error(error);process.exitCode=1})
