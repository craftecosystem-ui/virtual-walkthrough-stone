/** The point of a picture that stays in sight when its edges are cut off (Sutradhar). With nothing set there is no style at all, and the markup is as it was made. */
import { held, settingIn } from './lines'
import type { Row } from './reach'

const KEY = 'pictures.focus'
/** The rows that say something of pictures: what a page of the server hands on to its parts. */
export const focusRows = (rows: readonly Row[]) => rows.filter((r) => r.key === KEY)
/** From the left and the top, for `object-position`; undefined: as made. A picture is known by the last part of its address, which is the name it is kept by. */
export function focusIn(rows: readonly Row[], url: string | null | undefined): string | undefined {
  if (!url || !rows.some((r) => r.key === KEY)) return undefined
  const id = url.split(/[?#]/)[0].split('/').pop(); if (!id) return undefined
  const p = settingIn(rows, 'pictures', 'focus', { work: { type: 'files', id } })
  return p ? p.map((n) => `${+(n * 100).toFixed(1)}%`).join(' ') : undefined
}
export const focusOf = (url: string | null | undefined) => focusIn(held(), url)
/** To be spread into an <img>, or into a part that hands `style` to its own. */
export const placedIn = (rows: readonly Row[], url: string | null | undefined): { style?: { objectPosition: string } } => { const at = focusIn(rows, url); return at ? { style: { objectPosition: at } } : {} }
