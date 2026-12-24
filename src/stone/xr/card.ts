/** What is known about a work, written on a slab one can read in a headset. */
import type { Piece } from '../world/collection'
import { LANGS, type Lang, type Tongue } from '../i18n/core'
import { languageOf } from '../i18n/languages'
import { larger } from '../world/copy'
import { scaleNote } from '../ui/content'
import { airy, apart, brush } from '../i18n/paint'

export const CARD = { w: 1024, h: 1152, metres: 0.86 }
/** The end of the slab's last line, as wide as `WIDE` of it, turns it over to the list of languages. */
const WIDE = 0.42, NAMES = `'Inter', 'Stone Names', sans-serif`
/** What lies where the ray meets the slab: `u` from its left, `v` from its foot, 0..1. */
export const turns = (u: number, v: number, rtl: boolean) => v < 0.1 && (rtl ? u < WIDE : u > 1 - WIDE)
const TOP = 60, GAP = 12
/** The language at that place of the list, or null. */
export function tongueAt(u: number, v: number, n = LANGS.length): number | null {
  const rows = Math.ceil(n / 2), y = ((1 - v) * CARD.h - TOP) / ((CARD.h - 2 * TOP) / rows), r = Math.floor(y), i = r * 2 + (u > 0.5 ? 1 : 0)
  return r >= 0 && r < rows && i < n ? i : null
}
/** Every language by its own name, on the same slab. */
export async function drawTongues(now: Lang): Promise<HTMLCanvasElement> {
  const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = CARD.w; c.height = CARD.h
  await document.fonts.load(`500 40px ${NAMES}`, LANGS.map((l) => l.native).join(' ')).catch(() => [])
  g.fillStyle = '#3a322a'; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = '#8a7862'; g.lineWidth = 3; g.strokeRect(16, 16, c.width - 32, c.height - 32); g.textBaseline = 'middle'
  const h = (CARD.h - 2 * TOP) / Math.ceil(LANGS.length / 2), w = c.width / 2 - 56
  for (const [i, l] of LANGS.entries()) {
    const x = i % 2 ? c.width / 2 + GAP : 44, y = TOP + Math.floor(i / 2) * h; if (l.id === now) { g.strokeStyle = '#f2ac5c'; g.strokeRect(x, y + 4, w, h - 8) }
    brush(g, l.id); g.textAlign = 'left'; g.fillStyle = l.id === now ? '#f2ac5c' : '#f3ece0'; g.font = `500 38px ${NAMES}`; g.fillText(l.native, x + 18, y + h / 2)
    if (l.id !== 'en') { g.direction = 'ltr'; g.textAlign = 'right'; g.fillStyle = '#c9bca9'; g.font = `400 26px ${NAMES}`; g.fillText(l.name, x + w - 18, y + h / 2) }
  }
  return c
}
export async function drawCard(work: Piece, w: Tongue): Promise<HTMLCanvasElement> {
  const p = w.work(work)
  const c = document.createElement('canvas'), g = c.getContext('2d')!, css = getComputedStyle(document.querySelector('.st')!), cut = css.getPropertyValue('--cut'), read = css.getPropertyValue('--read'), M = 72; c.width = CARD.w; c.height = CARD.h; const { from, rtl } = brush(g, w.lang), x0 = from(M, c.width)
  await Promise.all([document.fonts.load(`60px ${cut}`, p.title + w.t('vr.close')), document.fonts.load(`38px ${read}`, w.t('vr.close')), document.fonts.load(`500 34px ${read}`, w.t('vr.close'))]).catch(() => {})
  g.fillStyle = '#3a322a'; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = '#8a7862'; g.lineWidth = 3; g.strokeRect(16, 16, c.width - 32, c.height - 32)
  let y = 130; const foot = c.height - 178
  const put = (text: string, font: string, colour: string, step: number) => {
    g.font = font; g.fillStyle = colour; let line = ''
    for (const x of `${text} \n`.split(' ')) { const n = line ? `${line} ${x}` : x; if (x === '\n' || g.measureText(n).width > c.width - 2 * M) { if (y > foot) return; const out = y + step > foot && x !== '\n' ? `${line}…` : line; g.fillText(rtl && /^[\w('“‘]/.test(out) ? apart(out) : out, x0, y); y += step; line = x } else line = n }
  }
  put(p.title, `400 64px ${cut}`, '#f3ece0', 72 * airy(w.lang)); y += 4
  const facts = [p.place, p.date, p.material].filter(Boolean).join(', '); if (facts) put(facts, `400 38px ${read}`, '#f2ac5c', 48)
  const scale = () => { y += 12; put(scaleNote(p, w), `400 34px ${read}`, '#c9bca9', 44) }, first = larger(p); if (first) scale()
  y += 18; if (p.text) put(p.text, `400 41px ${read}`, '#f3ece0', 54); else if (!p.confirmed) put(w.t('work.unconfirmed'), `400 41px ${read}`, '#f3ece0', 54)
  if (!first) scale()
  g.fillStyle = '#c9bca9'; g.font = `400 28px ${read}`; const credit = p.license && p.license !== 'Workshop' ? `${p.credit}, ${p.license}` : p.credit || w.site
  let size = 28; while (size > 17 && g.measureText(credit).width > c.width - 2 * M) g.font = `400 ${--size}px ${read}`
  g.fillText(apart(credit), x0, c.height - 118); g.fillStyle = '#f2ac5c'; g.font = `500 34px ${read}`; g.fillText(w.t('vr.close'), x0, c.height - 60)
  const own = languageOf(w.lang).native; await document.fonts.load(`500 34px ${NAMES}`, own).catch(() => []); g.font = `500 34px ${NAMES}`; g.textAlign = 'end'; g.fillText(own, from(c.width - M, c.width), c.height - 60)
  const r = 13, gx = from(c.width - M, c.width) + (rtl ? 1 : -1) * (g.measureText(own).width + 30), gy = c.height - 72; g.strokeStyle = '#f2ac5c'; g.lineWidth = 2; g.beginPath(); g.arc(gx, gy, r, 0, 7); g.moveTo(gx - r, gy); g.lineTo(gx + r, gy); g.stroke(); g.beginPath(); g.ellipse(gx, gy, r * 0.45, r, 0, 0, 7); g.stroke()
  return c
}
