#!/usr/bin/env python3
"""Validate Character.wz ordinary gear source index and extracted image references."""
import json
import sys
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

print(json.dumps({
    "indexed_items": item_count,
    "unique_layer_images": len(seen_images),
    "layer_references": layer_count,
    "catalog_categories": catalog_counts,
    "errors": errors[:100],
    "error_count": len(errors)
}, ensure_ascii=False, indent=2))
sys.exit(1 if errors else 0)
