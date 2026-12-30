/**
 * The pictures of three works packed on the graphics chip (src/stone/engine/astc.ts), beside what they are today: memory, time, and how far they lie from one another, on the picture itself and as one sees the work from reading distance.
 *   npx tsx scripts/look/packed.mjs <out folder> [ids]          FILES=only, with `ktx` on the path: what the same pictures would weigh as files (UASTC)
 * <id>-<copy>-<light>.png: today, packed, and the difference eight times over; three places of each, three times as large. `raking`: the light comes from the side, along the surface, where the blocks of a normal picture show first.
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { buildSync } from 'esbuild'
import sharp from 'sharp'
import { PIECES } from '../../src/stone/world/collection.ts'
import * as P from '../../src/stone/world/plan.ts'
import { open, ROOT, stand } from './browser.mjs'
const [out = 'packed', ids = 'kouros,false-door,sekhmet'] = process.argv.slice(2), rest = (ms) => new Promise((k) => setTimeout(k, ms)), MB = (n) => (n / 1e6).toFixed(1); fs.mkdirSync(out, { recursive: true })
const has = (() => { try { execFileSync('ktx', ['--version']); return true } catch { return false } })()

/** The pictures inside a model, as they lie in the file. */
const inside = (f) => { const b = fs.readFileSync(f), n = b.readUInt32LE(12), j = JSON.parse(b.toString('utf8', 20, 20 + n)), bin = b.subarray(28 + n), of = (t) => { const q = j.textures[t.index]; return q.source ?? Object.values(q.extensions)[0].source }, l = new Map(); for (const m of j.materials ?? []) { const p = m.pbrMetallicRoughness ?? {}; if (p.baseColorTexture) l.set(of(p.baseColorTexture), 'colour'); if (m.normalTexture) l.set(of(m.normalTexture), 'normals'); if (p.metallicRoughnessTexture) l.set(of(p.metallicRoughnessTexture), 'roughness') } return { whole: b.length, l: [...l].map(([i, what]) => { const v = j.bufferViews[j.images[i].bufferView]; return { what, data: bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength) } }) } }
if (process.env.FILES && has) for (const id of ids.split(',')) for (const [copy, end] of [['near', '.glb'], ['whole', '.full.glb']]) { const { whole, l } = inside(path.join(ROOT, 'public', PIECES.find((p) => p.id === id).model + end)); let today = 0; const ways = { 'UASTC': [], 'UASTC, mild RDO': ['--uastc-rdo', '--uastc-rdo-l', '0.5'] }, sum = {}
  for (const { what, data } of l) { today += data.length; const png = path.join(os.tmpdir(), 'x.png'), ktx = path.join(os.tmpdir(), 'x.ktx2'); await sharp(data).removeAlpha().png({ compressionLevel: 1 }).toFile(png); for (const [w, a] of Object.entries(ways)) { const t = Date.now(); execFileSync('ktx', ['create', '--format', what === 'colour' ? 'R8G8B8_SRGB' : 'R8G8B8_UNORM', '--assign-tf', what === 'colour' ? 'srgb' : 'linear', '--generate-mipmap', '--encode', 'uastc', '--uastc-quality', '2', ...a, '--zstd', '19', png, ktx], { stdio: ['ignore', 'inherit', 'inherit'] }); sum[w] = (sum[w] ?? 0) + fs.statSync(ktx).size; console.log(`   ${what}, ${w}: ${MB(fs.statSync(ktx).size)} MB in ${((Date.now() - t) / 1000).toFixed(0)} s`) } }
  console.log(`${id}, ${copy}: the file ${MB(whole)} MB, of it pictures ${MB(today)}; ${Object.entries(sum).map(([w, n]) => `${w} ${MB(n)} (the file ${((whole - today + n) / whole).toFixed(1)} times as large)`).join('; ')}`) }

if (process.env.FILES) process.exit(0)
const { page, close } = await open('high', { helpers: true }); await page.setViewport({ width: 1500, height: 1000 })
page.on('console', (m) => { if (/pack|astc/i.test(m.text())) console.log('  page:', m.text().slice(0, 400)) })
await page.addScriptTag({ content: buildSync({ stdin: { contents: "import * as A from './src/stone/engine/astc.ts'; window.ASTC = A", resolveDir: ROOT, loader: 'ts' }, bundle: true, write: false, format: 'iife' }).outputFiles[0].text })
await page.evaluate(() => {
  const g = S.e.gl.getContext(), props = S.e.gl.properties, px = new Uint8Array(4)
  window.done = () => { g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px) } // waits for the chip
  const V = '#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}', F = '#version 300 es\nprecision highp float;uniform sampler2D a;uniform int l;uniform bool c;out vec4 o;void main(){vec3 v=texelFetch(a,ivec2(gl_FragCoord.xy),l).rgb;if(c)v=mix(v*12.92,1.055*pow(v,vec3(1./2.4))-.055,step(.0031308,v));o=vec4(v,1.);}'
  const p = g.createProgram(); for (const [k, s] of [[g.VERTEX_SHADER, V], [g.FRAGMENT_SHADER, F]]) { const x = g.createShader(k); g.shaderSource(x, s); g.compileShader(x); g.attachShader(p, x) } g.linkProgram(p)
  /** The dots of a level as the chip reads them. */
  window.dots = (t, w, h, l, curve) => { const to = g.createTexture(), f = g.createFramebuffer(), d = new Uint8Array(w * h * 4); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, to); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, w, h); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, to, 0); g.bindTexture(g.TEXTURE_2D, t); g.bindSampler(0, null); g.bindVertexArray(null); g.useProgram(p); g.uniform1i(g.getUniformLocation(p, 'a'), 0); g.uniform1i(g.getUniformLocation(p, 'l'), l); g.uniform1i(g.getUniformLocation(p, 'c'), curve ? 1 : 0); for (const k of [g.BLEND, g.DEPTH_TEST, g.CULL_FACE, g.SCISSOR_TEST]) g.disable(k); g.colorMask(true, true, true, true); g.viewport(0, 0, w, h); g.drawArrays(g.TRIANGLES, 0, 3); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, d); g.bindFramebuffer(g.FRAMEBUFFER, null); g.deleteFramebuffer(f); g.deleteTexture(to); return d }
  window.apart = (a, b) => { let s = 0, most = 0; const far = new Uint32Array(256); for (let i = 0; i < a.length; i++) if ((i & 3) !== 3) { const d = Math.abs(a[i] - b[i]); s += d * d; far[d]++; if (d > most) most = d } const n = (a.length / 4) * 3; let over = 0; for (let k = 9; k < 256; k++) over += far[k]; return { dB: +(10 * Math.log10((255 * 255) / Math.max(1e-9, s / n))).toFixed(1), most, 'over 8 of 255, in 100': +((100 * over) / n).toFixed(3) } }
  window.packWork = async (id, copy) => { const { e } = S, q = [...e.placed.values()].find((x) => x.piece.id === id), o = copy === 'near' ? q.near : q.full, told = []; if (!o) return 'it does not stand'; window.swaps = []
    if (!ASTC.packs(g)) return 'this chip does not read ASTC'
    const maps = new Map(); o.traverse((m) => { if (m.isMesh) for (const [u, what] of [['uMap', 'colour'], ['uNrm', 'normals'], ['uMR', 'roughness']]) { const t = m.material.uniforms[u]?.value; if (t) maps.set(t, what) } })
    for (const [t, what] of maps) { const h = props.get(t), was = h.__webglTexture; g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, was); const w = t.image.width || g.getTexLevelParameter?.(g.TEXTURE_2D, 0, g.TEXTURE_WIDTH) || S.size?.get(t)?.[0], H = t.image.height || S.size?.get(t)?.[1]; if (!w) { told.push({ what, why: 'its size is not known' }); continue }
      const ext = g.getExtension('EXT_texture_filter_anisotropic'), keep = [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER, g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T, ...(ext ? [ext.TEXTURE_MAX_ANISOTROPY_EXT] : [])].map((k) => [k, g.getTexParameter(g.TEXTURE_2D, k)]); done(); const t0 = performance.now(), now = await ASTC.pack(g, was, w, H, what === 'colour'); done(); const ms = performance.now() - t0; if (!now) { told.push({ what, why: 'not packed, fault ' + g.getError() }); continue }
      g.bindTexture(g.TEXTURE_2D, now); for (const [k, v] of keep) (k === ext?.TEXTURE_MAX_ANISOTROPY_EXT ? g.texParameterf : g.texParameteri).call(g, g.TEXTURE_2D, k, v)
      const levels = [0, 1, 3].map((l) => { const a = Math.max(1, w >> l), b = Math.max(1, H >> l), c = what === 'colour'; return { level: l, ...apart(dots(was, a, b, l, c), dots(now, a, b, l, c)) } }); told.push({ what, size: `${w}x${H}`, 'MB now': +((w * H * 16) / 3e6).toFixed(1), 'MB packed': +((w * H * 4) / 3e6).toFixed(1), 'packed in ms': Math.round(ms), levels }); swaps.push([h, was, now]) }
    e.gl.resetState(); return told }
  window.use = (k) => { for (const [h, was, now] of swaps) h.__webglTexture = k ? now : was; S.e.gl.resetState() }
  window.shot = () => { S.e.u.uTime.value = 50; S.e.frame(0); return S.e.canvas.toDataURL('image/png') }
  // every picture sets the lamp anew, so the lamp itself is told to be stronger; what comes from all sides is dimmed, or it would hide the blocks
  window.rake = (id, on) => { const q = S.e.placed.get(id), u = q.uniforms, V = u.uKey.value.constructor; if (on) { window.kept = [u.uKeyDir.value.clone(), u.uProbe.value.map((p) => p.clone())]; const m = S.e.camera.matrixWorld.elements; u.uKeyDir.value.set(m[0], m[1], m[2]).addScaledVector(new V(m[8], m[9], m[10]), 0.22).normalize(); for (const p of u.uProbe.value) p.multiplyScalar(0.12); u.uKey.value.multiplyScalar = function (k) { return V.prototype.multiplyScalar.call(this, k * 5) } } else { u.uKeyDir.value.copy(kept[0]); u.uProbe.value.forEach((p, i) => p.copy(kept[1][i])); delete u.uKey.value.multiplyScalar } }
})
const buf = (u) => Buffer.from(u.split(',')[1], 'base64')
const pairs = async (name, a, b) => { const { width: W, height: H } = await sharp(a).metadata(), s = 170, k = 3, raw = (x) => sharp(x).removeAlpha().raw().toBuffer(), [p, q] = [await raw(a), await raw(b)]; let n = 0, most = 0, sum = 0, over = 0; const d = Buffer.alloc(p.length); for (let i = 0; i < p.length; i++) { const e = Math.abs(p[i] - q[i]); d[i] = Math.min(255, e * 8); sum += e; if (e > most) most = e; if (e > 4) over++; if (e) n++ }
  const diff = await sharp(d, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer(), l = []; for (const [i, [x, y]] of [[0.5, 0.34], [0.42, 0.52], [0.56, 0.68]].entries()) for (const [j, f] of [a, b, diff].entries()) l.push({ input: await sharp(f).extract({ left: Math.round(W * x - s / 2), top: Math.round(H * y - s / 2), width: s, height: s }).resize(s * k, s * k, { kernel: 'nearest' }).png().toBuffer(), left: j * (s * k + 6), top: i * (s * k + 6) })
  await sharp({ create: { width: 3 * (s * k + 6), height: 3 * (s * k + 6), channels: 3, background: '#fff' } }).composite(l).png().toFile(path.join(out, `${name}.png`)); await sharp(b).toFile(path.join(out, `${name}-seen.png`)); console.log(`   ${name}${n ? '' : ' (NOT ONE DOT APART: was the packed picture drawn at all?)'}: of 255 ${(sum / p.length).toFixed(3)} apart in the middle, ${most} at most, more than 4 in ${((100 * over) / p.length).toFixed(3)} of 100`) }
try {
  for (const id of ids.split(',')) {
    const p = PIECES.find((q) => q.id === id), s = P.SLOTS.find((q) => q.id === p.slot), a = (s.yaw * Math.PI) / 180, r = await page.evaluate((id) => [...S.e.placed.values()].find((x) => x.piece.id === id)?.radius ?? 0.5, id), d = r + 1.1, y = s.y + p.height * 0.62, at = [s.x + Math.sin(a) * d, y, s.z - Math.cos(a) * d], to = [s.x, y, s.z]
    await page.evaluate(() => { S.size = S.size ?? new Map(); if (!S.sized) { S.sized = true; const f = S.e.gl.initTexture.bind(S.e.gl); S.e.gl.initTexture = (t) => { if (t.image?.width) S.size.set(t, [t.image.width, t.image.height]); const t0 = performance.now(); f(t); (S.took ??= []).push([t.image?.width, Math.round(performance.now() - t0)]) } } })
    await stand(page, 'day', at, to); for (let k = 0; k < 80; k++) { if (await page.evaluate((id) => { S.e.stream(); return !!S.e.placed.get(id)?.full }, id)) break; await rest(500) } await stand(page, 'day', at, to)
    for (const copy of ['near', 'whole']) {
      await page.evaluate((id, near) => { const q = S.e.placed.get(id); if (near) { window.put = q.full; q.full = null; put.visible = false } else q.full = put; /* each picture takes the finest that is there */ S.e.streamFull = () => {}; S.e.stream = () => {} }, id, copy === 'near')
      const told = await page.evaluate((id, c) => packWork(id, c), id, copy); console.log(`${id}, ${copy}:`); for (const t of Array.isArray(told) ? told : [told]) console.log('  ', JSON.stringify(t)); if (!Array.isArray(told)) continue
      for (const light of ['day', 'raking']) { if (light === 'raking') await page.evaluate((id) => rake(id, true), id); await page.evaluate(() => use(0)); const one = buf(await page.evaluate(() => shot())), again = buf(await page.evaluate(() => shot())); await page.evaluate(() => use(1)); const two = buf(await page.evaluate(() => shot())); if (!one.equals(again)) console.log('   (two pictures of today already differ)'); await pairs(`${id}-${copy}-${light}`, one, two); await page.evaluate(() => use(0)); if (light === 'raking') await page.evaluate((id) => rake(id, false), id) }
      await page.evaluate(() => { const g = S.e.gl.getContext(); for (const [, , now] of swaps) g.deleteTexture(now) }) }
    await page.evaluate(() => { delete S.e.streamFull; delete S.e.stream })
  }
  console.log('handing over a picture as today, [dots across, ms]:', JSON.stringify(await page.evaluate(() => S.took.filter((q) => q[0] >= 1024).slice(-14))))
} finally { await close() }
