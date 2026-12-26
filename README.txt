《楓葉森林》V55.0 單人外部素材架構版

本版由 V54.2.7 延伸。已將 HTML 內嵌的 data:image base64 圖片抽離為 assets/inline/ 下的外部圖片，並將原引用改為相對路徑。

部署時：index.html 與 assets/inline/ 必須保持相對位置；另需將 V54.2.7 七類服裝素材包解壓成 gear/，與 index.html 同層。

重要：目前此階段只完成 HTML 內嵌圖片外部化及路徑替換，尚未把所有 JavaScript 模組拆檔，也尚未進行瀏覽器/手機實機驗收。

建議先將 index.html + assets/inline/ 放入 GitHub 專案；七類服裝素材約 1.1GB 解壓、超過 20 萬張 PNG，不建議直接全部塞入一般 GitHub Pages repository，後續需規劃素材 CDN / 物件儲存或分批載入方案。


V55.0.2 角色／裝備載入修正紀錄
1. 以 V55.0 第二階段 ZIP 為基礎，保留原有 HTML、data/ JavaScript、地圖、怪物及全部 assets。
2. 修正 data/mob-runtime.js 的 getImage：允許直接載入 assets/inline/ 相對路徑，避免已存在的角色／裝備 PNG 因不在映射表而回傳 null。
3. 從本 ZIP 原有 data/rebuild-data.js 的 Character.wz v113 spriteLayers 建立 1240 份 gear JSON，僅包含已存在的單張 stand1/0 靜態圖層；沒有捏造其他動作影格。
4. 目前七類索引總數 3,439 件；本次可直接建立 JSON 的原有圖層為 Cap 387、Coat 219、Pants 208、Shoes 240、Glove 186；Accessory 0、Longcoat 0。
5. Accessory、Longcoat 及其他尚無 spriteLayers 的裝備仍待原始素材來源補齊；本版不宣稱七類服裝已完整。
6. 攻擊動畫的 assets/inline/ 載入路徑已在角色圖片載入器處修正；仍須 iPhone Safari 實測，未宣稱實機驗收通過。
7. 請先部署到測試分支或備份，不要直接覆蓋正式版；部署後驗證角色攻擊、五類裝備、地圖及怪物。


V55.0.3 原始 Character.wz 直接提取補齊紀錄
1. 本版直接讀取使用者提供的 Character.wz；WZ header/version detector 回報 EMS v113，使用 EMS IV 解析成功。
2. 七類資料夾共 3,439 個 .img：Cap 920、Accessory 519、Coat 462、Longcoat 513、Pants 385、Shoes 410、Glove 230。每個 .img 均建立對應 gear/<Category>/items/<fileId>.json。
3. 直接保留 WZ 的 action、frame、layer、origin、map、z 與畫布尺寸。總計 407,291 個角色裝備圖層引用、約 6,878 個 icon/iconRaw 畫布。
4. 以每件裝備獨立 PNG atlas 壓縮素材檔案數；每個 layer 的 srcRect 指向該裝備 atlas。data/mob-runtime.js 已新增 srcRect 裁切繪製，舊有非 atlas 圖層仍走原本完整圖片繪製。
5. Accessory 中 218 件、Cap 1 件、Shoes 1 件、Glove 1 件在原始 Character.wz 只有 info/icon，沒有角色動作畫布；保留其 JSON 與 icon，不虛構穿戴影格。
6. ZMap layer order 依 MapleStory zmap reference 建立；accessoryFaceOverCap 在該參考表中沒有獨立條目，暫以相近的 accessoryFaceOverFaceBelowCap 順序處理，並在 JSON 標示 orderEstimated。
7. 這是素材與程式整合候選版，尚未完成 iPhone Safari 實機驗收。請先部署到測試分支，確認攻擊動畫、裝備顯示、地圖與怪物，再決定是否替換正式版。

ZMap source: https://github.com/diamondo25/mapler.me/blob/master/trunk/website/inc/zmap.php
Layer order follows the named ZMap stacking sequence; accessoryFaceOverCap is the only marked estimated order and needs visual confirmation.
