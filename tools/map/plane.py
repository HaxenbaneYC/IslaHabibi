"""The map plane: python3 tools/map/plane.py -> docs/map/plane.webp

Crops art/film/plane-top.png (a 1080x1920 film frame) to BOX. Keep BOX equal to the one in src/intro.js: the app uses it
to lay the plane exactly over the one in the last film frame.
"""
import pathlib
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
BOX = (190, 583, 866, 1415)
im = Image.open(ROOT / 'art' / 'film' / 'plane-top.png').convert('RGBA')
l, t, r, b = im.getchannel('A').getbbox()
assert im.size == (1080, 1920) and BOX[0] <= l and BOX[1] <= t and r <= BOX[2] and b <= BOX[3], (im.size, (l, t, r, b))
im.crop(BOX).save(ROOT / 'docs' / 'map' / 'plane.webp', quality=88, method=6)
