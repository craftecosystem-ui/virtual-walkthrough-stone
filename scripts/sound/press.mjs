/**
 * How soon is rain heard once it has been chosen? The soundscape in real time in Chrome, no server: rain is chosen, the first drop falls 1.3 s later and it rains in full 5 s after that, while the net holds the recordings back.
 *   npx tsx scripts/sound/press.mjs [seconds they are held back, default 12]
 * For a few places, the rain by itself beside everything else the place sounds with (its mean over eight seconds before the press; wind wanders too much to judge the sum): all of it as the ear weighs it, and only what lies above 2 kHz, where rain is told from wind.
 */
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import esbuild from 'esbuild'
import pp from 'puppeteer-core'
import * as P from '../../src/stone/world/plan.ts'
const hold = Number(process.argv[2] ?? 12) * 1000, here = path.resolve(import.meta.dirname, '../..'), pub = path.join(here, 'public')
const code = (await esbuild.build({ stdin: { contents: "import { Soundscape } from './src/stone/sound'; window.Soundscape = Soundscape", resolveDir: here, loader: 'ts' }, bundle: true, write: false, format: 'iife', define: { 'process.env.NODE_ENV': '"production"' } })).outputFiles[0].text
const web = http.createServer((q, r) => { const u = new URL(q.url, 'http://x').pathname, f = path.join(pub, u); if (u === '/') { r.setHeader('content-type', 'text/html'); r.end('<!doctype html><title>press</title>') } else if (f.startsWith(pub) && fs.existsSync(f) && fs.statSync(f).isFile()) setTimeout(() => r.end(fs.readFileSync(f)), u.startsWith('/sound/storm/') ? hold : 0); else { r.statusCode = 404; r.end() } }); await new Promise((k) => web.listen(0, k))
const b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome'), headless: true, protocolTimeout: 900000, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] })
/** early: rain is chosen so many seconds after the sound was switched on; otherwise when everything stands. */
const press = async (l, early) => { const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERROR', e.message)); await p.goto(`http://localhost:${web.address().port}/`); await p.addScriptTag({ content: code })
  const a = await p.evaluate(async (l, early) => {
    const c = new AudioContext(), d = new Float32Array(8192), ear = () => { const into = c.createGain(), sh = c.createBiquadFilter(), hp = c.createBiquadFilter(), high = c.createBiquadFilter(), m = c.createAnalyser(), h = c.createAnalyser(); m.fftSize = h.fftSize = 8192; sh.type = 'highshelf'; sh.frequency.value = 1500; sh.gain.value = 4; hp.type = 'highpass'; hp.frequency.value = 38; high.type = 'highpass'; high.frequency.value = 2000; into.connect(sh).connect(hp).connect(m); hp.connect(high).connect(h); return { into, read: () => [m, h].map((q) => { q.getFloatTimeDomainData(d); let e = 0; for (const v of d) e += v * v; return e / d.length }) } }, all = ear(), wet = ear(), tapped = new Set()
    const s = new window.Soundscape({ context: c }), list = []; let t0 = 0, begun = null, taken = null; const now = () => performance.now() / 1000
    const at = () => { const t = t0 ? now() - t0 : -1; return { ...l, speed: 0, dt: 0.05, chosen: t >= 0, rain: Math.min(1, Math.max(0, (t - 1.3) / 5)), storm: 0, gust: 0 } }
    s.update(at()); await s.start(); s.duckNode.connect(all.into); const beat = setInterval(() => { s.update(at()); for (const q of [s.drops, ...(s.beds ?? [])]) if (q && !tapped.has(q)) { tapped.add(q); q.g.connect(wet.into) } const t = t0 ? now() - t0 : -1; if (t0) { if (begun === null && s.drops) begun = t; if (taken === null && s.beds?.length) taken = t } list.push([t0 ? t : now() - 1e6, ...all.read(), ...wet.read()]) }, 50)
    if (early === null) { await s.ready; await new Promise((k) => setTimeout(k, 10000)) } else await new Promise((k) => setTimeout(k, early * 1000))
    const last = now() - 1e6; t0 = now(); while ((taken === null || now() - t0 < taken + 9) && now() - t0 < 90) await new Promise((k) => setTimeout(k, 200)); clearInterval(beat)
    const mean = (k, f) => { const q = list.filter(f); return -0.691 + 10 * Math.log10(q.reduce((n, e) => n + e[k], 0) / Math.max(1, q.length) + 1e-12) }, on = (k, u, v) => mean(k, ([t]) => t >= u && t < v)
    let step = 0; if (taken !== null) for (let u = taken - 0.5; u < taken + 5; u += 0.2) step = Math.max(step, Math.abs(on(3, u + 0.2, u + 0.4) - on(3, u, u + 0.2)))
    const rest = [1, 2].map((k) => mean(k, ([t]) => t < -1 && t > last - 8)), over = (u, v) => [3, 4].map((k, i) => on(k, u, v) - rest[i])
    return { state: c.state, begun, taken, rest, half: over(0.4, 0.65), one: over(0.9, 1.3), own: taken === null ? null : over(taken - 3, taken), real: taken === null ? null : over(taken + 5, taken + 9), step }
  }, l, early); await p.close(); return a }
const n = (v) => (v === null ? 'never' : v.toFixed(1)).padStart(7), SPOTS = P.ZONES.filter((z) => (process.env.ROOMS ?? 'cleft,court,rim,lotus,hall,nave,stepwell').split(',').includes(z.id)).map((z) => ({ zone: z.id, x: z.arrive[0], y: P.groundY(z.arrive[0], z.arrive[1], z.floor) + P.EYE, z: z.arrive[1], yaw: 0, hour: 'day' }))
const two = (q) => (q ? q.map(n).join('') : ' never')
console.log('everything else, LUFS and above 2 kHz | the rain over it, dB, and above 2 kHz: 0.5 s after the press, 1 s, in full with the museum\'s own, with the recordings | greatest step of the rain within 0.2 s as they take over | the rain begins, the recordings take over, s after the press')
for (const [l, early] of [...SPOTS.map((l) => [l, null]), [SPOTS[0], 0.5], [SPOTS[0], 3]]) { const a = await press(l, early); console.log((l.zone + (early === null ? '' : ` ${early} s after entering`)).padEnd(28), two(a.rest), ' |', two(a.half), ' |', two(a.one), ' |', two(a.own), ' |', two(a.real), ' |', n(a.step), ' |', a.begun?.toFixed(2) ?? 'never', a.taken?.toFixed(2) ?? 'never', a.state) }
await b.close(); web.close()
