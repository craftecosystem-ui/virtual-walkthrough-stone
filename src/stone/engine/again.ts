/**
 * Every download of the museum. One that is lost on the way (no connection, a server that is busy or broken, a body that breaks off, a line gone silent) is asked for again, up to four times
 * in all; what is not there (404) is not. From the second question on it is asked past the service worker and every store (cache: 'reload', see public/sw.js): Safari closes a worker that has lived long,
 * and what it was fetching is lost with it; Chrome does so after five minutes with one file. A line gone silent is asked again without end, in growing pauses: nobody may stand before a door for good because of one file.
 * Large files come a few at a time (lanes.ts). While all is well this costs nothing: the first question goes out at once and the bytes go straight into the place they stay in.
 */
import { Home, home, QUIET } from './home'
import { ways } from './lanes'
import { line } from './line'

/** How long to wait before the second, third and fourth question, in milliseconds; a little chance is added, so that not all ask in the same moment. */
const PAUSES = [400, 1200, 3000]
/** And how long at most between two questions on a silent line; a line that has brought nothing for the time after that is no line. */
const LONGEST = 30000, NOTHING = 60000
/** A download without a byte for so long is lost, if nothing else has come either; while others still arrive it may only be waiting its turn on a slow line, and is given longer. */
const SILENT = 15000, QUEUED = 45000

export interface Asking {
  /** Ends the download at once; it is not asked for again. */
  signal?: AbortSignal
  /** All tries together may take so many milliseconds. */
  within?: number
  /** Nothing can go on without it: it is not given up while the line still brings anything, whatever becomes of this one file. */
  needed?: boolean
  silent?: number
  queued?: number
  /** So long may one file alone stand still at a host that is there, before it is asked for again: whether its first bytes have come or not, for on one connection the others may simply be served first. */
  alone?: number
  /** While another file has brought something within so many milliseconds, this one is only waiting its turn. */
  among?: number
  /** So many milliseconds has a host that says nothing to answer whether it is there. */
  answer?: number
  /** So often may a download go silent; then it is given up for now. None: it is asked for until it comes. */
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
  constructor(readonly url: string, readonly status: number, why: string, /** No byte came for too long. */ readonly mute = false, /** Its host was not found to be away: this file alone stood still. */ readonly queued = false, /** Others were still arriving: it was not stuck but waiting its turn, so it is neither looked for elsewhere nor given up. */ readonly others = false) { super(`${url} ${why}`); this.name = 'Lost' }
  /** Asking again later may help. */
  get passing() { return this.status === 0 || this.status === 408 || this.status === 429 || this.status >= 500 }
}
const ended = (s: AbortSignal) => (s.reason instanceof Error ? s.reason : new DOMException('stopped', 'AbortError'))
/** When the last byte of any download came. */
let heard = 0
export const lastByte = () => heard

/** What has come of files that were broken off or let go of, by the name the museum knows them by: the next question asks only for the rest. Not for what is sent packed, where no place in the file can be named. */
interface Part { b: Uint8Array<ArrayBuffer>; n: number; whole: number; /** its rest was asked for, and the question was refused before anybody answered */ vain?: boolean }
const parts = new Map<string, Part>(), WORTH = 65536, STORE = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches ? 24e6 : 64e6 // a device held in the hand has less room
/** A host has given the rest of a file to this browser. Until then one question in vain is enough to ask for the whole again: an older browser may not be allowed to name a place in another host's file. */
let proven = false
const keep = (k: string, p: Part) => { parts.delete(k); parts.set(k, p); let sum = 0; for (const q of parts.values()) sum += q.b.length; for (const [j, q] of parts) { if (sum <= STORE || j === k) break; sum -= q.b.length; parts.delete(j) } }
/** Files of which something comes at this moment, by the same names. */
export const flowing = new Set<string>()

/** Runs once: the whole body and its kind, or an error. `longer`: so many times as long it may stand still while others arrive. */
async function once(url: string, o: Asking, past: boolean, squeezed = false, longer = 1, name = url): Promise<{ body: ArrayBuffer; type: string }> {
  const stop = new AbortController(), off = () => stop.abort(ended(o.signal!)), silent = o.silent ?? SILENT, queued = Math.max(silent, o.queued ?? QUEUED), among = o.among ?? silent, own = o.there ? Math.max(silent, o.alone ?? QUEUED) : queued
  const left = squeezed ? undefined : parts.get(name), had = left?.vain && !proven ? undefined : left; let sofar: Part | null = null
  let last = performance.now(), bell: ReturnType<typeof setTimeout> | undefined
  const said = () => { last = heard = performance.now(); o.there?.brings(last) }
  // a page that stood still for seconds under its own work has not heard what came meanwhile: that is no host's silence, so its patience only runs while the page does
  const step = Math.min(silent, 500); let due = last + step, still = 0
  let judging = false
  const watch = () => {
    const t = performance.now(), near = o.there; still += Math.max(0, t - due - 50)
    // none is thrown away while its host lives, unless it alone has stood still for long: then whoever passed it on has died
    const heardLast = Math.max(last, near ? near.heard : heard), came = near ? near.came : heard, end = Math.max(last + own, Math.min(last + own * longer, came + among)), left = (near ? end : Math.min(heardLast + silent, end)) + still - t
    if (left <= 0) return stop.abort(new Lost(url, 0, 'went silent', true, !!near, came > last && t - still - came < among))
    // silence is only a reason to ask whether the host is there
    if (near && !judging && heardLast + silent + still <= t) { judging = true; void near.alive(url, o.get, o.answer).then((yes) => { judging = false; if (!yes && Math.max(last, near.heard) === heardLast) stop.abort(new Lost(url, 0, 'went silent', true)) }) }
    const wait = Math.min(left, step) + 5; due = t + wait; bell = setTimeout(watch, wait)
  }
  o.signal?.addEventListener('abort', off, { once: true }); bell = setTimeout(watch, step)
  // a `get` or a body that does not listen to its signal is left behind all the same
  const over = new Promise<never>((_, no) => stop.signal.addEventListener('abort', () => no(ended(stop.signal)), { once: true })); over.catch(() => {})
  try {
    const r = await Promise.race([(o.get ?? fetch)(url, { signal: stop.signal, ...(past ? { cache: 'reload' as const } : {}), ...(had ? { headers: { range: `bytes=${had.n}-` } } : {}) }), over]); said()
    // the rest and nothing else: whatever does not fit is asked for anew from its beginning
    const rest = !!had && r.status === 206 && Number(r.headers.get('content-length')) === had.whole - had.n && !r.headers.get('content-encoding'); if (had && !rest) { parts.delete(name); if (r.status === 206 || r.status === 416) { void r.body?.cancel().catch(() => {}); throw new Lost(url, 0, 'gave another part than it was asked for') } }
    if (!r.ok) { void r.body?.cancel().catch(() => {}); throw new Lost(url, r.status, String(r.status)) }
    o.there?.serves(); const type = r.headers.get('content-type') ?? '', packed = squeezed || !!r.headers.get('content-encoding'), whole = packed ? 0 : rest ? had.whole : Number(r.headers.get('content-length')) || 0
    if (!r.body && !rest) { const body = await Promise.race([r.arrayBuffer(), over]); line.came(body.byteLength, { packed, whole: true }); return { body, type } }
    const from = r.body!.getReader(); let to: Uint8Array<ArrayBuffer> = rest ? had.b : new Uint8Array(whole || 65536), n = rest ? had.n : 0; if (rest) { parts.delete(name); proven = true }
    if (whole) sofar = { b: to, n, whole }
    for (;;) {
      const { done, value } = await Promise.race([from.read(), over]); if (done) break
      said(); o.there?.serves(); line.came(value.length, { packed }); ways.stir(); if (n + value.length > to.length) { const more = new Uint8Array(Math.max(to.length * 2, n + value.length)); more.set(to.subarray(0, n)); to = more }
      to.set(value, n); n += value.length; flowing.add(name); if (sofar) { sofar.b = to; sofar.n = n }
    }
    if (cutOff(to, n)) throw new Lost(url, 0, `broke off at ${n}`)
    if (n < whole) throw new Lost(url, 0, `broke off at ${n} of ${whole}`)
    sofar = null; parts.delete(name); if (rest) handing.over(url, to)
    return { body: n === to.length ? to.buffer : to.buffer.slice(0, n), type }
  } catch (e) {
    if (stop.signal.aborted) throw ended(stop.signal)
    if (had && !(e instanceof Lost)) had.vain = true
    throw e instanceof Lost ? e : new Lost(url, 0, String(e))
  } finally { clearTimeout(bell); o.signal?.removeEventListener('abort', off); flowing.delete(name); if (sofar && sofar.n >= WORTH && sofar.n < sofar.whole) keep(name, sofar) }
}
const pause = (ms: number, s?: AbortSignal) => new Promise<void>((ok, no) => { const off = () => { clearTimeout(t); no(ended(s!)) }, t = setTimeout(() => { s?.removeEventListener('abort', off); ok() }, ms); s?.addEventListener('abort', off, { once: true }) })

/** Tells the service worker that a download of this address is given up: it would else go on fetching it for nobody, 60 million bytes on one slow line. A helper has no way to it but by the page (helper.worker.ts). */
export const letting = { go: (url: string) => { try { navigator.serviceWorker?.controller?.postMessage({ type: 'LET_GO', url }) } catch { /* there is none */ } } }
/** The service worker keeps no part of a file, and what was put together out of two it has never seen: it is given the whole, for the next visit. */
export const handing = { over: (url: string, b: Uint8Array) => { if (url.includes('/pieces/')) return /* the browser's own store keeps those */; try { navigator.serviceWorker?.controller?.postMessage({ type: 'KEEP', url, body: b }) } catch { /* there is none */ } } }
/** At the CDN: twice, the second time past the service worker, as long as the host is there; and as often as it takes while it serves others, for the site would only put one more file on the same full line. Nothing, if the site is to be asked. */
async function there(url: string, o: Asking, from: Home) {
  for (let past = false, longer = 1, vain = 0; ; past = true) {
    const first = from.of(url); if (!first) return null
    try { return await once(first, { ...o, silent: Math.min(o.silent ?? QUIET, QUIET), among: o.among ?? o.silent ?? SILENT, there: from }, past, Home.packed(first), longer, url) } catch (e) {
      if (o.signal?.aborted && !past) letting.go(first) // nobody waits for it any more: the line is free for what is waited for
      if (o.signal?.aborted || !(e instanceof Lost)) throw e
      if (!e.passing) return null // it answers, and has not got this file
      if (!past) letting.go(first)
      if (e.others) { longer *= 2; continue }
      if (!(e.mute && !e.queued) && (await from.alive(url, o.get, o.answer))) { if (vain++) return null; continue }
      from.lost(e.status, true); return null
    }
  }
}
const SMALL = /\.json$|^\/api\//
async function asked(url: string, o: Asking) {
  const pauses = o.pauses ?? PAUSES, from = o.home ?? home, own = from.spare(url) ?? url, small = SMALL.test(url); let hangs = 0, fails = 0, longer = 1
  for (let k = 0; ; k++) {
    let others: boolean; if (o.signal?.aborted) throw ended(o.signal)
    let vain = false, dead = false; if (!small && !ways.enter()) await ways.turn(o.signal)
    try {
      // whatever is wrong at the CDN, the site has the same file (of the sculptures the small copies), and is asked in the same breath
      const got = !k && from.of(url) ? await there(url, o, from) : null; if (got) return got
      if (o.signal?.aborted) throw ended(o.signal)
      // a sculpture is nowhere else: it is asked for by way of the site, and given up for now where that host is silent still or has long been dead; it is asked for again quietly (rooms.ts)
      vain = from.hopeless(url); dead = vain && from.dead; if (dead && !from.probes()) throw new Lost(url, 0, 'its host is away', true)
      return await once(own, vain ? { ...o, silent: Math.min(o.silent ?? QUIET, QUIET), among: o.among ?? o.silent ?? SILENT, there: from } : o, k > 0, false, longer, own === url ? url : own /* a small copy goes on with nothing of the large one */)
    } catch (e) {
      if (!k && !small && !o.get && (o.signal?.aborted || (e instanceof Lost && e.passing))) letting.go(new URL(own, location.href).href)
      if (o.signal?.aborted || !(e instanceof Lost)) throw e
      if ((others = e.others)) longer *= 2 // it had not had its turn: that is no reason to do without it
      else if (vain && !e.queued) from.lost(e.status, e.mute)
      if (!others && ((vain && (dead || e.mute)) || !e.passing || (e.mute ? ++hangs >= (o.hangs ?? Infinity) : fails++ >= pauses.length && !(o.needed && performance.now() - heard < NOTHING)))) throw e
    } finally { if (!small) ways.leave() }
    await pause((others ? pauses[0] ?? 0 : pauses[k] ?? Math.min(LONGEST, (pauses.at(-1) ?? 0) * 2 ** (k - pauses.length + 1))) * (1 + 0.3 * Math.random()), o.signal)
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
