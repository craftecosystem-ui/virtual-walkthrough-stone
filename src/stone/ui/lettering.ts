/** The lines of the opening page are never unseen for longer, in milliseconds, whatever language comes meanwhile. */
export const LATEST = 3000
/** `waits`: unseen, laid out meanwhile, which is what asks for the letters. `plain`: they did not come in time, and the page keeps the letters the device has until one is inside. */
export type Letters = 'waits' | 'here' | 'plain'
/** What became of each language's letters, for the whole visit: the page that takes over from the first one goes on with the same wait. */
export class Lettering {
  /** Since when nothing is seen. */
  private since: number | null = null
  private done = new Map<string, Letters>()
  of(lang: string): Letters { return this.done.get(lang) ?? 'waits' }
  /** How long is still waited. */
  left(now: number, from = now) { this.since ??= from; return Math.max(0, this.since + LATEST - now) }
  /** Whichever comes first stands: letters that come once the page can be read change it no more. */
  settle(lang: string, how: 'here' | 'plain') { this.since = null; if (!this.done.has(lang)) this.done.set(lang, how); return this.of(lang) }
}
/** What the first page has found out by itself: since when it waits, and what became of it. */
export type Early = { from: number; how?: 'here' | 'plain'; /** The museum's own files are here and see to it. */ over?: boolean }
/**
 * The page the server sends is in English and waits for its letters in the same way, but the museum's own files may be seconds away: these few lines come with the page, right behind the opening block, and show it as soon as its letters are here.
 * The file with the letters is asked for only by lines that are laid out, so that is done first. In a short window the block is made to fit before it is seen, in the same steps as later (useFit): the title would shrink once the museum's files are here.
 */
export const EARLY = `(function(w,d){var e=d.querySelector('.ui-entry.is-lettering'),l=w.__letters={from:performance.now()};if(!e)return;function done(how){if(l.how||l.over)return;l.how=how;e.classList.remove('is-lettering');if(how==='plain')e.classList.add('is-plain');fit()}function fit(){var i=e.querySelector('.ui-entry__inner'),s=getComputedStyle(e),room=e.clientHeight-parseFloat(s.paddingTop)-parseFloat(s.paddingBottom),k=1,n=0,h;if(!i||!(room>0))return;for(;n<8;n++){h=i.getBoundingClientRect().height;if(h<=room+.5)break;k=Math.max(.3,k*Math.min(.98,room/h));i.style.zoom=String(k)}}function here(){done('here')}setTimeout(function(){done('plain')},${LATEST});e.getBoundingClientRect();if(d.fonts)d.fonts.ready.then(here,here);else here()})(window,document)`
/** Where no script runs nobody would show it. */
export const BARE = '.ui-entry.is-lettering .ui-entry__inner{opacity:1}'
