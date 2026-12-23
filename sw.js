// Cache-first app shell; bump VERSION when you change any file.
const VERSION = "ledger-v7";
const SHELL = ["./", "index.html", "styles.css", "data.js", "app.js", "cloud.js", "firebase-config.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const host = new URL(e.request.url).hostname, font = host === "fonts.googleapis.com" || host === "fonts.gstatic.com";
  if (e.request.method !== "GET" || (!font && new URL(e.request.url).origin !== location.origin)) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: !font }).then(hit => hit || fetch(e.request).then(res => {
    const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return res;
  }).catch(() => font ? Response.error() : caches.match("index.html"))));
});
