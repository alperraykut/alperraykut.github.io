/* Çevrimdışı önbellek: sayfa ve kütüphaneler telefonda kalır; harita parçaları bakıldıkça saklanır. */
const V = "gezi-v2";
const LIB = /^(https:\/\/www\.gstatic\.com\/firebasejs\/|https:\/\/cdn\.jsdelivr\.net\/npm\/|https:\/\/tiles\.openfreemap\.org\/(styles|fonts|sprites)\/)/;
const TILE = /^https:\/\/(tiles\.openfreemap\.org|tile\.openstreetmap\.org|upload\.wikimedia\.org|en\.wikipedia\.org\/api\/rest_v1\/page\/summary)\//;
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => c.addAll(["./", "./manifest.webmanifest"]).catch(() => {}))); });
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== V && k !== V + "-tiles") await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = r.url;
  if (r.mode === "navigate" || u.endsWith("/") || u.endsWith("/index.html")) {   // önce internet, yoksa kayıtlı sayfa
    e.respondWith(fetch(r).then(res => { const c = res.clone(); caches.open(V).then(x => x.put("./", c)); return res; })
      .catch(() => caches.match("./")));
    return;
  }
  if (LIB.test(u)) { e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); return res; }))); return; }
  if (TILE.test(u)) { e.respondWith(caches.open(V + "-tiles").then(c => c.match(r).then(hit => {
      const net = fetch(r).then(res => { if (res.ok || res.type === "opaque") c.put(r, res.clone()); return res; }).catch(() => hit);
      return hit || net; }))); return; }
});
