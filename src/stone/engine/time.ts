/**
 * The time between two pictures. All of it is made good, however long a slow card takes for one, or else walking, flight and film would run at half their speed there and leave their sound.
 * After a real pause, a jolt or a hidden page, no more than this many seconds are.
 */
export const MOST = 0.25
/** The longest that legs, drops and whatever else could go through something, or burst, moves at once. */
const PART = 0.05
export const passed = (real: number) => Math.min(MOST, Math.max(0, real))
/** `dt` in equal parts of at most a twentieth of a second, one after another. */
export function inParts(dt: number, move: (dt: number) => void) { const n = Math.max(1, Math.ceil(dt / PART - 1e-9)); for (let k = 0; k < n; k++) move(dt / n) }

/** How fast somebody goes, told from picture to picture: between two of them the screen ticks on, and a tick that shows nothing new is no standing still. */
export class Pace {
  private x = 0
  private z = 0
  private at = 0
  private n = -1
  private v = 0
  /** `n` counts the pictures, `t` is the tick's time in milliseconds. */
  of(n: number, t: number, x: number, z: number) {
    if (n !== this.n) { const s = (t - this.at) / 1000; this.v = this.n < 0 || s <= 0 ? 0 : Math.hypot(x - this.x, z - this.z) / s; this.x = x; this.z = z; this.at = t; this.n = n } else if (t - this.at > 500) this.v = 0
    return this.v
  }
}
