/**
 * How many times does each point of the stone read a picture, and which? The programs count for themselves while they run, so a branch not taken counts for nothing.
 *   npx tsx scripts/look/reads.mjs <file> <tier> <room:degrees,...>
 * Beside the mean over all points of stone: the mean of the greatest in every 8 x 8 points, for a chip lights such a group together and waits for its slowest point.
 */
import fs from 'node:fs'
import pp from 'puppeteer-core'
import * as P from '../../src/stone/world/plan.ts'
import { open } from './browser.mjs'
const KINDS = ['rock, colour', 'rock, relief', 'grain', 'light sheets', 'carving', 'sun shadows', 'rain', 'room in the gloss', 'sky', 'others', '-', 'stone']
const [file, tier, views] = process.argv.slice(2), launch = pp.launch.bind(pp)
const hook = () => {
  const of = (fn, s) => (s === 'uRock' ? (fn === 'textureGrad' || fn === 'texture' ? 0 : 2) : s === 'uRockN' ? 1 : s === 'uLit' ? 3 : s === 'uCut' || s === 'uPanel' ? 4 : ['uMapD', 'uMapG', 'm'].includes(s) ? 5 : s === 'uMapR' || s === 'uRained' ? 6 : s === 'uCube' ? 7 : s === 'uSkyT' ? 8 : 9)
  const counted = (s) => { const re = /\b(textureGrad|textureLod|textureProj|texelFetch|texture)\s*\(\s*(\w+)/g; let out = '', at = 0, m; while ((m = re.exec(s))) { let k = m.index + m[1].length, d = 0; for (; k < s.length; k++) { if (s[k] === '(') d++; else if (s[k] === ')' && --d === 0) break } out += s.slice(at, m.index) + `(nT[${of(m[1], m[2])}]+=1.,` + m[1] + counted(s.slice(m.index + m[1].length, k)) + '))'; at = k + 1; re.lastIndex = at } return out + s.slice(at) }
  const was = WebGL2RenderingContext.prototype.shaderSource, link = WebGL2RenderingContext.prototype.linkProgram; window.programs = new Set(); window.strange = []
  WebGL2RenderingContext.prototype.linkProgram = function (p) { window.programs.add(p); return link.call(this, p) }
  WebGL2RenderingContext.prototype.shaderSource = function (sh, src) {
    if (this.getShaderParameter(sh, this.SHADER_TYPE) === this.FRAGMENT_SHADER && this instanceof WebGL2RenderingContext) { const outs = [...src.matchAll(/^.*?\bout\s+(?:highp\s+|mediump\s+)?vec4\s+(\w+)\s*;/gm)], main = /\bvoid\s+main\s*\(\s*(?:void)?\s*\)/
      const o = src.match(/(?:^|;|\n)\s*(?:layout\s*\([^)]*\)\s*)?out\s+(?:highp\s+|mediump\s+)?vec4\s+(\w+)\s*;/)
      if (o && outs.length === 1 && main.test(src)) { const stone = src.includes('uRockN') && src.includes('flat in int vM'), i = src.indexOf('void ') , body = stone ? counted(src) : src, j = body.match(main).index
        // told apart by the number the page sets: nought is the picture as ever
        const pre = body.slice(0, j), at = pre.search(/^(?!#|precision|\s*$|\/\/)/m), first = at < 0 ? j : at, head = 'uniform highp int uPick;' + (stone ? 'highp float nT[10]=float[10](0.,0.,0.,0.,0.,0.,0.,0.,0.,0.);' : '') + '\n'
        src = pre.slice(0, first) + head + pre.slice(first) + body.slice(j).replace(main, 'void main_()') + `\nvoid main(){main_();if(uPick>0)${o[1]}=${stone ? 'uPick==1?vec4(nT[0],nT[1],nT[2],nT[3]):uPick==2?vec4(nT[4],nT[5],nT[6],nT[7]):vec4(nT[8],nT[9],0.,1.)' : 'vec4(0.)'};}\n` } else if (src.includes('uRockN')) window.strange.push(src.slice(0, 200)) }
    return was.call(this, sh, src) }
}
pp.launch = async (o) => { const b = await launch({ ...o, protocolTimeout: 3600000, args: [...(o.args ?? []), ...(process.env.SOFT ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] : [])] }), page = b.newPage.bind(b); b.newPage = async (...a) => { const p = await page(...a); await p.evaluateOnNewDocument(hook); p.on('console', (m) => { if (/ERROR|shader|Shader/.test(m.text())) console.log('  said: ' + m.text().slice(0, 500)) }); return p }; return b }
const { page, close } = await open(tier), all = {}
try {
  for (const v of views.split(',')) {
    const [id, deg = '0'] = v.split(':'), z = P.ZONES.find((q) => q.id === id), [x, w] = z.arrive, y = (z.floor ?? 0) + 1.65, a = (Number(deg) * Math.PI) / 180
    const r = await page.evaluate(async (pos, look) => {
      const { e, set } = window.S, G = e.gl.getContext(); await e.kindle?.(); e.fit(0.12); set({ rain: false }); e.setHour('day'); e.mix = 0.999; e.frame(0.1); e.visitor.update = () => {}; e.film.playing = false; e.film.update = () => {}; e.camera.position.set(...pos); e.camera.up.set(0, 1, 0); e.camera.lookAt(...look); e.camera.updateMatrixWorld()
      const t0 = performance.now(); for (let k = 0; k < 6000 && performance.now() - t0 < 600000; k++) { e.stream(); e.frame(0); await new Promise((q) => setTimeout(q, 12)); if (k > 25 && !e.busy && !e.cubeJobs.length && !e.lacking?.(window.S.get().zone)) break }
      e.fit(1); e.frame(0); const W = e.post.scene.width, H = e.post.scene.height, px = [], half = (h) => { const s = h & 0x8000 ? -1 : 1, x = (h >> 10) & 31, m = h & 1023; return s * (x ? 2 ** (x - 15) * (1 + m / 1024) : (2 ** -14 * m) / 1024) }
      const pick = (n) => { const now = G.getParameter(G.CURRENT_PROGRAM); for (const p of window.programs) { const l = G.getUniformLocation(p, 'uPick'); if (l) { G.useProgram(p); G.uniform1i(l, n) } } G.useProgram(now) }
      const type = e.post.scene.texture.type; for (let n = 1; n < 4; n++) { pick(n); e.frame(0); const b = type === 1015 ? new Float32Array(W * H * 4) : new Uint16Array(W * H * 4); e.gl.readRenderTargetPixels(e.post.scene, 0, 0, W, H, b); px.push(b) } pick(0)
      const at = (k, i) => { const v = px[k >> 2][i * 4 + (k & 3)]; return type === 1015 ? v : half(v) }, sum = Array(12).fill(0), some = Array(12).fill(0), worst = Array(12).fill(0); let n = 0, tiles = 0
      for (let j = 0; j < H; j += 8) for (let i = 0; i < W; i += 8) { const top = Array(12).fill(0); let m = 0; for (let b = j; b < Math.min(H, j + 8); b++) for (let a = i; a < Math.min(W, i + 8); a++) { const q = b * W + a; if (at(11, q) < 0.99) continue; n++; m++; for (let k = 0; k < 12; k++) { const v = at(k, q); sum[k] += v; if (v > 0.01) some[k]++; if (v > top[k]) top[k] = v } } if (m) { tiles += m; for (let k = 0; k < 12; k++) worst[k] += top[k] * m } }
      return { share: n / (W * H), type, mean: sum.map((v) => v / n), some: some.map((v) => v / n), worst: worst.map((v) => v / tiles), strange: window.strange, busy: !!e.busy }
    }, [x, y, w], [x + Math.sin(a) * 10, y, w - Math.cos(a) * 10])
    all[v] = r; const add = (l) => l.slice(0, 10).reduce((n, q) => n + q, 0).toFixed(1)
    console.log(`\n${tier} ${v}: stone on ${(r.share * 100).toFixed(0)} % of the points; ${add(r.mean)} reads a point, ${add(r.worst)} where every 8 x 8 wait for their slowest${r.busy ? '; STILL LOADING' : ''}${r.strange.length ? `; ${r.strange.length} programs not counted` : ''}`)
    KINDS.forEach((k, i) => { if (i < 10 && (r.mean[i] || r.worst[i])) console.log(`  ${k.padEnd(18)} ${r.mean[i].toFixed(2).padStart(6)} a point; by 8 x 8 ${r.worst[i].toFixed(2).padStart(6)}; ${(r.some[i] * 100).toFixed(0).padStart(3)} % of points read it`) })
  }
} finally { fs.writeFileSync(file, JSON.stringify(all)); await close() }
process.exit(process.exitCode ?? 0)
