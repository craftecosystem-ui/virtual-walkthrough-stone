/** Are the edges of things really smoothed on this machine? Draws one slanted edge the way the museum's picture is drawn and counts the half-covered pixels. node scripts/look/edges.mjs */
import esbuild from 'esbuild'
import pp from 'puppeteer-core'
const win = process.platform === 'win32', code = `import * as THREE from 'three'
const gl = new THREE.WebGLRenderer({ antialias: false }), g = gl.getContext(), out = [['max samples', gl.capabilities.maxSamples, 'multisampled_render_to_texture', !!g.getExtension('WEBGL_multisampled_render_to_texture')].join(' ')]; gl.setSize(64, 64)
const x = g.getExtension('WEBGL_debug_renderer_info'); out.push(g.getParameter(x.UNMASKED_RENDERER_WEBGL))
for (const samples of [0, 2, 4]) for (const depth of [false, true]) for (const both of [true, false]) {
  const rt = new THREE.WebGLRenderTarget(64, 64, { type: THREE.HalfFloatType, samples, depthBuffer: true, resolveDepthBuffer: both, ...(depth ? { depthTexture: new THREE.DepthTexture(64, 64, THREE.UnsignedIntType) } : {}) })
  const s = new THREE.Scene(), m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ color: 0xffffff })); m.rotation.z = 0.3; s.add(m); const c = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1)
  gl.setRenderTarget(rt); gl.setClearColor(0, 1); gl.clear(); gl.render(s, c); const px = new Uint16Array(64 * 64 * 4); gl.readRenderTargetPixels(rt, 0, 0, 64, 64, px); let half = 0; for (let i = 0; i < px.length; i += 4) { const v = THREE.DataUtils.fromHalfFloat(px[i]); if (v > 0.05 && v < 0.95) half++ }
  out.push(['samples', samples, 'depth texture', depth, 'depth resolved', both, 'half-covered', half, 'error', g.getError()].join(' '))
}
window.done = out`
const js = (await esbuild.build({ stdin: { contents: code, resolveDir: process.cwd() }, bundle: true, write: false, format: 'iife' })).outputFiles[0].text
const b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? (win ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome'), headless: true, args: [...(win ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--ignore-gpu-blocklist'] })
try { const p = await b.newPage(); p.on('pageerror', (e) => console.log(e.message)); await p.addScriptTag({ content: js }); console.log((await p.evaluate(() => window.done)).join('\n')) } finally { await b.close() }
