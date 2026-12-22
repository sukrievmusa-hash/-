/* Файлы с ?v= не меняются: берём из памяти телефона. Страница: сеть, но ждём не дольше WAIT. */
const C="trener-v75",WAIT=2000,A=["./","./index.html","./manifest.json","./icon-192.png","./icon-512.png","./icon.svg","./apple-touch-180.png","./app.js?v=75","./okai.js?v=4","./eng.js?v=7","./ikt.js?v=1","./phys.js?v=2","./math.js?v=1","../session1.js?v=2"];
const put=(q,r)=>r.ok?caches.open(C).then(c=>c.put(q,r.clone())).then(()=>r):r;
/* при обновлении то, что не изменилось, копируется из старого кэша и заново не качается */
self.addEventListener("install",e=>{e.waitUntil(Promise.all(A.map(async u=>{const v=u.includes("?v="),old=v&&await caches.match(u),r=old||await fetch(u,v?{}:{cache:"no-cache"});if(!r.ok)throw new Error(u);await(await caches.open(C)).put(u,r)})));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x.startsWith("trener")).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener("fetch",e=>{const q=e.request,u=new URL(q.url);if(q.method!=="GET"||u.origin!==location.origin)return;
  if(u.searchParams.has("v")){e.respondWith(caches.match(q).then(r=>r||fetch(q).then(n=>put(q,n))));return}
  const net=fetch(q,{cache:"no-cache"}).then(r=>put(q,r));e.waitUntil(net.catch(()=>{}));
  const old=()=>caches.match(q).then(r=>r||(q.mode==="navigate"?caches.match("./index.html"):undefined));
  if(q.mode==="navigate"){e.respondWith(new Promise(res=>{const t=setTimeout(()=>old().then(r=>r&&res(r)),WAIT);net.then(r=>{clearTimeout(t);res(r)},()=>{clearTimeout(t);old().then(r=>res(r||Response.error()))})}));return}
  /* картинки и прочее: сразу из кэша, свежее подтянется на следующий раз */
  e.respondWith(caches.match(q).then(r=>r||net))});
