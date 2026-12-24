/**
 * What grows in the tree beds of the open courts, as wide as the plan's trees: three kinds of planting, dealt so that no two beds beside each other are alike, and every one turned, leaning
 * and grown in its own way. A thicket of one upright stem with others leaning round it; a quiver tree with low green at its foot; ferns and grass in the shade round a single young stem.
 */
import { hash } from './vec.mjs'

const KIND = { dawn: [1, 0, 2, 1], moon: [2, 0, 2, 1], lotus: [2, 0] }
/** trees: plan.ts, TREES. out: the plants of scatter.mjs with their radius r; their places in the courts are set anew. */
export function tubs(trees, out) {
  for (const o of Object.values(out)) if (o.at.courts) delete o.at.courts
  const put = (name, t, a, d, s, lean, tint, y = 0.1) => (out[name].at.courts ??= []).push(+(t.x + Math.sin(a) * d).toFixed(3), y, +(t.z + Math.cos(a) * d).toFixed(3), +s.toFixed(3), +(((a * 1.7) % 6.283) + 0).toFixed(3), +lean.toFixed(3), +tint.toFixed(2)), nth = {}
  for (const [k, t] of trees.entries()) {
    const n = (nth[t.zone] = (nth[t.zone] ?? -1) + 1), kind = KIND[t.zone][n % KIND[t.zone].length], h = (i) => hash(k * 17.3 + i * 5.9), size = (name, w) => (t.r * w) / out[name].r
    const low = (name, count, r, s) => { for (let i = 0; i < count; i++) put(name, t, k * 2.3 + (i * 6.283) / count + 0.5 * h(i + 30), r * (0.8 + 0.3 * h(i + 40)), s * (0.75 + 0.5 * h(i + 50)), 0.08 + 0.12 * h(i + 60), 0.86 + 0.16 * h(i + 70), 0.12) }
    if (kind === 0) { const stems = 4 + Math.floor(3 * h(1)); for (let i = 0; i <= stems; i++) put('searsia_lucida', t, k * 1.9 + i * 2.4 + h(i), i ? 0.16 + 0.16 * h(i + 9) : 0, size('searsia_lucida', 0.95) * (i ? 0.45 + 0.4 * h(i + 20) : 0.9 + 0.2 * h(2)), i ? 0.18 + 0.24 * h(i + 25) : 0.05, 0.84 + 0.2 * h(i + 3)); low('wild_rooibos_bush', 4, 0.42, 1.05) }
    else if (kind === 1) { put('quiver_tree_02', t, k * 2.1, 0.05, size('quiver_tree_02', 0.78 + 0.16 * h(4)), 0.05, 1); low('wild_rooibos_bush', 6, 0.4, 0.95); low('tussock', 3, 0.3, 0.55) }
    else { put('searsia_lucida', t, k * 1.3, 0.08, size('searsia_lucida', 0.7 + 0.15 * h(5)), 0.1, 0.95); low('fern_02', 5, 0.36, 1.55); low('fern_02', 3, 0.16, 1.9); low('tussock', 3, 0.44, 0.5) }
  }
}
