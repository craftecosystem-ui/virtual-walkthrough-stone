import http from 'node:http'

/** A small door in front of a site that writes down each request, so that what helper threads ask for is seen as well: [where, status, path]. */
export async function door(base, port = 0) {
  const to = new URL(base), d = { asked: [], where: '', site: '', close: () => srv.close() }
  const srv = http.createServer((q, r) => {
    const u = http.request({ host: to.hostname, port: to.port, path: q.url, method: q.method, headers: q.headers }, (a) => { d.asked.push([d.where, a.statusCode, q.url.split('?')[0]]); r.writeHead(a.statusCode, a.headers); a.pipe(r) })
    u.on('error', () => { if (!r.headersSent) r.statusCode = 502; r.end() }); q.pipe(u)
  })
  await new Promise((k) => srv.listen(port, k)); d.site = `http://localhost:${srv.address().port}`; return d
}
