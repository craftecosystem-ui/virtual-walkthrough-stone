/**
 * Coarser faces for the works, over the corners of their own files: <work>.steps beside <work>.glb and <work>.full.steps beside <work>.full.glb. A scan of half a million faces that stands
 * 300 points tall on the screen shows no more than some 15,000 of them; which list is drawn, the engine picks for every picture, so that no edge moves by half a point.
 *   node scripts/pieces/steps.mjs [work …] [--dir public/pieces]        all works, or those named; those whose files have not changed are left alone
 * A file: length of the head as four bytes, the head as JSON { near or full: for each part of the work
 * [corners, faces, [error as a share of the work's height, faces, from, bytes] …] },
 * then the lists, packed by meshoptimizer. steps.json says for every work which files its lists belong to, by their size, and by which recipe they were made.
 */
import fs from 'node:fs'
import path from 'node:path'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'

/** How many points long the work may be on the screen for each list, longest side. */
export const REACH = { near: [500, 250, 120], full: [1200, 600, 300] }

/** Counted up with every change of how the lists are made, so that all are made anew. */
export const RECIPE = 2

export async function stepsOf(file, reach) {
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready])
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }), root = (await io.read(file)).getRoot(), prims = root.listNodes().filter((o) => o.getMesh()).flatMap((o) => o.getMesh().listPrimitives().map((p) => [p, o.getWorldTranslation(), o.getWorldScale()])) // two where part of the work has no picture
  // the work stands along y in its file; a turned node would make its height another side
  for (const o of root.listNodes()) if (o.getMesh() && Math.abs(o.getWorldRotation()[3]) < 0.9999) throw new Error(`${path.basename(file)} is turned in its file`)
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], e = [], read = prims.map(([p, T, S]) => { const at = (k) => p.getAttribute(k), n = at('POSITION').getCount(), P = new Float32Array(n * 3), A = new Float32Array(n * 8)
    for (let v = 0; v < n; v++) { at('POSITION').getElement(v, e); for (let k = 0; k < 3; k++) { e[k] = e[k] * S[k] + T[k]; P[v * 3 + k] = e[k]; lo[k] = Math.min(lo[k], e[k]); hi[k] = Math.max(hi[k], e[k]) } if (at('NORMAL')) { at('NORMAL').getElement(v, e); A.set(e.slice(0, 3), v * 8) } if (at('TEXCOORD_0')) { at('TEXCOORD_0').getElement(v, e); A.set(e.slice(0, 2), v * 8 + 3) } if (at('COLOR_0')) { at('COLOR_0').getElement(v, e); A.set(e.slice(0, 3), v * 8 + 5) } }
    return { n, P, A, I: Uint32Array.from(p.getIndices().getArray()) } })
  const long = Math.max(...hi.map((x, k) => x - lo[k])), tall = hi[1] - lo[1]
  // the facing, the place in the picture, and the light baked into the corners (light.mjs: hollows, key light, rim light) count as much as the shape: with a fifth of these
  // weights an inlaid panel, flat to the eye, came out blotched with shadow
  return read.map(({ n, P, A, I }) => { const lists = []; let last = I.length
    for (const px of reach) { const err = (0.5 / px) * long, [j] = MeshoptSimplifier.simplifyWithAttributes(I, P, 3, A, 8, [0.1, 0.1, 0.1, 2, 2, 0.06, 0.08, 0.03].map((x) => x * long), null, 0, err, ['ErrorAbsolute', 'Permissive', ...(read.length > 1 ? ['LockBorder'] : [])]); if (!j.length || j.length > last * 0.85) continue; last = j.length; lists.push([+(err / tall).toPrecision(4), j]) }
    return { corners: n, faces: I.length / 3, lists } })
}

/** In the order that suits the chip; reorderMesh numbers the corners anew as well, and the lists must keep the file's own numbers. */
export const tidy = (j) => { const ix = j.slice(), [to] = MeshoptEncoder.reorderMesh(ix, true, false), back = new Uint32Array(to.length); to.forEach((x, v) => { if (x !== 0xffffffff) back[x] = v }); return ix.map((x) => back[x]) }

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const argv = process.argv.slice(2), k = argv.indexOf('--dir'), dir = k >= 0 ? argv.splice(k, 2)[1] : path.join(import.meta.dirname, '../../public/pieces'), index = path.join(dir, 'steps.json'), was = fs.existsSync(index) ? JSON.parse(fs.readFileSync(index, 'utf8')) : {}, now = {}; let bytes = 0
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.glb') && !/\.(far|full)\.glb$/.test(x)).sort()) { const id = f.slice(0, -4), files = { near: path.join(dir, f), full: path.join(dir, id + '.full.glb') }, size = [files.near, files.full].map((x) => (fs.existsSync(x) ? fs.statSync(x).size : 0)).concat(RECIPE), own = path.join(dir, id + '.steps')
    if ((argv.length && !argv.includes(id)) || (!argv.length && was[id]?.join() === size.join() && fs.existsSync(own))) { if (was[id]) now[id] = was[id]; continue }
    const head = {}, kb = []
    for (const lod of ['near', 'full']) { if (!size[lod === 'near' ? 0 : 1]) continue; const parts = []; let from = 0
      head[lod] = (await stepsOf(files[lod], REACH[lod])).map((s) => [s.corners, s.faces, ...s.lists.map(([err, j]) => { const b = MeshoptEncoder.encodeGltfBuffer(new Uint8Array(tidy(j).buffer), j.length, 4, 'TRIANGLES'), row = [err, j.length / 3, from, b.length]; from += b.length; parts.push(b); return row })])
      const h = Buffer.from(JSON.stringify({ [lod]: head[lod] })), n = Buffer.alloc(4); n.writeUInt32LE(h.length); fs.writeFileSync(files[lod].replace(/glb$/, 'steps'), Buffer.concat([n, h, ...parts])); kb.push(((4 + h.length + from) / 1e3).toFixed(0)); bytes += 4 + h.length + from }
    now[id] = size
    console.log(id.padEnd(30), ['near', 'full'].map((l) => head[l] && `${l} ${head[l].map((s) => s.slice(1).map((x) => (typeof x === 'number' ? x : x[1])).join(' ')).join(' + ')}`).join('   '), kb.join(' + '), 'kB') }
  fs.writeFileSync(index, JSON.stringify(now)); console.log(Object.keys(now).length, 'works,', (bytes / 1e6).toFixed(1), 'MB written')
}
