/** The lines of the opening page are never unseen for longer, in milliseconds from the first wait for that language. */
export const LATEST = 3000
/** `waits`: unseen, laid out meanwhile, which is what asks for the letters. `plain`: they did not come in time, and the page keeps the letters the device has until one is inside. */
export type Letters = 'waits' | 'here' | 'plain'
/** What became of each language's letters, for the whole visit: the page that takes over from the first one goes on with the same wait. */
export class Lettering {
  private first = new Map<string, number>()
  private done = new Map<string, Letters>()
  of(lang: string): Letters { return this.done.get(lang) ?? 'waits' }
  /** How long is still waited. */
  left(lang: string, now: number, from = now) { if (!this.first.has(lang)) this.first.set(lang, from); return Math.max(0, this.first.get(lang)! + LATEST - now) }
  /** Whichever comes first stands: letters that come once the page can be read change it no more. */
  settle(lang: string, how: 'here' | 'plain') { if (!this.done.has(lang)) this.done.set(lang, how); return this.of(lang) }
}
/** What the first page has found out by itself: since when it waits, and what became of it. */
export type Early = { from: number; how?: 'here' | 'plain' }
/**
 * The page the server sends is in English and waits for its letters in the same way, but the museum's own files may be seconds away: these few lines come with the page, right behind the opening block, and show it as soon as its letters are here.
 * The file with the letters is asked for only by lines that are laid out, so that is done first.
 */
export const EARLY = `(function(w,d){var e=d.querySelector('.ui-entry.is-lettering'),l=w.__letters={from:performance.now()};if(!e)return;function done(how){if(l.how)return;l.how=how;e.classList.remove('is-lettering');if(how==='plain')e.classList.add('is-plain')}function here(){done('here')}setTimeout(function(){done('plain')},${LATEST});e.getBoundingClientRect();if(d.fonts)d.fonts.ready.then(here,here);else here()})(window,document)`
/** Where no script runs nobody would show it. */
export const BARE = '.ui-entry.is-lettering .ui-entry__inner{opacity:1}'
