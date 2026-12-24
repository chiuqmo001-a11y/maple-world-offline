# Whole-game Ordinary Equipment Integration — V1

Date: 2026-12-24
Branch: equipment-system-fixed-v1

## User scope

The ordinary-equipment system is not a standalone bag or character-screen feature. The same item registry and canonical ownership/equipment state must be used across the whole game:

1. Character creation and starter equipment.
2. Character equipment panel and paper-doll rendering.
3. The existing list-based backpack UI (preserve its two-column, 60-items-per-page presentation; do not add a second bag).
4. Shop purchase and sale.
5. Item/equipment encyclopedia and search.
6. Map monster drop tables, ground drops, and pickup.
7. Quest rewards, fixed rewards, admin/test grants, and save/load.

Fashion is explicitly deferred until ordinary equipment is complete.

## Canonical domain model

### Item registry

Every item has one stable canonical ID. Ordinary equipment IDs from the EMS v113 catalog are retained as `v113-wz-<WZ ID>`; existing legacy IDs remain valid aliases and must not be rewritten in player saves. The registry resolves legacy IDs to canonical item records without creating duplicate owned items.

Each item record carries source-backed name, WZ ID, item type, one of the 11 supported equipment slots when wearable, requirements, stats, price, description/source status, and appearance metadata. Missing source text is visibly marked; no names, descriptions, stats, or sprite paths are fabricated.

### Canonical character state

One saved character state owns:
- `inventory[]`: all owned items, including equipment and ordinary consumables/materials; quantity/unique-instance semantics are retained from the existing game rules.
- `equipped{}`: exactly the 11 ordinary equipment slots.
- `fashion{}`: reserved for the later fashion phase; it is not a second inventory.
- currency and character progression.

The current backpack is a list-based UI (`#bagList`) rendered in two columns, with 60 entries per page (`PAGE_SIZE=60`). Keep this existing list-and-pagination presentation; do not redesign it as a six-cell bag. The six-slot wording in the equipment panel refers to legacy equipment data, not backpack capacity. Do not silently discard overflow, stack counts, unique items, or legacy IDs.

### Required domain operations

All callers use the same controller:
- `getItem(itemId)`, `searchItems(query, filters)`
- `getInventory()`, `addInventoryItem(itemId, quantity, source)`, `removeInventoryItem(itemId, quantity, source)`
- `equip(itemId, slot?)`, `unequip(slot)`
- `getEquipped()`, `getStats()`
- `grantItem(itemId, quantity, source)`
- `save()`, `load()`, `getMigrationStatus()`

Operations must validate item existence, quantity, slot compatibility, requirements, ownership, and capacity policy. Failed shop purchases must not consume currency; failed item grants must not silently disappear.

## Module integration contract

| Game surface | Required integration |
|---|---|
| Character creator | Pending creator form; starter equipment granted through the shared grant operation only after confirmed character creation. |
| Equipment panel | Reads/writes the canonical `equipped` map; no independent equipment state. |
| Paper-doll renderer | Reads the canonical ordinary `equipped` map and uses original WZ action/frame layers. Missing frames are reported; base character actions remain intact. |
| Backpack | Displays the canonical `inventory[]`; equip, unequip, use, discard, and search all call the shared controller. Keep the existing list-and-pagination UI. |
| Shop | Lists the canonical item registry; buy grants to canonical inventory; sell removes from canonical inventory; uses the existing wallet and refunds atomically on grant failure. |
| Encyclopedia | Reads the same item registry, including all 2,942 ordinary catalog entries; shows source-backed names, descriptions, stats, slot, requirements, WZ ID, and whether an appearance asset is available. It does not grant ownership merely by viewing an entry. |
| Map drops | Drop tables store canonical item IDs (or a resolvable legacy alias); ground pickup grants through the shared controller. A successful pickup removes the ground drop; a failed grant leaves it on the map. |
| Quests/rewards | Equipment and item rewards use the same grant operation and emit a single inventory-changed event. |
| Save/load | One canonical save object; preserve all pre-existing save keys and create a recoverable snapshot before any migration. No automatic destructive migration. |

## Current repository audit (important)

The current code already has a substantial shared-state foundation; the earlier audit incorrectly treated several APIs as absent because it did not trace the complete `index.html` script order:

- `data/mob-runtime.js` is loaded before the shop and reward modules. It owns the character state, local save/load, 11 equipment slots, backpack rendering, equipment rendering, and encyclopedia rendering. It exposes `MapleForestCharacterState` with inventory add/remove and stat/vital operations.
- The backpack is **not six cells**: `#bagList` is a two-column list with 60 entries per page. The phrase “six slots” in the equipment-panel text describes the old equipment data, not bag capacity.
- `data/quest-reward-wallet.js` exposes `MapleForestInventory` as a wrapper over the same `MapleForestCharacterState` inventory. Quest rewards and map-drop pickup therefore already target the same character-owned inventory when item resolution succeeds.
- The quest reward wallet now resolves against the live `resources.items`, `resources.equipment`, and ordinary catalog arrays, rather than only the pre-loader snapshot. Unrecognized legacy reward rows remain in the wallet and are retried once on `mapleforest:catalog-ready`; they are not discarded just because the asynchronous catalog was not ready at first load.
- `data/shop-runtime.js` uses `MapleForestCharacterState` for equipment and `MapleForestInventory` for other items; it uses `MapleForestRewards` for currency. Its catalog-ready refresh handles the asynchronous ordinary catalog append.
- `data/map-drop-runtime.js` persists ground drops separately under `mf_map_ground_drops_v1`, but picked-up items are granted through the shared inventory wrapper. The ground-drop list is world state, not a second player bag.
- Ordinary equipment catalog/encyclopedia rendering and backpack equip actions are implemented inside `mob-runtime.js`. The separate `data/paperdoll-renderer.js` file is not in the current script list; the active character drawing path is in `mob-runtime.js`.
- The main character save key is `mapleForestFormalGearTestAlpha8`; the legacy equipment key is `mf_formal_equipment_runtime_v1`. The reward wallet, quest progress, and map progression have separate auxiliary keys. These must be preserved during any future migration.
- Legacy equipment IDs that cannot currently resolve are moved into the owned inventory as raw IDs rather than dropped; the backpack now displays them as “未識別道具（資料保留）” so they remain visible for later catalog reconciliation.

Remaining gaps: item lookup and reward timing still need cross-module regression tests; the shop and map-drop flows need live transaction checks; the creator backup/restore path needs browser verification; and the paper-doll animation path needs action-by-action verification. The shared controller now exposes item lookup/search, inventory grant/removal, equip/unequip, stats, save/load, and migration status. These code paths have been committed but are not yet proven by desktop/iPhone browser tests.

## Implementation sequence

1. **Foundation:** implement one registry/state controller and explicit legacy-ID resolver; define safe save snapshot/migration behavior.
2. **Backpack + equipment:** verify the existing list-based backpack and 11-slot panel against the shared controller, including equip/unequip and stat calculation.
3. **Shop:** defer initialization until catalog readiness; use controller transactions and the existing currency wallet.
4. **Encyclopedia:** expose all ordinary catalog rows, source description status, requirements/stats, and sprite availability from the same registry.
5. **Map drops + quest rewards:** use canonical item IDs and shared grant/pickup transactions.
6. **Paper doll:** load renderer after the catalog and controller; connect ordinary equipment only; verify idle/walk/jump/attack without replacing body actions.
7. **Regression:** creator, saves, list-based backpack, shop buy/sell, encyclopedia search, map drop/pickup, quest rewards, and map/combat behavior.

## Acceptance gate

Ordinary equipment is complete only when:
- All 2,942 catalog rows are discoverable in the encyclopedia and no item ID is duplicated.
- Every item with an authoritative source name/description displays it; missing source fields are clearly marked.
- All 11 equipment slots accept only compatible ordinary equipment.
- The backpack, shop, map drops, quest rewards, and equipment panel mutate the same owned-item state.
- Currency and inventory updates are atomic on purchase/sale failures.
- Save/load preserves IDs, quantities, equipped slots, and player progress.
- The existing two-column, 60-per-page backpack list remains intact.
- Original character actions and map/combat remain functional.
- Browser regression tests pass on desktop and iPhone Safari.

## Character equipment appearance coverage audit (2026-12-24)

The report and live branch files were checked against the 2,942-row EMS v113 ordinary catalog:

- The current `MAPLE_WZ_GEAR_INDEX` has 6,878 aliases for 3,439 unique item JSON files, but only seven appearance categories are present: Cap, Accessory, Coat, Longcoat, Pants, Shoes, and Glove.
- Exact WZ-ID matching covers 1,713 / 2,942 ordinary items across those seven categories. Coverage by catalog category: Cap 391/391, Accessory 259/259, Coat 219/219, Longcoat 210/210, Pants 208/208, Shoes 240/240, Glove 186/186.
- Four ordinary categories have no appearance files/index entries in the current branch: Cape 0/95, Weapon 0/1,067, Shield 0/48, Ring 0/19 (1,229 items total).
- The existing extraction report lists 3,439 item JSONs and 296,638 frames for the seven extracted categories. It also reports 221 items with no character frames in the source; these must remain catalog-only and must not receive fabricated appearance.
- This proves the 11-slot appearance asset set is incomplete. It does **not by itself** explain why the 1,713 indexed items fail to appear in the user's current browser. Their runtime JSON/atlas fetches and redraw path still need an actual browser/network check. Do not claim that all supported categories render until verified.

Next appearance work:
1. Diagnose why indexed items outside the three starter items are not appearing at runtime (request URL, HTTP status, JSON parse, atlas image load, item source ID).
2. Extract the missing Cape, Weapon, Shield, and Ring source categories from the original Character.wz / supported WZ source, preserving exact action/frame/layer/origin/map/z data.
3. Re-run exact WZ-ID coverage and verify idle/walk/jump/attack on each supported slot before calling the appearance system complete.

## Current status

The v113 catalog loader dispatches `mapleforest:catalog-ready`, and the shop refreshes after catalog loading completes. The loader's malformed escaped line breaks were repaired. The latest save-protection change preserves the legacy equipment key and creates a verified backup before the creator replaces an existing character. These changes do not mean all whole-game acceptance tests have passed.

This document records the required whole-game scope, the existing shared-state implementation, and the remaining integration/test gaps. Do not claim the system is complete until all item sources, save migration, and browser regression tests pass.


## WZ appearance runtime loader hardening (2026-12-24)

Commits:
- `d2cf415b29d6ffa9f394fda8990faf00dd28a88e`: resolve lazy JSON requests against `document.baseURI`, validate the parsed action/frame/layer data, and do not mark an empty JSON response as loaded.
- `37fb2c9c88d1834ca24235aa54d0d2e141e2ed4a`: track which exact WZ item IDs reference each atlas image and report image-load failures against those IDs.

The visible equipment status line now reports successful JSON/frame/layer counts or the failed WZ ID and request/image path. Diagnostics are also exposed as `window.MAPLE_WZ_GEAR_DIAGNOSTICS` and `window.MAPLE_WZ_GEAR_IMAGE_OWNERS` for inspection.

Static source verification on this branch confirmed that the sample ordinary item WZ 1040002 (白棉T恤) has a matching catalog record, a matching `MAPLE_WZ_GEAR_INDEX` alias, a valid item JSON file, and an existing atlas PNG. This establishes that at least one non-starter item's source files are present. It does **not** establish that the deployed browser successfully fetches or paints them. No desktop/iPhone browser regression has been run in this turn; verify the on-screen `gearStatus` result after equipping a non-starter item before claiming the visibility bug is fixed.


## User-selected equipment validation set (2026-12-24)

The six items reported by the user were checked against the active branch's ordinary catalog and extracted files:

| WZ ID | Name | Catalog/index | Item JSON | Atlas PNG |
|---|---|---|---|---|
| `01002924` | 勇敢的小羊帽子 | Cap index present | present | present |
| `01042167` | 樸素的武士上衣 | Coat index present | present | present |
| `01062115` | 樸素的武士褲 | Pants index present | present | present |
| `01072383` | 樸素的武士鞋 | Shoes index present | present | present |
| `01082192` | 褐色寶石手套 | Glove index present | present | present |
| `01432800` | 三支槍 | Weapon catalog row exists; appearance index absent | missing | missing |

All five available item JSONs contain stand/walk and multiple attack action frames. Their referenced atlas PNG files were also confirmed present in the repository. This is static repository verification only; it does not replace a browser/iPhone rendering test.

The weapon item `01432800` is correctly present in the ordinary catalog, but this branch has no `gear/Weapon` extraction folder or matching `MAPLE_WZ_GEAR_INDEX` entry. The draw path now records `status: no-index` in `window.MAPLE_WZ_GEAR_DIAGNOSTICS` and shows a visible gear-status message instead of silently omitting the weapon. Do not fabricate a weapon sprite or animation. The original EMS v113 `Character.wz` source (or a verified Weapon extraction source) is required to add the correct weapon layers and action frames.

Commit: `c0eb174b4462cb9745ebb7826bfeed7b8eec99fa`.
