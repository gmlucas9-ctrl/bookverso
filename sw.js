// BOOKVERSO PWA — cache offline dos arquivos do app
const CACHE = "bookverso-v2";
const FILES = ["./", "index.html", "styles.css", "app.js", "manifest.json",
  "icon.jpg", "icon-192.png", "icon-512.png", "data/books.json"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
});
