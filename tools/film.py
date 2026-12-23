"""Prepare the opening film: python3 tools/film.py <clip.mp4> [seconds under the finger, default 2]

Works on any clip, also one dropped straight into docs/intro/dubai-flight.mp4: that original is kept in art/film/ first.
Writes docs/intro/dubai-flight.mp4 plus its first and last frame. Every frame in the part the finger scrubs is a
keyframe, so an iPhone can jump to it instantly; the rest is compressed normally. Keep SCRUB in src/intro.js equal.
"""
import pathlib
import shutil
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
FILM = ROOT / 'docs' / 'intro' / 'dubai-flight.mp4'


def ff(*a):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *map(str, a)], check=True)


def main():
    src, scrub = pathlib.Path(sys.argv[1]).resolve(), float(sys.argv[2]) if len(sys.argv) > 2 else 2
    if src == FILM:
        src = ROOT / 'art' / 'film' / 'dubai-flight-original.mp4'
        if src.exists():
            sys.exit(f'{src} is already there: move it away first if {FILM.name} is a newer clip')
        shutil.copy(FILM, src)
    ff('-i', src, '-vf', "scale='min(iw,720)':-2", '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-bf', '0',
       '-force_key_frames', f'expr:lt(t,{scrub + .1})', '-g', '48', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', FILM)
    ff('-i', FILM, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '86', FILM.with_name('dubai-flight-first.webp'))
    ff('-sseof', '-0.2', '-i', FILM, '-update', '1', '-c:v', 'libwebp', '-quality', '86', FILM.with_name('dubai-flight-last.webp'))
    print(f'{FILM.name}: {FILM.stat().st_size / 1e6:.1f} MB')


main()
