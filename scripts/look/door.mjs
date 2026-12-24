import http from 'node:http'

/**
 * A small door in front of a site that writes down each request, so that what helper threads ask for is seen as well: [where, status, path].
 * `hurt(path, nth)` may spoil the nth request for a file: 'busy' answers 503, 'gone' shuts the line without a word, 'half' breaks off in the middle of the body.
 */
export async function door(base, port = 0, hurt = () => null) {
  const to = new URL(base), d = { asked: [], where: '', site: '', close: () => srv.close() }, times = new Map()
  const srv = http.createServer((q, r) => {
    const path = q.url.split('?')[0], n = (times.get(path) ?? 0) + 1, how = hurt(path, n); times.set(path, n)
    if (how === 'busy' || how === 'gone') { d.asked.push([d.where, how, path]); if (how === 'gone') return void q.socket.destroy(); r.statusCode = 503; return void r.end() }
    const u = http.request({ host: to.hostname, port: to.port, path: q.url, method: q.method, headers: q.headers }, (a) => {
      d.asked.push([d.where, how ?? a.statusCode, path]); r.writeHead(a.statusCode, a.headers)
      if (how === 'half') { a.once('data', (b) => { r.write(b.subarray(0, b.length >> 1), () => q.socket.destroy()); a.destroy() }); a.once('end', () => q.socket.destroy()) } else a.pipe(r)
    })
    u.on('error', () => { if (!r.headersSent) r.statusCode = 502; r.end() }); q.pipe(u)
  })
  await new Promise((k) => srv.listen(port, k)); d.site = `http://localhost:${srv.address().port}`; return d
}
