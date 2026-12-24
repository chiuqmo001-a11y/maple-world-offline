#!/usr/bin/env python3
"""Validate Character.wz ordinary gear source index and extracted image references."""
import json
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
index = json.loads((ROOT / "data/v113-character-gear-source-index.json").read_text(encoding="utf-8"))
catalog = json.loads((ROOT / "data/v113-ordinary-equipment.json").read_text(encoding="utf-8"))
errors = []
seen_images = set()
item_count = 0
layer_count = 0
for category, file_ids in index.get("categories", {}).items():
    for file_id in file_ids:
        item_path = ROOT / "gear" / category / "items" / (str(file_id) + ".json")
        if not item_path.is_file():
            errors.append(f"missing item JSON: {item_path.relative_to(ROOT)}")
            continue
        try:
            data = json.loads(item_path.read_text(encoding="utf-8"))
        except Exception as exc:
            errors.append(f"invalid JSON {item_path.relative_to(ROOT)}: {exc}")
            continue
        item_count += 1
        for action_name, action in (data.get("actions") or {}).items():
            for frame_name, frame in (action.get("frames") or {}).items():
                for layer in frame.get("layers") or []:
                    layer_count += 1
                    url = layer.get("url")
                    if not url:
                        errors.append(f"layer URL missing: {category}/{file_id} {action_name}/{frame_name}")
                        continue
                    if url.startswith(("http://", "https://", "data:")):
                        continue
                    image_path = ROOT / url
                    if url not in seen_images:
                        seen_images.add(url)
                        if not image_path.is_file():
                            errors.append(f"missing layer image: {url}")

catalog_counts = {}
for row in catalog.get("ordinary", []):
    category = str(row.get("category") or "")
    file_id = str(row.get("wz_id") or "").zfill(8)
    catalog_counts.setdefault(category, {"total": 0, "source": 0, "catalog_only": 0})
    catalog_counts[category]["total"] += 1
    if file_id in set(index.get("categories", {}).get(category, [])):
        catalog_counts[category]["source"] += 1
    else:
        catalog_counts[category]["catalog_only"] += 1

required = ["data/v113-character-gear-source-index.json", "data/v113-equipment-catalog-loader.js", "data/mob-runtime.js"]
for rel in required:
    if not (ROOT / rel).is_file():
        errors.append(f"missing runtime source: {rel}")
loader = (ROOT / "data/v113-equipment-catalog-loader.js").read_text(encoding="utf-8")
runtime = (ROOT / "data/mob-runtime.js").read_text(encoding="utf-8")
if "gearSourceIndex" not in loader or "gearSourcePath" not in loader:
    errors.append("catalog loader is not using the verified Character.wz source index")
if "'Weapon'" not in runtime or "!item.spriteJsonPath" not in runtime:
    errors.append("ordinary gear preload is not restricted to verified source paths or does not include Weapon")

# Audit legacy direct spriteLayers used by the live ordinary-equipment renderer.
rebuild_path = ROOT / "data/rebuild-data.js"
legacy_layer_coverage = {}
if rebuild_path.is_file():
    rebuild_text = rebuild_path.read_text(encoding="utf-8")
    rebuild_match = re.search(r'window\\.MAPLE_REBUILD_DATA=(\\{.*\\});?\\s*body_match = re.search(r'const MAPLE_MAP_BODY_ACTIONS=(\{.*?\});\s*window\.MAPLE_MAP_ACTION_STATE', runtime, re.S)
action_coverage = {}
if not body_match:
    errors.append('cannot parse MAPLE_MAP_BODY_ACTIONS for native action coverage audit')
else:
    # "dead" is a body state, not a required equipment animation for every item.
    body_actions = [name for name in (json.loads(body_match.group(1)).get('actions') or {}).keys() if name != 'dead']
    for category, file_ids in index.get('categories', {}).items():
        # Face accessories use facial-expression actions (blink/smile/cry, etc.),
        # not body locomotion/combat actions. Audit their own action coverage.
        if category == 'Accessory':
            expression_items = 0
            expression_action_types = Counter()
            expression_frame_refs = 0
            for file_id in file_ids:
                item_path = ROOT / 'gear' / category / 'items' / (str(file_id) + '.json')
                if not item_path.is_file():
                    continue
                try:
                    item_data = json.loads(item_path.read_text(encoding='utf-8'))
                except Exception:
                    continue
                item_actions = item_data.get('actions') or {}
                if item_actions:
                    expression_items += 1
                for action_name, action_data in item_actions.items():
                    frames = action_data.get('frames') or {}
                    if frames:
                        expression_action_types[action_name] += 1
                        expression_frame_refs += len(frames)
            action_coverage[category] = {
                'indexed_items': len(file_ids),
                'items_with_facial_expression_actions': expression_items,
                'facial_action_types': len(expression_action_types),
                'facial_frame_references': expression_frame_refs,
                'most_common_facial_actions': [
                    {'action': name, 'items_with_action': count}
                    for name, count in expression_action_types.most_common(10)
                ],
            }
            continue
        missing = Counter()
        present_pairs = 0
        total_pairs = 0
        animated_items = 0
        items_without_character_frames = 0
        items_with_missing = 0
        for file_id in file_ids:
            item_path = ROOT / 'gear' / category / 'items' / (str(file_id) + '.json')
            if not item_path.is_file():
                continue
            try:
                item_data = json.loads(item_path.read_text(encoding='utf-8'))
            except Exception:
                continue
            item_actions = item_data.get('actions') or {}
            # Icon/info-only equipment has no character canvas; report separately,
            # rather than treating every body action as a missing animation.
            if not item_actions:
                items_without_character_frames += 1
                continue
            animated_items += 1
            item_missing = 0
            for action_name in body_actions:
                total_pairs += 1
                frames = (item_actions.get(action_name) or {}).get('frames') or {}
                if not frames:
                    alias_meta = (item_data.get('actionAliases') or {}).get(action_name) or {}
                    source_action = str(alias_meta.get('sourceAction') or '')
                    frames = (item_actions.get(source_action) or {}).get('frames') or {}
                if frames:
                    present_pairs += 1
                else:
                    missing[action_name] += 1
                    item_missing += 1
            if item_missing:
                items_with_missing += 1
        action_coverage[category] = {
            'indexed_items': len(file_ids),
            'animated_items': animated_items,
            'items_without_character_frames': items_without_character_frames,
            'body_action_types_checked': len(body_actions),
            'action_pairs_present': present_pairs,
            'action_pairs_missing': total_pairs - present_pairs,
            'items_missing_one_or_more_checked_actions': items_with_missing,
            'most_missing_actions': [
                {'action': name, 'items_missing': count}
                for name, count in missing.most_common(8)
            ],
        }
print(json.dumps({
    "indexed_items": item_count,
    "unique_layer_images": len(seen_images),
    "layer_references": layer_count,
    "catalog_categories": catalog_counts,
    "legacy_direct_spriteLayers": legacy_layer_coverage,
    "native_action_coverage": action_coverage,
    "errors": errors[:100],
    "error_count": len(errors)
}, ensure_ascii=False, indent=2))
sys.exit(1 if errors else 0)
, rebuild_text, re.S)
    if not rebuild_match:
        errors.append("cannot parse MAPLE_REBUILD_DATA for direct spriteLayers audit")
    else:
        try:
            rebuild_data = json.loads(rebuild_match.group(1))
            for item in rebuild_data.get("ordinaryEquipment", []):
                slot = str(item.get("slot") or "unknown")
                bucket = legacy_layer_coverage.setdefault(slot, {
                    "items": 0, "items_with_spriteLayers": 0,
                    "items_without_spriteLayers": 0, "layer_references": 0
                })
                bucket["items"] += 1
                layers = item.get("spriteLayers") or []
                if layers:
                    bucket["items_with_spriteLayers"] += 1
                else:
                    bucket["items_without_spriteLayers"] += 1
                for layer in layers:
                    bucket["layer_references"] += 1
                    url = str(layer.get("url") or "")
                    if not url:
                        errors.append(f"legacy spriteLayer URL missing: {slot}/{item.get('id')}")
                    elif not url.startswith(("http://", "https://", "data:")):
                        if not (ROOT / url).is_file():
                            errors.append(f"missing legacy spriteLayer image: {url}")
        except Exception as exc:
            errors.append(f"invalid MAPLE_REBUILD_DATA JSON: {exc}")

# Audit native action coverage instead of assuming every gear item has every body action.
body_match = re.search(r'const MAPLE_MAP_BODY_ACTIONS=(\{.*?\});\s*window\.MAPLE_MAP_ACTION_STATE', runtime, re.S)
action_coverage = {}
if not body_match:
    errors.append('cannot parse MAPLE_MAP_BODY_ACTIONS for native action coverage audit')
else:
    # "dead" is a body state, not a required equipment animation for every item.
    body_actions = [name for name in (json.loads(body_match.group(1)).get('actions') or {}).keys() if name != 'dead']
    for category, file_ids in index.get('categories', {}).items():
        missing = Counter()
        present_pairs = 0
        total_pairs = 0
        animated_items = 0
        items_without_character_frames = 0
        items_with_missing = 0
        for file_id in file_ids:
            item_path = ROOT / 'gear' / category / 'items' / (str(file_id) + '.json')
            if not item_path.is_file():
                continue
            try:
                item_data = json.loads(item_path.read_text(encoding='utf-8'))
            except Exception:
                continue
            item_actions = item_data.get('actions') or {}
            # Icon/info-only equipment has no character canvas; report separately,
            # rather than treating every body action as a missing animation.
            if not item_actions:
                items_without_character_frames += 1
                continue
            animated_items += 1
            item_missing = 0
            for action_name in body_actions:
                total_pairs += 1
                frames = (item_actions.get(action_name) or {}).get('frames') or {}
                if not frames:
                    alias_meta = (item_data.get('actionAliases') or {}).get(action_name) or {}
                    source_action = str(alias_meta.get('sourceAction') or '')
                    frames = (item_actions.get(source_action) or {}).get('frames') or {}
                if frames:
                    present_pairs += 1
                else:
                    missing[action_name] += 1
                    item_missing += 1
            if item_missing:
                items_with_missing += 1
        action_coverage[category] = {
            'indexed_items': len(file_ids),
            'animated_items': animated_items,
            'items_without_character_frames': items_without_character_frames,
            'body_action_types_checked': len(body_actions),
            'action_pairs_present': present_pairs,
            'action_pairs_missing': total_pairs - present_pairs,
            'items_missing_one_or_more_checked_actions': items_with_missing,
            'most_missing_actions': [
                {'action': name, 'items_missing': count}
                for name, count in missing.most_common(8)
            ],
        }
print(json.dumps({
    "indexed_items": item_count,
    "unique_layer_images": len(seen_images),
    "layer_references": layer_count,
    "catalog_categories": catalog_counts,
    "native_action_coverage": action_coverage,
    "errors": errors[:100],
    "error_count": len(errors)
}, ensure_ascii=False, indent=2))
sys.exit(1 if errors else 0)
