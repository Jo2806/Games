// Service Worker für „Brücken“: App startet auch ohne Internet.
// Seite: erst Netz (damit neue Versionen sofort ankommen), sonst Kopie aus dem Cache.
const C="bruecken-v1";
const FILES=["bruecken.html","bruecken.webmanifest","bruecken-icon-192.png","bruecken-icon-512.png","bruecken-icon-maskable-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith("bruecken-")&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url);
  const font=/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(u.origin!==location.origin&&!font)return;
  if(r.mode==="navigate"){e.respondWith(fetch(r).then(res=>{const k=res.clone();caches.open(C).then(c=>c.put("bruecken.html",k));return res}).catch(()=>caches.match("bruecken.html")));return}
  // Schriften und Bilder: Cache zuerst, im Hintergrund erneuern
  e.respondWith(caches.match(r).then(hit=>{const net=fetch(r).then(res=>{if(res.ok||res.type==="opaque"){const k=res.clone();caches.open(C).then(c=>c.put(r,k))}return res}).catch(()=>hit);return hit||net}))});
