import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve, skirt, route, setPlan, glisse, poste } from '../src/walk.js';
import { TABLES, SALLE } from '../src/tables.js';
import { eyeHeight } from '../src/vr.js';
test('on ne traverse ni murs ni meubles, et on peut circuler', () => {
  for (let x = -11; x <= 11; x += 0.17) for (let z = -13; z <= 4; z += 0.17) {
    const p = resolve({ x, z }); assert.ok(p.x > SALLE.x0 && p.x < SALLE.x1 && p.z > SALLE.z0 && p.z < SALLE.z1, `${x},${z}`);
    TABLES.forEach((t, k) => assert.ok(!(p.x > t.x - 1.3 && p.x < t.x + 1.3 && p.z > t.z - 0.5 && p.z < t.z + 0.64), `table ${k + 1} depuis ${x},${z}`));
  }
  assert.deepEqual(resolve({ x: 1.9, z: -3.9 }), { x: 1.9, z: -3.9 });
});
test('on contourne un coin de table, mais on s’arrête face au milieu ou à un mur', () => {
  const walk = (x, z, dx, dz) => { let p = { x, z }; for (let i = 0; i < 400; i++) { const q = resolve({ x: p.x + dx * 0.02, z: p.z + dz * 0.02 }); if ((q.x - p.x) * dx + (q.z - p.z) * dz < 0.006) { const e = skirt(q, dx, dz); if (e) { q.x += e.x * 0.014; q.z += e.z * 0.014; resolve(q); } } p = q; } return p; };
  assert.ok(walk(1.2, -9.2, 0, 1).z > -7, 'coin de table contourné'); // le bord de la table 3 est à 0,1 m sur le côté
  assert.ok(walk(0, -9.2, 0, 1).z < -8.2, 'milieu de la table : on s’arrête'); assert.equal(skirt({ x: 0, z: -10.2 }, 0, -1), null);
});
test('quand la salle glisse sous les pieds, le plan de marche la suit', () => {
  const t = TABLES[7]; glisse(-t.x, -t.z); const p = resolve({ x: 0, z: 0 }); assert.ok(p.z < -0.5 || p.z > 0.64 || Math.abs(p.x) > 1.3); assert.ok(resolve({ x: 30, z: 0 }).x < SALLE.x1 - t.x); glisse(t.x, t.z);
});
test('en casque, les yeux sont au moins à hauteur d’adulte et le réglage est gardé', () => {
  assert.equal(eyeHeight(1.1), 1.7); assert.equal(eyeHeight(0), 1.7); assert.equal(eyeHeight(1.85), 1.85); assert.equal(eyeHeight(1.6, 1.45), 1.45); assert.equal(eyeHeight(1.6, 9), 1.7); assert.equal(eyeHeight(1.6, NaN), 1.7);
});
test('on rejoint une place à pied en contournant les meubles', () => {
  const libre = (p) => { const q = resolve({ ...p }); return Math.hypot(q.x - p.x, q.z - p.z) < 0.02; }, suit = (a, b) => { let p = a, l = 0; const R = route(a, b); for (const q of R) { const d = Math.hypot(q.x - p.x, q.z - p.z); for (let k = 0; k <= d; k += 0.03) assert.ok(libre({ x: p.x + ((q.x - p.x) * k) / (d || 1), z: p.z + ((q.z - p.z) * k) / (d || 1) }), `traverse un meuble vers ${q.x},${q.z}`); l += d; p = q; } assert.ok(Math.hypot(p.x - b.x, p.z - b.z) < 0.02); return { l, n: R.length }; };
  setPlan({ boxes: [[-0.93, -1.91, 0.93, -1.09], [2.15, -2.5, 3.55, -1.7], [-3.65, -2.55, -2.15, -1.85]], discs: [[2.75, -2.92, 0.24]] }); const siege = { x: 2.19, z: -2.97 };
  assert.equal(suit({ x: 0.45, z: -5.35 }, siege).n, 1); const d = suit({ x: 0, z: 0 }, siege); assert.ok(d.n > 1 && d.l < 5, 'de derrière les baies'); suit({ x: -3.8, z: -0.2 }, siege); suit({ x: 3.9, z: 0.2 }, siege); suit({ x: 3.6, z: -3 }, siege);
});
test('pour voir un point, on se tient au sol devant la table et on se penche : jamais de vue qu’un corps ne pourrait pas avoir', () => {
  setPlan(); const t = TABLES[7]; glisse(-t.x, -t.z); const q = Math.PI / 2, vues = [[[-0.12, 1, -0.03], -q, 1.02, 1.72], [[-0.45, 0.98, 0], -q, 0.42, 0.78], [[-0.66, 1.12, 0], Math.PI + 0.35, 1.15, 0.75], [[0.3, 0.92, -0.19], -q, 0.55, 0.95], [[0.35, 1.2, 0.36], -q, 1.5, 0.62], [[-0.45, 1.01, 0], -q, 0.02, 0.9], [[-0.12, 1, -0.03], -q, 1.02, 2.92]];
  for (const [p, a, b, r] of vues) {
    const S = poste(p, a, b, r), f = resolve({ ...S.bord }); assert.ok(Math.hypot(f.x - S.bord.x, f.z - S.bord.z) < 0.01, 'les pieds sont au sol'); assert.ok(S.eye >= 1 && S.eye <= 1.72 && Math.hypot(S.x - S.bord.x, S.z - S.bord.z) < 0.8, 'la tête reste à portée des pieds');
    assert.ok(S.bord.z < 0, 'devant la table, pas derrière'); const l = Math.hypot(p[0] - S.x, p[1] - S.eye, p[2] - S.z), d = [-Math.cos(S.a) * Math.sin(S.b), -Math.cos(S.b), -Math.sin(S.a) * Math.sin(S.b)]; d.forEach((v, i) => assert.ok(Math.abs([S.x, S.eye, S.z][i] + v * l - p[i]) < 1e-6, 'le regard vise bien le point'));
  } glisse(t.x, t.z);
});
