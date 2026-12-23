/** The close look's sums: which part of the picture is shown, and how long a centimetre of the real work is in it. Pure, for the tests. */

/** A part of the whole picture: how many times nearer, and its middle, from 0,0 at the top left to 1,1. */
export interface Part { z: number; x: number; y: number }
export const NEAREST = 16
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
/** One may look a little past the edge of the picture, so that no part of a tall work is out of reach. */
export const within = (p: Part): Part => { const z = clamp(p.z, 1, NEAREST), k = 0.25 * (1 - 1 / z) + 0.5 / z; return { z, x: clamp(p.x, Math.min(0.5, k - 0.25), Math.max(0.5, 1.25 - k)), y: clamp(p.y, Math.min(0.5, k - 0.25), Math.max(0.5, 1.25 - k)) } }
/** Nearer or farther by `f`, keeping still what lies at `u`,`v` of the window (0 to 1). */
export const about = (p: Part, f: number, u = 0.5, v = 0.5): Part => { const z = clamp(p.z * f, 1, NEAREST); return within({ z, x: p.x + (u - 0.5) * (1 / p.z - 1 / z), y: p.y + (v - 0.5) * (1 / p.z - 1 / z) }) }
/** What a drag of so many window-widths and window-heights leaves in the middle. */
export const slid = (p: Part, du: number, dv: number): Part => within({ z: p.z, x: p.x - du / p.z, y: p.y - dv / p.z })
/** For the camera: the whole picture is `w` by `h`; this much of it is drawn over the full window. */
export const offset = (p: Part, w: number, h: number): [number, number, number, number, number, number] => [w, h, (p.x - 0.5 / p.z) * w, (p.y - 0.5 / p.z) * h, w / p.z, h / p.z]

/**
 * Pixels of the window for one real centimetre, on a surface facing the visitor, `depth` metres in front of the camera. The works are shown
 * larger or smaller than they are (`height` against `real`), so a metre in the room is not a metre of the work. Null when the true size is not known.
 */
export function perCentimetre(a: { /** the camera's upright angle, degrees */ fov: number; /** height of the window, pixels */ tall: number; z: number; depth: number; height: number; real?: number }): number | null {
  if (!a.real || !(a.depth > 0) || !(a.height > 0)) return null
  return ((a.tall * a.z) / 2 / Math.tan((a.fov * Math.PI) / 360) / a.depth) * (a.height / a.real) * 0.01
}
const NICE = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500]
/** The longest round length that fits in `room` pixels: its centimetres, and its pixels. */
export function bar(perCm: number, room: number): { cm: number; px: number } | null {
  let cm = 0; for (const c of NICE) if (c * perCm <= room) cm = c
  return cm ? { cm, px: cm * perCm } : null
}
/** 5 mm, 2 cm, 1 m, in the visitor's own figures. */
export const written = (cm: number, tag: string) => { const [v, unit] = cm < 1 ? [cm * 10, 'millimeter'] : cm < 100 ? [cm, 'centimeter'] : [cm / 100, 'meter']; return v.toLocaleString(tag, { style: 'unit', unit, maximumFractionDigits: 1 }) }
