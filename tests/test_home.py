"""Playwright checks for the home screen, the journey map with the trip days as levels. Run: python3 tests/test_home.py  (after python3 build.py)

Scenarios run side by side; name one or more to run only those: python3 tests/test_home.py levels_320 card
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
  return {levels: q('.hm-lv').map(e => ({name: e.querySelector('.hm-nm').textContent, no: e.querySelector('.hm-ball').textContent, cls: e.parentNode.className, ball: R(e.querySelector('.hm-ball')), label: R(e.querySelector('.hm-nm')), at: R(e.parentNode)})),
    signs: q('.hm-sign').map(R), faces: q('.in-head').map(R), bars: q('.hm-rd,.hm-isles').map(R).concat([R(document.querySelector('.tabs'))]),
    pals: q('.in-pal.on .in-peek').map(R), boats: q('.in-boat.on .in-drift').map(R), clouds: q('.in-cloud.on .in-drift').map(R),
    imgs: q('.hm-imgs img').map(e => [e.dataset.map, ...R(e)]), home: __home(), wide: document.documentElement.scrollWidth} }'''


def merc(lon, lat):
    return (lon + 180) / 360, (1 - math.log(math.tan(math.pi / 4 + lat * math.pi / 360)) / math.pi) / 2


def over(a, b):
    return max(0, min(a[2], b[2]) - max(a[0], b[0])) * max(0, min(a[3], b[3]) - max(a[1], b[1]))


def rest(pg):
    """Wait until the map stands still and its pictures are there."""
    pg.wait_for_function("__home().still && __home().imgs === 2 && [...document.querySelectorAll('.hm-imgs img')].every(i => i.style.opacity === '1')", polling=30)


def home(p, day='before', w=390, h=844, tab='#plan', prefs=None, **k):
    pg, base = phone(p, w, h, **k); pg.base = base
    pg.clock.set_fixed_time(datetime.datetime(*DAYS[day], 10))
    if prefs is not None:
        pg.goto(base + '#info'); pg.evaluate('q => localStorage.setItem("isla_v1_prefs", JSON.stringify(q))', prefs); pg.goto('about:blank')
    pg.goto(base + tab)
    if tab == '#plan':
        rest(pg)
    return pg


def check(pg, w, h, isle, today, tag):
    s = pg.evaluate(BOXES); assert s['home']['isle'] == isle and s['wide'] <= w, (tag, s['home'], s['wide'])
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
    n = 0
    for day, today in (('before', -1), ('day1', 0), ('day4', 3), ('day9', 8), ('day11', 10), ('after', 11)):
        pg = home(p, day, w, h)
        for isle in ISLES:
            if pg.evaluate('__home().isle') != isle:
                pg.click(f'[data-isle={isle}]'); pg.wait_for_timeout(60)
            rest(pg); pg.wait_for_timeout(150); s = check(pg, w, h, isle, today, f'{w}/{day}/{isle}'); n += len(s['pals'])
            assert len(s['pals']) >= 1, (w, day, isle, 'no animals')
        if day == 'before':
            assert 'days to go' in pg.evaluate("document.querySelector('#big').textContent")
        assert not pg.errors, pg.errors
        pg.context.browser.close()
    return None


def levels_320(p): return levels(p, 320, 568)
def levels_360(p): return levels(p, 360, 740)
def levels_390(p): return levels(p, 390, 844)
def levels_430(p): return levels(p, 430, 932)


def every_day(p):
    """All 13 states of the trip on six phone sizes: the two faces stand on today and never cover a level or a name."""
    pg = home(p, 'before', motion='reduce', sw='allow'); tight = []
    for w, h in ((320, 568), (360, 640), (375, 667), (375, 812), (390, 844), (430, 932)):
        pg.set_viewport_size({'width': w, 'height': h})
        for today in range(-1, 12):
            pg.clock.set_fixed_time(datetime.datetime(2027, 5, 12 + today, 10)); pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(60); rest(pg)
            isle = 'dubai' if today < 0 or today > 9 else next(k for k, v in ISLES.items() if today in v); s = check(pg, w, h, isle, today, f'day {today + 1} at {w}x{h}')
            for f in s['faces']:
                for l in s['levels']:
                    assert not over(f, l['ball']) and not over(f, l['label']), ('faces over', l['name'], today + 1, w)
            if min(f[2] - f[0] for f in s['faces']) < 44:
                tight.append((w, today + 1))
    print('  smaller faces (tap area under 44) on:', tight or 'no day'); return pg


def touch(pg, points, ms=16):
    c = pg.context.new_cdp_session(pg); t0 = time.time()
    for i, (x, y) in enumerate(points):
        c.send('Input.dispatchTouchEvent', {'type': 'touchMove' if i else 'touchStart', 'touchPoints': [{'x': x, 'y': y}], 'timestamp': t0 + i * ms / 1000})
    c.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': [], 'timestamp': t0 + len(points) * ms / 1000})


def card(p):
    """Tap a level: the camera flies there, the card shows that day, and a swipe down brings the map back exactly as it was."""
    pg = home(p, 'day4'); was = pg.evaluate('__home().cam'); top = "document.querySelector('.hm-card').getBoundingClientRect().top"
    assert pg.evaluate("getComputedStyle(document.querySelector('.hm-card')).visibility") == 'hidden'
    for i in (1, 3):
        pg.tap(f'[data-day="{i}"]'); rest(pg); pg.wait_for_timeout(450)
        s = pg.evaluate('__home()'); assert s['day'] == i and s['cam']['w'] < was['w'] * .75, s
        b = pg.locator('.hm-stop.sel .hm-ball').bounding_box(); assert 50 < b['y'] and b['y'] + b['height'] < pg.evaluate(top), 'the level is not above its card'
        assert pg.inner_text('#hm-name') == NAMES[i] and pg.locator('.hm-card .stop').count() == pg.evaluate(f"document.querySelectorAll('#hm-in .hopline').length") + (1 if i == 1 else 0)
        assert pg.locator('.hm-card .fc [data-tick]').count() == 1 and '~' in pg.inner_text('.hm-card .fc .chips') and pg.locator('.hm-card [data-win]').count() == 2
        low = [r for r in pg.evaluate("[...document.querySelectorAll('.in-head,.hm-rd')].map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom] })")]
        if i == 3:
            assert low[0][2] - low[0][0] >= 44, 'the faces shrink while a card is open'
            assert not any(over(a, b2) for a in low[:-2] for b2 in low[-2:]), 'faces under the buttons'
        if i == 1:
            pg.tap('#hm-x')
        else:                                                                                     # reading on does not close it; pulling down from the top of the text does
            touch(pg, [(195, 700 - 25 * n) for n in range(12)]); pg.wait_for_timeout(500); assert pg.evaluate('__home().day') == 3 and pg.evaluate("document.querySelector('.hm-in').scrollTop") > 60
            touch(pg, [(195, 420 + 20 * n) for n in range(5)]); pg.wait_for_timeout(500); assert pg.evaluate('__home().day') == 3, 'scrolling back up closed the card'
            pg.evaluate("document.querySelector('.hm-in').scrollTop = 0"); touch(pg, [(195, 440 + 6 * n) for n in range(4)], 60); pg.wait_for_timeout(500)
            assert pg.evaluate('__home().day') == 3 and abs(pg.evaluate(top) - 206) < 1, 'a small pull must spring back'
            touch(pg, [(195, 440 + 25 * n) for n in range(10)])
        pg.wait_for_function('__home().day === -1'); rest(pg); pg.wait_for_timeout(500); c = pg.evaluate('__home().cam')
        assert all(abs(c[k] - was[k]) < was['w'] * 1e-6 for k in c) and pg.evaluate(top) > 800, 'the map is not back where it was'
    check(pg, 390, 844, 'elnido', 3, 'after the card')
    # by its top edge; by a tap on the map; Escape
    for shut in (lambda: touch(pg, [(150, 225 + 30 * n) for n in range(9)]), lambda: pg.touchscreen.tap(30, 180), lambda: pg.keyboard.press('Escape')):
        pg.tap('[data-day="4"]'); rest(pg); pg.wait_for_timeout(450); assert pg.evaluate('__home().day') == 4; shut(); pg.wait_for_function('__home().day === -1'); rest(pg); pg.wait_for_timeout(300)
    # all 11 days one after the other, across the islands, with the right plan each time
    pg.tap('[data-day="1"]'); rest(pg); pg.click('[data-go="0"]')
    for i in range(11):
        pg.wait_for_function(f'__home().day === {i}'); rest(pg); assert pg.inner_text('#hm-name') == NAMES[i] and pg.locator('.hm-stop.sel').count() == 1, i
        assert pg.evaluate('__home().imgs') == 2 and pg.locator('.hm-card .stop').count() >= 2
        if i < 10:
            pg.click(f'[data-go="{i + 1}"]')
    return pg


def travel(p):
    """Swipe from island to island, all the way round, never more than three pictures, only cheap animations."""
    pg = home(p, 'day4'); pg.evaluate("""() => { window.most = 0; new MutationObserver(() => { most = Math.max(most, document.querySelectorAll('.hm-imgs img[src]').length) }).observe(document.querySelector('.hm-imgs'), {childList: true, subtree: true, attributes: true}) }""")
    at = lambda: pg.evaluate('__home().isle')
    left, right = [(330 - 22 * n, 560) for n in range(12)], [(60 + 22 * n, 560) for n in range(12)]
    touch(pg, [(300 - 4 * n, 560) for n in range(8)], 60); pg.wait_for_timeout(500); assert at() == 'elnido', 'a short pull must not travel'
    for way, stops in ((left, ('siargao', 'dubai', 'cebu', 'elnido')), (right, ('cebu', 'dubai'))):
        for isle in stops:
            touch(pg, way); pg.wait_for_function(f"__home().isle === '{isle}'"); moving = set(pg.evaluate(MOVING)); assert moving <= CHEAP, moving - CHEAP
            rest(pg)
            pg.wait_for_function("getComputedStyle(document.querySelector('.hm-fog')).visibility === 'hidden'", timeout=3000)
    assert pg.evaluate('most') <= 3, pg.evaluate('most')
    # a swipe that starts on a level travels, it does not open the level
    b = pg.locator('[data-day="10"] .hm-ball').bounding_box(); x, y = b['x'] + 30, b['y'] + 30; touch(pg, [(x - 18 * n, y) for n in range(9)]); pg.wait_for_function("__home().isle === 'cebu'"); rest(pg); assert pg.evaluate('__home().day') == -1
    # hurried fingers: the last one wins and nothing gets stuck
    for k in ('elnido', 'siargao', 'cebu', 'siargao'):
        pg.evaluate(f"document.querySelector('[data-isle={k}]').click()"); pg.wait_for_timeout(120)
    rest(pg); assert at() == 'siargao'; check(pg, 390, 844, 'siargao', 3, 'after hurrying')
    # an animal waves goodbye and stays away; the faces wink
    n = pg.locator('.in-pal.on').count(); pg.locator('.in-pal.on .in-peek').first.click(force=True); pg.wait_for_timeout(1200); assert pg.locator('.in-pal.on').count() == n - 1
    pg.click('[data-isle=elnido]'); rest(pg); pg.click('.in-head.her', force=True); assert pg.locator('.in-head.her.hey').count() == 1
    # on another tab nothing of the map stays in memory or keeps moving
    pg.click('.tab[data-v=food]'); assert pg.locator('.hm-imgs img').count() == 0 and not pg.evaluate('__home().live'); pg.click('.tab[data-v=plan]'); rest(pg); assert at() == 'elnido'
    return pg


def smooth(p):
    """The flights must stay cheap on a slow phone: script time per frame at 4x slowdown."""
    pg = home(p, 'day9'); c = pg.context.new_cdp_session(pg); c.send('Emulation.setCPUThrottlingRate', {'rate': 4}); c.send('Performance.enable')
    m = lambda: {x['name']: x['value'] for x in c.send('Performance.getMetrics')['metrics']}
    a, t = m(), time.time(); pg.evaluate("() => { window.n = 0; (function f() { n++; requestAnimationFrame(f) })() }")
    for i in (6, 8, 5):
        pg.evaluate(f"document.querySelector('[data-day=\"{i}\"]').click()"); pg.wait_for_timeout(900); pg.evaluate("document.querySelector('#hm-x').click()"); pg.wait_for_timeout(700)
    b, n = m(), pg.evaluate('n'); cost = (b['ScriptDuration'] - a['ScriptDuration'] + b['LayoutDuration'] - a['LayoutDuration'] + b['RecalcStyleDuration'] - a['RecalcStyleDuration']) / n * 1000
    print(f'  flying: {cost:.1f} ms of work per frame on a 4x slower phone, {n / (time.time() - t):.0f} frames a second here'); assert cost < 8, cost
    return pg


def duel(p):
    pg = home(p, 'day4'); saved = "JSON.parse(localStorage.getItem('isla_v1')).ticks['d-4']"
    pg.tap('[data-day="3"]'); rest(pg); pg.click('[data-win=b]'); assert pg.evaluate(saved)['win'] == 'b' and 'Carla 1' in pg.inner_text('.hm-duel') and pg.locator('[data-win=b][aria-pressed=true]').count() == 1
    pg.click('#toast .undo'); assert not pg.evaluate(saved)['win'] and 'Carla 0' in pg.inner_text('.hm-duel')
    pg.click('[data-win=a]'); pg.reload(); rest(pg); pg.tap('[data-day="3"]'); rest(pg); assert 'Youssef 1' in pg.inner_text('.hm-duel')
    pg.click('[data-go="4"]'); pg.wait_for_function('__home().day === 4'); pg.click('[data-win=b]'); assert 'Youssef 1 · Carla 1' in pg.inner_text('.hm-duel')
    pg.click('[data-win=b]'); assert 'Carla 0' in pg.inner_text('.hm-duel'), 'tapping the winner again takes it back'
    # food ticked on the card is ticked on the Food tab, and the count of activities does not see the duels
    f = pg.locator('.hm-card [data-tick]').first; k = f.get_attribute('data-tick'); f.check(); assert pg.locator(f'#foodlist [data-tick="{k}"]').is_checked() and pg.locator(f'.hm-card [data-tick="{k}"]').is_checked()
    assert '✅ 0 of' in pg.evaluate("document.querySelector('#actcount').textContent")
    # a name with symbols in it stays text, and the other profile sees the same score
    pg.evaluate("() => { const d = JSON.parse(localStorage.isla_v1); d.names = {a: '<b>A</b>', b: 'B&B', t: 9e12}; localStorage.isla_v1 = JSON.stringify(d) }"); pg.reload(); rest(pg)
    pg.click('#hm-me'); assert pg.evaluate("document.body.classList.contains('her')"); pg.tap('[data-day="3"]'); rest(pg); assert '<b>A</b> 1 · B&B 0' in pg.inner_text('.hm-duel')
    pg.evaluate("document.querySelector('.hm-in').scrollTop = 1e5"); pg.wait_for_timeout(100); pg.screenshot(path=str(SHOTS / 'home-duel-her.png'))
    return pg


def ways_in(p):
    """The opening only once, then always the map; the list, the tabs and the way back are one tap away."""
    pg, base = phone(p); pg.clock.install(time=datetime.datetime(2027, 5, 15, 10)); pg.goto(base); stage(pg, 'land'); assert not pg.evaluate('__home().live') and pg.locator('.hm-imgs img').count() == 0, 'the map must not hold pictures during the opening'
    pg.click('#in-skip'); pg.wait_for_function("document.querySelectorAll('#intro').length === 0"); rest(pg); assert pg.evaluate('__home().isle') == 'elnido'
    pg.goto('about:blank'); pg.goto(base); rest(pg); assert pg.locator('#intro').count() == 0 and pg.locator('.top').is_hidden()
    pg.click('#hm-list'); assert pg.locator('#dayview').is_visible() and pg.locator('#home').is_hidden() and pg.evaluate('location.hash') == '#list' and pg.locator('#dayview .stop').count() == 3 and pg.locator('.top').is_visible()
    pg.click('#daychips button[data-i="8"]'); assert 'Sugba' in pg.inner_text('#dayview'); pg.click('#tomap'); rest(pg)
    for t, seen in (('food', '#foodlist'), ('check', '#chklist'), ('info', '#prepfilter')):
        pg.tap(f'.tab[data-v={t}]'); assert pg.locator(seen).is_visible() and pg.locator('#home').is_hidden(); pg.tap('.tab[data-v=plan]'); rest(pg)
        pg.tap('[data-day="2"]'); rest(pg)                                                       # also from an open level
        pg.tap(f'.tab[data-v={t}]'); assert pg.locator(seen).is_visible(); pg.tap('.tab[data-v=plan]'); rest(pg); assert pg.evaluate('__home().day') == -1
    pg.click('.tab[data-v=info]'); pg.click('#replayintro'); stage(pg, 'land'); pg.click('#in-skip'); pg.wait_for_timeout(700); assert pg.locator('#prepfilter').is_visible() and not pg.evaluate('__home().live')
    return pg


def long_words(p):
    """Their own long lines (synced, never in the code): the sign grows, the title takes two lines, and nothing gets covered."""
    pg = home(p, 'before', 320, 568)
    for w, h in ((320, 568), (390, 844)):
        pg.set_viewport_size({'width': w, 'height': h})
        pg.evaluate("""() => { const d = JSON.parse(localStorage.isla_v1 || '{"v":1,"ticks":{},"check":{},"custom":{}}'), t = 9e12; d.words = LINES; localStorage.isla_v1 = JSON.stringify(d) }""".replace('LINES', json.dumps({'tabs': ['', '', '', '', ''], 'a': ['A sample line for him that is far too long to fit in one row'], 'b': [], 'cd': ['swim with all the turtles and eat far too much cake'], 't': 9e12}))); pg.reload(); rest(pg); pg.wait_for_timeout(200)
        assert pg.locator('.hm-sign').bounding_box()['height'] > 50, 'the long line is not on the sign'; check(pg, w, h, 'dubai', -1, f'long words {w}'); pg.screenshot(path=str(SHOTS / f'home-long-{w}.png'))
    return pg


def midnight(p):
    """The app stays open overnight: coming back to it, the faces have moved on."""
    pg = home(p, 'day4', sw='allow'); pg.clock.set_fixed_time(datetime.datetime(2027, 5, 17, 7)); pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    pg.wait_for_function("__home().isle === 'siargao'"); rest(pg); pg.wait_for_timeout(200); check(pg, 390, 844, 'siargao', 5, 'next morning'); return pg


def offline(p):
    pg = home(p, 'day9', sw='allow'); pg.evaluate('navigator.serviceWorker.ready.then(() => 1)')
    names = [m['src'] for m in MAP['maps'].values()] + ['map/life.json', 'map/him.webp']; t0 = time.time()
    while not pg.evaluate("n => caches.open('isla-art').then(c => c.keys()).then(k => n.every(f => k.some(r => r.url.includes(f))))", names):      # evaluate waits for the promise, wait_for_function does not
        assert time.time() - t0 < 20, 'the pictures were not saved'; pg.wait_for_timeout(100)
    pg.context.set_offline(True); pg.goto('about:blank'); pg.goto(pg.base + '#plan'); rest(pg)
    for isle in ISLES:
        if pg.evaluate('__home().isle') != isle:
            pg.click(f'[data-isle={isle}]'); pg.wait_for_function(f"__home().isle === '{isle}'")
        rest(pg); assert pg.evaluate("[...document.querySelectorAll('.hm-imgs img')].every(i => i.naturalWidth > 1000)"), isle
        pg.wait_for_timeout(150); check(pg, 390, 844, isle, 8, 'offline')
    pg.click('[data-isle=siargao]'); rest(pg); pg.tap('[data-day="8"]'); rest(pg); assert 'Sugba' in pg.inner_text('.hm-card'); return pg


def no_pictures(p):
    """Nothing saved and no signal: the levels and the cards still work."""
    pg, base = phone(p); pg.clock.set_fixed_time(datetime.datetime(2027, 5, 15, 10)); pg.route('**/map/*', lambda r: r.abort()); pg.goto(base + '#plan'); pg.wait_for_function('__home().still'); pg.tap('[data-day="3"]'); pg.wait_for_timeout(800)
    assert 'Tour C' in pg.inner_text('.hm-card'); pg.tap('#hm-x'); pg.wait_for_timeout(700); pg.click('[data-isle=siargao]'); pg.wait_for_function("__home().still && __home().isle === 'siargao'"); assert pg.locator('.hm-lv').count() == 5
    pg.unroute('**/map/*'); pg.evaluate("window.dispatchEvent(new Event('online'))"); rest(pg); assert pg.evaluate("[...document.querySelectorAll('.hm-imgs img')].every(i => i.naturalWidth > 1000)"), 'signal is back, the pictures are not'; return pg


def reduced(p):
    """Reduce Motion: no clouds, no flight, nothing moves; everything still works. Both themes, light and dark."""
    pg = home(p, 'day4', 320, 568, motion='reduce'); pg.tap('[data-day="3"]'); pg.wait_for_timeout(60); assert pg.evaluate('__home().still') and pg.evaluate("document.querySelector('.hm-card').getBoundingClientRect().top") < 200
    pg.click('#hm-x'); pg.click('[data-isle=siargao]'); pg.wait_for_timeout(40); assert pg.evaluate("__home().still && __home().isle === 'siargao'")
    rest(pg); assert not pg.evaluate("document.getAnimations().filter(a => a.playState === 'running').length"); check(pg, 320, 568, 'siargao', 3, 'reduced')
    for scheme in ('light', 'dark'):
        for who in 'ab':
            pg.emulate_media(color_scheme=scheme, reduced_motion='reduce'); pg.evaluate(f"document.querySelector('#who-{who}').click()"); pg.wait_for_timeout(60); pg.click('[data-isle=elnido]') if pg.evaluate('__home().isle') != 'elnido' else None; rest(pg)
            assert pg.locator('#home').is_visible(); pg.tap('[data-day="3"]'); pg.wait_for_timeout(80)
            low = pg.evaluate("""() => { const rgb = s => s.match(/[\\d.]+/g).map(Number), lum = c => { const a = c.slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4) }); return .2126 * a[0] + .7152 * a[1] + .0722 * a[2] }, bg = e => { for (; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (rgb(c)[3] !== 0) return c } return 'rgb(255,255,255)' };
              return ['#hm-name', '#hm-date', '.hm-t', '.hm-duel p', '.hm-win button span', '.hm-nm'].map(s => { const e = document.querySelector('#home ' + s), f = lum(rgb(getComputedStyle(e).color)), b = lum(rgb(bg(e))); return [s, (Math.max(f, b) + .05) / (Math.min(f, b) + .05)] }).filter(x => x[1] < 4.5) }""")
            assert not low, (scheme, who, low); cut = pg.evaluate("[...document.querySelectorAll('.hm-card *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className)"); assert not cut, cut
            pg.screenshot(path=str(SHOTS / f'home-{scheme}-{who}-320.png')); pg.click('#hm-x'); pg.wait_for_timeout(40)
    return pg


SCENARIOS = {f.__name__: f for f in (levels_320, levels_360, levels_390, levels_430, every_day, card, travel, smooth, duel, ways_in, long_words, midnight, offline, no_pictures, reduced)}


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
    with concurrent.futures.ProcessPoolExecutor(3) as pool:
        for name, err, took in itertools.chain(map(run, alone), pool.map(run, [n for n in names if n not in alone])):
            print(f"{name}: {'FAIL' if err else 'ok'} ({took:.0f} s)"); bad += bool(err)
            if err:
                print(err)
    print('ALL PASS' if not bad else f'{bad} FAILED'); sys.exit(bool(bad))
