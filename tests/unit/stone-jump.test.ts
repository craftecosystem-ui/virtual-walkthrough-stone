import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { build } from 'esbuild'
import type { Engine } from '../../src/stone/engine/engine'

const G = globalThis as Record<string, unknown>; G.window ??= G; G.document = { hidden: false }; G.location ??= { search: '', hash: '' }
G.requestAnimationFrame = (f: () => void) => setTimeout(f, 4); G.cancelAnimationFrame = (n: number) => clearTimeout(n)
// the page's own React, which the tests' `react-server` leaves out: bundled for a browser, the page and its state in one
const { outputFiles } = await build({ stdin: { contents: "export * from './src/stone/ui/session'; export { get, set } from './src/stone/engine/state'", resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'esm', platform: 'browser', define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'error' })
const S = (await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))) as typeof import('../../src/stone/ui/session') & typeof import('../../src/stone/engine/state'), { get, set } = S, wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
/** As much of the engine as a jump asks of. */
function museum() {
  const at = { x: 0, y: 1.66, z: 0 }, has = { ready: false, k: 0, silent: false, opens: true }, log: string[] = []
  const e = { visitor: { pos: at, goTo: (z: string) => log.push('stands in ' + z) }, film: { playing: false, update: () => {}, hours: false }, post: { fade: 1, snap: false }, camera: {}, flight: null, skyward: false, clear: () => false,
    aim: (g: { zone: string } | null, now = true) => log.push(g ? `${now ? 'fetches' : 'wishes for'} ${g.zone}` : now ? 'fetches nothing first' : 'wishes for nothing'), coming: () => ({ ...has }), opens: () => has.opens, teleport: () => log.push('teleported'), obstacles: () => [] }
  const off = S.attach(e as unknown as Engine); set({ phase: 'walk', still: true }); return { e, has, log, off }
}
let off = () => {}; afterEach(() => off())

test('a jump to a room that is not here stays in the light, says how far it is, and goes when the room stands', async () => {
  const m = museum(); off = m.off; S.visitRoom('nave'); assert.deepEqual(get().coming, { zone: 'nave', k: 0, silent: false }); await wait(300)
  assert.equal(m.e.post.fade, 1); assert.ok(!m.log.includes('stands in nave')); m.has.k = 0.456; await wait(150); assert.equal(get().coming?.k, 0.45); assert.equal(m.e.post.fade, 1)
  m.has.ready = true; await wait(900); assert.equal(get().coming, null); assert.ok(m.log.includes('stands in nave')); assert.equal(m.e.post.fade, 1); assert.equal(m.log.at(-1), 'fetches nothing first')
})
test('behind the opening page the Court is tried out as soon as the flight could begin, and is then let go of', async () => {
  const m = museum(), e = m.e as typeof m.e & { aired: boolean; entering: boolean }; off = m.off; e.aired = false; e.entering = false; set({ phase: 'ready' }); S.beforehand(); await wait(250); assert.deepEqual(m.log, [])
  e.aired = true; await wait(250); assert.deepEqual(m.log, ['fetches court']); m.has.ready = true; await wait(250); assert.deepEqual(m.log, ['fetches court', 'fetches nothing first']); await wait(250); assert.equal(m.log.length, 2)
})
test('whoever has pressed is not held up by it, and whoever walks has no need of it', async () => {
  const m = museum(), e = m.e as typeof m.e & { aired: boolean; entering: boolean }; off = m.off; e.aired = true; e.entering = true; set({ phase: 'ready' }); S.beforehand(); await wait(250); assert.deepEqual(m.log, []); set({ phase: 'walk' }); e.entering = false; await wait(250); assert.deepEqual(m.log, [])
})
test('one may stay after all, and then nothing moves', async () => {
  const m = museum(); off = m.off; S.visitRoom('nave'); await wait(120); S.stay(); m.has.ready = true; await wait(400)
  assert.equal(get().coming, null); assert.ok(!m.log.some((l) => l.startsWith('stands'))); assert.equal(m.log.at(-1), 'fetches nothing first')
})
test('a second room asked for takes the place of the first', async () => {
  const m = museum(); off = m.off; S.visitRoom('nave'); await wait(120); S.visitRoom('star'); assert.equal(get().coming?.zone, 'star'); m.has.ready = true; await wait(900)
  assert.deepEqual(m.log.filter((l) => l.startsWith('stands')), ['stands in star'])
})
test('a line gone silent is told, and the picture stays', async () => {
  const m = museum(); off = m.off; S.visitRoom('nave'); m.has.silent = true; await wait(150); assert.equal(get().coming?.silent, true); assert.equal(m.e.post.fade, 1)
})
test('a room that is here is gone to at once; pointing at one only wishes for it', async () => {
  const m = museum(); off = m.off; S.wishRoom('moon'); S.wishRoom(null); assert.deepEqual(m.log, ['wishes for moon', 'wishes for nothing']); assert.equal(get().coming, null)
  m.has.ready = true; S.visitRoom('moon'); assert.equal(get().coming, null); await wait(900); assert.ok(m.log.includes('stands in moon')); assert.equal(m.e.post.fade, 1)
})
