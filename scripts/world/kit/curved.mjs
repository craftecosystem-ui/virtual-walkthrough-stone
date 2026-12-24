/** Bent stone: vaults, ribs and rows of petals. */
import { sandstone } from './stone.mjs'
import { add, cross } from './vec.mjs'

/** A bent sheet of stone that shows its face to the place `eye`, whichever way round it is drawn. */
export function bent(c, f, nu, nv, mat, eye, o = {}) {
  const i = Math.max(0, Math.floor(nu / 2) - 1), j = Math.max(0, Math.floor(nv / 2) - 1), p = f(i / nu, j / nv, i, j), a = f((i + 1) / nu, j / nv, i + 1, j), b = f(i / nu, (j + 1) / nv, i, j + 1), n = cross(add(a, p, -1), add(b, p, -1)), to = add(eye, p, -1)
  c.patch(f, nu, nv, mat, { ...o, flip: n[0] * to[0] + n[1] * to[1] + n[2] * to[2] < 0 })
}
/** A row of lotus petals along a face from q0 to q1, their roots at y0 and their tips at y1 (which may lie under y0), each about w wide, rising `d` out of the stone behind them at `at`. */
export function petals(c, f, q0, q1, y0, y1, w, { d = 0.12, at = 0, mat = sandstone, fine = 4, backs = false /* where their tips hang free and one looks up behind them */ } = {}) {
  const n = Math.max(1, Math.round((q1 - q0) / w)), W = (q1 - q0) / n, eye = f.at((q0 + q1) / 2, (y0 + y1) / 2, 9), behind = f.at((q0 + q1) / 2, (y0 + y1) / 2, -9)
  for (let k = 0; k < n; k++) { const m = q0 + (k + 0.5) * W; const leaf = (thin) => (u, v) => { const s = u * 2 - 1, half = (W / 2) * 0.97 * Math.min(1, 1.9 * (1 - v) ** 0.55), edge = Math.abs(s) > 0.99 || v > 0.99; return f.at(m + s * half, y0 + (y1 - y0) * v, edge ? at - 0.015 : at + d * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, v * 0.8 + 0.12))) * (1 - 0.75 * s * s) + (v > 0.8 ? d * 0.3 : 0) - thin) }; bent(c, leaf(0), fine, fine + 1, mat, eye); if (backs) bent(c, leaf(0.012), fine, fine + 1, mat, behind) }
}
/** A beam's end or a bracket's block: a box by its middle and its three half sides. */
export function brick(c, o, A, B, C, mat = sandstone) {
  const p = (a, b, d) => [0, 1, 2].map((i) => o[i] + A[i] * a + B[i] * b + C[i] * d), n = cross(A, B), s = n[0] * C[0] + n[1] * C[1] + n[2] * C[2] > 0
  for (const q of [(a, b) => p(a, b, 1), (a, b) => p(b, a, -1), (a, b) => p(1, a, b), (a, b) => p(-1, b, a), (a, b) => p(b, 1, a), (a, b) => p(a, -1, b)]) c.quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), mat, !s)
}
