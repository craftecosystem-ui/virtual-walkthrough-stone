/** Reads the film's lines aloud in the visitor's language. English is left to the Narrator of src/stone/sound; this speaks the others. */
import { linesOf } from '../content/film'
import type { FilmStop } from '../content/types'
import { bcp47, filmIn, type Lang, type Tongue } from '../i18n/core'

const synth = () => (typeof speechSynthesis === 'undefined' ? null : speechSynthesis)
const pick = (l: Lang) => synth()?.getVoices().find((v) => v.lang.toLowerCase().replace('_', '-').startsWith(l)) ?? null
/** Devices load their voices late, and many have none for Hindi or Bengali. */
export const onVoices = (f: () => void) => { const s = synth(); s?.addEventListener?.('voiceschanged', f); return () => s?.removeEventListener?.('voiceschanged', f) }
/** English is always tried, as before: some browsers list no voices and speak all the same. */
export const hasVoice = (l: Lang) => l === 'en' || !!pick(l)

/** Told when the voice begins and falls silent, so that the rooms can be lower meanwhile. */
const ears = new Set<(on: boolean) => void>()
export const onTalk = (f: (on: boolean) => void) => { ears.add(f); return () => { ears.delete(f) } }
/** Reads something aloud, a sentence at a time (some browsers fall silent in the middle of a long text). Gives back how to stop it, or null where there is no voice for the language. */
export function talk(text: string, l: Lang, done: () => void): (() => void) | null {
  const s = synth(), v = pick(l); if (!s || !Speaker.available || !hasVoice(l)) return null
  const parts = text.match(/[^.!?।]+[.!?।]*\s*/g) ?? [text]; let on = true, i = 0
  const end = () => { if (!on) return; on = false; ears.forEach((f) => f(false)); done() }
  const say = () => { if (!on) return; if (i >= parts.length) return end(); const u = new SpeechSynthesisUtterance(parts[i++].trim()); if (v) u.voice = v; u.lang = bcp47(l); u.rate = 0.95; u.onend = say; u.onerror = end; s.speak(u) }
  s.cancel(); ears.forEach((f) => f(true)); say()
  return () => { if (!on) return; on = false; s.cancel(); ears.forEach((f) => f(false)) }
}
export class Speaker {
  static get available() { return !!synth() && typeof SpeechSynthesisUtterance !== 'undefined' }
  private said = -1
  constructor(private stops: readonly FilmStop[], private onSpeak: (on: boolean) => void) {}
  update(t: number, w: Tongue) {
    const i = linesOf(this.stops).findIndex((l) => t >= l.t && t < l.end); if (i < 0 || i === this.said) return
    this.said = i; const v = pick(w.lang), s = synth(); if (!v || !s) return
    const u = new SpeechSynthesisUtterance(linesOf(filmIn(this.stops, w))[i].say); u.voice = v; u.lang = bcp47(w.lang); u.rate = 0.95
    u.onstart = () => this.onSpeak(true); u.onend = u.onerror = () => { if (!s.speaking) this.onSpeak(false) }
    s.cancel(); s.speak(u)
  }
  stop() { if (this.said < 0) return; this.said = -1; synth()?.cancel(); this.onSpeak(false) }
}
