/** Lifts the visitor into the air over a room and sets them down again where they stood. The body stays on the floor; only the eyes go up. */
import { get } from '../engine/state'
import { setting } from '../sutradhar/lines'
import { stopGuide } from '../tour/guide'
import { current, cut, getPage, go, setPage } from '../ui/session'
import { eye, held, perchFor, PERCHES, type Air, type PerchId } from './perch'

let want: Air = { yaw: 0, down: 50, far: 80 }, now: Air = want, touched = false
const perch = (id: PerchId) => PERCHES.find((p) => p.id === id)!
/** The one near where one stands, if it is offered; else the first that is. */
const here = (): PerchId => { const near = perchFor(get().zone), l = setting('walks', 'views'); return l.length && !l.includes(near) ? (l[0] as PerchId) : near }
export function lift(id: PerchId = here()) {
  const e = current(); if (!e || get().phase !== 'walk' || e.eyes || !setting('walks', 'aloft')) return
  if (getPage().guide) stopGuide()
  setPage({ sheet: null, station: null })
  go({ zone: perch(id).zone, x: perch(id).mid[0], z: perch(id).mid[2] }, () => {
    const p = perch(id); want = held(p, { yaw: p.yaw, down: p.down, far: p.far[1] }); now = get().still ? want : { yaw: want.yaw - 24, down: want.down, far: p.far[0] }; touched = false; e.flight = p.zone; setPage({ aloft: id })
    e.rig = (dt) => {
      const still = get().still; if (!touched && !still) want = { ...want, yaw: want.yaw + dt * 1.4 } // a slow turn until one takes hold of it
      const k = still ? 1 : 1 - Math.exp(-dt * (touched ? 8 : 1.3 * setting('walking', 'ride'))); now = { yaw: now.yaw + (want.yaw - now.yaw) * k, down: now.down + (want.down - now.down) * k, far: now.far + (want.far - now.far) * k }
      e.camera.position.set(...eye(p, now)); e.camera.up.set(0, 1, 0); e.camera.lookAt(...p.mid); e.camera.updateMatrixWorld()
    }
  })
}
/** Turn, tilt and come nearer, in degrees and by a factor. */
export function turn(yaw: number, down: number, by = 1) {
  const id = getPage().aloft; if (!id) return; const p = perch(id); touched = true
  const next = held(p, { yaw: want.yaw + yaw, down: want.down + down, far: want.far * by }), full = want.yaw + yaw; want = { ...next, yaw: full } // not wrapped, or it would go round the long way
}
export function setDown() { const e = current(); if (!e || !getPage().aloft) return; cut(() => { e.flight = null; e.rig = null; e.post.snap = true; setPage({ aloft: null }) }) }
