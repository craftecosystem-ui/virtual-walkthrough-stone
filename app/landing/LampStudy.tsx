'use client'
import { useRef, useState, type ReactNode } from 'react'

const N = 9, src = (i: number) => `/brand/landing/lamp-${i}.webp`
/** One sculpture photographed in the museum under nine positions of the visitor's lamp; the pointer chooses between them. */
export function LampStudy({ children }: { children: ReactNode }) {
  const [at, setAt] = useState(1), box = useRef<HTMLDivElement>(null)
  const move = (x: number) => { const r = box.current!.getBoundingClientRect(); setAt(Math.max(0, Math.min(N - 1, Math.floor(((x - r.left) / r.width) * N)))) }
  return (
    <div className="ld-study" ref={box} onPointerMove={(e) => move(e.clientX)} onPointerDown={(e) => move(e.clientX)}>
      <div className="ld-study__pics" role="img" aria-label="Durga slaying the buffalo demon, a carved stone relief, lit by a lamp held beside it.">{[...Array(N)].map((_, i) => <img key={i} src={src(i)} alt="" width="1100" height="1100" loading="lazy" data-on={i === at || undefined} />)}</div>
      <div className="ld-study__text">{children}<label>Move the lamp<input type="range" min="0" max={N - 1} value={at} onChange={(e) => setAt(+e.target.value)} aria-valuetext={at < 3 ? 'from the left' : at > 5 ? 'from the right' : 'from in front'} /></label></div>
    </div>
  )
}
