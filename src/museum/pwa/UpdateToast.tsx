'use client'
/** Said when a newer museum has arrived. Fetched only then, with the words of the visitor's language. */
import { useEffect, useState } from 'react'
import { langInLink, speakIn, useT } from '../../stone/i18n'
import { house } from '../../stone/i18n/more/house'
import { getPrefs } from '../../stone/ui/prefs'
import '../amenities/amenities.css'

export default function UpdateToast({ onNow, onLater }: { onNow: () => void; onLater: () => void }) {
  const w = useT(), h = w.part(house), [busy, setBusy] = useState(false)
  useEffect(() => { void speakIn(langInLink() ?? getPrefs().lang) }, [])
  return (
    <div className="ui-sw-toast st-tongue" role="status" lang={h.lang} dir={w.dir}>
      <span>{h('update.here')}</span>
      <button type="button" className="ui-btn" disabled={busy} aria-busy={busy} onClick={() => { setBusy(true); setTimeout(onNow, 100) /* a leaving page is not drawn any more: first the answer, then the way */ }}>{busy ? w.t('account.wait') : h('update.now')}</button>
      <button type="button" className="ui-btn ui-btn--ghost" disabled={busy} onClick={onLater}>{h('update.later')}</button>
    </div>
  )
}
