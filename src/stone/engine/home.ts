/**
 * Where the rooms' files and the sculptures are asked for first: at the museum's own CDN, by their full address and not sent on by the site. The site's host brings a visitor in India a fifth of what their line can carry
 * (12 to 23 of 70 million bits a second, measured on 30 December 2026), the CDN all of it. The rooms' files lie in the site as well, so where the CDN does not answer they come from there, and nobody notices but by the clock.
 * The addresses are written into the build (assets.json, next.config.ts) and hold a hash of all the files, so that a build never meets the files of another. Without them everything comes from the site.
 */
let told = ''; try { told = process.env.NEXT_PUBLIC_ASSETS ?? '' } catch { /* a page that no build has written into */ }

/** So long nothing more is asked of a CDN that did not answer, in milliseconds. */
const REST = 300000
/** Without a byte from it for so many milliseconds it counts as not answering, while the site is still there to ask. */
export const PATIENCE = 5000
/** Lists that name the rest belong to the site: they say what this build needs. */
const OURS = /^\/(world|pieces)\/(?!.*\.json$)/

export class Home {
  private until = -Infinity
  /** When the last byte came from there. What the site sends meanwhile says nothing about this host: while it was counted, a CDN gone silent held each room for up to 45 seconds. */
  heard = -Infinity
  constructor(private at: { world?: string; pieces?: string }, private now: () => number = () => performance.now(), private here = typeof location === 'undefined' ? '' : location.origin) {}
  /** The address to try first, or nothing if that is the site's own. */
  of(url: string): string | null {
    const p = this.here && url.startsWith(this.here + '/') ? url.slice(this.here.length) : url, m = OURS.exec(p), to = m && this.at[m[1] as 'world' | 'pieces']
    return to && this.now() >= this.until ? to + p.slice(m[1].length + 1) : null
  }
  /** It could not be had there. `status`: what was answered, 0 for nothing: then the host itself is away, and nobody else shall wait for it. */
  lost(status: number) { if (!status || status >= 500) this.until = this.now() + REST }
  /** The site has no copy of its own of this file and only sends the question on to that same host, which did not answer just now. */
  hopeless(url: string) { const m = OURS.exec(this.here && url.startsWith(this.here + '/') ? url.slice(this.here.length) : url); return !!m && m[1] === 'pieces' && !!this.at.pieces && this.now() < this.until }
  /** Whether a file comes from there packed for the way: the browser keeps that to itself where the file is another host's. */
  static packed(url: string) { return /\/world\/[^?]*\.glb$/.test(url) }
}
let at: { world?: string; pieces?: string } = {}; try { at = JSON.parse(told || '{}') as typeof at } catch { /* as if there were none */ }
export const home = new Home(at)
/** The CDN's own address, for the page to join it before the museum asks for anything. */
export const far = /^https?:\/\/[^/]+/.exec(at.world ?? at.pieces ?? '')?.[0]
