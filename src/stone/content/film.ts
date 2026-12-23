/** The film's stops as the build ships them. Pure data (no three.js, no React): the renderer plays it, the server seeds and checks it. */
import type { FilmStop } from './types'

export const FILM_STOPS: FilmStop[] = [
  { t: 0, p: [150, 118, 190], l: [0, 6, -20], hour: 'day', say: 'This palace is imagined. The stone carving inside it is real.' },
  { t: 7, p: [84, 92, 128], l: [0, 6, -24], say: 'Picture one mountain, and rooms made only by taking stone away.' },
  { t: 14, p: [22, 66, 112], l: [0, 2, 6], say: 'That is how rock-cut temples are made: from the top down, with nothing added.' },
  { t: 20, p: [1, 26, 141], l: [0, 9, 96] },
  { t: 25, p: [1.7, 7.8, 124], l: [-1, 7.8, 110] },
  { t: 29, p: [-0.5, 7.4, 114], l: [-6, 6.9, 99] },
  { t: 31, p: [-3, 7, 109], l: [-7, 6.6, 95], say: 'The way in is a narrow cleft. The walls keep the sun off, and the sound changes.' },
  { t: 33, p: [-5.1, 6.6, 104], l: [-6.6, 6.2, 90] },
  { t: 37, p: [-7.2, 5.7, 95], l: [-3.4, 5.6, 81] },
  { t: 41, p: [-4.8, 4.8, 86], l: [2, 5, 72] },
  { t: 45, p: [0.4, 3.9, 77], l: [5, 4.6, 62] },
  { t: 48, p: [4.3, 3, 68], l: [3.5, 6, 50] },
  { t: 51, p: [4.4, 2.3, 59], l: [0.5, 10, 24], say: 'Then the mountain opens.' },
  { t: 54.5, p: [1.5, 1.9, 49], l: [0, 15, 4] },
  { t: 58, p: [0, 1.9, 37], l: [0, 17, -4] },
  { t: 67, p: [18, 2.6, 26], l: [0, 13, -4], say: 'The tower was never raised. It is what was left when the court was cut away around it.' },
  { t: 74, p: [4.5, 1.8, 26], l: [0, 3.4, 4] },
  { t: 80, p: [0, 1.75, 13], l: [0, 2.6, -6], say: 'Inside it there is one room, one flame and one figure.' },
  { t: 87, p: [0, 1.75, -1.2], l: [0, 2.05, -6] },
  { t: 94, p: [0.4, 1.8, -2.3], l: [0, 2.1, -6], say: 'Durga, standing over the buffalo demon.' },
  { t: 97.5, p: [0.1, 1.75, 4.6], l: [0, 2.6, 18] },
  { t: 101, p: [0, 1.8, 12], l: [0, 3, 30], hour: 'gold' },
  { t: 107, p: [17, 1.9, 15], l: [34, 3, 18.9] },
  { t: 113, p: [30, 1.9, 18.9], l: [50, 2.2, 18.7] },
  { t: 120, p: [45, 1.9, 18.9], l: [58, 1.7, 14.4], say: 'The Workshop. Here you can watch a block become a figure, one stage at a time.' },
  { t: 128, p: [55.5, 1.9, 19], l: [58, 1.5, 14] },
  { t: 135, p: [50, 2.1, 19.2], l: [56, 1.7, 17] },
  { t: 142, p: [36, 1.9, 18.9], l: [22, 4, 14] },
  { t: 145, p: [26, 1.95, 16.6], l: [6, 3, 13.5] },
  { t: 149, p: [3, 2, 14.2], l: [-18, 3, 16] },
  { t: 153, p: [-22, 1.95, 17.6], l: [-44, 2.6, 18.9] },
  { t: 157, p: [-38, 1.9, 18.9], l: [-53.5, 2, 18.9], say: 'The Bazaar. Every piece in this room is the workshop’s own.' },
  { t: 162, p: [-48, 1.95, 20.1], l: [-54, 1.9, 18.6] },
  { t: 166.5, p: [-44.5, 1.95, 19.2], l: [-40, 2.2, 18.9] },
  { t: 171, p: [-35, 1.9, 18.9], l: [-12, 4, 13] },
  { t: 176, p: [-15, 2, 15.4], l: [8, 5, 8] },
  { t: 181, p: [7, 2, 14.2], l: [32, 3.6, 0] },
  { t: 187, p: [24.5, 1.9, 11], l: [36, 3.6, -4] },
  { t: 191.5, p: [28.5, 1.9, -4], l: [60, 4, -4], say: 'The nave is stone shaped like timber. Its ribs hold nothing up.' },
  { t: 194.5, p: [36, 1.9, -4], l: [74, 4, -4] },
  { t: 198.5, p: [47, 1.9, -4], l: [90, 3.6, -4] },
  { t: 208.5, p: [80, 1.9, -4], l: [92, 3.0, -4], say: 'In the evening the sun comes in at the west window and reaches the far end of the room.' },
  { t: 215.5, p: [66, 2.6, -4], l: [36, 9, -4] },
  { t: 224.5, p: [31, 2, -5.6], l: [-20, 5, -20] },
  { t: 231.5, p: [0, 2.1, -29], l: [0, 4.5, -50], say: 'North, into the dark.' },
  { t: 235, p: [0, 2, -37.5], l: [0, 4, -58] },
  { t: 238.5, p: [0, 1.85, -45], l: [0, 3.5, -70], hour: 'day' },
  { t: 245.5, p: [1.0, 1.8, -54.5], l: [0, 2.0, -60], say: 'Sixty-four pillars, left standing. The carving between them is from India.' },
  { t: 253.5, p: [0, 2.0, -64.6], l: [-10, 2.2, -68] },
  { t: 261.5, p: [1.2, 1.9, -73.5], l: [0, 2.2, -78], say: 'Look at the beads and the openwork. Each hollow was cut out by hand or tool.' },
  { t: 269.5, p: [0, 1.9, -96], l: [0, 1.6, -115], hour: 'night' },
  { t: 276.5, p: [0, 1.9, -107.5], l: [0, -4, -138], say: 'Beyond the hall, the ground steps down to water.' },
  { t: 283, p: [16, 1.9, -109.5], l: [31, 2.4, -122] },
  { t: 289, p: [28, 1.9, -124], l: [44, 2.6, -124.5] },
  { t: 293, p: [36, 1.9, -124.5], l: [52, 3.2, -127] },
  { t: 299, p: [44, 1.9, -124], l: [53, 3.7, -131.5], say: 'The Gallery of Reliefs. Sixteen works from this museum, carved again across two walls.' },
  { t: 308, p: [60, 1.9, -124.8], l: [67, 3.7, -117.5] },
  { t: 316, p: [76, 1.9, -124.5], l: [92, 3.6, -124.5] },
  { t: 322, p: [87, 1.9, -124.5], l: [112, 7, -124.5] },
  { t: 329, p: [94, 1.9, -124.5], l: [113, 9.5, -124.5], say: 'And at its end, a Buddha from Gandhara, grown to fifteen metres.' },
  { t: 338, p: [99, 6, -122], l: [114, 10.5, -124.5] },
  { t: 344, p: [95, 24, -124.5], l: [113, 11, -124.5] },
  { t: 350, p: [66, 40, -122], l: [10, 4, -138] },
  { t: 357, p: [24, 24, -118], l: [0, -4, -142] },
  { t: 364, p: [3, 7, -113], l: [0, -9, -142] },
  { t: 372, p: [0, -9.5, -132], l: [0, -13.4, -146], say: 'Thirteen places, and carving from many countries and centuries. Walk where you like.' },
  { t: 382, p: [0, -11.3, -133.5], l: [0, 6, -166] },
]

export interface Line { t: number; /** when the caption leaves */ end: number; say: string }
/** The script: one source for the captions and the voice. A line stays long enough to be read aloud, or until the next one. */
export function linesOf(stops: readonly FilmStop[]): Line[] {
  const said = stops.filter((k) => k.say), last = stops.length ? stops[stops.length - 1].t : 0
  return said.map((k, i) => ({ t: k.t, say: k.say!, end: Math.min(k.t + Math.max(4, k.say!.split(/\s+/).length / 2.4 + 0.6), said[i + 1]?.t ?? last) }))
}
export const captionAt = (lines: readonly Line[], t: number): string => lines.find((l) => t >= l.t && t < l.end)?.say ?? ''

const cr = (a: number, b: number, c: number, d: number, ta: number, tb: number, tc: number, td: number, t: number) => { // Catmull-Rom with uneven times
  const m1 = (c - a) / (tc - ta || 1), m2 = (d - b) / (td - tb || 1), h = tc - tb, s = (t - tb) / h, s2 = s * s, s3 = s2 * s
  return (2 * s3 - 3 * s2 + 1) * b + (s3 - 2 * s2 + s) * h * m1 + (-2 * s3 + 3 * s2) * c + (s3 - s2) * h * m2
}
/** Where the camera is and looks at a moment of the film, and the stop it has passed. */
export function filmAt(stops: readonly FilmStop[], t: number): { p: [number, number, number]; l: [number, number, number]; i: number } {
  const n = stops.length; let i = 0; while (i < n - 2 && stops[i + 1].t <= t) i++
  const K = [stops[Math.max(0, i - 1)], stops[i], stops[i + 1], stops[Math.min(n - 1, i + 2)]], f = (k: 'p' | 'l') => [0, 1, 2].map((q) => cr(K[0][k][q], K[1][k][q], K[2][k][q], K[3][k][q], K[0].t, K[1].t, K[2].t, K[3].t, t)) as [number, number, number]
  return { p: f('p'), l: f('l'), i }
}
