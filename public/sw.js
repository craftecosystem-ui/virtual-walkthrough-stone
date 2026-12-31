/*
 * Service worker — offline support for the virtual museum (registered in production only,
 * see src/museum/pwa/ServiceWorkerRegistration.tsx).
 *
 *   cache-first     hashed rooms (/world/<room>.<hash>.glb), hashed build assets (/_next/static), /fonts, web fonts, /videos, /deepzoom
 *   stale-while-    /artworks /models /textures /decor /brand /audio — URLs are not content-hashed,
 *   revalidate      so a replaced file is picked up on the next visit (revalidated at most every 6 h)
 *   network-first   GET /api/* (public content: falls back to the last good copy offline)
 *   network-first   page navigations (falls back to the cached page, then /gallery)
 *   cache-first     the same rooms and their pictures where the museum's CDN sends them (CDN_WORLD): a room under the name it has here, so that it is one copy, wherever it came from
 *   never touched   in Safari and every browser on an iPhone or iPad: the rooms and pictures under /world (OWN_STORE)
 *   never touched   what is asked for with cache: 'reload': a download that was lost once, asked for again (engine/again.ts)
 *   never touched   /pieces and /spare: the sculptures, which are served from elsewhere, and their small copies, which the browser's own store keeps
 *   never touched   /sutradhar: another program, forwarded (next.config.ts)
 *   never cached    /api/admin, /api/auth, /api/me, /api/live, /api/errors, /api/analytics,
 *                   non-GET requests, Range (partial) requests, opaque / non-200 responses,
 *                   and anything marked Cache-Control: no-store / private
 *
 * The static cache is capped at MAX_STATIC entries (oldest dropped first), so build chunks from
 * earlier deploys do not pile up. Bump VERSION to invalidate every cache. A new worker waits until the page asks it to
 * take over (postMessage 'SKIP_WAITING' from the "update available" toast).
 */
const VERSION = 'v1'
const STATIC = `stone-static-${VERSION}`
const TILES = `stone-tiles-${VERSION}`
const API = `stone-api-${VERSION}`
const PAGES = `stone-pages-${VERSION}`
const KEEP = [STATIC, TILES, API, PAGES]
const MAX_TILES = 2500
const MAX_API = 200
const MAX_STATIC = 400
/** Stale-while-revalidate: refresh a cached copy in the background at most this often. */
const REVALIDATE_MS = 6 * 60 * 60 * 1000

const IMMUTABLE_PREFIXES = ['/_next/static/', '/fonts/', '/videos/']
const SWR_PREFIXES = ['/artworks/', '/models/', '/textures/', '/decor/', '/brand/', '/audio/']
/** Sculptures are sent on to another address. When this worker handled them, one such request
    was seen never to finish in Firefox and the museum did not open; so they are left to the browser and its own cache. Without a
    connection the pages open, the sculptures do not. */
const SENT_ON = /^\/(pieces|spare)\//
/** Rooms carry a content hash in their name; the manifest that names them must always be fresh. */
const ROOM = /^\/world\/[\w-]+\.[0-9a-f]{8}\.(glb|ktx2)$/
const WORLD_IMAGE = /^\/world\/[\w.-]+\.webp$/
/** The rooms' files at the museum's CDN (src/stone/engine/home.ts): the folder's name is a hash of all that lies in it, so nothing there ever changes. */
const CDN_WORLD = /^\/stone\/assets\/[0-9a-f]{12}(\/world\/.+)$/
/** WebKit closes a worker that has lived for a while, and with it dies every download it was passing on ("Service Worker context closed").
    So there the large files of the rooms go straight to the browser, whose own store keeps them by their names; no Chrome says "Chrome/" there. */
const AGENT = (self.navigator && self.navigator.userAgent) || ''
const OWN_STORE = /AppleWebKit\//.test(AGENT) && !/Chrome\//.test(AGENT)
const NEVER_API = ['/api/admin', '/api/auth', '/api/me', '/api/live', '/api/errors', '/api/analytics']

self.addEventListener('install', (event) => {
  // precache the app shell entry points (best effort — never block install on a failure)
  event.waitUntil(
    caches
      .open(PAGES)
      .then((c) => Promise.allSettled(['/gallery', '/guide', '/manifest.webmanifest', '/favicon.svg'].map((u) => c.add(new Request(u, { credentials: 'same-origin' })))))
      .catch(() => undefined),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys()
      await Promise.all(names.filter((n) => n.startsWith('stone-') && !KEEP.includes(n)).map((n) => caches.delete(n)))
      if (OWN_STORE) await forgetRooms().catch(() => undefined)
      await trim(STATIC, MAX_STATIC).catch(() => undefined)
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('message', (event) => {
  // a download the page has given up, because it asks for the file again: were it still fetched here, it would take the line from that very question
  if (event.data && event.data.type === 'LET_GO') { const stop = stops.get(event.data.url); if (stop) stop.abort(); return }
  // a room's file the page has put together out of two parts, neither of which came through here
  if (event.data && event.data.type === 'KEEP') { event.waitUntil(kept(event.data.url, event.data.body).catch(() => undefined)); return }
  if (event.data === 'SKIP_WAITING' || (event.data && event.data.type === 'SKIP_WAITING')) self.skipWaiting()
})

/** Under the name the room has here, as if it had come in one piece. */
async function kept(address, body) {
  const url = new URL(address, self.location.origin)
  const path = url.origin === self.location.origin ? url.pathname : (CDN_WORLD.exec(url.pathname) || [])[1]
  const picture = !!path && url.origin !== self.location.origin && WORLD_IMAGE.test(path) // as the answers below name them
  if (OWN_STORE || !path || !(picture || ROOM.test(path)) || !body || !body.byteLength) return
  const type = picture ? 'image/webp' : path.endsWith('.ktx2') ? 'image/ktx2' : 'model/gltf-binary'
  await (await caches.open(STATIC)).put(picture ? url.href : self.location.origin + path, new Response(body, { headers: { 'content-type': type, 'content-length': String(body.byteLength) } }))
  await trim(STATIC, MAX_STATIC)
}

function cacheable(res) {
  if (!res || res.status !== 200 || res.type === 'opaque' || res.type === 'error') return false
  const cc = (res.headers.get('cache-control') || '').toLowerCase()
  return !cc.includes('no-store') && !cc.includes('private')
}

/** What an earlier worker kept and this one no longer hands out. */
async function forgetRooms() {
  const c = await caches.open(STATIC)
  for (const k of await c.keys()) { const p = new URL(k.url).pathname; if (ROOM.test(p) || WORLD_IMAGE.test(p)) await c.delete(k) }
}

async function trim(cacheName, max) {
  const c = await caches.open(cacheName)
  const keys = await c.keys()
  for (let i = 0; i < keys.length - max; i++) await c.delete(keys[i])
}

/** Files on their way into a store, by address. A page that lets go of a download (it goes to another room first) does not stop it here;
    asked for again a little later, the same file would come a second time. The second question waits for the first one's copy instead. */
const coming = new Map()
/** How to end each of them, by the address it was asked for. */
const stops = new Map()

/** `key`: the address it is kept under, where that is not its own. */
async function cacheFirst(req, cacheName, max, key = req) {
  const c = await caches.open(cacheName)
  const name = typeof key === 'string' ? key : key.url
  const hit = await c.match(key)
  if (hit) return hit
  const first = coming.get(name)
  if (first) {
    await first
    const kept = await c.match(key)
    if (kept) return kept
  }
  let kept
  const mine = new Promise((ok) => (kept = ok))
  const stop = new AbortController()
  const done = () => { if (coming.get(name) === mine) coming.delete(name); if (stops.get(req.url) === stop) stops.delete(req.url); kept() }
  coming.set(name, mine)
  stops.set(req.url, stop)
  try {
    const res = await fetch(req, { signal: stop.signal })
    if (cacheable(res)) c.put(key, res.clone()).then(done, done).then(() => (max ? trim(cacheName, max) : undefined)).catch(() => undefined)
    else done()
    return res
  } catch (err) {
    done()
    throw err
  }
}

/** Serve the cached copy immediately; refresh it in the background when it is older than REVALIDATE_MS. */
async function staleWhileRevalidate(event, req, cacheName, max) {
  const c = await caches.open(cacheName)
  const hit = await c.match(req)
  // A failed cache write must never fail the response: Chrome rejects a put while another put
  // for the same URL is in flight ("Entry already exists"), which happens whenever the page asks
  // for one file twice at once on a first visit.
  const refresh = () =>
    fetch(req).then((res) => {
      if (cacheable(res)) event.waitUntil(c.put(req, res.clone()).then(() => (max ? trim(cacheName, max) : undefined)).catch(() => undefined))
      return res
    })
  if (!hit) return refresh()
  const date = Date.parse(hit.headers.get('date') || '')
  if (!Number.isFinite(date) || Date.now() - date > REVALIDATE_MS) event.waitUntil(refresh().catch(() => undefined))
  return hit
}

async function networkFirst(req, cacheName, max, fallbackUrl) {
  const c = await caches.open(cacheName)
  try {
    const res = await fetch(req)
    if (cacheable(res)) c.put(req, res.clone()).then(() => (max ? trim(cacheName, max) : undefined)).catch(() => undefined)
    return res
  } catch (err) {
    const hit = (await c.match(req, { ignoreSearch: req.mode === 'navigate' })) || (fallbackUrl ? await c.match(fallbackUrl) : undefined)
    if (hit) return hit
    throw err
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || req.headers.has('range')) return
  const url = new URL(req.url)
  const sameOrigin = url.origin === self.location.origin
  // Sutradhar is another program under this address: neither kept nor answered from here
  if (sameOrigin && (url.pathname === '/sutradhar' || url.pathname.startsWith('/sutradhar/'))) return
  if (req.cache === 'reload' && req.mode !== 'navigate') return
  const far = sameOrigin ? null : (CDN_WORLD.exec(url.pathname) || [])[1]
  if (far && (ROOM.test(far) || WORLD_IMAGE.test(far))) {
    if (!OWN_STORE) event.respondWith(cacheFirst(req, STATIC, MAX_STATIC, ROOM.test(far) ? self.location.origin + far : url.href))
    return
  }
  if (OWN_STORE && sameOrigin && (ROOM.test(url.pathname) || WORLD_IMAGE.test(url.pathname))) return
  const isFont = req.destination === 'font' || /^https:\/\/fonts\.(gstatic|googleapis)\.com$/.test(url.origin)

  if (sameOrigin && url.pathname.startsWith('/api/')) {
    if (NEVER_API.some((p) => url.pathname === p || url.pathname.startsWith(`${p}/`))) return
    event.respondWith(networkFirst(req, API, MAX_API))
    return
  }
  if (sameOrigin && url.pathname.startsWith('/deepzoom/')) {
    event.respondWith(cacheFirst(req, TILES, MAX_TILES))
    return
  }
  if (sameOrigin && SENT_ON.test(url.pathname)) return
  if ((sameOrigin && (ROOM.test(url.pathname) || IMMUTABLE_PREFIXES.some((p) => url.pathname.startsWith(p)))) || isFont) {
    event.respondWith(cacheFirst(req, STATIC, MAX_STATIC))
    return
  }
  if (sameOrigin && (WORLD_IMAGE.test(url.pathname) || SWR_PREFIXES.some((p) => url.pathname.startsWith(p)))) {
    event.respondWith(staleWhileRevalidate(event, req, STATIC, MAX_STATIC))
    return
  }
  if (sameOrigin && req.mode === 'navigate' && !url.pathname.startsWith('/admin')) {
    event.respondWith(networkFirst(req, PAGES, 40, '/gallery'))
  }
})
