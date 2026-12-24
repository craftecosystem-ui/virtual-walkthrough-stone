'use client'
/** A game, opened at its station. Each is downloaded only when someone sits down to it. */
import { lazy, Suspense, useCallback, useEffect, type ComponentType } from 'react'
import type { Station } from '../world/plan'
import { useT } from '../i18n'
import { stamp } from '../ui/passport'
import { current } from '../ui/session'
import type { GameProps } from './ui'
import './games.css'

const GAMES: Record<string, ComponentType<GameProps & { onClose: () => void }>> = {
  'game-carve': lazy(() => import('./carve/Carve')), 'game-hunt': lazy(() => import('./hunt/Hunt')), 'game-mend': lazy(() => import('./mend/Mend')),
  'game-inlay': lazy(() => import('./inlay/Inlay')), 'game-atlas': lazy(() => import('./atlas/Atlas')),
}
export default function Panel({ station, onClose }: { station: Station; onClose: () => void }) {
  const { t } = useT(), Game = GAMES[station.id], done = useCallback(() => { stamp(station.id) }, [station.id])
  // the museum rests while a game covers it, on every way out too
  useEffect(() => { const e = current(); e?.hold(true); return () => e?.hold(false) }, [])
  if (!Game) return null
  return <Suspense fallback={<p className="gm-wait" role="status">{t('station.loading')}</p>}><Game onDone={done} onClose={onClose} /></Suspense>
}
