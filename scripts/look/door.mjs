import http from 'node:http'

/**
 * A small door in front of a site that writes down each request, so that what helper threads ask for is seen as well: [where, status, path].
 * `hurt(path, nth)` may spoil the nth request for a file: 'busy' answers 503, 'gone' shuts the line without a word, 'half' breaks off in the middle of the body.
 * `mbit`: the line behind the door carries so many megabits a second, shared by all that comes at once, helper threads included, and each answer sets out 40 ms late.
 */
export async function door(base, port = 0, hurt = () => null, mbit = 0) {
  const to = new URL(base), d = { asked: [], where: '', site: '', close: () => srv.close(), /** counts every file from the first request again */ afresh: () => times.clear() }, times = new Map(), wait = (ms) => new Promise((k) => setTimeout(k, ms)); let free = 0
  const slowly = async (a, r) => { try { await wait(40); for await (const b of a) { const now = performance.now(); free = Math.max(now, free) + (b.length * 8) / (mbit * 1000); if (free - now > 1) await wait(free - now); if (r.destroyed) return a.destroy(); if (!r.write(b)) await new Promise((k) => { const on = () => { r.off('drain', on); r.off('close', on); k() }; r.on('drain', on); r.on('close', on) }) } r.end() } catch { r.destroy() } }
  const srv = http.createServer((q, r) => {
    const path = q.url.split('?')[0], n = (times.get(path) ?? 0) + 1, how = hurt(path, n); times.set(path, n)
    if (how === 'busy' || how === 'gone') { d.asked.push([d.where, how, path]); if (how === 'gone') return void q.socket.destroy(); r.statusCode = 503; return void r.end() }
    const u = http.request({ host: to.hostname, port: to.port, path: q.url, method: q.method, headers: q.headers }, (a) => {
      d.asked.push([d.where, how ?? a.statusCode, path]); r.writeHead(a.statusCode, a.headers)
      if (how === 'half') { a.once('data', (b) => { r.write(b.subarray(0, b.length >> 1), () => q.socket.destroy()); a.destroy() }); a.once('end', () => q.socket.destroy()) } else if (mbit) void slowly(a, r); else a.pipe(r)
    })
    u.on('error', () => { if (!r.headersSent) r.statusCode = 502; r.end() }); q.pipe(u)
  })
  await new Promise((k) => srv.listen(port, k)); d.site = `http://localhost:${srv.address().port}`; return d
}
