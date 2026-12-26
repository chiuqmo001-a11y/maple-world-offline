# Stage 5.1 — 現行 index.html 自動接合器

這個版本補上可直接套用於現行 V55.1.2 `index.html` 的接合程式。

## 操作
1. 解壓縮本包，將 `apply-stage5-integration.py` 放到遊戲根目錄。
2. 將 Stage5 內 `zakum-world-boss.js`、`zakum-encounter.js`、`zakum-animation-index.json`、`assets/` 放在 `data/zakum/`。
3. 在遊戲根目錄執行：
   `python3 apply-stage5-integration.py index.html`
4. 程式會先確認每個接合錨點都唯一；若不吻合，會停止而不改檔。成功時會建立 `index.html.before-zakum-stage5` 備份。

## 本版接入
- 只在 `280030000` 清除普通怪物並啟動炎魔。
- 其他地圖會停止炎魔。
- 在既有世界座標 Canvas 內繪製。
- 點選部位後，普通攻擊與 `mapleforest:cast-skill` 都送入炎魔核心。
- 目標資訊沿用既有戰鬥面板文字區。

## 重要測試界線
- 現有 `data/map-drop-runtime.js` 確實監聽 `mapleforest:monster-defeated`，並透過 `MapleForestRewards.addExp/addGold` 處理獎勵；炎魔擊破事件沿用這條管線。
- 目前本版不含炎魔主動攻擊 AI／技能命中時序，因此不會擅自扣玩家 HP。
- `x:0,y:-210,scale:.72` 是依地圖平台推定的初始錨點，必須進入遊戲目視校正。
- 手臂繪製順序仍為 body → arm ID 升序，尚未逐動作驗證遮擋。
- 不會自動推送 GitHub 或部署。
