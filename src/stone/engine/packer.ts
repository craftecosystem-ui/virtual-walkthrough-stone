/**
 * The scans' pictures lie on the graphics chip packed, at a quarter of their size, where the memory is shared with the page: on devices held in the hand. They are packed there itself (astc.ts), so nothing else is downloaded.
 * One picture at a time, a few milliseconds of it in a frame. A work is only shown when its pictures are done: until then its lighter copy stands. Where the chip cannot do it, or anything goes wrong, a picture stays as it came.
 * The packed bytes are not kept for a work that is let go of: they would weigh ten times what its file does. It is packed again when one comes back.
 */
import * as THREE from 'three'
import { pack, prepare, proves, strip, stripped } from './astc'
import type { Pace } from './pace'

/** Dots across from which on it is worth it: all smaller pictures together weigh little. */
const LEAST = 1024
/** Milliseconds of packing in one frame, and blocks at least and at most. */
const EACH = 3, FEW = 4096, MANY = 262144
/** Bytes of an unpacked picture handed over in one frame. A tablet's page stood still for 200 to 400 ms while one of 16 MB or more went over whole: it is more than the browser's store for the way to the chip takes, and it waits there for all that is being drawn. */
const SHARE = 4e6
/** So many frames are looked back on. */
const LOOK = 8
const middle = (l: number[]) => [...l].sort((a, b) => a - b)[l.length >> 1]!
/** After so many pictures that failed, no more are tried. */
const FAULTS = 3
const WRAP = (g: WebGL2RenderingContext, w: THREE.Wrapping) => (w === THREE.RepeatWrapping ? g.REPEAT : w === THREE.MirroredRepeatWrapping ? g.MIRRORED_REPEAT : g.CLAMP_TO_EDGE)

export class Packer {
  /** Blocks in one frame; 0: nothing is packed. */
  private blocks = 0
  private faults = 0
  /** Pictures may go over in strips. */
  private strips = false
  /** No portion is ever greater than the chip's own trial allows. */
  private top = 0
  private row: Promise<unknown> = Promise.resolve()
  /** What lies packed now, and what it weighed before: for the test tools. */
  done = { pictures: 0, was: 0, is: 0, ms: 0 }
  constructor(private gl: THREE.WebGLRenderer, private step: Pace, private how = { pack, prepare, proves, strip, stripped }) { how.prepare(this.g) }
  private get g() { return this.gl.getContext() as WebGL2RenderingContext }
  /** Tries it out, while the museum is still closed. */
  async ready() { const speed = await this.how.proves(this.g).catch(() => 0); this.strips = await this.how.stripped(this.g).catch(() => false); this.gl.resetState(); this.blocks = this.top = speed > 0 ? Math.min(MANY, Math.max(FEW, speed * EACH)) : 0 }
  /** Milliseconds of the last frames in which something was packed, and of those in which nothing was. */
  private with: number[] = []
  private without: number[] = []
  private async frame(of: number[]) { const t = performance.now(); await this.step(true); const ms = performance.now() - t; if (ms > 4) { of.push(ms); if (of.length > LOOK) of.shift() } }
  /** Between two portions. The walk's own frames say how much there is room for: where the middle one of the last with a portion took clearly longer than the middle one of those without, the next portions are smaller, down to a quarter; where not, they grow again.
   * One frame alone says nothing: on a tablet they lie between 14 and 42 ms with nothing packed. */
  private async breathe() {
    this.gl.resetState(); await this.frame(this.with); if (this.with.length < LOOK || this.without.length < LOOK / 2) return
    const more = middle(this.with) > middle(this.without) + EACH; this.blocks = more ? Math.max(this.top / 4, this.blocks / 2) : Math.min(this.top, this.blocks * 1.25); if (more) this.with = []
  }
  get works() { return this.blocks > 0 && this.faults < FAULTS }

  /** Hands a picture over and packs it. The unpacked one is given back when the packed one stands. */
  put(t: THREE.Texture, /** nothing else is made of the same picture: only then is it packed, for three.js would give the others the unpacked one; and its dots go from the page as soon as the chip has them */ alone = true): Promise<void> {
    const { width: w = 0, height: h = 0 } = (t.image ?? {}) as { width?: number; height?: number }
    if (!alone || Math.max(w, h) < LEAST || !t.generateMipmaps || t.minFilter !== THREE.LinearMipmapLinearFilter) return this.step(true).then(() => this.gl.initTexture(t))
    const job = this.row.then(() => this.one(t, w, h)); this.row = job.catch(() => {}); return job
  }
  /** The picture as it came, a strip of it in a frame, and then its levels. */
  private async lay(t: THREE.Texture, w: number, h: number) {
    const im = t.source.data as ImageBitmap, g = this.g; if (!this.strips || typeof ImageBitmap === 'undefined' || !(im instanceof ImageBitmap) || t.flipY || t.premultiplyAlpha) { this.gl.initTexture(t); return }
    // first the room for it alone; three.js takes it for done from then on
    t.source.dataReady = false; try { this.gl.initTexture(t) } finally { t.source.dataReady = true }
    const on = (this.gl.properties.get(t) as { __webglTexture?: WebGLTexture }).__webglTexture!, rows = Math.max(16, Math.floor(SHARE / (w * 4)))
    for (let y = 0; y < h; y += rows) { if (y) await this.step(true); if (g.isContextLost()) return; this.gl.state.activeTexture(g.TEXTURE0); this.gl.state.bindTexture(g.TEXTURE_2D, on); this.how.strip(g, im, w, y, Math.min(rows, h - y)); this.gl.resetState() }
    await this.step(true); this.gl.state.activeTexture(g.TEXTURE0); this.gl.state.bindTexture(g.TEXTURE_2D, on); g.generateMipmap(g.TEXTURE_2D)
  }
  private async one(t: THREE.Texture, w: number, h: number) {
    await this.frame(this.without); if (this.g.isContextLost()) return; await this.lay(t, w, h); (t.source.data as { close?: () => void } | null)?.close?.(); if (!this.works) return
    const g = this.g, held = this.gl.properties.get(t) as { __webglTexture?: WebGLTexture }, was = held.__webglTexture; if (!was) return
    const from = performance.now(); let now: WebGLTexture | null = null
    try { await this.frame(this.without); await this.frame(this.without); now = await this.how.pack(g, was, w, h, t.colorSpace === THREE.SRGBColorSpace, () => this.breathe(), () => this.blocks) } catch (e) { console.warn('[stone] a picture stays unpacked', e) }
    // the picture may have been let go of meanwhile, with all it held
    if (now && this.gl.properties.get(t) === held && held.__webglTexture === was && !g.isContextLost()) {
      const T = g.TEXTURE_2D, a = this.gl.extensions.get('EXT_texture_filter_anisotropic') as { TEXTURE_MAX_ANISOTROPY_EXT: number } | null; g.activeTexture(g.TEXTURE0); g.bindTexture(T, now)
      g.texParameteri(T, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(T, g.TEXTURE_MAG_FILTER, t.magFilter === THREE.NearestFilter ? g.NEAREST : g.LINEAR); g.texParameteri(T, g.TEXTURE_WRAP_S, WRAP(g, t.wrapS)); g.texParameteri(T, g.TEXTURE_WRAP_T, WRAP(g, t.wrapT)); if (a && t.anisotropy > 1) g.texParameterf(T, a.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(t.anisotropy, this.gl.capabilities.getMaxAnisotropy()))
      held.__webglTexture = now; g.deleteTexture(was); this.done.pictures++; this.done.was += (w * h * 16) / 3; this.done.is += (w * h * 4) / 3; this.done.ms += performance.now() - from
    } else if (now) g.deleteTexture(now)
    else this.faults++
    this.gl.resetState()
  }
}
