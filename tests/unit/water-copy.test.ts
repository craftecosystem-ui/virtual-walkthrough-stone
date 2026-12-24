import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import { grown, spread } from '../../src/stone/engine/water'

const sheet = () => { const g = new THREE.PlaneGeometry(6, 6); g.rotateX(-Math.PI / 2); return g }
const eye = (x: number, y: number, z: number, at: [number, number, number]) => { const c = new THREE.PerspectiveCamera(60, 1.6, 0.05, 500); c.position.set(x, y, z); c.lookAt(...at); c.updateMatrixWorld(); return c }

test('the part of the picture copied for a sheet of water holds every point it covers, and as far beyond as a wave can bend the look', () => {
  const g = sheet(), M = new THREE.Matrix4(), W = 1600, H = 1000
  for (const c of [eye(0, 1.7, 9, [0, 0, 0]), eye(7, 3, 5, [1, 0, -1]), eye(-20, 6, 12, [0, 0, 0])]) {
    const s = spread(g, M, c, W, H)!, b = grown(s, W, H); assert.ok(s)
    for (let i = 0; i <= 20; i++) for (let k = 0; k <= 20; k++) {
      const p = new THREE.Vector3(-3 + i * 0.3, 0, -3 + k * 0.3), me = -p.clone().applyMatrix4(c.matrixWorldInverse).z, q = p.project(c), x = (q.x / 2 + 0.5) * W, y = (q.y / 2 + 0.5) * H; if (x < 0 || y < 0 || x > W || y > H) continue
      assert.ok(x >= s.b[0] && x <= s.b[2] && y >= s.b[1] && y <= s.b[3])
      for (let a = 0; a < 6.3; a += 0.4) { const lean = 2.2 / Math.hypot(1, 2.2), k2 = (2.5 * 0.055) / (1 + me * 0.12), u = Math.min(W * 0.998, Math.max(W * 0.002, x + Math.cos(a) * lean * k2 * W)), v = Math.min(H * 0.998, Math.max(H * 0.002, y + Math.sin(a) * lean * k2 * 1.4 * H)); assert.ok(u >= b[0] && u <= b[2] && v >= b[1] && v <= b[3]) }
    }
  }
})
test('water that reaches past the eye asks for the whole picture, water behind it for none', () => {
  const g = sheet(), M = new THREE.Matrix4()
  assert.equal(spread(g, M, eye(0, 1.7, 0, [0, 1, -5]), 100, 100), null); assert.deepEqual(spread(g, M, eye(0, 1.7, 9, [0, 1.7, 20]), 100, 100)!.b, [0, 0, 0, 0])
})
