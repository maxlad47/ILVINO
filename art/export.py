"""Recadre et compresse les rendus : python art/export.py <rendus> src/assets"""
import pathlib
import sys

from PIL import Image

src, dst = map(pathlib.Path, sys.argv[1:3])
dst.mkdir(parents=True, exist_ok=True)
for p in sorted(src.glob("*.png")):
    kind = p.stem.split("-")[0]
    if kind not in ("stand", "end", "wood", "back", "wall"):
        continue
    im = Image.open(p)
    if kind == "stand":
        im = im.crop((0, 0, 400, 1376))  # la base touche le bas de l'image
    if kind in ("wood", "back", "wall"):
        im = im.convert("RGB")
    im.save(dst / f"{p.stem}.webp", quality=84 if kind in ("stand", "end") else 72, method=6)
