import test from 'node:test';
import assert from 'node:assert/strict';
import { hiddenWalls } from '../src/cutaway.js';
test('les parois entre l’œil et l’intérieur s’effacent', () => {
  assert.deepEqual(hiddenWalls({ x: 0, y: 0.75, z: -0.75 }), ['bottom']); // debout devant l'établi
  assert.deepEqual(hiddenWalls({ x: 0.9, y: 0.75, z: -0.75 }), ['bottom', 'front']);
  assert.deepEqual(hiddenWalls({ x: -0.9, y: 0.75, z: 0 }), ['rear']);
  assert.deepEqual(hiddenWalls({ x: 0, y: 0.8, z: 0 }), []); // à l'aplomb : rien ne gêne
  assert.deepEqual(hiddenWalls({ x: -0.8, y: 0.4, z: 0 }), []); // vue « Face arrière » : vis et prises restent en place
  assert.deepEqual(hiddenWalls({ x: 0, y: 0.75, z: -4 }), []);
});
