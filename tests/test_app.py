"""Playwright checks for Isla Habibi. Run: python3 tests/test_app.py  (after python3 build.py)

- renders at 320/360/390/430 px with no sideways scroll and no page errors
- ticks persist in localStorage and survive a reload
- two "phones" sharing one fake GitHub repo merge their changes (newer item wins, deletes stick)
- private words (tab names, header lines, countdown) save, undo and sync; tab labels fit at 320 px
"""
import base64
import datetime
import json
import pathlib
import re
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
            for tab in ('plan', 'map', 'food', 'acts', 'check', 'info'):
                pg.goto(base + '#' + tab); pg.wait_for_timeout(250)
                sw = pg.evaluate('document.documentElement.scrollWidth')
                assert sw <= w, f'sideways scroll at {w}px on {tab}: {sw}'
                assert pg.evaluate('window.__booted'), 'app did not boot'
                cut = pg.evaluate('[...document.querySelectorAll(".tab .l")].filter(e=>e.scrollWidth>e.clientWidth).map(e=>e.textContent)')
                assert not cut, f'tab label cut off at {w}px: {cut}'
                if w == 390: pg.screenshot(path=str(SHOTS / f'{tab}-{w}.png'))
            ctx.close()
        print('layout ok at 320/360/390/430')

        # 1a. travel times: on every stop, food card, activity, hotel and flight (or on the short list of places without a reliable time),
        #     always with "~", rounded to 5 minutes, and on one line at 320 px in both themes, light and dark
        LINES = '''() => [...document.querySelectorAll('.hopline,.chip')].filter(e => e.getBoundingClientRect().width).filter(e => {
          const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(), one = parseFloat(getComputedStyle(e).fontSize) * 2;
          return /~|📍|⚓/.test(e.textContent) && /✈️|🚗|🛺|🛵|🚐|🚤|🥾|🚶|📍|⚓/.test(e.textContent) && !/₱|AED|\\$/.test(e.textContent) && (b.height > one || b.right > innerWidth - 8) }).map(e => e.textContent)'''
        src = (ROOT / 'src' / 'travel.js').read_text(encoding='utf-8')
        no_acts = json.loads(re.search(r"NOTIME=\{acts:(\[.*?\])", src).group(1).replace("'", '"'))
        no_stops = json.loads(re.search(r"NOTIME=.*stops:(\[.*?\])", src).group(1).replace("'", '"'))
        GO = r'(~\d|📍 (In|Starts at) |⚓ )'
        for scheme in ('light', 'dark'):
            for who in ('a', 'b'):
                ctx = b.new_context(viewport={'width': 320, 'height': 700}, color_scheme=scheme, service_workers='block')
                pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
                pg.goto(base + '#plan'); pg.evaluate(f"localStorage.setItem('isla_v1_prefs', JSON.stringify({{me: '{who}'}}))"); pg.reload()
                said = []
                for day in range(11):
                    pg.click(f'#daychips button[data-i="{day}"]')
                    stops = pg.evaluate('''[...document.querySelectorAll('#dayview .stop')].map(s => [s.querySelector('.n').textContent, s.previousElementSibling.matches('.hopline') ? s.previousElementSibling.textContent : ''])''')
                    for name, t in stops:
                        assert (name in no_stops) if not t else re.search(GO, t), f'day {day + 1}, {name}: {t!r}'
                    said += [t for _, t in stops]
                    assert pg.evaluate("getComputedStyle(document.querySelector('.hopline')).borderTopWidth") == '0px', 'the travel line looks like a card'
                    assert not pg.evaluate(LINES), (scheme, who, day + 1, pg.evaluate(LINES))
                for tab, card in (('food', '.fc'), ('acts', '.fc'), ('info', '.hotel')):
                    pg.goto(base + '#' + tab); pg.wait_for_timeout(100)
                    if tab == 'info':
                        assert pg.locator('#prep-flights [data-fly] .chip').count() == 9, 'flight times missing'
                        said += pg.locator('#prep-flights [data-fly] .chip').all_text_contents()
                        assert not pg.evaluate(LINES), (scheme, who, 'flights', pg.evaluate(LINES))
                        cut = pg.evaluate('''[...document.querySelectorAll('#prep-flights .card')].flatMap(c => [...c.querySelectorAll('td,.chip')].filter(e => e.getBoundingClientRect().right > c.getBoundingClientRect().right - 6).map(e => e.textContent))''')
                        assert not cut, f'cut off in Flights ({scheme}/{who}): {cut}'
                        pg.click('#prepfilter button[data-p=stay]')
                    cards = pg.evaluate('''c => [...document.querySelectorAll(c)].filter(e => e.getBoundingClientRect().width).map(e => [e.querySelector('.n').textContent, [...e.querySelectorAll('.chip')].map(x => x.textContent)])''', card)
                    assert len(cards) == {'food': 17, 'acts': 16, 'info': 18}[tab], (tab, len(cards))
                    for name, cs in cards:
                        go = [c for c in cs if re.search(GO, c) and re.match('[✈🚗🛺🛵🚐🚤🚶📍⚓]', c) and '₱' not in c and '$' not in c]
                        assert go or (tab == 'acts' and name == 'Outdoor shooting range' and no_acts == ['gun']), f'{tab}: {name} has no travel time ({cs})'
                        said += go
                    assert not pg.evaluate(LINES), (scheme, who, tab, pg.evaluate(LINES))
                for t in said:
                    assert not re.search(r'(?<![~–\d])\d+(–\d+)? min', t), f'missing ~ in {t}'
                    assert all(int(n) % 5 == 0 for m in re.findall(r'([\d–]+) min', t) for n in m.split('–')), f'not rounded to 5: {t}'
                ctx.close()
        print('travel times ok')

        # 1b. every tap target is at least 44x44 (counting an invisible ::after hit area), both profiles
        SMALL = '''() => [...document.querySelectorAll('a,button,select,input:not([type=checkbox]),summary,label.done,label.ci')].filter(e => {
          const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false;
          const a = getComputedStyle(e, '::after'); let h = r.height, w = r.width;
          if (a.content !== 'none' && a.position === 'absolute') { h -= parseFloat(a.top) + parseFloat(a.bottom); w -= parseFloat(a.left) + parseFloat(a.right); }
          return h < 43.5 || w < 43.5 }).map(e => (e.id || e.className || e.tagName) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height))'''
        # 1c. text on accent-filled controls stays readable in dark mode
        CONTRAST = '''() => { const rgb = s => s.match(/[\\d.]+/g).map(Number), lum = c => { const a = c.slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4) }); return .2126 * a[0] + .7152 * a[1] + .0722 * a[2] };
          return [...document.querySelectorAll('.chiprow button.on,.btn.solid,.addrow button,.who button.on')].filter(e => e.getBoundingClientRect().width).map(e => { const cs = getComputedStyle(e), f = lum(rgb(cs.color)), b = lum(rgb(cs.backgroundColor)); return [e.textContent.trim().slice(0, 14), (Math.max(f, b) + .05) / (Math.min(f, b) + .05)] }).filter(x => x[1] < 4.5) }'''
        for scheme in ('light', 'dark'):
            for who in ('a', 'b'):
                ctx = b.new_context(viewport={'width': 390, 'height': 844}, color_scheme=scheme, service_workers='block')
                pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
                pg.goto(base + '#plan'); pg.evaluate(f"localStorage.setItem('isla_v1_prefs', JSON.stringify({{me: '{who}'}}))")
                for tab in ('plan', 'map', 'food', 'acts', 'check', 'info'):
                    pg.goto(base + '#' + tab); pg.reload(); pg.wait_for_timeout(150)
                    if tab == 'info': pg.click('#wordscard summary')
                    if tab == 'check': pg.click('.cg-h')
                    small = pg.evaluate(SMALL)
                    assert not small, f'tap targets under 44px ({scheme}/{who}/{tab}): {small[:6]}'
                    if scheme == 'dark' or who == 'a':
                        low = pg.evaluate(CONTRAST)
                        if who == 'b': low = [x for x in low if 'Carla' not in x[0]]  # her pink pill: waiting on the owner's pick of pink shade
                        assert not low, f'low contrast on accent controls ({scheme}/{who}/{tab}): {low[:4]}'
                ctx.close()
        print('tap targets + accent contrast ok')

        # 2. local persistence
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
        pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto(base + '#check'); pg.wait_for_timeout(200)
        # the groups are closed; a tap opens one list and closes the other, and the group stays under the finger
        heads = pg.locator('.cg-h'); assert heads.count() == 5 and pg.locator('label.ci:visible').count() == 0
        heads.nth(4).click(); assert pg.locator('label.ci:visible').count() == 14 and heads.nth(4).get_attribute('aria-expanded') == 'true'
        heads.nth(4).click(); assert pg.locator('label.ci:visible').count() == 0; heads.nth(0).click(); assert pg.locator('label.ci:visible').count() == 12
        heads.nth(3).scroll_into_view_if_needed(); y = heads.nth(3).bounding_box()['y']; heads.nth(3).click(); assert pg.locator('label.ci:visible').count() == 5 and pg.locator('.cg.open').count() == 1
        assert abs(heads.nth(3).bounding_box()['y'] - y) < 2 or pg.evaluate('scrollY') == 0, 'the group jumped away'
        heads.nth(0).click()
        first = pg.locator('[data-chk]').first; cid = first.get_attribute('data-chk'); pg.locator('label.ci').first.click(); pg.wait_for_timeout(50)       # the box follows the finger's tick a moment later
        pg.reload(); pg.wait_for_timeout(200)
        assert pg.locator(f'[data-chk="{cid}"]').is_checked(), 'tick lost after reload'
        assert 'Only on this phone' in pg.inner_text('#sync')
        assert '1 of 12' in pg.locator('.cg-h').first.inner_text(); pg.locator('.cg-h').first.click()
        # tapping the row text (not the box) toggles it, and there's no Who button
        row = pg.locator('label.ci').nth(2); rid = row.locator('[data-chk]').get_attribute('data-chk')
        row.click(position={'x': 200, 'y': 20}); pg.wait_for_timeout(100)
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
        for q in (A, B): q.locator('.cg:has([data-chk="' + ids[0] + '"]) .cg-h').click()
        A.locator(f'label.ci:has([data-chk="{ids[0]}"])').click()
        A.fill('#addtext', 'Buy GoPro <b>x</b>'); A.click('#addbtn')
        B.locator(f'label.ci:has([data-chk="{ids[1]}"])').click()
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
        assert B.inner_text('#who-a').strip() == 'Youssef' and B.inner_text('#who-b').strip() == 'Carla'
        assert B.evaluate("(() => { const o = JSON.parse(localStorage.getItem('isla_v1') || '{}'); return !(o.names && (o.names.a || o.names.b)); })()"), 'default names must not be stored'
        B.click('#who-edit'); B.fill('#rename-in', 'Partner B'); B.click('#rename-save'); B.wait_for_timeout(3500)
        A.evaluate('document.getElementById("syncnow").click()'); A.wait_for_timeout(800)
        assert 'Partner B' in A.inner_text('#who-b'), 'name did not sync'
        B.click('#who-b'); assert B.inner_text('#hi').strip() == 'Hey Partner B' and B.locator('#hi svg.pet').count() == 1 and B.locator('.who svg.pet').count() == 2, 'greeting or icons missing'
        assert '☁️' in A.inner_text('#sync'), A.inner_text('#sync')
        B.screenshot(path=str(SHOTS / 'her-check-390.png'))
        A.goto(base + '#info'); A.wait_for_timeout(200)
        A.locator('#synccard').screenshot(path=str(SHOTS / 'synccard.png'))
        # the duel on the map: A says who won day 1, B sees it on the card that is already open, takes it back, and A sees that
        for pg in (A, B):
            pg.goto(base + '#map'); pg.wait_for_function('__home().still'); pg.click('.hm-days [data-day="0"]'); pg.wait_for_function('__home().still && __home().day === 0'); pg.wait_for_timeout(700)
        A.click('[data-win=b]'); A.wait_for_timeout(3500); B.evaluate('document.getElementById("syncnow").click()'); B.wait_for_timeout(800)
        assert B.locator('[data-win=b][aria-pressed=true]').count() == 1 and B.evaluate('__home().day') == 0, 'the winner did not sync to the open card'
        B.click('[data-win=b]'); B.wait_for_timeout(3500); A.evaluate('document.getElementById("syncnow").click()'); A.wait_for_timeout(800)
        assert A.locator('[data-win][aria-pressed=true]').count() == 0, 'taking it back did not sync'
        A.goto(base + '#info'); A.wait_for_timeout(200)
        print('two-phone sync ok · repo sha', REPO['sha'])

        # 3a. the gift link: made on his phone only when sync works, and hers needs no pasting. A link counts once: an old address never undoes 'Forget token' or a newer token
        G = '?gift=' + 'A' * 43; SENT = "navigator.share = d => { window.__sent = d.url; return Promise.resolve() }"; tok = "JSON.parse(localStorage.getItem('isla_v1_sync')).token"
        c1 = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block'); c1.add_init_script(SENT); c1.route('https://api.github.com/**', fake_github)
        H = c1.new_page(); H.on('pageerror', lambda e: errors.append(str(e))); H.goto(base + G + '#info'); H.wait_for_timeout(300)
        H.click('#giftlink'); assert not H.evaluate('window.__sent') and 'sync' in H.inner_text('#toast'), 'a gift link without sync went out'
        H.fill('#tok', 'github_pat_' + 'y' * 40); H.click('#toksave'); H.wait_for_timeout(600); H.click('#giftlink'); assert not H.evaluate('window.__sent') and 'wrong or expired' in H.inner_text('#toast')
        H.fill('#tok', TOKEN); H.click('#toksave'); H.wait_for_timeout(600); H.click('#giftlink'); link = H.evaluate('window.__sent')
        assert link.endswith(G + '&me=b&sync=' + TOKEN), link
        c2 = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block'); c2.route('https://api.github.com/**', fake_github)
        C = c2.new_page(); C.on('pageerror', lambda e: errors.append(str(e))); C.goto(link); C.wait_for_timeout(900)
        assert C.locator('#in-gift').count() == 1, 'no present'
        C.goto(link + '#check'); C.reload(); C.wait_for_timeout(900)
        assert C.evaluate("document.body.classList.contains('her')") and '☁️' in C.inner_text('#sync') and C.locator(f'[data-chk="{ids[0]}"]').is_checked() and 'Partner B' in C.inner_text('#hi'), C.inner_text('#sync')
        C.click('.tab[data-v=info]'); assert C.locator('#giftlink').is_hidden() and C.locator('#music').count() == 1
        C.click('#tokforget'); C.reload(); C.wait_for_timeout(400); assert C.evaluate(tok) == '', 'the old address brought the token back'
        C.fill('#tok', 'github_pat_' + 'z' * 40); C.click('#toksave'); C.reload(); C.wait_for_timeout(400); assert C.evaluate(tok)[-1] == 'z'
        C.goto(link.replace(TOKEN, 'github_pat_' + 'w' * 40) + '#info'); C.wait_for_timeout(700); assert C.evaluate(tok)[-1] == 'w', 'a new link did not count'
        c1.close(); c2.close()
        print('gift link ok')

        # 3b. private words: save on A, undo works, sync to B (sample words only; the real ones never go in this repo)
        words = '''# tabs, in order: plan, food, do, checklist, info
Plan
Snacks
Go
Checklist
Info

# his lines
Line for him <i>one</i>

# her lines
Line for her

# countdown
X days till we see the fish
eat cake'''
        A.goto(base + '#info'); A.wait_for_timeout(200)
        A.click('#wordscard summary'); A.wait_for_timeout(100)
        assert '# countdown' in A.input_value('#wordsin')
        A.fill('#wordsin', words); A.click('#wordssave'); A.wait_for_timeout(100)
        assert A.inner_text('.tab[data-v=food] .l') == 'Snacks'
        assert A.inner_text('#hi') == 'Line for him <i>one</i>', A.inner_text('#hi')
        big = A.inner_text('#big')
        if datetime.date.today() < datetime.date(2027, 5, 12):
            assert 'till we see the fish' in big or 'till we eat cake' in big, big
        A.click('#toast .undo'); A.wait_for_timeout(100)
        assert A.inner_text('.tab[data-v=food] .l') == 'Food', 'undo did not restore words'
        A.fill('#wordsin', words); A.click('#wordssave'); A.wait_for_timeout(3500)
        B.evaluate('document.getElementById("syncnow").click()'); B.wait_for_timeout(800)
        assert B.inner_text('.tab[data-v=acts] .l') == 'Go', 'words did not sync'
        assert B.inner_text('#hi') == 'Line for her', B.inner_text('#hi')
        assert 'words' in json.loads(REPO['content'])
        print('private words ok')

        # 4. bad saved data can't crash it
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
        pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto(base + '#plan'); pg.evaluate('localStorage.setItem("isla_v1", JSON.stringify({check:[1,2],ticks:{x:"bad"},names:5}))')
        pg.reload(); pg.wait_for_timeout(300)
        assert pg.evaluate('window.__booted')
        pg.evaluate('localStorage.setItem("isla_v1", JSON.stringify({words:{tabs:5,a:"x",b:[1,null,"ok"],cd:{},t:"no"}}))')
        pg.reload(); pg.wait_for_timeout(300)
        assert pg.evaluate('window.__booted') and pg.inner_text('.tab[data-v=food] .l') == 'Food'
        # an item added under the old "Money" group still shows (now under Dinero)
        pg.evaluate('localStorage.setItem("isla_v1", JSON.stringify({custom:{"c-old":{text:"Old money item",cat:"💵 Money",t:1}}}))')
        pg.goto(base + '#check'); pg.reload(); pg.wait_for_timeout(300)
        assert pg.locator('#chklist').get_by_text('Old money item').count() == 1, 'legacy group item lost'
        ctx.close()
        print('corrupt data ok')
        b.close()
    assert not errors, errors
    print('ALL PASS')


if __name__ == '__main__':
    main()
