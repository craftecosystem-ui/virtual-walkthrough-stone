/** Small facts about a work, for labels and pages. Which works are on show is decided by ../content (the studio's side). */
import type { Piece } from '../world/collection'
import { LARGER } from '../world/copy'
import { SLOT_BY_ID } from '../world/plan'
import { ENGLISH, tongue, type Tongue } from '../i18n/core'
import { inOpenRooms, inOrder } from '../sutradhar/shown'

const EN = tongue('en', ENGLISH)

/** Shown to visitors: placed, and not held back until its material is confirmed; in the curators' order, without the rooms they have closed. */
export const onView = (list: Piece[]): Piece[] => inOrder(inOpenRooms(list.filter((p) => !p.held && SLOT_BY_ID[p.slot]))) as Piece[]
/** A link is offered only when it is whole. */
export const sourceLink = (p: Piece) => (p.source && (!/sketchfab\.com\/3d-models\//.test(p.source) || /[0-9a-f]{32}/.test(p.source)) ? p.source : null)
export const licenceUrl = (l: Piece['license']) => (l === 'CC0' ? 'https://creativecommons.org/publicdomain/zero/1.0/' : l === 'CC BY 4.0' ? 'https://creativecommons.org/licenses/by/4.0/' : null)
/** A length the way the language writes it: 64 cm, 1.9 m. */
export const metres = (m: number, w: Tongue = EN) => (m < 1 ? w.length(m < 0.3 ? Math.round(m * 1000) / 10 : Math.round(m * 100), 'cm') : w.length(m, 'm'))
/** "Shown 4 times its real size", when the source states a size. */
export function scaleNote(p: Piece, w: Tongue = EN): string {
  if (!p.real) return w.t('work.size.unknown', { shown: metres(p.height, w) })
  const k = p.height / p.real
  return k > 0.97 && k < LARGER ? w.t('work.size.real', { real: metres(p.real, w) }) : w.t(k > 1 ? 'work.size.larger' : 'work.size.scaled', { real: metres(p.real, w), k: k >= 10 ? Math.round(k) : Number(k.toFixed(1)) })
}
