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
