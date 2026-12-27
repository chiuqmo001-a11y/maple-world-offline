# MapleForest EMS 113 WZ ID / Item Icon Audit

## Scope

This is a staging-only continuation branch. The `main` branch is not modified.

- Project: MapleForest 楓之谷放置 RPG.
- Supplied `Item.wz` and `Character.wz` parsed with `libwz 0.1.1` WebAssembly.
- Detected MapleVersion: EMS (enum 1), WZ version 113.
- The game-internal `v113-item-*` identifiers are never treated as raw WZ IDs.

## Current crosswalk

The current game data contains 2,005 inventory item records and 1,368 distinct monster-drop internal IDs.

| Scope | Unique-name candidates | Ambiguous | Unmatched |
|---|---:|---:|---:|
| Inventory item records | 1,489 | 199 | 317 |
| Monster-drop IDs | 1,030 | 164 | 174 |

The 1,489 inventory candidates consist of 1,401 Character.wz equipment candidates and 88 Item.wz item candidates.

The 1,030 drop candidates consist of:
- 981 Character.wz equipment candidates.
- 49 Item.wz item candidates.

These are exact unique-name crosswalk candidates, not a claim that every internal ID has been independently verified. Ambiguous and unmatched entries intentionally receive no guessed WZ ID or fake icon.

All 1,401 equipment candidate IDs are present in the existing `data/v113-character-gear-source-index.json`. Ten sample gear JSON files across Cap, Coat, Pants, Weapon, Shoes, Glove, Cape, Shield, Longcoat and Accessory were checked: each raw WZ ID matched the JSON itemId and each had an icon srcRect and atlas URL.

## Staged code changes

- `data/ems113-item-crosswalk.js`: 2,005 inventory-item crosswalk records with source region/version, raw WZ ID, category, match method/status and existing gear JSON path.
- `data/map-drop-runtime.js`: removes the star/emoji/generic image fallback; loads Character.wz icons only after validating the returned raw WZ ID; adds proximity auto-pickup through the existing inventory API; removes the manual pickOne/hitTest surface.
- `data/inventory-bag-bridge.js`: asynchronously loads validated Character.wz icons, shows quantity and source, and expands item details on row tap. It does not display an internal sourceId as a raw WZ ID.
- `index.html`: loads the crosswalk before map-drop runtime, removes the pointer-triggered manual pickup call, and calls proximity pickup from the world step loop.

The Item.wz icon extraction is included in the separate offline audit pack. Its 49 drop-item icon atlas is not yet embedded in this branch, so Item.wz-only entries currently remain without a displayed icon rather than using a placeholder.

## Verification performed

- JavaScript syntax checks passed for the staged map-drop runtime, bag bridge and crosswalk.
- Simulated monster defeat created a ground drop.
- Simulated distant player position did not pick it up.
- Simulated nearby position picked it up automatically.
- Repeated pickup of the same item stacked the quantity in the existing inventory API.
- Simulated Character.wz icon lookup validated raw WZ ID and drew the expected atlas crop.
- Main-branch copies of `index.html` and `data/map-drop-runtime.js` were confirmed unchanged.

## Not yet complete

- Resolve 164 ambiguous and 174 unmatched drop IDs using additional source/version evidence.
- Integrate the 49 Item.wz drop icons (and the remaining Item.wz candidates) into the game's static offline assets.
- Run an actual iPhone Safari gameplay test. The checks above are static and simulated tests, not a device test.
- Do not merge this branch until the remaining image assets and iPhone Safari behavior have been verified.


## 2026-12-27：完整道具圖鑑／地圖掉落整合進度
- 已在本分支更新：
  - `data/v113-equipment-catalog-loader.js`：載入 EMS 113 Item.wz 全部 6,035 筆名稱／道具資料；載入離線圖示索引（若素材尚未放入，保留警告並繼續載入其他功能）。
  - `data/catalog-equipment-bridge.js`：資料圖鑑新增 Item.wz 道具分類，支援分類、搜尋、小圖示及單件「放入背包」。
  - `data/quest-reward-wallet.js`：背包查找器可辨識 EMS 113 原始 WZ 道具 ID。
  - `data/inventory-bag-bridge.js`：背包小圖改用本機 Item.wz／Character.wz atlas index；既有 Character gear JSON 作 fallback。
  - `data/map-drop-runtime.js`：怪物掉落物在地圖生成；楓幣不再直接入帳，改為地圖楓幣掉落，人物靠近後自動拾取並入帳。
- 離線素材包：`MapleForest_遊戲道具圖鑑_完整圖示整合素材.zip`，包含 Item.wz 5,598 張及 Character.wz 5,233 張 info/icon 的 32×32 sprite atlas，共 178 張 atlas PNG，以及 `data/ems113-wz-icon-index.json`。
- 素材包需合併至 repo 根目錄的 `assets/` 與 `data/`；目前 GitHub 分支程式已更新，但這次對話尚未把 ZIP 內的二進位 atlas PNG 與 JSON index 上傳至 repo，因此未安裝素材前，新增 Item.wz 圖鑑會顯示缺圖提示，原有 Character gear JSON fallback 保留。
- 現有怪物資料：435 monsters、4,879 drop rows、1,368 unique drop item IDs；未唯一對應到 raw WZ ID 的道具仍保留無圖狀態，不猜測 ID。
- 驗證：本次修改的五個 JS 檔通過 JavaScript syntax compilation；尚未做完整瀏覽器流程或 iPhone Safari 實機測試。
- 只更新 `work/ems113-item-id-icon-audit`；未修改 main、未合併。


## 2026-12-27 follow-up: five additional EMS 113 equipment drop mappings

Five legacy drop IDs are now tied to local EMS 113 Character.wz gear records. All target JSON files and atlas images exist in the repository; runtime image paths remain local/offline.

| Legacy ID | Legacy name | EMS 113 WZ ID | EMS 113 WZ name | Category |
|---|---|---:|---|---|
| v113-item-940 | 魔法手套 | 01082019 | 魔法手套 | Glove |
| v113-item-1189 | 褐敏捷褲 | 01060038 | 褐敏捷之褲 | Pants |
| v113-item-1187 | 黑褐敏捷褲 | 01060037 | 黑褐敏捷之褲 | Pants |
| v113-item-845 | 綠棉製長裙 | 01061011 | 綠棉製緊身裙 | Pants |
| v113-item-73 | 白色工地手套 | 01082002 | 工地手套 | Glove |

Evidence:
- 魔法手套 has two exact-name candidates, but the legacy record uses `gloveId`; only `01082019` is a Glove. The Weapon candidate `01472063` is excluded.
- 褐敏捷褲 and 黑褐敏捷褲 correspond to WZ IDs `1060038` and `1060037`; the EMS 113 source contains those same IDs in the Pants slot. Cross-region listing: https://bingfong.com/wz/217.3/item.html.
- 綠棉製長裙 is listed as a classic level-8 skirt; the cross-region WZ listing identifies `1061011` as 綠棉製緊身裙, and EMS 113 contains that ID in Pants. Sources: https://maple.yampiz.com/tw/w/strategy-equipment?e=pa and https://bingfong.com/wz/217.3/item.html.
- 白色工地手套 is documented as a level-10 glove; the classic item code is `1082002`, present in EMS 113 Character.wz as a Glove. Sources: https://maple.yampiz.com/tw/p/strategy-equipment/gl_0001 and https://forum.ragezone.com/threads/wg-maker.405013/.

Updated monster-drop audit target: 3,122 resolved Character.wz equipment entries, 658 ambiguous entries, and 75 unmatched entries. Remaining ambiguous and unmatched records stay excluded until independently verified.


## 2026-12-27 follow-up: verified Silver Armor and Court Robe drops

| Legacy ID | Legacy name | EMS 113 WZ ID | EMS 113 WZ name | Category |
|---|---|---:|---|---|
| v113-item-397 | 銀製鎧甲 | 01051016 | 銀制鎧甲 | Longcoat |
| v113-item-647 | 青宮庭之袍 | 01050052 | 青仙白宮 | Longcoat |
| v113-item-648 | 赤宮庭之袍 | 01050051 | 赤仙白宮 | Longcoat |

Evidence:
- 銀製鎧甲 is the level-35 Silver Armor / 銀制鎧甲, WZ item ID `1051016`; EMS 113 has the same ID in the Longcoat slot. Sources: https://bingfong.com/wz/217.3/item.html and https://piglife.tw/maplestory-classic/armors/.
- 青宮庭之袍 and 赤宮庭之袍 are level-50 male Archer suits. The Red listing explicitly gives the alias 赤仙白宮; EMS 113 WZ lists 赤仙白宮 as `1050051` and 青仙白宮 as `1050052`. Sources: https://maple.yampiz.com/en/w/strategy-equipment/su_ar and https://bingfong.com/wz/217.3/item.html.
- Each target has a local Character.wz JSON and atlas image. The browser workflow checks ground rendering, backpack icon rendering, and automatic pickup for all three.

Updated full monster-drop audit target: 3,134 resolved Character.wz equipment entries, 658 ambiguous entries, and 63 unmatched entries. These three Longcoat IDs account for 12 drop-table rows (4 Silver Armor, 5 Blue Court Robe, 3 Red Court Robe).


## 2026-12-27 follow-up: Green Able Armor drop mapping

| Legacy ID | Legacy name | EMS 113 WZ ID | EMS 113 WZ name | Category |
|---|---|---:|---|---|
| v113-item-572 | 綠皮製旅行服 | 01041008 | 皮製旅行服 | Coat |

The legacy item drops from 刺菇菇. The classic item database lists 皮製旅行服 (English: Green Able Armor) with the same monster as its drop source, and EMS 113 Character.wz contains the same item code `1041008` in the Coat/top slot. Source: https://treelazy.com/artale/item/%E7%9A%AE%E8%A3%BD%E6%97%85%E8%A1%8C%E6%9C%8D. The extracted local Character.wz JSON and atlas image are present, so the ground-drop and backpack icon tests use local assets.
Updated full drop audit target: 3,135 resolved Character.wz equipment entries, 658 ambiguous entries, and 62 unmatched entries.


## 2026-12-27 follow-up: Achilles Axe and Red Kasa Crossbow

| Legacy ID | Legacy name | EMS 113 WZ ID | EMS 113 WZ name | Category |
|---|---|---:|---|---|
| v113-item-1606 | 阿基里斯斧 | 01442044 | 阿基里斯斧矛 | Weapon |
| v113-item-1655 | 紅可撒之弩 | 01462018 | 可撒之弩 | Weapon |

Evidence:
- 阿基里斯斧 is a level-100 polearm with +102 attack; its classic item page lists 藍翼龍 as a drop source. EMS 113 WZ ID `1442044` is 阿基里斯斧矛, a level-100 polearm with +102 attack, and the legacy drop table also lists 藍翼龍. Sources: https://maple.yampiz.com/tw/m/strategy-equipment/pi_0032 and https://bingfong.com/wz/217.3/item.html.
- 紅可撒之弩 is a level-90 crossbow requiring STR 90 / DEX 255; its classic item page lists 赤翼龍、短刃龍戰士、拉圖斯、Zakum among its drops. EMS 113 WZ ID `1462018` is 可撒之弩 with the same level and stat requirements; the WZ list distinguishes it from 黃色可撒弩 (`1462022`). The local EMS icon is used. Sources: https://maple.yampiz.com/en/m/strategy-equipment/cb_0019 and https://bingfong.com/wz/217.3/item.html.
- Both targets have local Character.wz JSON and atlas images. Browser coverage now tests their ground-drop rendering, backpack icons, and automatic pickup.

Updated full drop audit target: 3,140 resolved Character.wz equipment entries, 658 ambiguous entries, and 57 unmatched entries.


## 2026-12-27 follow-up: Blue Dragon Staff

| Legacy ID | Legacy name | EMS 113 WZ ID | EMS 113 WZ name | Category |
|---|---|---:|---|---|
| v113-item-1789 | 青龍 | 01382051 | 青龍之杖 | Weapon |

The classic item record lists 青龍 with LUK +3, attack +108, magic attack +178, fast attack speed, and the same elemental bonuses recorded by the legacy item description. EMS 113 Character.wz contains 青龍之杖 at WZ ID `1382051` with matching base stats, job/level requirements, and the local weapon sprite. The legacy monster drop source is 黑道長老. Source for the classic item stats: https://rapget123.blogspot.com/.
The browser workflow now verifies this item’s ground icon, backpack icon, and automatic pickup using the local atlas.
Updated full drop audit target: 3,141 resolved Character.wz equipment entries, 658 ambiguous entries, and 56 unmatched entries.


## 2026-12-27 follow-up: Paladin skill-book drop

| Legacy ID | Legacy name | EMS 113 WZ ID | EMS 113 WZ name | Category |
|---|---|---:|---|---|
| v113-item-1933 | [聖騎士] 聖靈之劍/棍技能書Lv20 | 02290018 | [技能書]聖靈之劍 | Consume |

EMS 113 has separate Sword and Blunt skill-book records (`02290018` and `02290019`), but their extracted icon PNGs are byte-identical. The legacy combined Sword/Blunt skill-book drop therefore uses `02290018` as the shared local icon source. The drop remains an ordinary Consume item and is now included in the browser ground-icon, backpack-icon, and automatic-pickup coverage.
Updated full drop audit target: 1,026 resolved Item.wz entries, 3,141 resolved Character.wz equipment entries, 658 ambiguous entries, and 54 unmatched entries.


## 2026-12-27 follow-up: Golden Hammer and Fairy Hammer

| Legacy ID | Legacy name | EMS 113 WZ ID | EMS 113 WZ name | Category |
|---|---|---:|---|---|
| v113-item-1545 | 黃金鎚 | 01422023 | 黃金錘 | Weapon |
| v113-item-1546 | 妖精之鎚 | 01422024 | 妖精之錘 | Weapon |

The WZ names differ only by the traditional character 鎚/錘. Each name has three EMS 113 WZ variants, but all three variants share identical atlas PNG bytes:
- 黃金錘: `01422015`, `01422019`, `01422023` all use atlas SHA `3b374cd800c0135efafabd54026ca366caa792b2`.
- 妖精之錘: `01422016`, `01422020`, `01422024` all use atlas SHA `f56922bfc5b02b402f2822ac88edebe2f2b132d0`.
The crosswalk uses `01422023` and `01422024` as canonical IDs; ground-drop and backpack tests verify the local images and pickup behavior.
Updated full drop audit target: 1,026 resolved Item.wz entries, 3,148 resolved Character.wz equipment entries, 658 ambiguous entries, and 47 unmatched entries.
