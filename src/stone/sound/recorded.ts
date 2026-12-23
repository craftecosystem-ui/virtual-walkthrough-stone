/**
 * Recorded sounds, where there are any (scripts/sound/make.mjs). Each is decoded, freed of the silence round it, brought to one
 * loudness, and, when a take holds many single events, cut into them. What is missing the museum makes itself.
 */
export type Takes = Partial<Record<string, AudioBuffer[]>>
type Kind = 'cut' | 'loop' | 'one'

/** Where single events begin and end in a take: loud after quiet. Seconds. Exported for its test. */
export function events(d: Float32Array, rate: number): [number, number][] {
  const w = Math.round(rate * 0.01), n = Math.floor(d.length / w), e = new Float32Array(n); let top = 0
  for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < w; k++) s += d[i * w + k] ** 2; e[i] = Math.sqrt(s / w); top = Math.max(top, e[i]) }
  const on = top * 0.13, off = top * 0.022, out: [number, number][] = []; let a = -1, still = 0
  for (let i = 0; i < n; i++) { if (a < 0) { if (e[i] > on) { a = i; still = 0 } } else if (e[i] < off) { if (++still > 9) { if (i - still - a > 3) out.push([Math.max(0, a - 2) * 0.01, (i - still + 4) * 0.01]); a = -1 } } else still = 0 }
  if (a >= 0 && n - a > 3) out.push([Math.max(0, a - 2) * 0.01, n * 0.01])
  return out
}
function part(c: BaseAudioContext, b: AudioBuffer, from: number, to: number, peak: number): AudioBuffer {
  const r = b.sampleRate, o = Math.floor(from * r), n = Math.max(1, Math.min(b.length, Math.ceil(to * r)) - o), q = c.createBuffer(1, n, r), d = q.getChannelData(0), k = Math.min(n >> 1, Math.round(r * 0.004)), t = Math.min(n >> 1, Math.round(r * 0.03))
  for (let ch = 0; ch < b.numberOfChannels; ch++) { const s = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] += s[o + i] / b.numberOfChannels }
  let m = 1e-6; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < n; i++) d[i] *= (peak / m) * Math.min(1, i / k, (n - 1 - i) / t); return q
}
/** A loop at the level the made ones have, its ends folded into each other so that no seam is heard. */
function round(c: BaseAudioContext, b: AudioBuffer, rms: number): AudioBuffer {
  const r = b.sampleRate, f = Math.min(Math.round(r * 0.6), b.length >> 2), n = b.length - f, q = c.createBuffer(1, n, r), d = q.getChannelData(0), m = new Float32Array(b.length)
  for (let ch = 0; ch < b.numberOfChannels; ch++) { const s = b.getChannelData(ch); for (let i = 0; i < m.length; i++) m[i] += s[i] / b.numberOfChannels }
  let e = 0; for (let i = 0; i < n; i++) { const u = i / f; d[i] = i < f ? m[i] * Math.sin((u * Math.PI) / 2) + m[n + i] * Math.cos((u * Math.PI) / 2) : m[i]; e += d[i] * d[i] } const g = rms / Math.max(1e-6, Math.sqrt(e / n)); for (let i = 0; i < n; i++) d[i] *= g; return q
}
const LEVEL: Record<string, number> = { deep: 0.12, body: 0.12, spray: 0.1, plunge: 0.12, thread: 0.08, lap: 0.08, flame: 0.07, wind: 0.12, crickets: 0.05, rain: 0.09, under: 0.12 }
export async function recorded(c: BaseAudioContext, base = '/sound/'): Promise<Takes> {
  const out: Takes = {}; if (typeof fetch === 'undefined' || typeof location === 'undefined') return out
  const idx = (await fetch(base + 'index.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({}))) as Record<string, { kind: Kind; v: string }>
  await Promise.all(Object.entries(idx).map(async ([n, { kind, v }]) => { try {
    const b = await c.decodeAudioData(await fetch(`${base}${n}.mp3?v=${v}`).then((r) => { if (!r.ok) throw new Error(n); return r.arrayBuffer() }))
    if (kind === 'loop' && n !== 'birds') { out[n] = [round(c, b, LEVEL[n] ?? 0.1)]; return }
    // birdsong is kept as passages, each fading in and out, so that it comes from here and there and is never a loop
    if (n === 'birds') { const long = Math.min(5, b.duration / 2), many = Math.max(1, Math.floor((b.duration - long) / 2.5) + 1); out[n] = Array.from({ length: many }, (_, i) => { const q = part(c, b, i * 2.5, i * 2.5 + long, 0.4), d = q.getChannelData(0), f = Math.round(q.sampleRate * 0.8); for (let k = 0; k < f && k < d.length; k++) { d[k] *= k / f; d[d.length - 1 - k] *= k / f } return q }); return }
    const mono = part(c, b, 0, b.duration, 1).getChannelData(0), at = events(mono, b.sampleRate); out[n] = kind === 'one' ? [part(c, b, at[0]?.[0] ?? 0, at[at.length - 1]?.[1] ?? b.duration, 0.5)] : at.filter(([a, z]) => z - a > 0.06).map(([a, z]) => part(c, b, a, Math.min(z, a + 4), 0.5)); if (!out[n]!.length) delete out[n]
  } catch { /* one lost sound is made instead */ } }))
  return out
}
