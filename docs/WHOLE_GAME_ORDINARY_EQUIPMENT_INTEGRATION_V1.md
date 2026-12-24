# Whole-game Ordinary Equipment Integration — V1

Date: 2026-12-24
Branch: equipment-system-fixed-v1

## User scope

The ordinary-equipment system is not a standalone bag or character-screen feature. The same item registry and canonical ownership/equipment state must be used across the whole game:

1. Character creation and starter equipment.
2. Character equipment panel and paper-doll rendering.
3. The existing backpack UI (preserve its six-cell presentation; do not add a second bag).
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

The existing six-cell backpack remains a presentation constraint, not a second storage model. Do not silently discard overflow, stack counts, unique items, or legacy IDs. If the current six-cell UI is only a viewport, paging/scrolling may expose the same underlying inventory; it must not create another inventory.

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
| Backpack | Displays the canonical `inventory[]`; equip, unequip, use, discard, and search all call the shared controller. Keep the six-cell UI. |
| Shop | Lists the canonical item registry; buy grants to canonical inventory; sell removes from canonical inventory; uses the existing wallet and refunds atomically on grant failure. |
| Encyclopedia | Reads the same item registry, including all 2,942 ordinary catalog entries; shows source-backed names, descriptions, stats, slot, requirements, WZ ID, and whether an appearance asset is available. It does not grant ownership merely by viewing an entry. |
| Map drops | Drop tables store canonical item IDs (or a resolvable legacy alias); ground pickup grants through the shared controller. A successful pickup removes the ground drop; a failed grant leaves it on the map. |
| Quests/rewards | Equipment and item rewards use the same grant operation and emit a single inventory-changed event. |
| Save/load | One canonical save object; preserve all pre-existing save keys and create a recoverable snapshot before any migration. No automatic destructive migration. |

## Current repository audit (important)

This branch currently contains UI markup for the backpack, equipment panel, data encyclopedia, world map, and shop. The audit found that the integration is **not yet end-to-end**:

- `data/shop-runtime.js` calls `MapleForestCharacterState` for equipment but that API is not currently defined by a loaded runtime file.
- `data/map-drop-runtime.js` calls `MapleForestInventory`; the corresponding shared inventory controller was not found in the loaded script list.
- `data/paperdoll-renderer.js` reads `MapleForestEquipment` and `MapleForestFashion`; the controller APIs are not yet connected, and this renderer is not included by the current `index.html` script list.
- The HTML contains backpack/equipment/encyclopedia elements, but no working event-binding controller for those UI elements was found in the current loaded scripts.
- The shop runtime is loaded before the asynchronous v113 catalog loader. A catalog-ready event and promise refresh hook have now been added so the shop refreshes after the 2,942-row catalog is appended. This only fixes catalog refresh timing; the missing shared character/inventory controller still prevents end-to-end buy/sell.
- The map's existing monster drop pipeline and the encyclopedia must be redirected to the same canonical item resolver, rather than creating local item records.

These are integration gaps, not proof that the visible UI works. Do not describe the system as implemented until each surface is connected and tested.

## Implementation sequence

1. **Foundation:** implement one registry/state controller and explicit legacy-ID resolver; define safe save snapshot/migration behavior.
2. **Backpack + equipment:** bind the existing six-cell UI and 11-slot panel to the controller; verify equip/unequip and stat calculation.
3. **Shop:** defer initialization until catalog readiness; use controller transactions and the existing currency wallet.
4. **Encyclopedia:** expose all ordinary catalog rows, source description status, requirements/stats, and sprite availability from the same registry.
5. **Map drops + quest rewards:** use canonical item IDs and shared grant/pickup transactions.
6. **Paper doll:** load renderer after the catalog and controller; connect ordinary equipment only; verify idle/walk/jump/attack without replacing body actions.
7. **Regression:** creator, saves, six-cell UI, shop buy/sell, encyclopedia search, map drop/pickup, quest rewards, and map/combat behavior.

## Acceptance gate

Ordinary equipment is complete only when:
- All 2,942 catalog rows are discoverable in the encyclopedia and no item ID is duplicated.
- Every item with an authoritative source name/description displays it; missing source fields are clearly marked.
- All 11 equipment slots accept only compatible ordinary equipment.
- The backpack, shop, map drops, quest rewards, and equipment panel mutate the same owned-item state.
- Currency and inventory updates are atomic on purchase/sale failures.
- Save/load preserves IDs, quantities, equipped slots, and player progress.
- The six-cell backpack presentation remains intact.
- Original character actions and map/combat remain functional.
- Browser regression tests pass on desktop and iPhone Safari.

## Current status

A small cross-module improvement is committed: the v113 catalog loader dispatches `mapleforest:catalog-ready`, and the shop refreshes after catalog loading completes. The loader's malformed escaped line breaks were also repaired. This is not an end-to-end shop integration.

This document records the required whole-game scope and the repository audit. It does **not** claim that the shared controller or the end-to-end integration has been implemented. The next code change should be the canonical registry/state foundation, after identifying the existing save format and legacy inventory source so no player progress is overwritten.
