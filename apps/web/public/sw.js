/* Nudge offline. Static lessons and assets only.
   Never cache API, account or admin responses: those carry identity,
   consent and tutor answers, and must always come from the network. */
const VERSION = "nudge-v1";
const PAGES = `${VERSION}-pages`;
const ASSETS = `${VERSION}-assets`;
const NEVER = ["/api/", "/admin", "/account"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(PAGES)
      .then((cache) => cache.addAll(["/", "/offline"]))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (NEVER.some((p) => url.pathname.startsWith(p))) return; // network only

  // Hashed build assets and bench pictures: cache-first, they never change.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/bench/")) {
    event.respondWith(
      caches.open(ASSETS).then(async (cache) => {
        const hit = await cache.match(request);
        if (hit) return hit;
        const fresh = await fetch(request);
        if (fresh.ok) cache.put(request, fresh.clone());
        return fresh;
      }),
    );
    return;
  }

  // Pages: network-first so updates land, cache as the offline copy.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((fresh) => {
          if (fresh.ok) {
            const copy = fresh.clone();
            caches.open(PAGES).then((cache) => cache.put(request, copy));
          }
          return fresh;
        })
        .catch(async () => (await caches.match(request)) || caches.match("/offline")),
    );
  }
});
