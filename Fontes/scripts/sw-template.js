const scope = self.registration.scope;
const prefix = "bookverso:" + new URL(scope).pathname + ":";
const cacheName=prefix+"CACHE_VERSION";
const files=/*FILES*/[];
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
