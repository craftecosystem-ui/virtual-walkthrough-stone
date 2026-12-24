/**
 * Where the sun stands for the visitor, and what light that gives the museum.
 *
 * Real: the sun's height, from the visitor's clock and place (NOAA's equations, good to a small part of a degree).
 * Authored: the light's direction. The building's bounced light is traced beforehand for two suns and a moon, so shadows fall
 * the same way all day and the low sun always comes through the Nave's west window, in the morning too. Between the
 * traced lights strength, colour and sky are blended here, and never two suns at once.
 */
import skies from '../world/skies.json'

export type Hour = 'day' | 'gold' | 'night'
export interface Light { w: number[]; sun: number[]; gold: number[]; sky: number[]; /** strengths of the three skies, and the haze */ fog: number[] }
export const HOURS: Record<Hour, Light> = {
  // the sun's and sky's own measured light (skies.json); evening warmed, in the shade too, where a wall sees more of the glow along the horizon than of the blue overhead; moonlight
  // a fortieth of the photograph's long exposure and cooler, as eyes see it: strong enough beside the lamps to silver what it falls on
  day: { w: [1, 0, 0], sun: skies.day.sun.map((v) => (v / Math.PI) * 1.25), gold: [0, 0, 0], sky: skies.day.sky, fog: [1, 0.75, 0.012, 0.00006] },
  gold: { w: [0, 1, 0], sun: [0, 0, 0], gold: skies.gold.sun.map((v, i) => (v / Math.PI) * [1.12, 0.92, 0.72][i]), sky: skies.gold.sky.map((v, i) => v * [0.83, 0.667, 0.49][i]), fog: [1, 0.75, 0.012, 0.0001] },
  night: { w: [0, 0, 1], sun: skies.night.sun.map((v, i) => (v / Math.PI) * [0.022, 0.030, 0.041][i]), gold: [0, 0, 0], sky: skies.night.sky.map((v) => v * 0.030), fog: [1, 0.75, 0.022, 0.00009] },
}
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const mix = (a: readonly number[], b: readonly number[], k: number) => a.map((v, i) => v + (b[i] - v) * k)
export const hourAt = (el: number): Hour => (el > 21 ? 'day' : el > -5 ? 'gold' : 'night')

/** The light when the sun is `el` degrees above the horizon. */
export function lightAt(el: number): Light {
  const { day, gold, night } = HOURS
  if (el >= 19.5) {
    const k = ss(22.5, 19.5, el), warm = 1 - ss(20, 50, el), tint = mix([1, 1, 1], [1, 0.87, 0.68], warm)
    return { w: [1 - k, k, 0], sun: day.sun.map((v, i) => v * tint[i] * ss(21, 22.5, el)), gold: gold.gold.map((v) => v * (1 - ss(19.5, 21, el))), sky: mix(day.sky, gold.sky, k), fog: mix(day.fog, gold.fog, k) }
  }
  // the low sun reddens and weakens through more and more air, and then the sky alone is left, going down to a sixtieth
  const low = 1 - ss(0, 10, el), dusk = ss(-1, -9, el), dim = Math.pow(60, -dusk) * (1 - 0.45 * low), up = ss(-0.9, 0.6, el), red = mix([1, 1, 1], [0.42, 0.24, 0.11], low)
  return { w: [0, 1 - dusk, dusk], sun: night.sun.map((v) => v * ss(0.6, 1, dusk)), gold: gold.gold.map((v, i) => v * red[i] * up), sky: gold.sky.map((v, i) => v * dim * (1 - dusk) + night.sky[i] * dusk), fog: [1, gold.fog[1] * dim, night.fog[2], gold.fog[3]] }
}

const RAD = Math.PI / 180
/** Height of the sun above the horizon, degrees, refraction included. */
export function sunHeight(at: Date, lat: number, lon: number): number {
  const jc = (at.getTime() / 86400000 + 2440587.5 - 2451545) / 36525, l0 = (280.46646 + jc * (36000.76983 + jc * 0.0003032)) % 360, m = 357.52911 + jc * (35999.05029 - 0.0001537 * jc), e = 0.016708634 - jc * 0.000042037
  const c = Math.sin(m * RAD) * (1.914602 - jc * 0.004817) + Math.sin(2 * m * RAD) * (0.019993 - 0.000101 * jc) + Math.sin(3 * m * RAD) * 0.000289, om = (125.04 - 1934.136 * jc) * RAD
  const app = (l0 + c - 0.00569 - 0.00478 * Math.sin(om)) * RAD, ob = (23.439291 - jc * 0.0130042 + 0.00256 * Math.cos(om)) * RAD, dec = Math.asin(Math.sin(ob) * Math.sin(app)), y = Math.tan(ob / 2) ** 2, L = l0 * RAD, M = m * RAD
  const eq = (4 / RAD) * (y * Math.sin(2 * L) - 2 * e * Math.sin(M) + 4 * e * y * Math.sin(M) * Math.cos(2 * L) - 0.5 * y * y * Math.sin(4 * L) - 1.25 * e * e * Math.sin(2 * M))
  const min = (at.getTime() / 60000) % 1440, ha = ((min + eq + 4 * lon) / 4 - 180) * RAD, h = Math.asin(Math.min(1, Math.max(-1, Math.sin(lat * RAD) * Math.sin(dec) + Math.cos(lat * RAD) * Math.cos(dec) * Math.cos(ha)))) / RAD
  return h + (h > 85 ? 0 : h > -0.575 ? 1.02 / Math.tan((h + 10.3 / (h + 5.11)) * RAD) / 60 : -20.772 / Math.tan(h * RAD) / 3600)
}
/** Today's sunrise and sunset in hours of the visitor's clock; null where it does not rise or set. */
export function riseSet(day: Date, lat: number, lon: number): { rise: number | null; set: number | null } {
  const h = (t: number) => sunHeight(atHour(day, t), lat, lon) + 0.27; let rise: number | null = null, set: number | null = null
  for (let i = 0; i < 96; i++) { const a = h(i / 4), b = h((i + 1) / 4); if (a < 0 !== b < 0) { const t = i / 4 + 0.25 * (a / (a - b)); if (b > a) rise ??= t; else set = t } }
  return { rise, set }
}
export const atHour = (day: Date, h: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, Math.round(h * 60))
export const hoursOf = (d: Date) => d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600
