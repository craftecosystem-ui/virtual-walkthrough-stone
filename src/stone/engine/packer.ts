/**
 * The scans' pictures lie on the graphics chip packed, at a quarter of their size, where the memory is shared with the page: on devices held in the hand. They are packed there itself (astc.ts), so nothing else is downloaded.
 * One picture at a time, a few milliseconds of it in a frame. A work is only shown when its pictures are done: until then its lighter copy stands. Where the chip cannot do it, or anything goes wrong, a picture stays as it came.
 * The packed bytes are not kept for a work that is let go of: they would weigh ten times what its file does. It is packed again when one comes back.
 */
import * as THREE from 'three'
import { pack, prepare, proves } from './astc'
import type { Pace } from './pace'

/** Dots across from which on it is worth it: all smaller pictures together weigh little. */
const LEAST = 1024
/** Milliseconds of packing in one frame, and blocks at least and at most. */
const EACH = 3, FEW = 4096, MANY = 262144
/** After so many pictures that failed, no more are tried. */
const FAULTS = 3
const WRAP = (g: WebGL2RenderingContext, w: THREE.Wrapping) => (w === THREE.RepeatWrapping ? g.REPEAT : w === THREE.MirroredRepeatWrapping ? g.MIRRORED_REPEAT : g.CLAMP_TO_EDGE)

export class Packer {
  /** Blocks in one frame; 0: nothing is packed. */
  private blocks = 0
  private faults = 0
  /** No portion is ever greater than the chip's own trial allows. */
  private top = 0
  private row: Promise<unknown> = Promise.resolve()
  /** What lies packed now, and what it weighed before: for the test tools. */
  done = { pictures: 0, was: 0, is: 0, ms: 0 }
  constructor(private gl: THREE.WebGLRenderer, private step: Pace, private how = { pack, prepare, proves }) { how.prepare(this.g) }
  private get g() { return this.gl.getContext() as WebGL2RenderingContext }
  /** Tries it out, while the museum is still closed. */
  async ready() { const speed = await this.how.proves(this.g).catch(() => 0); this.gl.resetState(); this.blocks = this.top = speed > 0 ? Math.min(MANY, Math.max(FEW, speed * EACH)) : 0 }
  /** After a portion one frame goes by with it and one without: where the first took clearly longer, the next portion is smaller, down to a few rows; where not, it grows again. So the walk's own pictures say how much there is room for. */
  private async breathe() {
    this.gl.resetState(); let t = performance.now(); await this.step(true); const packing = performance.now() - t; t = performance.now(); await this.step(true); const free = performance.now() - t
    this.blocks = packing > free + EACH ? Math.max(FEW, this.blocks / 2) : Math.min(this.top, this.blocks * 1.25)
  }
  get works() { return this.blocks > 0 && this.faults < FAULTS }

  /** Hands a picture over and packs it. The unpacked one is given back when the packed one stands. */
  put(t: THREE.Texture, /** nothing else is made of the same picture: only then is it packed, for three.js would give the others the unpacked one; and its dots go from the page as soon as the chip has them */ alone = true): Promise<void> {
    const { width: w = 0, height: h = 0 } = (t.image ?? {}) as { width?: number; height?: number }
    if (!this.works || !alone || Math.max(w, h) < LEAST || !t.generateMipmaps || t.minFilter !== THREE.LinearMipmapLinearFilter) return this.step(true).then(() => this.gl.initTexture(t))
    const job = this.row.then(() => this.one(t, w, h)); this.row = job.catch(() => {}); return job
  }
  private async one(t: THREE.Texture, w: number, h: number) {
    await this.step(true); if (this.g.isContextLost()) return; this.gl.initTexture(t); (t.source.data as { close?: () => void } | null)?.close?.(); if (!this.works) return
    const g = this.g, held = this.gl.properties.get(t) as { __webglTexture?: WebGLTexture }, was = held.__webglTexture; if (!was) return
    const from = performance.now(); let now: WebGLTexture | null = null
    try { await this.step(true); now = await this.how.pack(g, was, w, h, t.colorSpace === THREE.SRGBColorSpace, () => this.breathe(), () => this.blocks) } catch (e) { console.warn('[stone] a picture stays unpacked', e) }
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
