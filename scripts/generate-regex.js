'use strict'
// 由 exile-appraiser（MIT）產生 web/regex-engine.js 與 web/regex-data.js。
// 用法：node scripts/generate-regex.js <exile-appraiser 資料夾> <esbuild 執行檔>
// 只收 PoE2。演算法照原專案，清單只補下方列出的 1.0 寫法。
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process')
const [source,esbuild]=process.argv.slice(2)
if(!source||!esbuild)throw Error('用法：node scripts/generate-regex.js <exile-appraiser 資料夾> <esbuild 執行檔>')
const web=path.resolve(__dirname,'../web'),read=file=>fs.readFileSync(path.join(source,'data',file),'utf8')
const commit=execFileSync('git',['-C',source,'rev-parse','HEAD'],{encoding:'utf8'}).trim()
const banner='// 由 scripts/generate-regex.js 產生，請勿手改。來源 https://github.com/Hsiung-Shao/exile-appraiser '+commit.slice(0,12)+'（MIT，授權全文見 third-party-notices.txt）。'
execFileSync(path.resolve(esbuild),[path.join(source,'regex/src/index.ts'),'--bundle','--format=iife','--global-name=RegexEngine','--charset=utf8','--target=es2020','--legal-comments=none','--banner:js='+banner,'--outfile='+path.join(web,'regex-engine.js')],{stdio:'inherit'})
const engine=new Function(fs.readFileSync(path.join(web,'regex-engine.js'),'utf8')+'\nreturn RegexEngine')()
const catalogue=JSON.parse(read('regex/regex_poe2.json'))
// 流亡2編年史 1.0 的寫法與原清單不同的詞綴，補上另一種寫法，產生的字串兩種都會命中。
const alternatives={'你地圖內的傳奇怪物會擁有#個額外的詞綴':'傳奇怪物會擁有#個額外的詞綴','地圖內含有額外一道深淵':'地圖內含有額外#道深淵'}
for(const [text,other] of Object.entries(alternatives)){
 const entry=catalogue.pages.find(p=>p.id==='tablet_mods').entries.find(e=>e.zh.includes(text))
 if(!entry)throw Error('原清單已改寫，請重新核對：'+text)
 entry.altZh=[...new Set([...(entry.altZh||[]),other])];entry.hiddenZh=[...new Set([...entry.hiddenZh,other])]
}
const forms=engine.parseItemModForms(read('regex/item-mod-forms.json'),'poe2')
if(!forms)throw Error('item-mod-forms.json 格式不符')
const mods=engine.buildItemModData('poe2',engine.parseStatsNdjson(read('poe2/cmn-Hant/stats.ndjson')),engine.parseStatsNdjson(read('poe2/en/stats.ndjson')),forms)
const itemMods={...mods,excluded:[],samples:[]}
if(JSON.stringify(engine.itemModPage('poe2',itemMods))!==JSON.stringify(engine.itemModPage('poe2',mods)))throw Error('物品詞綴資料精簡後不一致')
const data={commit,catalogue,labels:JSON.parse(read('regex/labels.poe2.json')),templates:{templates:JSON.parse(read('regex/templates.json')).templates.filter(t=>t.game==='poe2')},itemMods}
fs.writeFileSync(path.join(web,'regex-data.js'),banner+'\nglobalThis.REGEX_DATA='+JSON.stringify(data)+'\n')
console.log('換用 '+commit.slice(0,12)+'：'+catalogue.pages.map(p=>p.title+' '+p.entries.length).join('、')+'、物品詞綴數值 '+mods.entries.length)
