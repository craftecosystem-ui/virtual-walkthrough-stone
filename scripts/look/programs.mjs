/**
 * The shaders that did not compile, with the graphics chip's own words. The built site does not ask (three's checkShaderErrors is off there, it
 * would make the page wait), so what they should draw is simply missing: whoever looks at a build has to ask. Run in the page once it has drawn.
 */
export const brokenPrograms = (p) => p.evaluate(() => {
  const { gl: r } = window.__museum.engine, gl = r.getContext(), bad = []; let n = 0
  for (const q of r.info.programs) { n++; if (gl.getProgramParameter(q.program, gl.LINK_STATUS)) continue
    const say = (s) => (s && !gl.getShaderParameter(s, gl.COMPILE_STATUS) ? gl.getShaderInfoLog(s) : ''); bad.push(`${q.name}: ${say(q.vertexShader) || say(q.fragmentShader) || gl.getProgramInfoLog(q.program) || 'not linked'}`.replace(/\s+/g, ' ').slice(0, 240)) }
  return { n, bad }
})
