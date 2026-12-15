/* MCU Story Tracker service worker: makes the app installable and usable offline.
   Same-origin files are fetched from the network first (so updates arrive right away)
   and fall back to the cache when offline. Google Fonts are cached after first use.
   Poster and backdrop images (TMDB) are cached as they are seen, up to IMG_MAX of them, so the
   wall keeps its posters offline. Trailers are never cached: they stream from YouTube. */
const CACHE = "mcu-tracker-v5";
const IMG_CACHE = "mcu-img-v1";
const IMG_MAX = 400;
const CORE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./assets/css/styles.css",
  "./assets/js/theme.js",
  "./assets/js/data.js",
  "./assets/js/media.js",
  "./assets/js/app.js",
  "./assets/img/logo.webp",
  "./assets/img/logo-dark.webp",
  "./assets/img/favicon-32.png",
  "./assets/img/icon-192.png",
];
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];
const IMG_HOST = "image.tmdb.org";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== IMG_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then((v) => { clearTimeout(t); resolve(v); }, (err) => { clearTimeout(t); reject(err); });
  });
}

// Revalidate with the server every time (cheap 304s) so a deploy shows up on the next load.
function revalidate(req) {
  return req.mode === "navigate"
    ? fetch(req.url, { cache: "no-cache", credentials: "same-origin" })
    : fetch(req, { cache: "no-cache" });
}

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await withTimeout(revalidate(req), 5000);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    if (req.mode === "navigate") {
      const shell = await cache.match("./index.html");
      if (shell) return shell;
    }
    throw err;
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === "opaque") cache.put(req, res.clone());
  return res;
}

// Images are requested with CORS (crossorigin="anonymous"), so cached copies are real responses rather
// than opaque ones, which browsers count as several megabytes each against the storage quota.
async function imageFirst(req) {
  const cache = await caches.open(IMG_CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok && res.type === "cors") {
    await cache.put(req, res.clone());
    const keys = await cache.keys();
    if (keys.length > IMG_MAX) await Promise.all(keys.slice(0, keys.length - IMG_MAX).map((k) => cache.delete(k)));
  }
  return res;
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) e.respondWith(networkFirst(req));
  else if (FONT_HOSTS.includes(url.hostname)) e.respondWith(cacheFirst(req));
  else if (url.hostname === IMG_HOST) e.respondWith(imageFirst(req));
});
