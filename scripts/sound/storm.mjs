/**
 * Rain and storm as they are heard, room by room: the soundscape itself, played faster than it is heard to somebody who stands still. Needs Chrome, no server.
 *   npx tsx scripts/sound/storm.mjs <folder>
 * Prints for every room how loud it is dry, in the rain and in the storm (LUFS as in ITU-R BS.1770, without its gate) and how far a near, a middle and a far clap stand out of the storm (the loudest second against the storm's own level);
 * writes a clear night, a night of rain and 60 seconds of storm with three flashes, 500, 1400 and 2700 metres off, for a few places (HEAR).
 */
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import esbuild from 'esbuild'
import pp from 'puppeteer-core'
import * as P from '../../src/stone/world/plan.ts'
const [out = 'out'] = process.argv.slice(2), here = path.resolve(import.meta.dirname, '../..'), pub = path.join(here, 'public'); fs.mkdirSync(out, { recursive: true })
const code = (await esbuild.build({ stdin: { contents: "import { Soundscape } from './src/stone/sound'; window.Soundscape = Soundscape", resolveDir: here, loader: 'ts' }, bundle: true, write: false, format: 'iife', define: { 'process.env.NODE_ENV': '"production"' } })).outputFiles[0].text
const web = http.createServer((q, r) => { const f = path.join(pub, new URL(q.url, 'http://x').pathname); if (q.url === '/') { r.setHeader('content-type', 'text/html'); r.end('<!doctype html><title>storm</title>') } else if (f.startsWith(pub) && fs.existsSync(f) && fs.statSync(f).isFile()) r.end(fs.readFileSync(f)); else { r.statusCode = 404; r.end() } }); await new Promise((k) => web.listen(0, k))
const b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome'), headless: true, protocolTimeout: 900000, args: ['--no-sandbox'] }), p = await b.newPage(); p.on('pageerror', (e) => console.log('ERROR', e.message))
/** flashes: [second, metres, power, yaw]; ten seconds go by first, for the gutters to fill. */
const play = async (l, rain, storm, seconds, flashes, keep, mute = false) => { await p.goto(`http://localhost:${web.address().port}/`); await p.addScriptTag({ content: code }) /* a fresh page each time: one that keeps every room's sounds runs out of memory */; return p.evaluate(async (l, rain, storm, seconds, flashes, keep, mute) => {
  let seed = 7; Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const R = 44100, WAIT = 10, c = new OfflineAudioContext(2, R * (seconds + WAIT), R), s = new window.Soundscape({ context: c }); s.specs = Object.create(s.specs); if (mute) s.carry = (q) => { q.g.gain.value = 0; q.e.gain.value = 0 } // the claps come, but unheard: what they are heard over
  const at = (t) => ({ ...l, speed: 0, dt: 0.05, rain, storm, gust: storm * (0.5 + 0.5 * Math.sin(t * 0.9 + 1.3 * Math.sin(t * 0.37))) ** 2 }); s.update(at(0)); await s.start(); await s.ready; if (rain) { s.gather(); await s.weather.ready; for (let k = 0; k < 600 && s.weather.packed.size < 13; k++) await new Promise((q) => setTimeout(q, 50)) } const left = [...flashes]
  for (let t = 0.05; t < seconds + WAIT - 0.1; t += 0.05) c.suspend(t).then(async () => { s.update(at(t)); while (left.length && t >= WAIT + left[0][0]) { const [, away, power, yaw] = left.shift(); s.moment({ k: 'flash', away, power, yaw }); await new Promise((k) => setTimeout(k, 1200)) } await new Promise((k) => setTimeout(k, t < 0.5 ? 150 : 0)); void c.resume() })
  const a = await c.startRendering(), ch = [0, 1].map((k) => a.getChannelData(k).slice(R * WAIT)), o = new OfflineAudioContext(2, ch[0].length, R), u = o.createBuffer(2, ch[0].length, R); ch.forEach((d, k) => u.copyToChannel(d, k))
  const q = o.createBufferSource(), sh = o.createBiquadFilter(), hp = o.createBiquadFilter(); q.buffer = u; sh.type = 'highshelf'; sh.frequency.value = 1500; sh.gain.value = 4; hp.type = 'highpass'; hp.frequency.value = 38; hp.Q.value = 0.5; q.connect(sh).connect(hp).connect(o.destination); q.start(); const x = await o.startRendering()
  const w = R, parts = []; for (let i = 0; i + w <= ch[0].length; i += w / 10) { let e = 0; for (const k of [0, 1]) for (const v of x.getChannelData(k).subarray(i, i + w)) e += v * v; parts.push(e / w) }
  const lufs = (e) => -0.691 + 10 * Math.log10(e + 1e-12); let wav = null, peak = 0; for (const d of ch) for (const v of d) peak = Math.max(peak, Math.abs(v))
  if (keep) { const n = ch[0].length, v = new Int16Array(n * 2); for (let i = 0; i < n; i++) for (const k of [0, 1]) v[i * 2 + k] = Math.max(-1, Math.min(1, ch[k][i])) * 32767; let t = ''; const y = new Uint8Array(v.buffer); for (let i = 0; i < y.length; i += 32768) t += String.fromCharCode(...y.subarray(i, i + 32768)); wav = btoa(t) }
  s.dead = true; return { loud: lufs(parts.reduce((a, e) => a + e, 0) / parts.length), parts: parts.map(lufs), peak, wav }
}, l, rain, storm, seconds, flashes, keep, mute) }
const wave = (f, d) => { const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40); fs.writeFileSync(f, Buffer.concat([h, d])) }
const n = (v) => v.toFixed(1).padStart(7), SPOTS = P.ZONES.map((z) => ({ zone: z.id, x: z.arrive[0], y: P.groundY(z.arrive[0], z.arrive[1], z.floor) + P.EYE, z: z.arrive[1], yaw: 0, hour: 'day' })).filter((q) => !process.env.ROOMS || process.env.ROOMS.split(',').includes(q.zone))
console.log('LUFS dry, in the rain, in the storm; how far a clap 500 m, one 1400 m and one 2700 m off stand out of the storm; the near one over what has stepped back for it, in its loudest second; the highest peak')
for (const l of SPOTS) { const dry = await play(l, 0, 0, 8, [], false), rain = await play(l, 1, 0, 8, [], false), storm = await play(l, 1, 1, 8, [], false), clap = async (d) => { const a = await play(l, 1, 1, 14, [[0, d, 0.8, 0.8]], false); return [Math.max(...a.parts) - storm.loud, a.peak, a.parts] }, near = await clap(500), middle = await clap(1400), far = await clap(2700), under = (await play(l, 1, 1, 14, [[0, 500, 0.8, 0.8]], false, true)).parts, top = near[2].indexOf(Math.max(...near[2])); console.log(l.zone.padEnd(10), n(dry.loud), n(rain.loud), n(storm.loud), '  |', n(near[0]), n(middle[0]), n(far[0]), '  |', n(near[2][top] - under[top]), '  |', Math.max(near[1], middle[1], far[1]).toFixed(2)) }
// for listening, all by night: a clear night, steady rain, and the storm with its three claps
for (const l of SPOTS.filter((q) => (process.env.HEAR ?? 'court,cleft,hall').split(',').includes(q.zone))) for (const [what, rain, storm, seconds, flashes] of [['clear', 0, 0, 25, []], ['rain', 1, 0, 25, []], ['storm', 1, 1, 60, [[2, 500, 0.9, 0.9], [17, 1400, 0.8, -1.2], [31, 2700, 0.8, 2.4]]]]) {
  const w = await play({ ...l, hour: 'night' }, rain, storm, seconds, flashes, true); wave(path.join(out, `${l.zone}-night-${what}.wav`), Buffer.from(w.wav, 'base64')); console.log(l.zone, what, n(w.loud), 'LUFS')
}
await b.close(); web.close()
