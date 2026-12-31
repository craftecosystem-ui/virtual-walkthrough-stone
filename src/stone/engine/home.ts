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

/** `spare`: where the site itself has the sculptures' small copies and the lists about them (scripts/deploy/spare.mjs). */
interface At { world?: string; pieces?: string; spare?: string }

export class Home {
  private until = -Infinity
  /** When the last byte came from there. What the site sends meanwhile says nothing about this host: while it was counted, a CDN gone silent held each room for up to 45 seconds. */
  heard = -Infinity
  constructor(private at: At, private now: () => number = () => performance.now(), private here = typeof location === 'undefined' ? '' : location.origin) {}
  /** The address to try first, or nothing if that is the site's own. */
  of(url: string): string | null {
    const p = this.path(url), m = OURS.exec(p), to = m && this.at[m[1] as 'world' | 'pieces']
    return to && this.now() >= this.until ? to + p.slice(m[1].length + 1) : null
  }
  /** Since when every question has failed; and when one was last let through all the same. */
  private failing = Infinity
  private tried = -Infinity
  /** When it last sent something that was asked for. */
  private gave = -Infinity
  /** It could not be had there. `status`: what was answered, 0 for nothing: then the host itself is away, and nobody else shall wait for it. But not while it still sends others what they asked for: then only this file is asked for elsewhere.
   *  `silent`: not a byte came from there for anybody, for as long as one waits. */
  lost(status: number, silent = false) { if (status && status < 500) return; const t = this.now(); if (!silent && t - this.gave < PATIENCE) return; this.until = t + REST; this.failing = Math.min(this.failing, t) }
  /** It has sent something that was asked for. */
  serves() { this.gave = this.now(); this.failing = Infinity; this.until = -Infinity }
  /** It has failed for longer than a line breaks off for a moment: a sculpture is then asked for once and not four times over, and only one in so many seconds, to find out whether it is back. All of them together held the doors for minutes. */
  get dead() { return this.now() < this.until && this.now() - this.failing >= PATIENCE }
  /** Whether this question may go out to a dead host, as the one that finds out. */
  probes() { const t = this.now(); if (t - this.tried < PATIENCE) return false; this.tried = t; return true }
  /** Where the site has this file of its own, if that is not the address it is known by: what lies under /pieces there it only sends on to the CDN. */
  spare(url: string): string | null { const m = this.at.spare && /^\/pieces\/([\w-]+\.far\.glb|(?:full|steps)\.json)$/.exec(this.path(url)); return m ? `${this.here}${this.at.spare}/${m[1]}` : null }
  private path(url: string) { return this.here && url.startsWith(this.here + '/') ? url.slice(this.here.length) : url }
  /** The site has no copy of its own of this file and only sends the question on to that same host, which did not answer just now. */
  hopeless(url: string) { const m = OURS.exec(this.path(url)); return !!m && m[1] === 'pieces' && !this.spare(url) && !!this.at.pieces && this.now() < this.until }
  /** Whether a file comes from there packed for the way: the browser keeps that to itself where the file is another host's. */
  static packed(url: string) { return /\/world\/[^?]*\.glb$/.test(url) }
}
let at: At = {}; try { at = JSON.parse(told || '{}') as typeof at } catch { /* as if there were none */ }
export const home = new Home(at)
/** The CDN's own address, for the page to join it before the museum asks for anything. */
export const far = /^https?:\/\/[^/]+/.exec(at.world ?? at.pieces ?? '')?.[0]
