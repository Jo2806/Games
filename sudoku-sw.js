// Sudoku Service Worker: keeps the installed version until the player taps the blue update banner,
// and lets the app start without network after the first visit.
// Page: cache first (own cache "sudoku-page"), so a reload or iOS restarting the app does not switch
// versions by itself. Only without a copy (first visit) it comes from the network and is cached.
// A tap on the banner stores the new page in this cache and reloads.
// The version check (sudoku.html?v=…) bypasses the Service Worker and goes to the network.
const CACHE = "sudoku-v2", PC = "sudoku-page";
const FONT_CSS = "https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@500;600&display=swap";
const CORE = ["sudoku.webmanifest", "sudoku-icon-192.png", "sudoku-icon-512.png"];
const PAGE = new URL("sudoku.html", self.location).href;

async function fromNet() {
  const res = await fetch(PAGE, { cache: "no-cache" });
  if (res.ok) { const c = await caches.open(PC); await c.put(PAGE, res.clone()); }
  return res;
}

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
    // Keep an existing copy of the page (Service Worker update); otherwise cache the current page
    if (!(await (await caches.open(PC)).match(PAGE))) { try { await fromNet(); } catch (err) {} }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith("sudoku-") && k !== CACHE && k !== PC).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

// Page: cache first. Without a copy (first visit) from the network.
async function page() {
  const hit = await (await caches.open(PC)).match(PAGE);
  return hit || fromNet();
}

// Manifest and icons: network first, cache as fallback.
async function asset(req) {
  const cache = await caches.open(CACHE);
  const key = req.url.split(/[?#]/)[0]; // one entry per file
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
  if (url.href.split(/[?#]/)[0] === PAGE) {
    // Opening the page: cache first. Every other request for it (version check, banner tap) goes straight to the network.
    if (req.mode === "navigate") e.respondWith(page());
    return;
  }
  if (url.origin === self.location.origin && CORE.some(c => url.pathname.endsWith("/" + c))) return e.respondWith(asset(req));
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") return e.respondWith(font(req));
});
