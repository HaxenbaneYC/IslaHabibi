"""Closed-eye versions of the two face pins: docs/map/him.webp -> him-blink.webp, her.webp -> her-blink.webp."""
import pathlib
from PIL import Image, ImageDraw, ImageFilter

D = pathlib.Path(__file__).resolve().parents[2] / 'docs' / 'map'
Z = 6
# eye: centre x, y, half width, half height; lid colour is taken from the skin just above
EYES = {'him': [(95, 85.5, 15, 8.5), (135.5, 87, 14.5, 8.5)], 'her': [(91.5, 77.5, 16, 8.5), (132.5, 80.5, 12.5, 8.5)]}
SKIN = {'him': (120, 66), 'her': (112, 66)}
for who, eyes in EYES.items():
    im = Image.open(D / f'{who}.webp').convert('RGB')
    big = im.resize((im.width * Z, im.height * Z), Image.LANCZOS)
    r, g, b = im.getpixel(SKIN[who]); lid = (int(r * .95), int(g * .9), int(b * .88))
    mask = Image.new('L', big.size, 0); m = ImageDraw.Draw(mask)
    for x, y, w, h in eyes:
        m.ellipse([(x - w) * Z, (y - h) * Z, (x + w) * Z, (y + h) * Z], fill=255)
    big.paste(Image.new('RGB', big.size, lid), (0, 0), mask.filter(ImageFilter.GaussianBlur(Z * .9)))
    d = ImageDraw.Draw(big)
    for i, (x, y, w, h) in enumerate(eyes):
        pts = [(x + w * .86 * t, y + 1 + 4.2 * (1 - t * t)) for t in [k / 20 - 1 for k in range(41)]]
        for k, (a, c) in enumerate(zip(pts, pts[1:])):
            d.line([a[0] * Z, a[1] * Z, c[0] * Z, c[1] * Z], fill=(38, 20, 16), width=int(Z * 2.3))
        for a in pts:
            d.ellipse([a[0] * Z - Z * 1.1, a[1] * Z - Z * 1.1, a[0] * Z + Z * 1.1, a[1] * Z + Z * 1.1], fill=(38, 20, 16))
        if who == 'her':                                                            # lashes on the outer corner
            s = -1 if i == 0 else 1; ox, oy = x + s * w * .84, y + 2
            for dx, dy in ((4, -1.5), (3.4, 2.2)):
                d.line([ox * Z, oy * Z, (ox + s * dx) * Z, (oy + dy) * Z], fill=(38, 20, 16), width=int(Z * 1.5))
    big.resize(im.size, Image.LANCZOS).save(D / f'{who}-blink.webp', quality=92)
