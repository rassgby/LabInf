import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseGlb } from '../src/modeles.js';

const lire = (f) => { const b = readFileSync(new URL(`../src/modeles/${f}.glb`, import.meta.url)); return parseGlb(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const boite = (l) => { const a = [9, 9, 9], b = [-9, -9, -9]; for (const { vd } of l) vd.positions.forEach((v, i) => { a[i % 3] = Math.min(a[i % 3], v); b[i % 3] = Math.max(b[i % 3], v); }); return [a, b]; };
const MATIERES = ['plastic', 'paint', 'metal', 'chrome', 'anod', 'grille'], tri = (l) => l.reduce((n, p) => n + p.vd.indices.length / 3, 0);

test('les modèles Blender n’emploient que des matières connues, et restent légers', () => {
  for (const [f, max] of [['tiroir', 3500], ['serveur', 9000], ['serveur-disques', 9000]]) { const l = lire(f); for (const p of l) { assert.ok(MATIERES.includes(p.mat), p.mat); assert.match(p.c, /^#[0-9a-f]{6}$/); assert.equal(p.vd.positions.length, p.vd.normals.length); assert.equal(p.vd.ao.length * 3, p.vd.positions.length); } assert.ok(tri(l) <= max, `${f} : ${tri(l)} triangles`); }
});
test('le tiroir tient dans son logement, façade vers l’avant', () => {
  const [a, b] = boite(lire('tiroir')); assert.ok(b[0] - a[0] <= 0.1041 && b[1] - a[1] <= 0.0275); assert.ok(a[2] > -0.008 && a[2] < 0 && b[2] < 0.14); assert.ok(a[1] >= -0.0135, 'il ne traverse pas la table');
});
test('le serveur garde les cotes d’une baie 19 pouces, 2U', () => {
  for (const f of ['serveur', 'serveur-disques']) { const [a, b] = boite(lire(f)); assert.ok(Math.abs(b[0] - a[0] - 0.482) < 0.002); assert.ok(b[1] - a[1] < 0.092); assert.ok(b[2] < 0.72); }
});
