"""Playwright checks for the landing, the film and the journey map. Run: python3 tests/test_intro.py  (after python3 build.py)

Each scenario has its own server and browser, so they run side by side (about a minute in all).
Name one or more to run only those: python3 tests/test_intro.py story offline
"""
import base64
import concurrent.futures
import functools
import http.server
import io
import json
import os
import pathlib
import re
import subprocess
import sys
import tempfile
import threading
import time
import traceback
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DOCS = ROOT / 'docs'
SHOTS = ROOT / 'tests' / 'shots'
MAP = json.loads((DOCS / 'map' / 'map.json').read_text())
FLIGHT = MAP['maps']['flight']['merc']
STATE = '''() => { const s = __intro(), q = c => [...document.querySelectorAll(c)];
  return {...s, imgs: q('.in-imgs img[src]').map(i => i.dataset.map),
          boxes: q('.in-imgs img[src]').filter(i => i.style.opacity > 0).map(i => { const r = i.getBoundingClientRect(); return [i.dataset.map, r.left, r.top, r.right, r.bottom]; }), labels: q('.in-lab.on').map(e => e.innerText.replace(/\\s+/g, ' ').trim()),
          faces: q('.in-face.on').length, pins: q('.in-pin').map(e => ({on: e.classList.contains('on'), x: e.getBoundingClientRect().x, y: e.getBoundingClientRect().y}))} }'''


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def end_headers(self):
        if self.path.endswith('.mp4'):
            self.send_header('Cache-Control', 'no-store')          # so 'offline' really means no film
        super().end_headers()


def phone(p, w=390, h=844, sw='block', motion='no-preference', ua=None):
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(DOCS)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx = b.new_context(viewport={'width': w, 'height': h}, service_workers=sw, reduced_motion=motion, has_touch=True, is_mobile=True, user_agent=ua)
    pg = ctx.new_page(); pg.set_default_timeout(15000)
    pg.errors = []; pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    return pg, f'http://127.0.0.1:{srv.server_port}/'


def stage(pg, name, timeout=30000, unwrap=True):
    pg.wait_for_function(f"__intro().stage === '{name}'", timeout=timeout, polling=30)
    if name == 'land' and unwrap and pg.locator('#in-gift').count():                          # the present on top: open it first
        pg.evaluate("document.querySelector('#in-gift').click()"); pg.wait_for_selector('#in-gift', state='detached')


def swipe(pg, to=1.0, lift=True):
    """Drag the YES knob to the right along its rail; 1.0 is the whole way."""
    k = pg.locator('#in-yes').bounding_box(); x, y = k['x'] + k['width'] / 2, k['y'] + k['height'] / 2
    r = pg.evaluate("document.querySelector('.in-track').clientWidth - document.querySelector('.in-knob').offsetWidth - 10")
    pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x + r * to, y, steps=12)
    if lift:
        pg.mouse.up()
    return r


def timed(pg, points):
    """A swipe with exact finger times, [(ms, x, y), ...]: how busy this computer is must not change how fast it looks."""
    c = pg.context.new_cdp_session(pg); t0 = time.time()
    for i, (ms, x, y) in enumerate(points):
        c.send('Input.dispatchTouchEvent', {'type': 'touchMove' if i else 'touchStart', 'touchPoints': [{'x': x, 'y': y}], 'timestamp': t0 + ms / 1000})
    c.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': [], 'timestamp': t0 + points[-1][0] / 1000 + .012})


MOVING = '[...new Set(document.getAnimations().flatMap(a => a.effect.getKeyframes().flatMap(k => Object.keys(k))))]'
CHEAP = {'transform', 'opacity', 'offset', 'easing', 'composite', 'computedOffset'}            # nothing else may move
SCENE = "(() => { const v = document.querySelector('.in-vid'); return {opacity: getComputedStyle(document.querySelector('.in-scene')).opacity, length: v.duration, muted: v.muted}; })()"
FILM_AT = "document.querySelector('.in-vid').currentTime"


def seen(pg):
    return pg.evaluate("(JSON.parse(localStorage.getItem('isla_v1_prefs') || '{}')).introSeen") == 3


def check_camera(s, w, h):
    c = s['cam']; vh = c['w'] * h / w
    assert len(s['imgs']) <= 3, ('more than 3 pictures decoded', s['imgs'], s['t'])
    assert vh <= .1121, ('view too tall', vh)
    e = 1e-9
    assert c['cx'] - c['w'] / 2 >= FLIGHT[0] - e and c['cx'] + c['w'] / 2 <= FLIGHT[2] + e, ('empty edge', c)
    assert c['cy'] - vh / 2 >= FLIGHT[1] - e and c['cy'] + vh / 2 <= FLIGHT[3] + e, ('empty edge', c)


def check_pins(s, w, h):
    """Every pin and every picture sits where map.json says: x = (merc.x - cam.x) * scale."""
    c = s['cam']; k = w / c['w']
    for name, *box in s['boxes']:
        m = MAP['maps'][name]['merc']
        want = [(v - (c['cy'] if i % 2 else c['cx'])) * k + (h if i % 2 else w) / 2 for i, v in enumerate(m)]
        off = max(abs(a - b) for a, b in zip(box, want)); assert off < max(.5, (m[2] - m[0]) * k * .001), (name, off, s['stage'], s['t'])
    for name, pin in zip(('DXB', 'CEB', 'ENI', 'IAO'), s['pins']):
        mx, my = MAP['places'][name]['merc']
        if pin['on']:
            x, y = (mx - c['cx']) * k + w / 2, (my - c['cy']) * k + h / 2
            assert abs(pin['x'] - x) < .2 and abs(pin['y'] - y) < .2, (name, pin, x, y)


def story(p):
    pg, base = phone(p)
    pg.goto(base + '#plan')
    saved = {'v': 1, 'ticks': {'d1-0': {'done': True, 't': 5}}, 'check': {}, 'custom': {}}
    pg.evaluate('s => localStorage.setItem("isla_v1", JSON.stringify(s))', saved)
    before = pg.evaluate('localStorage.getItem("isla_v1")')
    assert pg.locator('#intro').count() == 0, 'a link to a tab must not open the landing'
    pg.goto('about:blank'); pg.goto(base); stage(pg, 'land')
    assert pg.get_attribute('.in-title', 'aria-label') == ' '.join(pg.inner_text('.in-title').split()) == 'Ready for the adventure?'; pg.wait_for_timeout(1700)
    assert pg.inner_text('.in-hint') == 'Swipe to travel to the islands!'
    assert pg.inner_text('#in-yes') == 'YES'
    b = pg.locator('.in-track').bounding_box(); assert b['width'] == 346 and pg.evaluate("getComputedStyle(document.querySelector('.in-track')).opacity") == '1', ('the slider is not there', b)
    names = re.findall(r'@keyframes (\w+)', (ROOT / 'src' / 'style.css').read_text()); assert len(names) == len(set(names)), 'two animations share a name'
    box = pg.locator('#in-yes').bounding_box(); x, y = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
    # let go early: the knob follows, then springs back and nothing starts
    pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x + 30, y, steps=4)
    assert abs(pg.locator('#in-yes').bounding_box()['x'] - (box['x'] + 30)) < 2, 'knob does not follow the finger'
    pg.mouse.up(); pg.wait_for_timeout(600)
    assert abs(pg.locator('#in-yes').bounding_box()['x'] - box['x']) < 1 and pg.evaluate('__intro().stage') == 'land'
    # a tap alone never starts it
    pg.mouse.click(x, y); pg.touchscreen.tap(x, y); pg.wait_for_timeout(900)
    assert pg.evaluate('__intro().stage') == 'land', 'a tap must not start the film'
    # the film moves with the finger, and rewinds when it lets go
    pg.wait_for_function("__intro().film === 'ok'")
    r = swipe(pg, .3, lift=False); pg.wait_for_timeout(350); a = pg.evaluate(FILM_AT)
    pg.mouse.move(x + .6 * r, y, steps=6); pg.wait_for_timeout(350); b = pg.evaluate(FILM_AT)
    assert .5 < a < .7 and 1.1 < b < 1.3, ('film does not follow the finger', a, b)
    assert pg.evaluate("getComputedStyle(document.querySelector('.in-vid')).opacity === '1' && getComputedStyle(document.querySelector('.in-first')).opacity === '0' && document.querySelector('.in-vid').paused")
    pg.mouse.up(); pg.wait_for_timeout(800); assert pg.evaluate(FILM_AT) < .05 and pg.evaluate('__intro().stage') == 'land', 'should rewind'
    pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x - 40, y - 200, steps=6); pg.mouse.up(); pg.wait_for_timeout(200)
    assert pg.evaluate('__intro().stage') == 'land', 'only a swipe to the right counts'
    # a quick flick that starts on the picture is enough; the film goes on from there
    path = lambda *at: [(ms, 70 + r * q, 380 + 10 * q) for ms, q in at]
    timed(pg, path((0, 0), (100, .2), (250, .4), (400, .55), (600, .65), (700, .7))); pg.wait_for_timeout(700)
    assert pg.evaluate('__intro().stage') == 'land', 'a slow swipe that stops early must rewind'
    timed(pg, path((0, 0), (40, .3), (80, .6), (110, .7), (400, .7), (560, .701))); pg.wait_for_timeout(700)
    assert pg.evaluate('__intro().stage') == 'land', 'a finger that comes to rest before lifting must rewind'
    timed(pg, path((0, 0), (16, .1), (50, .3), (90, .5), (130, .63), (198, .7)))       # quick, but slowing down at the end
    assert pg.evaluate('__intro().stage') == 'film', 'a quick swipe must start the film'
    pg.wait_for_function("document.querySelector('.in-vid').currentTime > 2")
    assert not pg.evaluate("document.querySelector('.in-vid').muted"), 'the film should play with sound after the swipe'
    stage(pg, 'map'); t0 = time.time(); order = []; seen_maps = set(); landed = False; widths = []
    while True:
        s = pg.evaluate(STATE)
        if s['stage'] == 'done':
            break
        check_camera(s, 390, 844); check_pins(s, 390, 844); seen_maps |= set(s['imgs'])
        for l in s['labels']:
            if l not in order:
                order.append(l)
        if s['stage'] == 'arrival' and not landed:              # landed in Cebu: the scooter film, out of the pin, with sound
            landed = True; assert order == ['Dubai', '1 Cebu'], order
            pg.wait_for_function("document.querySelector('#intro.arrive') && document.querySelector('.in-vid').currentTime > 1", polling=30); v = pg.evaluate(SCENE)
            assert v['opacity'] == '1' and abs(v['length'] - 7.5) < .3 and not v['muted'], ('the scooter film should play on landing', v)
            pg.screenshot(path=str(SHOTS / 'intro-landed.png')); pg.wait_for_timeout(400)
            s = pg.evaluate(STATE); assert s['cam']['w'] < .0003 and 'cebu' in s['imgs'], ('the map should wait close to the ground', s['cam'])
            pg.evaluate("() => { window.flash = 0; (function f() { const r = document.getElementById('intro'); if (!r) return; if (!r.classList.contains('arrive')) flash = Math.max(flash, +getComputedStyle(document.querySelector('.in-scene')).opacity); requestAnimationFrame(f); })(); }")
        elif landed and s['stage'] == 'map':
            widths.append(s['cam']['w'])
        assert time.time() - t0 < 40
        pg.wait_for_timeout(50)
    took = time.time() - t0
    assert landed and widths == sorted(widths) and widths[0] < .003 and widths[-1] > .02, ('the camera should only rise after the film', widths[:5], widths[-1])
    assert 17 <= took <= 26, ('map and scooter film should take about 20 s', took)
    assert order == ['Dubai', '1 Cebu', '2 El Nido', '3 Siargao'], order
    assert {'philippines', 'uae', 'gulf', 'flight', 'cebu-wide', 'cebu'} <= seen_maps, seen_maps
    pg.wait_for_timeout(700); assert pg.evaluate('flash') < .01, 'the scooter film flashes when it is gone'
    pg.screenshot(path=str(SHOTS / 'intro-final.png'))
    # fingers: drag far past the edge, zoom in and out; the limits hold
    for dx, dy in ((300, 700), (-300, -700), (-300, 0), (-300, 0)):
        pg.mouse.move(195, 420); pg.mouse.down(); pg.mouse.move(195 + dx / 2, 420 + dy / 2, steps=5); pg.mouse.up(); pg.wait_for_timeout(60)
        check_camera(pg.evaluate(STATE), 390, 844); check_pins(pg.evaluate(STATE), 390, 844)
    pinch = '''([a, b]) => { const r = document.getElementById('intro'), f = (t, id, y) => r.dispatchEvent(new PointerEvent(t, {pointerId: id, clientX: 195, clientY: y, bubbles: true}));
      f('pointerdown', 11, 400 - a); f('pointerdown', 12, 400 + a);
      for (let i = 1; i <= 20; i++) { const d = a + (b - a) * i / 20; f('pointermove', 11, 400 - d); f('pointermove', 12, 400 + d); }
      f('pointerup', 11, 400 - b); f('pointerup', 12, 400 + b); }'''
    w0 = pg.evaluate('__intro().cam.w'); pg.evaluate(pinch, [40, 90]); w1 = pg.evaluate('__intro().cam.w'); assert w1 < w0, 'pinch does not zoom in'
    for _ in range(4):
        pg.evaluate(pinch, [20, 300])
    pg.wait_for_timeout(700); s = pg.evaluate(STATE); check_camera(s, 390, 844); assert s['cam']['w'] >= .00299, 'too deep'
    for _ in range(4):
        pg.evaluate(pinch, [300, 20])
    pg.wait_for_timeout(700); check_camera(pg.evaluate(STATE), 390, 844)
    pg.click('#in-done'); pg.wait_for_timeout(700)
    assert pg.locator('#intro').count() == 0 and seen(pg)
    assert pg.evaluate('localStorage.getItem("isla_v1")') == before, 'the intro touched the trip data'
    pg.click('.tab[data-v=check]')                                             # the app under it is usable again
    pg.goto('about:blank'); pg.goto(base); pg.wait_for_timeout(500)
    assert pg.locator('#intro').count() == 0, 'plays by itself only once'
    return pg


def skip_and_speed(p):
    pg, base = phone(p)
    pg.goto(base); stage(pg, 'land'); pg.wait_for_timeout(300); assert set(pg.evaluate(MOVING)) <= CHEAP, pg.evaluate(MOVING)
    b = pg.locator('#in-skip').bounding_box(); assert b['width'] >= 44 and b['height'] >= 44
    pg.click('#in-skip'); pg.wait_for_timeout(600); assert pg.locator('#intro').count() == 0 and seen(pg)
    pg.click('.tab[data-v=info]')
    pg.click('#replayintro'); stage(pg, 'land'); swipe(pg); stage(pg, 'film')
    pg.click('#in-skip'); pg.wait_for_timeout(600); assert pg.locator('#intro').count() == 0
    pg.click('#replayintro'); stage(pg, 'land'); pg.focus('#in-yes'); pg.keyboard.press('Enter'); stage(pg, 'film')
    stage(pg, 'map'); pg.wait_for_function('__intro().t > 1.5'); t0 = time.time(); pg.touchscreen.tap(195, 600); stage(pg, 'arrival')
    pg.wait_for_selector('#intro.arrive'); pg.wait_for_timeout(300); pg.touchscreen.tap(195, 600)   # a tap ends the scooter film too
    stage(pg, 'map'); pg.touchscreen.tap(195, 600); stage(pg, 'done')
    assert time.time() - t0 < 8, ('a tap should speed it up', time.time() - t0)
    assert pg.evaluate(STATE)['labels'] == ['Dubai', '1 Cebu', '2 El Nido', '3 Siargao']
    pg.click('#in-done'); pg.wait_for_timeout(600)
    pg.click('#replayintro'); stage(pg, 'land'); swipe(pg); stage(pg, 'map'); pg.click('#in-skip'); pg.wait_for_timeout(600)
    assert pg.locator('#intro').count() == 0
    credits = pg.inner_text('.credits')
    for must in ('EOxCloudless 2024', 'EOX IT Services GmbH', 'modified Copernicus Sentinel data 2024', 'CC BY-NC-SA 4.0', 'OpenStreetMap contributors', 'rendering © EOX'):
        assert must in credits, must
    assert pg.evaluate('document.documentElement.scrollWidth') <= 390
    return pg


def film_trouble(p):
    pg, base = phone(p)
    pg.route('**/dubai-flight.mp4', lambda r: r.abort()); pg.route('**/landing.mp4', lambda r: r.abort())      # both from the start: the second one is fetched early
    pg.goto(base); stage(pg, 'land'); swipe(pg); stage(pg, 'map', 6000)
    # the scooter film does not come either: its picture instead, then the finished map
    pg.touchscreen.tap(195, 600); stage(pg, 'arrival'); pg.wait_for_timeout(900)
    assert pg.evaluate("(() => { const v = document.querySelector('.in-vid'), r = document.querySelector('.in-rise'); return getComputedStyle(r).opacity === '1' && getComputedStyle(v).opacity === '0' && r.src.includes('landing-last') && r.naturalWidth > 0; })()")
    stage(pg, 'done', 12000); pg.click('#in-done'); pg.wait_for_timeout(500); pg.unroute('**/dubai-flight.mp4'); pg.unroute('**/landing.mp4')
    # the phone refuses sound: play it muted
    pg.evaluate('''() => { const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () {
        return this.muted ? play.call(this) : Promise.reject(new DOMException('no', 'NotAllowedError')); } }''')
    pg.click('.tab[data-v=info]'); pg.click('#replayintro'); stage(pg, 'land'); finger(pg)
    pg.wait_for_function("__intro().stage === 'film' && document.querySelector('.in-vid').currentTime > 2"); assert pg.evaluate("document.querySelector('.in-vid').muted")
    pg.click('#in-skip'); pg.wait_for_timeout(500)
    # no map data at all: the app still opens
    pg.route('**/map.json', lambda r: r.abort()); pg.route('**/dubai-flight.mp4', lambda r: r.abort())
    pg.goto('about:blank'); pg.goto(base + '#info'); pg.click('#replayintro'); stage(pg, 'land'); swipe(pg); pg.wait_for_timeout(1200)
    assert pg.locator('#intro').count() == 0
    return pg


def reduced_and_sizes(p):
    for w, h in ((320, 568), (360, 740), (390, 844), (430, 932)):
        pg, base = phone(p, w, h, motion='reduce')
        pg.goto(base); stage(pg, 'land')
        t = pg.locator('.in-title').bounding_box(); assert t['y'] + t['height'] < h * .36, ('title over the picture', w)
        k = pg.locator('.in-track').bounding_box(); assert k['y'] > h * .7 and k['x'] >= 16, ('slider over the picture', w, k)
        for sel in ('#in-yes', '#in-skip', '.in-hint'):
            b = pg.locator(sel).bounding_box(); assert b['x'] >= 0 and b['x'] + b['width'] <= w and b['y'] + b['height'] <= h, (sel, w)
        pg.screenshot(path=str(SHOTS / f'intro-landing-{w}.png'))
        swipe(pg); stage(pg, 'done', 4000); pg.wait_for_timeout(700)       # no film, no flight: the finished map
        for _ in range(20):                                                 # a busy computer needs longer to unpack the pictures
            s = pg.evaluate(STATE)
            if {'flight', 'philippines'} <= {b[0] for b in s['boxes']}: break
            pg.wait_for_timeout(200)
        check_camera(s, w, h); check_pins(s, w, h)
        assert {'flight', 'philippines'} <= {b[0] for b in s['boxes']}, 'the finished map is missing a picture'
        assert s['labels'] == ['Dubai', '1 Cebu', '2 El Nido', '3 Siargao'], s['labels']
        boxes = pg.evaluate("[...document.querySelectorAll('.in-lab.on > span')].slice(1).concat(document.querySelectorAll('.in-face.on .in-pair')[0]).map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })")
        for a in boxes:
            assert a[0] >= 0 and a[2] <= w, ('label off screen', w, a)
        for i, a in enumerate(boxes):
            for b in boxes[i + 1:]:
                assert a[2] <= b[0] + 1 or b[2] <= a[0] + 1 or a[3] <= b[1] + 1 or b[3] <= a[1] + 1, ('labels overlap', w, a, b)
        assert pg.evaluate("+document.querySelector('.in-route').dataset.dots") > 30
        b = pg.locator('#in-done').bounding_box(); assert b['height'] >= 44
        pg.screenshot(path=str(SHOTS / f'intro-map-{w}.png'))
        pg.click('#in-done'); pg.wait_for_timeout(500); assert pg.locator('#intro').count() == 0 and seen(pg) and not pg.errors, pg.errors
    return pg


def offline(p):
    pg, base = phone(p, sw='allow')
    pg.goto(base); stage(pg, 'land')
    pg.evaluate('navigator.serviceWorker.ready.then(() => 1)')
    pg.wait_for_function('__intro().cam'); pg.click('#in-skip')
    keys = "caches.open('isla-art').then(c => c.keys()).then(k => k.map(r => new URL(r.url).pathname.slice(1)))"
    want = {'map/map.json', 'map/life.json', 'map/him.webp', 'map/her.webp', 'map/him-blink.webp', 'map/her-blink.webp', 'map/plane.webp', 'intro/dubai-flight-first.webp', 'intro/landing-last.webp'} | {m['src'] for m in MAP['maps'].values()}
    for _ in range(100):
        got = set(pg.evaluate(keys))
        if want <= got:
            break
        pg.wait_for_timeout(100)
    assert want <= got, want - got
    assert not any('mp4' in g for g in got), 'the film must not be cached'
    pg.context.set_offline(True); pg.reload(); pg.wait_for_function('window.__booted')
    pg.click('.tab[data-v=info]'); pg.click('#replayintro'); stage(pg, 'land')
    assert pg.evaluate("(async () => { const i = document.querySelector('.in-first'); await i.decode(); return i.naturalWidth; })()") > 0
    swipe(pg); stage(pg, 'map', 8000); pg.wait_for_function('__intro().t > 1.5')
    pg.wait_for_function("[...document.querySelectorAll('.in-imgs img[src]')].some(i => i.naturalWidth > 0 && i.style.opacity == 1)")
    assert pg.evaluate('__intro().film') == 'no'
    pg.touchscreen.tap(195, 600); stage(pg, 'arrival'); assert pg.evaluate("document.querySelector('.in-rise').naturalWidth") > 0, 'no picture for the landing'
    stage(pg, 'done'); assert len(pg.evaluate(STATE)['imgs']) >= 2
    return pg


def first_open(p):
    """Never an empty screen, the film before the map pictures, the new opening also on phones that saw the old one; the map saved for the boat in any case."""
    pg, base = phone(p, sw='allow'); got = []
    pg.on('request', lambda r: got.append(r.url.replace(base, '')))
    pg.goto(base + '#plan'); pg.evaluate("localStorage.setItem('isla_v1_prefs', JSON.stringify({me: 'b', introSeen: 1}))")
    names, t0 = [m['src'] for m in MAP['maps'].values()], time.time()
    while not pg.evaluate("n => caches.open('isla-art').then(c => c.keys()).then(k => n.every(f => k.some(r => r.url.includes(f))))", names):      # evaluate waits for a promise, wait_for_function does not
        assert time.time() - t0 < 15, 'the map was not saved'; pg.wait_for_timeout(100)
    pg.goto('about:blank'); pg.evaluate('1'); got.clear()
    pg.route('**/dubai-flight-first.webp*', lambda r: (time.sleep(1), r.continue_())); pg.route('**/*.mp4', lambda r: (time.sleep(1.5), r.continue_()))
    pg.goto(base, wait_until='commit'); stage(pg, 'land')
    assert 'data:image/webp' in pg.evaluate("getComputedStyle(document.querySelector('.in-first')).backgroundImage"), 'an empty screen while the picture loads'
    assert not pg.evaluate("document.documentElement.classList.contains('opening')") and pg.locator('#who-b.on').count() == 1
    pg.wait_for_function("__intro().film === 'ok'"); pg.wait_for_function("document.querySelector('.in-imgs img[src]')")
    pics = [u for u in got if re.match(r'map/(uae|gulf|flight|philippines|cebu)', u)]
    assert not pics or got.index('intro/dubai-flight.mp4') < got.index(pics[0]), ('the map pictures starve the film', got)
    pg.click('#in-skip'); pg.wait_for_timeout(600); assert seen(pg)
    pg.goto('about:blank'); pg.goto(base); pg.wait_for_timeout(500); assert pg.locator('#intro').count() == 0, 'only once per phone'
    assert pg.evaluate("getComputedStyle(document.body, '::before').content") in ('none', 'normal')
    return pg


def living_map(p):
    """Friends are there on landing, spread out at random, clear of the signs; a tap buzzes and they vanish; then a new group comes."""
    pg, base = phone(p)
    pg.add_init_script('window.buzzes = []; Object.defineProperty(navigator, "vibrate", {value: p => { buzzes.push(p); return true; }});')
    pg.goto(base); stage(pg, 'land'); assert swipe(pg) <= 290
    pals = """() => { const R = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); };
        return [[...document.querySelectorAll('.in-pal.on .in-peek:not(.bye)')].map(e => [e.getAttribute('aria-label'), ...R(e)]), [...document.querySelectorAll('.in-lab.on > span, .in-face.on .in-pair, #in-done')].map(R)]; }"""
    stage(pg, 'map'); pg.wait_for_function('__intro().t >= 8.7', polling=20, timeout=30000); first = pg.evaluate(pals)[0]
    stage(pg, 'done'); groups = []
    for _ in range(3):
        pg.wait_for_timeout(700); assert pg.evaluate(pals)[0] == first, 'the friends must stay put until tapped'
    for _ in range(3):
        got, signs = pg.evaluate(pals); groups.append(got)
        assert len(got) >= 5 and {g[0] for g in got} == {'Capybara', 'Quokka', 'Dolphin', 'Turtle'}, got
        for n, (who, *a) in enumerate(got):
            assert a[2] - a[0] >= 44 and a[3] - a[1] >= 44
            for b in signs:
                assert a[2] <= b[0] + 1 or b[2] <= a[0] + 1 or a[3] <= b[1] + 1 or b[3] <= a[1] + 1, (who, 'covers a sign', a, b)
            for other, *b in got[n + 1:]:
                assert ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) ** .5 >= 114, (who, other, 'too close', a, b)
        for n, (who, *a) in enumerate(got):
            k = pg.evaluate('buzzes.length'); pg.touchscreen.tap((a[0] + a[2]) / 2, (a[1] + a[3]) / 2)
            assert pg.evaluate('buzzes.length') > k and len(pg.evaluate(pals)[0]) == len(got) - n - 1, (who, 'does not vanish when tapped')
        assert pg.locator('.in-heart').count() >= 5
        pg.wait_for_timeout(1100); assert pg.locator('.in-pal.on').count() == 0, 'they should be gone'
        pg.wait_for_selector('.in-pal.on .in-peek', timeout=4000); pg.wait_for_timeout(300)
    assert groups[0] != groups[1] != groups[2], 'a new group should turn up in other places'
    n = pg.evaluate('buzzes.length'); b = pg.locator('.in-face.on .him').last.bounding_box(); pg.touchscreen.tap(b['x'] + 34, b['y'] + 34)
    assert pg.evaluate('buzzes.length') > n and pg.locator('.in-head.hey').count() == 1, 'tapping a face should answer'
    pg.wait_for_function("getComputedStyle(document.querySelectorAll('.in-face.on .her .shut')[0]).opacity === '1'", polling='raf')       # she blinks
    assert pg.evaluate("document.querySelectorAll('.in-wave.on').length") > 10
    assert set(pg.evaluate(MOVING)) <= CHEAP, pg.evaluate(MOVING)
    # what made it stutter on a phone: live masks and shadows on the map, hidden things that keep moving, hundreds of elements
    heavy = pg.evaluate("""() => [...document.querySelectorAll('#intro *')].filter(e => { const c = getComputedStyle(e); return c.filter !== 'none' || c.maskImage !== 'none'; }).map(e => e.className)""")
    hidden = pg.evaluate("document.getAnimations().filter(a => !a.effect.target.closest('.in-map, .in-go, .in-skip')).map(a => a.animationName)")
    assert not heavy and not hidden, ('slow on a phone', heavy, hidden); assert pg.evaluate("document.querySelectorAll('.in-over *').length") < 1400
    pg.screenshot(path=str(SHOTS / 'intro-living.png'))
    return pg


def film_file(p):
    """The clip was prepared with tools/fan.py: every frame under the finger is a keyframe, and the still is frame 1."""
    film = DOCS / 'intro' / 'dubai-flight.mp4'; scrub = float(re.search(r'var SCRUB=([\d.]+)', (ROOT / 'src' / 'intro.js').read_text())[1])
    rows = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'frame=key_frame,pts_time', '-of', 'csv=p=0', film], capture_output=True, text=True, check=True).stdout.split()
    frames = [r.split(',')[:2] for r in rows]; slow = [t for k, t in frames if float(t) <= scrub and k != '1']
    assert len(frames) > 60 and not slow, ('run tools/fan.py on the clip: these frames are slow to jump to', slow[:5])
    pg, base = phone(p); pg.goto(base + '#plan')
    diff = pg.evaluate('''async () => { const v = document.createElement('video'); v.muted = true; v.src = 'intro/dubai-flight.mp4'; await new Promise(r => v.onloadeddata = r);
      const i = new Image(); i.src = 'intro/dubai-flight-first.webp'; await i.decode();
      const px = e => { const c = document.createElement('canvas'); c.width = 36; c.height = 64; const x = c.getContext('2d'); x.drawImage(e, 0, 0, 36, 64); return x.getImageData(0, 0, 36, 64).data; };
      const a = px(v), b = px(i); return a.reduce((s, n, k) => s + Math.abs(n - b[k]), 0) / a.length; }''')
    assert diff < 6, ('the still is not the first frame of the film', diff)
    return pg


def hand_over(p):
    """The film ends on the map: its last frame and the first map frame are the same picture in the same place, on every phone."""
    from PIL import Image, ImageChops, ImageStat
    for w, h in ((320, 568), (390, 844), (430, 932)):
        pg, base = phone(p, w, h); pg.goto(base); stage(pg, 'land'); pg.wait_for_function("__intro().film === 'ok'")
        pg.evaluate("""() => { const v = document.querySelector('.in-vid'), raf = requestAnimationFrame;
          v.addEventListener('ended', e => { if (!window.go) { e.stopImmediatePropagation(); window.over = 1; } }, true);
          window.next = () => { go = 1; window.requestAnimationFrame = () => 1; v.dispatchEvent(new Event('ended')); }; window.go = 0; }""")
        swipe(pg); pg.wait_for_function("document.querySelector('.in-vid').currentTime > 2")
        pg.evaluate("document.querySelector('.in-vid').currentTime = 11.6"); pg.wait_for_function('window.over'); pg.wait_for_timeout(200)
        shots = [pg.screenshot()]; pg.evaluate('next()'); stage(pg, 'map'); pg.wait_for_timeout(600); assert pg.evaluate('__intro().t') == 0; shots.append(pg.screenshot())
        a, b = (Image.open(io.BytesIO(s)).convert('RGB') for s in shots)
        diff = {(x, y): sum(ImageStat.Stat(ImageChops.difference(a, ImageChops.offset(b, x, y)).crop((8, 80, w - 8, h - 8))).mean) / 3 for x in (-2, 0, 2) for y in (-2, 0, 2)}
        assert min(diff, key=diff.get) == (0, 0) and diff[0, 0] < 14, ('the picture jumps when the film ends', w, diff)
        assert pg.locator('.in-wipe').count() == 0 and not pg.errors, pg.errors
    return pg


# An iPhone: a video may only speak once a real tap has started it. A swipe is no tap, and unmuting without one stops the film.
IPHONE = '''(() => { let tap = false; const ok = new WeakSet(), M = HTMLMediaElement.prototype, play = M.play, d = Object.getOwnPropertyDescriptor(M, 'muted');
  window.stops = 0; const later = window.setTimeout; window.addEventListener('click', () => { tap = true; later(() => tap = false); }, true);
  window.setTimeout = (f, ms, ...a) => { const from = tap; return later((...b) => { const was = tap; if (from && (ms || 0) <= 1000) tap = true; try { f(...b) } finally { tap = was } }, ms, ...a) };      // WebKit (DOMTimer.cpp) hands a tap on to a timer of up to a second
  Object.defineProperty(Navigator.prototype, 'userActivation', {get: () => ({isActive: tap})});
  M.play = function () { if (tap) ok.add(this); return this.muted || ok.has(this) ? play.call(this) : Promise.reject(new DOMException('no', 'NotAllowedError')); };
  Object.defineProperty(M, 'muted', {get() { return d.get.call(this); }, set(v) { if (tap) ok.add(this); d.set.call(this, v); if (!v && !this.paused && !ok.has(this)) { stops++; this.pause(); } }}); })()'''
SPEAKS = "(() => { const v = document.querySelector('.in-vid'); return !v.muted && !v.paused && v.currentTime > .2; })()"
FAN = "(() => { const f = document.querySelector('.in-fan'), m = new DOMMatrix(getComputedStyle(f).transform); return getComputedStyle(f).display === 'none' ? null : Math.round(Math.atan2(m.b, m.a) * 57.3); })()"


def finger(pg, to=1.0, lift=True):
    """The same swipe with a real finger, which unlike the mouse leaves no click behind."""
    k = pg.locator('#in-yes').bounding_box(); x, y = k['x'] + k['width'] / 2, k['y'] + k['height'] / 2; c = pg.context.new_cdp_session(pg)
    r = pg.evaluate("document.querySelector('.in-track').clientWidth - document.querySelector('.in-knob').offsetWidth - 10")
    send = lambda t, *at: c.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [{'x': a, 'y': y} for a in at]})
    send('touchStart', x)
    for i in range(1, 13):
        send('touchMove', x + r * to * i / 12); pg.wait_for_timeout(16)
    if lift:
        send('touchEnd')
    return lambda: send('touchEnd')


def fan(p):
    """The propeller turns on the nose while the opening waits, and makes way for the film."""
    for w, h in ((320, 568), (390, 844), (430, 932)):
        pg, base = phone(p, w, h); pg.goto(base); stage(pg, 'land'); pg.wait_for_function("__intro().film === 'ok'"); turns = []
        for _ in range(6):
            turns.append(pg.evaluate(FAN)); pg.wait_for_timeout(70)
        assert None not in turns and len(set(turns)) >= 5, ('the propeller stands still', turns)
        k = max(w / 1080, h / 1920); x, y = pg.evaluate("(() => { const f = document.querySelector('.in-fan'); return [f.offsetLeft + f.offsetWidth / 2, f.offsetTop + f.offsetHeight / 2]; })()")
        assert abs(x - (w / 2 + (290 - 540) * k)) < 2 and abs(y - (h / 2 + (1297 - 960) * k)) < 2, ('the propeller is not on the nose', x, y)
        up = finger(pg, .4, lift=False); pg.wait_for_timeout(400); assert pg.evaluate(FAN) is None, 'two propellers at once'
        up(); pg.wait_for_timeout(1100); assert pg.evaluate(FAN) is not None and pg.evaluate("document.querySelector('.in-first').checkVisibility({opacityProperty: true})"), 'the propeller did not come back'
    return pg


def sound(p):
    """There is no sound button: opening the present is the tap an iPhone asks for, and from then on everything speaks by itself."""
    pg, base = phone(p); pg.add_init_script(IPHONE)
    pg.goto(base); stage(pg, 'land', unwrap=False); pg.wait_for_function("__intro().film === 'ok'"); assert 'Carla' in pg.inner_text('#in-gift') and pg.locator('#in-snd').count() == 0
    finger(pg); pg.wait_for_timeout(400); assert pg.evaluate('__intro().stage') == 'land' and pg.locator('#in-gift').is_visible() and pg.locator('#in-skip').is_hidden(), 'a swipe must not go through the present'
    assert pg.evaluate('__intro().purr') == 0; pg.touchscreen.tap(195, 420); pg.wait_for_function('__intro().purr > .4', timeout=4000); pg.wait_for_selector('#in-gift', state='detached')
    up = finger(pg, .6, lift=False); pg.wait_for_function('__intro().purr > .7', timeout=3000); up(); pg.wait_for_function('__intro().purr < .5', timeout=3000)
    finger(pg); stage(pg, 'film'); pg.wait_for_function(SPEAKS, timeout=2000); pg.wait_for_timeout(300); assert pg.evaluate('__intro().purr') == 0 and pg.evaluate('stops') == 0
    stage(pg, 'arrival'); pg.wait_for_function(SPEAKS, timeout=3000); assert pg.evaluate('stops') == 0
    pg.touchscreen.tap(195, 420); stage(pg, 'map', 3000); pg.click('#in-skip'); pg.wait_for_timeout(500)
    pg.click('.tab[data-v=info]'); pg.click('#replayintro'); stage(pg, 'land', unwrap=False); assert pg.locator('#in-gift').count() == 0; pg.wait_for_function('__intro().purr > .4', timeout=4000)      # replay is a tap already
    return pg


# like his iPhone: no Web Audio at all, the loudness cannot be set, a player needs one real tap, a video that speaks stops every other sound, and the tap on the present may start one player only
PHONE = IPHONE + '''; delete window.AudioContext; delete window.webkitAudioContext; Object.defineProperty(HTMLMediaElement.prototype, 'volume', {get: () => 1, set() {}}); window.killed = 0; window.inTap = [];
      { let t = false; const P = HTMLMediaElement.prototype.play; window.addEventListener('click', () => { t = true; setTimeout(() => { t = false }) }, true); HTMLMediaElement.prototype.play = function () { if (t) inTap.push(this.parentNode.id || this.className); return P.call(this) } }
      document.addEventListener('play', e => { if (e.target.tagName === 'VIDEO' && !e.target.muted && e.target.closest('#intro')) { killed++; document.querySelectorAll('#players>*').forEach(p => p.pause()) } }, true)'''


def tunes():
    """A throwaway key and test tones locked with it: the real key is never in this project."""
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    key = os.urandom(32); k = base64.urlsafe_b64encode(key).decode().rstrip('=')
    def tone(sec):                                                                   # a real mp4, like the song
        with tempfile.TemporaryDirectory() as d:
            subprocess.run(['ffmpeg', '-v', 'error', '-f', 'lavfi', '-i', f'sine=330:d={sec}', '-c:a', 'aac', '-b:a', '32k', '-movflags', '+faststart', d + '/t.mp4'], check=True); raw = pathlib.Path(d + '/t.mp4').read_bytes()
        iv = os.urandom(12); return iv + AESGCM(key).encrypt(iv, raw, None)
    files = {'tune-open': tone(60), 'tune-soft': tone(60), 'tune-app': tone(161)}
    return k, lambda r: r.fulfill(body=files[re.search(r'tune-\w+', r.request.url)[0]])


def hears(*w): return "(() => { const s = __song(); return ['open','soft','app','flight','landing'].every(n => (s['_' + n] > .001) === %s.includes(n)) })()" % json.dumps(w)


def song(p):
    """Our song on a phone that behaves like his iPhone."""
    k, give = tunes(); now = lambda: pg.evaluate('__song()')
    for name in ('tune-open.bin', 'tune-soft.bin', 'tune-app.bin'):
        raw = (DOCS / 'intro' / name).read_bytes(); assert b'ID3' not in raw[:4096] and b'LAME' not in raw and b'ftyp' not in raw[:64] and b'Lavf' not in raw and len({*raw[:4096]}) > 250, name + ' is not locked'
    pg, base = phone(p); pg.add_init_script(PHONE); pg.route('**/tune-*.bin', give); pg.goto(base + f'?gift={k}&me=b'); stage(pg, 'land', unwrap=False); pg.wait_for_function("__intro().film === 'ok'"); pg.wait_for_selector('#in-gift:enabled'); assert now()['want'] == ''
    pg.touchscreen.tap(195, 420); pg.wait_for_function(hears('open')); assert pg.evaluate('inTap') == ['players'], ('the tap must start the song and nothing else', pg.evaluate('inTap')); pg.wait_for_selector('#in-gift', state='detached')
    pg.wait_for_timeout(1600); assert pg.locator('#in-snd').count() == 0; finger(pg, .5); pg.wait_for_timeout(600); pg.wait_for_function(hears('open')); finger(pg); stage(pg, 'film'); pg.wait_for_function(hears('open', 'flight'), timeout=4000)
    pg.wait_for_timeout(1500); d = pg.evaluate("[__song()._flight, document.querySelector('.in-vid').currentTime]"); assert abs(d[0] - d[1]) < .25, ('engine and picture apart', d)
    stage(pg, 'arrival'); pg.wait_for_function(hears('soft', 'landing'), timeout=3000); s = now(); assert s['_soft'] > 8, 'the quiet copy started from the beginning'
    stage(pg, 'map'); pg.wait_for_function(hears('open'), timeout=3000); assert pg.evaluate('killed') == 0 and pg.evaluate('stops') == 0, 'a film spoke and stopped the song'
    pg.click('#in-skip'); pg.wait_for_function(hears('app'), timeout=6000); assert pg.evaluate("document.body.classList.contains('her')") and pg.locator('link[rel=manifest]').count() == 0 and k in pg.url
    pg.evaluate("document.querySelectorAll('#players>*').forEach(p => p.pause())"); pg.wait_for_function(hears()); pg.touchscreen.tap(195, 500); pg.wait_for_function(hears('app'))      # a phone call, then the next touch
    pg.click('.tab[data-v=info]'); assert pg.evaluate("document.querySelector('#v-info').lastElementChild.contains(document.querySelector('#music'))"), 'the switch belongs at the very bottom'
    pg.click('#music'); pg.wait_for_function(hears()); pg.goto('about:blank'); pg.goto(base + '#plan'); pg.touchscreen.tap(195, 500); pg.wait_for_timeout(600); assert now()['want'] == '', 'switched off must stay off'
    pg.click('.tab[data-v=info]'); pg.click('#music'); pg.wait_for_function(hears('app')); pg.goto('about:blank'); pg.goto(base + '#plan'); pg.wait_for_timeout(1200); assert now()['want'] == ''; pg.touchscreen.tap(195, 500); pg.wait_for_function(hears('app'), timeout=1500)      # the very first tap is enough
    pg.context.browser.close()
    # a slow net: the present waits for the song
    pg, base = phone(p); pg.add_init_script(PHONE); pg.add_init_script("const F = window.fetch; window.fetch = (u, o) => /tune-/.test(u) ? new Promise(y => setTimeout(y, 3000)).then(() => F(u, o)) : F(u, o)"); pg.route('**/tune-*.bin', give); pg.goto(base + f'?gift={k}&me=b'); stage(pg, 'land', unwrap=False)
    pg.touchscreen.tap(195, 420); pg.wait_for_timeout(300); assert pg.locator('.in-gift.open').count() == 0 and 'One moment' in pg.inner_text('.in-gh'); pg.wait_for_selector('#in-gift:enabled'); pg.touchscreen.tap(195, 420); pg.wait_for_function(hears('open'), timeout=3000); assert not pg.errors, pg.errors; pg.context.browser.close()
    # it is refused all the same: one button brings it, and goes away
    pg, base = phone(p); pg.add_init_script(PHONE); pg.add_init_script("window.refuse = 1; { const P = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { return refuse && this.closest('#players') ? Promise.reject(new DOMException('no', 'NotAllowedError')) : P.call(this) } }"); pg.route('**/tune-*.bin', give); pg.goto(base + f'?gift={k}&me=b&test'.replace('&test', '') ); stage(pg, 'land', unwrap=False)
    pg.wait_for_selector('#in-gift:enabled'); pg.touchscreen.tap(195, 420); pg.wait_for_selector('#in-snd', timeout=5000); pg.evaluate('refuse = 0'); pg.click('#in-snd'); pg.wait_for_function(hears('open')); pg.wait_for_selector('#in-snd', state='detached', timeout=3000); assert pg.locator('#songline').count() == 0; pg.context.browser.close()
    # the icon lost the address: the cookie brings key, side and sync back
    pg, base = phone(p, ua='Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1'); pg.route('**/tune-*.bin', give); pg.goto(base + f'?gift={k}&me=b&test'); pg.wait_for_timeout(500); two = pg.context.new_page(); two.route('**/tune-*.bin', give)
    two.add_init_script("Object.defineProperty(navigator, 'standalone', {get: () => true})"); two.goto(base); two.wait_for_selector('#in-gift:enabled'); assert k in two.url and 'me=b' in two.url, two.url; two.wait_for_function("document.querySelector('#songline').innerText.includes('key yes')"); pg.context.browser.close()
    # without the link: no song, no switch, no error
    pg, base = phone(p); pg.goto(base); stage(pg, 'land'); assert not now()['key']; pg.click('#in-skip'); pg.wait_for_timeout(500); pg.click('.tab[data-v=info]'); assert pg.locator('#music').is_hidden() and pg.locator('#giftlink').is_hidden()
    return pg


def song_late(p):
    """Whatever a tap starts is loaded before the tap, also on a bad net. Until then nothing even tries to play: an iPhone would refuse it."""
    k, give = tunes(); TRIES = "window.tries = []; { const P = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { if (this.closest('#players')) tries.push([this.tagName, this.readyState]); return P.call(this) } }"
    SLOW = lambda n, ms: "{ const F = window.fetch; window.fetch = (u, o) => /tune-%s/.test(u) ? new Promise(y => setTimeout(y, %d)).then(() => F(u, o)) : F(u, o) }" % (n, ms)
    # the download breaks off twice: it starts again, and the present stays shut until the player is ready
    pg, base = phone(p); pg.add_init_script(PHONE); pg.add_init_script(TRIES); cut = [0]
    def broken(r):
        if 'tune-open' in r.request.url and cut[0] < 2: cut[0] += 1; r.abort()
        else: give(r)
    pg.route('**/tune-*.bin', broken); pg.goto(base + f'?gift={k}&me=b'); stage(pg, 'land', unwrap=False); pg.wait_for_timeout(1200); pg.touchscreen.tap(195, 420); assert pg.locator('#in-gift').is_disabled() and 'One moment' in pg.inner_text('.in-gh') and pg.evaluate('tries') == [] and pg.evaluate('inTap') == []; pg.wait_for_timeout(900); assert not pg.evaluate('__intro().sound'), 'a closed present wakes nothing'
    pg.wait_for_selector('#in-gift:enabled'); assert cut[0] == 2; pg.touchscreen.tap(195, 420); pg.wait_for_function(hears('open'), timeout=2000); assert pg.evaluate('tries[0]') == ['VIDEO', 4] and pg.evaluate('inTap') == ['players'], pg.evaluate('[tries, inTap]'); assert not pg.errors, pg.errors; pg.context.browser.close()
    # no song for a very long time: the present opens in silence, nothing plays outside a tap, and the button comes when the song is there. After that the films speak too
    pg, base = phone(p); pg.add_init_script(PHONE); pg.add_init_script(TRIES + 'window.__long = 1000;' + SLOW('open', 7000)); pg.route('**/tune-*.bin', give); pg.goto(base + f'?gift={k}&me=b&test'); stage(pg, 'land', unwrap=False)
    pg.wait_for_selector('#in-gift:enabled', timeout=6500); pg.touchscreen.tap(195, 420); pg.wait_for_function("document.querySelector('#songline').innerText.includes('tap before open')"); pg.wait_for_selector('#in-gift', state='detached'); assert pg.evaluate('tries') == [] and pg.locator('#in-snd').count() == 0
    pg.wait_for_selector('#in-snd'); assert pg.evaluate('tries') == [] and pg.evaluate("document.querySelector('#players video').readyState") >= 1; pg.wait_for_timeout(500); pg.touchscreen.tap(195, 38); pg.wait_for_function(hears('open'), timeout=2000); assert [t[0] for t in pg.evaluate('tries')][:2] != ['VIDEO', 'VIDEO'], 'one tap, one start'
    pg.wait_for_selector('#in-snd', state='detached'); pg.wait_for_function("__intro().film === 'ok'"); finger(pg); stage(pg, 'film'); pg.wait_for_function(hears('open', 'flight'), timeout=4000); assert not pg.errors, pg.errors; pg.context.browser.close()
    # a wrong key opens at once, without a song and without a button
    pg, base = phone(p); pg.add_init_script(PHONE); pg.route('**/tune-*.bin', give); pg.goto(base + '?gift=' + 'A' * 43 + '&me=b'); stage(pg, 'land', unwrap=False); pg.wait_for_selector('#in-gift:enabled', timeout=6000); pg.touchscreen.tap(195, 420); pg.wait_for_timeout(3200); assert pg.locator('#in-snd').count() == 0; pg.context.browser.close()
    # in the app: a first tap before the tune is there tries nothing, the next one brings it
    pg, base = phone(p); pg.add_init_script(PHONE); pg.add_init_script(TRIES + SLOW('app', 2500)); pg.route('**/tune-*.bin', give); pg.goto(base + f'?gift={k}&me=b#food'); pg.touchscreen.tap(195, 500); pg.wait_for_timeout(4000); assert pg.evaluate('tries') == []; pg.touchscreen.tap(195, 500); pg.wait_for_function(hears('app'), timeout=2000)
    return pg


def add_first(p):
    """The gift link in an iPhone's browser: only how to put it on the Home Screen, in the words of that very Safari. The present is inside the icon."""
    U = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) '; SAF = lambda v: U + f'Version/{v} Mobile/15E148 Safari/604.1'
    G = '?gift=' + 'A' * 43 + '&me=b'; asked = []
    for name, ua, says, never in (('27', SAF('27.2'), ['1 Tap Share', 'left of the address, then Share', 'View More', 'Add to Home Screen', 'Open as Web App'], 'next to'), ('26', SAF('26.4'), ['1 Tap Share', 'next to the address, then Share', 'View More', 'Open as Web App'], 'left of'),
                                  ('18', SAF('18.6'), ['1 Tap Share', 'at the bottom of the screen', 'Scroll down'], 'View More'), ('app', U + 'Mobile/15E148 Instagram 400.0', ['Copy the link', 'Safari'], 'View More')):
        for w, h in ((320, 454), (375, 553), (390, 670), (430, 760)):
            pg, base = phone(p, w, h, ua=ua); pg.on('request', lambda r: asked.append(r.url)); pg.add_init_script('window.__soon = 1500'); pg.goto(base + G); stage(pg, 'add', unwrap=False); text = ' '.join((pg.inner_text('.ad h2') + ' ' + ' '.join(f'{i + 1} ' + x for i, x in enumerate(pg.locator('.ad-l li').all_inner_texts()))).split())
            assert all(s in text for s in says) and never not in text and 'Carla' in text, (name, text)
            assert pg.evaluate("getComputedStyle(document.querySelector('#intro')).animationName") == 'none', 'the plan shines through'
            assert pg.url == base + G and pg.locator('link[rel=manifest]').count() == 0, 'the icon would lose the key'
            assert pg.locator('#in-gift, .in-vid').count() == 0 and pg.evaluate("[...document.querySelectorAll('main,nav')].every(e => e.closest('[inert]') || e.inert)"), 'the app is open behind it'
            assert pg.evaluate("(() => { const r = document.querySelector('#intro'); return r.scrollWidth <= r.clientWidth && [...r.querySelectorAll('li *, h2, p')].every(e => { const b = e.getBoundingClientRect(); return !b.width || b.left >= 0 && b.right <= innerWidth }) })()"), (name, w, 'too wide')
            if h > 553: assert pg.evaluate("document.querySelector('.ad-l').getBoundingClientRect().bottom <= innerHeight"), (name, w, 'the steps do not fit')
            pg.touchscreen.tap(w / 2, 90); pg.wait_for_timeout(150); assert pg.evaluate('__song().want') == '' and pg.locator('#ad-here').is_hidden() and not [u for u in asked if 'tune-' in u or '.mp4' in u], 'nothing plays or loads here yet'
            pg.screenshot(path=str(SHOTS / f'add-{name}-{w}.png'))
            if w == 390 and name == '27':                                      # the way out comes later, and leads to the present
                pg.wait_for_selector('#ad-here', state='visible'); pg.click('#ad-here'); stage(pg, 'land', unwrap=False); assert pg.locator('#in-gift').is_visible(); asked.clear()
            assert not pg.errors, pg.errors
            pg.context.browser.close()
    # the icon itself, also when it kept a tab in its address: the present at once. Same for a computer or an Android phone, and for a link without the key
    for ua, q, alone in ((SAF('27.2'), G, True), (SAF('27.2'), G + '#plan', True), (None, G, False), (SAF('27.2'), '', False)):
        pg, base = phone(p, ua=ua)
        if alone: pg.add_init_script("Object.defineProperty(navigator, 'standalone', {get: () => true})")
        pg.goto(base + q); stage(pg, 'land', unwrap=False); assert pg.locator('#in-gift').is_visible() and pg.locator('.ad').count() == 0
        assert not pg.errors, pg.errors
        if (ua, q, alone) != (SAF('27.2'), '', False): pg.context.browser.close()
    return pg


def hello(p):
    """Youssef's video: one tap, sound on, no way to skip, once; then the page about the Home Screen. It never keeps her stuck, and never shows inside the icon."""
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    SAF = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1'
    key = os.urandom(32); G = '?gift=' + base64.urlsafe_b64encode(key).decode().rstrip('=') + '&me=b'
    V = "(() => { const v = document.querySelector('.he-v'); return [v.paused, v.muted || v.volume < 1, v.controls, v.currentTime] })()"
    with tempfile.TemporaryDirectory() as d:
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(DOCS / 'intro/hello-test.mp4'), '-t', '2', d + '/v.mp4'], check=True); clip = pathlib.Path(d + '/v.mp4').read_bytes()
    iv = os.urandom(12); locked = iv + AESGCM(key).encrypt(iv, clip, None); page = re.sub(r"HELLO='[^']*',HELLO_ON=\w+", "HELLO='abc12345',HELLO_ON=true", (DOCS / 'index.html').read_text()); assert 'abc12345' in page
    stand = re.sub(r"HELLO='[^']*',HELLO_ON=\w+", "HELLO='',HELLO_ON=false", page)
    def opened(q=G, ua=SAF, real=True, body=locked, **k):
        pg, base = phone(p, ua=ua, **k)
        pg.route(re.compile(r'/(\?[^/]*)?$'), lambda r: r.fulfill(body=page if real else stand, content_type='text/html'))
        if real: pg.route('**/hello.bin*', lambda r: r.fulfill(body=body) if body else r.abort())
        pg.goto(base + q); return pg, base
    # the stand-in, on the test address: the whole way with fingers
    for w, h in ((320, 454), (430, 760)):
        pg, base = opened(G + '&test', real=False, w=w, h=h); stage(pg, 'hello', unwrap=False); pg.wait_for_selector('#he-go:enabled'); assert 'Carla, Youssef has something to tell you' in pg.inner_text('.he-t') and pg.locator('#in-skip').count() == 0
        assert pg.evaluate("(() => { const r = document.querySelector('.he-t').getBoundingClientRect(), h = document.querySelector('.he-h').getBoundingClientRect(); return r.top >= 0 && h.bottom <= innerHeight && document.querySelector('#intro').scrollWidth <= innerWidth })()"); pg.screenshot(path=str(SHOTS / f'hello-cover-{w}.png'))
        if w == 320: pg.context.browser.close(); continue
        t0 = time.time(); pg.touchscreen.tap(w / 2, h / 2); pg.wait_for_function("document.querySelector('.he-v').currentTime > .5"); assert pg.evaluate(V)[:3] == [False, False, False], pg.evaluate(V)
        pg.wait_for_timeout(2500); pg.screenshot(path=str(SHOTS / 'hello-play.png'))
        for x, y in ((w / 2, h / 2), (w - 20, 30), (30, h - 30)): pg.touchscreen.tap(x, y)                        # tapping skips nothing and stops nothing
        pg.keyboard.press('Escape'); pg.wait_for_timeout(300); assert pg.evaluate('__intro().stage') == 'hello' and not pg.evaluate(V)[0]
        pg.evaluate("document.querySelector('.he-v').pause()"); pg.wait_for_timeout(400); assert not pg.evaluate(V)[0], 'a pause must not hold it'
        stage(pg, 'add', 20000, unwrap=False); assert time.time() - t0 > 9.5 and 'present is waiting' in pg.inner_text('.ad'); pg.wait_for_timeout(900); assert pg.locator('#intro').count() == 1 and pg.locator('.he-v').count() == 0
        assert pg.locator('#ad-again').count() == 0 and 'video' not in pg.inner_text('.ad').lower(); assert not pg.errors, pg.errors; pg.context.browser.close()
    # not yet approved: his address plays it, hers does not know about it
    wait = page.replace('HELLO_ON=true', 'HELLO_ON=false'); keep = page; page = wait
    pg, base = opened(); stage(pg, 'add', unwrap=False); pg.context.browser.close()
    pg, base = opened(G + '&test'); stage(pg, 'hello', unwrap=False); pg.wait_for_selector('#he-go:enabled'); assert abs(pg.evaluate("document.querySelector('.he-v').duration") - 2) < .3; pg.context.browser.close(); page = keep
    # the real one: locked, and only the first time
    pg, base = opened(); stage(pg, 'hello', unwrap=False); pg.click('#he-go'); stage(pg, 'add', unwrap=False); pg.reload(); stage(pg, 'add', unwrap=False); assert not pg.errors, pg.errors; pg.context.browser.close()
    for bad in (None, os.urandom(4000)):                                                                          # no net, or another key: straight on
        pg, base = opened(body=bad); stage(pg, 'add', unwrap=False); assert not pg.errors, pg.errors; pg.context.browser.close()
    pg, base = opened(ua=None); stage(pg, 'hello', unwrap=False); pg.click('#he-go'); stage(pg, 'land', unwrap=False); assert pg.locator('#in-gift').is_visible(); pg.wait_for_timeout(900); pg.context.browser.close()      # a computer or an Android phone: the present comes next
    pg, base = opened(ua=SAF.replace('Version/27.2 ', '').replace(' Safari/604.1', '')); stage(pg, 'add', unwrap=False); pg.context.browser.close()                                       # inside another app: first to Safari
    pg, base = opened('about'); pg.add_init_script("Object.defineProperty(navigator, 'standalone', {get: () => true})"); pg.goto(base + G); stage(pg, 'land', unwrap=False); assert pg.locator('#in-gift').is_visible() and pg.locator('.he-v').count() == 0
    return pg


SCENARIOS = {f.__name__: f for f in (story, hello, add_first, first_open, fan, sound, song, song_late, hand_over, skip_and_speed, living_map, offline, film_file, film_trouble, reduced_and_sizes)}


def run(name):
    t0 = time.time()
    try:
        with sync_playwright() as p:
            pg = SCENARIOS[name](p)
            assert not pg.errors, pg.errors
        return name, None, time.time() - t0
    except Exception:
        return name, traceback.format_exc(), time.time() - t0


if __name__ == '__main__':
    SHOTS.mkdir(exist_ok=True)
    names = sys.argv[1:] or list(SCENARIOS)
    bad = 0
    with concurrent.futures.ProcessPoolExecutor(3) as pool:
        for name, err, took in pool.map(run, names):
            print(f"{name}: {'FAIL' if err else 'ok'} ({took:.0f} s)")
            if err:
                bad += 1; print(err)
    print('ALL PASS' if not bad else f'{bad} FAILED')
    sys.exit(bool(bad))
