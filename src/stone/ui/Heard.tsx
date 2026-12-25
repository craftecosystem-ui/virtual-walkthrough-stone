'use client'
/** The line of sounds in words, at the foot of the window. Off until it is asked for in Help. */
import { useEffect, useState } from 'react'
import { onMoment } from '../engine/events'
import { get, useStone } from '../engine/state'
import { useT, type Key } from '../i18n'
import { added, ofMoment, ofRoom, sounds, type Heard as What, type Line } from '../sound/captions'
import { after, flashOf } from '../sound/storm'
import { usePage } from './Hud'
import { onStamp } from './passport'
import { onWork } from './sound'

export function Heard() {
  const [lines, setLines] = useState<Line[]>([]), { t } = useT(), { aloft } = usePage(), zone = useStone((s) => s.zone), hour = useStone((s) => s.hour), rain = useStone((s) => s.rain), walking = useStone((s) => s.phase === 'walk') && !aloft
  useEffect(() => {
    const say = (w: What | null) => { if (w) setLines((l) => added(l, w, performance.now())) }, late = new Set<ReturnType<typeof setTimeout>>()
    // thunder is named when it is heard, not when it flashes
    const off = [onMoment((m) => { const f = flashOf(m); if (f) { const k = setTimeout(() => { late.delete(k); const { zone: at, hour: h } = get(); if (sounds('thunder', at, h)) say('thunder') }, after(f.away) * 1000); late.add(k) } else say(ofMoment(m)) }), onStamp(() => say('find')), onWork(() => say('tool'))]
    return () => { off.forEach((f) => f()); late.forEach(clearTimeout) }
  }, [])
  useEffect(() => { if (!walking) return; const k = setTimeout(() => setLines((l) => ofRoom(zone, hour, rain).reduce((a, w) => added(a, w, performance.now()), l)), 700); return () => clearTimeout(k) }, [zone, hour, rain, walking])
  useEffect(() => { if (!lines.length) return; const k = setTimeout(() => setLines((l) => l.filter((q) => q.until > performance.now())), Math.max(30, Math.min(...lines.map((l) => l.until)) - performance.now() + 20)); return () => clearTimeout(k) }, [lines])
  return <div className="st-heard" role="status">{lines.map((l) => <p key={l.what}>[{t(`heard.${l.what}` as Key)}]</p>)}</div>
}
