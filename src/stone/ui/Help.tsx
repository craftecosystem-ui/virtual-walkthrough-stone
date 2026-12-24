'use client'
/** Help, opened with H: how to get about, moments to have again, and everything that can be set. Laid out as in the museum of clay. */
import { useState, useSyncExternalStore, type ReactNode } from 'react'
import { canBuzz } from '../engine/buzz'
import { useT, type Key } from '../i18n'
import { makeCard } from './Card'
import { SheetFrame } from './Frame'
import { coarse } from './Hud'
import { LanguageSwitch, MomentsPart, Slide, Toggle } from './Menus'
import { setPrefs, usePrefs, type Prefs } from './prefs'
import { lift } from '../aloft/lift'
import { isStaff } from '../staff/needs'
import { useDesk } from './desk'
import { useExhibitions } from './exhibitions'
import { clock, copyLink, filmEnd, playFilm, saveView, setPage } from './session'
import { hasVoice, onVoices, Speaker } from './voice'
import { startGuide } from '../tour/guide'

const DESK: [Key, Key | null, string[]][] = [
  ['keys.look', 'help.drag', []], ['keys.walk', null, ['W', 'A', 'S', 'D', '↑', '↓']], ['help.turn', null, ['←', '→']], ['help.run', null, ['Shift']], ['keys.jump', null, ['Space']], ['help.swim', null, ['Space', 'C']],
  ['help.mouseLook', null, ['V']], ['help.walkTo', 'help.clickFloor', []], ['help.details', 'help.clickWork', []], ['help.lean', 'help.wheel', []], ['help.nearby', null, ['E', 'Enter']], ['walk.keys', null, ['Space', '[', ']']], ['keys.stairs', null, ['E']], ['help.workKeys', null, ['←', '→', '+', '−', 'N']], ['closer.key', null, ['C']], ['torch.carry', null, ['F']], ['help.lamp', null, ['F']],
  ['keys.hour', null, ['1', '2', '3']], ['help.map', null, ['M']], ['map.full', null, ['Shift', 'M']], ['help.worksTodo', null, ['L', 'T']], ['help.passBook', null, ['K', 'G']], ['help.photo', null, ['P']], ['frame.key', null, ['[', ']']], ['aloft.key', null, ['U']], ['live.trace.key', null, ['R']], ['help.tab', null, ['Tab']], ['sheet.close', null, ['Esc']],
]
/** Only for those who have them: the curators' sheet, and the choice where there is more than one exhibition. */
const STAFF: (typeof DESK)[number] = ['staff.title', null, ['Shift', 'S']], EXPOS: (typeof DESK)[number] = ['expo.title', 'panel.title', []]
const TOUCH: [Key, Key][] = [['keys.look', 'help.dragFinger'], ['keys.walk', 'help.joystick'], ['help.walkTo', 'help.tapFloor'], ['keys.jump', 'help.jumpButton'], ['help.details', 'help.tapWork'], ['help.lean', 'help.pinch'], ['help.travel', 'help.tapRoom'], ['walk.title', 'help.routeButton'], ['bar.film', 'help.filmButton']]
type Flag = 'still' | 'contrast' | 'large' | 'captions' | 'heard' | 'labels' | 'buzz' | 'sound'

export function Help({ live }: { live?: ReactNode }) {
  const p = usePrefs(), { t, lang } = useT(), voice = useSyncExternalStore(onVoices, () => hasVoice(lang), () => false), [touch] = useState(coarse), shut = () => setPage({ sheet: null }), staff = isStaff(useDesk().user?.role), expos = useExhibitions().length > 1
  const flag = (f: Flag, name: Key, note?: Key) => <Toggle id={f} on={p[f]} set={(v) => setPrefs({ [f]: v } as Partial<Prefs>)} name={t(name)} note={note && t(note)} />
  const desk = <section key="d" className={`ui-help__col${touch ? ' ui-help__col--secondary' : ''}`}><h3 className="ui-kicker">{t('help.desk')}</h3><ul className="ui-help__list">{[...DESK, ...(expos ? [EXPOS] : []), ...(staff ? [STAFF] : [])].map(([a, g, k]) => <li key={a}><span>{t(a)}</span><span className="ui-help__keys">{g && <span className="ui-help__gesture">{t(g)}</span>}{k.map((x) => <kbd className="ui-kbd" key={x}>{x}</kbd>)}</span></li>)}</ul></section>
  const thumbs = <section key="t" className={`ui-help__col${touch ? '' : ' ui-help__col--secondary'}`}><h3 className="ui-kicker">{t('help.touch')}</h3><ul className="ui-help__list">{TOUCH.map(([a, g]) => <li key={a}><span>{t(a)}</span><span className="ui-help__keys"><span className="ui-help__gesture">{t(g)}</span></span></li>)}</ul></section>
  return (
    <SheetFrame title={t('help.title')} kicker={t('help.kicker')}>
      <div className="ui-help__cols">{touch ? [thumbs, desk] : [desk, thumbs]}</div>
      <p className="ui-help__foot">{t('help.foot')}</p><p className="ui-help__foot"><a href="/credits">{t('more.credits')} <span className="st-onward">→</span></a></p>
      <MomentsPart />
      <section className="ui-a11y" aria-labelledby="st-h-a"><h3 id="st-h-a" className="ui-kicker">{t('help.settings')}</h3>
        <ul className="ui-a11y__list">
          {flag('still', 'more.still', 'more.still.note')}{flag('contrast', 'help.contrast', 'help.contrast.note')}{flag('large', 'help.large', 'help.large.note')}{flag('captions', 'more.captions')}{flag('heard', 'heard.title', 'heard.note')}{flag('labels', 'more.labels')}
          <Slide name={t('more.sense')} min={0.3} max={2.5} step={0.1} value={p.sense} onChange={(sense) => setPrefs({ sense })} />{canBuzz() && flag('buzz', 'more.buzz', 'more.buzz.note')}
          <li className="ui-a11y__row st-langrow"><span className="ui-a11y__text"><span>{t('more.language')}</span></span><LanguageSwitch within /></li>
        </ul>
        <p className="ui-a11y__guide"><a href={lang === 'en' ? '/guide' : `/guide?lang=${lang}`}>{t('trouble.read')} <span className="st-onward">→</span></a></p></section>
      <section className="ui-a11y" aria-labelledby="st-h-s"><h3 id="st-h-s" className="ui-kicker">{t('more.sound')}</h3>
        <ul className="ui-a11y__list">{flag('sound', 'more.rooms', 'more.rooms.note')}<Slide name={t('more.volume')} min={0} max={1} step={0.05} value={p.volume} disabled={!p.sound} onChange={(volume) => setPrefs({ volume })} />
          {Speaker.available && <Toggle id="voice" on={p.voice} set={(v) => setPrefs({ voice: v })} name={t('more.voice')} note={t(voice ? 'more.voice.note' : 'more.voice.none')} />}</ul></section>
      <section className="ui-a11y" aria-labelledby="st-h-t"><h3 id="st-h-t" className="ui-kicker">{t('more.take')}</h3>
        <p className="st-row"><button type="button" className="st-btn" onClick={() => setPage({ sheet: null, shoot: true })}>{t('more.photo')}</button><button type="button" className="st-btn" onClick={() => void makeCard()}>{t('more.card')}</button><button type="button" className="st-btn" onClick={() => { shut(); saveView() }}>{t('more.view')}</button><button type="button" className="st-btn" onClick={() => { shut(); void copyLink() }}>{t('more.link')}</button><button type="button" className="st-btn" onClick={() => { shut(); startGuide() }}>{t('walk.start')}</button><button type="button" className="st-btn" onClick={() => { shut(); lift() }}>{t('aloft.title')}</button><button type="button" className="st-btn" onClick={() => setPage({ sheet: 'trail' })}>{t('trail.title')}</button><button type="button" className="st-btn" onClick={() => { shut(); playFilm() }}>{t('door.film', { time: clock(filmEnd()) })}</button></p></section>
      {live}
    </SheetFrame>
  )
}
