/**
 * How fast the museums' own files reach this machine, beside what its line carries: whether it is the line, the host, or the way a file is sent. Reads only; nothing is kept. About 250 MB.
 *   node scripts/look/line.mjs [seconds at the most for each, 12]
 * alone: one file on a connection of its own, as a browser takes it (HTTP/2, windows as wide as Chrome's). four: four files at once on one connection. four apart: each on its own (HTTP/1.1). plain: the packing for the way declined.
 * part: a piece of 8 MB from the middle. Each is asked for twice where the first answer came from the host's store far away (cache MISS). Mbit/s are of bytes on the line; the first tenth of the time, while a connection still gathers way, is told apart.
 */
import http2 from 'node:http2'
import https from 'node:https'
const most = +(process.argv[2] ?? 12) * 1000, STONE = 'https://carved-mountain.vercel.app', BELL = 'https://great-bell.vercel.app', CLAY = 'https://clay-traditions.vercel.app', CDN = 'https://d3rtt6mxyznwx8.cloudfront.net/stone/assets/bd0be320f7db'
const PACKED = 'br, gzip', told = (h) => ({ encoding: h['content-encoding'] ?? '-', length: h['content-length'] ?? '-', cache: h['x-vercel-cache'] ?? h['x-cache'] ?? h['cf-cache-status'] ?? '-', where: (h['x-vercel-id'] ?? h['x-amz-cf-pop'] ?? h['cf-ray'] ?? '-').split('::')[0], age: h.age ?? '-', server: h.server ?? '-', keep: h['cache-control'] ?? '-' })
const one = (u, session, h = {}) => new Promise((done) => {
  const at = new URL(u), t0 = performance.now(), marks = []; let first = 0, n = 0, head = {}, status = 0, over = false, r
  const end = (why = '') => { if (over) return; over = true; clearTimeout(bell); const t = performance.now(), late = marks.find(([x]) => x - first > (t - first) / 10) ?? [first, 0]; if (!first) first = t; done({ status, first: first - t0, n, ms: t - first, from: first, to: t, steady: ((n - late[1]) * 8) / Math.max(1, t - late[0]) / 1000, why, ...told(head) }); if (why === 'cut') r.destroy?.() }
  const bell = setTimeout(() => { if (!first) first = performance.now(); end('cut') }, most), got = (b) => { n += b.length; if (!marks.length || performance.now() - marks.at(-1)[0] > 20) marks.push([performance.now(), n]) }
  if (session) { r = session.request({ ':path': at.pathname + at.search, 'accept-encoding': PACKED, 'user-agent': 'Mozilla/5.0', ...h }); r.on('response', (x) => { head = x; status = x[':status']; first = performance.now() }); r.on('data', got); r.on('end', () => end()); r.on('error', (e) => end(e.message)); r.end() }
  else { r = https.get(u, { agent: false, headers: { 'accept-encoding': PACKED, 'user-agent': 'curl/8.9.1', accept: '*/*', ...h } }, (x) => { head = x.headers; status = x.statusCode; first = performance.now(); x.on('data', got); x.on('end', () => end()); x.on('error', (e) => end(e.message)) }); r.on('error', (e) => end(e.message)) }
})
const join = (u) => new Promise((ok, no) => { const s = http2.connect(new URL(u).origin, { settings: { initialWindowSize: 6 * 1048576 } }); s.once('connect', () => { s.setLocalWindowSize(15 * 1048576); ok(s) }); s.once('error', no) })
const say = (name, l) => { const n = l.reduce((k, x) => k + x.n, 0), ms = Math.max(...l.map((x) => x.to)) - Math.min(...l.map((x) => x.from)), x = l[0]; console.log(`${name.padEnd(46)} ${String((n * 8 / ms / 1000).toFixed(1)).padStart(7)} ${String(l.reduce((k, y) => k + y.steady, 0).toFixed(1)).padStart(7)} ${(n / 1e6).toFixed(1).padStart(6)} ${(ms / 1000).toFixed(1).padStart(5)} ${x.first.toFixed(0).padStart(5)}  ${x.status} ${x.cache} ${x.where} age ${x.age}, ${x.encoding}, length ${x.length}${x.why ? ', ' + x.why : ''}`); return x }
const alone = async (name, u, h) => { let x; for (let k = 0; k < 2; k++) { const s = await join(u); x = say(k ? name + ' again' : name, [await one(u, s, h)]); s.destroy(); if (!/miss/i.test(x.cache)) break } return x }
const four = async (name, l) => { const s = await join(l[0]); say(name, await Promise.all(l.map((u) => one(u, s)))); s.destroy() }, apart = async (name, l) => say(name, await Promise.all(l.map((u) => one(u, null))))
console.log(`${new Date().toISOString()}\n${''.padEnd(46)}  Mbit/s  steady     MB     s first ms`)
const line = (n) => `https://speed.cloudflare.com/__down?bytes=${n}`; await apart('the line itself (Cloudflare)', [line(4e7)])
const L = ['stepwell-light.4ad8bf56.ktx2', 'court-light.af5702c0.ktx2', 'upper-light.396258cb.ktx2', 'ring-light.d2d439f2.ktx2'].map((f) => `${STONE}/world/${f}`), G = ['stepwell-stone.0dc725a9.glb', 'court-stone.cfb9f9c4.glb'].map((f) => `${STONE}/world/${f}`), C = ['gandhara-buddha-head', 'ardhanarishvara', 'procession-non-buddhists', 'bacchanalian-scene'].map((f) => `${CDN}/pieces/${f}.full.glb`)
await alone('stone, light of a room, alone', L[0]); await alone('stone, the same, plain', L[0], { 'accept-encoding': 'identity' }); await alone('stone, the same, a part', L[0], { range: 'bytes=8000000-15999999' }); await alone('stone, shapes of a room (packed for the way)', G[0]); await alone('stone, the same, plain', G[0], { 'accept-encoding': 'identity' })
await four('stone, four lights at once', L); await apart('stone, four lights, apart', L)
await alone('stone, a scan (our CloudFront)', C[0]); await four('stone, four scans at once (CloudFront)', C)
await alone('Great Bell, storm', `${BELL}/world/storm.daf63849.ktx2`); await alone('Clay, a jar', `${CLAY}/models/sourced/hm-medieval-storage-jar/hm-medieval-storage-jar.glb`); await alone('Clay, the film', `${CLAY}/brand/landing/hero.mp4`)
await apart('the line itself, once more', [line(4e7)]); process.exit(0)
