/** Work that nobody has to notice, cut into pieces: a few milliseconds of it in a frame, and none while somebody waits for what they have just asked for. */
import * as THREE from 'three'
import { given } from '../world/hush'

/** Milliseconds of such work in one frame. */
const BIT = 5
/** Called between two pieces: goes straight on while there is time left in this frame, or with `now` lets the next frame come first. */
export type Pace = (now?: boolean) => Promise<void>
/** `urgent`: the picture is dark until this is done, and there is no frame to disturb. */
export function pace(urgent: () => boolean): Pace {
  let since = performance.now(), row: Promise<void> = Promise.resolve()
  const wait = async () => {
    if (urgent()) await new Promise((r) => setTimeout(r, 0))
    // a page that lies behind another draws no frames, but goes on loading
    else { await new Promise<void>((r) => { const t = setTimeout(r, 100); requestAnimationFrame(() => { clearTimeout(t); r() }) }); await given() }
    since = performance.now()
  }
  // one after another: two such works never share a frame
  return (now = false) => (!now && performance.now() - since < BIT ? Promise.resolve() : (row = row.then(wait)))
}
/** Bytes and milliseconds of pictures handed over in one frame, and how much goes in one piece. */
export const LUMP = 8e6, HANDS = 4
const PIECE = 1e6
/** The rows of one step of a layered picture, a piece at a time: rows of four points, as the packed forms have them; `row`: bytes of such a row in one layer. */
export function* bands(high: number, deep: number, row: number, piece = PIECE) {
  const n = Math.max(1, Math.floor(piece / row)) * 4
  for (let z = 0; z < deep; z++) for (let y = 0; y < high; y += n) { const h = Math.min(n, high - y); yield { z, y, h, from: (z * Math.ceil(high / 4) + y / 4) * row, bytes: Math.ceil(h / 4) * row } }
}
/** Hands a packed picture of several layers to the graphics chip in small pieces, and says after each how many bytes it was. It must not be in use before this has ended. */
export function* strips(gl: THREE.WebGLRenderer, t: THREE.CompressedArrayTexture | THREE.DataArrayTexture): Generator<number, void> {
  const g = gl.getContext() as WebGL2RenderingContext, plain = (t.format as number) === THREE.RGBAFormat, all = 'isCompressedArrayTexture' in t ? t.mipmaps! : [t.image], form = new THREE.WebGLUtils(g, gl.extensions).convert(t.format as THREE.CompressedPixelFormat, t.colorSpace)!
  // first the room for it alone; three.js takes it for done from then on
  t.source.dataReady = false; t.needsUpdate = true; try { gl.initTexture(t) } finally { t.source.dataReady = true }
  const on = (gl.properties.get(t) as { __webglTexture: WebGLTexture }).__webglTexture, deep = t.image.depth
  for (const [level, m] of all.entries()) {
    const d = m.data as unknown as Uint8Array, row = d.byteLength / deep / Math.ceil(m.height / 4)
    if (plain) { const size = m.width * m.height * 4; for (let z = 0; z < deep; z++) for (let y = 0, n = Math.max(1, Math.floor(PIECE / (m.width * 4))); y < m.height; y += n) { const h = Math.min(n, m.height - y), from = z * size + y * m.width * 4, k = h * m.width * 4; gl.state.bindTexture(g.TEXTURE_2D_ARRAY, on); gl.state.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); gl.state.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texSubImage3D(g.TEXTURE_2D_ARRAY, level, 0, y, z, m.width, h, 1, g.RGBA, g.UNSIGNED_BYTE, d.subarray(from, from + k)); yield k } }
    else for (const b of bands(m.height, deep, row)) { gl.state.bindTexture(g.TEXTURE_2D_ARRAY, on); g.compressedTexSubImage3D(g.TEXTURE_2D_ARRAY, level, 0, b.y, b.z, m.width, b.h, 1, form, d.subarray(b.from, b.from + b.bytes)); yield b.bytes }
  }
  if (t.generateMipmaps) { gl.state.bindTexture(g.TEXTURE_2D_ARRAY, on); g.generateMipmap(g.TEXTURE_2D_ARRAY) }
}
/** One frame's share of such a picture. True when all of it is there. */
export function share(it: Iterator<number, void>, most = LUMP, ms = HANDS) {
  const t = performance.now(); let sent = 0
  do { const q = it.next(); if (q.done) return true; sent += q.value } while (sent + PIECE <= most && performance.now() - t < ms)
  return false
}
/** Hands a picture of several layers to the graphics chip, a frame's share at a time. It must not be in use before this has ended. */
export async function layered(gl: THREE.WebGLRenderer, t: THREE.CompressedArrayTexture | THREE.DataArrayTexture, step: Pace) {
  const it = strips(gl, t); while (!share(it)) await step(true)
  await step(true)
}
