import type * as THREE from 'three'

/** Whether a shape lies on the graphics chip: three.js listens for its end from the moment it has sent it there. */
export const onChip = (g: THREE.BufferGeometry) => !!(g as unknown as { _listeners?: Record<string, unknown[]> })._listeners?.dispose?.length
/** Whether a list of faces is drawn from now: of a block whose patches have lists of their own, only some are, and only those go to the chip. */
export const inUse = (o: THREE.Object3D) => { const t = o.userData.patches as { own?: { used: number }; level?: number } | undefined; return !t?.own || !!(t.own.used & (1 << t.level!)) }

/** Takes out of the picture everything that stands in a room behind walls, whether or not it has ever been on the graphics chip. Answers with the shapes that have not: they go there meanwhile, a few in each picture, and not all in the one in which the room is seen again. */
export function leave(things: Iterable<{ room: string; parts: (THREE.Object3D | null | undefined)[] }>, off: ReadonlySet<string>, home: string): THREE.BufferGeometry[] {
  const lacking = new Set<THREE.BufferGeometry>()
  for (const { room, parts } of things) {
    if (room === home || !off.has(room)) continue
    for (const o of parts) if (o?.visible) { o.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh && inUse(m) && !onChip(m.geometry)) lacking.add(m.geometry) }); o.visible = false }
  }
  return [...lacking]
}
