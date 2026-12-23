/** The stones the museum is cut from. */
import fs from 'node:fs'
import path from 'node:path'

export const MAT = { cliff: 0, sandstone: 1, basalt: 2, marble: 3, paving: 4, granite: 5, limestone: 6, jali: 7, inlay: 8, gold: 9, land: 10, ashlar: 12 }
/** Linear colour each stone returns, measured from the scans (what bounced light is tinted by). The golden stone as it is in the well, where nearly all of it stands (shaders.ts, old6). */
const L = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../../../src/stone/world/layers.json'))), mean = (n, k = 1) => L[n].mean.map((v) => Math.min(0.85, v * k))
export const ALBEDO = [mean('cliff_side', 1.25), mean('red_sand', 1.35), mean('quarry_wall_02', 1.3), mean('Marble012', 1.6), mean('red_sandstone_pavement', 1.5), mean('Marble016'), [0.35, 0.27, 0.19], mean('red_sand', 1.35), mean('Marble012', 1.45), [0.8, 0.52, 0.2], mean('rocky_trail'), mean('rocky_trail'), mean('red_sand', 1.3)]
export const { cliff, sandstone, basalt, marble, paving, granite, limestone, jali, inlay, gold, land, ashlar } = MAT
