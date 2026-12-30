import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { Packer } from '../../src/stone/engine/packer'

/** A chip that only keeps count: every picture handed over is a number, every one given back is told. */
const world = (speed: number, pack?: (n: number) => Promise<object | null>, slow: number[] = [], strips = false, on = true) => {
  const w = { said: [] as string[], lost: false, n: 0, closed: 0, quiet: true }, held = new WeakMap<object, { __webglTexture?: object }>(), name = (t: unknown) => (t as { name: string }).name
  const g = new Proxy({ isContextLost: () => w.lost, fenceSync: () => ({}), flush() {}, getSyncParameter: () => 'SIGNALED', deleteSync() {}, deleteTexture: (t: unknown) => w.said.push('gone ' + name(t)), bindTexture() {}, activeTexture() {}, generateMipmap: () => w.said.push('levels'), texParameteri: (_: number, k: string, v: string) => w.said.push(`${k}=${v}`), texParameterf: (_: number, _k: unknown, v: number) => w.said.push('across=' + v) } as Record<string, unknown>, { get: (o, k: string) => o[k] ?? k })
  const gl = { state: { activeTexture() {}, bindTexture() {} }, getContext: () => g, resetState() {}, extensions: { get: () => ({ TEXTURE_MAX_ANISOTROPY_EXT: 1 }) }, capabilities: { getMaxAnisotropy: () => 16 }, properties: { get: (t: object) => { if (!held.has(t)) held.set(t, {}); return held.get(t)! } }, initTexture: (t: THREE.Texture) => { w.said.push('over ' + t.name); held.set(t, { __webglTexture: { name: t.name } }) } }
  let k = 0; const how = { prepare() {}, stripped: async () => strips, strip: (_g: unknown, _i: unknown, _w: number, y: number, rows: number) => w.said.push(`strip ${y} ${rows}`), proves: async () => speed, pack: async (_g: unknown, from: object, _w: number, _h: number, srgb: boolean, pause: () => Promise<void>, most: () => number) => { w.said.push(`packs ${name(from)} ${srgb ? 'colour' : 'plain'} ${most()}`); await pause(); return pack ? pack(k++) : { name: name(from) + "'" } } }
  const p = new Packer(gl as never, () => new Promise((r) => setTimeout(r, slow.shift() ?? 0)), () => w.quiet, how as never, on, strips), of = (t: object) => name(held.get(t)!.__webglTexture)
  const picture = (n: string, size = 2048, srgb = true) => { const t = new THREE.Texture({ width: size, height: size, close: () => w.closed++ } as never); t.name = n; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; return t }
  return { w, p, of, picture, held }
}

const packed = async (p: Packer) => { for (let k = 0; k < 400 && !p.idle; k++) await new Promise((r) => setTimeout(r, 10)); assert.ok(p.idle) }

test('a picture is there as it came at once, is packed in the quiet, the heaviest first, and the unpacked one goes only when the packed one stands', async () => {
  const { w, p, of, picture } = world(20000); w.quiet = false; await p.ready(); const a = picture('a', 1024, false), b = picture('b'), small = picture('small', 512); await Promise.all([p.put(a), p.put(b), p.put(small)])
  assert.deepEqual([a, b, small].map(of), ['a', 'b', 'small']); await new Promise((r) => setTimeout(r, 700)); assert.ok(!w.said.some((q) => q.startsWith('packs'))); w.quiet = true; await packed(p)
  const s = w.said.filter((q) => !q.includes('=') && !q.includes('small')); assert.deepEqual(s, ['over a', 'over b', 'packs b colour 60000', 'gone b', 'packs a plain 60000', 'gone a']); assert.equal(of(a), "a'"); assert.equal(of(b), "b'"); assert.equal(of(small), 'small'); assert.equal(w.closed, 2)
  assert.ok(w.said.indexOf('TEXTURE_WRAP_S=REPEAT') < w.said.indexOf('gone b')); assert.ok(w.said.includes('TEXTURE_MIN_FILTER=LINEAR_MIPMAP_LINEAR') && w.said.includes('across=8')); assert.equal(p.done.pictures, 2); assert.equal(p.done.was, p.done.is * 4)
})

test('too much of it unpacked: the packing does not wait for the quiet any longer', async () => {
  const { w, p, picture } = world(20000); w.quiet = false; await p.ready(); for (let k = 0; k < 6; k++) await p.put(picture('p' + k, 4096)); await new Promise((r) => setTimeout(r, 900)); assert.ok(p.done.pictures >= 1 && p.done.pictures < 6, String(p.done.pictures)); w.quiet = true; await packed(p); assert.equal(p.done.pictures, 6)
})

test('where the chip cannot do it, or fails, or packing is switched off, the picture stays as it came', async () => {
  { const { w, p, of, picture } = world(0); await p.ready(); const a = picture('a'); await p.put(a); assert.equal(of(a), 'a'); assert.deepEqual(w.said, ['over a']); assert.equal(w.closed, 1); assert.ok(p.idle) }
  { const { w, p, of, picture } = world(20000, undefined, [], false, false); await p.ready(); const a = picture('a'); await p.put(a); assert.equal(of(a), 'a'); assert.deepEqual(w.said, ['over a']); assert.ok(p.idle) }
  { const { p, of, picture } = world(9e9, async () => null); await p.ready(); const l = [...'abcde'].map((n) => picture(n)); for (const t of l) await p.put(t); await packed(p); assert.deepEqual(l.map(of), [...'abcde']); assert.ok(!p.works) } // three faults, and no more are tried
  { const { p, of, picture } = world(1, async (n) => { if (!n) throw new Error('no'); return { name: 'good' } }); await p.ready(); const a = picture('a'), b = picture('b'); await p.put(a); await p.put(b); await packed(p); assert.equal(of(a), 'a'); assert.equal(of(b), 'good') } // one fault does not hold up the next
})

test('a picture let go of before or while it is packed, or a chip lost meanwhile, leaves nothing behind', async () => {
  { const x = world(1, async () => { x.held.delete(a); a.dispose(); return { name: 'late' } }); await x.p.ready(); const a = x.picture('a'); await x.p.put(a); await packed(x.p); assert.ok(x.w.said.includes('gone late')); assert.equal(x.p.done.pictures, 0); assert.ok(x.p.works) }
  { const x = world(1); await x.p.ready(); const a = x.picture('a'), b = x.picture('b'); await x.p.put(a); await x.p.put(b); a.dispose(); await packed(x.p); assert.ok(!x.w.said.some((q) => q.startsWith('packs a'))); assert.equal(x.p.done.pictures, 1) }
  { const x = world(1); await x.p.ready(); const a = x.picture('a'); await x.p.put(a, false); assert.deepEqual(x.w.said, ['over a']); assert.equal(x.w.closed, 0) } // two of one picture: left alone
  { const x = world(1); await x.p.ready(); x.w.lost = true; const a = x.picture('a'); await x.p.put(a); assert.deepEqual(x.w.said, []) }
})

test('where the walk is slower for it, less is packed in one, but one late frame says nothing', async () => {
  // frames while something is packed are late; those in which nothing is, are not
  const run = async (late: (k: number) => boolean) => { let k = 0; const { w, p, picture } = world(20000, undefined, []), was = p as unknown as { step: () => Promise<void>; frame: (of: number[]) => Promise<void>; with: number[] }, frame = was.frame.bind(p); was.frame = (of) => { const slow = of === was.with && late(k++); was.step = () => new Promise((r) => setTimeout(r, slow ? 45 : 6)); return frame(of) }; await p.ready(); for (let i = 0; i < 24; i++) await p.put(picture('p' + i)); await packed(p); return w.said.filter((q) => q.startsWith('packs')).map((q) => Number(q.split(' ')[3])) }
  const always = await run(() => true); assert.equal(always[0], 60000); assert.equal(always[8], 30000); assert.equal(Math.min(...always), 15000) // never less than a quarter
  assert.ok((await run((k) => k % 4 === 0)).every((n) => n === 60000))
})

test('a great picture goes over in strips, every row once, and then its levels are made', async () => {
  const G = globalThis as { ImageBitmap?: unknown }, had = G.ImageBitmap; class Bitmap { constructor(public width: number, public height: number) {} close() {} } G.ImageBitmap = Bitmap
  try {
    const { w, p } = world(20000, undefined, [], true); await p.ready(); const t = new THREE.Texture(new Bitmap(4096, 1000) as never); t.name = 'a'; t.flipY = false; await p.put(t); await packed(p)
    const at = w.said.filter((q) => q.startsWith('strip')).map((q) => q.split(' ').slice(1).map(Number)); assert.ok(at.length > 3); let y = 0; for (const [from, rows] of at) { assert.equal(from, y); y += rows!; assert.ok(rows! * 4096 * 4 <= 2 ** 22) } assert.equal(y, 1000)
    assert.ok(w.said.indexOf('over a') < w.said.indexOf('strip 0 256') && w.said.indexOf('levels') < w.said.findIndex((q) => q.startsWith('packs'))); assert.equal(t.source.dataReady, true)
  } finally { G.ImageBitmap = had }
})
