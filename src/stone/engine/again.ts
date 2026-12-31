/**
 * Every download of the museum. One that is lost on the way (no connection, a server that is busy or broken, a body that breaks off, a line gone silent) is asked for again, up to four times
 * in all; what is not there (404) is not. From the second question on it is asked past the service worker and every store (cache: 'reload', see public/sw.js): Safari closes a worker that has lived long,
 * and what it was fetching is lost with it. While all is well this costs nothing: the first question goes out at once and the bytes go straight into the place they stay in.
 */
import { Home, home, PATIENCE } from './home'
import { line } from './line'

/** How long to wait before the second, third and fourth question, in milliseconds; a little chance is added, so that not all ask in the same moment. */
const PAUSES = [400, 1200, 3000]
/** A download without a byte for so long is lost, if nothing else has come either; while others still arrive it may only be waiting its turn on a slow line, and is given longer. */
const SILENT = 15000, QUEUED = 45000

export interface Asking {
  /** Ends the download at once; it is not asked for again. */
  signal?: AbortSignal
  /** All tries together may take so many milliseconds. */
  within?: number
  silent?: number
  queued?: number
  /** So often may a download go silent; then it is given up for now. None: as often as it is asked for. */
  hangs?: number
  pauses?: number[]
  get?: typeof fetch
  /** Where the file is asked for first (home.ts). */
  home?: Home
  /** This question goes to that host: only what comes from there counts as a sign of it. */
  there?: Home
}
/** A model says at its head how long it is. Sent packed, nothing else tells that its end is missing. */
const cutOff = (b: Uint8Array, n: number) => { if (n < 12) return false; const v = new DataView(b.buffer, b.byteOffset); return v.getUint32(0, true) === 0x46546c67 && v.getUint32(8, true) > n }
/** Could not be had. `status`: what the server said, 0 where it said nothing. */
export class Lost extends Error {
  constructor(readonly url: string, readonly status: number, why: string, /** No byte came for too long. */ readonly mute = false, /** While others got theirs from the same host: it only never had its turn. */ readonly queued = false) { super(`${url} ${why}`); this.name = 'Lost' }
  /** Asking again later may help. */
  get passing() { return this.status === 0 || this.status === 408 || this.status === 429 || this.status >= 500 }
}
const ended = (s: AbortSignal) => (s.reason instanceof Error ? s.reason : new DOMException('stopped', 'AbortError'))
/** When the last byte of any download came. */
let heard = 0
export const lastByte = () => heard

/** Runs once: the whole body and its kind, or an error. */
async function once(url: string, o: Asking, past: boolean, squeezed = false): Promise<{ body: ArrayBuffer; type: string }> {
  const stop = new AbortController(), off = () => stop.abort(ended(o.signal!)), silent = o.silent ?? SILENT, queued = Math.max(silent, o.queued ?? QUEUED)
  let last = performance.now(), bell: ReturnType<typeof setTimeout> | undefined
  const said = () => { last = heard = performance.now(); if (o.there) o.there.heard = last }
  // a page that stood still for seconds under its own work has not heard what came meanwhile: that is not the CDN's silence, so its patience only runs while the page does
  const step = o.there ? Math.min(silent, 500) : silent; let due = last + step, still = 0
  const watch = () => { const t = performance.now(); if (o.there) still += Math.max(0, t - due - 50); const left = Math.min(Math.max(last, o.there ? o.there.heard : heard) + silent + still, last + queued) - t; if (left <= 0) return stop.abort(new Lost(url, 0, 'went silent', true, !!o.there && o.there.heard + silent + still > t)); const wait = (o.there ? Math.min(left, step) : left) + 5; due = t + wait; bell = setTimeout(watch, wait) }
  o.signal?.addEventListener('abort', off, { once: true }); bell = setTimeout(watch, step)
  // a `get` or a body that does not listen to its signal is left behind all the same
  const over = new Promise<never>((_, no) => stop.signal.addEventListener('abort', () => no(ended(stop.signal)), { once: true })); over.catch(() => {})
  try {
    const r = await Promise.race([(o.get ?? fetch)(url, past ? { signal: stop.signal, cache: 'reload' } : { signal: stop.signal }), over]); said()
    if (!r.ok) { void r.body?.cancel().catch(() => {}); throw new Lost(url, r.status, String(r.status)) }
    o.there?.serves(); const type = r.headers.get('content-type') ?? '', packed = squeezed || !!r.headers.get('content-encoding'), whole = packed ? 0 : Number(r.headers.get('content-length')) || 0
    if (!r.body) { const body = await Promise.race([r.arrayBuffer(), over]); line.came(body.byteLength, { packed, whole: true }); return { body, type } }
    const from = r.body.getReader(); let to = new Uint8Array(whole || 65536), n = 0
    for (;;) {
      const { done, value } = await Promise.race([from.read(), over]); if (done) break
      said(); o.there?.serves(); line.came(value.length, { packed }); if (n + value.length > to.length) { const more = new Uint8Array(Math.max(to.length * 2, n + value.length)); more.set(to.subarray(0, n)); to = more }
      to.set(value, n); n += value.length
    }
    if (cutOff(to, n)) throw new Lost(url, 0, `broke off at ${n}`)
    if (n < whole) throw new Lost(url, 0, `broke off at ${n} of ${whole}`)
    return { body: n === to.length ? to.buffer : to.buffer.slice(0, n), type }
  } catch (e) {
    if (stop.signal.aborted) throw ended(stop.signal)
    throw e instanceof Lost ? e : new Lost(url, 0, String(e))
  } finally { clearTimeout(bell); o.signal?.removeEventListener('abort', off) }
}
const pause = (ms: number, s?: AbortSignal) => new Promise<void>((ok, no) => { const off = () => { clearTimeout(t); no(ended(s!)) }, t = setTimeout(() => { s?.removeEventListener('abort', off); ok() }, ms); s?.addEventListener('abort', off, { once: true }) })

async function asked(url: string, o: Asking) {
  const pauses = o.pauses ?? PAUSES, from = o.home ?? home, first = from.of(url), own = from.spare(url) ?? url; let hangs = 0
  // at the CDN once; whatever is wrong there, the site has the same file (of the sculptures the small copies), and is asked in the same breath
  if (first) {
    if (o.signal?.aborted) throw ended(o.signal)
    try { return await once(first, { ...o, silent: Math.min(o.silent ?? PATIENCE, PATIENCE), there: from }, false, Home.packed(first)) } catch (e) { if (o.signal?.aborted || !(e instanceof Lost)) throw e; if (!e.queued) from.lost(e.status, e.mute) }
  }
  for (let k = 0; ; k++) {
    if (o.signal?.aborted) throw ended(o.signal)
    // a sculpture is nowhere else: it is asked for by way of the site, and given up for now where that host is silent still or has long been dead; it is asked for again quietly (rooms.ts)
    const vain = from.hopeless(url), dead = vain && from.dead; if (dead && !from.probes()) throw new Lost(url, 0, 'its host is away', true)
    try { return await once(own, vain ? { ...o, silent: Math.min(o.silent ?? PATIENCE, PATIENCE), there: from } : o, k > 0) } catch (e) { if (vain && e instanceof Lost && !e.queued && !o.signal?.aborted) from.lost(e.status, e.mute); if ((vain && e instanceof Lost && (dead || e.mute)) || o.signal?.aborted || !(e instanceof Lost) || !e.passing || k >= pauses.length || (e.mute && ++hangs >= (o.hangs ?? Infinity))) throw e }
    await pause(pauses[k] * (1 + 0.3 * Math.random()), o.signal)
  }
}
async function fetched(url: string, o: Asking = {}) {
  if (!o.within) return asked(url, o)
  const stop = new AbortController(), off = () => stop.abort(ended(o.signal!)), bell = setTimeout(() => stop.abort(new Lost(url, 0, 'took too long')), o.within); if (o.signal?.aborted) off(); o.signal?.addEventListener('abort', off, { once: true })
  try { return await asked(url, { ...o, signal: stop.signal }) } finally { clearTimeout(bell); o.signal?.removeEventListener('abort', off) }
}

export const bytes = async (url: string, o?: Asking): Promise<ArrayBuffer> => (await fetched(url, o)).body
export const json = async <T>(url: string, o?: Asking): Promise<T> => JSON.parse(new TextDecoder().decode(await bytes(url, o))) as T
export const blob = async (url: string, o?: Asking): Promise<Blob> => { const { body, type } = await fetched(url, o); return new Blob([body], { type }) }
/** A picture, ready to be drawn. */
export async function image(url: string, o?: Asking): Promise<HTMLImageElement> {
  const at = URL.createObjectURL(await blob(url, o)), i = new Image()
  try { i.src = at; await i.decode(); return i } finally { URL.revokeObjectURL(at) }
}
/** A model, by whatever loader reads its kind. */
export const parsed = async <T>(by: { parseAsync(b: ArrayBuffer, path: string): Promise<T> }, url: string, o?: Asking): Promise<T> => by.parseAsync(await bytes(url, o), url.slice(0, url.lastIndexOf('/') + 1))
