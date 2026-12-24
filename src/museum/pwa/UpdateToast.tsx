'use client'
/** Said when a newer museum has arrived. Fetched only then, with the words of the visitor's language. */
import { useEffect } from 'react'
import { langInLink, speakIn, useT } from '../../stone/i18n'
import { house } from '../../stone/i18n/more/house'
import { getPrefs } from '../../stone/ui/prefs'
import '../amenities/amenities.css'

export default function UpdateToast({ onNow, onLater }: { onNow: () => void; onLater: () => void }) {
  const w = useT(), h = w.part(house)
  useEffect(() => { void speakIn(langInLink() ?? getPrefs().lang) }, [])
  return (
    <div className="ui-sw-toast st-tongue" role="status" lang={h.lang} dir={w.dir}>
      <span>{h('update.here')}</span>
      <button type="button" className="ui-btn" onClick={onNow}>{h('update.now')}</button>
      <button type="button" className="ui-btn ui-btn--ghost" onClick={onLater}>{h('update.later')}</button>
    </div>
  )
}
