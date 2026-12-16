// Newest version first, saved copy when offline. Live weather calls are not cached here.
const C='sdt-3',F=['./','style.css','app.js','logic.js','vendor/leaflet.js','vendor/leaflet.css','manifest.webmanifest','icons/icon-192.png',...['events','weekly','places','beaches','venues','spots','map'].map(n=>`data/${n}.json`)];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('sdt-')&&x!=C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!='GET'||new URL(e.request.url).origin!=location.origin)return;e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('./'))))});
