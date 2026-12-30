/**
 * Whether a long visit fills the memory: the same rooms, round and round, and what is held each time the same place is reached again. No picture is taken in between.
 *   node scripts/look/laps.mjs https://carved-mountain.vercel.app [high] [minutes] [out folder]
 * TOUCH=1: as a device held in the hand, on which the scans' pictures are packed. The heap is cleared of what nobody holds before it is read (page, and what lies outside the heap), and the
 * browser's own processes are asked of the system (page, graphics), so that what no counter of the page knows is seen as well.
 */
import { execSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import pp from 'puppeteer-core'
const [base = 'https://carved-mountain.vercel.app', tier = 'high', minutes = '15', out = 'laps'] = process.argv.slice(2), win = process.platform === 'win32', rest = (ms) => new Promise((k) => setTimeout(k, ms)); fs.mkdirSync(out, { recursive: true })
const b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? (win ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome'), headless: true, protocolTimeout: 900000, args: ['--mute-audio', '--no-sandbox', '--ignore-gpu-blocklist', '--use-angle=' + (process.platform === 'darwin' ? 'metal' : win ? 'd3d11' : 'default')] })
const p = await b.newPage(); await p.setViewport({ width: 1280, height: 720 }); let lost = false; p.on('pageerror', (e) => console.log('page error', e.message.slice(0, 300))); p.on('error', (e) => { lost = true; console.log('the page is gone', e.message) })
if (process.env.TOUCH) await p.evaluateOnNewDocument(`{ const was = matchMedia.bind(window); window.matchMedia = (q) => (/pointer: *coarse/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : was(q)) }`)
await p.evaluateOnNewDocument((q) => localStorage.setItem('stone.prefs', JSON.stringify({ quality: q, seen: true, sound: false })), tier)
await p.goto(`${base}/gallery?nolive&noanalytics&autostart&noarrival&lang=en&quality=${tier}`, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__museum?.store.getState().phase === 'entered', { timeout: 600000, polling: 500 })
const c = await p.createCDPSession(); await c.send('HeapProfiler.enable'); const sys = await (await b.target().createCDPSession()), MB = (n) => Math.round(n / 1e6)
const processes = async () => { try { const { processInfo } = await sys.send('SystemInfo.getProcessInfo'), l = win ? [] : execSync('ps -axo pid=,rss=').toString().trim().split('\n').map((x) => x.trim().split(/\s+/).map(Number)), of = new Map(l), sum = (t) => Math.round(processInfo.filter((x) => x.type === t).reduce((m, x) => m + (of.get(x.id) ?? 0), 0) / 1024); return { page: sum('renderer'), chip: sum('GPU') } } catch (e) { return { error: e.message } } }
/** What the page can count of itself. The engine's own maps and lists by name, so that one that grows says which it is. */
const held = () => p.evaluate(() => {
  const m = window.__museum, e = m.engine, l = [...e.placed.values()], i = e.gl.info, k = [...e.rooms.kept.values()], lists = {}, seen = new Set()
  const size = (v) => (Array.isArray(v) || ArrayBuffer.isView(v) ? v.length : v instanceof Map || v instanceof Set ? v.size : null)
  const look = (o, name, deep) => { if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o); for (const [f, v] of Object.entries(o)) { const n = size(v); if (n !== null) lists[`${name}${f}`] = n; else if (deep && v && typeof v === 'object' && !(v instanceof Node) && !v.isObject3D && !v.isMaterial && !v.isTexture && !(v instanceof WebGL2RenderingContext)) look(v, `${name}${f}.`, deep - 1) } }
  look(e, '', 2); let nodes = 0; e.scene.traverse(() => nodes++)
  return { zone: m.store.getState().zone, textures: i.memory.textures, geometries: i.memory.geometries, programs: i.programs.length, nodes, near: l.filter((q) => q.near).length, whole: l.filter((q) => q.full).length, files: k.length, filesMB: Math.round(k.reduce((n, x) => n + x.byteLength, 0) / 1e6), store: e.rooms.store, packed: e.packer?.done?.pictures ?? null, packedIdle: e.packer?.idle ?? null, lists, lost: e.gl.getContext().isContextLost() } })
const row = async (what) => { await c.send('HeapProfiler.collectGarbage'); await rest(300); await c.send('HeapProfiler.collectGarbage'); const h = await c.send('Runtime.getHeapUsage'), dom = await c.send('Memory.getDOMCounters'), o = { what, minute: +((Date.now() - T0) / 60000).toFixed(1), heapMB: MB(h.usedSize), outsideMB: MB(h.backingStorageSize ?? 0), listeners: dom.jsEventListeners, dom: dom.nodes, ...(await processes()), ...(await held()) }; rows.push(o); const { lists, ...few } = o; console.log(JSON.stringify(few)); return o }
const way = [['white gallery', -60.94, -1.34, 4], ['ring', -13.6, 40.47, 0], ['court', 0, 31, 0], ['bazaar', -44.64, 27.26, 90], ['moon', -32, -83, 0], ['hall', 0, -58.5, 0]], rows = [], T0 = Date.now(), laps = [], end = T0 + +minutes * 60000
const calm = async (most = 25000) => { const t = Date.now(); for (let n = 0; n < 3 && Date.now() - t < most; ) { n = (await p.evaluate(() => { const e = window.__museum.engine; return !e.busy && e.whole && (e.packer?.idle ?? true) })) ? n + 1 : 0; await rest(500) } }
await rest(5000); await row('come in'); let minute = 1
for (let lap = 1; Date.now() < end && !lost; lap++) for (const [name, x, z, yaw] of way) { if (lost) break
  await p.evaluate((...a) => window.__museum.teleport(...a), x, z, yaw, 0); await calm()
  await p.evaluate((x, z) => { window.__museum.engine.visitor.set({ to: { x: x + 4, y: 0, z: z + 4 } }) }, x, z); await rest(4000) // some steps on foot, as anybody takes
  if (name === way[0][0]) { const o = await row(`lap ${lap}, ${name}`); laps.push(o) } else if (Date.now() - T0 > minute * 60000) await row(name); while (Date.now() - T0 > minute * 60000) minute++ }
const say = (f, l = laps) => l.map((o) => o[f]).join(' '); console.log(`\nat the same place, lap by lap (${laps.length}):`); for (const f of ['minute', 'heapMB', 'outsideMB', 'page', 'chip', 'textures', 'geometries', 'programs', 'nodes', 'files', 'filesMB', 'near', 'whole', 'packed', 'listeners', 'dom']) console.log(f.padEnd(12), say(f))
// what is larger at every lap after the second than at the one before, or ends clearly larger
const later = laps.slice(2), names = Object.keys(later.at(-1)?.lists ?? {}), grown = names.map((n) => [n, later.map((o) => o.lists[n] ?? 0)]).filter(([, l]) => l.at(-1) > l[0] && l.every((v, i) => !i || v >= l[i - 1])); console.log('\nlists that only grow from the third lap on:'); for (const [n, l] of grown.sort((x, y) => y[1].at(-1) - y[1][0] - (x[1].at(-1) - x[1][0])).slice(0, 40)) console.log(n.padEnd(44), l.join(' '))
fs.writeFileSync(path.join(out, `laps-${tier}${process.env.TOUCH ? '-touch' : ''}.json`), JSON.stringify({ rows })); await b.close()
