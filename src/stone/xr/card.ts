/** What is known about a work, written on a slab one can read in a headset. */
import { SITE } from '../../site'
import type { Piece } from '../world/collection'
import type { Tongue } from '../i18n/core'
import { larger } from '../world/copy'
import { scaleNote } from '../ui/content'
import { airy, apart, brush } from '../i18n/paint'

export const CARD = { w: 1024, h: 1152, metres: 0.86 }
export async function drawCard(work: Piece, w: Tongue): Promise<HTMLCanvasElement> {
  const p = w.work(work)
  const c = document.createElement('canvas'), g = c.getContext('2d')!, css = getComputedStyle(document.querySelector('.st')!), cut = css.getPropertyValue('--cut'), read = css.getPropertyValue('--read'), M = 72; c.width = CARD.w; c.height = CARD.h; const { from } = brush(g, w.lang), x0 = from(M, c.width)
  await Promise.all([document.fonts.load(`60px ${cut}`, p.title + w.t('vr.close')), document.fonts.load(`38px ${read}`, w.t('vr.close')), document.fonts.load(`500 34px ${read}`, w.t('vr.close'))]).catch(() => {})
  g.fillStyle = '#3a322a'; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = '#8a7862'; g.lineWidth = 3; g.strokeRect(16, 16, c.width - 32, c.height - 32)
  let y = 130; const foot = c.height - 178
  const put = (text: string, font: string, colour: string, step: number) => {
    g.font = font; g.fillStyle = colour; let line = ''
    for (const x of `${text} \n`.split(' ')) { const n = line ? `${line} ${x}` : x; if (x === '\n' || g.measureText(n).width > c.width - 2 * M) { if (y > foot) return; g.fillText(y + step > foot && x !== '\n' ? `${line}…` : line, x0, y); y += step; line = x } else line = n }
  }
  put(p.title, `400 64px ${cut}`, '#f3ece0', 72 * airy(w.lang)); y += 4
  const facts = [p.place, p.date, p.material].filter(Boolean).join(', '); if (facts) put(facts, `400 38px ${read}`, '#f2ac5c', 48)
  const scale = () => { y += 12; put(scaleNote(p, w), `400 34px ${read}`, '#c9bca9', 44) }, first = larger(p); if (first) scale()
  y += 18; if (p.text) put(p.text, `400 41px ${read}`, '#f3ece0', 54); else if (!p.confirmed) put(w.t('work.unconfirmed'), `400 41px ${read}`, '#f3ece0', 54)
  if (!first) scale()
  g.fillStyle = '#c9bca9'; g.font = `400 28px ${read}`; const credit = p.license && p.license !== 'Workshop' ? `${p.credit}, ${p.license}` : p.credit || SITE.shortName
  let size = 28; while (size > 17 && g.measureText(credit).width > c.width - 2 * M) g.font = `400 ${--size}px ${read}`
  g.fillText(apart(credit), x0, c.height - 118); g.fillStyle = '#f2ac5c'; g.font = `500 34px ${read}`; g.fillText(w.t('vr.close'), x0, c.height - 60)
  return c
}
