// Isla Habibi service worker · version f617a5bcf2aa
const VERSION = "f617a5bcf2aa";
const CACHE = "isla-" + VERSION;
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(["./", "index.html"].map(u =>
    fetch(u, { cache: "reload" }).then(r => r.ok && c.put(u, r))))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;           // GitHub API, maps, links: straight to network
  if (/\/icons\/|manifest\.webmanifest|sw\.js/.test(url.pathname)) return;    // never serve icons/manifest from cache
  if (req.mode === "navigate") {
    // the saved page opens instantly; the fresh one is stored for next time
    e.respondWith(caches.open(CACHE).then(c => c.match("index.html").then(hit => {
      const fresh = fetch("index.html", { cache: "no-store" }).then(r => { if (r.ok) c.put("index.html", r.clone()); return r; });
      if (hit) { e.waitUntil(fresh.catch(() => {})); return hit; }
      return fresh.catch(() => c.match("./"));
    })));
    return;
  }
  e.respondWith(caches.open(CACHE).then(c => c.match(req).then(hit => {
    const fresh = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; });
    if (hit) { e.waitUntil(fresh.catch(() => {})); return hit; }
    return fresh;
  })));
});
