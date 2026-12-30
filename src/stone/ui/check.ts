/**
 * For whoever looks into a fault on one device (?check): what the graphics chip says of itself, and of the pillars of the Hall. It asks nothing of the museum's visitors, keeps nothing and sends nothing;
 * a photograph of the screen is enough. In use the museum never asks its programs for their log, because that makes the page wait, so a program the chip refused would otherwise go unseen.
 */
import type * as THREE from 'three'
import { read } from '../engine/agrees'
import { Carved } from '../engine/carved'
import { get } from '../engine/state'

interface Told { gl: THREE.WebGLRenderer; scene: THREE.Scene; lits?: Map<string, Carved>; post?: { found: number[]; unshaded: boolean } }
const seen = new Map<string, { t: THREE.Texture; says: string }>()
export function told({ gl, scene, post, lits }: Told): string[] {
  const c = gl.getContext() as WebGL2RenderingContext, x = c.getExtension('WEBGL_debug_renderer_info'), s = get(), out = [String(c.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : c.RENDERER)), `level ${s.tier}, room ${s.zone}, screen ${c.drawingBufferWidth} x ${c.drawingBufferHeight}`]
  out.push(`largest picture ${c.getParameter(c.MAX_TEXTURE_SIZE)}, pictures at once ${c.getParameter(c.MAX_TEXTURE_IMAGE_UNITS)}, numbers ${c.getParameter(c.MAX_FRAGMENT_UNIFORM_VECTORS)}, fault ${c.getError()}, lost ${c.isContextLost()}`)
  const refused = new Set<string>(); let programs = 0
  for (const p of gl.info.programs ?? []) { programs++; const at = (p as unknown as { program: WebGLProgram }).program; if (at && !c.getProgramParameter(at, c.LINK_STATUS)) refused.add((c.getProgramInfoLog(at) ?? 'no word').slice(0, 300)) }
  out.push(`programs ${programs}, refused ${refused.size}`, ...refused)
  out.push(`packed pictures: ${['WEBGL_compressed_texture_astc', 'EXT_texture_compression_bptc', 'WEBGL_compressed_texture_etc'].filter((k) => c.getExtension(k)).map((k) => k.split('_').pop()).join(', ') || 'none'}; finer light ${Carved.refused.length ? 'refused: ' + Carved.refused.join(', ') : s.tier === 'low' ? 'not at this level' : 'taken'}`)
  if (post) out.push(`shade in hollows: ${post.unshaded ? 'left out' : s.tier === 'low' ? 'not at this level' : 'drawn'}, deep at ${post.found.map((v) => Math.round(v * 100) + ' %').join(', ') || 'not looked yet'}`)
  // read once a room, and again when its light has changed: the same numbers on every device, if the chip reads its packed form right
  for (const [id, l] of lits ?? []) { const t = l.shown; if (!t) continue; if (seen.get(id)?.t !== t) seen.set(id, { t, says: `light of ${id} (${t.format}): ${read(gl, t).map((v) => v.join(' ')).join(' / ')}` }); out.push(seen.get(id)!.says) }
  let drawn = 0, stand = 0, faces = 0; scene.traverse((o) => { if (o.name !== 'pillars') return; stand++; let up = true; for (let q: THREE.Object3D | null = o; q; q = q.parent) up &&= q.visible; if (up) { drawn++; faces += ((o as THREE.Mesh).geometry.index?.count ?? 0) / 3 } }); out.push(`pillars: ${drawn} drawn, of ${stand} at hand, ${Math.round(faces)} faces`)
  return out
}
export function check(e: Told) {
  const p = document.createElement('pre'); p.style.cssText = 'position:fixed;inset:auto 0 0 0;z-index:9999;margin:0;padding:10px;max-height:45vh;overflow:auto;background:rgb(0 0 0/.82);color:#fff;font:13px/1.45 monospace;white-space:pre-wrap;pointer-events:none'
  document.body.append(p); const k = setInterval(() => { try { p.textContent = told(e).join('\n') } catch (x) { p.textContent = String(x) } }, 1500); return () => { clearInterval(k); p.remove() }
}
