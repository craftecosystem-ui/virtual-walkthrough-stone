/**
 * Where the rooms' files and the sculptures are asked for first: at the museum's own CDN, by their full address and not sent on by the site. The site's host brings a visitor in India a fifth of what their line can carry
 * (12 to 23 of 70 million bits a second, measured on 30 December 2026), the CDN all of it. The rooms' files lie in the site as well, so where the CDN does not answer they come from there, and nobody notices but by the clock.
 * The addresses are written into the build (assets.json, next.config.ts) and hold a hash of all the files, so that a build never meets the files of another. Without them everything comes from the site.
 */
let told = ''; try { told = process.env.NEXT_PUBLIC_ASSETS ?? '' } catch { /* a page that no build has written into */ }

/** So long nothing more is asked of a CDN that did not answer, in milliseconds. */
const REST = 300000
/** For so many milliseconds a byte from there says that the host lives, and only one question in as many goes to one that is away. */
export const PATIENCE = 5000
/** Without a byte from it for so many milliseconds it is asked whether it is there at all, by a question so small that the slowest line has room for the answer; and it has so long to say anything. Silence alone proves nothing: page and helpers
 *  each hear only what they asked for themselves, and on a line of 3 million bits a second one of them heard nothing for five seconds while the others were being served. */
export const QUIET = 3000, ANSWER = 10000
/** Lists that name the rest belong to the site: they say what this build needs. */
const OURS = /^\/(world|pieces)\/(?!.*\.json$)/

/** `spare`: where the site itself has the sculptures' small copies and the lists about them (scripts/deploy/spare.mjs). */
interface At { world?: string; pieces?: string; spare?: string }

export class Home {
  private until = -Infinity
  /** When the last byte came from there. What the site sends meanwhile says nothing about this host: while it was counted, a CDN gone silent held each room for up to 45 seconds. */
  heard = -Infinity
  /** When the last byte of a file came from there, whoever of this page's threads asked for it. An answer to the question whether it is there is none. */
  came = -Infinity
  /** Told once a second while files come: page and helpers each hear only their own. */
  fed: (() => void) | null = null
  private fedAt = -Infinity
  /** A byte of a file has come from there. `at`: when; `on`: whether the others are to be told. */
  brings(at = performance.now(), on = true) { this.heard = this.came = at; if (on && this.fed && at - this.fedAt >= 1000) { this.fedAt = at; this.fed() } }
  constructor(private at: At, private now: () => number = () => performance.now(), private here = typeof location === 'undefined' ? '' : location.origin) {}
  /** The address to try first, or nothing if that is the site's own. */
  of(url: string): string | null {
    return this.away ? null : this.address(url)
  }
  /** Its address there, also if it is that already. */
  private address(url: string): string | null { const p = this.path(url), m = OURS.exec(p), to = m && this.at[m[1] as 'world' | 'pieces']; if (to) return to + p.slice(m[1].length + 1); return [this.at.world, this.at.pieces].some((a) => a && url.startsWith(a + '/')) ? url : null }
  private question: Promise<boolean> | null = null
  /** Whether the host is there: it is asked for the head of this very file, which goes past the service worker and every store. Any answer that is not a broken server's will do, and so will any byte that comes from there meanwhile. One question at a time serves all who want to know. */
  alive(url: string, get: typeof fetch = fetch, within = ANSWER): Promise<boolean> { return (this.question ??= this.ask(url, get, within).finally(() => { this.question = null })) }
  private async ask(url: string, get: typeof fetch, within: number) {
    const to = this.address(url), was = this.heard, stop = new AbortController(), step = Math.min(250, within / 4); if (!to) return false
    // counted in steps, so that a page held up by its own work does not take that for silence
    let n = 0; const bell = setInterval(() => { if ((n += step) >= within) stop.abort() }, step), over = new Promise<never>((_, no) => stop.signal.addEventListener('abort', () => no(stop.signal.reason), { once: true })); over.catch(() => {})
    let there = false; try { there = (await Promise.race([get(to, { method: 'HEAD', cache: 'no-store', signal: stop.signal }), over])).status < 500 } catch { /* nothing came */ } finally { clearInterval(bell) }
    if (there) this.heard = performance.now(); else there = this.heard !== was
    if (there) { this.failing = Infinity; this.until = -Infinity }
    return there
  }
  /** Whether it is left alone for now. */
  get away() { return this.now() < this.until }
  /** A helper has found it to be away. Not if it has just sent this page something. */
  hearsay() { this.lost(0) }
  /** Told at the moment it is found to be away: a helper tells the page. */
  told: (() => void) | null = null
  /** Since when every question has failed; and when one was last let through all the same. */
  private failing = Infinity
  private tried = -Infinity
  /** When it last sent something that was asked for. */
  private gave = -Infinity
  /** It could not be had there. `status`: what was answered, 0 for nothing: then the host itself is away, and nobody else shall wait for it. But not while it still sends others what they asked for: then only this file is asked for elsewhere.
   *  `silent`: it was asked whether it is there, and did not answer. Nobody says so without having asked (`alive`). */
  lost(status: number, silent = false) { if (status && status < 500) return; const t = this.now(); if (!silent && t - this.gave < PATIENCE) return; const was = this.away; this.until = t + REST; this.failing = Math.min(this.failing, t); if (!was) this.told?.() }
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
