/**
 * The scans' pictures lie on the graphics chip packed, at a quarter of their size, where the memory is shared with the page: on devices held in the hand. They are packed there itself (astc.ts), so nothing else is downloaded.
 * A picture is shown as it came, as soon as it is there; it is packed afterwards, when the walk is calm and nothing else is being fetched, one at a time and a few milliseconds of it in a frame. Where the chip cannot do it, or anything goes wrong, it stays as it came.
 * The packed bytes are not kept for a work that is let go of: they would weigh ten times what its file does. It is packed again when one comes back.
 */
import * as THREE from 'three'
import { pack, prepare, proves, strip, stripped } from './astc'
import type { Pace } from './pace'

/** Whether pictures are packed at all. False: they lie on the chip as they came. */
export const PACKING = true
/** Whether great pictures go over in strips, one in a frame. The page then never stands still for one, but the works come later for it: on a tablet the White Gallery was calm after 32 s and not after 24, so they go whole for now. */
export const STRIPS = false
/** Dots across from which on it is worth it: all smaller pictures together weigh little. */
const LEAST = 1024
/** Milliseconds of packing in one frame, and blocks at least and at most. */
const EACH = 3, FEW = 4096, MANY = 262144
/** Bytes of an unpacked picture handed over in one frame. A tablet's page stood still for 200 to 400 ms while one of 16 MB or more went over whole: it is more than the browser's store for the way to the chip takes, and it waits there for all that is being drawn. */
const SHARE = 2 ** 22
/** Milliseconds for which nothing was fetched before the packing begins; bytes that lie there unpacked from which on it does not wait for that; and from which on the next picture waits for it. */
const CALM = 500, HASTE = 400e6, FULL = 700e6
/** So many frames are looked back on. */
const LOOK = 8
const middle = (l: number[]) => [...l].sort((a, b) => a - b)[l.length >> 1]!
/** After so many pictures that failed, no more are tried. */
const FAULTS = 3
const WRAP = (g: WebGL2RenderingContext, w: THREE.Wrapping) => (w === THREE.RepeatWrapping ? g.REPEAT : w === THREE.MirroredRepeatWrapping ? g.MIRRORED_REPEAT : g.CLAMP_TO_EDGE)

type Job = { t: THREE.Texture; w: number; h: number; bytes: number; gone: boolean }
export class Packer {
  /** Blocks in one frame; 0: nothing is packed. */
  private blocks = 0
  private faults = 0
  /** Pictures may go over in strips. */
  private strips = false
  /** No portion is ever greater than the chip's own trial allows. */
  private top = 0
  private row: Promise<unknown> = Promise.resolve()
  /** What lies there as it came and is to be packed. */
  private jobs: Job[] = []
  private plain = 0
  private working = false
  /** When something was last fetched. */
  private stirred = 0
  /** What lies packed now, and what it weighed before: for the test tools. */
  done = { pictures: 0, was: 0, is: 0, ms: 0 }
  constructor(private gl: THREE.WebGLRenderer, private step: Pace, private quiet: () => boolean, private how = { pack, prepare, proves, strip, stripped }, private on = PACKING, private inStrips = STRIPS) { if (on) how.prepare(this.g) }
  private get g() { return this.gl.getContext() as WebGL2RenderingContext }
  /** Tries it out, while the museum is still closed. */
  async ready() { const speed = this.on ? await this.how.proves(this.g).catch(() => 0) : 0; this.strips = this.inStrips && (await this.how.stripped(this.g).catch(() => false)); this.gl.resetState(); this.blocks = this.top = speed > 0 ? Math.min(MANY, Math.max(FEW, speed * EACH)) : 0 }
  /** Milliseconds of the last frames in which something was packed, and of those in which nothing was. */
  private with: number[] = []
  private without: number[] = []
  private async frame(of: number[]) { const t = performance.now(); await this.step(true); const ms = performance.now() - t; if (ms > 4) { of.push(ms); if (of.length > LOOK) of.shift() } }
  /** Between two portions. The walk's own frames say how much there is room for: where the middle one of the last with a portion took clearly longer than the middle one of those without, the next portions are smaller, down to a quarter; where not, they grow again.
   * One frame alone says nothing: on a tablet they lie between 14 and 42 ms with nothing packed. */
  private async breathe() {
    this.gl.resetState(); await this.frame(this.with); await this.calm(); if (this.with.length < LOOK || this.without.length < LOOK / 2) return
    const more = middle(this.with) > middle(this.without) + EACH; this.blocks = more ? Math.max(this.top / 4, this.blocks / 2) : Math.min(this.top, this.blocks * 1.25); if (more) this.with = []
  }
  /** What is being fetched goes first, unless too much lies there unpacked. */
  private async calm(ms = 0) { while (this.plain < HASTE && !this.g.isContextLost()) { if (!this.quiet()) this.stirred = performance.now(); else if (performance.now() - this.stirred >= ms) return; await new Promise((r) => setTimeout(r, 50)) } }
  get works() { return this.blocks > 0 && this.faults < FAULTS }
  /** Nothing is waiting to be packed: for the test tools. */
  get idle() { return !this.working }

  /** Hands a picture over; it can be shown when this ends. It is packed later, and the unpacked one is given back when the packed one stands. */
  put(t: THREE.Texture, /** nothing else is made of the same picture: only then is it packed, for three.js would give the others the unpacked one; and its dots go from the page as soon as the chip has them */ alone = true): Promise<void> {
    const { width: w = 0, height: h = 0 } = (t.image ?? {}) as { width?: number; height?: number }
    if (!alone || Math.max(w, h) < LEAST || !t.generateMipmaps || t.minFilter !== THREE.LinearMipmapLinearFilter) return this.step(true).then(() => this.gl.initTexture(t))
    const job = this.row.then(async () => {
      while (this.plain > FULL && this.works && this.working && !this.g.isContextLost()) await new Promise((r) => setTimeout(r, 20))
      await this.step(true); if (this.g.isContextLost()) return; await this.lay(t, w, h); (t.source.data as { close?: () => void } | null)?.close?.(); if (!this.works) return
      const j: Job = { t, w, h, bytes: (w * h * 16) / 3, gone: false }; this.jobs.push(j); this.plain += j.bytes
      t.addEventListener('dispose', () => { if (j.gone) return; j.gone = true; this.settled(j) }); void this.work()
    }); this.row = job.catch(() => {}); return job
  }
  private settled(j: Job) { if (j.bytes) { this.plain -= j.bytes; j.bytes = 0 } this.jobs = this.jobs.filter((q) => q !== j) }
  /** One after another, the heaviest first, until none is left. */
  private async work() {
    if (this.working) return; this.working = true; this.stirred = performance.now()
    try { while (this.jobs.length && this.works && !this.g.isContextLost()) { await this.calm(CALM); const j = this.jobs.reduce<Job | null>((a, b) => (!a || b.bytes > a.bytes ? b : a), null); if (j) { await this.one(j); this.settled(j) } } } finally { this.working = false; if (!this.works) { this.jobs = []; this.plain = 0 } }
  }
  /** The picture as it came, a strip of it in a frame, and its levels with the last. */
  private async lay(t: THREE.Texture, w: number, h: number) {
    const im = t.source.data as ImageBitmap, g = this.g; if (!this.strips || typeof ImageBitmap === 'undefined' || !(im instanceof ImageBitmap) || t.flipY || t.premultiplyAlpha) { this.gl.initTexture(t); return }
    // first the room for it alone; three.js takes it for done from then on
    t.source.dataReady = false; try { this.gl.initTexture(t) } finally { t.source.dataReady = true }
    const on = (this.gl.properties.get(t) as { __webglTexture?: WebGLTexture }).__webglTexture!, rows = Math.max(16, Math.floor(SHARE / (w * 4)))
    for (let y = 0; y < h; y += rows) { if (y) await this.step(true); if (g.isContextLost()) return; this.gl.state.activeTexture(g.TEXTURE0); this.gl.state.bindTexture(g.TEXTURE_2D, on); this.how.strip(g, im, w, y, Math.min(rows, h - y)); if (y + rows >= h) g.generateMipmap(g.TEXTURE_2D); this.gl.resetState() }
  }
  /** Until the chip has done what it was given. It is only asked how far it is, a frame at a time, and never waited for: a question it has to answer at once (getError, clientWaitSync) stops the page until all that is being drawn is done. */
  private async through() { const g = this.g, f = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!f) return; g.flush(); for (let k = 0; k < 600 && !g.isContextLost(); k++) { await this.frame(this.without); if (g.getSyncParameter(f, g.SYNC_STATUS) === g.SIGNALED) break } g.deleteSync(f) }
  private async one(j: Job) {
    const { t, w, h } = j, g = this.g, held = this.gl.properties.get(t) as { __webglTexture?: WebGLTexture }, was = held.__webglTexture; if (!was || j.gone) return
    const from = performance.now(); let now: WebGLTexture | null = null
    try { await this.frame(this.without); if (j.gone) return; now = await this.how.pack(g, was, w, h, t.colorSpace === THREE.SRGBColorSpace, () => this.breathe(), () => this.blocks, () => j.gone); this.gl.resetState(); if (now) await this.through() } catch (e) { console.warn('[stone] a picture stays unpacked', e) }
    // the picture may have been let go of meanwhile, with all it held
    if (now && !j.gone && this.gl.properties.get(t) === held && held.__webglTexture === was && !g.isContextLost()) {
      const T = g.TEXTURE_2D, a = this.gl.extensions.get('EXT_texture_filter_anisotropic') as { TEXTURE_MAX_ANISOTROPY_EXT: number } | null; g.activeTexture(g.TEXTURE0); g.bindTexture(T, now)
      g.texParameteri(T, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(T, g.TEXTURE_MAG_FILTER, t.magFilter === THREE.NearestFilter ? g.NEAREST : g.LINEAR); g.texParameteri(T, g.TEXTURE_WRAP_S, WRAP(g, t.wrapS)); g.texParameteri(T, g.TEXTURE_WRAP_T, WRAP(g, t.wrapT)); if (a && t.anisotropy > 1) g.texParameterf(T, a.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(t.anisotropy, this.gl.capabilities.getMaxAnisotropy()))
      held.__webglTexture = now; g.deleteTexture(was); this.done.pictures++; this.done.was += (w * h * 16) / 3; this.done.is += (w * h * 4) / 3; this.done.ms += performance.now() - from
    } else if (now) g.deleteTexture(now)
    else if (!j.gone) this.faults++
    this.gl.resetState()
  }
}
