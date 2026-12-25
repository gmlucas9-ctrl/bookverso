// BOOKVERSO PWA — cache offline dos arquivos do app
// v3: menu, login com Google (Firebase) e comunidade.
const CACHE = "bookverso-v14";
const FILES = ["./", "index.html", "styles.css", "app.js",
  "auth-community.js", "firebase-config.js", "manifest.json",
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
  // Só guarda em cache arquivos do próprio app. Chamadas ao
  // Firebase/Google (login e comunidade) vão sempre à rede.
  if (new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
});
