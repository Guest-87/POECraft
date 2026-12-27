# POECraft

給《流亡黯道 2》台服玩家的 Windows 做裝模擬器與規劃器。目標是讓玩家匯入裝備、預覽通貨可能產生的詞綴，並比較達成目標所需的通貨成本與風險。

**Windows x64 試用版** 已提供鞋子試算。下方兩張圖片為概念稿，實際功能以[開發進度](docs/開發進度.md)為準。

## 執行與試用

解壓縮整份 POECraft-win-x64.zip，執行 POECraft.exe。需要 .NET Framework 4.8 與 Microsoft Edge WebView2 Runtime。程式未簽章。執行時不需要安裝 pob2。

1. 在「選擇基底」建立普通鞋子，或在遊戲內 Ctrl+C、Ctrl+Alt+C 後回到程式按 Ctrl+V。遊戲前景的 Ctrl+N 快速匯入待實機驗證。
2. 在「設定與行情」按「更新台服行情」，或手動填寫各通貨折合的崇高石數量。行情僅適用台服當季普通聯盟。關閉後不儲存裝備、報價及進度。
3. 選一般、高階或完美，展開候選詞綴查看階級。用「模擬一次」改變模擬裝備，可復原或重置。
4. 加入目標，例如移動速度至少 25。選「試算 10,000 次」看下一步達標率，或切至「路線規劃」比較多步策略。點「規劃製作步驟」可試用[深淵褻瀆、卡詞與方向預兆](docs/深淵工藝.md)，以及[精髓保證詞、結晶之兆與破裂順序](docs/精髓與破裂工藝.md)。每次比較沿用一種通貨等級。多數值詞綴的門檻以第一個值判斷。
5. 估計值受版本、權重與抽樣影響。操作前先核對遊戲內說明。切換基底或重新匯入將重置目標及模擬紀錄。

## 從原始碼建置

若原程式開啟中，建置改輸出至 build/POECraft-next。使用 Windows x64 PowerShell、.NET Framework 4.8、pob2（zh-TW，資料 1.0.0）。在專案根目錄執行以下指令。初次建置會取得並校驗 WebView2 SDK，透過本機 pob2 產生詞綴資料。重新產生請加 -Refresh。

```powershell
.\build.ps1
node tests/check.js
.\tests\smoke.ps1
```

測試另需 Node.js 22 以上，WebView2 測試會連線台服行情頁。建置輸出在 build/POECraft 和 build/POECraft-win-x64.zip。

Windows 建置環境、快捷鍵與成交資料讀取方式參考 [poe-tw-price](https://github.com/henryaa/poe-tw-price)。[台服鞋子名稱](https://poe2db.tw/tw/Boots)與[台服成交行情](https://poe2db.tw/tw/Economy_exalted)取自流亡2編年史。

## 從哪裡開始

- [開發規格與驗收條件](docs/開發規格.md) · [開發進度與待決事項](docs/開發進度.md)
- [工藝模擬引擎](docs/工藝模擬引擎.md) · [做裝規劃演算法](docs/做裝規劃演算法.md) · [台服通貨價格](docs/台服通貨價格.md)
- [介面設計](docs/介面設計.md) · [Codex 協作指引](AGENTS.md)

## 做裝模擬

![做裝模擬器](assets/mockups/做裝模擬器.png)

## 路線規劃

![路線規劃器](assets/mockups/路線規劃器.png)
