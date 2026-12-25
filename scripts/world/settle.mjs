/**
 * What is done once to the gathered rooms (light.mjs --gather) before they are looked at: the walls are cut into patches (patches.mjs), and the light of their
 * corners goes into files of its own (corners.mjs).
 *   npx tsx scripts/world/settle.mjs [folder]
 */
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import { parted } from './corners.mjs'
import { mixed, patched, SKIN } from './patches.mjs'
import { plucked, SURPLUS } from './pluck.mjs'
import { tucked, TUCKS } from './tuck.mjs'
import { met, MEETS } from './meet.mjs'
import { hemmed, HEMS } from './hems.mjs'
import { aproned } from './aprons.mjs'
import { seamed, SEAMS } from './seams.mjs'
import { BANDS, closed } from './bands.mjs'
import { LIPS, sunk } from './lips.mjs'
import { RIMS, rimmed } from './rims.mjs'
import { browed } from './brows.mjs'
import { exchanged } from './browlight.mjs'
import { sided } from './sides.mjs'
import { DOMES, rounded } from './round.mjs'

await MeshoptDecoder.ready; await MeshoptEncoder.ready
const dir = path.resolve(process.argv[2] ?? path.join(import.meta.dirname, '../../public/world')), MAN = path.join(dir, 'manifest.json'), man = JSON.parse(fs.readFileSync(MAN, 'utf8')), sum = [0, 0, 0, 0], sha = (b) => createHash('sha1').update(b).digest('hex').slice(0, 8)
/** Aprons behind open edges (aprons.mjs) and edges divided where a neighbour's corner lies on them (seams.mjs): each once for every room: `joined` and `aproned` in the list say that it is done. The aprons' edges are those of the divided stone. */
const APRONS = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'aprons.json'), 'utf8'))
const joined = (k, c, file) => { if (!c.cells || !c.patches) return file; let now = file; const list = APRONS[k] ?? []
  for (const [what, r] of [...SEAMS.filter((q) => q.chunk === k && !c.joined).map((q) => [q.what, () => seamed(now, c, q)]), ['aprons', () => (list.length && !c.aproned ? aproned(now, c, list) : null)]]) { const q = r(); if (!q?.born.length) continue
    if (c.corners) { const f = path.join(dir, c.corners), T = 12, all = new Uint8Array(q.verts * T); MeshoptDecoder.decodeVertexBuffer(all.subarray(0, c.verts * T), c.verts, T, fs.readFileSync(f)); q.born.forEach(([a, b, share], i) => { for (let n = 0; n < T; n++) all[(c.verts + i) * T + n] = n ? Math.round(all[a * T + n] + (all[b * T + n] - all[a * T + n]) * share) : all[a * T] })
      const body = Buffer.from(MeshoptEncoder.encodeVertexBuffer(all, q.verts, T)), name = `${k}-corners.${sha(body)}.bin`; for (const o of Object.values(man.rooms)) for (const e of o.files) if (e.file === c.corners) Object.assign(e, { file: name, bytes: body.length }); fs.unlinkSync(f); fs.writeFileSync(path.join(dir, name), body); c.corners = name }
    now = q.file; Object.assign(c, { verts: q.verts, indices: q.indices, cells: q.cells, patches: q.patches }); console.log(what === 'aprons' ? `${k}: ${q.laid} aprons laid behind open edges${q.lost ? `, LEFT OUT ${q.lost}: this stone has no such edges, look for them anew` : ''}` : `${k}, ${what}: ${q.split} faces divided at a neighbour's corner, ${q.more.join(' and ')} more than before; ${q.left} corners only needles could reach`) }
  c.joined = 1; if (list.length) c.aproned = 1; return now }
/** The kiosks' domes on the curve their rings mean (round.mjs). Where the light of the corners lies in a file of its own already, the new ones get theirs there. */
const curved = (k, c, file) => { const domes = DOMES.filter((d) => d.chunk === k), r = domes.length ? rounded(file, c, domes) : null; if (!r?.split) return file
  if (c.corners) { const f = path.join(dir, c.corners), T = 12, all = new Uint8Array(r.verts * T); MeshoptDecoder.decodeVertexBuffer(all.subarray(0, c.verts * T), c.verts, T, fs.readFileSync(f)); r.born.forEach(([a, b], i) => { for (let q = 0; q < T; q++) all[(c.verts + i) * T + q] = q ? Math.round((all[a * T + q] + all[b * T + q]) / 2) : all[a * T] })
    const body = Buffer.from(MeshoptEncoder.encodeVertexBuffer(all, r.verts, T)), name = `${k}-corners.${sha(body)}.bin`; for (const q of Object.values(man.rooms)) for (const e of q.files) if (e.file === c.corners) Object.assign(e, { file: name, bytes: body.length }); fs.unlinkSync(f); fs.writeFileSync(path.join(dir, name), body); c.corners = name }
  Object.assign(c, { verts: r.verts, indices: r.indices, ...(r.cells ? { cells: r.cells } : {}), ...(r.patches ? { patches: r.patches } : {}) }); console.log(`${k}: ${r.found} domes of kiosks rounded, ${r.split} faces divided, ${r.more} more than before`); return r.file }
{ const c = man.chunks.terrain, f = path.join(dir, c.file), old = fs.readFileSync(f), now = curved('terrain', c, old); if (now !== old) { fs.unlinkSync(f); c.file = `terrain.${sha(now)}.glb`; fs.writeFileSync(path.join(dir, c.file), now) } }
{ const c = man.chunks.terrain; if (!c.cells) { const f = path.join(dir, c.file), r = patched(fs.readFileSync(f), { ...c, cells: [[0, c.indices]] }, SKIN); Object.assign(c, { cells: [[0, c.indices]], patches: r.patches }); fs.unlinkSync(f); c.file = `terrain.${sha(r.file)}.glb`; fs.writeFileSync(path.join(dir, c.file), r.file); console.log(`the mountain's skin: ${r.patches[0][0].length} patches`) } }
/** Without the surplus faces, and the coarser ones with their front outside: see pluck.mjs. Lengths stay, so blocks and patches stay valid. */
const clean = (k, c, file) => { const rules = SURPLUS.filter((r) => r.chunk === k), r = plucked(file, c, rules), most = rules.reduce((n, q) => n + q.most, 0); if (r.sum[0] > most) throw new Error(`${k}: ${r.sum[0]} faces would go, and no more than ${most} are surplus`)
  if (rules.length) console.log(`${k}: ${r.sum.join(' and ')} surplus faces taken out (${rules.map((q) => q.what).join(', ')})`); if (r.turned) console.log(`${k}: ${r.turned} faces of the coarser lists turned to the front again`); return r.file }
for (const k of ['terrain', 'land']) { const c = man.chunks[k]; if (!c) continue; const f = path.join(dir, c.file), old = fs.readFileSync(f), now = clean(k, c, old); if (now !== old) { fs.unlinkSync(f); c.file = `${k}.${sha(now)}.glb`; fs.writeFileSync(path.join(dir, c.file), now) } }
for (const [k, c] of Object.entries(man.chunks)) { const room = man.rooms[k === 'pillars' ? 'hall' : k.replace('+', '')]; if (!room) continue
  let now = fs.readFileSync(path.join(dir, c.file)); const was = now.length, turn = sided(now)
  if (turn.other) throw new Error(`${k}: ${turn.other} faces of two stones`); if (turn.both) { now = turn.file; c.verts = turn.verts; console.log(`${k}: ${turn.both} faces stood where both sides of the carving meet; ${turn.twice} corners given for each side; of ${turn.sure} others that can be told, ${turn.against} say another side than the stone`) }
  now = curved(k, c, now)
  if (c.cells && !c.patches) { const r = patched(now, c); now = r.file; c.patches = r.patches; sum[3] += r.patches.reduce((n, p) => n + p[0].length, 0) }
  now = clean(k, c, now); const still = now
  for (const q of TUCKS.filter((q) => q.chunk === k)) { const r = tucked(now, c, q); now = r.file; if (r.left) console.log(`LEFT OUT, ${q.what}: ${r.left} corners instead of at most ${q.most}`); if (r.up) console.log(`${k}: ${r.up} corners of the walls moved a hair into ${q.what}`) }
  for (const q of MEETS.filter((q) => q.chunk === k)) { const r = met(now, c, q); now = r.file; if (r.left) console.log(`LEFT OUT, ${q.what}: ${r.left} corners instead of at most ${q.most}`); if (r.met) console.log(`${k}: ${r.met} corners of ${q.what} put on the lining's`) }
  for (const q of HEMS.filter((q) => q.chunk === k && !c.aproned)) { const r = hemmed(now, c, q); now = r.file; if (r.left) console.log(`LEFT OUT, ${q.what}: ${r.left} corners instead of at most ${q.most.join(' and ')}`); if (r.down || r.up) console.log(`${k}: ${r.down} corners lowered and ${r.up} lifted a hair in ${q.what}`) }
  if (now !== still) now = clean(k, c, now) // a moved corner can turn a sliver of a coarser list over
  for (const q of LIPS.filter((q) => q.chunk === k)) { const r = sunk(now, c, q); now = r.file; if (r.left) console.log(`LEFT OUT, ${q.what}: ${r.left} corners instead of at most ${q.most}`); if (r.moved) console.log(`${k}: ${q.what}, the innermost row of ${r.seen} frames set through the relief behind it, ${r.moved} corners`) }
  for (const q of BANDS.filter((q) => q.chunk === k)) { const r = closed(now, c, q); now = r.file; if (r.left) console.log(`LEFT OUT, ${q.what}: ${r.left} corners instead of at most ${q.most}`); if (r.moved) console.log(`${k}: ${q.what} closed on themselves, ${r.moved} corners' places on the sheet (${r.told.join('; ')})`) }
  { const was = now; now = joined(k, c, now); if (now !== was) now = clean(k, c, now) } // the smallest of the new faces can lie the other way round once their corners stand on the file's steps
  for (const q of RIMS.filter((q) => q.chunk === k)) { const r = rimmed(now, c, q); now = r.file; if (r.left) console.log(`LEFT OUT, ${q.what}: ${r.left} corners instead of ${q.most}`); if (r.turned) console.log(`${k}: the edge of ${q.what} lit like its underside, ${r.turned} corners`) }
  if (k === 'court') { const r = browed(now, c); if (r.left.length) throw new Error(`the open point over the doors at ${r.left.join(', ')} degrees is not closed in every list`)
    if (r.laid) { now = r.file; Object.assign(c, { indices: r.indices, cells: r.cells, patches: r.patches }); console.log(`${k}: ${r.laid} faces close the ceiling over the arches of the narrower doors, in all lists together`)
      // the pools' lists of what they mirror name patches by number, and the numbers stay; whoever mirrors anything of the court mirrors these as well
      for (const p of Object.values(man.pools ?? {})) if (p[k]) { const b = Buffer.from(p[k], 'base64'); for (const q of r.grown) b[q >> 3] |= 1 << (q & 7); p[k] = b.toString('base64') }
      const LIT = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'browlight.json'), 'utf8')); for (const which of ['light', 'lightSmall']) { const old = room[which], list = LIT[old]; if (!list) throw new Error(`no light is worked out for these faces in ${old}: npx tsx scripts/world/browfill.mjs`)
        const b = exchanged(fs.readFileSync(path.join(dir, old)), list), name = old.replace(/[0-9a-f]{8}(?=[.]ktx2$)/, sha(b)); for (const o of Object.values(man.rooms)) for (const e of o.files) if (e.file === old) Object.assign(e, { file: name, bytes: b.length }); fs.unlinkSync(path.join(dir, old)); fs.writeFileSync(path.join(dir, name), b); room[which] = name; console.log(`${k}: ${name}, the ceiling's light runs on under them, ${list.map((q) => q.at.length).join(' and ')} blocks`) } } }
  const r = parted(now), stem = c.file.split('.')[0], old = [c.file, c.corners], files = [[(c.file = `${stem}.${sha(r?.walls ?? now)}.glb`), r?.walls ?? now]]; if (r) files.push([(c.corners = `${stem}-corners.${sha(r.corners)}.bin`), r.corners])
  if (man.pooled?.[k] === old[0]) man.pooled[k] = c.file
  if (old[0] !== c.file) fs.unlinkSync(path.join(dir, old[0])); for (const [f, b] of files) fs.writeFileSync(path.join(dir, f), b)
  room.files = [...room.files.filter((f) => !old.includes(f.file)), ...files.map(([file, b]) => ({ file, bytes: b.length })), ...(!r && c.corners ? room.files.filter((f) => f.file === c.corners) : [])]; sum[0] += was; sum[1] += files[0][1].length; sum[2] += r?.corners.length ?? 0 }
{ const wrong = []; let faces = 0; for (const f of fs.readdirSync(dir)) if (f.endsWith('.glb') && !f.startsWith('prop-')) { const r = mixed(fs.readFileSync(path.join(dir, f))); faces += r.faces; if (r.bad) wrong.push(`${f} ${r.bad}`) }
  console.log(`${faces} faces, ${wrong.length ? 'WITH TWO STONES IN ONE: ' + wrong.join(', ') : 'every one of a single stone and cut'}`); if (wrong.length) throw new Error('faces of two stones') }
fs.writeFileSync(MAN, JSON.stringify(man)); console.log(`walls ${(sum[0] / 1e6).toFixed(1)} > ${(sum[1] / 1e6).toFixed(1)} MB, and ${(sum[2] / 1e6).toFixed(1)} beside them for the photograph; ${sum[3]} patches; the list ${(fs.statSync(MAN).size / 1e3).toFixed(0)} kB`)
