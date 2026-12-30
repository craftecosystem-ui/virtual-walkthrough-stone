import http from 'node:http'
import net from 'node:net'
import path from 'node:path'
import { promisify } from 'node:util'
import zlib from 'node:zlib'
const squeeze = promisify(zlib.brotliCompress), PACKS = /\.(glb|bin|json|js|css|svg)$/
/**
 * A line held back to so many megabits a second (0: as it comes) for everything a browser asks for, helpers and all. The live address is reached through a small door (`args` for the browser) that lets so many bytes pass together;
 * a build served on this machine is asked for by another address (`base`), which packs its files for the way as the live host does.
 */
export async function slow(megabits, base, port = 3998) {
  const rate = (megabits * 1e6) / 8, wait = (ms) => new Promise((k) => setTimeout(k, ms)), here = new URL(base); let due = 0
  const through = async (n) => { if (!rate) return; const now = performance.now(); due = Math.max(due, now) + (n / rate) * 1000; if (due > now + 2) await wait(due - now) }
  const send = async (b, to) => { to.setMaxListeners(0); for (let i = 0; i < b.length && !to.destroyed; i += 16384) { const k = b.subarray(i, i + 16384); await through(k.length); if (!to.destroyed && !to.write(k)) await new Promise((ok) => { const go = () => { to.off('drain', go); to.off('close', go); ok() }; to.on('drain', go); to.on('close', go) }) } }
  if (here.protocol === 'http:') {
    const packed = new Map(), door = http.createServer((q, r) => {
      const u = http.request({ host: here.hostname, port: here.port || 80, path: q.url, method: q.method, headers: { ...q.headers, 'accept-encoding': 'identity' } }, async (a) => {
        const h = { ...a.headers }, k = q.url.split('?')[0]; if (q.method !== 'GET' || a.statusCode !== 200 || !PACKS.test(path.extname(k))) { r.writeHead(a.statusCode, h); for await (const b of a) await send(b, r); return r.end() }
        if (!packed.has(k)) packed.set(k, (async () => { const l = []; for await (const b of a) l.push(b); return squeeze(Buffer.concat(l), { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }) })()); else a.resume()
        const b = await packed.get(k); delete h['transfer-encoding']; r.writeHead(200, { ...h, 'content-encoding': 'br', 'content-length': b.length }); await send(b, r); r.end() })
      u.on('error', () => r.destroy()); q.pipe(u) })
    await new Promise((k) => door.listen(port, '127.0.0.1', k)); return { base: `http://localhost:${port}`, args: [], close: () => door.close() }
  }
  if (!rate) return { base, args: [], close() {} }
  const door = net.createServer((c) => { c.on('error', () => {}); c.once('data', (d) => { const m = /^CONNECT ([^:]+):(\d+)/.exec(d.toString('latin1')); if (!m) return c.end(); const u = net.connect(+m[2], m[1], () => { c.write('HTTP/1.1 200 OK\r\n\r\n'); c.pipe(u) }); u.on('error', () => c.destroy()); c.on('close', () => u.destroy()); u.on('end', () => c.end()); u.on('data', async (b) => { u.pause(); await send(b, c); u.resume() }) }) })
  await new Promise((k) => door.listen(port, '127.0.0.1', k)); return { base, args: [`--proxy-server=http://127.0.0.1:${port}`], close: () => door.close() }
}
