"""Playwright checks for the map tab: one real map to drag and pinch, with the trip days as levels. Run: python3 tests/test_home.py  (after python3 build.py)

Scenarios run side by side; name one or more to run only those: python3 tests/test_home.py levels_320 fingers
"""
import concurrent.futures
import datetime
import itertools
import json
import math
import re
import sys
import time
import traceback
from playwright.sync_api import sync_playwright
from test_intro import MAP, MOVING, CHEAP, ROOT, SHOTS, phone, stage

DAYS = {'before': (2026, 12, 23), 'day1': (2027, 5, 12), 'day4': (2027, 5, 15), 'day9': (2027, 5, 20), 'day11': (2027, 5, 22), 'after': (2027, 5, 30)}
NAMES = ['Mactan', 'Laya', 'Big Lagoon', 'Matinloc', 'Nacpan', 'Cloud 9', 'Coconut Road', 'Daku', 'Sugba Lagoon', 'General Luna', 'Dubai']
ISLES = {'cebu': [0], 'elnido': [1, 2, 3, 4], 'siargao': [5, 6, 7, 8, 9], 'dubai': [10]}
SRC = (ROOT / 'src' / 'home.js').read_text(encoding='utf-8')
PLACE = {m[0].replace("\\'", "'"): (float(m[1]), float(m[2])) for m in re.findall(r"\['([^']+)','\w+',([\d.]+),([\d.]+)\]", SRC)}
BOXES = '''() => { const R = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom] }, q = s => [...document.querySelectorAll('#home ' + s)];
  return {levels: q('.hm-stop.on .hm-lv').map(e => ({name: e.querySelector('.hm-nm').textContent, no: e.querySelector('.hm-ball').textContent, cls: e.parentNode.className, ball: R(e.querySelector('.hm-ball')), label: R(e.querySelector('.hm-nm')), at: R(e.parentNode)})),
    signs: q('.hm-stop.on .hm-sign').map(R), faces: q('.in-face.on .in-head').map(R), bars: q('.hm-rd,.hm-dock').map(R).concat([R(document.querySelector('.tabs'))]),
    pals: q('.in-pal.on .in-peek').map(R), boats: q('.in-boat.on .in-drift').map(R), clouds: q('.in-cloud.on .in-drift').map(R),
    groups: q('.hm-group.on .hm-grp').map(e => [e.dataset.isle, ...R(e.querySelector('span'))]), imgs: q('.hm-imgs img[src]').map(e => [e.dataset.map, ...R(e)]), home: __home(), wide: document.documentElement.scrollWidth} }'''


def merc(lon, lat):
    return (lon + 180) / 360, (1 - math.log(math.tan(math.pi / 4 + lat * math.pi / 360)) / math.pi) / 2


def over(a, b):
    return max(0, min(a[2], b[2]) - max(a[0], b[0])) * max(0, min(a[3], b[3]) - max(a[1], b[1]))


def rest(pg):
    """Wait until the map stands still and its pictures are there."""
    pg.wait_for_function("__home().still && __home().ready", polling=30); pg.wait_for_timeout(350)


def home(p, day='before', w=390, h=844, tab='#map', prefs=None, **k):
    pg, base = phone(p, w, h, **k); pg.base = base; pg.clock.set_fixed_time(datetime.datetime(*DAYS[day], 10))
    if prefs is not None:
        pg.goto(base + '#info'); pg.evaluate('q => localStorage.setItem("isla_v1_prefs", JSON.stringify(q))', prefs); pg.goto('about:blank')
    pg.goto(base + tab)
    if tab == '#map':
        rest(pg)
    return pg


def cam(pg):
    return pg.evaluate('__home().cam')


def look(pg, isle):
    """Zoom out to the whole trip and tap the island's sign (Dubai is too far away for that view: its number in the day bar)."""
    if pg.evaluate('__home().isle') == isle:
        return
    if isle == 'dubai':
        pg.locator('.hm-days [data-day="10"]').click(); pg.wait_for_function('__home().day === 10'); rest(pg); pg.click('#hm-x')
    else:
        pg.click('#hm-all'); rest(pg); pg.click(f'.hm-grp[data-isle={isle}]')
    pg.wait_for_function(f"__home().isle === '{isle}'"); rest(pg)


def check(pg, w, h, isle, today, tag):
    s = pg.evaluate(BOXES); assert s['home']['isle'] == isle and s['wide'] <= w and not s['groups'], (tag, s['home'], s['wide'])
    assert [l['name'] for l in s['levels']] == [NAMES[i] for i in ISLES[isle]], (tag, [l['name'] for l in s['levels']])
    c = s['home']['cam']; k = w / c['w']
    for i, l in zip(ISLES[isle], s['levels']):
        want = 'past' if i < today else 'now' if i == today else 'next'; assert want in l['cls'].split(), (tag, l['name'], l['cls'], want)
        assert l['no'] == ('🏠' if i == 10 else str(i + 1))
        x, y = merc(*PLACE[l['name']]); assert abs((x - c['x']) * k + w / 2 - l['at'][0]) < .2 and abs((y - c['y']) * k + h / 2 - l['at'][1]) < .2, (tag, l['name'], 'is not on its place')
        assert min(l['ball'][2] - l['ball'][0], l['ball'][3] - l['ball'][1]) >= 44, (tag, 'too small to tap', l)
        for r in (l['ball'], l['label']):
            assert r[0] >= 0 and r[2] <= w and r[1] >= 0 and r[3] <= h, (tag, l['name'], 'runs off the screen', r)
            for what in ('faces', 'pals', 'boats', 'bars', 'signs'):
                assert not any(over(r, b) > 1 for b in s[what]), (tag, what, 'cover', l['name'], r, s[what])
            assert not any(over(r, [b[0] + 14, b[1], b[2] - 14, b[3]]) > 1 for b in s['clouds']), (tag, 'cloud over', l['name'])
            for m in s['levels']:
                if m is not l:
                    assert not over(r, m['ball']) and not over(r, m['label']), (tag, l['name'], 'and', m['name'], 'overlap')
    for name, *box in s['imgs']:
        m = MAP['maps'][name]['merc']; want = [(v - (c['y'] if i % 2 else c['x'])) * k + (h if i % 2 else w) / 2 for i, v in enumerate(m)]
        assert max(abs(a - b) for a, b in zip(box, want)) < max(.6, (m[2] - m[0]) * k * .001), (tag, name, 'picture out of place')
    faces = 2 if isle == ('dubai' if today < 0 or today > 9 else 'cebu' if today < 1 else 'elnido' if today < 5 else 'siargao') else 0
    assert len(s['faces']) == faces, (tag, 'faces', len(s['faces']))
    for f in s['faces']:
        assert f[0] >= 0 and f[2] <= w and f[1] >= 0 and not any(over(f, b) > 1 for b in s['bars'] + s['signs']), (tag, 'faces hidden', f)
    return s


def levels(p, w, h):
    """Every island at every moment of the trip: each number on its real place, big enough, nothing on top of it."""
    for day, today in (('before', -1), ('day1', 0), ('day4', 3), ('day9', 8), ('day11', 10), ('after', 11)):
        pg = home(p, day, w, h)
        for isle in ('dubai', 'cebu', 'elnido', 'siargao'):
            look(pg, isle); s = check(pg, w, h, isle, today, f'{w}/{day}/{isle}'); assert len(s['pals']) >= 1, (w, day, isle, 'no animals')
        pg.click('#hm-all'); rest(pg); s = pg.evaluate(BOXES); assert [g[0] for g in s['groups']] == ['cebu', 'elnido', 'siargao'] and not s['levels'], (w, day, s['groups'])
        for g in s['groups']:
            r = g[1:]; assert r[0] >= 0 and r[2] <= w and r[2] - r[0] >= 44 and r[3] - r[1] >= 38, (w, day, 'sign cut off or small', g)
            for what in ('faces', 'pals', 'bars'):
                assert not any(over(r, b) > 1 for b in s[what]), (w, day, what, 'cover the sign of', g[0])
            assert not any(o is not g and over(r, o[1:]) > 1 for o in s['groups']), (w, day, 'signs overlap', g[0])
        assert len(s['faces']) == (2 if 0 <= today < 10 else 0); assert not pg.errors, pg.errors; pg.context.browser.close()


def levels_320(p): return levels(p, 320, 568)
def levels_375(p): return levels(p, 375, 667)
def levels_390(p): return levels(p, 390, 844)
def levels_430(p): return levels(p, 430, 932)


def every_day(p):
    """All 13 states of the trip on six phone sizes: the two faces stand on today and never cover a level or a name."""
    pg = home(p, 'before', motion='reduce', sw='allow')
    for w, h in ((320, 568), (360, 640), (375, 667), (375, 812), (390, 844), (430, 932)):
        pg.set_viewport_size({'width': w, 'height': h})
        for today in range(-1, 12):
            pg.clock.set_fixed_time(datetime.datetime(2027, 5, 12 + today, 10)); pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(60); rest(pg)
            isle = 'dubai' if today < 0 or today > 9 else next(k for k, v in ISLES.items() if today in v); s = check(pg, w, h, isle, today, f'day {today + 1} at {w}x{h}')
            for f in s['faces']:
                for l in s['levels']:
                    assert not over(f, l['ball']) and not over(f, l['label']), ('faces over', l['name'], today + 1, w)
    return pg


def touch(pg, *paths, ms=16, wait=0):
    """One or more fingers, each a list of points."""
    c = pg.context.new_cdp_session(pg); n = len(paths[0]); at = lambda i: [{'x': q[i][0], 'y': q[i][1], 'id': k} for k, q in enumerate(paths)]
    for i in range(n):
        c.send('Input.dispatchTouchEvent', {'type': 'touchMove' if i else 'touchStart', 'touchPoints': at(i)}); time.sleep(ms / 1000)
    if wait:                                                                                     # the finger rests before it lifts: no gliding on
        time.sleep(.2)
    c.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})


def line(a, b, n=14):
    return [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n + 1)]


def fingers(p):
    """The point of this map: it follows one finger in every direction, and two fingers zoom it around themselves."""
    pg = home(p, 'day4')
    for dx, dy in ((0, 140), (0, -140), (120, 0), (-120, 0), (90, 90)):
        a = cam(pg); touch(pg, line((195, 420), (195 + dx, 420 + dy)), wait=1); rest(pg); b = cam(pg); k = 390 / a['w']; moved = ((a['x'] - b['x']) * k, (a['y'] - b['y']) * k)
        assert abs(b['w'] - a['w']) < 1e-9 and all(abs(m - d) < 14 for m, d in zip(moved, (dx, dy))), ('does not follow the finger', (dx, dy), moved)
    # let go while moving: it glides on in the same direction
    a = cam(pg); touch(pg, line((195, 520), (195, 400), 6)); rest(pg); b = cam(pg); assert (b['y'] - a['y']) * 390 / a['w'] > 150, 'no glide'
    # pinch: the place under the fingers stays under them
    pg.evaluate("document.querySelector('.hm-days [data-day=\"3\"]').click()"); pg.wait_for_function('__home().day === 3'); rest(pg); pg.click('#hm-x'); rest(pg)
    a = cam(pg); mid = (195, 400); spot = lambda c: (c['x'] + (mid[0] - 195) * c['w'] / 390, c['y'] + (mid[1] - 422) * c['w'] / 390)
    touch(pg, line((165, 370), (105, 310)), line((225, 430), (285, 490)), wait=1); rest(pg); b = cam(pg); assert .3 < b['w'] / a['w'] < .75, ('pinch out must come closer', b['w'] / a['w']); assert max(abs(u - v) for u, v in zip(spot(a), spot(b))) * 390 / b['w'] < 25, 'the place slipped away'
    for _ in range(7):
        touch(pg, line((95, 300), (175, 380)), line((295, 500), (215, 420)), wait=1)
    rest(pg); s = pg.evaluate(BOXES); f = MAP['maps']['flight']['merc']; c = cam(pg); hh = c['w'] * 844 / 390
    assert c['w'] > .04 and f[0] - 1e-9 <= c['x'] - c['w'] / 2 and c['x'] + c['w'] / 2 <= f[2] + 1e-9 and f[1] - 1e-9 <= c['y'] - hh / 2 and c['y'] + hh / 2 <= f[3] + 1e-9, ('off the picture', c); assert len(s['imgs']) <= 4
    for _ in range(9):                                                                           # and all the way in: it stops while the picture is still sharp
        touch(pg, line((165, 370), (85, 290)), line((225, 430), (305, 510)), wait=1)
    rest(pg); i = pg.evaluate("[...document.querySelectorAll('.hm-imgs img[src]')].map(e => e.getBoundingClientRect().width / parseFloat(e.style.width))"); assert min(i) <= 2.45, ('blurred', i)
    # a drag that starts on a level drags, it does not open; a double tap comes closer
    pg.click('#hm-all'); rest(pg); pg.click('.hm-grp[data-isle=siargao]'); rest(pg); b = pg.locator('.hm-stop [data-day="6"] .hm-ball').bounding_box(); x, y = b['x'] + 30, b['y'] + 30; touch(pg, line((x, y), (x + 70, y + 70)), wait=1); rest(pg); assert pg.evaluate('__home().day') == -1
    a = cam(pg); pg.touchscreen.tap(60, 200); pg.touchscreen.tap(60, 200); rest(pg); assert cam(pg)['w'] < a['w'] * .7, 'double tap'
    return pg


def trips(p):
    """Tap a day anywhere: zoom out, fly there with the plane, zoom in, open the plan. All 11 days, never too many pictures, only cheap animations."""
    pg = home(p, 'day4')
    pg.evaluate("() => { window.log = []; window.most = 0; (function f() { const h = __home(); if (h.cam) log.push([h.cam.w, !!document.querySelector('.hm-plane.on')]); most = Math.max(most, h.imgs); requestAnimationFrame(f) })() }")
    for i in (0, 8, 10, 2, 5):
        a = pg.evaluate('log = [], __home().cam.w'); pg.evaluate(f"document.querySelector('.hm-days [data-day=\"{i}\"]').click()"); pg.wait_for_timeout(700); extra = set(pg.evaluate(MOVING)) - CHEAP - {"visibility"}; assert not extra, extra
        pg.wait_for_function(f'__home().day === {i}', timeout=9000); rest(pg); log = pg.evaluate('log'); assert max(w for w, _ in log) > 4 * a and any(v for _, v in log), (i, 'did not zoom out and fly', a, max(w for w, _ in log)); assert not log[-1][1], 'the plane stays behind'
        assert pg.inner_text('#hm-name') == NAMES[i] and pg.locator('.hm-stop.sel.on').count() == 1; b = pg.locator('.hm-stop.sel .hm-ball').bounding_box(); assert 50 < b['y'] and b['y'] + b['height'] < pg.locator('.hm-card').bounding_box()['y'], 'the level is not above its card'
        pg.click('#hm-x'); rest(pg); isle = next(k for k, v in ISLES.items() if i in v); assert pg.evaluate('__home().isle') == isle and pg.get_attribute('.hm-g.on', 'data-isle') == isle
    assert pg.evaluate('most') <= 4, pg.evaluate('most')
    pg.tap('.hm-stop [data-day="5"]'); rest(pg)
    for i in range(6, 11):
        pg.click(f'[data-go="{i}"]'); pg.wait_for_function(f'__home().day === {i}', timeout=9000); rest(pg); assert pg.inner_text('#hm-name') == NAMES[i]
    pg.click('#hm-x'); rest(pg)
    for i in (1, 6, 0, 7):                                                                       # hurried fingers: the last one wins and nothing gets stuck
        pg.evaluate(f"document.querySelector('.hm-days [data-day=\"{i}\"]').click()"); pg.wait_for_timeout(150)
    pg.wait_for_function('__home().day === 7', timeout=9000); rest(pg); pg.click('#hm-x'); rest(pg); check(pg, 390, 844, 'siargao', 3, 'after hurrying')
    return pg


def card(p):
    """The day's card: reading on does not close it, pulling down does, and the map comes back."""
    pg = home(p, 'day4'); was = cam(pg); top = "document.querySelector('.hm-card').getBoundingClientRect().top"; is_open = lambda: pg.evaluate('__home().day') == 3
    pg.tap('.hm-stop [data-day="3"]'); rest(pg); assert is_open() and pg.locator('.hm-card .stop').count() >= 2 and pg.locator('.hm-card [data-win]').count() == 2 and '~' in pg.inner_text('.hm-card .fc .chips')
    touch(pg, line((195, 700), (195, 430))); pg.wait_for_timeout(400); assert is_open() and pg.evaluate("document.querySelector('.hm-in').scrollTop") > 60
    pg.wait_for_timeout(1500); pg.evaluate("document.querySelector('.hm-in').scrollTop = 0"); pg.wait_for_timeout(200); touch(pg, line((195, 440), (195, 690)))
    pg.wait_for_function('__home().day === -1'); rest(pg); c = cam(pg); assert all(abs(c[k] - was[k]) < was['w'] * 1e-6 for k in c) and pg.evaluate(top) > 800, 'the map is not back where it was'
    for shut in (lambda: touch(pg, line((150, 225), (150, 480))), lambda: pg.touchscreen.tap(30, 180), lambda: pg.keyboard.press('Escape')):
        pg.tap('.hm-stop [data-day="4"]'); rest(pg); assert pg.evaluate('__home().day') == 4; shut(); pg.wait_for_function('__home().day === -1'); rest(pg)
    n = pg.locator('.in-pal.on').count(); pg.locator('.in-pal.on .in-peek').first.click(force=True); pg.wait_for_timeout(1300); assert pg.locator('.in-pal.on').count() == n - 1, 'the animal did not wave goodbye'
    pg.click('.in-face.on .in-head.her', force=True); assert pg.locator('.in-head.her.hey').count() == 1
    return pg


def hearts(p):
    """Hearts for every tap on a face and no sound; the opening ends with them where the trip is today."""
    pg = home(p, 'day4'); pg.evaluate("document.querySelector('.hm-face .her').click()"); assert pg.locator('.hm-face .her.hey').count() == 1 and pg.evaluate('typeof __kiss') == 'undefined'
    for day, isle in (('before', 'CEB'), ('day1', 'CEB'), ('day4', 'ENI'), ('day9', 'IAO')):
        pg.context.browser.close(); pg, base = phone(p, motion='reduce'); pg.clock.set_fixed_time(datetime.datetime(*DAYS[day], 10)); pg.goto(base); stage(pg, 'land'); pg.evaluate("document.querySelector('#in-yes').click()"); stage(pg, 'done', 40000); pg.wait_for_timeout(500)
        r = pg.evaluate("[...document.querySelectorAll('#intro .in-pin')].map(e => e.getBoundingClientRect().x)"); f = pg.evaluate("document.querySelector('#intro .in-face.on').getBoundingClientRect().x"); near = min(range(4), key=lambda i: abs(r[i] - f)); assert ['DXB', 'CEB', 'ENI', 'IAO'][near] == isle and abs(r[near] - f) < 12, (day, isle, r, f)
    pg.locator('#intro .in-head.her').click(); assert pg.locator('#intro .in-head.her.hey').count() == 1
    return pg


def smooth(p):
    """The flights must stay cheap on a slow phone: script time per frame at 4x slowdown."""
    pg = home(p, 'day9'); c = pg.context.new_cdp_session(pg); c.send('Emulation.setCPUThrottlingRate', {'rate': 4}); c.send('Performance.enable'); m = lambda: {x['name']: x['value'] for x in c.send('Performance.getMetrics')['metrics']}
    a, t = m(), time.time(); pg.evaluate("() => { window.n = 0; (function f() { n++; requestAnimationFrame(f) })() }")
    for i in (1, 7, 0):
        pg.evaluate(f"document.querySelector('.hm-days [data-day=\"{i}\"]').click()"); pg.wait_for_function(f'__home().day === {i}', timeout=20000); pg.wait_for_timeout(600); pg.evaluate("document.querySelector('#hm-x').click()"); pg.wait_for_timeout(700)
    b, n = m(), pg.evaluate('n'); cost = sum(b[k] - a[k] for k in ('ScriptDuration', 'LayoutDuration', 'RecalcStyleDuration')) / n * 1000
    print(f'  flying: {cost:.1f} ms of work per frame on a 4x slower phone, {n / (time.time() - t):.0f} frames a second here'); assert cost < 9, cost
    return pg


def duel(p):
    pg = home(p, 'day4'); saved = "JSON.parse(localStorage.getItem('isla_v1')).ticks['d-4']"
    def win(k): pg.click(f'[data-win={k}]'); pg.wait_for_timeout(60)                      # the app saves a blink after the tap, or the iPhone's tick is lost (see TICK in CLAUDE.md)
    pg.tap('.hm-stop [data-day="3"]'); rest(pg); win('b'); assert pg.evaluate(saved)['win'] == 'b' and 'Carla 1' in pg.inner_text('.hm-duel') and pg.locator('[data-win=b][aria-pressed=true]').count() == 1
    pg.click('#toast .undo'); assert not pg.evaluate(saved)['win'] and 'Carla 0' in pg.inner_text('.hm-duel')
    win('a'); pg.reload(); rest(pg); pg.tap('.hm-stop [data-day="3"]'); rest(pg); assert 'Youssef 1' in pg.inner_text('.hm-duel')
    pg.click('[data-go="4"]'); pg.wait_for_function('__home().day === 4'); win('b'); assert 'Youssef 1 · Carla 1' in pg.inner_text('.hm-duel')
    win('b'); assert 'Carla 0' in pg.inner_text('.hm-duel'), 'tapping the winner again takes it back'
    # food ticked on the card is ticked on the Food tab, and the count of activities does not see the duels
    f = pg.locator('.hm-card [data-tick]').first; k = f.get_attribute('data-tick'); pg.locator('.hm-card label.done').first.click(); pg.wait_for_timeout(60); assert pg.locator(f'#foodlist [data-tick="{k}"]').is_checked() and pg.locator(f'.hm-card [data-tick="{k}"]').is_checked()
    assert '✅ 0 of' in pg.evaluate("document.querySelector('#actcount').textContent")
    # a name with symbols in it stays text, and the other profile sees the same score
    pg.evaluate("() => { const d = JSON.parse(localStorage.isla_v1); d.names = {a: '<b>A</b>', b: 'B&B', t: 9e12}; localStorage.isla_v1 = JSON.stringify(d) }"); pg.reload(); rest(pg)
    pg.click('#hm-me'); assert pg.evaluate("document.body.classList.contains('her')"); pg.tap('.hm-stop [data-day="3"]'); rest(pg); assert '<b>A</b> 1 · B&B 0' in pg.inner_text('.hm-duel')
    pg.evaluate("document.querySelector('.hm-in').scrollTop = 1e5"); pg.wait_for_timeout(100); pg.screenshot(path=str(SHOTS / 'home-duel-her.png'))
    return pg


def ways_in(p):
    """The day plan is always what opens first; the map is its own tab, and each day has a button that goes there."""
    pg, base = phone(p); pg.clock.install(time=datetime.datetime(2027, 5, 15, 10)); pg.goto(base); stage(pg, 'land'); assert not pg.evaluate('__home().live') and pg.locator('.hm-imgs img[src]').count() == 0, 'the map must not hold pictures during the opening'
    pg.click('#in-skip'); pg.wait_for_function("document.querySelectorAll('#intro').length === 0"); tab = lambda: pg.evaluate("document.querySelector('.tab.on').dataset.v"); assert tab() == 'plan' and 'Tour C' in pg.inner_text('#dayview') and pg.locator('#daychips .on').bounding_box()['x'] < 330
    pg.goto('about:blank'); pg.goto(base); pg.wait_for_timeout(300); assert tab() == 'plan' and pg.locator('#intro').count() == 0
    pg.click('#daychips button[data-i="8"]'); pg.click('#tomap'); pg.wait_for_function('__home().day === 8', timeout=9000); rest(pg); assert tab() == 'map' and pg.inner_text('#hm-name') == 'Sugba Lagoon' and pg.locator('.top').is_hidden()
    pg.click('#hm-list'); assert tab() == 'plan' and 'Sugba' in pg.inner_text('#dayview') and pg.locator('#home').is_hidden() and pg.evaluate("document.querySelectorAll('.hm-imgs img[src]').length") == 0
    for t, seen in (('food', '#foodlist'), ('check', '#chklist'), ('info', '#prepfilter')):
        pg.tap(f'.tab[data-v={t}]'); assert pg.locator(seen).is_visible(); pg.tap('.tab[data-v=map]'); rest(pg); assert pg.evaluate('__home().isle') == 'elnido' and pg.evaluate('__home().day') == -1
    pg.click('.tab[data-v=info]'); pg.click('#replayintro'); stage(pg, 'land'); pg.click('#in-skip'); pg.wait_for_timeout(700); assert pg.locator('#prepfilter').is_visible() and not pg.evaluate('__home().live')
    return pg


def long_words(p):
    """Their own long lines (synced, never in the code): the sign grows, the title takes two lines, and nothing gets covered."""
    pg = home(p, 'before', 320, 568); words = {'tabs': ['', '', '', '', 'Our info'], 'a': ['A sample line for him that is far too long to fit in one row'], 'b': [], 'cd': ['swim with all the turtles and eat far too much cake'], 't': 9e12}
    for w, h in ((320, 568), (390, 844)):
        pg.set_viewport_size({'width': w, 'height': h}); pg.evaluate("q => { const d = JSON.parse(localStorage.isla_v1 || '{\"v\":1,\"ticks\":{},\"check\":{},\"custom\":{}}'); d.words = q; localStorage.isla_v1 = JSON.stringify(d) }", words); pg.reload(); rest(pg)
        assert pg.locator('.hm-sign').bounding_box()['height'] > 50 and pg.inner_text('.tab[data-v=info] .l') == 'Our info' and pg.inner_text('.tab[data-v=map] .l') == 'Map'; check(pg, w, h, 'dubai', -1, f'long words {w}')
    return pg


def midnight(p):
    """The app stays open overnight: coming back to it, the faces have moved on."""
    pg = home(p, 'day4', sw='allow'); pg.clock.set_fixed_time(datetime.datetime(2027, 5, 17, 7)); pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    pg.wait_for_function("__home().isle === 'siargao'"); rest(pg); check(pg, 390, 844, 'siargao', 5, 'next morning'); return pg


def offline(p):
    pg = home(p, 'day9', sw='allow'); pg.evaluate('navigator.serviceWorker.ready.then(() => 1)'); names = [m['src'] for m in MAP['maps'].values()] + ['map/life.json', 'map/him.webp']; t0 = time.time()
    while not pg.evaluate("n => caches.open('isla-art').then(c => c.keys()).then(k => n.every(f => k.some(r => r.url.includes(f))))", names):
        assert time.time() - t0 < 20, 'the pictures were not saved'; pg.wait_for_timeout(100)
    pg.context.set_offline(True); pg.goto('about:blank'); pg.goto(pg.base + '#map'); rest(pg)
    for isle in ('siargao', 'cebu', 'elnido', 'dubai'):
        look(pg, isle); assert pg.evaluate("[...document.querySelectorAll('.hm-imgs img[src]')].every(i => i.naturalWidth > 1000)"), isle; check(pg, 390, 844, isle, 8, 'offline')
    return pg


def no_pictures(p):
    """Nothing saved and no signal: the levels and the cards still work, and the pictures come once there is signal."""
    pg, base = phone(p); pg.clock.set_fixed_time(datetime.datetime(2027, 5, 15, 10)); pg.route('**/map/*', lambda r: r.abort()); pg.goto(base + '#map'); pg.wait_for_function('__home().still'); pg.tap('.hm-stop [data-day="3"]'); pg.wait_for_timeout(900)
    assert 'Tour C' in pg.inner_text('.hm-card'); pg.tap('#hm-x'); pg.wait_for_timeout(700); pg.unroute('**/map/*'); pg.evaluate("window.dispatchEvent(new Event('online'))"); rest(pg); assert pg.evaluate("[...document.querySelectorAll('.hm-imgs img[src]')].every(i => i.naturalWidth > 1000)"), 'signal is back, the pictures are not'; return pg


def reduced(p):
    """Reduce Motion: no flight, nothing moves; everything still works. Both themes, light and dark."""
    pg = home(p, 'day4', 320, 568, motion='reduce'); pg.evaluate("document.querySelector('.hm-days [data-day=\"7\"]').click()"); pg.wait_for_timeout(60); assert pg.evaluate("__home().still && __home().day === 7"); pg.click('#hm-x'); rest(pg)
    assert not pg.evaluate("document.getAnimations().filter(a => a.playState === 'running').length"); check(pg, 320, 568, 'siargao', 3, 'reduced')
    for scheme in ('light', 'dark'):
        for who in 'ab':
            pg.emulate_media(color_scheme=scheme, reduced_motion='reduce'); pg.evaluate(f"document.querySelector('#who-{who}').click()"); pg.wait_for_timeout(60); pg.evaluate("document.querySelector('.hm-days [data-day=\"3\"]').click()"); rest(pg)
            low = pg.evaluate("""() => { const rgb = s => s.match(/[\\d.]+/g).map(Number), lum = c => { const a = c.slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4) }); return .2126 * a[0] + .7152 * a[1] + .0722 * a[2] }, bg = e => { for (; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (rgb(c)[3] !== 0) return c } return 'rgb(255,255,255)' };
              return ['#hm-name', '#hm-date', '.hm-t', '.hm-duel p', '.hm-win button span', '.hm-nm'].map(s => { const e = document.querySelector('#home ' + s), f = lum(rgb(getComputedStyle(e).color)), b = lum(rgb(bg(e))); return [s, (Math.max(f, b) + .05) / (Math.min(f, b) + .05)] }).filter(x => x[1] < 4.5) }""")
            assert not low, (scheme, who, low); cut = pg.evaluate("[...document.querySelectorAll('.hm-card *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className)"); assert not cut, cut
            pg.screenshot(path=str(SHOTS / f'home-{scheme}-{who}-320.png')); pg.click('#hm-x'); pg.wait_for_timeout(40)
    return pg


def tick(p):
    """iPhone vibration: the finger's own tap flips the switch over an animal, once; code or a drag never does. Whether it is felt only a real iPhone can tell."""
    pg = home(p, 'day4'); pg.wait_for_selector('.in-pal.on .tick')
    pg.evaluate("() => { window.flips = []; window.taps = 0; document.addEventListener('change', e => { if (e.target.closest('.tick')) flips.push(e.isTrusted) }, true); document.querySelectorAll('.in-pal .in-peek').forEach(b => b.addEventListener('click', () => taps++)) }")
    pg.wait_for_timeout(900); box = pg.locator('.in-pal.on .in-peek').first.bounding_box(); x, y = box['x'] + 29, box['y'] + 30
    assert pg.evaluate("p => !!document.elementFromPoint(p[0], p[1]).closest('.tick')", [x, y]), 'the finger does not land on the switch label'
    pg.touchscreen.tap(x, y); pg.wait_for_timeout(200); assert pg.evaluate('[flips, taps]') == [[True], 1], pg.evaluate('[flips, taps]')
    assert pg.locator('.in-peek.bye').count() == 1
    box = pg.locator('.in-pal.on .in-peek:not(.bye)').first.bounding_box(); x, y = box['x'] + 29, box['y'] + 30; assert pg.evaluate("p => !!document.elementFromPoint(p[0], p[1]).closest('.tick')", [x, y])
    touch(pg, [(x + (12 if x < 195 else -12) * n, y) for n in range(6)]); pg.wait_for_timeout(500); assert pg.evaluate('[flips.length, taps]') == [1, 1], 'a drag must not tick'
    return pg


def ticks(p):
    """The same tick everywhere it belongs: present, faces, islands, days, duel, checklist, food and activities. Each tap flips one switch and does its job once."""
    ARM = "() => { window.flips = []; document.addEventListener('change', e => { if (e.target.closest('.tick')) flips.push(e.isTrusted) }, true) }"
    def tap(sel, n=0):
        e = pg.locator(sel).nth(n); e.scroll_into_view_if_needed(); b = e.bounding_box(); x, y = b['x'] + b['width'] / 2, b['y'] + b['height'] / 2
        assert pg.evaluate("p => { const t = document.elementFromPoint(p[0], p[1]).closest('.tick'); return !!t && t.parentNode.matches(p[2]) }", [x, y, sel.split(' ')[-1]]), sel
        pg.evaluate('flips.length = 0'); pg.touchscreen.tap(x, y); pg.wait_for_timeout(120); assert pg.evaluate('flips') == [True], (sel, pg.evaluate('flips'))
    pg = home(p, 'day4'); pg.evaluate(ARM); tap('#home .in-head.her'); assert pg.locator('.in-head.her.hey').count() == 1
    tap('.hm-days [data-day="3"]'); pg.wait_for_function('__home().day === 3'); rest(pg)
    tap('.hm-duel [data-win="b"]'); assert pg.locator('[data-win=b][aria-pressed=true]').count() == 1
    tap('.hm-card label.done'); assert pg.locator('.hm-card label.done input[data-tick]').first.is_checked(); tap('.hm-card label.done'); assert not pg.locator('.hm-card label.done input[data-tick]').first.is_checked()
    pg.click('#hm-x'); rest(pg); tap('#hm-all'); rest(pg); tap('.hm-group.on .hm-grp'); rest(pg); tap('.hm-stop.on .hm-lv'); pg.wait_for_function('__home().day >= 0'); pg.click('#hm-x'); rest(pg)
    pg.click('.tab[data-v=check]'); tap('.cg .cg-h'); assert pg.locator('.cg.open').count() == 1; tap('label.ci', 1); assert pg.locator('[data-chk]').nth(1).is_checked(); tap('label.ci', 1); assert not pg.locator('[data-chk]').nth(1).is_checked()
    pg.fill('#addtext', 'Sunscreen'); pg.click('#addbtn'); pg.click('.del'); assert pg.locator('.del').count() == 0, 'the remove button sits under the tick'
    pg.click('.tab[data-v=acts]'); tap('#actlist label.done'); assert pg.locator('#actlist [data-tick]').first.is_checked()
    pg.context.browser.close(); pg, base = phone(p); pg.goto(base); stage(pg, 'land', unwrap=False); pg.evaluate(ARM); tap('.in-gift'); assert pg.locator('.in-gift.open').count() == 1
    return pg


def full_screen(p):
    """On an iPhone's Home Screen no page may be shorter than the screen, or an empty strip appears under the tabs; and the map must not start to scroll because of it."""
    pg = home(p, 'day4', w=440, h=956, prefs={'introSeen': 3}); pg.add_init_script("Object.defineProperty(navigator, 'standalone', {get: () => true})"); pg.reload(); rest(pg)
    for tab in ('plan', 'map', 'food', 'acts', 'check', 'info'):
        pg.click(f'.tab[data-v={tab}]'); pg.wait_for_timeout(200)
        assert pg.evaluate('document.documentElement.scrollHeight > innerHeight'), tab + ' is not longer than the screen'
        assert abs(pg.evaluate("document.querySelector('.tabs').getBoundingClientRect().bottom") - 956) < 1, tab
    pg.click('.tab[data-v=map]'); rest(pg); c = pg.context.new_cdp_session(pg)
    for x, y0, y1 in ((220, 600, 300), (220, 920, 500)):                       # a drag on the map, and one that starts on the tabs
        c.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y0}]})
        for i in range(1, 9): c.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y0 + (y1 - y0) * i / 8}]})
        c.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); pg.wait_for_timeout(300); assert pg.evaluate('scrollY') == 0, 'the page moved under the map'
    return pg


SCENARIOS = {f.__name__: f for f in (levels_320, levels_375, levels_390, levels_430, every_day, fingers, trips, card, hearts, smooth, duel, ways_in, long_words, midnight, offline, no_pictures, reduced, tick, ticks, full_screen)}


def run(name):
    t0 = time.time()
    try:
        with sync_playwright() as p:
            pg = SCENARIOS[name](p)
            assert pg is None or not pg.errors, pg.errors
        return name, None, time.time() - t0
    except Exception:
        return name, traceback.format_exc(), time.time() - t0


if __name__ == '__main__':
    names = sys.argv[1:] or list(SCENARIOS); bad = 0
    alone = [n for n in names if n == 'smooth']                                                    # a stopwatch: anything running beside it would be measured too
    first = list(map(run, alone))
    with concurrent.futures.ProcessPoolExecutor(3) as pool:
        for name, err, took in itertools.chain(first, pool.map(run, [n for n in names if n not in alone])):
            print(f"{name}: {'FAIL' if err else 'ok'} ({took:.0f} s)"); bad += bool(err)
            if err:
                print(err)
    print('ALL PASS' if not bad else f'{bad} FAILED'); sys.exit(bool(bad))
