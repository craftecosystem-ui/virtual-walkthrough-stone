/** The stone museum's content rules: what may be saved, what may be published, and that the build's own museum passes. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { after, describe, it } from 'node:test'
import { checkContent, checkRecord, FieldError, guardPiece, hourFor, normalizeFilm, normalizePiece, heldModels } from '../../src/stone/content/check'
import { FILM_STOPS } from '../../src/stone/content/film'
import { checkFit, dimsOf, freeSlots, unreachable } from '../../src/stone/content/fit'
import { GlbError, inspectGlb } from '../../src/stone/content/glb'
import { loadStoneContent, readContent } from '../../src/stone/content/load'
import { bundledContent, bundledPieces, missingModels } from '../../src/stone/content/seed'
import type { StonePiece } from '../../src/stone/content/types'
import { LAYOUT, NAVE, RIM, RING } from '../../src/stone/world/plan'

const all = bundledPieces(), byId = (id: string): StonePiece => ({ ...all.find((p) => p.id === id)! })
const field = (f: string) => (e: unknown) => e instanceof FieldError && e.field === f

/** A GLB with one box of the given size, optionally edited. */
export function glb(size = [1, 2, 0.5], edit: (g: Record<string, unknown>) => void = () => {}): Uint8Array {
  const g: Record<string, unknown> = { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }], accessors: [{ count: 36, componentType: 5126, type: 'VEC3', min: [0, 0, 0], max: size }] }
  edit(g)
  let s = JSON.stringify(g); while (s.length % 4) s += ' '
  const b = Buffer.alloc(20 + s.length); b.writeUInt32LE(0x46546c67, 0); b.writeUInt32LE(2, 4); b.writeUInt32LE(b.length, 8); b.writeUInt32LE(s.length, 12); b.writeUInt32LE(0x4e4f534a, 16); b.write(s, 20)
  return new Uint8Array(b)
}

describe('the build’s own museum', () => {
  it('passes every rule it asks of curators', () => assert.deepEqual(checkContent(bundledContent()).filter((p) => p.level === 'block'), []))
  it('holds nothing back now that the owner has cleared all six', () => { assert.ok(all.every((p) => !p.held)); assert.equal(bundledContent().pieces.length, all.length) })
  it('has a measured model for every work in the collection (export it, then run node src/stone/content/measure.mjs)', () => assert.deepEqual(missingModels(), []))
  it('measures the sculptures as they are on disk', () => {
    for (const id of ['durga', 'temple-wall', 'rune-stone']) { const r = inspectGlb(new Uint8Array(fs.readFileSync(`public/pieces/${id}.glb`))); assert.ok(Math.abs(r.h - dimsOf(byId(id))!.h) < 0.001, id) }
  })
  it('has the same film as the renderer', () => {
    assert.match(fs.readFileSync('src/stone/engine/film.ts', 'utf8'), /import \{[^}]*FILM_STOPS[^}]*\} from '..\/content\/film'/)
    assert.ok(FILM_STOPS.every((k, i) => !i || k.t > FILM_STOPS[i - 1].t))
  })
})

describe('a piece', () => {
  it('is trimmed, kept to known fields and to sane numbers', () => {
    const p = normalizePiece({ ...byId('durga'), title: '  Durga ', junk: 1 })
    assert.equal(p.title, 'Durga'); assert.ok(!('junk' in p))
    for (const [k, v] of [['title', ' '], ['height', 0], ['height', '2'], ['light', 9], ['slot', 'nowhere-1'], ['source', 'javascript:alert(1)'], ['model', '/pieces/../../etc'], ['model', '/media/models/x.obj'], ['license', 'All rights reserved'], ['tint', 'red'], ['visible', 'yes']] as const) assert.throws(() => normalizePiece({ ...byId('durga'), [k]: v }), field(k), `${k}=${v}`)
  })
  it('needs a model, a licence, a credit, and for CC BY a link, before it can go live', () => {
    const p = { ...byId('nandi'), model: '', credit: '', license: undefined }
    assert.deepEqual(checkRecord(p).filter((x) => x.level === 'block').map((x) => x.field), ['model', 'license', 'credit'])
    assert.deepEqual(checkRecord({ ...byId('nandi'), source: undefined }).filter((x) => x.level === 'block').map((x) => x.field), ['source'])
  })
  it('cannot be made of ivory, whoever confirms it', () => assert.ok(checkRecord({ ...byId('durga'), material: 'Carved ivory' }).some((x) => x.level === 'block' && x.field === 'material')))
})

describe('a hold', () => {
  const held = { ...byId('elephant'), held: true, material: '', confirmed: false }, ok = { ...held, held: false, material: 'Alabaster', confirmed: true, releaseNote: 'Tested by the workshop, letter of 3 January' }
  const rec = (p: StonePiece) => ({ ...p }) as Record<string, unknown>
  it('is lifted only with a material, a confirmation and a reason', () => {
    for (const [k, v] of [['material', ''], ['confirmed', false], ['releaseNote', 'ok']] as const) assert.throws(() => guardPiece(rec(held), rec({ ...ok, [k]: v }), false), field(k))
    assert.ok(!guardPiece(rec(held), rec(ok), false).held)
  })
  it('survives restoring an old version, a new piece with the same model, and a swap of models', () => {
    assert.ok(guardPiece(rec(held), rec(ok), true).held); heldModels.add(held.model); after(() => heldModels.delete(held.model))
    assert.ok(guardPiece(null, rec({ ...ok, id: 'other' }), false).held)
    assert.ok(guardPiece(rec(byId('durga')), rec({ ...byId('durga'), model: held.model }), false).held)
  })
})

describe('fit', () => {
  const others = bundledContent().pieces, fit = (p: Partial<StonePiece> & { id: string }) => checkFit({ ...byId(p.id), ...p }, others).filter((x) => x.level === 'block').map((x) => x.message)
  it('refuses a place that is taken, a ceiling, a wall and a neighbour', () => {
    assert.match(fit({ id: 'durga', slot: 'hall-w1' })[0], /already stands here/)
    assert.match(fit({ id: 'gandhara-head', height: 7 }).join(), /Too tall/)
    assert.match(fit({ id: 'temple-wall', slot: 'nave-n1', turn: 90 }).join(), /into the wall/)
    assert.match(fit({ id: 'temple-wall', slot: 'hall-w8', height: 7 }).join(), /pillar/)
  })
  it('knows the free places', () => { const used = new Set(others.map((p) => p.slot)); assert.ok(freeSlots(others).length > 0); assert.ok(freeSlots(others).every((s) => !used.has(s.id))) })
  it('notices when a sculpture closes a room', () => {
    assert.deepEqual(unreachable(others), { rooms: [], pieces: [] })
    assert.deepEqual(unreachable(others, [{ x: RIM.door[0], z: RIM.door[1], r: 3 }]).rooms, ['The Rim'])
    const west = { x: (RING.r1 + NAVE.x0) / 2, z: NAVE.zc, r: 4 }, quarry = LAYOUT.doors.find((d) => d.a === 'nave' && d.b === 'quarry')! // something across the nave's door: one still comes in from the Quarry
    assert.deepEqual(unreachable(others, [west]), { rooms: [], pieces: [] })
    const u = unreachable(others, [west, { x: (quarry.p[0] + quarry.q[0]) / 2, z: (quarry.p[1] + quarry.q[1]) / 2, r: 3 }]) // and across that one too
    assert.deepEqual(u.rooms, ['The Nave']); assert.ok(u.pieces.includes('gandhara-buddha')); assert.ok(!u.pieces.includes('durga'))
  })
})

describe('a GLB', () => {
  it('is measured through its node transforms and quantisation', () => {
    const r = inspectGlb(glb([32767, 32767, 16384], (g) => { (g.accessors as Record<string, unknown>[])[0].normalized = true; (g.accessors as Record<string, unknown>[])[0].componentType = 5122; (g.nodes as Record<string, unknown>[])[0].scale = [2, 3, 4] }))
    assert.deepEqual([r.w, r.h, Math.round(r.d)], [2, 3, 2]); assert.equal(r.triangles, 12)
  })
  it('is refused when cut short, not a GLB, empty, or in need of something the museum lacks', () => {
    const whole = glb()
    for (const [b, n] of [[whole.subarray(0, 30), whole.length], [whole, whole.length + 9], [new Uint8Array(40), 40], [new Uint8Array(3), 3]] as const) assert.throws(() => inspectGlb(b, n), GlbError)
    assert.throws(() => inspectGlb(glb([1, 1, 1], (g) => { g.extensionsRequired = ['KHR_draco_mesh_compression'] })), /draco/)
    assert.throws(() => inspectGlb(glb([1, 1, 1], (g) => { g.images = [{ uri: 'https://example.org/a.png' }] })), /other files/)
    assert.throws(() => inspectGlb(glb([1, 1, 1], (g) => { g.meshes = [] })), /no solid/)
  })
})

describe('the film', () => {
  const [a, b] = FILM_STOPS
  it('must run forward, stay above the floor and look somewhere', () => {
    assert.equal(normalizeFilm(FILM_STOPS).length, FILM_STOPS.length)
    for (const [stops, f] of [[[a], 'film'], [[b, a], 'film[0].t'], [[a, { ...b, t: 0.1 }], 'film[1].t'], [[a, { ...b, p: [0, -3, 30] }], 'film[1].p'], [[a, { ...b, l: b.p }], 'film[1].l'], [[a, { ...b, hour: 'noon' }], 'film[1].hour']] as const) assert.throws(() => normalizeFilm(stops), field(f))
  })
})

describe('loadStoneContent', () => {
  const answer = (body: unknown, status = 200) => (async () => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status })) as unknown as typeof fetch
  it('returns what was published', async () => {
    const c = await loadStoneContent({ fetch: answer({ ...bundledContent(), release: 4, source: 'published', opening: 'gold', pieces: [byId('durga')] }) })
    assert.deepEqual([c.release, c.source, c.opening, c.pieces.length], [4, 'published', 'gold', 1])
  })
  it('falls back to the build when the server is missing, broken or slow', async () => {
    const down = (async () => { throw new Error('offline') }) as unknown as typeof fetch
    const slow = ((_: string, o: RequestInit) => new Promise((_r, j) => o.signal!.addEventListener('abort', () => j(new Error('aborted'))))) as unknown as typeof fetch
    // AbortSignal.timeout does not keep Node alive by itself
    const keep = setTimeout(() => {}, 5000)
    for (const f of [down, slow, answer('<html>'), answer({ error: 'x' }, 500), answer({ release: 1, pieces: [] })]) { const c = await loadStoneContent({ fetch: f, timeoutMs: 40 }); assert.equal(c.source, 'bundled'); assert.ok(c.pieces.length > 50) }
    clearTimeout(keep)
  })
  it('drops a held or broken piece even if a server sends one', () => {
    const c = readContent({ ...bundledContent(), release: 2, pieces: [byId('durga'), { ...byId('elephant'), held: true }, { id: 'x' }] })
    assert.deepEqual(c?.pieces.map((p) => p.id), ['durga'])
  })
  it('opens at the visitor’s own hour when asked', () => { assert.equal(hourFor('local', new Date(2027, 0, 5, 12)), 'day'); assert.equal(hourFor('local', new Date(2027, 0, 5, 17)), 'gold'); assert.equal(hourFor('local', new Date(2027, 0, 5, 23)), 'night'); assert.equal(hourFor('gold'), 'gold') })
})
