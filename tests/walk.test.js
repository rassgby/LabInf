import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from '../src/walk.js';
test('on ne traverse ni murs ni meubles, et on peut circuler', () => {
  for (let x = -6; x <= 6; x += 0.13) for (let z = -8; z <= 2; z += 0.13) {
    const p = resolve({ x, z }); assert.ok(Math.abs(p.x) < 4 && p.z > -6.2 && p.z < 0.4, `${x},${z}`);
    assert.ok(!(p.x > -1.3 && p.x < 1.3 && p.z > -0.5), `établi ${x},${z}`);
    for (const [a, b] of [[-1.9, -3.1], [1.9, -3.1], [-1.9, -5], [1.9, -5]]) assert.ok(!(Math.abs(p.x - a) < 1.1 && Math.abs(p.z - b) < 0.425), `poste ${x},${z}`);
  }
  assert.deepEqual(resolve({ x: 0, z: -3 }), { x: 0, z: -3 });
});
