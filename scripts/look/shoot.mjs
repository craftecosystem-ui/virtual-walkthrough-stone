/**
 * Pictures of the museum from fixed places, with the graphics time of each. For looking at a change before believing it.
 *   node scripts/look/shoot.mjs <out folder> [name,name] [--tier high] [--photograph]
 * --photograph also takes the ray-traced photograph of each view. Places are in places.json: [name, hour, [eye], [look at]].
 */
import fs from 'node:fs'
import path from 'node:path'
import { jpeg, open, stand } from './browser.mjs'
const args = process.argv.slice(2), at = args.indexOf('--tier'), tier = at >= 0 ? args.splice(at, 2)[1] : 'medium', photo = args.includes('--photograph'), [out, only] = args.filter((a) => !a.startsWith('--'))
if (!out) throw new Error('Name a folder for the pictures')
const names = only?.split(','), all = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'places.json'), 'utf8')).filter(([n]) => !names || names.includes(n))
fs.mkdirSync(out, { recursive: true }); const { page, close } = await open(tier)
try {
  for (const [name, hour, eye, look] of all) {
    fs.writeFileSync(path.join(out, name + '.jpg'), jpeg(await stand(page, hour, eye, look)))
    const s = await page.evaluate(() => { const { e } = window.S, g = e.gl.getContext(), b = new Uint8Array(4), s = { ...e.stats }, t = performance.now(); for (let k = 0; k < 8; k++) { e.frame(0.016); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b) } return { calls: s.calls, triangles: s.triangles, frameMs: +((performance.now() - t) / 8).toFixed(1) } })
    console.log(name.padEnd(10), JSON.stringify(s))
    if (photo) { const r = await page.evaluate(async () => { const { e } = window.S, t = performance.now(), b = await e.photograph({ type: 'image/jpeg' }); return { url: await new Promise((k) => { const f = new FileReader(); f.onload = () => k(f.result); f.readAsDataURL(b) }), s: Math.round((performance.now() - t) / 100) / 10 } }); fs.writeFileSync(path.join(out, name + '-photograph.jpg'), jpeg(r.url)); console.log(name.padEnd(10), 'photograph', r.s, 's') }
  }
} finally { await close() }
