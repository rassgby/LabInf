import test from 'node:test';
import assert from 'node:assert/strict';
import { ENTREES, ORDRE, PLAN, arrivee } from '../src/parvis.js';
import { devant, aPortee } from '../src/batiment.js';
import { resolve, setPlan, route } from '../src/walk.js';

const dedans = (p) => PLAN.tournes.some(({ x, z, r, b }) => { const c = Math.cos(r), s = Math.sin(r), X = p.x - x, Z = p.z - z, u = X * c - Z * s, v = X * s + Z * c; return u > b[0] + 0.01 && u < b[2] - 0.01 && v > b[1] + 0.01 && v < b[3] - 0.01; });
test('la place a un bâtiment par sujet, porte tournée vers le centre', () => {
  assert.deepEqual(ENTREES.map((e) => e.id), ORDRE); for (const e of ENTREES) { assert.ok(Math.abs(Math.hypot(...e.n) - 1) < 1e-9); assert.ok(e.x * e.n[0] + e.z * e.n[1] < 0, e.id); }
});
test('on ne traverse pas une façade, même de biais', () => {
  setPlan(PLAN); for (const e of ENTREES) for (const k of [-3, 0, 3]) { const p = { x: e.x - e.n[1] * k - e.n[0] * 0.3, z: e.z + e.n[0] * k - e.n[1] * 0.3 }; assert.ok(dedans(p), 'point de départ dans le bâtiment'); resolve(p); assert.ok(!dedans(p), e.id + ' ' + k); }
});
test('de partout où l’on arrive, on rejoint chaque porte à pied sans rien traverser', () => {
  setPlan(PLAN); for (const de of [undefined, ...ORDRE]) for (const e of ENTREES) {
    const a = arrivee(de), but = devant(e, 0.7), pts = [{ x: a.x, z: a.z }, ...route(a, but)], fin = pts.at(-1); assert.ok(Math.hypot(fin.x - but.x, fin.z - but.z) < 0.4, `${de} vers ${e.id}`); assert.ok(aPortee(e, fin), 'porte à portée de main');
    for (let i = 1; i < pts.length; i++) for (let k = 0; k <= 40; k++) { const p = { x: pts[i - 1].x + ((pts[i].x - pts[i - 1].x) * k) / 40, z: pts[i - 1].z + ((pts[i].z - pts[i - 1].z) * k) / 40 }; assert.ok(!dedans(p), `${de} vers ${e.id}`); assert.ok(Math.hypot(p.x, p.z) > PLAN.discs[0][2], 'massif contourné'); }
  }
});
