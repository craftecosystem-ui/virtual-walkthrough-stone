/** Draws every sheet of carving there is, one to a processor, so that all machines of a bake raise the stone by the same ones: npx tsx scripts/world/sheets.mjs */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { ALIKE, RELIEFS, TILE } from './pillar.mjs'
fs.mkdirSync(RELIEFS, { recursive: true })
const left = Object.keys(TILE).map(Number).filter((k) => !['png', 'u16'].every((e) => fs.existsSync(path.join(RELIEFS, `relief-${k}.${e}`)))), all = left.length, t0 = Date.now(), bad = []
const one = (k) => new Promise((done) => spawn(process.platform === 'win32' ? 'python' : 'python3', [path.join(import.meta.dirname, TILE[k][2] ?? 'relief.py'), RELIEFS, '1024', String(k)], { stdio: 'inherit', env: ALIKE }).on('close', (code) => { if (code) bad.push(k); done() }))
await Promise.all(Array.from({ length: Math.min(4, os.cpus().length) }, async () => { while (left.length) await one(left.shift()) }))
if (bad.length) { console.error(`sheets that could not be drawn: ${bad.join(', ')}`); process.exit(1) }
console.log(`${all} sheets in ${((Date.now() - t0) / 1000).toFixed(0)} s`)
