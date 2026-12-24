#!/usr/bin/env python3
"""Extract every ordinary Character.wz gear atlas layer into a standalone PNG."""
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
CATEGORIES = tuple(sorted(p.name for p in (ROOT / "gear").iterdir() if p.is_dir() and (p / "items").is_dir()))
stats = {"items": 0, "layers": 0, "cropped": 0, "missing": 0}
image_cache = {}

def open_atlas(rel):
    path = ROOT / rel
    if rel not in image_cache:
        if not path.is_file():
            stats["missing"] += 1
            raise FileNotFoundError(f"Atlas not found: {rel}")
        image_cache[rel] = Image.open(path).convert("RGBA")
    return image_cache[rel]

for category in CATEGORIES:
    item_dir = ROOT / "gear" / category / "items"
    for json_path in sorted(item_dir.glob("*.json")):
        data = json.loads(json_path.read_text(encoding="utf-8"))
        changed = False
        file_id = data.get("fileId") or json_path.stem
        for action_name, action in (data.get("actions") or {}).items():
            for frame_name, frame in (action.get("frames") or {}).items():
                for index, layer in enumerate(frame.get("layers") or []):
                    stats["layers"] += 1
                    rect = layer.get("srcRect")
                    if not rect:
                        continue
                    source = layer.get("url")
                    if not source:
                        png = layer.get("png")
                        source = f"gear/{category}/{png}" if png else None
                    if not source:
                        raise ValueError(f"Layer has srcRect but no source: {json_path} {action_name}/{frame_name}/{index}")
                    x, y = int(rect["x"]), int(rect["y"])
                    w, h = int(rect["w"]), int(rect["h"])
                    atlas = open_atlas(source)
                    if x < 0 or y < 0 or x + w > atlas.width or y + h > atlas.height:
                        raise ValueError(f"Crop out of bounds: {source} {rect}")
                    cropped = atlas.crop((x, y, x + w, y + h))
                    out_rel = Path("gear") / category / "layers" / file_id / action_name / str(frame_name) / f"{index:03d}.png"
                    out_path = ROOT / out_rel
                    out_path.parent.mkdir(parents=True, exist_ok=True)
                    cropped.save(out_path, format="PNG", optimize=True)
                    layer["url"] = out_rel.as_posix()
                    layer.pop("srcRect", None)
                    layer.pop("png", None)
                    changed = True
                    stats["cropped"] += 1
        if changed:
            json_path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
        stats["items"] += 1

print("WZ gear extraction complete:", json.dumps(stats, ensure_ascii=False))

# Batch extraction is intentionally scoped to the seven requested gear categories.
