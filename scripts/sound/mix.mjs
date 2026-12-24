/**
 * How loud is what in the museum at night? The soundscape itself (src/stone/sound) is played, faster than it is heard, to somebody who stands in one place of every room: once with the
 * crickets alone, once with everything else, and once whole. Needs Chrome, no server.
 *   npx tsx scripts/sound/mix.mjs <folder> [night | gold | day] [seconds, 24]
 * Prints for every room both loudnesses (LUFS as in ITU-R BS.1770, without its gate) and both at the pitch of a cricket, 3.5 to 6 kHz: all else on the mean, the crickets as
 * loud as in their loudest tenth, for a chirp is short; writes 30 seconds of Court, Rim and Descent.
 */
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import esbuild from 'esbuild'
import pp from 'puppeteer-core'
import * as P from '../../src/stone/world/plan.ts'
const [out = 'out', hour = 'night', secs = '24'] = process.argv.slice(2), here = path.resolve(import.meta.dirname, '../..'); fs.mkdirSync(out, { recursive: true })
const code = (await esbuild.build({ stdin: { contents: "import { Soundscape } from './src/stone/sound'; window.Soundscape = Soundscape", resolveDir: here, loader: 'ts' }, bundle: true, write: false, format: 'iife', define: { 'process.env.NODE_ENV': '"production"' } })).outputFiles[0].text
const web = http.createServer((q, r) => { const f = path.join(here, 'public', new URL(q.url, 'http://x').pathname); if (q.url === '/') { r.setHeader('content-type', 'text/html'); r.end('<!doctype html><title>mix</title>') } else if (f.startsWith(path.join(here, 'public')) && fs.existsSync(f) && fs.statSync(f).isFile()) r.end(fs.readFileSync(f)); else { r.statusCode = 404; r.end() } }); await new Promise((k) => web.listen(0, k))
const b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome'), headless: true, protocolTimeout: 900000, args: ['--no-sandbox'] }), p = await b.newPage(); p.on('pageerror', (e) => console.log('ERROR', e.message)); await p.goto(`http://localhost:${web.address().port}/`); await p.addScriptTag({ content: code })
/** One place, heard for so many seconds after four to settle. */
const play = (l, what, seconds, keep) => p.evaluate(async (l, what, seconds, keep) => {
  let seed = 7; Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const R = 44100, c = new OfflineAudioContext(2, R * (seconds + 4), R), s = new window.Soundscape({ context: c }); s.specs = Object.create(s.specs) // only the echo of the room one stands in
  if (what === 'crickets') s.voices = s.voices.filter((v) => v.id.startsWith('cricket')); if (what === 'rest') { s.voices = s.voices.filter((v) => !v.id.startsWith('cricket')); s.chirp = async () => {} }
  const at = { ...l, speed: 0, dt: 0.05 }; s.update(at); await s.start(); await s.ready; if (what === 'crickets') { for (const w of s.wind) w.g.disconnect(); s.wind = [] }
  for (let t = 0.05; t < seconds + 3.9; t += 0.05) c.suspend(t).then(async () => { s.update(at); await new Promise((k) => setTimeout(k)); void c.resume() })
  const a = await c.startRendering(), ch = [0, 1].map((k) => a.getChannelData(k).slice(R * 4))
  const measure = async (chain, tenth) => { const o = new OfflineAudioContext(2, ch[0].length, R), u = o.createBuffer(2, ch[0].length, R); ch.forEach((d, k) => u.copyToChannel(d, k)); const q = o.createBufferSource(); q.buffer = u; let n = q; for (const [type, f, Q, g] of chain) { const w = o.createBiquadFilter(); w.type = type; w.frequency.value = f; if (Q !== undefined) w.Q.value = Q; if (g) w.gain.value = g; n.connect(w); n = w } n.connect(o.destination); q.start(); const x = await o.startRendering(); let e = 0; if (tenth) { const w = R * 0.03, all = []; for (let i = 0; i + w <= ch[0].length; i += w) { let s = 0; for (const k of [0, 1]) for (const v of x.getChannelData(k).subarray(i, i + w)) s += v * v; all.push(s / w) } all.sort((a, b) => a - b); e = all[Math.floor(all.length * 0.9)] * ch[0].length } else for (const k of [0, 1]) for (const v of x.getChannelData(k)) e += v * v; return -0.691 + 10 * Math.log10(e / ch[0].length + 1e-12) }
  const loud = await measure([['highshelf', 1500, undefined, 4], ['highpass', 38, 0.5]]), high = await measure([['highpass', 3500, 0.7], ['highpass', 3500, 0.7], ['lowpass', 6000, 0.7], ['lowpass', 6000, 0.7]], what === 'crickets')
  let wav = null; if (keep) { const n = ch[0].length, v = new Int16Array(n * 2); for (let i = 0; i < n; i++) for (const k of [0, 1]) v[i * 2 + k] = Math.max(-1, Math.min(1, ch[k][i])) * 32767; let t = ''; const y = new Uint8Array(v.buffer); for (let i = 0; i < y.length; i += 32768) t += String.fromCharCode(...y.subarray(i, i + 32768)); wav = btoa(t) } s.dead = true; return { loud, high, wav }
}, l, what, seconds, keep)
const wave = (f, d) => { const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40); fs.writeFileSync(f, Buffer.concat([h, d])) }
const stood = (zone, x, z, floor, yaw = 0, name = zone) => ({ name, zone, x, y: P.groundY(x, z, floor) + P.EYE, z, yaw, hour })
const SPOTS = [...P.ZONES.map((z) => stood(z.id, z.arrive[0], z.arrive[1], z.floor)), stood('upper', 0, 35.5, P.RING.up, 0, 'upper, at a bay'), stood('nave', P.NAVE.x0 + 5, P.NAVE.zc, 0, -Math.PI / 2, 'nave, great window'), stood('stepwell', 24, -119, 0, 0, 'descent, its edge')]
console.log(`${hour}: LUFS of the crickets, of all else; and both at their pitch, 3.5 to 6 kHz`)
for (const l of SPOTS) { const a = await play(l, 'crickets', Number(secs), false), r = await play(l, 'rest', Number(secs), false), n = (v) => v.toFixed(1).padStart(7); console.log(l.name.padEnd(20), n(a.loud), n(r.loud), n(a.loud - r.loud), '  |', n(a.high), n(r.high), n(a.high - r.high)) }
if (hour === 'night') for (const [n, f] of [['court', 'court'], ['rim', 'rim'], ['descent, its edge', 'descent']]) { const w = await play(SPOTS.find((q) => q.name === n), 'whole', 30, true); wave(path.join(out, `${f}.wav`), Buffer.from(w.wav, 'base64')); console.log(f, 'whole', w.loud.toFixed(1), 'LUFS') }
await b.close(); web.close()
