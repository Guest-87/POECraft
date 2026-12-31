# POECraft

《流亡黯道 2》台服繁體中文 Windows 做裝模擬器與路線規劃器。以裝備詞綴、工藝規則及台服通貨行情，預覽每一步的可能結果，並比較達成目標所需的通貨成本。

**[下載 Windows 安裝版](https://github.com/Guest-87/POECraft/releases/latest/download/POECraft-Setup-x64.exe)** ｜ [版本更新與免安裝版](https://github.com/Guest-87/POECraft/releases/latest)

Windows 10／11 x64 · v0.1.6 · 台服繁體中文

## 做裝模擬

![POECraft v0.0.1 實際做裝模擬畫面，顯示守護者巨盔、通貨選擇與崇高石候選詞綴機率](assets/screenshots/simulator.png)

- 匯入遊戲裝備（Ctrl+C 或 Ctrl+Alt+C），辨識前後綴、階級、數值範圍及多行複合詞綴。遊戲內匯入鍵預設 Ctrl+N，可錄入自訂鍵並檢查 Windows 全域快捷鍵占用。
- 67 組裝備詞池、1,845 種基底名稱、545 種通貨及工藝材料，依裝備部位切換。
- 一般、高階與完美通貨、預兆、精髓、合金、鮮血、褻瀆、破裂、熔爐標記及重鑄、神聖石、聖化、催化品質與灌注工藝。顯示工藝合法性、候選機率、保留詞、材料使用紀錄與支出。
- 可自製基底，指定合法詞綴、階級、數值、稀有度及插槽；可復原、重置並將裝備加入本機書籤。

## 路線規劃

![POECraft v0.0.1 實際路線規劃畫面，顯示目標詞綴、候選方案、期望成本、步驟及代表達標裝備](assets/screenshots/route.png)

選擇想達成的詞綴、最低階級與數值，依現有裝備狀態，比較一般通貨、精髓、方向預兆、鮮血、褻瀆及破裂等可用工藝。路線顯示預估材料用量、命中率、期望花費及失敗處理。

- 支援保留原裝備或允許換底、鎖定詞綴，以及 D／C／Ex 通貨計價。
- 可設定通貨預算，並以低平均花費、低損失風險或預算內成功率比較候選。
- 錯詞補救可依實際操作結果選擇下一步。搜尋涵蓋已建模工藝，有限狀態搜尋及未驗證的分布會明確標示。
- 路線規劃、步驟分析、錯詞補救與批次試算支援可取消的背景運算。可手動輸入各失敗品出售分支的殘值，計算期望追加淨成本及估價覆蓋率。

*以上為目前 Windows 程式實際擷取的介面。路線畫面採用 2026-12-28 保存的示範行情，實際成本隨台服成交變化。*

## 安裝與使用

1. 下載並執行 [POECraft-Setup-x64.exe](https://github.com/Guest-87/POECraft/releases/latest/download/POECraft-Setup-x64.exe)。可選擇安裝根目錄，預設建立於 `%LOCALAPPDATA%\POECraft\app`，可建立桌面或開始選單捷徑。
2. 首次執行會由原始來源下載本機圖示與 Fontin 字型，取得圖片後會即時顯示，完成快取後可離線使用。
3. 在「設定與行情」更新台服行情，或手動填寫通貨折合崇高石的價格。
4. 開始建立基底、匯入裝備、設定目標或模擬工藝。
5. 後續可在「設定與行情」檢查更新及下載安裝。更新、重裝與解除安裝保留書籤、設定、上次的裝備與目標，以及手動報價。

需要 .NET Framework 4.8 及 Microsoft Edge WebView2 Runtime。發布程式目前未簽章。亦提供免安裝 ZIP，須完整解壓縮後執行 POECraft.exe。

## 資料及限制

- 台服基底、詞綴及成交資料取自 [流亡2編年史](https://poe2db.tw/tw/Modifiers)，以 PoE2 1.0 資料為基礎。行情僅適用台服當季普通聯盟。
- 圖示 © Grinding Gear Games，表現於此工具的物品及工藝說明。POECraft 為獨立工具。
- Fontin 由原始來源下載至本機，Noto Sans TC 採 OFL 授權。
- 未核對的特殊詞池、工藝機率及缺少行情會顯示限制。遊戲內匯入快捷鍵及實際工藝抽樣仍待實機驗證。Windows 鍵盤錄入及全域快捷鍵占用檢查已驗證，遊戲內部按鍵綁定需另行確認。

## 開發與建置

完整程式與交接紀錄位於 [`main`](https://github.com/Guest-87/POECraft/tree/main)。建置需 Windows x64 PowerShell、.NET Framework 4.8、pob2（zh-TW，1.0.0 資料）、Python 3、curl 與 Node.js 22 以上。

```powershell
.\build.ps1
node tests/artwork.js
node tests/check.js
node tests/equipment.js
node tests/import-composite.js
node tests/import-special.js
node tests/import-english.js
node tests/corruption.js
node tests/whittling.js
node tests/finishing.js
node tests/omens.js
node tests/instill-goal.js
node tests/special-crafting.js
node tests/class-sockets.js
node tests/rune-planning.js
node tests/loadout.js
node tests/pob.js
node tests/regex.js
node tests/abyss-liquid.js
node tests/community-weights.js
node tests/advanced.js
node tests/mixed.js
node tests/recovery.js
node tests/repair-marks.js
node tests/goal-craft.js
node tests/swap.js
node tests/market-query.js
node tests/mod-index.js
node tests/purchase.js
node tests/item-stats.js
node tests/craft-record.js
node tests/debug-rules.js
node tests/smoke-browser.js
.\tests\smoke.ps1
.\tests\update.ps1
.\tests\installer.ps1
.\tests\assets.ps1
.\tests\hotkey.ps1
.\tests\market.ps1
.\tests\pob.ps1
```

初次建置會下載並校驗 WebView2 SDK、詞池資料、圖示及字型快取。使用 `-Refresh` 可重新取得資料。每次新增 VERSION 時，同步維護 `web/release-notes.js` 的繁中更新摘要。發布安裝程式及 ZIP 位於 `build/release/`，本機離線包位於 `build/POECraft-win-x64.zip`。

- [開發進度](https://github.com/Guest-87/POECraft/blob/main/docs/開發進度.md) · [開發交接](https://github.com/Guest-87/POECraft/blob/main/docs/開發同步.md)
- [工藝模擬引擎](https://github.com/Guest-87/POECraft/blob/main/docs/工藝模擬引擎.md) · [做裝規劃演算法](https://github.com/Guest-87/POECraft/blob/main/docs/做裝規劃演算法.md)
- [問題回報](https://github.com/Guest-87/POECraft/issues)

### 從 POB 匯入身上裝備

按「書籤」，再按「從 POB 匯入裝備」，貼上 Path of Building（PoE2）的匯出碼，或 pobb.in、poe.ninja、pastebin、poe2db.tw 的分享連結。預覽後按「建立資料夾並匯入」，身上的裝備、第二組武器、藥劑、護符與天賦樹珠寶會放進新的書籤資料夾，並標為「裝備中」（第二組武器除外）。

英文基底與詞綴會轉成台服名稱。無法辨識的詞綴保留英文並列在預覽，該裝備不能試算。連結由程式直接下載，不登入。網站拒絕下載時，請改貼匯出碼。

### 詞綴查詢

一般區的排法與編年史相同：每個來源一塊，左邊前綴、右邊後綴。先選部位可看該部位的完整清單。除了基礎詞綴，也收錄褻瀆、精髓、汙染與奉獻寶珠附魔、特殊符文（如索魯德的強權）、符文、靈魂核心、魔偶與命定效果。

開啟「詞綴查詢」分頁，點標籤（可多選，只留同時具有的詞綴）或直接打字搜尋，中英文皆可。點詞綴展開能出現的部位、前綴或後綴、來源，以及各 T 階的數值範圍與物品等級。按「加入目標」可加到路線規劃或實戰紀錄。「傳奇」區列出傳奇裝備上的詞綴，包括「高階冰川親和」這類親和詞綴，並標明來自哪件裝備。換界石詞綴未收錄。傳奇詞綴沒有官方標籤，依文字歸類。


### 正則搜尋

「正則搜尋」分頁產生貼進遊戲倉庫搜尋框的字串。選清單（換界石、碑牌、聖物、探險遺物、藥劑與護符、寶石、物品基底、商店條件、物品詞綴數值），勾選詞綴、填數值，選「含任一個」「全部都有」或「一個都沒有」，按「複製」後到遊戲貼上。輸出語言要和遊戲客戶端相同，遊戲搜尋列上限為 250 字。

「存成書籤」可放進資料夾，點書籤就複製。預設書籤收錄 [DevilCat 的碑牌與地圖正則](https://devilcatpoe.com/leagues/tablet-regex-1-0)，每種碑牌一個資料夾，「有價組合」每列一條。價格是 2026-12-30 的紀錄，不會自動更新。刪掉的預設書籤可按「還原預設」補回。

產生器的演算法與清單來自 [exile-appraiser](https://github.com/Hsiung-Shao/exile-appraiser)（MIT）。更新時執行 `node scripts/generate-regex.js <exile-appraiser 資料夾> <esbuild 執行檔>`，再跑 `node tests/regex.js`。程式不會自動把字串貼進遊戲。

### 價格設定與查市集

在「路線規劃」展開「價格設定」。白底價、目前裝備售價與成品售價旁都有「查市集」，按一次搜尋一次台服官方市集，帶入空白的價格，自己填的價格不會被覆蓋。可選「同基底」或「同類型」（相同部位與防禦類型）。售價需要 3 位以上賣家才會帶入。

查價不登入，也不讀取登入 Cookie。使用的是市集網站本身的介面，GGG 未保證允許任何查價工具。市集限制查詢次數時會顯示等待時間，拒絕查詢時會開啟官方市集，可改用「管理市集掛單」手動貼上。查詢方式參考 [poe-tw-price](https://github.com/henryaa/poe-tw-price)（MIT）。

### 繼續修 vs 買半成品

在「管理市集掛單」按「查市集並加入清單」，或貼上裝備文字與掛價。同狀態有 3 位以上賣家時會自動估算目前裝備與失敗品的售價。按「繼續修 vs 買半成品」後顯示兩邊的期望追加成本、建議與下一步。掛價不是成交價，缺價與未收斂的搜尋會標示。

### 購買方式與做裝盈虧

在「路線規劃」按「比較購買方式與做裝盈虧」，以相同目標並列白底、破裂底、半成品與成品的總成本。白底可貼掛單或填「白底價」。成品售價填在「價格設定」，留空時採用 3 位以上賣家的成品掛單。結果顯示期望獲利、投報率、虧損機率與回本價，改動售價會立即更新。目前裝備的盈虧在「繼續修 vs 換白底重做」內計算。實際售出後，可在「實戰紀錄」記錄售價並查看已實現盈虧。

### 實戰做裝紀錄

1. 開啟「實戰紀錄」分頁，匯入遊戲中的裝備，在右側設定目標，選填底材實付金額，再按「開始實戰」。
2. 程式建議下一步，並列「繼續補救」與「賣掉換購」的平均花費，也會說明哪些詞綴該先留著卡位。
3. 在遊戲內完成一步，回到分頁重新匯入同一件裝備（快捷鍵、Ctrl+V 或按鈕）。核對詞綴變化、通貨與實付金額後入帳，程式隨即更新建議。空白價格表示未知，零代表確認無支出。
4. 重複到達標或決定賣掉，填寫實際售出淨收入，結算盈虧。

Windows 程式在開始與每次入帳後各查詢一次台服市集。查不到時請自行填寫「目前裝備淨售價」。填寫「同基底白底價」後，會一併列入換購比較。

可保存多筆紀錄，復原最近一筆入帳，或把裝備帶到路線規劃。紀錄保存在本機。進出分頁不影響模擬中的裝備與目標，模擬的通貨消耗也不會寫入實戰紀錄。現階段支援同基底、同物等的製作追蹤。
