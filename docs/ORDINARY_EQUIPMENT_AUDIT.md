# Ordinary Equipment Audit — EMS v113

Date: 2026-12-24
Branch: equipment-system-fixed-v1

## Scope

This pass intentionally covers **ordinary equipment only**. Cash-fashion work is paused until the ordinary catalog is finished.

Source files:
- `data/v113-ordinary-equipment.json` — canonical EMS v113 ordinary equipment.
- Uploaded EMS v113 `String.wz` — parsed text index (`Eqp.img`).
- `data/v113-equipment-catalog-loader.js` — game catalog loader.

## Verified catalog integrity

- Total ordinary equipment records: **2,942**.
- Missing/blank `wz_id`: **0**.
- Duplicate `wz_id`: **0**.
- Blank `name`: **37**.
- Duplicate display-name groups: **185** (not treated as errors; different item IDs can legitimately share a name).
- Category-to-slot-group mismatches: **0** across the 11 supported slots.

Category counts:
| WZ category | Count | Game slot |
|---|---:|---|
| Cape | 95 | capeId |
| Cap | 391 | capId |
| Accessory | 259 | accessoryId |
| Coat | 219 | coatId |
| Longcoat | 210 | longcoatId |
| Weapon | 1,067 | weaponId |
| Shoes | 240 | shoesId |
| Shield | 48 | shieldId |
| Glove | 186 | gloveId |
| Pants | 208 | pantsId |
| Ring | 19 | ringId |

## Name verification

The 37 blank-name rows were checked against the uploaded `String.wz` `Eqp.img` index by exact item ID. None of those 37 IDs is present in the extracted Eqp text index. Their names are therefore **not guessed**. The loader now exposes a neutral fallback label containing the WZ ID and records `nameStatus=source-name-missing`, so the missing source data is visible instead of being silently presented as a fabricated item name.

All other ordinary catalog records have a non-empty source `name` field. The catalog's existing names have not been mass-replaced with fuzzy or name-similarity matches.

## Description verification

The uploaded `String.wz` contains 7,061 Eqp text records, of which 615 have non-empty descriptions across the entire Eqp source. This count is not the same as the number of ordinary-catalog descriptions: it includes multiple equipment families and cosmetic/effect items. Descriptions must be joined to the 2,942 ordinary rows by exact WZ item ID before being copied into the game.

At this stage, the ordinary catalog's own JSON does not provide a description field for most rows. The loader now exposes `description`, `descriptionSource`, and counts rows with descriptions supplied directly by the ordinary catalog. No description is invented. The exact-ID String.wz description join remains the next ordinary-only data task.

## Loader change

The loader now records:
- `nameStatus`: `source-name-present` or `source-name-missing`
- `description`: source-provided description, or an empty string
- `descriptionSource`: `ordinary-catalog` or `not-provided`
- `MAPLE_V113_CATALOG_INFO.ordinaryMissingNames`
- `MAPLE_V113_CATALOG_INFO.ordinaryWithDescriptions`

The 11-slot mapping remains unchanged and still has zero category/slot-group mismatches in the canonical ordinary catalog.

## Not yet claimed complete

- The exact-ID join of String.wz descriptions into ordinary catalog records is not yet committed.
- The 37 missing names remain unresolved because the uploaded Eqp text index does not contain those IDs.
- Browser/game tests for ordinary item equip, unequip, inventory, shop, save/load, and sprite rendering have not yet been run.
- Fashion audit and fashion sprite work are explicitly out of scope until ordinary equipment is complete.
