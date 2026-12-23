楓葉森林｜WZ 怪物與道具資料整合包
來源：EMS 113 的 Mob.wz、Item.wz、String.wz

內容
- wz-gameplay-data.js：完整 WZ 資料及自動合併程式。
- 怪物 1,700 筆；1,700 筆名稱均已由 String.wz 對上。
- Item.wz 實際解析出 6,035 筆項目（含消耗品、其他道具、商城道具、寵物、安裝道具及 Special 類別）。
- 其中 5,463 筆名稱已由 String.wz 對上；572 筆沒有可用名稱，保留來源 ID，不自行命名。Special 類別使用來源路徑組合 ID，避免把子項目序號誤當成遊戲道具 ID。
- 63 筆怪物在 Mob.wz 中沒有 EXP 欄位；若原遊戲已有對應自訂 EXP，整合程式保留原值，否則保持空值。
- 105 筆怪物沒有 speed；其中 99 筆有 flySpeed，另外 6 筆兩者皆無，沒有臆造移動速度。
- 楓幣掉落值不在本次提供的 WZ 檔案中；保留遊戲既有 custom_v61_balance 計算方式，不冒稱為 WZ 原始掉落。

安裝方式
1. 將 wz-gameplay-data.js 放進 GitHub 專案的 data/ 資料夾。
2. 在 index.html 的 script 載入區，放在 data/mob-index-04.js 之後、data/mob-runtime.js 之前加入：
   <script src="data/wz-gameplay-data.js"></script>
3. 保留既有 mob-index、mob-blob、map-index、scenes 檔案，不要替換或刪除。
4. 重新載入遊戲後，資料會先合併，再由既有 mob-runtime 戰鬥流程讀取。

整合方式
- 對有既有動畫索引的 328 隻怪物，以 mobId 對接 Mob.wz 數值；保留原有掉落表、地圖關聯與重生設定。
- 其餘 WZ 怪物加入狩獵資料目錄；沒有動畫索引的怪物不會被假裝有動畫。
- 原本不在 328 隻動畫索引內的自訂怪物會保留。
- Item.wz 項目加入現有 items 資料，不改寫普通裝備資料。
- 不修改 677 張地圖，不改寫怪物動畫索引或動畫 Blob。

注意
這是資料接入檔，尚未代表 GitHub main 已更新。必須將檔案加入 data/ 並在 index.html 加入 script 標籤後，才會在網站執行。
