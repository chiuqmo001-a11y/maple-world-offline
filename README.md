# 三支槍 01432800 — EMS v113 原始武器動畫素材

- 來源：`Character.wz/Weapon/01432800.img`
- 區域／版本：EMS v113
- 動作：14 組
- 動作影格節點：39
- 原始 Canvas：33 個動作 Canvas + 2 個 icon Canvas，共 35 個，已打包成一張 atlas。
- 每個影格保留 WZ 原始 `origin`、`map`（WZ 原本有提供的 `hand`／`navel`）、`z`、來源路徑及 atlas 區域。
- 6 個 UOL 影格保留原始連結資訊；未複製成假造的新影格。
- atlas 的 39 個 frame 區域及 2 個 icon 區域均通過邊界檢查。
- Weapon WZ 未提供獨立 frame delay；應沿用角色對應動作的原始影格時間。
- 沒有自行補畫、推算或替換原始影格。

## 檔案
- `gear/Weapon/atlas/01432800.png`
- `gear/Weapon/items/01432800.json`
- `gear/Weapon/index.json`
- `integration/v113-weapon-sprite-loader.js`（新增式載入器）
- `integration/INTEGRATION.md`（角色繪圖管線接入說明）

## 尚未完成的部分

素材已完成匯出及結構檢查，但尚未寫入 GitHub 分支，也尚未接入 `index.html` 的實際角色 Canvas 繪圖管線。因此不能把這個素材包視為已完成遊戲內武器顯示。接入時需按原始 `z` 層級繪製，並使用角色動作時間同步。


## 本階段新增
- `gear/Weapon/character-hand-anchors.json`：從原始 EMS v113 `Character.wz/00002000.img`（男）與 `00002001.img`（女）匯出角色動作的 `hand` 錨點與 `delay`。
- `integration/v113-weapon-renderer.js`：新增 `drawSyncedFrame()`，使用角色同名 action/frame 的原始手部錨點定位武器；回傳角色原始 `delay`，供遊戲主動畫排程同步。
- `weapon-preview.html`：獨立預覽 01432800 的 14 組原始動作，可逐格檢查 origin／hand／z／order。預覽播放間隔僅供檢視，不代表遊戲內真實影格時間。

## 遊戲內接通狀態
此階段已取得男／女角色原始動作的手部錨點：01432800 的 14 組武器動作共 39 格，兩種角色 body 都有 39/39 對應錨點。橋接函式已可用同名 action/frame 取用角色原始 hand anchor 與 delay。仍需將 `drawSyncedFrame()` 插入遊戲現有角色 Canvas 合成循環；目前不宣稱已完成遊戲內顯示。
