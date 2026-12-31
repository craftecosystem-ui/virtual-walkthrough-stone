/**
 * Waits that end. The graphics driver makes programs, and helpers off the page's thread unpack stone and pictures; one of them that never answers held the opening page, a change of quality or the way back after the graphics
 * were lost for ever. As long as something of the same kind becomes ready, however slowly, all of it is waited for; only when nothing has for `VAIN` is the wait given up.
 */
import type { Camera, Material, Object3D, WebGLRenderer } from 'three'

/** Milliseconds without any sign after which nobody waits any longer. */
export const VAIN = 90000
/** And after that, till something comes again: what never answered once is not given the whole time at every further step, or an opening of ten steps took a quarter of an hour. */
export const DOUBT = 5000
const LOOK = 10, BEAT = 500, STEP = 1000
/** How long there has been no sign, in time the page itself went on: a page held up by its own work for half a minute, or a laptop that slept, has waited for nobody. */
export class Quiet {
  private at: number
  private spent = 0
  private was: unknown = this
  constructor(private now = () => performance.now()) { this.at = now() }
  /** Milliseconds since `sign` last changed. */
  since(sign: unknown) { const t = this.now(), step = Math.min(STEP, t - this.at); this.at = t; this.spent = sign === this.was ? this.spent + step : 0; this.was = sign; return this.spent }
}
const rest = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

interface Program { isReady(): boolean }
const known = new WeakSet<Program>()
let made = 0, doubted = -1
/**
 * In the place of the renderer's own `compileAsync`, which asks for ever: over when every program of these things is ready, when the graphics are lost, or when for `VAIN` no program anywhere has become ready.
 * What is not ready then is waited for by the first picture that needs it, as if nobody had asked for it beforehand.
 */
export async function compiled(gl: Pick<WebGLRenderer, 'compile' | 'properties' | 'getContext'>, o: Object3D, camera: Camera, scene: Object3D | null = null, wait = rest, now?: () => number): Promise<Object3D> {
  const left = gl.compile(o, camera, scene as never) as unknown as Set<Material>, quiet = new Quiet(now)
  if (!gl.getContext().getExtension('KHR_parallel_shader_compile')) await wait(LOOK) // it can only be asked by waiting for it: a moment's start, as the renderer gives it
  for (;;) {
    for (const m of left) { const p = (gl.properties.get(m) as { currentProgram?: Program }).currentProgram; if (p && !p.isReady()) continue; left.delete(m); if (p && !known.has(p)) { known.add(p); made++ } }
    if (!left.size || gl.getContext().isContextLost()) return o
    if (quiet.since(made) >= (doubted === made ? DOUBT : VAIN)) { doubted = made; console.warn(`[stone] nobody waits any longer for the programs of ${left.size} kinds of stone`); return o }
    await wait(LOOK)
  }
}

/** The helpers have given no sign. */
export class Vain extends Error { constructor(what: string) { super(`${what}: no answer from what was to do it`) } }
/** What has come from everybody who does the same kind of work. Unpackers are made anew from room to room: with a memory of its own, each of them was given the whole time again. */
export class Signs { came = 0; doubted = -1 }
/** Helpers of one kind. As long as one thing after the other comes from them, all of it is waited for. When for `VAIN` nothing has, everything they still owe is given up in the same moment, not one thing after another. */
export class Crew {
  private round = 0
  /** `anew`: sends them away, so that what is asked for next is done in another way or by others. */
  constructor(private anew: () => void = () => {}, private wait = rest, private now?: () => number, private signs = new Signs()) {}
  async brings<T>(job: Promise<T>, what: string): Promise<T> {
    let over = false; const quiet = new Quiet(this.now), mine = this.round, s = this.signs, came = job.finally(() => { over = true; s.came++ })
    const vain = (async (): Promise<never> => { for (;;) { if (over) return new Promise(() => {}); if (mine !== this.round) throw new Vain(what); if (quiet.since(s.came) >= (s.doubted === s.came ? DOUBT : VAIN)) { s.doubted = s.came; this.round++; this.anew(); throw new Vain(what) } await this.wait(BEAT) } })()
    came.catch(() => {}); vain.catch(() => {}); return Promise.race([came, vain])
  }
  /** The same, and asked for once more if there was no answer. */
  async again<T>(job: () => Promise<T>, what: string): Promise<T> {
    try { return await this.brings(job(), what) } catch (e) { if (!(e instanceof Vain)) throw e; console.warn('[stone]', e.message); return this.brings(job(), what) }
  }
}
