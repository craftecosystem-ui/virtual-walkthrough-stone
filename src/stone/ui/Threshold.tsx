'use client'
import { useEffect, useRef, useState } from 'react'
import type { Key } from '../i18n/en'
import { useStone } from '../engine/state'
import { SITE } from '../../site'
import { useT } from '../i18n'
import { setPrefs, usePrefs } from './prefs'
import { clock, enter, filmEnd, playFilm } from './session'

/** The door. Server-rendered first (Shell), so there is something to read while the mountain loads. */
export function Shell({ progress, children }: { progress: number; children?: React.ReactNode }) {
  const pct = Math.round(progress * 100), { t } = useT()
  return (
    <div className="st-door" data-ui data-open={progress >= 1 || undefined}>
      <div className="st-door__in">
        <h1>{SITE.shortName}</h1>
        <p className="st-door__line">{t('door.line')}</p>
        {children ?? <div className="st-door__wait"><div className="st-door__bar" role="progressbar" aria-label={t('door.opening')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><i style={{ transform: `scaleX(${progress})` }} /></div><p>{pct ? t('door.openingPct', { n: pct }) : t('door.opening')}</p>{pct > 0 && <Tip />}</div>}
      </div>
    </div>
  )
}
const TIPS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `tip.${n}` as Key)
/** Something worth knowing while the mountain loads; another every few seconds. */
function Tip() {
  const [i, setI] = useState(() => Math.floor(Math.random() * TIPS.length)), { t } = useT()
  useEffect(() => { const k = setInterval(() => setI((n) => (n + 1) % TIPS.length), 5200); return () => clearInterval(k) }, [])
  return <p className="st-door__tip" key={i}>{t(TIPS[i])}</p>
}
export function Threshold() {
  const ready = useStone((s) => s.phase === 'ready'), n = useStone((s) => s.progress), { still, sound } = usePrefs(), go = useRef<HTMLButtonElement>(null), { t } = useT()
  useEffect(() => { if (ready) go.current?.focus({ preventScroll: true }) }, [ready])
  return (
    <Shell progress={ready ? 1 : Math.min(n, 0.99)}>
      {ready ? <div className="st-door__go">
        <button ref={go} type="button" className="st-go" onClick={() => enter()}>{t('door.enter')}</button>
        <button type="button" className="st-btn" onClick={playFilm}>{t('door.film', { time: clock(filmEnd()) })}</button>
        <label className="st-switch"><input type="checkbox" role="switch" checked={sound} onChange={(e) => setPrefs({ sound: e.target.checked })} /><span aria-hidden="true" /><b>{t('door.sound')}</b></label>
        <p>{t(still ? 'door.still' : 'door.arrive')}</p>
      </div> : undefined}
    </Shell>
  )
}
/** When the rooms cannot be drawn, the works can still be read. */
export function Trouble({ kind, retry }: { kind: 'nogl' | 'lost' | 'load'; retry: () => void }) {
  const { t, lang } = useT()
  return (
    <main className="st st-trouble" lang={lang}><div role="alert"><h1>{t(`trouble.${kind}`)}</h1><p>{t(`trouble.${kind}.text`)}</p></div>
      <p className="st-row"><a className="st-go" href={lang === 'en' ? '/guide' : `/guide?lang=${lang}`}>{t('trouble.read')}</a><button type="button" className="st-btn" onClick={retry}>{t(kind === 'nogl' ? 'trouble.check' : 'trouble.again')}</button></p></main>
  )
}
