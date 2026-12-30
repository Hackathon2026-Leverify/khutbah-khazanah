const C='kk-15',F=['./','index.html','css/style.css','js/data.js','js/library.js','js/ready.js','js/arabic.js','logo.png','icon.png','js/app.js','js/reward.js','js/voice.js','js/flow.js','data/quran.js','fonts/jameel-noori.woff2','fonts/nastaliq-400.woff2','fonts/nastaliq-700.woff2','fonts/amiri-quran.woff2','manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// network first, so updates arrive; saved copy when offline
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.location.origin))return;
e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
