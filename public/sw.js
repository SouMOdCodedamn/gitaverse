// GītāVerse offline support.
// Pages and data are cached as they are visited, and the reader's core files are cached
// on install, so the Gītā keeps working without a connection. Bump VERSION when
// public/data changes so visitors fetch fresh copies.
const VERSION = "gitaverse-v10";
const BASE = new URL(self.registration.scope).pathname.replace(/\/$/, "");
// scripts/postbuild-sw.mjs fills ASSETS with the built JavaScript and CSS, so every view works offline.
const ASSETS = [];
const CORE = ["/", "/cosmos/", "/ask/", "/search/", "/bookmarks/", "/data/bg/index.json", "/data/bg/graph.json", "/icon-192.png", "/iskcon-vadodara.png", "/gitaverse-mark.png", ...ASSETS].map((p) => BASE + p);

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return; // AI requests etc. go straight to the network

  // Pages: network first so updates show, cache as fallback when offline.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match(BASE + "/"))),
    );
    return;
  }

  // Data, scripts, styles, icons: cache first, then network.
  event.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
