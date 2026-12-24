#!/usr/bin/env python3
"""Validate Character.wz ordinary gear source index, extracted images and renderer coverage."""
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

# Validate every indexed WZ item JSON and every referenced layer image.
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
                    if url not in seen_images:
                        seen_images.add(url)
                        if not (ROOT / url).is_file():
                            errors.append(f"missing layer image: {url}")

catalog_counts = {}
indexed_by_category = index.get("categories", {})
for row in catalog.get("ordinary", []):
    category = str(row.get("category") or "")
    file_id = str(row.get("wz_id") or "").zfill(8)
    bucket = catalog_counts.setdefault(category, {"total": 0, "source": 0, "catalog_only": 0})
    bucket["total"] += 1
    if file_id in set(indexed_by_category.get(category, [])):
        bucket["source"] += 1
    else:
        bucket["catalog_only"] += 1

required = [
    "data/v113-character-gear-source-index.json",
    "data/v113-equipment-catalog-loader.js",
    "data/mob-runtime.js",
    "data/rebuild-data.js",
]
for rel in required:
    if not (ROOT / rel).is_file():
        errors.append(f"missing runtime source: {rel}")
loader = (ROOT / "data/v113-equipment-catalog-loader.js").read_text(encoding="utf-8")
runtime = (ROOT / "data/mob-runtime.js").read_text(encoding="utf-8")
if "gearSourceIndex" not in loader or "gearSourcePath" not in loader:
    errors.append("catalog loader is not using the verified Character.wz source index")
if "'Weapon'" not in runtime or "!item.spriteJsonPath" not in runtime:
    errors.append("ordinary gear preload is not restricted to verified source paths or does not include Weapon")

# Audit legacy direct spriteLayers that feed the live avatar renderer.
legacy_layer_coverage = {}
rebuild_text = (ROOT / "data/rebuild-data.js").read_text(encoding="utf-8")
rebuild_match = re.search(r'window\.MAPLE_REBUILD_DATA=(\{.*\});?\s*$', rebuild_text, re.S)
if not rebuild_match:
    errors.append("cannot parse MAPLE_REBUILD_DATA for direct spriteLayers audit")
else:
    try:
        rebuild_data = json.loads(rebuild_match.group(1))
        for item in rebuild_data.get("ordinaryEquipment", []):
            slot = str(item.get("slot") or "unknown")
            bucket = legacy_layer_coverage.setdefault(slot, {
                "items": 0,
                "items_with_spriteLayers": 0,
                "items_without_spriteLayers": 0,
                "layer_references": 0,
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

# The rebuild bundle also carries a separate WZ appearance catalog. Its image
# paths are audited separately before the catalog can safely be wired into the
# live equipment picker/renderer.
wz_appearance_asset_audit = {
    "items": 0,
    "sprite_layer_references": 0,
    "unique_sprite_images": 0,
    "resolved_through_wzAssets_aliases": 0,
    "missing_sprite_images": 0,
    "missing_image_samples": [],
}
if rebuild_match:
    try:
        appearance_catalog = rebuild_data.get("wzAppearance", {}).get("catalog", [])
        wz_asset_aliases = rebuild_data.get("wzAssets", {}) or {}
        wz_appearance_asset_audit["items"] = len(appearance_catalog)
        appearance_urls = set()
        for appearance in appearance_catalog:
            for layer in appearance.get("spriteLayers", []) or []:
                url = str(layer.get("url") or "")
                if not url:
                    continue
                wz_appearance_asset_audit["sprite_layer_references"] += 1
                appearance_urls.add(url)
        wz_appearance_asset_audit["unique_sprite_images"] = len(appearance_urls)
        resolved_urls = {
            url: str(wz_asset_aliases.get(url) or url)
            for url in appearance_urls
        }
        wz_appearance_asset_audit["resolved_through_wzAssets_aliases"] = sum(
            1 for url, resolved in resolved_urls.items() if resolved != url
        )
        missing_appearance_urls = sorted(
            original for original, resolved in resolved_urls.items()
            if not resolved.startswith(("http://", "https://", "data:")) and not (ROOT / resolved).is_file()
        )
        wz_appearance_asset_audit["missing_sprite_images"] = len(missing_appearance_urls)
        wz_appearance_asset_audit["missing_image_samples"] = missing_appearance_urls[:12]
    except Exception as exc:
        errors.append(f"invalid WZ appearance catalog: {exc}")

# Audit facial expressions separately; they are not body locomotion/combat actions.
body_match = re.search(
    r'const MAPLE_MAP_BODY_ACTIONS=(\{.*?\});\s*window\.MAPLE_MAP_ACTION_STATE',
    runtime,
    re.S,
)
action_coverage = {}
if not body_match:
    errors.append("cannot parse MAPLE_MAP_BODY_ACTIONS for native action coverage audit")
else:
    body_actions = [
        name
        for name in (json.loads(body_match.group(1)).get("actions") or {}).keys()
        if name != "dead"
    ]
    for category, file_ids in indexed_by_category.items():
        if category == "Accessory":
            expression_items = 0
            expression_action_types = Counter()
            expression_frame_refs = 0
            for file_id in file_ids:
                item_path = ROOT / "gear" / category / "items" / (str(file_id) + ".json")
                if not item_path.is_file():
                    continue
                try:
                    item_data = json.loads(item_path.read_text(encoding="utf-8"))
                except Exception:
                    continue
                item_actions = item_data.get("actions") or {}
                if item_actions:
                    expression_items += 1
                for action_name, action_data in item_actions.items():
                    frames = action_data.get("frames") or {}
                    if frames:
                        expression_action_types[action_name] += 1
                        expression_frame_refs += len(frames)
            action_coverage[category] = {
                "indexed_items": len(file_ids),
                "items_with_facial_expression_actions": expression_items,
                "facial_action_types": len(expression_action_types),
                "facial_frame_references": expression_frame_refs,
                "most_common_facial_actions": [
                    {"action": name, "items_with_action": count}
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
            item_path = ROOT / "gear" / category / "items" / (str(file_id) + ".json")
            if not item_path.is_file():
                continue
            try:
                item_data = json.loads(item_path.read_text(encoding="utf-8"))
            except Exception:
                continue
            item_actions = item_data.get("actions") or {}
            if not item_actions:
                items_without_character_frames += 1
                continue
            animated_items += 1
            item_missing = 0
            for action_name in body_actions:
                total_pairs += 1
                frames = (item_actions.get(action_name) or {}).get("frames") or {}
                if not frames:
                    alias_meta = (item_data.get("actionAliases") or {}).get(action_name) or {}
                    source_action = str(alias_meta.get("sourceAction") or "")
                    frames = (item_actions.get(source_action) or {}).get("frames") or {}
                if frames:
                    present_pairs += 1
                else:
                    missing[action_name] += 1
                    item_missing += 1
            if item_missing:
                items_with_missing += 1
        action_coverage[category] = {
            "indexed_items": len(file_ids),
            "animated_items": animated_items,
            "items_without_character_frames": items_without_character_frames,
            "body_action_types_checked": len(body_actions),
            "action_pairs_present": present_pairs,
            "action_pairs_missing": total_pairs - present_pairs,
            "items_missing_one_or_more_checked_actions": items_with_missing,
            "most_missing_actions": [
                {"action": name, "items_missing": count}
                for name, count in missing.most_common(8)
            ],
        }

print(json.dumps({
    "indexed_items": item_count,
    "unique_layer_images": len(seen_images),
    "layer_references": layer_count,
    "catalog_categories": catalog_counts,
    "legacy_direct_spriteLayers": legacy_layer_coverage,
    "wz_appearance_catalog_asset_audit": wz_appearance_asset_audit,
    "native_action_coverage": action_coverage,
    "errors": errors[:100],
    "error_count": len(errors),
}, ensure_ascii=False, indent=2))
sys.exit(1 if errors else 0)
