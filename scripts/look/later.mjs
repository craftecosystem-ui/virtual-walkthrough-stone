/**
 * What came into a picture after somebody had arrived: two pictures of one view, laid upon each other in 80 by 45 squares. The eye still gets used to the light then, so the whole is made equally bright first and what changes
 * slowly across the picture is taken away; what remains are things that were not there. The largest piece of such squares that hang together is told, and where it is.
 *   node scripts/look/later.mjs <first.png> <second.png>
 */
import { pathToFileURL } from 'node:url'
import sharp from 'sharp'
const W = 80, H = 45, N = W * H, R = 8
export const STEP = 24, MOST = 11 // measured: the Workshop without its demonstrations 15 squares, by day and by night; rooms that were whole 9 at the most, their moving water and flames with them
/** What may change there while one stands and looks, seen and approved: why, and in which squares [left, top, right, bottom]. Everything else of the picture is measured. */
export const KNOWN = {
  rim: ['the clouds rise in the five seconds after one has come', [0, 0, 79, 7]], cleft: ['the clouds of the Rim go when one comes from there', [0, 0, 79, 8]], quarry: ['the sky, very bright beside the wall', [18, 0, 32, 7]], stepwell: ['the falling water', [34, 0, 47, 26]],
  nave: ['the walls by the two lamps, while the eye gets used to the light', [1, 5, 9, 22], [70, 5, 78, 21]], cells: ['the pillar behind the work, while the eye gets used to the light', [26, 12, 31, 27]], ante: ['the white inlay at one’s feet, while the eye gets used to the light', [48, 40, 70, 44]],
}
export const known = (room) => { const k = KNOWN[room]; return (x, y) => !!k && k.slice(1).some(([l, t, r, b]) => x >= l && x <= r && y >= t && y <= b) }
export async function later(one, two, skip = () => false) {
  const [a, b] = await Promise.all([one, two].map((f) => sharp(f).removeAlpha().resize(W, H, { fit: 'fill' }).raw().toBuffer())), sum = (p, i) => p[i * 3] + p[i * 3 + 1] + p[i * 3 + 2], r = []
  for (let i = 0; i < N; i++) if (sum(a, i) > 60 && sum(b, i) > 60) r.push(sum(b, i) / sum(a, i)); r.sort((x, y) => x - y); const g = r[r.length >> 1] ?? 1, d = new Float32Array(N)
  for (let k = 0; k < 3; k++) for (let i = 0; i < N; i++) { const x = i % W, y = (i / W) | 0, l = []; for (let v = Math.max(0, y - R); v <= Math.min(H - 1, y + R); v++) for (let u = Math.max(0, x - R); u <= Math.min(W - 1, x + R); u++) { const j = v * W + u; l.push(b[j * 3 + k] - a[j * 3 + k] * g) } l.sort((p, q) => p - q); if (!skip(x, y)) d[i] = Math.max(d[i], Math.abs(b[i * 3 + k] - a[i * 3 + k] * g - l[l.length >> 1])) }
  let most = 0, at = null; const seen = new Set(); for (let i = 0; i < N; i++) if (d[i] > STEP && !seen.has(i)) { const q = [i]; seen.add(i); for (const j of q) for (const k of [j % W ? j - 1 : -1, j % W < W - 1 ? j + 1 : -1, j - W, j + W]) if (k >= 0 && k < N && d[k] > STEP && !seen.has(k)) { seen.add(k); q.push(k) } if (q.length > most) { most = q.length; const x = q.map((j) => j % W), y = q.map((j) => (j / W) | 0); at = [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)].map((v) => v * 10) } }
  return { squares: most, at, brighter: +g.toFixed(2) }
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) console.log(JSON.stringify(await later(process.argv[2], process.argv[3])))
