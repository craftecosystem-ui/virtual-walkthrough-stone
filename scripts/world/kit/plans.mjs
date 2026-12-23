/** Outlines that several buildings share. */

/** Plan of a North Indian tower: a square with stepped offsets (rathas), counter-clockwise from above in x/z. */
export function ratha(h) {
  const s = [[1, 0.36], [0.9, 0.36], [0.9, 0.66], [0.78, 0.66], [0.78, 0.78]], q = []
  const half = [...s.map(([a, b]) => [a, b]), ...s.slice(0, -1).reverse().map(([a, b]) => [b, a])]
  for (let k = 0; k < 4; k++) { const c = Math.round(Math.cos((k * Math.PI) / 2)), t = Math.round(Math.sin((k * Math.PI) / 2)); for (const [a, b] of half) { const x = a, z = -b; q.push([(x * c + z * t) * h, (-x * t + z * c) * h]) } }
  // edges must run so that (edge x up) points outwards
  let area = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; area += a[0] * b[1] - b[0] * a[1] }
  return area > 0 ? q.reverse() : q
}
