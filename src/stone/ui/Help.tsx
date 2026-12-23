'use client'
/** Help, opened with H: how to get about, moments to have again, and everything that can be set. Laid out as in the museum of clay. */
import { useState, useSyncExternalStore, type ReactNode } from 'react'
import { useT, type Key } from '../i18n'
import { MOMENTS } from '../world/moments'
import { makeCard } from './Card'
import { SheetFrame } from './Frame'
import { coarse } from './Hud'
import { LanguageSwitch } from './Menus'
import { setPrefs, usePrefs, type Prefs } from './prefs'
import { clock, copyLink, filmEnd, playFilm, relive, saveView, setPage } from './session'
import { hasVoice, onVoices, Speaker } from './voice'

const DESK: [Key, Key | null, string[]][] = [
  ['keys.look', 'help.drag', []], ['keys.mouse', 'help.clickView', ['Q']], ['keys.walk', null, ['W', 'A', 'S', 'D', '↑', '↓']], ['help.turn', null, ['←', '→']], ['help.run', null, ['Shift']], ['keys.jump', null, ['Space']], ['help.swim', null, ['Space', 'C']],
  ['help.walkTo', 'help.clickFloor', []], ['help.details', 'help.clickWork', []], ['help.nearby', null, ['E', 'Enter']], ['keys.stairs', null, ['E']], ['help.workKeys', null, ['←', '→', '+', '−', 'N']], ['help.lamp', null, ['F']],
  ['keys.hour', null, ['1', '2', '3']], ['help.map', null, ['M']], ['map.full', null, ['Shift', 'M']], ['help.worksTodo', null, ['L', 'T']], ['help.passBook', null, ['K', 'G']], ['help.photo', null, ['P']], ['help.tab', null, ['Tab']], ['sheet.close', null, ['Esc']],
]
const TOUCH: [Key, Key][] = [['keys.look', 'help.dragFinger'], ['keys.walk', 'help.joystick'], ['help.walkTo', 'help.tapFloor'], ['keys.jump', 'help.jumpButton'], ['help.details', 'help.tapWork'], ['help.travel', 'help.tapRoom'], ['bar.film', 'help.routeButton']]
type Flag = 'still' | 'contrast' | 'large' | 'captions' | 'labels' | 'mouse' | 'sound'
export function Toggle({ on, set, name, note, id, disabled }: { on: boolean; set: (v: boolean) => void; name: string; note?: string; id: string; disabled?: boolean }) {
  return <li className="ui-a11y__row"><span className="ui-a11y__text"><span id={`st-s-${id}`}>{name}</span>{note && <small id={`st-n-${id}`}>{note}</small>}</span><button type="button" role="switch" aria-checked={on} disabled={disabled} aria-labelledby={`st-s-${id}`} aria-describedby={note ? `st-n-${id}` : undefined} className={`ui-switch${on ? ' is-on' : ''}`} onClick={() => set(!on)}><span className="ui-switch__knob" aria-hidden="true" /></button></li>
}
const Slide = ({ name, ...q }: { name: string; min: number; max: number; step: number; value: number; disabled?: boolean; onChange: (v: number) => void }) => <li className="ui-a11y__row"><label className="ui-a11y__text st-slide"><span>{name}</span><input type="range" {...q} onChange={(e) => q.onChange(+e.target.value)} /></label></li>

export function Help({ live }: { live?: ReactNode }) {
  const p = usePrefs(), { t, lang } = useT(), voice = useSyncExternalStore(onVoices, () => hasVoice(lang), () => false), [touch] = useState(coarse), shut = () => setPage({ sheet: null })
  const flag = (f: Flag, name: Key, note?: Key) => <Toggle id={f} on={p[f]} set={(v) => setPrefs({ [f]: v } as Partial<Prefs>)} name={t(name)} note={note && t(note)} />
  const desk = <section key="d" className={`ui-help__col${touch ? ' ui-help__col--secondary' : ''}`}><h3 className="ui-kicker">{t('help.desk')}</h3><ul className="ui-help__list">{DESK.map(([a, g, k]) => <li key={a}><span>{t(a)}</span><span className="ui-help__keys">{g && <span className="ui-help__gesture">{t(g)}</span>}{k.map((x) => <kbd className="ui-kbd" key={x}>{x}</kbd>)}</span></li>)}</ul></section>
  const thumbs = <section key="t" className={`ui-help__col${touch ? '' : ' ui-help__col--secondary'}`}><h3 className="ui-kicker">{t('help.touch')}</h3><ul className="ui-help__list">{TOUCH.map(([a, g]) => <li key={a}><span>{t(a)}</span><span className="ui-help__keys"><span className="ui-help__gesture">{t(g)}</span></span></li>)}</ul></section>
  return (
    <SheetFrame title={t('help.title')} kicker={t('help.kicker')}>
      <div className="ui-help__cols">{touch ? [thumbs, desk] : [desk, thumbs]}</div>
      <p className="ui-help__foot">{t('help.foot')}</p><p className="ui-help__foot"><a href="/credits">{t('more.credits')} →</a></p>
      <section className="ui-moments" aria-labelledby="st-h-m"><h3 id="st-h-m" className="ui-kicker">{t('again.title')}</h3><p className="ui-moments__intro">{t('again.lead')}</p>
        <ul className="ui-moments__list st-again">{MOMENTS.map((m) => { const name = t(`again.${m.id}`); return <li key={m.id} className="ui-moments__item"><span className="ui-moments__name">{name}</span><button type="button" className="ui-moments__play" data-moment={m.id} aria-label={`${t('again.go')}: ${name}`} onClick={() => relive(m.id)}>{t('again.go')}</button></li> })}</ul></section>
      <section className="ui-a11y" aria-labelledby="st-h-a"><h3 id="st-h-a" className="ui-kicker">{t('help.settings')}</h3>
        <ul className="ui-a11y__list">
          {flag('still', 'more.still', 'more.still.note')}{flag('contrast', 'help.contrast', 'help.contrast.note')}{flag('large', 'help.large', 'help.large.note')}{flag('captions', 'more.captions')}{flag('labels', 'more.labels')}
          {!touch && <>{flag('mouse', 'more.mouse', 'more.mouse.note')}<Slide name={t('more.sense')} min={0.3} max={2.5} step={0.1} value={p.sense} disabled={!p.mouse} onChange={(sense) => setPrefs({ sense })} /></>}
          <li className="ui-a11y__row"><span className="ui-a11y__text"><span>{t('more.language')}</span></span><LanguageSwitch /></li>
        </ul>
        <p className="ui-a11y__guide"><a href={lang === 'en' ? '/guide' : `/guide?lang=${lang}`}>{t('trouble.read')} →</a></p></section>
      <section className="ui-a11y" aria-labelledby="st-h-s"><h3 id="st-h-s" className="ui-kicker">{t('more.sound')}</h3>
        <ul className="ui-a11y__list">{flag('sound', 'more.rooms', 'more.rooms.note')}<Slide name={t('more.volume')} min={0} max={1} step={0.05} value={p.volume} disabled={!p.sound} onChange={(volume) => setPrefs({ volume })} />
          {Speaker.available && <Toggle id="voice" on={p.voice} set={(v) => setPrefs({ voice: v })} name={t('more.voice')} note={t(voice ? 'more.voice.note' : 'more.voice.none')} />}</ul></section>
      <section className="ui-a11y" aria-labelledby="st-h-t"><h3 id="st-h-t" className="ui-kicker">{t('more.take')}</h3>
        <p className="st-row"><button type="button" className="st-btn" onClick={() => setPage({ sheet: null, shoot: true })}>{t('more.photo')}</button><button type="button" className="st-btn" onClick={() => void makeCard()}>{t('more.card')}</button><button type="button" className="st-btn" onClick={() => { shut(); saveView() }}>{t('more.view')}</button><button type="button" className="st-btn" onClick={() => { shut(); void copyLink() }}>{t('more.link')}</button><button type="button" className="st-btn" onClick={() => { shut(); playFilm() }}>{t('door.film', { time: clock(filmEnd()) })}</button></p></section>
      {live}
    </SheetFrame>
  )
}
