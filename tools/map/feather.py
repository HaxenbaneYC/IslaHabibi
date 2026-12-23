"""Soft edges for the map pictures: python3 tools/map/feather.py   (safe to run again)

Gives every picture in docs/map/map.json except the base one a transparent edge of 6 % (FEATHER in src/intro.js), and
the last scooter frame a soft oval. The app used to do this with CSS masks, which cost iPhones a lot of work on every
frame of a zoom. Only a transparency layer is added to the file: the picture data itself is copied byte for byte.
"""
import io
import json
import pathlib
import struct
from PIL import Image, ImageChops

DOCS = pathlib.Path(__file__).resolve().parents[2] / 'docs'
EDGE = .06


def chunks(d):
    i = 12
    while i < len(d):
        n = struct.unpack('<I', d[i + 4:i + 8])[0]
        yield d[i:i + 4], d[i + 8:i + 8 + n]
        i += 8 + n + (n & 1)


def add_alpha(path, alpha):
    """Rebuild the WebP as: header + our transparency + its own untouched picture data."""
    pic = dict(chunks(path.read_bytes()))[b'VP8 ']
    tmp = io.BytesIO(); im = Image.new('RGB', alpha.size); im.putalpha(alpha); im.save(tmp, 'WEBP', quality=50, alpha_quality=100, method=6)
    w, h = alpha.size
    parts = [(b'VP8X', bytes([16, 0, 0, 0]) + struct.pack('<I', w - 1)[:3] + struct.pack('<I', h - 1)[:3]), (b'ALPH', dict(chunks(tmp.getvalue()))[b'ALPH']), (b'VP8 ', pic)]
    body = b'WEBP' + b''.join(k + struct.pack('<I', len(v)) + v + b'\0' * (len(v) & 1) for k, v in parts)
    path.write_bytes(b'RIFF' + struct.pack('<I', len(body)) + body)


def ramp(n):
    e = n * EDGE
    return bytes(round(255 * min(1, (i + .5) / e, (n - i - .5) / e)) for i in range(n))


if __name__ == '__main__':
    for name, m in json.loads((DOCS / 'map' / 'map.json').read_text())['maps'].items():
        if name == 'flight':
            continue
        w, h = m['w'], m['h']
        across = Image.frombytes('L', (w, 1), ramp(w)).resize((w, h)); down = Image.frombytes('L', (1, h), ramp(h)).resize((w, h))
        add_alpha(DOCS / m['src'], ImageChops.multiply(across, down))
    p = DOCS / 'intro' / 'landing-last.webp'; w, h = Image.open(p).size
    oval = Image.new('L', (w, h)); oval.putdata([round(255 * max(0, min(1, (1 - (((x + .5) / w * 2 - 1) ** 2 + ((y + .5) / h * 2 - 1) ** 2) ** .5) * 2))) for y in range(h) for x in range(w)])
    add_alpha(p, oval)
