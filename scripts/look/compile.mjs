/**
 * How long each shader takes to compile on this machine. On Windows this is most of the wait before Enter: a function that is
 * written into many branches is compiled once for each of them, so measure after touching STONE_FS.
 *   node scripts/look/compile.mjs
 */
import { open } from './browser.mjs'
const { page, close } = await open('none')
try {
  await page.waitForFunction('window.SHADERS')
  for (const n of ['STONE', 'PIECE', 'PROP', 'SKY', 'WATER', 'FALL', 'MIST', 'SHAFT']) for (const high of n === 'STONE' ? [false, true] : [false]) {
    const r = await page.evaluate((n, high) => {
      const g = (window.G ??= document.createElement('canvas').getContext('webgl2')), S = window.SHADERS, P = g.createProgram(), t = performance.now()
      for (const [type, src] of [[g.VERTEX_SHADER, S[n + '_VS']], [g.FRAGMENT_SHADER, S[n + '_FS']]]) { const s = g.createShader(type); g.shaderSource(s, '#version 300 es\n' + (high ? src.replace('#define LITE 1', '#define LITE 0') : src)); g.compileShader(s); g.attachShader(P, s) }
      g.linkProgram(P); return g.getProgramParameter(P, g.LINK_STATUS) ? Math.round(performance.now() - t) + ' ms' : 'FAILED ' + g.getProgramInfoLog(P)
    }, n, high)
    console.log((n + (high ? ' (high)' : '')).padEnd(14), r)
  }
} finally { await close() }
