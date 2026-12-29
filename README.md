# POECraft

給《流亡黯道 2》台服玩家的 Windows 做裝模擬器與規劃器。目標是讓玩家匯入裝備、預覽通貨可能產生的詞綴，並比較達成目標所需的通貨成本與風險。

**Windows x64 試用版** 已提供 63 個裝備詞池與部位切換，63 組詞池的步驟模擬與混合路線規劃已開放，依部位、詞綴容量及工藝適用性篩選候選。下方兩張圖片為概念稿，實際功能以[開發進度](docs/開發進度.md)為準。

## 執行與試用

[下載最新 Windows x64 安裝程式](https://github.com/Guest-87/POECraft/releases/latest)（POECraft-Setup-x64.exe）。可自訂安裝根目錄，預設為目前使用者的 LocalAppData，建立 `POECraft\v版本` 資料夾。可建立開始選單或桌面捷徑。亦提供免安裝 ZIP，解壓縮後執行 POECraft.exe。程式會自動檢查正式版更新，在「設定與行情」可手動檢查及下載安裝。更新會校驗 GitHub 提供的 SHA-256、保存目前版本備份、替換程式並重新啟動；書籤、本機素材與已儲存的使用偏好保留。更新在原安裝目錄完成，Windows 解除安裝也保留使用者資料。未儲存的模擬進度會結束。

解壓縮整份 POECraft-win-x64.zip，執行 POECraft.exe。需要 .NET Framework 4.8 與 Microsoft Edge WebView2 Runtime。程式未簽章。執行時不需要安裝 pob2。

1. 在「選擇基底」依部位建立普通裝備，或點「匯入裝備」，在視窗貼上文字後按「匯入」。亦可在遊戲內 Ctrl+C、Ctrl+Alt+C 後回到程式按 Ctrl+V，支援台服繁中及英文基底，並保留鞋子精簡匯出格式。多數值與多行複合詞綴依台服詞池辨識，Ctrl+Alt+C 可保留詞綴分組及階級。普通複製若有多種合法分組，會提示使用進階複製。遊戲前景的 Ctrl+N 快速匯入待實機驗證。
2. 在「設定與行情」按「更新台服行情」，或手動填寫各通貨折合的崇高石數量。行情僅適用台服當季普通聯盟。未儲存的裝備、報價及進度隨工作階段結束；裝備標題旁的書籤可將目前裝備存至本機，並從基底區的「書籤」依資料夾與部位載入。
3. 選一般、高階或完美，展開候選詞綴查看階級。用「模擬一次」改變模擬裝備，可復原或重置。
4. 加入目標，例如移動速度至少 25。選「試算 10,000 次」看下一步達標率。「步驟模擬」提供逐步操作，包含[深淵褻瀆、卡詞與方向預兆](docs/深淵工藝.md)及[精髓保證詞、結晶之兆與破裂順序](docs/精髓與破裂工藝.md)。「路線規劃」提供完整候選路線摘要、起始與代表達標裝備、各步前後狀態、材料、成本及成功率。混合搜尋會跨通貨等級比較，原有批次比較沿用所選等級。多數值詞綴的門檻以第一個值判斷。
5. 在「路線規劃」選擇可更換基底、關閉通貨預算，試用「比較錯詞補救與換底」。目前可比較具有血鍛詞池、三前綴三後綴的普通裝備之兩個一般詞綴與一個血鍛後綴；其他組合沿用一般混合搜尋及安全補救。選擇每一步的實際結果，查看應繼續製作、清除或換底。詳見[鐵鍛脛甲試算](docs/錯詞補救.md)。
6. 估計值受版本、權重與抽樣影響。操作前先核對遊戲內說明。切換基底或重新匯入將重置目標及模擬紀錄。

## 裝備與通貨圖片

已對應 1,828 個基底名稱及 186 種通貨／工藝材料（共 819 個不同圖示）。基底、裝備欄、工藝選單、路線及書籤使用本機預先快取圖檔。圖示 © Grinding Gear Games，來源為[流亡2編年史](https://poe2db.tw/tw/Modifiers)。POECraft 為獨立工具。本機建置會下載及校驗圖檔。公開 Release 包含圖示對照表及下載功能，首次執行由來源下載本機圖示及 Fontin 字型，完成後重新開啟程式即可完整離線顯示。Noto Sans TC 與 OFL 授權隨發布套件提供。原圖檔和 Fontin 僅保存在本機快取及本機試用包。

## 從原始碼建置

若原程式開啟中，建置改輸出至 build/POECraft-next。使用 Windows x64 PowerShell、.NET Framework 4.8、pob2（zh-TW，資料 1.0.0）。在專案根目錄執行以下指令。初次建置會取得並校驗 WebView2 SDK，透過本機 pob2 與 Python 3 下載並產生詞綴資料（需 curl）。重新取得編年史和 pob2 資料請加 -Refresh。圖片網址對照可另以 `python scripts/generate-artwork.py --refresh` 更新（需 Node.js），已生成的對照表為 web/artwork.js。建置自動執行 `node scripts/cache-artwork.js`，僅下載本機缺少或格式異常的圖檔，使用已有快取時無需連線下載圖片。生成資料存於 web/data.js，原始頁面快取於 build/poedb。

```powershell
.\build.ps1
node tests/artwork.js
node tests/advanced.js
node tests/mixed.js
node tests/recovery.js
node tests/check.js
node tests/equipment.js
node tests/import-composite.js
node tests/import-special.js
.\tests\smoke.ps1
.\tests\update.ps1
.\tests\installer.ps1
```

測試另需 Node.js 22 以上，WebView2 測試會連線台服行情頁。建置輸出在 build/POECraft 和 build/POECraft-win-x64.zip。

Windows 建置環境、快捷鍵與成交資料讀取方式參考 [poe-tw-price](https://github.com/henryaa/poe-tw-price)。[台服各部位基底與詞綴](https://poe2db.tw/tw/Modifiers)與[台服成交行情](https://poe2db.tw/tw/Economy_exalted)取自流亡2編年史。

## 從哪裡開始

- [開發規格與驗收條件](docs/開發規格.md) · [開發進度與待決事項](docs/開發進度.md) · [跨電腦開發同步](docs/開發同步.md)
- [工藝模擬引擎](docs/工藝模擬引擎.md) · [做裝規劃演算法](docs/做裝規劃演算法.md) · [台服通貨價格](docs/台服通貨價格.md)
- [介面設計](docs/介面設計.md) · [Codex 協作指引](AGENTS.md)

## 做裝模擬

![做裝模擬器](assets/mockups/做裝模擬器.png)

## 路線規劃

![路線規劃器](assets/mockups/路線規劃器.png)

## 混合搜尋試用

在「路線規劃」設定目標。開啟通貨預算時，可設定 D／C／EX 上限及三種排序策略，預設 D；關閉時仍可使用未報價材料規劃，價格不完整時以預估通貨用量比較。選「可更換基底」時，可填入從同種普通基底重建目前狀態的每輪材料費（D）。已持有的裝備不收第一次重建費。鎖詞或保留原裝備時只允許在原裝備補救。裝備改變後請重新填寫。精髓工藝詞沒有已核對的一般階級，請選「不限階級」並指定最低數值。

混合搜尋取消固定步數上限，依裝備狀態與期望代價展開至指定目標達標，顯示每步補救、重試及材料用量。為控制運算量設有狀態搜尋與預算驗算上限；深淵、重鑄和雙詞清除組合的估計另列。[計算方式與限制](docs/做裝規劃演算法.md)。可直接執行 `node tests/advanced.js` 和 `node tests/mixed.js
node tests/recovery.js`，完整詞池與匯入測試另需建置產生的 web/data.js。

Linux 安裝 Python Playwright 與 Chromium 後可執行 `python tests/browser.py`。測試會將網頁複製至暫存目錄，以合成詞池啟動本機測試頁，不更動建置資料。此測試不涵蓋 Windows WebView2、系統剪貼簿或遊戲快捷鍵。

右側通貨說明與字型均隨 Windows 套件離線提供；首次原始碼建置需要網路快取字型及圖片。Fontin 來自 [exljbris 官方免費字型](https://www.exljbris.com/fontin.html)，Noto Sans TC 為 OFL 字型，授權資訊隨本機套件提供。
