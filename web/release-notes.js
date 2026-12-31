'use strict'

// Keep the published notes here when adding a VERSION for the next release.
globalThis.RELEASE_NOTES = {
 '0.0.1': ['新增 Windows 安裝、程式內更新、裝備書籤及全裝備混合工藝規劃。'],
 '0.0.2': ['修正首次下載遊戲圖示及字型。','改善 GitHub 更新查詢，避免公開 API 速率限制。'],
 '0.0.3': ['新增可自訂的遊戲內匯入快捷鍵與 Windows 占用檢查。'],
 '0.0.4': ['新增繁體中文更新內容視窗，支援跨版本摘要及已讀紀錄。','新增全裝備英文詞綴匯入與台服繁中顯示。','新增瓦爾寶珠條件式汙染情境試算，以及削切之兆最低需求等級詞綴補救。','新增神聖石、祝福之兆、聖化之兆、品質與催化喜悅之兆，整合數值與催化成本規劃。'],
 '0.0.5': ['新增 POECraft 原創黑金圖示，顯示於執行檔、安裝程式、工作列及捷徑。'],
 '0.0.6': ['新增液態情感珠寶工藝、深淵族群預兆及換界石詞池。','神聖石預兆統一放入預兆區，瓦爾寶珠結果移到右側預覽。','設定與行情固定顯示底部操作按鈕及右上關閉鍵。','異界詞與腐敗之兆提供條件情境試算。'],
 '0.0.7': ['整合 CoE 1.0.1.1 社群相對權重，校驗 52 組一般詞池。','依特定法杖與長杖基底限定合法詞綴，單步模擬與路線共用更新權重。','未確認的詞池及特殊基底仍明確顯示估計。'],
 '0.0.8': ['修正複合詞綴、符文匯入與工藝中文化。','步驟模擬分支可展開，執行和復原後重新分析。','補齊各部位增幅選單及裝備插槽效果疊圖。','固定安裝位置與捷徑，更新後清理受管理的舊版。'],
 '0.0.9': ['修正法杖及其他裝備的褻瀆、破裂、固定值與多行複合詞綴匯入。','補齊珠寶及品質汙染情境，新增腐化之兆、大幅廢止之兆。','新增 962 組項鍊滴注配方、材料消耗及復原。','校驗指定 13 種預兆及 20 種深淵材料，未確認機率保留估計或條件情境。'],
 '0.0.10': ['路線規劃、步驟分析、錯詞補救與大量試算移至可取消的背景運算。','新增失敗品各出售分支的手動殘值估價、估價覆蓋率、期望追加淨成本與已投入成本。'],
 '0.1.0': ['鞋子可鑲嵌烏特雷的星空，等機率暫估抽選時空術師詞綴，並匯入中英文詞綴。','新增自製基底、手套珠寶插槽試裝、特殊增幅與飾品詞綴容量，以及渡鴉所觸滴注。','已知候選但缺少權重的汙染、品質及部分深淵工藝使用等機率暫估，由程式抽選。'],
 '0.1.1': ['新增達標預算（P50／P90／P95）與實戰做裝紀錄，可匯入每次工藝結果、記錄實付金額與實際售價。','新增補救與換購比較、購買方式比較及做裝盈虧。市集掛單由你從台服官方市集貼上，程式不會自動查詢。','補齊瓦爾汙染、均勻與左右旋煉金之兆、深淵、遠古液態情感、無限精髓、品質與聖化，項鍊滴注可設為目標。','新增射手、衰敗、毀滅、狂戰、靈魂職業詞綴、阿德爾詞綴轉化，以及整套角色配裝檢查。','更新貪婪鎧甲、藥劑、護符與特拉特斯巨砲的詞池權重，做裝模擬移除換界石。','查無來源的機率一律採平均，並標示為估計。新功能尚未在遊戲內實測。','修正安裝路徑含系統字碼頁以外文字時無法建立捷徑。'],
 '0.1.2': ['新增「詞綴查詢」分頁，可用標籤與文字搜尋一般及傳奇裝備詞綴，並直接加入目標。','「價格設定」可按「查市集」帶入台服掛價。使用市集網站本身的介面，不登入，有查詢次數限制。','「實戰紀錄」改為獨立分頁，每做一步重新匯入，程式建議繼續補救或賣掉換購。','目標可設武器 DPS 與總防禦。路線與補救納入符文詞綴及卡詞。','自製基底可選 0 至 5 個插槽，清單支援即時搜尋，只在特定部位可用的工藝會自動隱藏。','新增機會石、策匠石、奉獻寶珠、瓦爾虹吸器與悉妮蔻拉的髮絲。權杖可褻瀆，錯亂精髓的腰帶汙染後有兩個附魔。','重開程式後還原裝備、步驟、目標與價格。換底沒有填底材價時不再當成 0 元。','改善掛單估價，重複掛單只算一次。修正 DPS 計算的攻擊速度捨入。','查無來源的機率採平均並標示為估計。新功能尚未在遊戲內實測。'],
 '0.1.3': ['「詞綴查詢」改為編年史的排版，左前綴、右後綴，並顯示階級數、物品等級與比重。','詞綴查詢新增奉獻寶珠、魔偶、命定、靈魂核心、符文與傳奇符文、索魯德的強權等來源，可用「來源」選單單獨查看。','修正目標較多時，補救漏掉血鍛與熔爐，並誤報為缺價。這兩種工藝可指定換掉一條詞綴，新詞會永久破裂。','缺少通貨價格時，可當場填價，或選擇不使用缺價通貨計算。','每次開啟程式都會在背景更新台服行情，手填的價格不會被覆蓋。','補救做得到但比換購貴時，不再顯示「無可用方法」。','修正更新內容視窗開啟時捲到最底，以及上方狀態文字被分頁擠短。','查無來源的機率採平均並標示為估計。新功能尚未在遊戲內實測。'],
 '0.1.4': ['書籤可從 POB 匯入身上裝備。貼上 Path of Building（PoE2）的匯出碼或分享連結，會自動建立資料夾，辨識不出的詞綴會列出並停止試算。','目標詞綴新增「詞綴表」，可直接勾選詞綴與階級，並說明哪些不能同時出現。複合詞自成一區。','「自製基底」改為格子選部位、詞綴表勾選，可指定每條詞綴的階級與數值。','目標可新增與台服市集相同的偽屬性，例如總元素抗性、總最大生命，單詞與複合詞自動相加。','需要特殊工藝的詞綴會自動排入材料，例如鞋子的冷卻時間恢復率需要巧匠石與烏特雷的星空。汙染附魔、奉獻寶珠附魔與鑲嵌物也能設為目標。','「詞綴查詢」換上與路線規劃相同的配色，移除階級數、物品等級與比重三欄，階級一律由 T1 開始。標籤可選全部符合、任一符合或排除。','更正遊戲資料：補上缺少的血鍛與褻瀆詞綴，修正複合詞綴的互斥與部分數值。','移除悉妮蔻拉的髮絲，舊紀錄仍可開啟。','查無來源的機率採平均並標示為估計。新功能尚未在遊戲內實測。'],
 '0.1.5': ['「保留」的詞綴在做裝模擬中不會被任何工藝變動，也不再擋下工藝。以亮青色外框標示，可保留多條，隨時能取消。策匠石等會摧毀整件裝備的結果仍會發生，可用復原退回。','路線規劃與實戰照遊戲規則計算，不計入保留。路線會標出可能移除已有目標的步驟與機率。','路線規劃的起始裝備移到頁面最上方。','修正 POB 匯入誤報「插槽內容待確認」，已匯入的書籤會一併修正。手套珠寶插槽、鮮血標記、褻瀆與精髓詞綴能辨識得更多。','查無來源的機率採平均並標示為估計。新功能尚未在遊戲內實測。'],
 '0.1.6': ['路線規劃的起始裝備與實戰紀錄的裝備，改用與做裝模擬相同的樣式並置中。','查無來源的機率採平均並標示為估計。做裝功能尚未在遊戲內實測。']
}

function compareReleaseVersions(a,b){
 const left=a.split('.').map(Number),right=b.split('.').map(Number)
 for(let n=0;n<3;n++)if(left[n]!==right[n])return left[n]-right[n]
 return 0
}

function showReleaseNotes(version){
 const current=version.replace(/^v/,'')
 if(!/^\d+\.\d+\.\d+$/.test(current)||!RELEASE_NOTES[current])return
 const key='poecraft.releaseNotes.readVersion'
 let last=''
 try{last=localStorage.getItem(key)||''}catch{}
 if(/^\d+\.\d+\.\d+$/.test(last)&&compareReleaseVersions(last,current)>=0)return
 const dialog=document.getElementById('releaseNotesDialog')
 if(dialog.open)return
 const versions=Object.keys(RELEASE_NOTES).filter(v=>compareReleaseVersions(v,current)<=0&&
  (!/^\d+\.\d+\.\d+$/.test(last)||compareReleaseVersions(v,last)>0)).sort((a,b)=>compareReleaseVersions(b,a))
 document.getElementById('releaseNotesVersion').textContent='v'+current
 const contents=document.getElementById('releaseNotesContents')
 contents.replaceChildren()
 for(const v of versions){
  const heading=document.createElement('h3')
  heading.textContent='v'+v
  const list=document.createElement('ul')
  for(const note of RELEASE_NOTES[v]){
   const item=document.createElement('li')
   item.textContent=note
   list.append(item)
  }
  contents.append(heading,list)
 }
 function markRead(){
  try{
   const seen=localStorage.getItem(key)||''
   if(!/^\d+\.\d+\.\d+$/.test(seen)||compareReleaseVersions(seen,current)<0)localStorage.setItem(key,current)
  }catch{}
 }
 dialog.querySelector('.close').onclick=()=>{markRead();dialog.close()}
 dialog.oncancel=markRead
 dialog.showModal()
}
