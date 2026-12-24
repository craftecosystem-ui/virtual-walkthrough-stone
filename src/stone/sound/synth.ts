/**
 * Every sound in the museum, made here: no recordings, so nothing to license and almost nothing to download.
 * Heavy filtering runs in OfflineAudioContext (the browser's audio thread); loops written by hand yield every 4 ms.
 */
import { given } from '../world/hush'
import { BANDS, BIN, type Answer } from './rooms'

export const rest = () => new Promise<void>((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r() }; c.port2.postMessage(0) }).then(given)
const off = (ch: number, n: number, rate: number) => new OfflineAudioContext(ch, Math.max(1, Math.ceil(n)), rate)
const R = Math.random, between = (a: number, b: number) => a + (b - a) * R()

async function noise(rate: number, seconds: number, ch = 1): Promise<AudioBuffer> {
  const b = new AudioBuffer({ numberOfChannels: ch, length: Math.ceil(seconds * rate), sampleRate: rate })
  for (let c = 0; c < ch; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i += 65536) { const e = Math.min(d.length, i + 65536); for (let k = i; k < e; k++) d[k] = R() * 2 - 1; await rest() } }
  return b
}
type Filt = [BiquadFilterType, number, number?, number?]
const chain = (c: BaseAudioContext, from: AudioNode, f: Filt[]) => { let n = from; for (const [type, hz, q, gain] of f) { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = Math.min(hz, c.sampleRate * 0.45); if (q !== undefined) b.Q.value = q; if (gain !== undefined) b.gain.value = gain; n.connect(b); n = b } return n }

/* ------------------------------------------------------------------ the rooms' echoes */

/** Three quarters of the decay is kept (45 dB): what follows is under the sound of the room itself, and costs as much to compute.
 * Noise shaped band by band to the traced decay, with the first reflections laid in where and when they arrive. */
export async function impulse(a: Answer, rate: number): Promise<AudioBuffer> {
  const long = Math.max(0.25, a.seconds * 0.75), len = Math.ceil((long + 0.05) * rate), c = off(2, len, rate), src = await noise(rate, long + 0.05, 2), bins = Math.min(a.late[0].length, Math.ceil(long / BIN))
  const first = new AudioBuffer({ numberOfChannels: 2, length: Math.min(len, Math.ceil(rate * 0.9)), sampleRate: rate })
  BANDS.forEach((f, b) => {
    const s = c.createBufferSource(); s.buffer = src
    const g = c.createGain(), curve = new Float32Array(bins + 1)
    // white noise has variance 1/3; this makes the finished echo as loud, band by band, as the traced one
    const lo = b === 0 ? 20 : f / Math.SQRT2, hi = b === 5 ? Math.min(12000, rate / 2) : f * Math.SQRT2
    for (let i = 0; i < bins; i++) curve[i] = Math.sqrt((3 * a.late[b][i]) / (rate * BIN)) * (i > bins - 12 ? (bins - i) / 12 : 1)
    curve[bins] = 0
    g.gain.setValueCurveAtTime(curve, 0, bins * BIN)
    chain(c, s, [['highpass', lo, -5.33], ['highpass', lo, 2.32], ['lowpass', hi, -5.33], ['lowpass', hi, 2.32]]).connect(g).connect(c.destination); s.start()
  })
  const L = first.getChannelData(0), Rr = first.getChannelData(1)
  for (const e of a.early) { // smeared a little, as rough rock does; ears apart by time and shade
    const side = e.dir[0], g = Math.min(...e.gain), bright = e.gain[5] / (e.gain[1] || 1)
    for (const [d, s] of [[L, -side], [Rr, side]] as const) { const at = (e.t - s * 0.00031) * rate, amp = g * (0.75 + 0.25 * s), n = 26; let y = 0; for (let k = 0; k < n; k++) { const i = Math.round(at) + k; if (i < 0 || i >= d.length) continue; const x = k === 0 ? 0.8 : (R() - 0.5) * 0.7 * Math.exp(-k / 7); y += (x - y) * (0.35 + 0.6 * bright); d[i] += y * amp } }
  }
  const s = c.createBufferSource(); s.buffer = first; s.connect(c.destination); s.start()
  return c.startRendering()
}

/** Handing a long echo to the browser in one piece freezes the page while it is transformed; in slices it does not. */
export function slices(b: AudioBuffer, seconds = 1.7): AudioBuffer[] {
  const n = Math.round(seconds * b.sampleRate), out: AudioBuffer[] = []
  for (let i = 0; i < b.length; i += n) { const m = Math.min(n, b.length - i), q = new AudioBuffer({ numberOfChannels: 2, length: m, sampleRate: b.sampleRate }); for (let c = 0; c < 2; c++) q.copyToChannel(b.getChannelData(c).subarray(i, i + m), c); out.push(q) }
  return out
}

/* ------------------------------------------------------------------ loops */

/** Render, then fold the tail over the head at equal power: noise has no seam that way. */
async function loop(rate: number, seconds: number, draw: (c: OfflineAudioContext, noise: AudioBufferSourceNode) => AudioNode, fade = 0.6): Promise<AudioBuffer> {
  const n = Math.ceil(seconds * rate), f = Math.ceil(fade * rate), lead = Math.ceil(0.3 * rate), c = off(1, n + f + lead, rate), s = c.createBufferSource(); s.buffer = await noise(rate, seconds + fade + 0.4)
  draw(c, s).connect(c.destination); s.start(); const d = (await c.startRendering()).getChannelData(0), out = new AudioBuffer({ numberOfChannels: 1, length: n, sampleRate: rate }), o = out.getChannelData(0)
  o.set(d.subarray(lead, lead + n)); for (let i = 0; i < f; i++) { const u = ((i / f) * Math.PI) / 2; o[i] = d[lead + i] * Math.sin(u) + d[lead + n + i] * Math.cos(u) }
  return level(out, 0.1)
}
function level(b: AudioBuffer, rms: number, peak = 0.95): AudioBuffer {
  let s = 0, p = 0; for (let c = 0; c < b.numberOfChannels; c++) for (const v of b.getChannelData(c)) { s += v * v; p = Math.max(p, Math.abs(v)) }
  const k = Math.min(rms / Math.sqrt(s / (b.length * b.numberOfChannels) || 1), peak / (p || 1)); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= k }
  return b
}
/** Slow wander that ends where it began. */
function wander(param: AudioParam, seconds: number, mid: number, depth: number, turns: number[]) {
  const n = 256, v = new Float32Array(n), ph = turns.map(() => R() * 6.28); for (let i = 0; i < n; i++) v[i] = mid * (1 + (depth * turns.reduce((s, k, j) => s + Math.sin((i / (n - 1)) * 6.2832 * k + ph[j]), 0)) / turns.length); param.setValueCurveAtTime(v, 0, seconds)
}
const TAIL = 0.95
/** Air bubbles closing under water: each one rings at a pitch set by its size (Minnaert) and rises as it nears the surface. */
async function bubbles(rate: number, seconds: number, count: number, lo: number, hi: number, rise: number): Promise<AudioBuffer> {
  const n = Math.ceil(seconds * rate), b = new AudioBuffer({ numberOfChannels: 1, length: n, sampleRate: rate }), d = b.getChannelData(0); let mark = performance.now()
  for (let k = 0; k < count; k++) {
    const f = lo * (hi / lo) ** (R() ** 1.4), damp = 0.13 * f + 0.0072 * f ** 1.5, m = Math.min(n, Math.ceil((6 / damp) * rate)), at = Math.floor(R() * n), amp = between(0.15, 1) * (lo / f) ** 0.5, up = R() < 0.4 ? rise * damp : 0; let ph = 0
    for (let i = 0; i < m; i++) { const t = i / rate; ph += (6.28318 * f * (1 + up * t)) / rate; d[(at + i) % n] += Math.sin(ph) * Math.exp(-damp * t) * amp * Math.min(1, i / 24) } // written round the end: no seam
    if (performance.now() - mark > 4) { await rest(); mark = performance.now() }
  }
  return level(b, 0.08)
}

export const LOOPS = {
  // the great fall, in the layers a listener separates as they walk towards it
  deep: (r: number) => loop(r, 11, (c, s) => { const g = c.createGain(); wander(g.gain, 11 + TAIL, 1, 0.35, [3, 7, 11]); chain(c, s, [['lowpass', 70, 0.6], ['lowpass', 170, 0.6], ['highpass', 28, 0.7]]).connect(g); return g }),
  body: (r: number) => loop(r, 9.3, (c, s) => { const g = c.createGain(); wander(g.gain, 9.3 + TAIL, 1, 0.18, [5, 13, 29]); chain(c, s, [['highpass', 160, 0.6], ['lowpass', 900, 0.4], ['peaking', 420, 0.8, 4], ['highshelf', 2400, undefined, -5]]).connect(g); return g }),
  spray: (r: number) => loop(r, 7.7, (c, s) => { const g = c.createGain(); wander(g.gain, 7.7 + TAIL, 1, 0.22, [4, 17, 31]); chain(c, s, [['highpass', 2200, 0.5], ['peaking', 5200, 0.7, 3], ['lowpass', 11000, 0.5]]).connect(g); return g }),
  plunge: (r: number) => bubbles(r, 8.1, 2600, 180, 1500, 0.1),
  // a thread of water on stone
  thread: async (r: number) => { const a = await bubbles(r, 6.7, 620, 700, 3600, 0.18), b = await loop(r, 6.7, (c, s) => { const g = c.createGain(); wander(g.gain, 6.7 + TAIL, 0.6, 0.3, [6, 19]); chain(c, s, [['highpass', 1500, 0.6], ['lowpass', 7000, 0.5]]).connect(g); return g }); const x = a.getChannelData(0), y = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] += y[i] * 0.45; return level(a, 0.08) },
  lap: (r: number) => bubbles(r, 10.3, 520, 300, 1300, 0.22),
  // an oil flame: a soft unsteady breath, and now and then a tick
  flame: async (r: number) => { const b = await loop(r, 8.9, (c, s) => { const g = c.createGain(); wander(g.gain, 8.9 + TAIL, 1, 0.6, [23, 41, 67]); chain(c, s, [['lowpass', 380, 0.5], ['highpass', 70, 0.7]]).connect(g); return g }), d = b.getChannelData(0); for (let k = 0; k < 16; k++) { const at = Math.floor(R() * d.length), a = between(0.03, 0.16), w = between(0.0006, 0.003) * r; for (let i = 0; i < w * 6; i++) d[(at + i) % d.length] += (R() * 2 - 1) * a * Math.exp(-i / w) } return level(b, 0.07) },
  wind: (r: number) => loop(r, 13.1, (c, s) => { const g = c.createGain(); wander(g.gain, 13.1 + TAIL, 1, 0.3, [2, 5, 9]); const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.8; wander(f.frequency, 13.1 + TAIL, 330, 0.35, [3, 7]); s.connect(f); const l = chain(c, s, [['lowpass', 190, 0.5], ['highpass', 45, 0.6]]), k = c.createGain(); k.gain.value = 0.5; f.connect(k).connect(g); l.connect(g); return g }, 0.9),
  // steady rain on open stone: a fine hiss with single drops in front of it
  rain: async (r: number) => { const a = await bubbles(r, 9.7, 1500, 1400, 5200, 0.12), b = await loop(r, 9.7, (c, s) => { const g = c.createGain(); wander(g.gain, 9.7 + TAIL, 1, 0.16, [3, 8, 21]); chain(c, s, [['highpass', 900, 0.5], ['peaking', 3400, 0.6, 3], ['lowpass', 9500, 0.5]]).connect(g); return g }); const x = a.getChannelData(0), y = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = x[i] * 0.4 + y[i]; return level(a, 0.09) },
  // the same rain on a pool: every drop shuts a bubble in, and the many of them make a soft, bright chatter over a low wash
  'rain-water': async (r: number) => { const a = await bubbles(r, 8.7, 2600, 900, 6500, 0.16), b = await loop(r, 8.7, (c, s) => { const g = c.createGain(); wander(g.gain, 8.7 + TAIL, 1, 0.14, [3, 7, 19]); chain(c, s, [['highpass', 350, 0.5], ['peaking', 1100, 0.6, 3], ['lowpass', 4200, 0.5]]).connect(g); return g }); const x = a.getChannelData(0), y = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] += y[i] * 0.6; return level(a, 0.09) },
  // and on leaves: dull pats, each leaf with a note of its own, over a rustle
  'rain-leaves': async (r: number) => { const b = await loop(r, 9.1, (c, s) => { const g = c.createGain(); wander(g.gain, 9.1 + TAIL, 1, 0.3, [4, 11, 27]); chain(c, s, [['highpass', 1300, 0.5], ['lowpass', 5200, 0.5]]).connect(g); return g }), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] *= 0.45; for (let k = 0; k < 900; k++) { const at = Math.floor(R() * d.length), a = between(0.05, 0.3) * R(), w = between(0.0015, 0.005) * r, f = between(260, 1500); let y = 0; for (let i = 0; i < w * 6; i++) { y += (R() * 2 - 1 - y) * 0.3; d[(at + i) % d.length] += (y * 0.8 + Math.sin((6.28318 * f * i) / r) * 0.5) * a * Math.exp(-i / w) * Math.min(1, i / 12) } if (k % 64 === 0) await rest() } return level(b, 0.09) },
  // from within the mountain: a far, low rush, and now and then a drop that has found its way in
  'rain-within': async (r: number) => { const b = await loop(r, 12.3, (c, s) => { const g = c.createGain(); wander(g.gain, 12.3 + TAIL, 1, 0.3, [2, 5, 11]); chain(c, s, [['highpass', 90, 0.6], ['lowpass', 420, 0.5], ['lowpass', 700, 0.5]]).connect(g); return g }), d = b.getChannelData(0); level(b, 0.09); for (let k = 0; k < 5; k++) { const at = Math.floor(((k + between(0.1, 0.9)) / 5) * d.length), f = between(700, 1500), a = between(0.05, 0.12); for (let i = 0; i < 0.09 * r; i++) { const t = i / r; d[(at + i) % d.length] += Math.sin(6.28318 * f * (1 + 2.4 * t) * t) * a * Math.exp(-t * 55) * Math.min(1, i / 30) } } return b },
  // water coming down a wall from a full gutter and breaking on the floor
  gutter: async (r: number) => { const a = await bubbles(r, 7.3, 1500, 380, 2600, 0.14), b = await loop(r, 7.3, (c, s) => { const g = c.createGain(); wander(g.gain, 7.3 + TAIL, 1, 0.28, [5, 13, 23]); chain(c, s, [['highpass', 500, 0.6], ['peaking', 1500, 0.8, 4], ['lowpass', 6000, 0.5]]).connect(g); return g }); const x = a.getChannelData(0), y = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] += y[i] * 0.7; return level(a, 0.09) },
  // field crickets: three or four wing strokes to a chirp, near 4.5 kHz, several insects not quite together
  crickets: async (r: number) => {
    const T = 8.4, n = Math.ceil(T * r), b = new AudioBuffer({ numberOfChannels: 1, length: n, sampleRate: r }), d = b.getChannelData(0)
    for (let q = 0; q < 4; q++) { const f = between(4150, 4900), N = Math.round(T * between(1.9, 2.6)), amp = between(0.25, 1), st = R() < 0.5 ? 3 : 4; for (let k = 0; k < N; k++) for (let p = 0; p < st; p++) { const at = Math.floor(((k + between(-0.03, 0.03)) / N) * n + p * 0.036 * r + q * 9000), m = Math.floor(0.021 * r); for (let i = 0; i < m; i++) { const u = i / m; d[(((at + i) % n) + n) % n] += Math.sin((6.28318 * f * i) / r) * Math.sin(Math.PI * u) ** 1.3 * amp * (0.6 + 0.2 * p) } } await rest() }
    return level(b, 0.05)
  },
  // one field cricket by itself: three to five strokes of the wings to a chirp, each a clear tone that sinks a little; bouts of chirps with rests between them, never quite even
  chirps: async (r: number) => {
    const T = 19.7, n = Math.ceil(T * r), b = new AudioBuffer({ numberOfChannels: 1, length: n, sampleRate: r }), d = b.getChannelData(0), f = 4550; let at = 0.4, left = 7
    while (at < T - 0.6) {
      const st = R() < 0.6 ? 4 : R() < 0.5 ? 3 : 5, loud = between(0.75, 1), tone = f * between(0.992, 1.008)
      for (let p = 0; p < st; p++) { const o = Math.floor((at + p * between(0.0345, 0.0365)) * r), m = Math.floor(between(0.017, 0.021) * r), a = loud * (0.45 + 0.55 * Math.min(1, (p + 1) / 3)); let ph = 0; for (let i = 0; i < m && o + i < n; i++) { const u = i / m; ph += (6.28318 * tone * (1.018 - 0.045 * u)) / r; d[o + i] += (Math.sin(ph) + 0.09 * Math.sin(2 * ph)) * Math.sin(Math.PI * u ** 0.7) ** 1.4 * a } }
      at += between(0.4, 0.52); if (--left <= 0) { left = Math.round(between(4, 13)); at += between(1.1, 3.4) } await rest()
    }
    return level(b, 0.05)
  },
} satisfies Record<string, (rate: number) => Promise<AudioBuffer>>
export type LoopId = keyof typeof LOOPS

/**
 * One clap of thunder, `away` metres off, never the same twice. A flash is kilometres of crooked channel, and all of it sounds at once; what is nearest is heard first and the rest comes after,
 * softer and duller by the way it has gone. So a near one tears and then rolls, and of a far one only the roll is left. The mountain answers a second or two later.
 */
export async function thunder(rate: number, away: number, power: number, pause: () => Promise<void> = rest): Promise<AudioBuffer> {
  const S = 28, at: { r: number; a: number }[] = [], walk = (x: number, y: number, z: number, n: number, up: number, side: number, loud: number) => {
    let dx = side, dy = up, dz = 0; for (let k = 0; k < n; k++) { dx = 0.86 * dx + 0.14 * side + between(-0.42, 0.42); dy = 0.86 * dy + 0.14 * up + between(-0.3, 0.3); dz = 0.86 * dz + between(-0.42, 0.42); const l = Math.hypot(dx, dy, dz) || 1, r = Math.max(40, Math.hypot(x, y, z)); x += (dx / l) * S; y = Math.max(2, y + (dy / l) * S); z += (dz / l) * S
      const along = Math.abs((dx * x + dy * y + dz * z) / (l * r)); at.push({ r, a: loud * (1.15 - along) ** 1.5 * Math.exp(between(-0.9, 0.9)) }) } return [x, y, z] as const } // a stretch that lies square to the ear is heard as one blow, one that runs away from it is drawn out
  const top = walk(away, 0, 0, Math.round(90 + 40 * power), 1, 0, 1); walk(...top, Math.round(50 + 90 * power), 0.05, R() < 0.5 ? 1 : -1, 0.8); walk(away, 900, 0, 25, 0.4, 0.8, 0.5)
  const near = Math.min(...at.map((q) => q.r)), long = Math.min(13, (Math.max(...at.map((q) => q.r)) - near) / 343 + 4.5), n = Math.ceil(long * rate), CUTS = [9000, 4200, 2100, 1100], parts = CUTS.map(() => new Float32Array(n))
  for (const [k, q] of at.entries()) {
    const o = Math.floor(((q.r - near) / 343) * rate), m = Math.floor(between(0.007, 0.012) * (1 + q.r / 1800) * rate), hz = 3.4e6 / q.r, band = parts[hz > 4200 ? 0 : hz > 1700 ? 1 : hz > 750 ? 2 : 3], a = (q.a * near) / q.r
    for (let i = 0; i < m && o + i < n; i++) band[o + i] += (1 - (2 * i) / m) * a * (0.35 + 1.3 * R()) // the shock: up at once, down through nought, and back
    if (k % 60 === 0) await pause()
  }
  const c = off(1, n, rate), sum = c.createGain(), back = c.createGain(); sum.connect(c.destination); back.gain.value = 0.45
  parts.forEach((d, i) => { const b = new AudioBuffer({ numberOfChannels: 1, length: n, sampleRate: rate }); b.getChannelData(0).set(d); const s = c.createBufferSource(); s.buffer = b; const w = chain(c, s, [['lowpass', CUTS[i], 0.5], ['highpass', 55, 0.6], ['peaking', 420, 0.5, 11], ['highshelf', 1500, undefined, 5]]); w.connect(sum); w.connect(back); s.start() })
  // what the cliffs round about send back, duller each time, and the ground's own rumble under it all
  for (const [t, g, hz] of [[0.42, 0.5, 900], [0.97, 0.42, 600], [1.7, 0.34, 420], [2.6, 0.24, 320]]) { const d = c.createDelay(4), v = c.createGain(); d.delayTime.value = t * between(0.85, 1.15); v.gain.value = g; chain(c, back.connect(d), [['lowpass', hz, 0.5]]).connect(v).connect(sum) }
  const rum = c.createBufferSource(), rg = c.createGain(); rum.buffer = await noise(rate, long); chain(c, rum, [['lowpass', 300, 0.5], ['highpass', 60, 0.6]]).connect(rg).connect(sum); rum.start()
  { const N = Math.ceil(long * 20), e = new Float32Array(N); let y = 0; for (let i = 0; i < N; i++) { let s = 0; const from = Math.floor((i / 20) * rate); for (const d of parts) for (let j = from; j < Math.min(n, from + rate / 20); j += 7) s += Math.abs(d[j]); y = Math.max(s / (rate / 140), y * 0.9); e[i] = y } const m = Math.max(...e) || 1; for (let i = 0; i < N; i++) e[i] = 0.9 * Math.sqrt(e[i] / m) * near ** -0.1; e[0] = 0; rg.gain.setValueCurveAtTime(e, 0, long) }
  const b = await c.startRendering(), d = b.getChannelData(0); const w = Math.round(0.3 * rate); let p = 1e-6; for (let i = 0; i < n; i += w >> 1) { let s = 0; const m = Math.min(n, i + w); for (let j = i; j < m; j++) s += d[j] * d[j]; p = Math.max(p, Math.sqrt(s / w)) } const tail = Math.min(n, Math.round(1.6 * rate)); for (let i = 0; i < n; i++) d[i] = Math.tanh((d[i] / p) * 0.7) * Math.min(1, (n - 1 - i) / tail)
  return b
}

/* ------------------------------------------------------------------ single sounds */

const buf = (rate: number, seconds: number) => { const b = new AudioBuffer({ numberOfChannels: 1, length: Math.ceil(seconds * rate), sampleRate: rate }); return [b, b.getChannelData(0)] as const }
/** A struck slab: the uneven overtones of a free stone bar, each dying at its own rate. */
function struck(rate: number, f: number, seconds: number, hard = 1): AudioBuffer {
  const [b, d] = buf(rate, seconds); [[1, 1, 1], [2.756, 0.5, 0.55], [5.404, 0.26 * hard, 0.3], [8.933, 0.12 * hard, 0.16]].forEach(([m, a, l], j) => { if (f * m > rate * 0.42) return; const w = (6.28318 * f * m) / rate, q = Math.exp(-6.9 / (seconds * l * rate)), c = Math.cos(w) * q, s = Math.sin(w) * q; let x = Math.cos(j) * a, y = Math.sin(j) * a; for (let i = 0; i < d.length; i++) { d[i] += y; const n = x * c - y * s; y = x * s + y * c; x = n } })
  for (let i = 0; i < Math.min(d.length, 48); i++) d[i] *= i / 48; const e = Math.floor(0.03 * rate); for (let i = 0; i < e; i++) d[d.length - 1 - i] *= i / e
  return level(b, 1, 0.5)
}
export type Ground = 'stone' | 'marble' | 'grit' | 'wet'
/** One footfall: heel, a low knock from the floor, then the sole rolling off with whatever grit is under it. */
function step(rate: number, g: Ground): AudioBuffer {
  const [b, d] = buf(rate, 0.34), S = { stone: [0.5, 0.30, 0.45], marble: [0.95, 0.16, 0.30], grit: [0.22, 0.75, 0.25], wet: [0.4, 0.5, 0.35] }[g], [click, scuff, knock] = S, hz = between(95, 135), toe = Math.floor(between(0.075, 0.105) * rate); let lp = 0, l2 = 0
  for (let i = 0; i < d.length; i++) {
    const t = i / rate, x = R() * 2 - 1; lp += (x - lp) * (g === 'marble' ? 0.5 : 0.26); l2 += (lp - l2) * 0.03
    let v = (lp - l2) * click * Math.exp(-t * 330) * 1.6 + Math.sin(6.28318 * hz * t * (1 - t * 1.2)) * knock * Math.exp(-t * 46) * Math.min(1, t * 900)
    if (i > toe) { const q = (i - toe) / rate, grain = g === 'grit' ? (R() < 0.05 ? 2.6 : 0.35) : 1; v += (lp - l2) * scuff * grain * Math.min(1, q * 60) * Math.exp(-q * (g === 'grit' ? 22 : 34)) * 0.8 }
    if (g === 'wet') v += Math.sin(6.28318 * (900 + 5200 * t) * t) * 0.10 * Math.exp(-Math.max(0, t - 0.03) * 60) * (t > 0.03 ? 1 : 0)
    d[i] = v * Math.min(1, i / 40) * Math.min(1, (d.length - i) / (0.02 * rate))
  }
  return level(b, 1, 0.5)
}
/** A bird's phrase: clear whistles falling or trilling, never the same twice. Not a portrait of any species. */
function phrase(rate: number, k: number): AudioBuffer {
  const fall = k % 3 === 0, n = fall ? 9 : k % 3 === 1 ? 4 : 13, [b, d] = buf(rate, fall ? 2.6 : 1.7); let at = 0.02, f = between(3300, 4700)
  for (let q = 0; q < n; q++) { const len = fall ? 0.10 + q * 0.014 : k % 3 === 1 ? between(0.09, 0.2) : 0.045, f1 = f * (fall ? 0.80 : between(0.85, 1.2)), m = Math.floor(len * rate), o = Math.floor(at * rate); let ph = 0; for (let i = 0; i < m && o + i < d.length; i++) { const u = i / m; ph += (6.28318 * (f + (f1 - f) * u * u)) / rate; d[o + i] += (Math.sin(ph) + 0.08 * Math.sin(2 * ph)) * Math.sin(Math.PI * u) ** 1.2 * (fall ? 1 - q * 0.07 : 0.8) } at += len + (fall ? 0.05 + q * 0.018 : k % 3 === 1 ? 0.09 : 0.035); f *= fall ? 0.885 : k % 3 === 1 ? between(0.82, 1.2) : 1 }
  return level(b, 1, 0.5)
}
function lampSound(rate: number, on: boolean): AudioBuffer {
  const [b, d] = buf(rate, on ? 1.3 : 0.6); let lp = 0
  for (let i = 0; i < d.length; i++) { const t = i / rate; lp += (R() * 2 - 1 - lp) * 0.09; const breath = on ? Math.min(1, Math.max(0, t - 0.10) * 9) * Math.exp(-Math.max(0, t - 0.2) * 3.4) : Math.exp(-t * 11) * Math.min(1, t * 80); d[i] = lp * breath * 0.9 * Math.min(1, (d.length - i) / (0.05 * rate)) }
  if (on) for (const [f, a, k] of [[2140, 0.16, 16], [3390, 0.10, 22], [5230, 0.05, 30]]) for (let i = 0; i < d.length; i++) { const t = i / rate; d[i] += Math.sin(6.28318 * f * t) * a * Math.exp(-t * k) * Math.min(1, t * 700) }
  return level(b, 1, 0.45)
}
/** The carver's tools, as the demonstrations use them. */
export type Work = 'chisel' | 'saw' | 'drill' | 'polish' | 'split' | 'wheel'
export const WORK: readonly Work[] = ['chisel', 'saw', 'drill', 'polish', 'split', 'wheel']
/** Rubbing and cutting sounds: noise between two pitches, breathing as the tool moves. `swell` runs over 0 to 1. */
function rubbed(rate: number, seconds: number, lo: number, hi: number, grain: number, swell: (u: number, t: number) => number): AudioBuffer {
  const [b, d] = buf(rate, seconds), a = 1 - Math.exp((-6.28318 * hi) / rate), c = 1 - Math.exp((-6.28318 * lo) / rate); let x = 0, y = 0, z = 0, g = 1
  for (let i = 0; i < d.length; i++) { const t = i / rate, u = i / d.length; if (i % 37 === 0) g = 1 - grain + grain * 2 * R(); x += ((R() * 2 - 1) * g - x) * a; y += (x - y) * a; z += (y - z) * c; d[i] = (y - z) * swell(u, t) * Math.min(1, t * 90, (seconds - t) * 40) }
  return level(b, 0.12, 0.6)
}
function tool(rate: number, w: Work): AudioBuffer {
  if (w === 'saw') return rubbed(rate, 0.72, 900, 5200, 0.7, (u) => Math.sin(Math.PI * u) ** 0.7)
  if (w === 'drill') return rubbed(rate, 0.9, 700, 3800, 0.5, (u, t) => Math.sin(Math.PI * u) ** 0.4 * (0.45 + 0.55 * Math.sin(6.28318 * 31 * t) ** 2))
  if (w === 'polish') return rubbed(rate, 0.85, 350, 2400, 0.25, (u) => Math.sin(Math.PI * u) ** 1.6)
  if (w === 'wheel') return rubbed(rate, 1.4, 90, 700, 0.35, (u, t) => Math.sin(Math.PI * u) ** 0.5 * (0.7 + 0.3 * Math.sin(6.28318 * 5.5 * t)))
  // steel on stone: a tick with a short dull ring, then the chips; a split is the same blow, deep, with the crack running after it
  const split = w === 'split', [b, d] = buf(rate, split ? 1.5 : 0.34), f = split ? 74 : between(1500, 2100); let lp = 0, l2 = 0
  for (let i = 0; i < d.length; i++) {
    const t = i / rate, n = R() * 2 - 1; lp += (n - lp) * (split ? 0.3 : 0.55); l2 += (lp - l2) * 0.06
    let v = (lp - l2) * Math.exp(-t * (split ? 38 : 210)) * 1.4 + Math.sin(6.28318 * f * t) * Math.exp(-t * (split ? 9 : 62)) * (split ? 0.8 : 0.34) + (split ? 0 : Math.sin(6.28318 * f * 2.31 * t) * Math.exp(-t * 95) * 0.16)
    if (t > 0.05) v += R() < (split ? 0.02 * Math.exp(-(t - 0.05) * 3.2) : 0.006 * Math.exp(-(t - 0.05) * 14)) ? n * (split ? 0.9 : 0.4) : 0
    d[i] = v * Math.min(1, i / 12, (d.length - i) / (0.02 * rate))
  }
  return level(b, 1, 0.5)
}
export async function tools(rate: number) { const out = {} as Record<Work, AudioBuffer[]>; for (const w of WORK) { out[w] = []; for (let k = 0; k < 3; k++) { out[w].push(tool(rate, w)); await rest() } } return out }
export type Cue = 'lamp-on' | 'lamp-off' | 'inspect-open' | 'inspect-close' | 'hour' | 'select' | 'seal'
/** `seal` is a recording; without it a plain click is heard. */
type Made = Exclude<Cue, 'seal'>
/** Into the water: a slap, the hollow the body leaves closing with a low gulp, then drops falling back. `size` 0 to 1. */
function plunge(rate: number, size: number): AudioBuffer {
  const T = 0.5 + 1.7 * size, [b, d] = buf(rate, T); let lp = 0, l2 = 0; const drops = [...Array(Math.round(10 + 50 * size))].map(() => [between(0.12, T * 0.85), between(500, 2600), between(0.02, 0.09)])
  for (let i = 0; i < d.length; i++) { const t = i / rate, open = 0.05 + 0.4 * Math.exp(-t * (7 - 4 * size)); lp += (R() * 2 - 1 - lp) * open; l2 += (lp - l2) * 0.02; d[i] = (lp - l2) * (Math.exp(-t * (9 - 6 * size)) + 0.25 * Math.exp(-t * 2.4)) * Math.min(1, t * 400) + Math.sin(6.28318 * (70 + 90 * t) * t) * 0.35 * size * Math.exp(-((t - 0.16) ** 2) / 0.006) }
  for (const [at, f, a] of drops) { const o = Math.floor(at * rate), n = Math.floor(0.04 * rate); for (let i = 0; i < n && o + i < d.length; i++) { const t = i / rate; d[o + i] += Math.sin(6.28318 * (f + f * 9 * t) * t) * a * Math.exp(-t * 90) * Math.min(1, t * 900) } }
  const e = Math.floor(0.06 * rate); for (let i = 0; i < e; i++) d[d.length - 1 - i] *= i / e
  return level(b, 1, 0.5)
}
export async function singles(rate: number) {
  const steps = {} as Record<Ground, AudioBuffer[]>; for (const g of ['stone', 'marble', 'grit', 'wet'] as const) { steps[g] = []; for (let k = 0; k < 6; k++) { steps[g].push(step(rate, g)); if (k % 2) await rest() } }
  const birds: AudioBuffer[] = []; for (let k = 0; k < 6; k++) { birds.push(phrase(rate, k)); await rest() }
  const cues = {} as Record<Made, AudioBuffer>; const make: Record<Made, () => AudioBuffer> = { 'lamp-on': () => lampSound(rate, true), 'lamp-off': () => lampSound(rate, false), 'inspect-open': () => struck(rate, 392, 2.4, 0.8), 'inspect-close': () => struck(rate, 294, 1.5, 0.5), hour: () => struck(rate, 147, 4.2, 0.6), select: () => struck(rate, 784, 0.5, 0.4) }
  for (const k of Object.keys(make) as Made[]) { cues[k] = make[k](); await rest() }
  const splash: AudioBuffer[] = []; for (const s of [0.12, 0.2, 0.5, 0.65, 0.95, 1]) { splash.push(plunge(rate, s)); await rest() }
  return { steps, birds, cues, splash }
}
