楓葉森林角色狀態欄修改檔

本補丁依照使用者上傳的 MapleForest_V55.1.1 專案製作。

檔案：
1. index.html
2. data/mob-runtime.js

上傳方式：
1. 先保留 GitHub 原始版本，不要刪除或覆蓋整個專案。
2. 在 GitHub 專案根目錄替換 index.html。
3. 在 data 資料夾內替換 mob-runtime.js。
4. 其他檔案與素材維持原樣。

本次修改：
- 角色面板加入並排 HP（紅）、MP（藍）、EXP（黃）三條狀態欄。
- 三條狀態欄使用角色 state 同一份資料更新。
- 新增角色 MP/maxMp，初始值為 100/100。
- 舊存檔若沒有 MP 欄位，載入時補成 100/100；若原存檔有 MP，則保留原值。
- 修正舊存檔 HP=0 時被錯誤回復成 100 的問題。
- 狩獵與地圖戰鬥獲得 EXP 改走同一個 addCharacterExp()。
- 狩獵系統仍保留，沒有刪除或隱藏。

重要限制：
- 技能系統尚未建立，因此 MP 目前只建立資料與顯示，不會被技能消耗。
- 專案內尚未找到正式 EXP 升級曲線或升級流程。EXP 條目前以「累積 EXP 顯示刻度 1000」呈現視覺進度；這不是升級門檻，也不會自動升級。正式升級規則需待遊戲規格確認後再接入。
- MP 初始 100/100 是本次角色資料的暫定基礎值，未來可依職業/角色屬性調整。

檢查：
- data/mob-runtime.js 已通過 Node.js 語法檢查。
- index.html 內 6 段 inline JavaScript 已通過 Node.js 語法檢查。
- HTML ID 檢查：沒有重複 ID；HP/MP/EXP 與三個填充條 ID 均存在。
- 舊存檔相容測試：MP 欄位自動補值、HP=0 保留、既有 EXP/等級保留、共用 EXP 累加函數通過。
- 尚未執行 iPhone Safari 真機測試，也未完成完整瀏覽器遊戲流程測試。


【地圖狀態欄位置修正】已撤回前一版錯誤的 canvas 內插入方式。HP／MP／EXP 現在放在世界地圖操作控制區下方、worldStatus 上方，採正常文件流排版，不覆蓋 canvas，也不改動地圖容器巢狀結構。請只使用本包 index.html 與 data/mob-runtime.js。
