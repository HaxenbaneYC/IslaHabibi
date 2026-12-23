"""Spots for the living map, checked against the painted pixels: python3 tools/map/life.py -> docs/map/life.json

Each entry is [picture it belongs to, kind, merc x, merc y]. Waves are scattered over open water; everything else is
listed here by lon/lat and refused if it would stand on the wrong side of the shore.
"""
import json
import math
import pathlib
import random
from PIL import Image

DOCS = pathlib.Path(__file__).resolve().parents[2] / 'docs'
MAPS = json.loads((DOCS / 'map' / 'map.json').read_text())['maps']
IMG = {n: Image.open(DOCS / m['src']).convert('RGB') for n, m in MAPS.items()}
SEA = {'dolphin', 'turtle'}
SPOTS = {
    'philippines': [
        ('friend', 121.35, 17.3), ('friend', 120.75, 15.5), ('friend', 123.35, 13.45), ('friend', 121.15, 12.85), ('friend', 124.75, 6.25), ('friend', 122.25, 7.4),
        ('palm', 120.55, 16.4), ('palm', 121.75, 16.6), ('palm', 125.9, 8.6), ('palm', 124.2, 7.6), ('palm', 122.4, 11.1), ('palm', 117.6, 8.75),
        ('dolphin', 126.6, 14.6), ('dolphin', 118.4, 13.6), ('turtle', 120.4, 8.1), ('turtle', 118.6, 16.2)],
    'flight': [
        ('palm', 76.6, 10.4), ('palm', 80.7, 7.4), ('palm', 78.6, 12.6), ('palm', 100.6, 15.2), ('palm', 105.6, 20.6), ('palm', 108.1, 13.9), ('palm', 95.3, 19.6), ('palm', 57.2, 21.7),
        ('dolphin', 65.5, 18.5), ('dolphin', 87.5, 15.0), ('dolphin', 112.5, 13.0), ('turtle', 70.0, 14.0), ('turtle', 91.0, 9.0), ('turtle', 110.6, 9.4)],
    'siargao': [('friend', 126.04, 9.965), ('friend', 126.06, 9.80), ('friend', 125.985, 9.86), ('friend', 126.12, 9.83), ('palm', 126.03, 9.92), ('palm', 126.09, 9.86), ('turtle', 126.16, 9.95), ('dolphin', 126.17, 9.70)],
    'cebu': [('friend', 123.86, 10.36), ('friend', 123.83, 10.41), ('palm', 123.98, 10.29)],
    'elnido': [('friend', 119.42, 11.13), ('friend', 119.46, 11.06), ('palm', 119.45, 11.18), ('turtle', 119.33, 11.2)],
    'uae': [('palm', 55.25, 25.1), ('palm', 55.75, 25.35), ('palm', 55.62, 24.95), ('dolphin', 54.75, 25.45), ('turtle', 54.95, 25.62)],
}
WAVES = {'philippines': (34, 105), 'flight': (64, 120), 'siargao': (18, 150), 'uae': (16, 150)}


def merc(lon, lat):
    return (lon + 180) / 360, (1 - math.log(math.tan(math.pi / 4 + lat * math.pi / 360)) / math.pi) / 2


def water(n, x, y, r):
    im = IMG[n]
    hits = [im.getpixel((min(im.width - 1, max(0, x + dx * r)), min(im.height - 1, max(0, y + dy * r)))) for dx in (-1, 0, 1) for dy in (-1, 0, 1)]
    return sum(p[2] > p[0] + 45 and p[2] >= p[1] for p in hits) / 9


random.seed(12)
out = []
for name, spots in SPOTS.items():
    l, t, r, b = MAPS[name]['merc']; w, h = IMG[name].size
    for kind, lon, lat in spots:
        mx, my = merc(lon, lat); x, y = int((mx - l) / (r - l) * w), int((my - t) / (b - t) * h)
        wet = water(name, x, y, 8) if 0 <= x < w and 0 <= y < h else -1
        ok = wet == 1 if kind in SEA else 0 <= wet <= .34
        print(f'{"ok  " if ok else "DROP"} {name} {kind} {lon},{lat} wet={wet:.2f}')
        if ok:
            out.append([name, kind, round(mx, 7), round(my, 7)])
for name, (n, gap) in WAVES.items():
    l, t, r, b = MAPS[name]['merc']; w, h = IMG[name].size; got = []
    for _ in range(6000):
        x, y = random.randint(w // 16, w * 15 // 16), random.randint(h // 16, h * 15 // 16)
        if len(got) < n and water(name, x, y, 26) == 1 and all((x - a) ** 2 + (y - c) ** 2 > gap ** 2 for a, c in got):
            got.append((x, y)); out.append([name, 'wave', round(l + x / w * (r - l), 7), round(t + y / h * (b - t), 7)])
    print(name, 'waves', len(got))
(DOCS / 'map' / 'life.json').write_text('[\n' + ',\n'.join(json.dumps(e) for e in out) + '\n]\n')
