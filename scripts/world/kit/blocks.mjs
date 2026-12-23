/**
 * Large stone is drawn in blocks, each with coarser lists of faces over the same corners for when it is far off: at most as many metres off as `far` says.
 * The rim of a block stays as it is, so blocks of different fineness still meet. `sector` cuts blocks its own way: a face's middle to a number.
 * `like` is what a corner is besides its place (its facing, its place on a map), and `weights` how much that counts in metres. `loose`: creases, where one point
 * is several corners, may close from afar. Gives the fine list, the coarse ones in one, and where each block has its part of them.
 */
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'

export function blocks(o, { far: errors, size = [26, 31, 26], sector, like, weights, loose = false }) {
  const bins = new Map(), P = Float32Array.from(o.p)
  for (let t = 0; t < o.i.length; t += 3) { const m = [0, 1, 2].map((q) => (o.p[o.i[t] * 3 + q] + o.p[o.i[t + 1] * 3 + q] + o.p[o.i[t + 2] * 3 + q]) / 3), k = sector ? sector(...m) : m.map((x, q) => Math.floor(x / size[q])).join(); let b = bins.get(k); if (!b) bins.set(k, (b = [])); b.push(o.i[t], o.i[t + 1], o.i[t + 2]) }
  let rest = []; const all = []; for (const b of bins.values()) if (b.length < 900) rest = rest.concat(b); else all.push(b); if (rest.length) all.push(rest)
  // faces of a block in the order the chip likes best, still by their old numbers
  const tidy = (ix) => { const j = new Uint32Array(ix), [to] = MeshoptEncoder.reorderMesh(j, true, false), back = []; to.forEach((x, v) => { if (x !== 0xffffffff) back[x] = v }); return Array.from(j, (x) => back[x]) }
  const near = [], far = [], cells = [], flags = ['ErrorAbsolute', 'LockBorder', ...(loose ? ['Permissive'] : [])]
  for (const b of all) { const cell = [near.length, b.length]; for (const x of tidy(b)) near.push(x); let last = b.length; for (const e of errors) { const [j] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(b), P, 3, like, weights.length, weights, null, 0, e, flags); if (j.length > last * 0.85 || !j.length) { cell.push(0, 0); continue } last = j.length; cell.push(far.length, j.length); for (const x of tidy(j)) far.push(x) } cells.push(cell) }
  return { near, far, cells }
}

/** The mountain's skin has no light map; from the air it is seen whole, so it is written in blocks that may be drawn coarser. Its broken faces meet in creases. */
export const SKIN = [0.05, 0.15, 0.4, 0.8]
export const skinned = (c, { weight = 0.1, loose = true } = {}) => blocks(c, { far: SKIN, size: [30, 60, 30], like: Float32Array.from(c.n), weights: [weight, weight, weight], loose })
/** Faces drawn when every block is as coarse as list k allows. */
export const coarseness = (r, lists) => lists.map((_, k) => Math.round(r.cells.reduce((a, c) => { for (let q = k; q >= 0; q--) if (c[3 + q * 2]) return a + c[3 + q * 2]; return a + c[1] }, 0) / 3))
