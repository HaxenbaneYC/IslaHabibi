// Isla Habibi service worker · version 5295700cc60d
const VERSION = "5295700cc60d";
const CACHE = "isla-" + VERSION;
const ART = "isla-art";                                                        // map and landing pictures: kept across versions, so the boat has them
const ART_FIRST = ["map/map.json", "map/life.json", "map/him.webp", "map/her.webp", "map/him-blink.webp", "map/her-blink.webp", "map/plane.webp", "intro/dubai-flight-first.webp", "intro/fan.webp", "intro/fan.wav", "intro/landing-last.webp"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(["./", "index.html"].map(u =>
    fetch(u, { cache: "reload" }).then(r => r.ok && c.put(u, r)))))
    .then(() => caches.open(ART)).then(c => Promise.all(ART_FIRST.map(u =>
      fetch(u, { cache: "reload" }).then(r => r.ok && c.put(u, r)).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== ART).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;           // GitHub API, maps, links: straight to network
  if (/\/icons\/|manifest\.webmanifest|sw\.js|\.mp4$/.test(url.pathname)) return;    // icons/manifest/film: straight to network (video needs range requests)
  if (req.mode === "navigate") {
    // the saved page opens instantly; the fresh one is stored for next time
    e.respondWith(caches.open(CACHE).then(c => c.match("index.html").then(hit => {
      const fresh = fetch("index.html", { cache: "no-store" }).then(r => { if (r.ok) c.put("index.html", r.clone()); return r; });
      if (hit) { e.waitUntil(fresh.catch(() => {})); return hit; }
      return fresh.catch(() => c.match("./"));
    })));
    return;
  }
  const art = /\/(map|intro)\//.test(url.pathname);
  e.respondWith(caches.open(art ? ART : CACHE).then(c => c.match(req).then(hit => {
    const fresh = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; });
    if (hit) { e.waitUntil(fresh.catch(() => {})); return hit; }
    return fresh;
  })));
});
