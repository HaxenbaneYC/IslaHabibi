"""Playwright checks for Isla Habibi. Run: python3 tests/test_app.py  (after python3 build.py)

- renders at 320/360/390/430 px with no sideways scroll and no page errors
- ticks persist in localStorage and survive a reload
- two "phones" sharing one fake GitHub repo merge their changes (newer item wins, deletes stick)
"""
import base64
import json
import pathlib
import threading
import http.server
import functools
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DOCS = ROOT / 'docs'
SHOTS = ROOT / 'tests' / 'shots'
SHOTS.mkdir(exist_ok=True)
REPO = {'content': None, 'sha': 0}  # the fake GitHub repo's data.json
TOKEN = 'github_pat_' + 'x' * 40


def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(DOCS))
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h)
    srv.RequestHandlerClass.log_message = lambda *a: None
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def fake_github(route):
    req = route.request
    if req.headers.get('authorization') != 'Bearer ' + TOKEN:
        return route.fulfill(status=401, body='{"message":"Bad credentials"}')
    if '/contents/data.json' not in req.url:
        return route.fulfill(status=200, body='{}')
    if req.method == 'GET':
        if REPO['content'] is None:
            return route.fulfill(status=404, body='{"message":"Not Found"}')
        b = base64.b64encode(REPO['content'].encode()).decode()
        return route.fulfill(status=200, body=json.dumps({'content': b, 'sha': str(REPO['sha'])}))
    body = json.loads(req.post_data)
    if REPO['content'] is not None and body.get('sha') != str(REPO['sha']):
        return route.fulfill(status=409, body='{"message":"conflict"}')
    REPO['content'] = base64.b64decode(body['content']).decode()
    REPO['sha'] += 1
    return route.fulfill(status=200, body='{"content":{}}')


def main():
    srv = serve()
    base = f'http://127.0.0.1:{srv.server_port}/'
    errors = []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
        # 1. layout at phone widths
        for w in (320, 360, 390, 430):
            ctx = b.new_context(viewport={'width': w, 'height': 844}, service_workers='block')
            pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
            for tab in ('plan', 'food', 'acts', 'check', 'info'):
                pg.goto(base + '#' + tab); pg.wait_for_timeout(250)
                sw = pg.evaluate('document.documentElement.scrollWidth')
                assert sw <= w, f'sideways scroll at {w}px on {tab}: {sw}'
                assert pg.evaluate('window.__booted'), 'app did not boot'
                if w == 390: pg.screenshot(path=str(SHOTS / f'{tab}-{w}.png'))
            ctx.close()
        print('layout ok at 320/360/390/430')

        # 2. local persistence
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
        pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto(base + '#check'); pg.wait_for_timeout(200)
        first = pg.locator('[data-chk]').first; cid = first.get_attribute('data-chk'); first.check()
        pg.reload(); pg.wait_for_timeout(200)
        assert pg.locator(f'[data-chk="{cid}"]').is_checked(), 'tick lost after reload'
        assert 'Only on this phone' in pg.inner_text('#sync')
        # tapping the row text (not the box) toggles it, and there's no Who button
        row = pg.locator('label.ci').nth(2); rid = row.locator('[data-chk]').get_attribute('data-chk')
        row.locator('.tx').click(); pg.wait_for_timeout(100)
        assert pg.locator(f'[data-chk="{rid}"]').is_checked(), 'row tap did not tick'
        assert pg.locator('.own').count() == 0, 'Who button still there'
        assert pg.inner_text('.tab[data-v=acts] .e') == '🏄'
        pg.click('#who-b'); assert pg.inner_text('.tab[data-v=acts] .e') == '🏄'
        ctx.close()
        print('local save ok')

        # 3. two phones, one repo
        def phone(who):
            c = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
            c.route('https://api.github.com/**', fake_github)
            pg = c.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
            pg.goto(base + '#info'); pg.wait_for_timeout(200)
            if who == 'b': pg.click('#who-b')
            pg.fill('#tok', TOKEN); pg.click('#toksave'); pg.wait_for_timeout(600)
            return c, pg
        ca, A = phone('a')
        cb, B = phone('b')
        # A ticks item 1 and adds a custom item; B ticks item 2 (both before syncing)
        A.goto(base + '#check'); B.goto(base + '#check'); A.wait_for_timeout(200)
        ids = A.eval_on_selector_all('[data-chk]', 'els=>els.map(e=>e.dataset.chk)')
        A.locator(f'[data-chk="{ids[0]}"]').check()
        A.fill('#addtext', 'Buy GoPro <b>x</b>'); A.click('#addbtn')
        B.locator(f'[data-chk="{ids[1]}"]').check()
        A.wait_for_timeout(3500); B.wait_for_timeout(3500)
        A.evaluate('document.getElementById("syncnow").click()'); A.wait_for_timeout(800)
        B.evaluate('document.getElementById("syncnow").click()'); B.wait_for_timeout(800)
        for name, pg in (('A', A), ('B', B)):
            assert pg.locator(f'[data-chk="{ids[0]}"]').is_checked(), f'{name} missing tick 1'
            assert pg.locator(f'[data-chk="{ids[1]}"]').is_checked(), f'{name} missing tick 2'
            assert pg.locator('#chklist').get_by_text('Buy GoPro <b>x</b>').count() == 1, f'{name} missing custom item (or not escaped)'
        # B deletes the custom item; A must lose it too
        B.locator('[data-delc]').first.click(); B.wait_for_timeout(3500)
        A.evaluate('document.getElementById("syncnow").click()'); A.wait_for_timeout(800)
        assert A.locator('[data-delc]').count() == 0, 'delete did not sync'
        # rename syncs
        B.click('#who-edit'); B.fill('#rename-in', 'Carla'); B.click('#rename-save'); B.wait_for_timeout(3500)
        A.evaluate('document.getElementById("syncnow").click()'); A.wait_for_timeout(800)
        assert 'Carla' in A.inner_text('#who-b'), 'name did not sync'
        assert '☁️' in A.inner_text('#sync'), A.inner_text('#sync')
        B.screenshot(path=str(SHOTS / 'her-check-390.png'))
        A.goto(base + '#info'); A.wait_for_timeout(200)
        A.locator('#synccard').screenshot(path=str(SHOTS / 'synccard.png'))
        print('two-phone sync ok · repo sha', REPO['sha'])

        # 4. bad saved data can't crash it
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
        pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto(base); pg.evaluate('localStorage.setItem("isla_v1", JSON.stringify({check:[1,2],ticks:{x:"bad"},names:5}))')
        pg.reload(); pg.wait_for_timeout(300)
        assert pg.evaluate('window.__booted'); ctx.close()
        print('corrupt data ok')
        b.close()
    assert not errors, errors
    print('ALL PASS')


if __name__ == '__main__':
    main()
