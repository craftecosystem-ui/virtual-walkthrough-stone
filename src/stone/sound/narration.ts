/**
 * Speaks the film's captions (src/stone/content/film.ts, or whatever the studio published). Plain statements that the plan
 * or the collection can prove; tests/unit/stone-sound.test.ts checks the numbers against plan.ts.
 */
import { FILM_STOPS, linesOf, type Line } from '../content/film'
import type { FilmStop } from '../content/types'
import { setting } from '../sutradhar/settings'
import { voiceFor } from './voices'

export const NARRATION: Line[] = linesOf(FILM_STOPS)

/** Reads the captions aloud with the browser's own voice. Off until someone turns it on. */
export class Narrator {
  enabled = false
  private said = -1
  /** `onSpeak` is told when a line starts and ends, e.g. to lower the other sounds. */
  constructor(private onSpeak: (speaking: boolean) => void = () => {}, private stops: readonly FilmStop[] = FILM_STOPS) {}
  static get available() { return typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined' }
  setEnabled(on: boolean) { this.enabled = on && Narrator.available; if (!this.enabled) this.stop() }
  /** Each frame of the film; returns the caption to show. */
  update(t: number): string {
    const lines = linesOf(this.stops), i = lines.findIndex((l) => t >= l.t && t < l.end)
    if (i >= 0 && i !== this.said) { this.said = i; if (this.enabled) this.speak(lines[i].say) }
    return i < 0 ? '' : lines[i].say
  }
  private speak(text: string) { const u = new SpeechSynthesisUtterance(text); u.lang = 'en'; u.rate = 0.95 * setting('sound', 'pace', { lang: 'en' }); { const v = voiceFor('en'); if (v) u.voice = v } u.onstart = () => this.onSpeak(true); u.onend = u.onerror = () => { if (!speechSynthesis.speaking) this.onSpeak(false) }; speechSynthesis.cancel(); speechSynthesis.speak(u) }
  stop() { this.said = -1; if (Narrator.available) speechSynthesis.cancel(); this.onSpeak(false) }
}
