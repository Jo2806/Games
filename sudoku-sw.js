// Sudoku Service Worker: lets the app start without network after the first visit.
// The page itself is always loaded fresh from the network when online (so updates
// arrive immediately); the cached copy is only used when there is no connection.
const CACHE = "sudoku-v1";
const FONT_CSS = "https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@500;600&display=swap";
const CORE = ["sudoku.html", "sudoku.webmanifest", "sudoku-icon-192.png", "sudoku-icon-512.png"];
const PAGE = new URL("sudoku.html", self.location).href;

async function cacheFonts(cache) {
  try {
    const res = await fetch(FONT_CSS, { cache: "no-cache" });
    if (!res.ok) return;
    await cache.put(FONT_CSS, res.clone());
    const css = await res.text();
    const urls = [...css.matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]);
    await Promise.all(urls.map(u => fetch(u).then(r => r.ok && cache.put(u, r)).catch(() => {})));
  } catch (e) {}
}

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(CORE.map(u =>
      fetch(u, { cache: "no-cache" }).then(r => r.ok && cache.put(new URL(u, self.location).href, r)).catch(() => {})));
    await cacheFonts(cache);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith("sudoku-") && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

function timeout(ms) { return new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms)); }

// Page: network first (fresh version), cached copy when offline or the network hangs.
async function page(req) {
  const cache = await caches.open(CACHE);
  const net = fetch(req.url.split("#")[0], { cache: "no-cache" }).then(res => {
    if (res.ok) cache.put(PAGE, res.clone());
    return res;
  });
  try {
    return await Promise.race([net, timeout(5000)]);
  } catch (e) {
    const hit = await cache.match(PAGE);
    if (hit) { net.catch(() => {}); return hit; }
    return net;
  }
}

// Manifest and icons: network first as well, cache as fallback.
async function asset(req) {
  const cache = await caches.open(CACHE);
  // One entry per file: the update check asks for sudoku.html?v=<time>, which must not pile up in the cache
  const key = req.url.split(/[?#]/)[0];
  try {
    const res = await fetch(req, { cache: "no-cache" });
    if (res.ok) cache.put(key, res.clone());
    return res;
  } catch (e) {
    const hit = await cache.match(key);
    if (hit) return hit;
    throw e;
  }
}

// Fonts never change under the same URL: cache first.
async function font(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req.url);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req.url, res.clone());
  return res;
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (req.mode === "navigate" && url.href.split(/[?#]/)[0] === PAGE) return e.respondWith(page(req));
  if (url.origin === self.location.origin && CORE.some(c => url.pathname.endsWith("/" + c))) return e.respondWith(asset(req));
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") return e.respondWith(font(req));
});
