#!/usr/bin/env python3
"""Youssef's own video, shown once before the gift link's first page.

    GIFT_KEY=... python3 tools/lock_hello.py video.mov      then python3 build.py

Makes any phone video fit (normal colours, 30 pictures a second, even loudness, no place or phone data inside) and locks it with the gift key
into docs/intro/hello.bin. The repo is public: never commit the open video or the key. Delete hello.bin and build to take the video out again."""
import base64
import json
import os
import pathlib
import subprocess
import sys
import tempfile

from cryptography.hazmat.primitives.ciphers.aead import AESGCM

OUT = pathlib.Path(__file__).resolve().parent.parent / 'docs' / 'intro' / 'hello.bin'


def fit(src, dst):
    info = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', src], capture_output=True, check=True).stdout)
    v = next(s for s in info['streams'] if s['codec_type'] == 'video'); sec = float(info['format']['duration'])
    if sec > 20:
        print(f'careful: {sec:.0f} s, and she cannot skip it')
    vf = []
    if v.get('color_transfer') in ('arib-std-b67', 'smpte2084'):               # an iPhone's HDR would look grey elsewhere
        vf += ['zscale=t=linear:npl=100', 'format=gbrpf32le', 'zscale=p=bt709', 'tonemap=hable:desat=0', 'zscale=t=bt709:m=bt709:r=tv']
    vf += ["scale='if(gt(iw,ih),min(1440,iw),-2)':'if(gt(iw,ih),-2,min(1440,ih))':flags=lanczos", 'fps=30', 'format=yuv420p']
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-map', '0:v:0', '-map', '0:a:0?', '-map_metadata', '-1', '-vf', ','.join(vf), '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow',
                    '-crf', '22', '-maxrate', '3400k', '-bufsize', '7M', '-af', 'loudnorm=I=-16:TP=-1.5', '-ar', '48000', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', dst], check=True)
    return sec


def main():
    key = base64.urlsafe_b64decode(os.environ['GIFT_KEY'].strip() + '='); assert len(key) == 32
    with tempfile.TemporaryDirectory() as d:
        dst = os.path.join(d, 'hello.mp4'); sec = fit(sys.argv[1], dst); data = pathlib.Path(dst).read_bytes()
    iv = os.urandom(12); OUT.write_bytes(iv + AESGCM(key).encrypt(iv, data, None))
    print(f'{OUT.name}: {sec:.1f} s, {len(data) / 1e6:.1f} MB, locked')


if __name__ == '__main__':
    main()
