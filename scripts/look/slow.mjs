import fs from 'node:fs'
import http from 'node:http'
import https from 'node:https'
import net from 'node:net'
import path from 'node:path'
import { promisify } from 'node:util'
import zlib from 'node:zlib'
import { spare } from '../deploy/spare.mjs'
const squeeze = promisify(zlib.brotliCompress), PACKS = /\.(glb|bin|json|js|css|svg)$/, pack = (b) => squeeze(b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } })
/** The shapes as they really lie at the CDN (REAL=its address of the release), packed far tighter than there is time for here; else nothing, and they are packed here: 5 MB more in the first rooms. */
const real = (name) => (process.env.REAL ? new Promise((ok) => { https.get(`${process.env.REAL}/world/${name}`, { headers: { 'accept-encoding': 'br' } }, (a) => { const l = []; a.on('data', (b) => l.push(b)); a.on('end', () => ok(a.statusCode === 200 && a.headers['content-encoding'] === 'br' ? Buffer.concat(l) : null)) }).on('error', () => ok(null)) }) : null)
const TYPES = { glb: 'model/gltf-binary', ktx2: 'image/ktx2', webp: 'image/webp', bin: 'application/octet-stream' }
/** What a build has to have in its assets.json (beside the site) so that this door plays the museum's CDN for it: another host than the site's, as the real one is. */
export const PLAYED = { base: 'http://127.0.0.1:3998/stone/assets/000000000000', world: 'http://127.0.0.1:3998/stone/assets/000000000000/world' }
/** Writes that down, and puts the small copies of the sculptures into the site as a real build does. */
export const play = () => fs.writeFileSync('assets.json', JSON.stringify({ ...PLAYED, spare: spare('000000000000').at }))
/**
 * A line held back to so many megabits a second (0: as it comes) for everything a browser asks for, helpers and all; `70/16`: a line of 70 on which the site's own host brings 16. The live address is reached through a small door
 * (`args` for the browser) that lets so many bytes pass together; a build served on this machine is asked for by another address (`base`), which packs its files for the way as the live host does and plays the CDN (PLAYED).
 * CDN=refuse, hang or missing: it lets nobody in, says nothing for ever, or has not one of the files; bare: it lets nobody in, and the site does not give the small copies of the sculptures either. `asked` counts what came from where.
 */
export async function slow(line, base, port = 3998) {
  const [all, site] = String(line).split('/').map(Number), wait = (ms) => new Promise((k) => setTimeout(k, ms)), here = new URL(base), cut = process.env.CDN ?? '', asked = { cdn: 0, turnedAway: 0, site: 0 }, sockets = new Set()
  const pipe = (megabits) => { const rate = (megabits * 1e6) / 8; let due = 0; return async (n) => { if (!rate) return; const now = performance.now(); due = Math.max(due, now - 60 /* a clock that rings late does not make the line slower */) + (n / rate) * 1000; if (due > now + 2) await wait(due - now) } }, whole = pipe(all), own = pipe(site || 0)
  const send = async (b, to, far = false) => { to.setMaxListeners(0); for (let i = 0; i < b.length && !to.destroyed; i += 16384) { const k = b.subarray(i, i + 16384); if (!far) await own(k.length); await whole(k.length); if (!to.destroyed && !to.write(k)) await new Promise((ok) => { const go = () => { to.off('drain', go); to.off('close', go); ok() }; to.on('drain', go); to.on('close', go) }) } }
  if (here.protocol === 'http:') {
    const packed = new Map(), once = (k, get, ready) => { if (!packed.has(k)) packed.set(k, (async () => (await ready?.()) ?? pack(await get()))()); return packed.get(k) }
    const cdn = async (q, r) => {
      const m = /^\/stone\/assets\/0{12}\/((world|pieces)\/[\w.-]+)$/.exec(q.url.split('?')[0]), f = m && path.join('public', m[1]); if (cut) asked.turnedAway++; else asked.cdn++
      if (cut === 'refuse' || cut === 'bare') return q.socket.destroy(); if (cut === 'hang') return; if (cut === 'missing' || !f || !fs.existsSync(f)) { r.writeHead(403, { 'access-control-allow-origin': '*' }); return r.end() }
      const br = m[2] === 'world' && f.endsWith('.glb'), b = br ? await once('cdn ' + f, () => fs.promises.readFile(f), () => real(path.basename(f))) : await fs.promises.readFile(f)
      // as CloudFront does: the rest of a file from the byte that is named, but not of one that is sent packed
      const from = br ? 0 : Number(/^bytes=(\d+)-$/.exec(q.headers.range ?? '')?.[1] ?? 0), part = from > 0 && from < b.length; if (part) asked.rest = (asked.rest ?? 0) + 1
      r.writeHead(part ? 206 : 200, { ...(part ? { 'content-range': `bytes ${from}-${b.length - 1}/${b.length}` } : {}), 'content-type': TYPES[path.extname(f).slice(1)] ?? 'application/octet-stream', 'content-length': b.length - (part ? from : 0), 'access-control-allow-origin': '*', 'access-control-expose-headers': 'Content-Length', 'cache-control': 'public, max-age=31536000, immutable', ...(br ? { 'content-encoding': 'br' } : {}) }); await send(part ? b.subarray(from) : b, r, true); r.end()
    }
    const door = http.createServer((q, r) => {
      if (q.url.startsWith('/stone/assets/')) return void cdn(q, r).catch(() => r.destroy()); if (/^\/(world|pieces|spare)\//.test(q.url)) asked.site++; if (cut === 'bare' && q.url.startsWith('/spare/')) { r.writeHead(503); return r.end() }
      const u = http.request({ host: here.hostname, port: here.port || 80, path: q.url, method: q.method, headers: { ...q.headers, 'accept-encoding': 'identity' } }, async (a) => {
        const h = { ...a.headers }, k = q.url.split('?')[0]; if (q.method !== 'GET' || a.statusCode !== 200 || !PACKS.test(path.extname(k))) { r.writeHead(a.statusCode, h); for await (const b of a) await send(b, r); return r.end() }
        const b = packed.has(k) ? (a.resume(), await packed.get(k)) : await once(k, async () => { const l = []; for await (const b of a) l.push(b); return Buffer.concat(l) }); delete h['transfer-encoding']; r.writeHead(200, { ...h, 'content-encoding': 'br', 'content-length': b.length }); await send(b, r); r.end() })
      u.on('error', () => r.destroy()); q.pipe(u) })
    door.on('connection', (c) => { sockets.add(c); c.on('close', () => sockets.delete(c)) }); await new Promise((k) => door.listen(port, k)); return { base: `http://localhost:${port}`, args: [], asked, close: () => { door.close(); for (const c of sockets) c.destroy() } }
  }
  if (!all) return { base, args: [], asked, close() {} }
  const door = net.createServer((c) => { c.on('error', () => {}); c.once('data', (d) => { const m = /^CONNECT ([^:]+):(\d+)/.exec(d.toString('latin1')); if (!m) return c.end(); const u = net.connect(+m[2], m[1], () => { c.write('HTTP/1.1 200 OK\r\n\r\n'); c.pipe(u) }), far = m[1] !== here.hostname; u.on('error', () => c.destroy()); c.on('close', () => u.destroy()); u.on('end', () => c.end()); u.on('data', async (b) => { u.pause(); await send(b, c, far); u.resume() }) }) })
  await new Promise((k) => door.listen(port, '127.0.0.1', k)); return { base, args: [`--proxy-server=http://127.0.0.1:${port}`], asked, close: () => door.close() }
}
