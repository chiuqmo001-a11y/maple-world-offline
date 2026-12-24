# 武器動畫載入器接入說明

這是新增式載入器，不取代 `data/v113-equipment-catalog-loader.js`，也不會自行修改角色繪圖流程。

## 接入

在 `index.html` 中，放在既有 `data/v113-equipment-catalog-loader.js` 之後載入：

```html
<script src="integration/v113-weapon-sprite-loader.js"></script>
```

如果專案不使用 `integration/` 目錄，可將此檔放到 `data/`，並相應調整 script src。

## API

```js
const weapon = await MAPLE_V113_WEAPON_SPRITES.load("01432800");
const frames = MAPLE_V113_WEAPON_SPRITES.getFrames(weapon, "swingT2");
const frame0 = MAPLE_V113_WEAPON_SPRITES.getFrame(weapon, "swingT2", 0);
```

每個 frame 的 `layers` 保留原始 `origin`、`maps`、`z`、`source`、`uol`／`linkedPath`（原始資料有提供時）、atlas `srcRect` 與繪製順序。繪圖端仍須依照角色本身的動作影格時間同步，並依 `z` 將武器放在身體前後正確層級；此 loader 不會自行推算角色手部座標或補造缺失影格。

## 注意

- 此次資料只驗證武器 `01432800`。其他武器尚未因此自動具備圖檔。
- `getFrame()` 找不到指定影格時回傳 `null`，不會以相鄰影格冒充。
- Weapon WZ 沒有獨立 frame delay，沿用角色動作時間。
- 此載入器只負責取回原始資料，不代表角色 Canvas 已完成武器合成；需在原本角色裝備繪製管線接入。
