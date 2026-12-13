/*
 * Tiệm Bán Trái Cây — offline service worker (hand-written, no dependencies).
 *
 * Registered by src/main.tsx in production builds only. At build time the
 * `ttc-sw-manifest` plugin in vite.config.ts rewrites BUILD_ID (a hash of the
 * whole build) and PRECACHE (the app shell + hashed assets + fonts), so every
 * deploy gets a fresh, versioned cache and old caches are deleted.
 *
 * Strategy (same-origin GET only; everything else goes straight to the network):
 *   page navigations  network first (≤ 3.5 s), cached shell when offline / lie-fi,
 *                     so a deploy is picked up as soon as the phone is online
 *   everything else   cache first, then network (and cached for next time)
 *
 * In the dev server this file is served as-is (BUILD_ID 'dev'): it then just
 * removes itself and its caches, so a stale worker can never shadow Vite.
 */
const BUILD_ID = 'dev';
const PRECACHE = ["./apple-touch-icon.png","./assets/be-vietnam-pro-latin-800-normal-BpHZASpI.woff2","./assets/be-vietnam-pro-latin-ext-800-normal-GEpNgheG.woff2","./assets/be-vietnam-pro-vietnamese-800-normal-D4LFh2W4.woff2","./assets/bungee-latin-400-normal-Dfnurram.woff2","./assets/bungee-latin-ext-400-normal-DWzJMwsA.woff2","./assets/bungee-vietnamese-400-normal-B6gKbkHm.woff2","./assets/index-CUVGYWLv.css","./assets/index-DAgH4yHE.js","./assets/pangolin-latin-400-normal-Cx-z2UDT.woff2","./assets/pangolin-latin-ext-400-normal-DrUaq5ce.woff2","./assets/pangolin-vietnamese-400-normal-BOKlOuY0.woff2","./assets/patrick-hand-latin-400-normal-B7HHA2Vw.woff2","./assets/patrick-hand-latin-ext-400-normal-Dno5CMlI.woff2","./assets/patrick-hand-vietnamese-400-normal-65jA92mZ.woff2","./assets/vt323-latin-400-normal-wDgJuOC9.woff2","./assets/vt323-latin-ext-400-normal-iUdYUaX4.woff2","./assets/vt323-vietnamese-400-normal-D0VnvwZ9.woff2","./icon-192.png","./icon-512.png","./icon-maskable-512.png","./icon.svg","./index.html","./manifest.webmanifest"];

const PREFIX = 'ttc-';
const CACHE = PREFIX + BUILD_ID;
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon.svg'];
const NAV_TIMEOUT_MS = 3500;

async function cleanResponse(res) {
  if (!res || !res.redirected) return res;
  const buf = await res.arrayBuffer();
  const headers = new Headers(res.headers);
  headers.delete('content-encoding');
  headers.delete('content-length');
  return new Response(buf, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

function isUnexpectedHtml(pathname, res) {
  const ct = (res && res.headers && res.headers.get('content-type')) || '';
  return ct.includes('text/html') && !pathname.endsWith('.html') && !pathname.endsWith('/');
}

self.addEventListener('install', (event) => {
  if (BUILD_ID === 'dev') {
    self.skipWaiting();
    return;
  }
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const urls = [...new Set([...SHELL, ...PRECACHE])];
      // One by one: a single missing file must not abort the whole install.
      // Unwrap redirected responses (e.g. Cloudflare Pretty URLs 308 on *.html) so CacheStorage never stores redirected=true responses.
      await Promise.all(
        urls.map(async (u) => {
          try {
            const res = await fetch(new Request(u, { cache: 'reload' }));
            const p = new URL(u, self.location.href).pathname;
            if (res && res.ok && !isUnexpectedHtml(p, res)) {
              const clean = await cleanResponse(res);
              await cache.put(u, clean);
            }
          } catch (_) {}
        }),
      );
      // Activate the new service worker immediately so new deployments take effect without waiting for tabs to close.
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)));
      if (BUILD_ID === 'dev') {
        await caches.delete(CACHE);
        await self.registration.unregister();
        return;
      }
      await self.clients.claim();
      const clientList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of clientList) {
        client.postMessage({ type: 'TTC_SW_UPDATED', buildId: BUILD_ID });
      }
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  if (BUILD_ID === 'dev') return;
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/version.json') || url.pathname.endsWith('/sw.js')) return;
  if (req.headers.has('range') || url.pathname.endsWith('.mp3')) return;
  if (req.mode === 'navigate') event.respondWith(instantNav(req, event));
  else event.respondWith(cacheFirst(req));
});

async function fromCache(req) {
  const cache = await caches.open(CACHE);
  const url = new URL(req.url);
  const direct = await cache.match(req, { ignoreSearch: true, ignoreVary: true });
  if (direct) return cleanResponse(direct);
  if (url.pathname === '/draw/live' || url.pathname === '/draw/live/') {
    const drawLive = await cache.match('./draw/live.html', { ignoreSearch: true, ignoreVary: true });
    if (drawLive) return cleanResponse(drawLive);
  }
  if (url.pathname.startsWith('/draw/')) {
    return undefined;
  }
  if (url.pathname === '/race/live' || url.pathname === '/race/live/') {
    const raceLive = await cache.match('./race/live.html', { ignoreSearch: true, ignoreVary: true });
    if (raceLive) return cleanResponse(raceLive);
  }
  if (url.pathname.startsWith('/race/')) {
    return undefined;
  }
  if (url.pathname === '/arcade' || url.pathname === '/arcade/') {
    const arc = await cache.match('./arcade/index.html', { ignoreSearch: true, ignoreVary: true });
    if (arc) return cleanResponse(arc);
  }
  if (url.pathname === '/caro' || url.pathname === '/caro/') {
    const caro = await cache.match('./caro/index.html', { ignoreSearch: true, ignoreVary: true });
    if (caro) return cleanResponse(caro);
  }
  if (url.pathname === '/ma-soi' || url.pathname === '/ma-soi/') {
    const ms = await cache.match('./ma-soi/index.html', { ignoreSearch: true, ignoreVary: true });
    if (ms) return cleanResponse(ms);
  }
  if (
    url.pathname.startsWith('/arcade/') ||
    url.pathname.startsWith('/caro/') ||
    url.pathname.startsWith('/ma-soi/')
  ) {
    return undefined;
  }
  const fallback =
    (await cache.match('./index.html', { ignoreVary: true })) ||
    (await cache.match('./', { ignoreVary: true }));
  return fallback ? cleanResponse(fallback) : undefined;
}

async function instantNav(req, event) {
  const cachedPromise = fromCache(req).catch(() => undefined);
  const networkUpdate = fetch(new Request(req, { cache: 'no-store' }))
    .then(async (res) => {
      if (res && res.ok) {
        const clean = await cleanResponse(res.clone());
        const cache = await caches.open(CACHE);
        await cache.put(req, clean).catch(() => undefined);
      }
      return res;
    })
    .catch(() => undefined);

  const timeoutPromise = new Promise((resolve) =>
    setTimeout(() => resolve(undefined), NAV_TIMEOUT_MS),
  );

  const fresh = await Promise.race([networkUpdate, timeoutPromise]);
  if (fresh && (fresh.ok || fresh.type === 'opaqueredirect')) {
    return fresh;
  }

  const cached = await cachedPromise;
  if (cached) {
    event.waitUntil(networkUpdate);
    return cached;
  }

  const eventualFresh = await networkUpdate;
  if (eventualFresh) return eventualFresh;

  return new Response(
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="font:18px system-ui;padding:24px;background:#f4e6c8">Chưa có mạng — mở lại khi có mạng một lần để tiệm tải về máy nha.</body>',
    { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
  );
}

async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const url = new URL(req.url);
  const isLazy = url.pathname.startsWith('/js/house/lazy/');
  const bypass = url.searchParams.has('r') || req.cache === 'no-store';
  if (!bypass) {
    // ignoreVary: module scripts / fonts are CORS-mode requests (Origin header) while the
    // precache was filled without one; a `Vary: Origin` response would never match.
    const hit = await cache.match(req, {
      ignoreVary: true,
      ignoreSearch: isLazy,
    });
    if (hit) {
      if (hit.ok && !isUnexpectedHtml(url.pathname, hit)) {
        return hit;
      }
      await cache.delete(req, { ignoreSearch: isLazy, ignoreVary: true }).catch(() => undefined);
    }
  }
  try {
    const res = await fetch(bypass ? new Request(req, { cache: 'no-store' }) : req);
    if (isUnexpectedHtml(url.pathname, res)) {
      const loose = await cache.match(req, { ignoreSearch: true, ignoreVary: true });
      if (loose && loose.ok && !isUnexpectedHtml(url.pathname, loose)) return loose;
      return new Response('', { status: 404, statusText: 'Not Found' });
    }
    if (res.ok && res.type === 'basic') {
      const clean = await cleanResponse(res.clone());
      cache.put(isLazy ? new Request(url.origin + url.pathname) : req, clean).catch(() => undefined);
    }
    return res;
  } catch (err) {
    const loose = await cache.match(req, { ignoreSearch: true, ignoreVary: true });
    if (loose && loose.ok && !isUnexpectedHtml(url.pathname, loose)) return loose;
    throw err;
  }
}
