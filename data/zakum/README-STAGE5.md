# Stage 5 — 殘暴炎魔 Encounter Core

本包接續 Stage 4 動畫資源，新增「可分部位管理動畫／選取框」及「九部位戰鬥結算核心」。

## 內容
- `zakum-world-boss.js`：Stage 5 renderer。新增每個部位獨立動作、顯示/隱藏、畫面命中測試及部位範圍查詢。
- `zakum-encounter.js`：戰鬥核心。八隻手臂各自保存 HP；手臂全部擊破前，本體不可受傷；傷害仍委託既有 `MapleForestMapCombat.hit()`；擊破時送出既有 `mapleforest:monster-defeated` 事件，避免另造 EXP 管線。
- `zakum-animation-index.json`、`assets/`：Stage 4 原始動畫資料。

## 放置位置
將 `zakum-world-boss.js`、`zakum-encounter.js`、`zakum-animation-index.json` 和 `assets/` 放到遊戲 `data/zakum/`。

## index.html 接合點
在既有 `data/mob-runtime.js` script 後載入：
```html
<script src="data/zakum/zakum-world-boss.js"></script>
<script src="data/zakum/zakum-encounter.js"></script>
```

既有主要 inline script 中，確認 `MapleForestMapCombat` 已可用後加入：
```js
window.MapleForestZakumWorldBossReady =
  window.MapleForestZakumWorldBoss.load('data/zakum/zakum-animation-index.json','data/zakum/')
    .catch(error => { console.error('Zakum load failed', error); return false; });
```

在 `resetWorldMobInstances()` 最前面（菇菇村判斷之前）加入：
```js
if (String(current?.id) === '280030000') {
  worldMobInstances = [];
  selectedWorldMob = null;
  window.MapleForestZakumEncounter.start({x:0,y:-210,scale:.72});
  worldMobNotice = '殘暴炎魔｜先破壞八隻手臂';
  updateWorldMobTargetLabel();
  return;
}
window.MapleForestZakumEncounter.stop();
```
注意：`x:0,y:-210` 是依地圖中心平台的暫定錨點，仍需在實際畫面檢查，不代表已完成視覺校準。

在 `drawScene()` 的世界座標轉換區，緊接 `drawWorldMobInstances(last);` 後面加入：
```js
if (window.MapleForestZakumWorldBoss?.isActive())
  window.MapleForestZakumWorldBoss.draw(ctx,last);
```

在既有 `canvas.addEventListener('pointerdown',...)` 內，計算出 `wx`、`wy` 後，於一般怪物選取之前加入：
```js
if (String(current?.id) === '280030000' &&
    window.MapleForestZakumEncounter?.isActive()) {
  const partId = window.MapleForestZakumEncounter.selectAt(wx,wy,performance.now());
  if (partId) {
    selectedWorldMob = null;
    worldMobNotice = '殘暴炎魔部位 '+partId+'｜已選取';
    updateWorldMobTargetLabel();
    return;
  }
}
```

在 `attackSelectedWorldMob()` 函式開頭（死亡／冷卻檢查後、尋找一般 mob 前）加入：
```js
if (String(current?.id) === '280030000' &&
    window.MapleForestZakumEncounter?.isActive()) {
  const id = window.MapleForestZakumEncounter.getSelected();
  const result = id ? window.MapleForestZakumEncounter.hit(id) : {ok:false,message:'請先點選炎魔手臂。'};
  worldMobNotice = result.message || (result.killed ? '部位已擊破' : `造成 ${result.damage||0} 傷害`);
  updateWorldMobTargetLabel();
  return;
}
```

在 `mapleforest:cast-skill` 事件監聽器內，計算出 `damage` 後、原本尋找普通怪物之前加入：
```js
if (String(current?.id) === '280030000' &&
    window.MapleForestZakumEncounter?.isActive()) {
  const id = window.MapleForestZakumEncounter.getSelected();
  const result = id ? window.MapleForestZakumEncounter.hit(id,damage,d.name) : {ok:false,message:'請先點選炎魔手臂。'};
  d.result = result;
  worldMobNotice = result.message || `${d.name} 造成 ${result.damage||0} 傷害`;
  updateWorldMobTargetLabel();
  return;
}
```

## 已知尚未完成的項目
- 這是 Encounter Core + 精準接合片段，不是已修改的整份 `index.html`。
- 目前手臂／本體血量與攻擊結算核心已備妥，但尚未在遊戲中跑過。
- 手臂前後遮擋順序仍暫用 body → arm ID 升序，必須在實際畫面逐動作檢查。
- Boss 主動攻擊、技能預警／範圍傷害、進場傳送與離場流程、Boss 專用 HP UI 尚未接入。
- `mapleforest:monster-defeated` 事件會交由遊戲現有獎勵處理器；實際是否正確給 EXP／楓幣仍須在遊戲測試驗證。
- `MapleForestMapCombat.hit()` 必須可讀取 8800002–8800010 的資料（目前已在 `data/wz-gameplay-data.js`）。
- 未修改 GitHub `main`，未部署。

## 檢查
執行：
```bash
node --check zakum-world-boss.js
node --check zakum-encounter.js
```
