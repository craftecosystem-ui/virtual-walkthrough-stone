/** The workshop's pieces photographed on the bazaar's own turntable (make.mjs), by model. */
import buddhaEarth from './buddha-earth.webp'
import buddhaMeditation from './buddha-meditation.webp'
import durga from './durga.webp'
import ganeshaArch from './ganesha-arch.webp'
import ganeshaCanopy from './ganesha-canopy.webp'
import ganeshaLotus from './ganesha-lotus.webp'
import ganeshaReclining from './ganesha-reclining.webp'
import ganeshaRed from './ganesha-red.webp'
import ganeshaScribe from './ganesha-scribe.webp'
import krishna from './krishna.webp'
import radhaKrishna from './radha-krishna.webp'
import shiva from './shiva.webp'

export const STILLS: Record<string, { src: string; width: number; height: number } | undefined> = {
  '/pieces/buddha-earth': buddhaEarth,
  '/pieces/buddha-meditation': buddhaMeditation,
  '/pieces/durga': durga,
  '/pieces/ganesha-arch': ganeshaArch,
  '/pieces/ganesha-canopy': ganeshaCanopy,
  '/pieces/ganesha-lotus': ganeshaLotus,
  '/pieces/ganesha-reclining': ganeshaReclining,
  '/pieces/ganesha-red': ganeshaRed,
  '/pieces/ganesha-scribe': ganeshaScribe,
  '/pieces/krishna': krishna,
  '/pieces/radha-krishna': radhaKrishna,
  '/pieces/shiva': shiva,
}
