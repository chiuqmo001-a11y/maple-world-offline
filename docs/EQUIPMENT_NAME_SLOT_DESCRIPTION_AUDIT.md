# Equipment Name, Slot, and Description Audit — 2026-12-24

## Scope and source counts

Audited the equipment metadata currently loaded by the game branch:
- Legacy in-game equipment records: 1,825.
- Canonical v113 EMS ordinary equipment catalog: 2,942.
- v113 EMS cash-fashion catalog: 3,807.

The canonical ordinary catalog has zero rows where its `category` and `slot_group` disagree across the 11 supported equipment groups.

The legacy in-game list initially appeared to contain 29 name/slot conflicts. Cross-checking the uploaded EMS v113 `String.wz` resolves this to 28 actual corrections: 27 are supported by the canonical ordinary catalog and WZ categories, and `v113-item-150` is supported by the WZ Accessory category. `v113-item-1809` was a false positive: its source WZ entry is a Weapon, so its existing `weaponId` slot must remain unchanged.

## Corrected legacy slot assignments

| Legacy item ID | Display name | Old slot | Correct slot | Verification |
|---|---|---|---|---|
| v113-item-4 | 黃髮帶 | coatId | capId | Canonical catalog: Cap |
| v113-item-5 | 黑髮帶 | coatId | capId | Same item family |
| v113-item-6 | 藍髮帶 | coatId | capId | Same item family |
| v113-item-7 | 綠髮帶 | coatId | capId | Same item family |
| v113-item-8 | 紅髮帶 | coatId | capId | WZ name variant「紅色髮帶」; category Cap |
| v113-item-208 | 紅色西麗斯斗篷 | coatId | capeId | Canonical catalog: Cape |
| v113-item-434 | 馬爾斯藍拳套 | coatId | gloveId | Canonical catalog: Glove |
| v113-item-435 | 馬爾斯紅拳套 | coatId | gloveId | Same item family |
| v113-item-436 | 馬爾斯黑拳套 | coatId | gloveId | Same item family |
| v113-item-437 | 馬爾斯綠拳套 | coatId | gloveId | Same item family |
| v113-item-573 | 銀連帽弓箭手服 | capId | coatId | Canonical catalog: Coat |
| v113-item-574 | 綠連帽弓箭手服 | capId | coatId | Canonical catalog: Coat |
| v113-item-644 | 藍貴族禮服 | coatId | longcoatId | Canonical catalog: Longcoat |
| v113-item-645 | 紅貴族禮服 | coatId | longcoatId | Same item family |
| v113-item-646 | 綠貴族禮服 | coatId | longcoatId | Same item family |
| v113-item-800 | 黑黃金法冠 | coatId | capId | Canonical catalog: Cap |
| v113-item-801 | 火黃金法冠 | coatId | capId | Same item family |
| v113-item-802 | 水黃金法冠 | coatId | capId | Same item family |
| v113-item-803 | 土黃金法冠 | coatId | capId | Same item family |
| v113-item-809 | 紅神聖之冠 | coatId | capId | Canonical catalog: Cap |
| v113-item-810 | 藍神聖之冠 | coatId | capId | Same item family |
| v113-item-811 | 黑神聖之冠 | coatId | capId | Same item family |
| v113-item-890 | 黑妖精禮服 | coatId | longcoatId | Canonical catalog: Longcoat |
| v113-item-891 | 藍妖精禮服 | coatId | longcoatId | Same item family |
| v113-item-892 | 紅妖精禮服 | coatId | longcoatId | Same item family |
| v113-item-893 | 朱紅妖精禮服 | coatId | longcoatId | Same item family |
| v113-item-894 | 白妖精禮服 | coatId | longcoatId | Same item family |
| v113-item-150 | 神盾耳環 | shieldId | accessoryId | Name-based correction; original WZ record still needs direct review |
| v113-item-1809 | 加固皮手套 | weaponId | gloveId | Name-based correction; original WZ record still needs direct review |

## Description audit (uploaded EMS v113 String.wz parsed)

The uploaded `String.wz` parsed successfully as EMS v113. Its `Eqp.img` contains 7,061 named entries across 15 categories; 615 entries have a non-empty `desc` field. Its `Cash.img` contains 477 named entries; 473 have a non-empty `desc` field. The ordinary equipment source often contains only `name`, with no `desc`, so missing descriptions are genuinely absent from this String.wz source and must not be invented.

The legacy `resources.items` list contains 1,825 equipment records, of which 1,815 currently have empty `desc` / `description` fields. A full extracted source index is available as `String-wz-equipment-text.json` and `.csv`; it preserves the original WZ IDs, categories, names, descriptions, and source image. Descriptions can only be populated where the exact WZ item ID has a non-empty source `desc`.

## Cash-fashion catalog

The cash-fashion catalog contains 3,807 records across Cap, Accessory, Cape, Coat, Longcoat, Pants, Shoes, Glove, Ring, Shield, Weapon, Face, Hair, PetEquip, and TamingMob. Its slot mapping must use the source category and WZ slot metadata together. In particular, face/hair, pet equipment, mounts, and accessory subtypes are not interchangeable with the 11 character fashion overlay slots.

The 11-slot fashion overlay only accepts the 11 supported body-equipment slots. Face and hair remain creator appearance choices unless a separately designed feature explicitly supports cosmetic replacement for them.

## Code change

`data/v113-equipment-catalog-loader.js` now applies 28 verified legacy slot corrections before records are exposed to the rest of the game. `v113-item-1809` is intentionally not overridden; its WZ category is Weapon and its original `weaponId` is retained. This does not rename items, alter item IDs, modify stats, or remove inventory entries.

## Remaining verification

- Join the extracted String.wz text against the ordinary and cash-fashion catalogs by exact WZ item ID; populate only source-backed descriptions.
- Continue auditing the cash-fashion slot mapping against WZ category and `islot`/`vslot` metadata.
- Run equip/bag/shop tests after loading the corrected metadata.
- Check every fashion row's mapped slot against its original WZ `islot`/`vslot` and sprite folder before claiming the fashion catalog is fully verified.
