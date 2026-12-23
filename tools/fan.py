"""Keep the propeller turning from the very first moment: python3 tools/fan.py [clip, default art/film/dubai-flight-v3.mp4]

In the clip the propeller stands still for half a second. This takes the blades out of the picture (they turn, so the
picture behind them can be put together from several frames) and writes
  docs/intro/dubai-flight-first.webp   frame 1 without blades, shown while the opening waits
  docs/intro/fan.webp                  the real blades with motion blur, turned by CSS on top of it (place: HUB, FANR in src/intro.js)
  docs/intro/fan.wav                   its sound: two seconds that repeat without a seam, coloured like the engine in the film
  docs/intro/dubai-flight.mp4          the film (through tools/film.py) with those blades already turning in its first frames
Needs opencv-python-headless and numpy.
"""
import pathlib
import subprocess
import sys
import tempfile
import wave
import cv2
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent.parent
W, H, FPS = 1080, 1920, 24
HUB, FANR = (290, 1297), 375          # middle and reach of the propeller in frame 1
OWN = 20                              # from this frame on, the clip's own propeller is a proper blur
CLEAN = (0, 10, 12, 13, 14, 15, 16)   # frames with the blades in different places
TURN = 32                             # degrees per film frame


def read(clip):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', clip, '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3)


def register(frames):
    """Where frame 1 went in every later frame (the camera pushes in a little)."""
    g0 = cv2.cvtColor(frames[0], cv2.COLOR_BGR2GRAY); m = np.zeros_like(g0); m[780:1250, 480:900] = 255
    orb = cv2.ORB_create(4000); k0, d0 = orb.detectAndCompute(g0, m); out = []
    for f in frames:
        k, d = orb.detectAndCompute(cv2.cvtColor(f, cv2.COLOR_BGR2GRAY), cv2.dilate(m, np.ones((61, 61))))
        q = cv2.BFMatcher(cv2.NORM_HAMMING, True).match(d0, d)
        out.append(cv2.estimateAffinePartial2D(np.float32([k0[a.queryIdx].pt for a in q]), np.float32([k[a.trainIdx].pt for a in q]), ransacReprojThreshold=1.5)[0])
    return out


def blades(frame, plate):
    """The propeller as premultiplied colour + coverage, centred on the hub: the top blade of frame 1 (the only one that lies on light parts all the way), three times."""
    x, y = HUB; r = FANR; size = 2 * r
    M = np.float32([[1, 0, r - x], [0, 1, r - y]])
    f, p = (cv2.warpAffine(i, M, (size, size), borderMode=cv2.BORDER_REPLICATE).astype(np.float32) for i in (frame, plate))
    near = np.zeros((size, size), np.uint8); cv2.line(near, (r, r), (TIP[0] - x + r, TIP[1] - y + r), 255, 100)
    seen = ((np.abs(f - p).max(2) > 40) & (near > 0)).astype(np.uint8)
    seen = cv2.morphologyEx(seen, cv2.MORPH_OPEN, np.ones((7, 7)))
    n, lab, st, _ = cv2.connectedComponentsWithStats(seen); big = np.isin(lab, 1 + np.flatnonzero(st[1:, 4] > 500)).astype(np.uint8)   # the plane's outlines cut the blade in pieces
    one = np.zeros_like(big); cv2.fillConvexPoly(one, cv2.convexHull(cv2.findNonZero(big)), 1)
    cover = cv2.GaussianBlur(one.astype(np.float32), (0, 0), 1.3); pre = np.dstack([f * cover[..., None], cover]); out = np.zeros_like(pre)
    for a in (0, 120, 240):
        b = cv2.warpAffine(pre, cv2.getRotationMatrix2D((r, r), a, 1), (size, size)); out = out * (1 - b[..., 3:]) + b
    return out


def blur(pre, half, n=25):
    r = FANR; return sum(cv2.warpAffine(pre, cv2.getRotationMatrix2D((r, r), a, 1), (2 * r, 2 * r), flags=cv2.INTER_LINEAR) for a in np.linspace(-half, half, n)) / n


def purr(clip, out, sr=22050, secs=2, beat=24):
    """Noise with the colour of the film's own engine, chopped by the passing blades. Everything repeats exactly within `secs`."""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', '1', '-t', '1.4', '-i', clip, '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.float32); n = sr * secs; f = np.fft.rfftfreq(n, 1 / sr); t = np.arange(n) / sr; rng = np.random.default_rng(12)
    mag = np.abs(np.fft.rfft(a * np.hanning(len(a)), n)); mag = np.convolve(mag, np.ones(41) / 41, 'same')
    mag *= np.clip((f - 60) / 60, 0, 1) * (1 + np.clip(f / 500, 0, 3)) * np.clip((7000 - f) / 3000, 0, 1)     # a phone speaker has no bass: lift what it can play
    air = np.fft.irfft(mag * np.exp(2j * np.pi * rng.random(len(f))), n); air /= air.std()
    motor = sum(np.sin(2 * np.pi * beat * k * t + rng.random() * 6.3) / k ** .7 for k in range(4, 40)); motor /= motor.std()
    chop = .35 + .65 * (.5 + .5 * np.cos(2 * np.pi * beat * t)) ** 2
    s = (air + .55 * motor) * chop; s = np.tanh(s / s.std() * .28)
    with wave.open(str(out), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((s * 32000).astype('<i2').tobytes())


TIP = (222, 950)                      # of the top blade in frame 1


def main():
    clip = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / 'art' / 'film' / 'dubai-flight-v3.mp4')
    film = read(clip).copy(); A = register(film[:OWN])
    flat = np.stack([cv2.warpAffine(film[i], A[i], (W, H), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE) for i in CLEAN])
    # a blade is darker than nearly everything it covers, so the upper middle of the frames is the picture without it
    plate = np.sort(flat, 0)[len(CLEAN) // 2 + 1]
    x, y = HUB; yy, xx = np.mgrid[:H, :W]; d = np.hypot(xx - x, yy - y)
    ring = np.clip((FANR + 12 - d) / 24, 0, 1) * np.clip((d - 66) / 6, 0, 1)       # only where the blades sweep; the hub itself stays
    base = film[0].astype(np.float32); base = base + (plate - base) * ring[..., None]
    sharp = blur(blades(film[0], base), 6); r = FANR
    sy, sx = np.mgrid[:2 * r, :2 * r]; hole = np.clip((np.hypot(sx - r, sy - r) - 66) / 4, 0, 1)
    for i in range(OWN):
        f = film[i].astype(np.float32); B = cv2.warpAffine(base, A[i], (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        k = cv2.warpAffine(ring.astype(np.float32), A[i], (W, H)); f += (B - f) * k[..., None]
        s = cv2.warpAffine(sharp * hole[..., None], cv2.getRotationMatrix2D((r, r), i * TURN, 1), (2 * r, 2 * r))
        T = A[i] @ np.vstack([[1, 0, x - r], [0, 1, y - r], [0, 0, 1]]); s = cv2.warpAffine(s, T, (W, H))
        film[i] = np.clip(f * (1 - s[..., 3:]) + s[..., :3], 0, 255).astype(np.uint8)
    out = ROOT / 'docs' / 'intro'
    with tempfile.TemporaryDirectory() as t:
        tmp = pathlib.Path(t) / 'fan.mp4'
        p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', clip, '-map', '0:v', '-map', '1:a',
                              '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
                              '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '10', '-pix_fmt', 'yuv420p', '-c:a', 'copy', tmp], stdin=subprocess.PIPE)
        p.stdin.write(film.tobytes()); p.stdin.close(); assert p.wait() == 0
        subprocess.run([sys.executable, ROOT / 'tools' / 'film.py', tmp], check=True)
    from PIL import Image
    Image.fromarray(cv2.cvtColor(np.clip(base, 0, 255).astype(np.uint8), cv2.COLOR_BGR2RGB)).resize((720, 1280), Image.LANCZOS).save(out / 'dubai-flight-first.webp', quality=86, method=6)
    s = sharp * hole[..., None]; al = s[..., 3:]; rgb = np.where(al > .004, s[..., :3] / np.maximum(al, .004), 0)
    im = Image.fromarray(np.dstack([rgb[..., ::-1], al * 255]).clip(0, 255).astype(np.uint8), 'RGBA').resize((520, 520), Image.LANCZOS)
    im.save(out / 'fan.webp', quality=84, method=6)
    purr(clip, out / 'fan.wav')
    print('fan.webp', (out / 'fan.webp').stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
