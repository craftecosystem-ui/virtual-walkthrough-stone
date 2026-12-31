/**
 * The one file every helper off the frame loop begins with; its name says what it is for. One file for all, because the bundler tells a helper what to load
 * in the part of its address after the #, and Chrome may hand a second helper the address of the first one it has in store: a helper of another file
 * then loaded the first one's work and never said a word.
 *
 * `ways`: finds the ways (router.worker.ts). `tree`: grows the tree the photograph's rays walk through (tree.worker.ts). Any other: turns a picture file into its pixels, as unpacking and reading back a sheet of 2048 × 2048 holds a
 * thread for tens of milliseconds, which would be a visible hitch while someone walks. In: { id, url, w, h }. Out: { id, took } at once, { id, came } with the file, { id, data }, or { id } when it could not be read, with `lost` when it could not be had.
 */
import { blob, handing, letting, Lost } from './again'
import { home } from './home'

const picture = async (e: MessageEvent<{ id: number; url: string; w: number; h: number; away?: boolean; fed?: boolean }>) => {
  if (e.data.fed) return home.brings(undefined, false) // others are being served
  const { id, url, w, h, away } = e.data; if (away && !home.away) home.lost(0, true) // the page has asked already
  ;(self as unknown as Worker).postMessage({ id, took: true }) // somebody is here: from now on the file has its own time
  try {
    // seen from here nothing else arrives, though the page may be filling the line: silence says less
    const file = await blob(url, { silent: 45000 }); (self as unknown as Worker).postMessage({ id, came: file.size }) // the page counts what the line brings, and does not see what is fetched here
    const b = await createImageBitmap(file, { colorSpaceConversion: 'none' }), x = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true })!
    x.drawImage(b, 0, 0, w, h); b.close(); const data = x.getImageData(0, 0, w, h).data
    ;(self as unknown as Worker).postMessage({ id, data }, [data.buffer])
  } catch (e) { (self as unknown as Worker).postMessage({ id, lost: e instanceof Lost ? e.message : undefined }) }
}
const me = self as unknown as { name: string; onmessage: ((e: MessageEvent) => void) | null; postMessage(m: unknown): void }
if (me.name === 'ways' || me.name === 'tree') {
  // what is said while its own part is still on the way is kept for it
  const early: MessageEvent[] = []; me.onmessage = (e) => { early.push(e) }
  // the bundler writes `typeof window` as a page's into every file, and three and three-mesh-bvh leave their number there as they load: without this the tree's part never comes up
  if (me.name === 'tree') (self as unknown as { window?: unknown }).window ??= self
  ;(me.name === 'tree' ? import('./tree.worker') : import('./router.worker')).then(() => { for (const e of early) me.onmessage?.(e) }, (e) => me.postMessage({ k: 'lost', why: String(e), lost: String(e) }))
} else { me.onmessage = picture; home.told = () => me.postMessage({ away: true }); home.fed = () => me.postMessage({ fed: true }); letting.go = (url) => me.postMessage({ letGo: url }); handing.over = (url, whole) => me.postMessage({ handOver: url, whole }) }
