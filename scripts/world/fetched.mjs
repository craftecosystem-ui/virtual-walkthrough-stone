/** Every file each kind of machine fetches on a visit, as the engine asks for them; for the promises of budget.mjs and the walks of scripts/look/lead.mjs. */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { PIECES } from '../../src/stone/world/collection.ts'
import { OUTSET, shown, SIGHT } from '../../src/stone/engine/ahead.ts'
import { Sight, stoneName } from '../../src/stone/engine/sight.ts'
import * as P from '../../src/stone/world/plan.ts'

export const KINDS = ['low', 'medium', 'high']
/** The host packs bare stone once more on the way, to this share; pictures and light are packed already. */
const HOST = 0.45, roomOf = (k) => (k === 'pillars' ? 'hall' : k.replace('+', ''))
/** The files as they are served; another world than the committed one is looked at with PUBLIC_DIR. */
export const PUBLIC = path.resolve(process.env.PUBLIC_DIR ?? path.join(import.meta.dirname, '../../public'))

/** The table of what is seen from where; none, if it was not worked out for the stone that lies there. */
export function table(pub = PUBLIC) { const f = path.join(pub, 'world/sight.bin'); if (!fs.existsSync(f)) return undefined; const b = zlib.gunzipSync(fs.readFileSync(f)), s = new Sight(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), man = JSON.parse(fs.readFileSync(path.join(pub, 'world/manifest.json'), 'utf8')); return man.sight && s.stone === stoneName(man) ? s : undefined }

/** Every address a machine of this kind asks for: `before` the doors open, then room by room `first` (what it needs to stand complete) and `then` (what shows from near by), and what is brought only as one walks up to a work: `close`. */
export function lists(kind, pub = PUBLIC, sight = table(pub)) {
  const man = JSON.parse(fs.readFileSync(path.join(pub, 'world/manifest.json'), 'utf8')), scatter = JSON.parse(fs.readFileSync(path.join(fs.existsSync(path.join(pub, 'world/scatter.json')) ? pub : HERE, 'world/scatter.json'), 'utf8')), has = (u) => fs.existsSync(path.join(pub, u)) || fs.existsSync(path.join(HERE, u)), FIRST = shown(sight, P.ZONES.find((z) => z.id === 'cleft'), OUTSET, P.SEES), small = kind === 'low', first = {}, works = {}, then = {}, close = [], put = (m, z, ...f) => (m[z] ??= []).push(...f)
  const before = ['/world/manifest.json', '/world/touch.bin', '/world/sight.bin', '/world/scatter.json', '/pieces/full.json', '/pieces/steps.json', ...Object.values(scatter).map((d) => '/world/' + d.file)].filter(has)
  for (let k = 0; k < 9; k++) for (const m of 'chn') before.push(`/world/s${k}${m}.${kind === 'high' ? '2k' : '1k'}.webp`)
  for (const h of ['day', 'gold', 'night']) before.push(`/world/sky-${h}.${kind === 'high' ? '4k' : '2k'}.webp`)
  before.push(`/world/moon.${kind === 'high' ? '1k' : '512'}.webp`)
  for (const [k, c] of Object.entries(man.chunks)) { const z = roomOf(k); if (z in P.SEES) put(first, z, '/world/' + c.file); else before.push('/world/' + c.file) }
  for (const [z, r] of Object.entries(man.rooms ?? {})) { put(first, z, ...[r.lightSmall, ...(r.relief ? [r.reliefSmall] : []), ...r.repeats.flatMap((q) => q.copies.map((c) => c.file))].map((f) => '/world/' + f)); if (!small) put(then, z, ...[r.light, ...(r.relief ? [r.relief] : [])].map((f) => '/world/' + f)) }
  for (const p of PIECES) { const z = P.SLOT_BY_ID[p.slot]?.zone; if (!z || !has(p.model + '.glb')) continue; put(works, z, p.model + '.far.glb'); { const s = P.SLOT_BY_ID[p.slot], [x, y] = P.ZONES.find((q) => q.id === 'cleft').arrive; if (FIRST.includes(z) && Math.hypot(s.x - x, s.z - y) < SIGHT + 45) before.push(p.model + '.far.glb') }; if (small) close.push(p.model + '.glb'); else put(then, z, p.model + '.glb'); close.push(...[p.model + '.steps', ...(small ? [] : [p.model + '.full.glb', p.model + '.full.steps'])].filter(has)) }
  before.push(...FIRST.flatMap((z) => first[z] ?? []), ...(then.cleft ?? []).filter((f) => f.endsWith('.ktx2')))
  put(then, 'frieze', ...[4, 5, 6, 7].map((k) => `/world/carve${k}.webp`))
  return { before: [...new Set(before)], first, works, then, close: [...new Set(close)] }
}
/** Of a world that lies elsewhere (PUBLIC_DIR) its manifest and table are enough: what a room's files weigh stands in the manifest, and the rest is taken from the committed one. */
const HERE = path.resolve(import.meta.dirname, '../../public'), told = new Map(), bytes = (u, pub) => { const f = path.join(pub, u); if (fs.existsSync(f)) return fs.statSync(f).size; let m = told.get(pub); if (!m) told.set(pub, (m = new Map(Object.values(JSON.parse(fs.readFileSync(path.join(pub, 'world/manifest.json'), 'utf8')).rooms ?? {}).flatMap((q) => q.files.map((x) => ['/world/' + x.file, x.bytes]))))); return m.get(u) ?? (fs.existsSync(path.join(HERE, u)) ? fs.statSync(path.join(HERE, u)).size : fs.statSync(path.join(HERE, 'world', fs.readdirSync(path.join(HERE, 'world')).find((n) => n.split('.')[0] === path.basename(u).split('.')[0]) ?? u)).size) }
/** What a file weighs on the way, in millions of bytes. */
export const weight = (u, pub = PUBLIC) => (bytes(u, pub) / 1e6) * (/^\/world\/(?!prop-).*\.glb$/.test(u) ? HOST : 1)
export const sum = (files, pub = PUBLIC) => [...new Set(files)].reduce((n, u) => n + weight(u, pub), 0)
/** Everything one machine can come to fetch on a visit that walks up to every work. */
export const visit = ({ before, first, works, then, close }) => [...new Set([...before, ...[first, works].flatMap((m) => Object.values(m)).flat(), ...Object.values(then).flat(), ...close])]

/** Width, height and number of levels of a packed picture. */
export const packed = (file) => { const b = Buffer.alloc(48), h = fs.openSync(file, 'r'); fs.readSync(h, b, 0, 48, 0); fs.closeSync(h); return { w: b.readUInt32LE(20), h: b.readUInt32LE(24), levels: b.readUInt32LE(40) } }
/** What is fetched twice, or by a machine too small for it. `rooms`: of the manifest; `look`: a packed picture's measures. */
export function twice(kind, files, rooms, look) {
  const wrong = [], has = new Set(files); for (const [z, r] of Object.entries(rooms)) for (const [fine, rest] of [[r.light, r.lightSmall], ...(r.relief ? [[r.relief, r.reliefSmall]] : [])]) {
    if (kind === 'low') { if (has.has('/world/' + fine)) wrong.push(`${z}: a small machine fetches ${fine}`); continue }
    const a = look(fine), b = look(rest); if (a.levels !== 1 || b.w * 2 !== a.w || b.h * 2 !== a.h) wrong.push(`${z}: ${fine} holds points that ${rest} brings as well`) }
  const names = files.map((f) => f.replace(/\.(1k|2k|4k)\.webp$/, '')), seen = new Set(); names.forEach((n, i) => { if (n === files[i]) return; if (seen.has(n)) wrong.push(`${n} in two sizes`); seen.add(n) }); return wrong
}
