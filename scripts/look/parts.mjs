/**
 * What a picture of the stone is made of: its light, its colour, its mirror and the light's own parts one by one, each as a picture. Says whether a fault lies in the stored light or in the shader.
 *   npx tsx scripts/look/parts.mjs <out folder> <x,y,z,x,y,z:hour> …
 */
import fs from 'node:fs'
import { jpeg, open, stand } from './browser.mjs'
const [out = 'out', ...want] = process.argv.slice(2), { page, close } = await open('high'); fs.mkdirSync(out, { recursive: true })
const PARTS = { all: '', light: 'E*A0', colour: 'A*2.', mirror: 'sp*A0', sky: 'vec3(L2.x)*8.', bounce: 'T*bsky*20.', near: 'vec3(pAO)', lean: 'vec3(.5)+lean.xyz*.25', across: 'gT*.5+.5', faces: 'gN*.5+.5', lamps: 'vec3(pL.w)*4.' }
try { for (const w of want) { const [v, hour] = w.split(':'), n = v.split(',').map(Number); await stand(page, hour, n.slice(0, 3), n.slice(3))
    for (const [k, x] of Object.entries(PARTS)) { const url = await page.evaluate((x) => { const { e } = S; e.scene.traverse((o) => { for (const m of [o.material].flat()) if (m?.fragmentShader?.includes('o=vec4(clamp(haze(col+sp,vW')) { m.was ??= m.fragmentShader; m.fragmentShader = x ? m.was.replace('o=vec4(clamp(haze(col+sp,vW', `col=${x.replace('A0', '.2')};sp=vec3(0.);o=vec4(clamp(haze(col+sp,vW`) : m.was; m.needsUpdate = true } }); for (let i = 0; i < 6; i++) e.frame(0); return e.canvas.toDataURL('image/jpeg', 0.9) }, x); fs.writeFileSync(`${out}/${v}-${k}.jpg`, jpeg(url)) } } } finally { await close() }
