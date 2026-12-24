# Maple Forest — Unified Equipment System Fixed V1

## Branch and preservation boundary

- New development branch: `equipment-system-fixed-v1`
- Base: `scene-viewport-fill-test` at `8c48d3e7bd47d091d66fc1bdcc0ddfff748e4a09`
- The source branch remains untouched and is the rollback/reference baseline.
- This is an equipment-system rebuild, not a game rewrite. Preserve maps, combat, character movement, creator choices, existing ordinary equipment assets, and the existing six-cell backpack UI.

## One source of truth

Character creation, starter/fixed equipment, ordinary equipment, fashion/cosmetics, inventory, shop transactions, and the paper-doll renderer must use one item registry and one character equipment state. Do not introduce a second inventory, second equipment runtime, or parallel save key.

### Canonical item record

Each item has a stable `id`, `type`, `name`, `slot` (when wearable), `source`, `price` (when sold), `requirements`, `stats`, and `appearance` metadata. Appearance references original WZ asset/action/frame data; icons are not substitutes for character sprites.

### Canonical character state

- `inventory[]`: the one owned-item collection; the existing six-cell backpack presentation is retained.
- `equipped[slot]`: gameplay equipment, exactly one item per supported slot.
- `fashion[slot]`: optional cosmetic override for the same 11 supported slots; fashion has 11 corresponding wear positions and is an appearance layer in the same controller, not another equipment system.
- `gold`, `creator`, `starterKitClaimed`, and character progression remain in the same character save object.

### Fixed 11 slots

`capId`, `coatId`, `longcoatId`, `pantsId`, `shoesId`, `gloveId`, `capeId`, `shieldId`, `accessoryId`, `ringId`, `weaponId`.

## Implementation order

1. Character creation first: preserve the existing two genders, 8 face choices, 8 hairstyle choices, name input, and live preview. The detailed phase-one contract and acceptance tests are in `docs/CHARACTER_CREATION_V1.md`.
2. After creator tests pass, integrate the unified 11-slot ordinary equipment and 11-slot fashion state.
3. Then connect the existing backpack and shop to the same item registry and state.

## Required shared operations

All screens call the same domain operations:

- `createCharacter(options)`: preserve all eight existing creator options; grant starter/fixed gear through the ordinary item grant path.
- `grantItem(itemId, source)`: shop, starter rewards, drops, and admin grants all add the same canonical item record to inventory.
- `equipItem(itemId)` / `unequipItem(slot)`: validate ownership, slot, gender/level requirements, and return replaced gear to the same inventory.
- `wearFashion(itemId)` / `removeFashion(slot)`: validate cosmetic eligibility and ownership; set/clear the appearance override while retaining gameplay stats from `equipped`.
- `buyItem(itemId, quantity)` / `sellItem(itemId, quantity)`: transact gold and inventory atomically; no screen-specific item creation.
- `saveCharacter()` / `loadCharacter()`: one versioned save schema with non-destructive migration. Never delete a legacy save key until its contents have been validated, copied, and verified in the canonical save.

## Rendering contract

The renderer resolves each slot from the same state: fashion appearance takes visual precedence when present, otherwise ordinary equipped appearance is used. Gameplay stats always come from `equipped`, never from the cosmetic override. Original body and gear action/frame timing must stay synchronized for idle, walk, jump, and attack. Missing frames must be explicitly reported; do not substitute unrelated sprites or silently discard body animation.

## Data inventory to reconcile

- Existing rebuild data: `resources.equipment`, `resources.items`, `ordinaryEquipment`.
- Existing WZ appearance catalog and seven category asset folders.
- Seven extracted asset categories currently indexed: Cap, Accessory, Coat, Glove, Longcoat, Pants, Shoes.
- Shop data and any previous fixed/starter/fashion records must be mapped into the canonical item registry, not kept as parallel catalogs.

## Migration and QA gates

1. Snapshot and validate every existing save source before changing or migrating it.
2. Build an ID/slot/source crosswalk for all equipment, fashion, fixed starter gear, and shop goods.
3. Verify all 11 slots and asset links, including weapon, cape, shield, accessory, and ring sources.
4. Verify creator options, starter grants, inventory rendering, equip/unequip/swap, fashion overlay, buy/sell, reload persistence, and gender/level constraints.
5. Verify idle/walk/jump/attack frame synchronization and missing-frame reporting.
6. Only integrate the new runtime into the game after the domain tests pass. Do not remove the previous runtime or save data until the new path passes regression checks.

## Non-negotiable regression rules

- Never reset the player's inventory or equipped items as a side effect of creating/loading a test view.
- Never overwrite or delete the old branch.
- Never silently discard unrecognized item IDs during migration; quarantine/report them for mapping.
- Never add a second backpack or separate shop/fashion inventory.
- Never claim an asset or animation is complete until its actual source data and rendered frames are verified.
