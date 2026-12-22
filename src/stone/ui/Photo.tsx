'use client'
/** A photograph: the view is held still and its light is traced from where the visitor stands. The canvas shows each pass as it is drawn. */
import { useEffect, useRef } from 'react'
import { useT } from '../i18n'
import { usePage } from './Hud'
import { closePhoto, downloadPhoto, stopPhoto } from './session'

export function Photo() {
  const { photo } = usePage(), { t } = useT(), ref = useRef<HTMLDialogElement>(null), open = !!photo
  useEffect(() => { const d = ref.current; if (!open || !d) return; if (!d.open) d.showModal(); return () => d.close() }, [open])
  if (!photo) return null
  const { stage, k, url, room } = photo, percent = Math.round(k * 100)
  if (stage === 'done') return (
    <dialog ref={ref} key="done" data-ui className="st-photo st-photo--done" aria-labelledby="st-photo-title" onCancel={(e) => { e.preventDefault(); closePhoto() }}>
      <img src={url} alt={t('photo.alt', { room })} />
      <div><h2 id="st-photo-title">{t('photo.done')}</h2><p>{t('photo.done.text')}</p>
        <p className="st-row"><button type="button" autoFocus className="st-btn st-btn--lit" onClick={downloadPhoto}>{t('sheet.download')}</button><button type="button" className="st-btn" onClick={closePhoto}>{t('photo.back')}</button></p></div>
    </dialog>
  )
  return (
    <dialog ref={ref} key="work" data-ui className="st-photo" aria-labelledby="st-photo-title" onCancel={(e) => { e.preventDefault(); stopPhoto() }}>
      <div role="status"><h2 id="st-photo-title">{t(stage === 'preparing' ? 'photo.preparing' : stage === 'stopping' ? 'photo.stopping' : 'photo.tracing')}</h2>
        <p>{t(stage === 'preparing' ? 'photo.preparing.text' : stage === 'stopping' ? 'photo.stopping.text' : 'photo.tracing.text')}</p></div>
      <progress aria-label={t('bar.photo')} max={100} {...(stage === 'tracing' ? { value: percent } : {})} />
      <button type="button" autoFocus className="st-btn" disabled={stage === 'stopping'} onClick={stopPhoto}>{t('photo.cancel')}</button>
    </dialog>
  )
}
