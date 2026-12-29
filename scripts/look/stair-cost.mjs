/**
 * What the Descent's own stone costs, taken apart in one page: its two rules for stairs, the soft edge of the darker tone, its light picture and its whole shading, each with smoothed edges and
 * without. By turns with the stone as it is, so that two machines or two hours are never compared. Milliseconds count on a real graphics chip only; how many points a rule touches counts anywhere.
 *   npx tsx scripts/look/stair-cost.mjs <tier> <x/y/z/x/y/z:hour,…> [turns; 0 = count points only]       SIZE=1920x1080
 */
import { open, stand } from './browser.mjs'
const [tier = 'low', some = '0/2.2/-122.6/0/-9/-160:day,-31.6/2.4/-154/0/-9/-154:day', turns = '15'] = process.argv.slice(2), { page, close } = await open(tier), [width, height] = (process.env.SIZE ?? '1920x1080').split('x').map(Number)
await page.setViewport({ width, height })
try {
  await page.evaluate(() => {
    const { e } = S, g = e.gl.getContext(), one = new Uint8Array(4), made = new Map(), must = (f, a, b) => { const r = f.replace(a, b); if (r === f) throw new Error(`the shader has no ${a}`); return r }
    const stone = () => { const l = []; for (const c of e.chunks) if (c.zone === 'stepwell') c.mesh.traverse((m) => { if (m.isMesh && m.material.fragmentShader?.includes('Rock R;') && m.material.colorWrite) l.push(m) }); return l }
    const SOFT = '*smoothstep(.7,.5,gN.y)*smoothstep(-.97,-.87,gN.y)', TILT = 'gN.y<.7&&gN.y>-.97&&vW.y<-.02', FACES = `if(AT(16)&&IS(6)&&${TILT}`, TREADS = 'if(AT(16)&&(IS(6)||IS(2))&&gN.y>.7&&vW.y<-.1'
    const HOW = { 'as it is': (f) => f, 'the tone cut off hard, as before': (f) => must(must(f, SOFT, ''), TILT, 'abs(gN.y)<.6&&vW.y<-.02'), 'no darker tone': (f) => must(f, FACES, `if(false&&${TILT}`), 'no paler treads': (f) => must(f, TREADS, 'if(false'),
      'neither': (f) => must(must(f, FACES, `if(false&&${TILT}`), TREADS, 'if(false'), 'light from one point of its picture': (f) => must(f, /texture\(uLit,vec3\(vLit,/g, 'texture(uLit,vec3(vec2(.5),'), 'in one colour': (f) => { const at = f.indexOf('{', f.lastIndexOf('void main(')) + 1; return f.slice(0, at) + 'o=vec4(.1,.06,.04,1.);if(gl_FragCoord.x>-1.)return;' + f.slice(at) } }
    const dress = (n) => { for (const m of stone()) { m.userData.plain ??= m.material; const from = m.userData.plain, id = n + from.uuid; let x = made.get(id); if (!x) { x = from.clone(); x.uniforms = from.uniforms; x.fragmentShader = HOW[n](from.fragmentShader); made.set(id, x) } m.material = x } }
    const smooth = e.post.scene.samples, edges = (n) => { const t = e.post.scene; if (t.samples !== n) { t.samples = n; t.dispose() } }
    const frame = () => { e.mirrored = null; e.frame(0) }, done = () => { g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, one) }
    const time = () => { frame(); done(); const t = []; for (let k = 0; k < 5; k++) { const a = performance.now(); frame(); done(); t.push(performance.now() - a) } return t.sort((a, b) => a - b)[2] }
    const take = () => { frame(); frame(); const X = g.drawingBufferWidth, Y = g.drawingBufferHeight, p = new Uint8Array(X * Y * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, X, Y, g.RGBA, g.UNSIGNED_BYTE, p); return p }
    const q = (l, k) => +[...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * k))].toFixed(2), differs = (p, o) => { let n = 0; for (let i = 0; i < p.length; i += 4) if (Math.max(Math.abs(p[i] - o[i]), Math.abs(p[i + 1] - o[i + 1]), Math.abs(p[i + 2] - o[i + 2])) > 1) n++; return +((400 * n) / p.length).toFixed(2) }
    window.go = async (turns) => { e.film.playing = false; const names = Object.keys(HOW), out = {}; dress('as it is'); const was = take()
      for (const n of names) { dress(n); out[n] = { points: differs(take(), was), on: [], off: [] } }
      const list = names.flatMap((n) => [[n, 'on', smooth], [n, 'off', 0]])
      for (let r = 0; r < turns; r++) for (const [n, k, s] of r & 1 ? [...list].reverse() : list) { dress(n); edges(s); out[n][k].push(time()); await new Promise((w) => setTimeout(w)) }
      dress('as it is'); edges(smooth); frame(); return { meshes: stone().length, smooth, of: Object.fromEntries(names.map((n) => [n, { points: out[n].points, ...(turns ? { on: [0.25, 0.5, 0.75].map((k) => q(out[n].on, k)), off: [0.25, 0.5, 0.75].map((k) => q(out[n].off, k)) } : {}) }])) } }
  })
  for (const w of some.split(',')) { const [v, hour = 'day'] = w.split(':'), n = v.split('/').map(Number); await stand(page, hour, n.slice(0, 3), n.slice(3)); const r = await page.evaluate((t) => go(t), Number(turns)); if (!r.meshes) throw new Error('no stone of the Descent in this view')
    console.log(`STAIRS ${tier} ${w}, ${width}x${height}, edges ${r.smooth} times, ${r.meshes} parts`); for (const [k, o] of Object.entries(r.of)) console.log(`STAIRS    ${k.padEnd(38)} ${o.on ? `${o.on.join(' / ')} ms; edges not smoothed ${o.off.join(' / ')} ms; ` : ''}changes ${o.points} % of the points`) }
} finally { await close() }
