/** The lines of the opening page are never unseen for longer, in milliseconds from the first wait for that language. */
export const LATEST = 3000
/** `waits`: unseen, laid out meanwhile, which is what asks for the letters. `plain`: they did not come in time, and the page keeps the letters the device has until one is inside. */
export type Letters = 'waits' | 'here' | 'plain'
/** What became of each language's letters, for the whole visit: the page that takes over from the first one goes on with the same wait. */
export class Lettering {
  private first = new Map<string, number>()
  private done = new Map<string, Letters>([['en', 'here']])
  of(lang: string): Letters { return this.done.get(lang) ?? 'waits' }
  /** How long is still waited. */
  left(lang: string, now: number) { if (!this.first.has(lang)) this.first.set(lang, now); return Math.max(0, this.first.get(lang)! + LATEST - now) }
  /** Whichever comes first stands: letters that come once the page can be read change it no more. */
  settle(lang: string, how: 'here' | 'plain') { if (!this.done.has(lang)) this.done.set(lang, how); return this.of(lang) }
}
