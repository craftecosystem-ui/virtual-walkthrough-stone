import { Soundscape, type Listener } from '../../src/stone/sound'
import { BANDS, decay, rooms, trace } from '../../src/stone/sound/rooms'
import { LOOPS, impulse, singles } from '../../src/stone/sound/synth'

const RATE = 48000, dB = (v: number) => +(20 * Math.log10(v + 1e-12)).toFixed(1)
const rms = (d: Float32Array, a = 0, b = d.length) => { let s = 0; for (let i = a; i < b; i++) s += d[i] * d[i]; return Math.sqrt(s / (b - a)) }
const peak = (d: Float32Array) => { let p = 0; for (const v of d) p = Math.max(p, Math.abs(v)); return p }
async function band(b: AudioBuffer, f: number) { const c = new OfflineAudioContext(1, b.length, b.sampleRate), s = c.createBufferSource(); s.buffer = b; let n: AudioNode = s; for (const [t, k] of [['highpass', f / 1.41], ['highpass', f / 1.41], ['lowpass', f * 1.41], ['lowpass', f * 1.41]] as const) { const q = c.createBiquadFilter(); q.type = t; q.frequency.value = k; n.connect(q); n = q } n.connect(c.destination); s.start(); return (await c.startRendering()).getChannelData(0) }

const api = {
  /** Decay time measured back out of the finished impulse, beside the traced one. */
  async echoes() {
    const out = []; for (const r of rooms()) { const a = await trace(r), t0 = performance.now(), b = await impulse(a, RATE), ms = performance.now() - t0, m = []
      for (const f of [500, 2000]) { const d = await band(b, f), n = Math.floor(d.length / 480), e = new Float32Array(n); for (let i = 0; i < n; i++) e[i] = rms(d, i * 480, (i + 1) * 480) ** 2; m.push(+decay(e).toFixed(2)) }
      const L = b.getChannelData(0), R = b.getChannelData(1); let x = 0, y = 0, z = 0; for (let i = 9600; i < L.length; i++) { x += L[i] * R[i]; y += L[i] ** 2; z += R[i] ** 2 }
      out.push({ room: r.id, traced: [a.t60[2], a.t60[4]].map((v) => +v.toFixed(2)), measured: m, reverbDb: dB(rms(L) * Math.sqrt(L.length)), wantDb: +(10 * Math.log10(BANDS.reduce((s, f, i) => s + (a.late[i].reduce((p, v) => p + v, 0) * ((i === 5 ? 12000 : f * 1.414) - (i ? f / 1.414 : 20))) / (RATE / 2), 0))).toFixed(1), peak: +peak(L).toFixed(3), earsAlike: +(x / Math.sqrt(y * z || 1)).toFixed(2), lateDb: await impulse({ ...a, early: [] }, RATE).then((q) => dB(rms(q.getChannelData(0)) * Math.sqrt(q.length))), bad: L.some((v) => !Number.isFinite(v)), tail: dB(peak(L.subarray(-480))), ms: Math.round(ms) }) } return out
  },
  /** The join of every loop against the rest of it. */
  async loops() {
    const out = []; for (const id of Object.keys(LOOPS) as (keyof typeof LOOPS)[]) { const t0 = performance.now(), b = await LOOPS[id](RATE), ms = performance.now() - t0, d = b.getChannelData(0), n = d.length, w = 960, around = Math.sqrt((rms(d, 0, w) ** 2 + rms(d, n - w, n) ** 2) / 2)
      const lv = []; for (let i = w; i < n - 2 * w; i += 2 * w) lv.push(rms(d, i, i + 2 * w)); lv.sort((p, q) => p - q)
      const jumps = new Float32Array(n - 1); for (let i = 1; i < n; i++) jumps[i - 1] = Math.abs(d[i] - d[i - 1]); jumps.sort(); const j = Math.abs(d[0] - d[n - 1])
      out.push({ id, s: +(n / RATE).toFixed(1), rms: dB(rms(d)), peak: +peak(d).toFixed(2), seamStep: +j.toFixed(4), p999: +jumps[Math.floor(n * 0.999)].toFixed(4), seamLevel: dB(around), usual: [dB(lv[Math.floor(lv.length * 0.05)]), dB(lv[Math.floor(lv.length * 0.95)])], ok: j <= jumps[n - 2] && around >= lv[0] * 0.7 && around <= lv.at(-1)! * 1.4, ms: Math.round(ms) }) }
    const s = await singles(RATE), clip: string[] = []; for (const [k, l] of [...Object.entries(s.steps), ['birds', s.birds], ...Object.entries(s.cues).map(([k, v]) => [k, [v]])] as [string, AudioBuffer[]][]) for (const b of l) { const d = b.getChannelData(0); if (peak(d) > 0.95 || Math.abs(d[0]) > 0.02 || Math.abs(d[d.length - 1]) > 0.02 || d.some((v) => !Number.isFinite(v))) clip.push(k) }
    return { out, clip }
  },
  /** The whole mix at a place: eight seconds: standing for five, then walking. */
  async visit(list: [string, Omit<Listener, 'speed' | 'dt'>][]) {
    const out = []; for (const [name, l] of list) { const T = 8, tp = performance.now(), c = new OfflineAudioContext(2, T * RATE, RATE), s = new Soundscape({ context: c }); s.update({ ...l, speed: 0, dt: 0 }); await s.start(); await s.ready; const prep = Math.round(performance.now() - tp)
      const dt = 2400 / RATE; for (let t = dt; t < T; t += dt) void c.suspend(t).then(() => { s.update({ ...l, speed: t > 5 ? 3 : 0, dt }); if (Math.abs(t - 7.2) < dt / 2) s.cue('lamp-on'); void c.resume() })
      const t0 = performance.now(), b = await c.startRendering(), ms = performance.now() - t0, d = b.getChannelData(0), e = b.getChannelData(1); s.dispose()
      out.push({ name, still: [dB(rms(d, 3 * RATE, 5 * RATE)), dB(rms(e, 3 * RATE, 5 * RATE))], walking: dB(rms(d, 6 * RATE, 7 * RATE)), peak: +Math.max(peak(d), peak(e)).toFixed(3), bad: d.some((v) => !Number.isFinite(v)), prep, realtimeShare: +(ms / T / 1000).toFixed(3) }) } return out
  },
  /** Live, as a visitor has it: longest block of the page's thread while everything is made, and walking through doors. */
  async live() {
    let worst = 0, over = 0, prev = performance.now(), go = true; const tick = () => { const n = performance.now(), d = n - prev; prev = n; worst = Math.max(worst, d); if (d > 50) over++; if (go) setTimeout(tick, 0) }; await new Promise((r) => setTimeout(r, 300)); prev = performance.now(); tick()
    const s = new Soundscape(), t0 = performance.now(); s.update({ x: 0, y: 1.66, z: 60, yaw: 0, zone: 'cleft', hour: 'day', speed: 0, dt: 0.016 }); await s.start(); await s.ready; const ready = performance.now() - t0, made = { worst: Math.round(worst), over }; worst = 0; over = 0
    let cost = 0, n = 0; for (const [x, z, zone] of [[0, 20, 'court'], [0, -60, 'hall'], [0, -110, 'stepwell'], [60, -4, 'nave'], [-109, -4, 'marble'], [0, -3, 'sanctum']] as const) for (let k = 0; k < 40; k++) { const a = performance.now(); s.update({ x, y: 1.66, z, yaw: k * 0.1, zone, hour: k > 20 ? 'night' : 'gold', speed: 3, dt: 0.016 }); cost += performance.now() - a; n++; await new Promise((r) => setTimeout(r, 16)) }
    for (const q of ['lamp-on', 'lamp-off', 'inspect-open', 'inspect-close', 'hour', 'select'] as const) s.cue(q); const was = s.running; s.mute(); await new Promise((r) => setTimeout(r, 1300)); const muted = s.running; s.mute(false); await new Promise((r) => setTimeout(r, 200)); const back = s.running
    Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); await new Promise((r) => setTimeout(r, 200)); const hidden = s.running; s.dispose(); go = false
    return { readyMs: Math.round(ready), made, walk: { worst: Math.round(worst), over }, updateMs: +(cost / n).toFixed(3), running: { was, muted, back, hidden } }
  },
}
;(window as unknown as { api: typeof api }).api = api
