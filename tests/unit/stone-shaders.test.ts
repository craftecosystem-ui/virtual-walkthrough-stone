import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { moon } from '../../src/stone/engine/moon'
import { Rain, rainUniforms } from '../../src/stone/engine/rain'
import * as S from '../../src/stone/engine/shaders'
import { Storm } from '../../src/stone/engine/storm'

/** What GLSL itself brings along, as far as it is used here, and words that stand before a bracket without being a function. */
const OWN = new Set(`if for while return switch else defined layout
float int uint bool vec2 vec3 vec4 ivec2 ivec3 ivec4 uvec2 uvec3 uvec4 bvec2 bvec3 bvec4 mat2 mat3 mat4
radians degrees sin cos tan asin acos atan sinh cosh tanh pow exp log exp2 log2 sqrt inversesqrt abs sign floor trunc round ceil fract mod modf min max clamp mix step smoothstep isnan isinf
floatBitsToInt floatBitsToUint intBitsToFloat uintBitsToFloat packHalf2x16 unpackHalf2x16 length distance dot cross normalize faceforward reflect refract matrixCompMult outerProduct transpose determinant inverse
lessThan lessThanEqual greaterThan greaterThanEqual equal notEqual any all not textureSize texture textureProj textureLod textureOffset texelFetch texelFetchOffset textureGrad dFdx dFdy fwidth`.split(/\s+/))

/** The functions a program calls before, or without ever, saying what they are. */
function missing(glsl: string) {
  const src = glsl.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' '), first = new Map<string, number>(), says = (n: string, at: number) => first.set(n, Math.min(at, first.get(n) ?? Infinity))
  for (const m of src.matchAll(/#define\s+(\w+)\(/g)) says(m[1], m.index)
  for (const m of src.matchAll(/(?:^|[;}\s])(?!return\b|else\b)([A-Za-z]\w*)\s+([A-Za-z_]\w*)\s*\([^()]*\)\s*[{;]/g)) if (/^(void|float|u?int|bool|[iub]?vec[234]|mat[234]|[A-Z]\w*)$/.test(m[1])) says(m[2], m.index)
  for (const m of src.matchAll(/struct\s+(\w+)/g)) says(m[1], m.index)
  return [...new Set([...src.matchAll(/(?<![.\w])([A-Za-z_]\w*)\s*\(/g)].filter((m) => !OWN.has(m[1]) && !((first.get(m[1]) ?? Infinity) <= m.index)).map((m) => m[1]))]
}

test('the check itself sees a function that is missing, and one that comes too late', () => {
  assert.deepEqual(missing('void main(){float a=fbm(vec2(0.));}'), ['fbm'])
  assert.deepEqual(missing('void main(){float a=late(1.);}\nfloat late(float x){return x;}'), ['late'])
  assert.deepEqual(missing('float soon(float x){return sin(x);}\nvoid main(){float a=soon(1.);}'), [])
})

test('no program calls a function it does not hold', () => {
  const all: Record<string, string> = { 'the sky with its moon': moon().fs }
  for (const [name, s] of Object.entries(S)) if (typeof s === 'string' && s.includes('void main(')) all[name] = s
  const raw = (vs: string, fs: string) => { const n = Object.keys(all).length; all[`weather ${n}, vertex`] = vs; all[`weather ${n}, fragment`] = fs; return new THREE.RawShaderMaterial({ vertexShader: vs, fragmentShader: fs }) }
  const scene = new THREE.Scene(), u = { ...rainUniforms(), uTime: { value: 0 } }; new Rain(scene, u, raw as never, 'low'); new Storm(scene, u, raw as never)
  assert.ok(Object.keys(all).length > 25, 'the programs were found')
  assert.deepEqual(Object.entries(all).map(([n, s]) => [n, missing(s)] as const).filter(([, m]) => m.length), [])
})
