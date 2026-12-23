/** What was modelled elsewhere and is set into the rock: the great panels and the seated figure. */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { cross, norm } from './vec.mjs'

/** The great panels' heights (reliefs.py), read between the points: panel, 0..1 across, 0..1 up -> metres proud of the ground. */
export const RELIEF = (() => { const W = 192, H = 236, d = new Uint16Array(zlib.gunzipSync(fs.readFileSync(path.join(import.meta.dirname, '../data/reliefs.u16.gz'))).buffer.slice(0)); return (k, u, v) => { const x = Math.min(W - 1.001, Math.max(0, u * W - 0.5)), y = Math.min(H - 1.001, Math.max(0, (1 - v) * H - 0.5)), i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, g = (p, q) => d[(k * H + j + q) * W + i + p]; return (((g(0, 0) * (1 - a) + g(1, 0) * a) * (1 - b) + (g(0, 1) * (1 - a) + g(1, 1) * a) * b) / 65535) * 0.46 } })()
/** The seated figure (colossus.mjs), one unit high, facing +z, with smooth normals. */
export const COLOSSUS_MESH = (() => { const b = zlib.gunzipSync(fs.readFileSync(path.join(import.meta.dirname, '../data/colossus.bin.gz'))), ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), [nv, ni] = new Uint32Array(ab, 0, 2), p = new Float32Array(ab, 8, nv * 3), i = new Uint32Array(ab, 8 + nv * 12, ni), n = new Float32Array(nv * 3)
  for (let t = 0; t < ni; t += 3) { const [a, q, c] = [i[t] * 3, i[t + 1] * 3, i[t + 2] * 3], N = cross([0, 1, 2].map((k) => p[q + k] - p[a + k]), [0, 1, 2].map((k) => p[c + k] - p[a + k])); for (const v of [a, q, c]) for (let k = 0; k < 3; k++) n[v + k] += N[k] }
  for (let v = 0; v < nv * 3; v += 3) { const N = norm([n[v], n[v + 1], n[v + 2]]); n[v] = N[0]; n[v + 1] = N[1]; n[v + 2] = N[2] } return { p, n, i } })()
