# MapleForest Character.wz action export

Source: uploaded Character.wz, parsed as EMS v113, image 00002000.img.

Contains 19 actions and 51 frames. `character-actions-runtime.json` adapts extracted WZ layers to the existing paperdoll renderer frame schema (`actions[action].frames[index].layers`) and aliases WZ `map` anchors to `maps`. Atlas URL is `assets/character-actions/body-atlas.png`.

The palette-optimized PNG has the same 1024x345 dimensions as the original atlas, so all `srcRect` coordinates remain valid.

Important: this is an asset export only, not a deployed or committed game fix. The renderer still needs to consume these action frames and align body/arm/head/equipment anchors at runtime.
