'use strict'
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib')
const {execFileSync,execFile}=require('node:child_process')
const {promisify}=require('node:util')
const run=promisify(execFile)
const cli=process.argv[2]||'pob2'
const read=args=>JSON.parse(execFileSync(cli,args,{encoding:'utf8',maxBuffer:32*1024*1024}))
const assets=read(['assets','--json']).dataDir
const json=name=>JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(assets,name+'.json.gz'))))
const weights=json('modsview_weights')
if(weights.patch!=='1.0.0')throw Error('請核對資料版本 '+weights.patch)
const catalog=json('poe2_en_bases')
const translations=read(['data','translate','--domain','base','--export','--json']).entries
const groups=Object.keys(weights.classes).filter(k=>weights.classes[k].has_measured_normal_weights&&/^(Boots_|Helmets_|Gloves_|Body_Armours_|Shields_|Amulets$|Belts$|Rings$|Bows$|Crossbows$|Bucklers$|Foci$|Quivers$|One_Hand_Maces$|Two_Hand_Maces$|Quarterstaves$|Sceptres$|Spears$|Staves$|Talismans$|Wands$)/.test(k))
const armor=k=>/^(Boots_|Helmets_|Gloves_|Body_Armours_|Shields_|Bucklers$|Foci$)/.test(k)
const jewelry=k=>/^(Amulets|Rings|Belts)$/.test(k)
const bone=k=>armor(k)?'Rib':jewelry(k)?'Collarbone':'Jawbone'
const strip=s=>String(s||'').replace(/<br\s*\/?\s*>/gi,' ').replace(/<[^>]*>/g,'').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&#039;|&apos;/g,"'").replace(/\s+/g,' ').trim()
const range=s=>{const t=strip(s),m=t.match(/\((-?\d+(?:\.\d+)?)\s*[—–~]\s*(-?\d+(?:\.\d+)?)\)/);if(m)return [Math.min(+m[1],+m[2]),Math.max(+m[1],+m[2])];const n=t.match(/[+-]?\d+(?:\.\d+)?/);return n?[+n[0],+n[0]]:[1,1]}
const damageFamilies=new Set(['PhysicalDamage','FireDamage','ColdDamage','LightningDamage'])
function effectRanges(text){return [...strip(text).matchAll(/\((-?\d+(?:\.\d+)?)\s*[—–~]\s*(-?\d+(?:\.\d+)?)\)|(-?\d+(?:\.\d+)?)/g)].map(m=>m[3]!=null?[+m[3],+m[3]]:[Math.min(+m[1],+m[2]),Math.max(+m[1],+m[2])])}
const rows=x=>x.outcomes.map(f=>({id:f.familyId,name:f.name,side:f.slot,statPattern:f.statPattern,tiers:f.tiers.map(({displayTier,ilvlReq,valueRange,weight,statText})=>({displayTier,ilvlReq,valueRange,weight,statText}))}))
const POOLS={},ABYSS={},CRAFT_BASES={},BLOOD={},ESSENCES={},DATA_STATUS={}
async function odds(k,lever){const {stdout}=await run(cli,['craft','odds','--base',k,'--ilvl','100','--realm','tw','--outcomes','--json',...(lever?['--lever',lever]:[])],{maxBuffer:16*1024*1024});const r=JSON.parse(stdout);if(!r.ok||r.patch!=='1.0.0'||r.baseSlug!==k||Math.abs(r.probabilitySum-1)>.0001)throw Error('詞池驗證失敗 '+k+' '+lever);return r}
const sourcePages={Shields_str:'Tower_Shields',Shields_str_dex:'Targes',Shields_str_int:'Crest_Shields'}
async function page(k){const response=await fetch('https://poe2db.tw/tw/'+(sourcePages[k]||k),{signal:AbortSignal.timeout(30000)});if(!response.ok)throw Error('HTTP '+response.status);const html=await response.text(),match=html.match(/new ModsView\((\{[^\n]+?\})\);/);if(!match)throw Error('ModsView 不存在');return JSON.parse(match[1])}
function localize(f,source){const same=source.filter(m=>m.ModFamilyList?.includes(f.id)&&Number(m.ModGenerationTypeID)===(f.side==='prefix'?1:2));const templates=[...new Set(same.map(m=>strip(m.str).replace(/\(-?\d+(?:\.\d+)?\s*[—–~]\s*-?\d+(?:\.\d+)?\)/g,'#').replace(/(?<![\w])\d+(?:\.\d+)?/g,'#')))];if(templates.length===1&&templates[0])f.zh=templates[0]}
async function generate(k){
 const normal=await odds(k)
 POOLS[k]=rows(normal)
 ABYSS[k]=[]
 if(weights.classes[k].pools.desecrated?.length){const abyss=await odds(k,'Preserved '+bone(k));ABYSS[k]=rows({...abyss,outcomes:abyss.outcomes.filter(f=>f.sourcePool==='desecrated')})}
 CRAFT_BASES[k]=Object.entries(catalog).filter(([en,slug])=>slug===k&&translations[en]?.tw&&translations[en].obtainable!==false).map(([en])=>[en,translations[en].tw])
 if(!CRAFT_BASES[k].length)throw Error('缺少台服基底 '+k)
 DATA_STATUS[k]={normal:normal.weightConfidence,abyss:ABYSS[k].length?'estimate':'unavailable',blood:'unavailable',essence:'unavailable'}
 try{
  const view=await page(k)
  for(const f of POOLS[k])localize(f,view.normal||[])
  for(const f of ABYSS[k])localize(f,view.desecrated||[])
  BLOOD[k]=(view.bloodmark||[]).filter(m=>Number(m.DropChance)>0&&m.ModFamilyList?.length).map((m,index)=>{const name=strip(m.str)||'血鍛詞綴（效果待核對）',id=m.ModFamilyList[0];return {id,key:'blood|'+id+((view.bloodmark||[]).filter(x=>x.ModFamilyList?.[0]===id).length>1?'|'+index:''),name,title:name,side:'suffix',blood:true,abyss:true,vials:(m.fossil_no||[]).filter(t=>/conquerors_maraketh_mod|conquerors_vampire_mod/.test(t)),tiers:[{displayTier:1,ilvlReq:+m.Level,valueRange:range(m.str),statText:name,weight:+m.DropChance}]}})
  DATA_STATUS[k].blood=BLOOD[k].length?'estimated_weights':'unavailable'
  const source=[...(view.essence||[]),...(view.perfect_essence||[])]
  const entries=source.filter(m=>!m.IsAlloy&&m.ModFamilyList?.length===1&&m.Name&&m.str).map(m=>({name:strip(m.Name),family:m.ModFamilyList[0],side:+m.ModGenerationTypeID===1?'prefix':'suffix',range:effectRanges(m.str)[0]||[1,1],mode:m.Removes?'replace':'upgrade',text:strip(m.str),ranges:effectRanges(m.str),simple:!(strip(m.str).match(/\d+(?:\.\d+)?/g)||[]).length||((strip(m.str).match(/\d+(?:\.\d+)?/g)||[]).length<=2&&(/\([+-]?\d+(?:\.\d+)?[—–~][+-]?\d+(?:\.\d+)?\)/.test(strip(m.str))||(strip(m.str).match(/\d+(?:\.\d+)?/g)||[]).length===1))}))
  ESSENCES[k]=entries.filter(m=>m.name&&entries.filter(x=>x.name===m.name).length===1&&POOLS[k].filter(f=>f.id===m.family&&f.side===m.side).length===1&&(m.simple||damageFamilies.has(m.family)&&m.ranges.length===2&&POOLS[k].some(f=>f.id===m.family&&f.side===m.side&&Array.isArray(f.tiers[0].valueRange[0])&&f.tiers[0].valueRange.length===2))).map(m=>({...m,id:k+'|'+m.name,crafted:true}))
  DATA_STATUS[k].essence=ESSENCES[k].length?'verified_effect':'unavailable'
 }catch(error){console.warn(k,'特殊工藝來源未取得:',error.message);BLOOD[k]=[];ESSENCES[k]=[]}
 console.log(k,CRAFT_BASES[k].length,POOLS[k].length,ABYSS[k].length,BLOOD[k].length,ESSENCES[k].length)
}
(async()=>{const queue=[...groups];await Promise.all(Array.from({length:5},async()=>{while(queue.length)await generate(queue.shift())}));const order=o=>Object.fromEntries(groups.map(k=>[k,o[k]]))
 const data={POOLS:order(POOLS),ABYSS:order(ABYSS),CRAFT_BASES:order(CRAFT_BASES),BLOOD:order(BLOOD),ESSENCES:order(ESSENCES),DATA_STATUS:order(DATA_STATUS)};fs.writeFileSync('web/data.js',Object.entries(data).map(([k,v])=>'globalThis.'+k+'='+JSON.stringify(v)+';').join('\n')+'\n')})().catch(error=>{console.error(error);process.exitCode=1})
