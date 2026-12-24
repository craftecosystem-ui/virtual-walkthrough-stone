/** Draws every sheet of carving there is, so that all machines of a bake raise the stone by the same ones: npx tsx scripts/world/sheets.mjs */
import { drawn, RELIEFS, TILE } from './pillar.mjs'
const all = Object.keys(TILE).map(Number); drawn(all); console.log(`${all.length} sheets in ${RELIEFS}`)
