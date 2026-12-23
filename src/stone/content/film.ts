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
  { t: 58, p: [0, 1.9, 34], l: [0, 17, -4] },
  { t: 67, p: [18, 2.6, 26], l: [0, 13, -4], say: 'The tower was never raised. It is what was left when the court was cut away around it.' },
  { t: 74, p: [4.2, 1.8, 22.5], l: [0, 3.4, 4] },
  { t: 80, p: [0, 1.75, 13], l: [0, 2.6, -6], say: 'Inside it there is one room, one flame and one figure.' },
  { t: 87, p: [0, 1.75, -1.2], l: [0, 2.05, -6] },
  { t: 94, p: [0.4, 1.8, -2.3], l: [0, 2.1, -6], say: 'Durga, standing over the buffalo demon.' },
  { t: 97.5, p: [0.1, 1.75, 4.6], l: [0, 2.6, 18] },
  { t: 101, p: [0, 1.8, 12], l: [12, 3, 20], hour: 'gold' },
  { t: 107, p: [17, 1.9, 15], l: [39.7, 3, 12.5] },
  { t: 112, p: [32.3, 1.9, 9.4], l: [44.6, 2.4, 18.7] },
  { t: 115.5, p: [41.1, 1.9, 13.9], l: [45.9, 2.2, 28.1] },
  { t: 118, p: [39.6, 1.9, 21.3], l: [50.8, 2, 31.6] },
  { t: 120, p: [44.6, 1.9, 27.3], l: [60.7, 1.7, 33], say: 'The Workshop. Here you can watch a block become a figure, one stage at a time.' },
  { t: 128, p: [56.1, 1.9, 35.4], l: [61, 1.5, 32.7] },
  { t: 135, p: [51.4, 2.1, 32.4], l: [57.6, 1.7, 34] },
  { t: 139.5, p: [45.9, 1.9, 28.1], l: [39.9, 2.4, 14.6] },
  { t: 141, p: [41.4, 1.9, 25], l: [37.1, 2.6, 11] },
  { t: 142.5, p: [40.2, 1.9, 18.3], l: [36.1, 2.8, 7.7] },
  { t: 144.2, p: [41.9, 1.95, 14.5], l: [21.3, 2.8, 10.9] },
  { t: 145.5, p: [39.3, 1.95, 12.3], l: [10, 3, 13.3] },
  { t: 147.3, p: [30.4, 2, 8.9], l: [-6, 3, 18] },
  { t: 151.8, p: [2, 2, 20.5], l: [-30, 3, 14] },
  { t: 156.5, p: [-32.3, 1.95, 9.4], l: [-44.6, 2.4, 18.7] },
  { t: 157.8, p: [-37.7, 1.95, 11.7], l: [-43.7, 2.4, 20.2] },
  { t: 159, p: [-41.3, 1.9, 14.4], l: [-47.5, 2.2, 29.3], say: 'The Bazaar. Every piece in this room is the workshop’s own.' },
  { t: 160.2, p: [-40.3, 1.9, 20.7], l: [-54.1, 2, 33.9] },
  { t: 161, p: [-41.4, 1.9, 25], l: [-54.1, 2, 33.9] },
  { t: 164, p: [-49.3, 1.95, 32], l: [-55.1, 1.9, 34.2] },
  { t: 167, p: [-45.9, 1.95, 28.1], l: [-39.9, 2.6, 14.6] },
  { t: 168.7, p: [-41.4, 1.9, 25], l: [-37.6, 3, 9.7] },
  { t: 170, p: [-40.6, 1.9, 18], l: [-36.1, 3.5, 7.7] },
  { t: 172.5, p: [-39.7, 2.1, 12.5], l: [-19.8, 6, -1.2] },
  { t: 176, p: [-30.1, 6, 6.9], l: [0, 8, -26] },
  { t: 181, p: [-17, 12.5, -25], l: [2, 8, -31] },
  { t: 187, p: [15, 10.5, -29], l: [44.6, 4, -26.7] },
  { t: 192, p: [31.9, 2.4, -17.2], l: [60, 3.6, -20.1], say: 'The nave is stone shaped like timber. Its ribs hold nothing up.' },
  { t: 195, p: [42.8, 1.9, -20.9], l: [74, 4, -20.1] },
  { t: 200, p: [59, 1.9, -20.1], l: [102, 3.6, -20.1] },
  { t: 208.5, p: [92, 1.9, -20.1], l: [104, 3, -20.1], say: 'In the evening the sun comes in at the west window and reaches the far end of the room.' },
  { t: 215.5, p: [78, 2.6, -20.1], l: [48, 9, -20.1] },
  { t: 223, p: [52, 2, -20.1], l: [30, 4, -18] },
  { t: 225, p: [42.9, 2, -20.5], l: [20, 5, -18] },
  { t: 228, p: [30.3, 2, -17.2], l: [0, 5, -34] },
  { t: 232, p: [14.7, 2.1, -29.5], l: [0, 4.5, -52], say: 'North, into the dark.' },
  { t: 235.5, p: [0.6, 2, -37], l: [0, 4, -62] },
  { t: 238.5, p: [0, 1.85, -49], l: [0, 3.5, -80], hour: 'day' },
  { t: 245.5, p: [1, 1.8, -64.5], l: [0, 2, -70], say: 'Sixty-four pillars, left standing. The carving between them is from India.' },
  { t: 253.5, p: [0, 2, -74.6], l: [-10, 2.2, -78] },
  { t: 261.5, p: [1.2, 1.9, -83.5], l: [0, 2.2, -88], say: 'Look at the beads and the openwork. Each hollow was cut out by hand or tool.' },
  { t: 269.5, p: [0, 1.9, -106], l: [0, 1.6, -131], hour: 'night' },
  { t: 276.5, p: [0, 1.9, -121], l: [0, -4, -154], say: 'Beyond the hall, the ground steps down to water.' },
  { t: 283, p: [16, 1.9, -125.5], l: [31, 2.4, -138] },
  { t: 289, p: [28, 1.9, -140], l: [44, 2.6, -140.5] },
  { t: 293, p: [36, 1.9, -140.5], l: [52, 3.2, -143] },
  { t: 299, p: [44, 1.9, -140], l: [53, 3.7, -147.5], say: 'The Gallery of Reliefs. Sixteen works from this museum, carved again across two walls.' },
  { t: 308, p: [60, 1.9, -140.8], l: [67, 3.7, -133.5] },
  { t: 316, p: [76, 1.9, -140.5], l: [92, 3.6, -140.5] },
  { t: 322, p: [87, 1.9, -140.5], l: [112, 7, -140.5] },
  { t: 329, p: [94, 1.9, -140.5], l: [113, 9.5, -140.5], say: 'And at its end, a Buddha from Gandhara, grown to fifteen metres.' },
  { t: 338, p: [99, 6, -138], l: [114, 10.5, -140.5] },
  { t: 344, p: [95, 24, -140.5], l: [113, 11, -140.5] },
  { t: 350, p: [66, 40, -138], l: [10, 4, -154] },
  { t: 357, p: [24, 24, -134], l: [0, -4, -158] },
  { t: 364, p: [3, 7, -129], l: [0, -9, -158] },
  { t: 372, p: [0, -9.5, -148], l: [0, -13.4, -162], say: 'Fifteen places, and carving from many countries and centuries. Walk where you like.' },
  { t: 382, p: [0, -11.3, -149.5], l: [0, 6, -182] },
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
