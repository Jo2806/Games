// Schiffe versenken Service Worker: keeps the installed version until the player taps the blue update banner.
// The page is served from the cache (cache first), so a reload or iOS restarting the app does not
// switch versions by itself. A tap on the banner stores the new page in this cache and reloads.
// Without a cached copy (first visit) the page comes from the network and is cached.
const CACHE = "schiffe-page";
const PAGE = new URL("schiffe.html", self.location).href;

async function fromNet() {
  const res = await fetch(PAGE, { cache: "no-cache" });
  if (res.ok) { const c = await caches.open(CACHE); await c.put(PAGE, res.clone()); }
  return res;
}

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    // Keep an existing copy (SW update); otherwise cache the current page
    const c = await caches.open(CACHE);
    if (!(await c.match(PAGE))) { try { await fromNet(); } catch (err) {} }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || req.mode !== "navigate" || req.url.split(/[?#]/)[0] !== PAGE) return;
  e.respondWith((async () => {
    const hit = await (await caches.open(CACHE)).match(PAGE);
    return hit || fromNet();
  })());
});
