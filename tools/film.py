"""Prepare the landing film: python3 tools/film.py art/film/<clip>.mp4 [seconds under the finger, default 1.5]

Writes docs/intro/landing.mp4 plus its first and last frame. Every frame in the part the finger scrubs is a
keyframe, so an iPhone can jump to it instantly; the rest is compressed normally. Keep SCRUB in src/intro.js equal.
"""
import pathlib
import subprocess
import sys

OUT = pathlib.Path(__file__).resolve().parent.parent / 'docs' / 'intro'


def ff(*a):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *map(str, a)], check=True)


def main():
    src, scrub = sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 1.5
    film = OUT / 'landing.mp4'
    ff('-i', src, '-vf', "scale='min(iw,720)':-2", '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-bf', '0',
       '-force_key_frames', f'expr:lt(t,{scrub + .1})', '-g', '48', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', film)
    ff('-i', film, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '86', OUT / 'landing-first.webp')
    ff('-sseof', '-0.2', '-i', film, '-update', '1', '-c:v', 'libwebp', '-quality', '86', OUT / 'landing-last.webp')
    print(f'{film.name}: {film.stat().st_size / 1e6:.1f} MB')


main()
