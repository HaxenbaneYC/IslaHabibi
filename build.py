"""Build Isla Habibi: concatenate src/ into one page, then write the installable copy into docs/.

Edit src/, never docs/index.html. Run: python3 build.py
"""
import hashlib
import json
import pathlib

ROOT = pathlib.Path(__file__).parent
SRC, DOCS = ROOT / 'src', ROOT / 'docs'
NAME = 'Isla Habibi'
HELLO_ON = True       # Youssef gave his last corrections on 24 Dec 2026; False hides the video again (only the "&test" address plays it)
BG = '#0e7c6b'


def read(name):
    return (SRC / name).read_text(encoding='utf-8')


def icon_hash():
    h = hashlib.sha1()
    for p in sorted((DOCS / 'icons').glob('*.png')):
        h.update(p.read_bytes())
    return h.hexdigest()[:10]


def logo_uri():
    """Header logo: the pixel master at 3x (nearest), inlined so it shows offline too."""
    import base64, io
    from PIL import Image
    src = Image.open(ROOT / 'art' / 'icon-pixel.png').convert('RGB')
    buf = io.BytesIO()
    src.resize((src.width * 3, src.height * 3), Image.NEAREST).save(buf, 'PNG', optimize=True)
    return 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()


def tiny_uri():
    """The opening's first picture at 36x64, inside the page: never an empty screen while the real one loads."""
    import base64, io
    from PIL import Image, ImageFilter
    src = Image.open(DOCS / 'intro' / 'dubai-flight-first.webp').convert('RGB')
    buf = io.BytesIO()
    src.resize((36, round(36 * src.height / src.width)), Image.LANCZOS).filter(ImageFilter.GaussianBlur(.6)).save(buf, 'WEBP', quality=45, method=6)
    return 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode()


HEAD = '''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="{bg}">
<link rel="apple-touch-icon" sizes="180x180" href="icons/apple-touch-icon.png?v={ih}">
<link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png?v={ih}">
<link rel="manifest" href="manifest.webmanifest?v={ih}">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="{name}">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="robots" content="noindex">
<meta name="referrer" content="strict-origin">
<title>{name} 🏝️</title>
<style>
:root{{--tiny:url({tiny})}}
{css}
#boot-fail{{display:none;position:fixed;inset:0;z-index:99;background:#111413;color:#ecebe6;padding:calc(env(safe-area-inset-top) + 40px) 24px;font:16px/1.5 system-ui,sans-serif}}
#boot-fail button{{margin-top:16px;min-height:48px;padding:0 20px;border-radius:12px;border:0;background:#4fc4ae;color:#111;font-weight:700;font-size:16px}}
</style>
<script>
// The Home Screen icon must keep the gift link's address (key, her side, sync). Should an iPhone ever drop it, the cookie brings it back: cookies move into a new icon, saved data does not
try{{var q=location.search,A=navigator.standalone===true;if(/[?&]gift=/.test(q)){{if(!A)document.cookie='isla='+encodeURIComponent(q)+';max-age=31536000;path='+location.pathname+';SameSite=Lax;Secure'}}
 else if(A){{var k=/(?:^|; )isla=([^;]+)/.exec(document.cookie);if(k)history.replaceState(null,'',location.pathname+decodeURIComponent(k[1])+location.hash)}}}}catch(e){{}}
if(navigator.standalone)document.documentElement.classList.add('alone');      // opened from an iPhone's Home Screen: see style.css
// first visit: show the opening's picture from the very first moment, and ask for the sharp one right away
try{{if((!location.hash||navigator.standalone)&&(JSON.parse(localStorage.getItem('isla_v1_prefs')||'{{}}')||{{}}).introSeen!==3){{document.documentElement.classList.add('opening');
 var l=document.createElement('link');l.rel='preload';l.as='image';l.href='intro/dubai-flight-first.webp';document.head.appendChild(l)}}}}catch(e){{}}
</script>
</head>
<body>
<div id="boot-fail"><b>The app didn’t start.</b><div id="boot-err" style="opacity:.7;margin-top:8px;font-size:13px"></div>
<button id="boot-reload">Reload the app</button><div style="opacity:.6;margin-top:12px;font-size:13px">Your ticks and settings stay safe.</div></div>
<script>
// watchdog: if the app hasn't started in 6 s, offer a clean reload (never touches localStorage)
window.__booted=false;window.__bootErr='';
window.addEventListener('error',function(e){{window.__bootErr=String(e.message||e)}});
setTimeout(function(){{if(window.__booted)return;document.getElementById('boot-err').textContent=window.__bootErr;document.getElementById('boot-fail').style.display='block'}},6000);
document.getElementById('boot-reload').addEventListener('click',function(){{var p=[];
 if(navigator.serviceWorker)p.push(navigator.serviceWorker.getRegistrations().then(function(r){{return Promise.all(r.map(function(x){{return x.unregister()}}))}}));
 if(window.caches)p.push(caches.keys().then(function(k){{return Promise.all(k.map(function(x){{return caches.delete(x)}}))}}));
 Promise.all(p).catch(function(){{}}).then(function(){{location.reload()}})}});
</script>
'''

TAIL = '''
<script>
(function(){{
{app}
{sync}
{song}
{home}
{intro}
window.__booted=true;
}})();
</script>
<script>
if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {{
  var swc = navigator.serviceWorker, had = !!swc.controller, waiting = false;
  function busy() {{ var a = document.activeElement; return a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.tagName === "SELECT"); }}
  swc.addEventListener("controllerchange", function () {{
    if (!had) {{ had = true; return; }}
    if (busy()) {{ waiting = true; return; }}   // don't lose typing: reload when the app is next left
    location.reload();
  }});
  document.addEventListener("visibilitychange", function () {{ if (document.hidden && waiting) location.reload(); }});
  window.addEventListener("load", function () {{
    swc.register("sw.js", {{ updateViaCache: "none" }}).then(function (reg) {{
      document.addEventListener("visibilitychange", function () {{ if (!document.hidden) reg.update().catch(function(){{}}); }});
    }}).catch(function () {{}});
  }});
}}
</script>
</body>
</html>
'''

SW = '''// {name} service worker · version {ver}
const VERSION = "{ver}";
const CACHE = "isla-" + VERSION;
const ART = "isla-art";                                                        // map and landing pictures: kept across versions, so the boat has them
const ART_FIRST = ["map/map.json", "map/life.json", "map/him.webp", "map/her.webp", "map/him-blink.webp", "map/her-blink.webp", "map/plane.webp", "intro/dubai-flight-first.webp", "intro/fan.webp", "intro/fan.wav", "intro/landing-last.webp"];
self.addEventListener("install", e => {{
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(["./", "index.html"].map(u =>
    fetch(u, {{ cache: "reload" }}).then(r => r.ok && c.put(u, r)))))
    .then(() => caches.open(ART)).then(c => Promise.all(ART_FIRST.map(u =>
      fetch(u, {{ cache: "reload" }}).then(r => r.ok && c.put(u, r)).catch(() => {{}})))).then(() => self.skipWaiting()));
}});
self.addEventListener("activate", e => {{
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== ART).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
}});
self.addEventListener("fetch", e => {{
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;           // GitHub API, maps, links: straight to network
  if (/\\/icons\\/|manifest\\.webmanifest|sw\\.js|\\.mp4$/.test(url.pathname)) return;    // icons/manifest/film: straight to network (video needs range requests)
  if (req.mode === "navigate") {{
    // the saved page opens instantly; the fresh one is stored for next time
    e.respondWith(caches.open(CACHE).then(c => c.match("index.html").then(hit => {{
      const fresh = fetch("index.html", {{ cache: "no-store" }}).then(r => {{ if (r.ok) c.put("index.html", r.clone()); return r; }});
      if (hit) {{ e.waitUntil(fresh.catch(() => {{}})); return hit; }}
      return fresh.catch(() => c.match("./"));
    }})));
    return;
  }}
  const art = /\\/(map|intro)\\//.test(url.pathname);
  e.respondWith(caches.open(art ? ART : CACHE).then(c => c.match(req).then(hit => {{
    const fresh = fetch(req).then(r => {{ if (r.ok) c.put(req, r.clone()); return r; }});
    if (hit) {{ e.waitUntil(fresh.catch(() => {{}})); return hit; }}
    return fresh;
  }})));
}});
'''


def hello_id():
    """Youssef's video before everything: its fingerprint, or nothing while there is no video."""
    f = DOCS / 'intro' / 'hello.bin'
    return hashlib.sha1(f.read_bytes()).hexdigest()[:8] if f.exists() else ''


def main():
    ih = icon_hash()
    css, body, app, sync, intro = read('style.css'), read('body.html'), read('travel.js') + '\n' + read('app.js'), read('sync.js'), read('intro.js').replace('__HELLO__', hello_id()).replace('__HELLO_ON__', str(HELLO_ON).lower())
    home = read('home.js').replace('__MAPS__', json.dumps({n: {k: m[k] for k in ('src', 'w', 'h', 'merc')} for n, m in json.loads((DOCS / 'map' / 'map.json').read_text())['maps'].items()}, separators=(',', ':')))
    body = body.replace('__LOGO__', logo_uri())
    page = HEAD.format(bg=BG, ih=ih, name=NAME, css=css, tiny=tiny_uri()) + body + TAIL.format(app=app, sync=sync, song=read('song.js').replace('__BUILD__', hashlib.sha1((read('song.js') + read('intro.js')).encode()).hexdigest()[:5]), home=home, intro=intro)
    (DOCS / 'index.html').write_text(page, encoding='utf-8')
    ver = hashlib.sha1(page.encode()).hexdigest()[:12]
    (DOCS / 'sw.js').write_text(SW.format(name=NAME, ver=ver), encoding='utf-8')
    manifest = {
        'id': './', 'name': NAME, 'short_name': NAME, 'start_url': './', 'scope': './',
        'display': 'standalone', 'orientation': 'portrait', 'background_color': BG, 'theme_color': BG,
        'icons': [
            {'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'any'},
            {'src': 'icons/icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any'},
            {'src': 'icons/icon-maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'},
        ],
    }
    (DOCS / 'manifest.webmanifest').write_text(json.dumps(manifest, indent=1), encoding='utf-8')
    (DOCS / '.nojekyll').write_text('')
    print(f'built docs/index.html ({len(page):,} bytes) · sw {ver} · icons {ih}')


if __name__ == '__main__':
    main()
