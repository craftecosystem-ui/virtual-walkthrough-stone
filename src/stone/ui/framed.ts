/** Photo mode's framed views, the name on a picture, and the light traced live while one holds still. */
import { SITE } from '../../site'
import { get, set } from '../engine/state'
import { tr, type Key } from '../i18n'
import { brush } from '../i18n/paint'
import { setting } from '../sutradhar/lines'
import { chosen, closed, nearestSky } from '../sutradhar/shown'
import { FRAMES, lensFor, standFor } from '../world/frames'
import { zoneAt } from '../world/plan'
import { daylight, holdHour, recall, type Daylight } from './daylight'
import { canPhotograph, current, getPage, go, goalAt, onPage, photoFailed, save, saveView, setPage, toast } from './session'

export const frameName = (id: string) => `frame.${id}` as Key
/** What the visitor had before a view changed it. */
let had: { light: Daylight; rain: boolean; storm: boolean; torch: boolean } | null = null
export const framesHere = () => { const e = current(); return e ? chosen(FRAMES, setting('walks', 'photoPlaces'), (f) => f.id).filter((f) => { const at = standFor(f, get().pieces, e.obstacles()); return at && !closed(zoneAt(at[0], at[1], at[4])) }) : [] }
/** Stand where the picture is taken from, in its own light. */
export function frame(id: string) {
  const e = current(), f = FRAMES.find((q) => q.id === id), at = e && f && standFor(f, get().pieces, e.obstacles()); if (!e || !f || !at || get().phase !== 'walk') return
  still(false); had ??= { light: daylight(), rain: get().rain, storm: get().storm, torch: get().torch }
  setPage({ shoot: true, view: id, sheet: null, station: null })
  go(goalAt(at), () => { if (getPage().view !== id) return; holdHour(f.hour); set({ rain: !!f.rain && nearestSky('rain') === 'rain', storm: false, torch: !!f.lamp }); e.teleport(...at); e.fov = lensFor(f.lens, e.camera.aspect) }, () => { if (getPage().view === id) unframe() })
}
/** The visitor's own light, weather and eyes again. */
export function unframe() { still(false); const e = current(), h = had; had = null; if (getPage().view) setPage({ view: null }); if (!e || !h) return; e.resize(); set({ rain: h.rain, storm: h.storm, torch: h.torch }); recall(h.light) }

/** The museum's name, and what the picture shows, in the corner of it. */
export async function named(from: HTMLCanvasElement | ImageBitmap): Promise<HTMLCanvasElement> {
  const w = tr(), p = getPage().view, s = get(), what = p ? w.t(frameName(p)) : s.open ? s.pieces.filter((q) => q.id === s.open).map((q) => w.work(q).title).join() : w.room(s.zone).name, text = what && what !== w.site ? `${w.site} · ${what}` : w.site
  const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = from.width; c.height = from.height; const { from: at } = brush(g, w.lang); g.drawImage(from, 0, 0) // at once: the picture is gone after this frame
  const k = Math.max(0.5, Math.min(c.width, c.height * 1.6) / 1600), face = getComputedStyle(document.querySelector('.st')!).getPropertyValue('--read') || 'serif', font = `500 ${Math.round(24 * k)}px ${face}`
  await document.fonts.load(font, text).catch(() => {}); g.font = font; const pad = 20 * k, wide = g.measureText(text).width + 34 * k + 2 * pad, x = at(26 * k, c.width) - (at(0, 1) ? wide : 0), y = c.height - 72 * k, own = (d: number) => (at(0, 1) ? x + wide - d : x + d)
  g.fillStyle = 'rgba(245, 241, 232, .82)'; g.beginPath(); g.roundRect(x, y, wide, 46 * k, 6 * k); g.fill(); g.fillStyle = '#8f3520'; g.fillRect(own(pad) - (at(0, 1) ? 22 * k : 0), y + 22.25 * k, 22 * k, Math.max(1, 1.5 * k)); g.fillStyle = '#2b2621'; g.textBaseline = 'middle'; g.fillText(text, own(pad + 34 * k), y + 24 * k)
  return c
}

/* ---- the light traced live: whenever one holds still, the picture clears by itself; a move brings the walking view back */
const REST = 900
let on = false, stop: AbortController | null = null, timer = 0, off: (() => void) | null = null, shown: Blob | null = null
/** The shutter: the traced picture when it has cleared, or else the view as it is. */
export async function capture() {
  if (!shown) return saveView(named)
  try { const c = await named(await createImageBitmap(shown)); dispatchEvent(new Event('stone-shot')); c.toBlob((b) => { if (b) { save(b, `${SITE.fileStem}-${get().zone}.png`); toast(tr().t('photo.saved')) } else toast(tr().t('photo.unsaved')) }, 'image/png') } catch { toast(tr().t('photo.unsaved')) }
}
export function still(want: boolean) {
  const e = current(); if (want === on || (want && (!e || !canPhotograph()))) return
  on = want; clearTimeout(timer); move(); setPage({ live: want ? { k: 0 } : null }); if (!want) { off?.(); off = null; return }
  const again = () => { if (on) { move(); wait() } }, kinds = ['pointerdown', 'wheel', 'keydown', 'resize'] as const, drag = (ev: PointerEvent) => { if (ev.buttons || get().held) again() }
  const f = (ev: Event) => { const t = ev.target as Element; if (ev.type === 'keydown' && /^(Enter|Tab|Escape)$/.test((ev as KeyboardEvent).key)) return; if (!t.closest?.('.ui-photo')) again() }
  kinds.forEach((k) => addEventListener(k, f, true)); addEventListener('pointermove', drag, true); const leave = onPage(() => { if (on && !getPage().shoot) still(false) })
  off = () => { kinds.forEach((k) => removeEventListener(k, f, true)); removeEventListener('pointermove', drag, true); leave() }
  wait()
}
/** Lets go of the traced picture. */
function move() { stop?.abort(); stop = null; if (shown) { shown = null; current()?.hold(false) } if (getPage().live?.k) setPage({ live: { k: 0 } }) }
function wait() { clearTimeout(timer); timer = window.setTimeout(() => void begin(), REST) }
async function begin() {
  const e = current(); if (!on || !e) return
  // on the way somewhere, or the eyes are shut: a moment longer
  if (get().phase !== 'walk' || e.visitor.going || e.flight || e.post.fade < 1 || Math.hypot(e.visitor.body?.v.x ?? 0, e.visitor.body?.v.z ?? 0) > 0.05 || getPage().photo) return wait()
  const mine = (stop = new AbortController()), m = e.visitor.marks; m?.clear()
  try {
    const b = await e.photograph({ signal: mine.signal, onProgress: (k) => { if (!mine.signal.aborted && on) { if (k >= 1) e.hold(true); setPage({ live: { k } }) } } })
    if (mine.signal.aborted || !on) e.hold(false); else shown = b
  } catch (x) { e.hold(false); if (mine.signal.aborted || (x instanceof Error && /cancelled|already/.test(x.message)) /* the last one is still being put away */) { if (on && !mine.signal.aborted) wait(); return } console.warn('live trace', x); still(false); toast(photoFailed(x)) }
}
