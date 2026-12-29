"""Recadre et compresse les rendus : python art/export.py <rendus> src/assets"""
import pathlib
import sys

from PIL import Image

src, dst = map(pathlib.Path, sys.argv[1:3])
dst.mkdir(parents=True, exist_ok=True)
for p in sorted(src.glob("*.png")):
    kind = p.stem.split("-")[0]
    if kind not in ("stand", "lying", "shelf", "steel"):
        continue
    im = Image.open(p)
    if kind == "stand":
        # Même échelle pour toutes, base posée sur le bas de l'image.
        bottom = im.getchannel("A").point(lambda a: 255 * (a > 128)).getbbox()[3]
        im = im.crop((0, bottom - round(im.width * 3.44), im.width, bottom))
    if kind in ("shelf", "steel"):
        im = im.convert("RGB")
    im.save(dst / f"{p.stem}.webp", quality=84, method=6)
