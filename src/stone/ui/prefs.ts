/** What the visitor chose, kept on this device only. */
import * as React from 'react' // as a whole: where there is no page (tests, the server) React has no such hook, and naming it would stop everything that only reads the choices
import type { Tier } from '../engine/state'
import { byName } from './chip'
import { isLang, langsOffered, type Lang } from '../i18n/core'
import { held, setting } from '../sutradhar/lines'

/** The museum's three grades, the device's own choice between them, and the highest of them held at full resolution. */
export type Quality = Tier | 'auto' | 'ultra'
export interface Prefs { quality: Quality; still: boolean; captions: boolean; /** Sounds in words. */ heard: boolean; labels: boolean; sound: boolean; voice: boolean; volume: number; seen: boolean; /** How quickly the head follows a drag. */ sense: number; /** Small tremors on devices that have them. */ buzz: boolean; /** The map in the corner, and whether it shows the whole mountain. Null until the visitor chooses. */ plan: boolean | null; map: 'whole' | 'round'; /** For eyes that ask for more. */ contrast: boolean; large: boolean; /** The system's own pointer instead of the museum's. */ pointer: boolean; lang: Lang; /** See and be seen by other visitors, where a live service exists. */ company: boolean }
const KEY = 'stone.prefs'
const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
let prefs: Prefs = { quality: 'auto', still: false, captions: true, heard: false, labels: true, sound: true, voice: false, volume: 0.7, seen: false, sense: 1, buzz: true, plan: null, map: 'whole', contrast: false, large: false, pointer: false, lang: 'en', company: true }
let read = false
/** What the curators begin with, where nobody has chosen yet. */
const tongueAtFirst = (): Lang => {
  const want = setting('languages', 'start'), offered = langsOffered(held()).map((l) => l.id)
  if (want === 'device') { for (const l of navigator.languages ?? []) { const id = l.toLowerCase().split('-')[0]; if (isLang(id) && offered.includes(id)) return id } return 'en' }
  return isLang(want) && offered.includes(want) ? want : 'en'
}
const first = (): Partial<Prefs> => ({ lang: tongueAtFirst(), contrast: setting('visitors', 'contrast'), large: setting('visitors', 'large'), labels: setting('visitors', 'labels'), still: calm() || setting('walking', 'still'), sound: setting('sound', 'on'), voice: setting('sound', 'guide'), heard: setting('sound', 'captions') })
const subs = new Set<() => void>()
export function getPrefs(): Prefs {
  if (!read && typeof window !== 'undefined') {
    read = true
    let saved: Partial<Prefs> = {}
    try { saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Prefs> } catch { /* storage blocked or spoiled */ }
    const old = saved as { mouse?: boolean }; if ('mouse' in old) { delete old.mouse; delete saved.seen; delete saved.sense } // from when a click took the mouse prisoner: the first hint is worth reading again
    prefs = { ...prefs, ...first(), ...saved }
    if (!['auto', 'low', 'medium', 'high', 'ultra'].includes(prefs.quality)) prefs.quality = 'auto'
    if (prefs.quality === 'ultra' && !setting('quality', 'finest')) prefs.quality = 'high'
    if (!(prefs.sense >= 0.2 && prefs.sense <= 3)) prefs.sense = 1
    if (prefs.map !== 'round') prefs.map = 'whole'
    if (!isLang(prefs.lang)) prefs.lang = 'en'
  }
  return prefs
}
export function setPrefs(p: Partial<Prefs>) {
  prefs = { ...getPrefs(), ...p }
  try { localStorage.setItem(KEY, JSON.stringify(prefs)) } catch { /* storage blocked */ }
  subs.forEach((f) => f())
}
/** The map in the corner, shown or not, until the visitor says otherwise: open where there is room for it. */
export const planShown = (plan: boolean | null) => plan ?? { wide: innerWidth > 900, open: true, closed: false }[setting('map', 'open')]
export const usePrefs = () => React.useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, getPrefs, getPrefs)

const RANK: readonly Tier[] = ['low', 'medium', 'high'], onPhone = () => matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 900
/** The curators may begin lower than the device could go, never higher. */
function atFirst(can: Tier): Tier { const want = onPhone() ? setting('quality', 'startPhone') : setting('quality', 'start'); return want === 'auto' ? can : RANK[Math.min(RANK.indexOf(want), RANK.indexOf(can))] }
export const gradeOf = (q: Quality): Tier => (q === 'auto' ? atFirst(detectTier()) : q === 'ultra' ? 'high' : q)

/** The level this chip turned out to carry on an earlier visit, on this device only; after a month it may try again. */
const LEVEL = 'stone.level', MONTH = 30 * 864e5
let chip = ''
export const lower = (t: Tier): Tier => RANK[Math.max(0, RANK.indexOf(t) - 1)]
export function recalled(raw: string | null, name: string, now: number): Tier | null {
  try { const k = JSON.parse(raw ?? 'null') as { chip?: string; tier?: Tier; at?: number } | null; return k && k.chip === name && RANK.includes(k.tier!) && now - k.at! >= 0 && now - k.at! < MONTH ? k.tier! : null } catch { return null }
}
/** This level was too much here: the next visit begins one lower. */
export function begunTooHigh(t: Tier) { if (t !== 'low') try { localStorage.setItem(LEVEL, JSON.stringify({ chip, tier: lower(t), at: Date.now() })) } catch { /* storage blocked */ } }

/** The machine's tier, judged once from its GPU's name and memory, and from what it did on an earlier visit; resolution then follows the frame time. */
export function detectTier(): Tier {
  const gl = document.createElement('canvas').getContext('webgl2')
  if (!gl) return 'low'
  const x = gl.getExtension('WEBGL_debug_renderer_info'), name = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)), big = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number; chip = name
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  const can = byName(name, { phone: onPhone(), mem: (navigator as { deviceMemory?: number }).deviceMemory ?? 8, big }) ?? 'medium'
  let was: Tier | null = null; try { was = recalled(localStorage.getItem(LEVEL), name, Date.now()) } catch { /* storage blocked */ }
  return was && RANK.indexOf(was) < RANK.indexOf(can) ? was : can
}
