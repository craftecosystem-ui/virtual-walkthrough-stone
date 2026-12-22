/** Lists which sculptures have a full-detail file and how heavy it is, so the engine never asks for one that is missing. */
import fs from 'node:fs'
import path from 'node:path'
const dir = path.join(import.meta.dirname, '../../public/pieces')
const out = Object.fromEntries(fs.readdirSync(dir).filter((f) => f.endsWith('.full.glb')).sort().map((f) => [f.slice(0, -9), fs.statSync(path.join(dir, f)).size]))
fs.writeFileSync(path.join(dir, 'full.json'), JSON.stringify(out)); console.log(Object.keys(out).length, 'full-detail files,', (Object.values(out).reduce((a, b) => a + b, 0) / 1048576).toFixed(0), 'MB')
