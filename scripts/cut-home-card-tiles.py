"""Cut Home's card art (public/assets/dashboard/home-cards): a tight square on each object,
with the field's soft gradient flattened to one colour so the tile meets its card with no seam.
Usage: python3 scripts/cut-home-card-tiles.py key=file.jpg:x0,y0,x1,y1 ...  (the object's box, in px)
Prints each field colour: use it as the card's background."""
import os
import sys
import numpy as np
from PIL import Image, ImageFilter

OUT = os.path.join(os.path.dirname(__file__), "..", "public", "assets", "dashboard", "home-cards")

for arg in sys.argv[1:]:
    key, rest = arg.split("=")
    path, box = rest.rsplit(":", 1)
    x0, y0, x1, y1 = map(int, box.split(","))
    im = Image.open(path).convert("RGB")
    w, h = im.size
    a = np.asarray(im, dtype=np.float32)
    blur = np.asarray(im.filter(ImageFilter.GaussianBlur(6)), dtype=np.float32)
    # Fit the field as a plane from everything outside the object (and its shadow), then take it out.
    yy, xx = np.mgrid[0:h, 0:w]
    pad = 60
    sel = (xx < x0 - pad) | (yy < y0 - pad) | (xx > x1 + pad) | (yy > y1 + pad)
    A = np.stack([xx[sel], yy[sel], np.ones(sel.sum())], 1).astype(np.float32)
    field = blur[sel].mean(0)
    flat = np.empty_like(a)
    for c in range(3):
        coef, *_ = np.linalg.lstsq(A, blur[..., c][sel], rcond=None)
        flat[..., c] = a[..., c] - (coef[0] * xx + coef[1] * yy + coef[2]) + field[c]
    out = Image.fromarray(np.clip(flat, 0, 255).astype(np.uint8))
    # The field is flat now, so no margin is needed to feather into: the object fills the tile from
    # its top-left, and its slab bleeds a little off the right and bottom, into the card's corner.
    size = int(max(x1 - x0, y1 - y0) * 0.94)
    left, top = max(0, x0 - int(size * .1)), max(0, y0 - int(size * .1))  # room for the card's short feather
    if y1 - y0 < x1 - x0: top = max(0, y1 - int(size * 0.95))  # wide objects sit on the bottom edge
    left, top = min(left, w - size), min(top, h - size)
    tile = out.crop((left, top, left + size, top + size))
    for px in (192, 384):
        tile.resize((px, px), Image.LANCZOS).save(f"{OUT}/{key}-tile-{px}.webp", quality=86)
    print(key, "field #%02x%02x%02x" % tuple(int(round(c)) for c in field), "tile", tile.size)
