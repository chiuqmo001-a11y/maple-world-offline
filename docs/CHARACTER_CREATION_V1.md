# Character Creation V1 — First Implementation Phase

## Scope

Build and verify character creation before changing equipment, fashion, shop, or the six-cell backpack. This is an incremental integration into the existing Maple Forest game, not a new game or a replacement runtime.

## Existing creator assets and controls

The current branch already contains:
- Gender selection: male / female.
- Character name input (maximum 12 characters).
- Eight face choices from `MAPLE_REBUILD_DATA.creator.faces`.
- Eight hairstyle choices from `MAPLE_REBUILD_DATA.creator.hair`.
- Live creator preview using the existing character renderer.
- Random appearance selection.

These existing eight face choices and eight hairstyle choices must be retained; do not replace them with placeholder options or newly generated sprites.

## Character creation contract

The creator form is only an editor for pending choices. Changing name, gender, face, or hair must not mutate the saved character until the user presses Create.

The create operation must:
1. Validate and normalize the name (trim whitespace; fallback to 冒險者; max 12 characters).
2. Validate gender against male/female.
3. Validate face and hair IDs against the eight existing source records.
4. Build one canonical character object with creator metadata, base stats, inventory, equipped slots, fashion slots, currency, and starter-kit status.
5. Grant starter equipment through the same item-grant path used by the rest of the game. Do not directly inject unvalidated item IDs into equipment slots.
6. Keep the existing six-cell backpack presentation; do not create a creator-only bag.
7. Initialize all 11 ordinary equipment slots and all 11 fashion slots as empty unless a validated starter item is explicitly granted.
8. Save only after validation succeeds, then enter the existing character/home screen and render the new character.
9. If the current save contains a character with progress, inventory, or equipped items, do not silently erase it. Until multi-character selection/archive is implemented, require an explicit replacement confirmation and preserve a recoverable snapshot before replacement.
10. Keep creator preview and in-game character rendering on the same character appearance data and renderer.

## UI behavior

- Keep the existing creator section and navigation.
- Keep the existing 8 face thumbnails and 8 hair thumbnails.
- Keep gender selection and random appearance.
- Show the selected name, gender, face, and hair in the preview.
- Show validation errors in `creatorStatus`; do not silently fall back to unrelated assets.
- Create button is disabled while validation or save is in progress.
- A successful creation shows the selected character details and enters the existing home screen.

## Acceptance tests

- Exactly 8 face options and 8 hairstyle options are visible.
- Both genders can be selected and remain selected in the preview.
- Name trimming, empty-name fallback, and 12-character limit work.
- Each face and hairstyle can be selected and previewed.
- Random appearance selects only from the original eight face and eight hair records.
- Preview changes do not overwrite the saved character before Create is pressed.
- Creating a character initializes a single canonical state and does not create a second inventory or controller.
- Starter gear is validated and granted through the shared item path.
- Existing saves are not silently discarded; replacement is confirmed and recoverable.
- Reload restores the newly created character and its creator selections.
- Existing movement, maps, combat, six-cell backpack, and character rendering continue to work.

## Implementation boundary

Do not refactor the entire equipment runtime in this phase. Do not change the ordinary equipment catalog, fashion/shop transactions, animation extraction, maps, combat, or movement. Those are later phases after creator acceptance tests pass.
