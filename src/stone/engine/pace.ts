/** Work that nobody has to notice, cut into pieces: a few milliseconds of it in a frame, and none while somebody waits for what they have just asked for. */
import * as THREE from 'three'
import { given } from '../world/hush'

/** Milliseconds of such work in one frame. */
const BIT = 5
/** A picture that takes longer than this, ms, is one of a machine without a graphics chip, or of one far too weak. */
const LONG = 200
/** Longer than this, and a chip has more to draw than it can: two or three pictures a second fewer trouble nobody who stands and waits for another room. */
const HARD = 40
let last = 0, asked = false
/** The engine tells how long its last picture took, in seconds, and whether somebody waits for a place they have asked for. */
export function drew(took: number, waited: boolean) { last = took * 1000; asked = waited }
/**
 * Milliseconds of such work in this picture, where `ms` is right for a quick machine. Five thousandths of a second in each picture are a third of the time at sixty pictures a second, but a three hundredth where a picture takes
 * nearly two seconds: without a graphics chip a jump to the Rim, all of whose files were here, took more than four minutes. There it is a quarter of the picture's own time, and half of it while somebody waits, a second at most.
 * On a chip that is hard at work (a Mac with thirteen pictures a second on High) three tenths of it while somebody waits, and as ever when nobody does: rooms whose files were here took ten seconds to stand.
 */
export const bit = (ms = BIT) => (last > LONG ? Math.max(ms, Math.min(1000, last * (asked ? 0.5 : 0.25))) : asked && last > HARD ? Math.max(ms, last * 0.3) : ms)
/** Whether a picture takes so long that nothing may be made ready that is not looked at. */
export const crawling = () => last > LONG
/**
 * While a room somebody has asked for is made ready on such a machine, every picture is followed by half its own time, a second at most, in which none is drawn: the room gets the processor that the pictures of the old place would take.
 * `waited`: somebody waits, and still sees the place they are in.
 */
export class Spare {
  private from = 0
  private end = 0
  private fresh = false
  /** Whether the next picture waits a little longer. */
  holds(now: number, waited: boolean) { if (this.fresh) { this.fresh = false; this.end = now } const took = this.end - this.from; return waited && took > LONG && now - this.end < Math.min(1000, took / 2) }
  /** A picture begins; gives back for how long none was drawn before it, ms, which is not the last one's time. */
  begins(now: number) { const held = this.fresh || !this.end ? 0 : now - this.end; this.from = now; this.fresh = true; return held }
}
/** How many times as much may go to the chip in one picture there. */
export const times = () => Math.min(4, bit() / BIT)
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
  return (now = false) => (!now && performance.now() - since < bit() ? Promise.resolve() : (row = row.then(wait)))
}
/** Whether the water's own picture of the museum is left out of this one: `open`, how far the eyes are open, is nought, so that nothing of it can be seen, and pictures take a second and more (`took`: the last one, in seconds). A machine without a graphics chip drew the Court twice over in the dark for whoever skips the flight, ten seconds for the water alone. A quick chip draws it there as ever: it then has it ready when the eyes open. */
export const unseen = (open: number, took: number) => open <= 0 && took > 1
/** Bytes and milliseconds of pictures handed over in one frame, and how much goes in one piece. */
export const LUMP = 8e6, HANDS = 4
const PIECE = 1e6
/** The rows of one step of a layered picture, a piece at a time: rows of four points, as the packed forms have them; `row`: bytes of such a row in one layer. */
export function* bands(high: number, deep: number, row: number, piece = PIECE) {
  const n = Math.max(1, Math.floor(piece / row)) * 4
  for (let z = 0; z < deep; z++) for (let y = 0; y < high; y += n) { const h = Math.min(n, high - y); yield { z, y, h, from: (z * Math.ceil(high / 4) + y / 4) * row, bytes: Math.ceil(h / 4) * row } }
}
/** One white block of the two packed forms our pictures come in on the devices that were tried. */
const WHITE: Record<number, number[]> = { 0x8e8c /* BC7: laptops, and this tablet too */: [0x20, ...Array(15).fill(255)], 0x93b0 /* ASTC 4 x 4: telephones */: [252, 253, ...Array(14).fill(255)] }
const PROBE = `#version 300 es
precision highp float;precision highp sampler2DArray;uniform sampler2DArray uT;out vec4 o;void main(){o=textureLod(uT,vec3(.5,gl_FragCoord.y/16.,1.),0.);}`
const told = new WeakMap<object, Map<number, boolean>>()
/**
 * Whether the chip keeps a packed picture that comes in pieces. Adreno 840 (OnePlus Pad 4, found on the tablet itself on 30 December 2026) keeps the first piece of each layer and drops every other without a word:
 * a room's light was then nought beyond its first million bytes, so that shade was black and pillars could not be seen, on every level of quality. So a picture of 8 by 16 points is sent in two pieces and read back, once a visit;
 * where the second is missing, and for packed forms nobody has tried, a layer goes over whole.
 */
export function pieced(g: WebGL2RenderingContext, form: number): boolean {
  let of = told.get(g); if (!of) told.set(g, (of = new Map())); const had = of.get(form); if (had !== undefined) return had
  const block = WHITE[form]; let good = false
  if (block) {
    const T = g.TEXTURE_2D_ARRAY, half = new Uint8Array(64), t = g.createTexture(), to = g.createTexture(), f = g.createFramebuffer(), va = g.createVertexArray(), p = g.createProgram(), px = new Uint8Array(64); for (let i = 0; i < 64; i += 16) half.set(block, i)
    for (const [kind, words] of [[g.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0.,1.);}'], [g.FRAGMENT_SHADER, PROBE]] as const) { const x = g.createShader(kind)!; g.shaderSource(x, words); g.compileShader(x); g.attachShader(p, x); g.deleteShader(x) } g.linkProgram(p)
    g.activeTexture(g.TEXTURE0); g.bindTexture(T, t); g.texStorage3D(T, 1, form, 8, 16, 2); g.texParameteri(T, g.TEXTURE_MIN_FILTER, g.NEAREST); g.texParameteri(T, g.TEXTURE_MAG_FILTER, g.NEAREST); g.bindBuffer(g.PIXEL_UNPACK_BUFFER, null); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false)
    for (const y of [0, 8]) g.compressedTexSubImage3D(T, 0, 0, y, 1, 8, 8, 1, form, half)
    g.bindTexture(g.TEXTURE_2D, to); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, 1, 16); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, to, 0)
    for (const k of [g.DEPTH_TEST, g.BLEND, g.CULL_FACE, g.SCISSOR_TEST, g.STENCIL_TEST]) g.disable(k); g.colorMask(true, true, true, true); g.viewport(0, 0, 1, 16); g.useProgram(p); g.bindVertexArray(va); g.drawArrays(g.TRIANGLES, 0, 3); g.bindBuffer(g.PIXEL_PACK_BUFFER, null); g.readPixels(0, 0, 1, 16, g.RGBA, g.UNSIGNED_BYTE, px)
    good = arrived(px); g.bindVertexArray(null); g.useProgram(null); g.bindFramebuffer(g.FRAMEBUFFER, null); g.deleteProgram(p); g.deleteVertexArray(va); g.deleteFramebuffer(f); g.deleteTexture(t); g.deleteTexture(to)
  }
  of.set(form, good); return good
}
/** `px`: the picture read back, which is white all over if both pieces are there. */
export const arrived = (px: Uint8Array) => px.every((v) => v > 200)
/** Hands a packed picture of several layers to the graphics chip in small pieces, and says after each how many bytes it was. It must not be in use before this has ended. */
export function* strips(gl: THREE.WebGLRenderer, t: THREE.CompressedArrayTexture | THREE.DataArrayTexture): Generator<number, void> {
  const g = gl.getContext() as WebGL2RenderingContext, plain = (t.format as number) === THREE.RGBAFormat, all = 'isCompressedArrayTexture' in t ? t.mipmaps! : [t.image], form = new THREE.WebGLUtils(g, gl.extensions).convert(t.format as THREE.CompressedPixelFormat, t.colorSpace)!
  let piece = PIECE; if (!plain) { const asked = told.get(g)?.has(form), was = gl.getRenderTarget(); if (!pieced(g, form)) piece = Infinity; if (!asked) { gl.resetState(); gl.setRenderTarget(was) } }
  // first the room for it alone; three.js takes it for done from then on
  t.source.dataReady = false; t.needsUpdate = true; try { gl.initTexture(t) } finally { t.source.dataReady = true }
  const on = (gl.properties.get(t) as { __webglTexture: WebGLTexture }).__webglTexture, deep = t.image.depth
  for (const [level, m] of all.entries()) {
    const d = m.data as unknown as Uint8Array, row = d.byteLength / deep / Math.ceil(m.height / 4)
    if (plain) { const size = m.width * m.height * 4; for (let z = 0; z < deep; z++) for (let y = 0, n = Math.max(1, Math.floor(PIECE / (m.width * 4))); y < m.height; y += n) { const h = Math.min(n, m.height - y), from = z * size + y * m.width * 4, k = h * m.width * 4; gl.state.bindTexture(g.TEXTURE_2D_ARRAY, on); gl.state.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); gl.state.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texSubImage3D(g.TEXTURE_2D_ARRAY, level, 0, y, z, m.width, h, 1, g.RGBA, g.UNSIGNED_BYTE, d.subarray(from, from + k)); yield k } }
    else for (const b of bands(m.height, deep, row, piece)) { gl.state.bindTexture(g.TEXTURE_2D_ARRAY, on); g.compressedTexSubImage3D(g.TEXTURE_2D_ARRAY, level, 0, b.y, b.z, m.width, b.h, 1, form, d.subarray(b.from, b.from + b.bytes)); yield b.bytes }
  }
  if (t.generateMipmaps) { gl.state.bindTexture(g.TEXTURE_2D_ARRAY, on); g.generateMipmap(g.TEXTURE_2D_ARRAY) }
}
/** One frame's share of such a picture. True when all of it is there. */
export function share(it: Iterator<number, void>, most = LUMP * times(), ms = bit(HANDS)) {
  const t = performance.now(); let sent = 0
  do { const q = it.next(); if (q.done) return true; sent += q.value } while (sent + PIECE <= most && performance.now() - t < ms)
  return false
}
/** Hands a picture of several layers to the graphics chip, a frame's share at a time. It must not be in use before this has ended. */
export async function layered(gl: THREE.WebGLRenderer, t: THREE.CompressedArrayTexture | THREE.DataArrayTexture, step: Pace) {
  const it = strips(gl, t); while (!share(it)) await step(true)
  await step(true)
}
