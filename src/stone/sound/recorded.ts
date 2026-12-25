/**
 * Recorded sounds, where there are any (scripts/sound/make.mjs). Each is decoded, freed of the silence round it, brought to one
 * loudness, and, when a take holds many single events, cut into them. What is missing the museum makes itself.
 * All of it together is seconds of arithmetic, just when the museum has opened: it is done a few milliseconds at a time, so that no frame waits.
 */
import { given } from '../world/hush'
import { bytes, json } from '../engine/again'
export type Takes = Partial<Record<string, AudioBuffer[]>>
type Kind = 'cut' | 'loop' | 'one'

/** Milliseconds of work before the frames have their turn, and how many samples are done between two looks at the clock. */
const SPELL = 3, LOT = 16384
let began = 0
async function rest() { if (performance.now() - began < SPELL) return; await new Promise((r) => setTimeout(r)); await given(); began = performance.now() }
/** f(i) for every i below n, with rests. */
async function each(n: number, f: (from: number, to: number) => void) { for (let i = 0; i < n; i += LOT) { await rest(); f(i, Math.min(n, i + LOT)) } }
/** One recording at a time: many at once would each take their spell in the same frame. */
let queue: Promise<unknown> = Promise.resolve()
export const inTurn = <T,>(f: () => Promise<T>): Promise<T> => { const p = queue.then(f); queue = p.catch(() => {}); return p }

/** Where single events begin and end in a take: loud after quiet. Seconds. Exported for its test. */
export function events(d: Float32Array, rate: number): [number, number][] {
  const w = Math.round(rate * 0.01), n = Math.floor(d.length / w), e = new Float32Array(n); let top = 0
  for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < w; k++) s += d[i * w + k] ** 2; e[i] = Math.sqrt(s / w); top = Math.max(top, e[i]) }
  const on = top * 0.13, off = top * 0.022, out: [number, number][] = []; let a = -1, still = 0
  for (let i = 0; i < n; i++) { if (a < 0) { if (e[i] > on) { a = i; still = 0 } } else if (e[i] < off) { if (++still > 9) { if (i - still - a > 3) out.push([Math.max(0, a - 2) * 0.01, (i - still + 4) * 0.01]); a = -1 } } else still = 0 }
  if (a >= 0 && n - a > 3) out.push([Math.max(0, a - 2) * 0.01, n * 0.01])
  return out
}
async function part(c: BaseAudioContext, b: AudioBuffer, from: number, to: number, peak: number): Promise<AudioBuffer> {
  const r = b.sampleRate, o = Math.floor(from * r), n = Math.max(1, Math.min(b.length, Math.ceil(to * r)) - o), q = c.createBuffer(1, n, r), d = q.getChannelData(0), k = Math.min(n >> 1, Math.round(r * 0.004)), t = Math.min(n >> 1, Math.round(r * 0.03))
  const many = b.numberOfChannels; for (let ch = 0; ch < many; ch++) { const s = b.getChannelData(ch); await each(n, (i, z) => { for (; i < z; i++) d[i] += s[o + i] / many }) }
  let m = 1e-6; await each(n, (i, z) => { for (; i < z; i++) m = Math.max(m, Math.abs(d[i])) }); await each(n, (i, z) => { for (; i < z; i++) d[i] *= (peak / m) * Math.min(1, i / k, (n - 1 - i) / t) }); return q
}
/** A loop at the level the made ones have, its ends folded into each other so that no seam is heard. */
async function round(c: BaseAudioContext, b: AudioBuffer, rms: number): Promise<AudioBuffer> {
  const r = b.sampleRate, f = Math.min(Math.round(r * 0.6), b.length >> 2), n = b.length - f, q = c.createBuffer(1, n, r), d = q.getChannelData(0), m = new Float32Array(b.length)
  const many = b.numberOfChannels; for (let ch = 0; ch < many; ch++) { const s = b.getChannelData(ch); await each(m.length, (i, z) => { for (; i < z; i++) m[i] += s[i] / many }) }
  let e = 0; await each(n, (i, z) => { for (; i < z; i++) { const u = i / f; d[i] = i < f ? m[i] * Math.sin((u * Math.PI) / 2) + m[n + i] * Math.cos((u * Math.PI) / 2) : m[i]; e += d[i] * d[i] } }); const g = rms / Math.max(1e-6, Math.sqrt(e / n)); await each(n, (i, z) => { for (; i < z; i++) d[i] *= g }); return q
}
const LEVEL: Record<string, number> = { deep: 0.12, body: 0.12, spray: 0.1, plunge: 0.12, thread: 0.08, lap: 0.08, flame: 0.07, wind: 0.12, crickets: 0.05, rain: 0.09, under: 0.12 }
/** The same for a recording that keeps its width: both ears' sides, folded alike. */
export async function seamless(c: BaseAudioContext, b: AudioBuffer, rms: number): Promise<AudioBuffer> {
  const f = Math.min(Math.round(b.sampleRate * 1.5), b.length >> 2), n = b.length - f, many = b.numberOfChannels, q = c.createBuffer(many, n, b.sampleRate); let e = 0
  for (let ch = 0; ch < many; ch++) { const s = b.getChannelData(ch), d = q.getChannelData(ch); await each(n, (i, z) => { for (; i < z; i++) { const u = ((i / f) * Math.PI) / 2; d[i] = i < f ? s[i] * Math.sin(u) + s[n + i] * Math.cos(u) : s[i]; e += d[i] * d[i] } }) }
  const g = rms / Math.max(1e-6, Math.sqrt(e / (n * many))); for (let ch = 0; ch < many; ch++) { const d = q.getChannelData(ch); await each(n, (i, z) => { for (; i < z; i++) d[i] *= g }) } return q
}
export async function recorded(c: BaseAudioContext, base = '/sound/'): Promise<Takes> {
  const out: Takes = {}; if (typeof fetch === 'undefined' || typeof location === 'undefined') return out
  const idx = await json<Record<string, { kind: Kind; v: string }>>(base + 'index.json').catch(() => ({}))
  await Promise.all(Object.entries(idx).map(async ([n, { kind, v }]) => { try {
    const b = await c.decodeAudioData(await bytes(`${base}${n}.mp3?v=${v}`)); await inTurn(async () => {
    if (kind === 'loop' && n !== 'birds') { out[n] = [await round(c, b, LEVEL[n] ?? 0.1)]; return }
    // birdsong is kept as passages, each fading in and out, so that it comes from here and there and is never a loop
    if (n === 'birds') { const long = Math.min(5, b.duration / 2), many = Math.max(1, Math.floor((b.duration - long) / 2.5) + 1); const l: AudioBuffer[] = []; for (let i = 0; i < many; i++) { const q = await part(c, b, i * 2.5, i * 2.5 + long, 0.4), d = q.getChannelData(0), f = Math.round(q.sampleRate * 0.8); for (let k = 0; k < f && k < d.length; k++) { d[k] *= k / f; d[d.length - 1 - k] *= k / f } l.push(q) } out[n] = l; return }
    const mono = (await part(c, b, 0, b.duration, 1)).getChannelData(0); await rest(); const at = events(mono, b.sampleRate), l: AudioBuffer[] = []
    if (kind === 'one') l.push(await part(c, b, at[0]?.[0] ?? 0, at[at.length - 1]?.[1] ?? b.duration, 0.5)); else for (const [a, z] of at) if (z - a > 0.06) l.push(await part(c, b, a, Math.min(z, a + 4), 0.5))
    if (l.length) out[n] = l
  })  } catch { /* one lost sound is made instead */ } }))
  return out
}
