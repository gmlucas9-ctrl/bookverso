const scope = self.registration.scope;
const prefix = "bookverso:" + new URL(scope).pathname + ":";
const cacheName=prefix+"96dfe95cb052";
const files=[
  "app.js",
  "assets/brand.svg",
  "assets/covers/arqueiro.webp",
  "assets/covers/casmurro.webp",
  "assets/covers/conde.webp",
  "assets/covers/dante.webp",
  "assets/covers/gigantes.webp",
  "assets/covers/isis.webp",
  "assets/covers/lendas.webp",
  "assets/covers/maconaria.webp",
  "assets/covers/moby.webp",
  "assets/covers/obras.webp",
  "assets/covers/orgulho.webp",
  "assets/covers/sherlock.webp",
  "assets/firebase.js",
  "assets/firebase.js.LEGAL.txt",
  "assets/icon-192.png",
  "assets/icon-512.png",
  "assets/icons.svg",
  "assets/lago.webp",
  "assets/lora-license.txt",
  "assets/lora.woff2",
  "assets/lucide-license.txt",
  "assets/manrope-license.txt",
  "assets/manrope.woff2",
  "catalog.js",
  "cloud.js",
  "firebase-config.js",
  "forms.js",
  "index.html",
  "manifest.json",
  "model.js",
  "styles.css",
  "ui.js"
];
const assets=new Set(files.map(path=>new URL(path,scope).href));
self.addEventListener("install",event=>{
 event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll([...assets].map(url=>new Request(url,{cache:"reload"})))));
});
self.addEventListener("activate",event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith(prefix)&&key!==cacheName&&!key.slice(prefix.length).includes(":")).map(key=>caches.delete(key)));
  // Elimina somente a versão antiga deste app se contiver o índice deste escopo.
  for(const key of keys.filter(k=>/^bookverso-v\d+$/.test(k))){
   const cache=await caches.open(key);
   if(await cache.match(new URL("index.html",scope)))await caches.delete(key);
  }
  await self.clients.claim();
 })());
});
self.addEventListener("fetch",event=>{
 const r=event.request;
 if(r.method!=="GET")return;
 const url=new URL(r.url);
 if(url.origin!==self.location.origin)return;
 url.search="";url.hash="";
 const target=url.href===scope ? new URL("index.html",scope).href : url.href;
 if(!assets.has(target))return;
 event.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(target))||fetch(r)));
});
