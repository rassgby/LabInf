import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/rules.js';
import * as C from '../src/cycle.js';
import { TABLES, SALLE, SEANCES, place, devantTable, machine, panneDe, plat, applique, point, transfert, avancement } from '../src/tables.js';
import { resolve, route, setPlan } from '../src/walk.js';
import { ARRIVEE, SORTIE, PORTES } from '../src/batiment.js';
import { Hub } from '../server/hub.js';
const conn = () => { const c = { got: [], send: (m) => c.got.push(structuredClone(m)) }; c.last = (t) => c.got.filter((m) => m.t === t).at(-1); return c; };

test('20 tables distinctes, toutes accessibles à pied depuis la porte', () => {
  setPlan(); assert.equal(TABLES.length, 20); assert.equal(new Set(TABLES.map((t) => `${t.x},${t.z}`)).size, 20); const A = ARRIVEE.architecture;
  TABLES.forEach((_, k) => { const b = place(k), l = resolve({ ...b }); assert.ok(Math.hypot(l.x - b.x, l.z - b.z) < 0.01, `place ${k + 1} encombrée`); const f = route({ x: A.x, z: A.z }, b).at(-1); assert.ok(Math.hypot(f.x - b.x, f.z - b.z) < 0.02, `table ${k + 1} hors d'atteinte`); assert.equal(devantTable(b), k); });
});
test('la porte de la salle donne dans la salle, et la salle tient derrière sa porte', () => {
  assert.ok(SORTIE.architecture.x === SALLE.x1 && SORTIE.architecture.z > SALLE.z0 && SORTIE.architecture.z < SALLE.z1); const P = PORTES.find((p) => p.id === 'architecture').salle; assert.ok(Math.abs(P[2] - P[0] - (SALLE.x1 - SALLE.x0)) < 0.01 && Math.abs(P[3] - P[1] - (SALLE.z1 - SALLE.z0)) < 0.01);
  const r = PORTES.map((p) => p.salle); r.forEach((a, i) => r.forEach((b, j) => assert.ok(i >= j || a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1], 'deux salles se chevauchent')));
});
test('on garde sa table tant qu’on ne s’en éloigne pas franchement', () => {
  const m = (TABLES[0].x + TABLES[1].x) / 2, z = TABLES[0].z - 0.9; assert.equal(devantTable({ x: m + 0.05, z }, 1), 1); assert.equal(devantTable({ x: m - 0.05, z }, 0), 0); assert.equal(devantTable({ x: m + 0.6, z }, 1), 0); assert.equal(devantTable({ x: 1.9, z: SALLE.z0 + 0.3 }, -1), -1);
});
test('l’état d’une machine fait l’aller-retour, et un message étranger ne la casse pas', () => {
  const a = machine('montage'), b = machine('libre'); a.s.parts.psu = 'psu'; a.s.cables.atx = false; a.pose.gpu = '0.1,0.9,-0.2'; applique(b, plat(a)); assert.deepEqual(plat(b), plat(a));
  const c = machine('libre'), avant = JSON.stringify(c.s); applique(c, { 'p.toString': 'x', '__proto__.x': 1, 'p.zzz': 1, bidon: 2, 's.zzz': true }); assert.equal(JSON.stringify(c.s), avant); applique(c, { 'p.gpu': 'nimporte', 'a.gpu': '1,2,999' }); assert.equal(c.s.parts.gpu, null); assert.equal(c.pose.gpu, undefined);
  assert.equal(point('1,2'), null); assert.deepEqual(point('1,2,3'), [1, 2, 3]);
});
test('en dépannage, deux tables voisines ont des pannes différentes', () => {
  for (const f of R.FAULTS) { const l = TABLES.map((_, k) => panneDe(f.id, k)); assert.equal(l[0], f.id); TABLES.forEach((a, i) => TABLES.forEach((b, j) => { if (i !== j && Math.hypot(a.x - b.x, a.z - b.z) < 3.9) assert.notEqual(l[i], l[j], `${i + 1} et ${j + 1}`); })); assert.equal(new Set(l).size, R.FAULTS.length); }
});
test('chaque séance se prépare et s’annonce sur le panneau', () => {
  for (const s of SEANCES) { const a = avancement(machine(s, 'eps')); assert.ok(a.t && (a.part === null || (a.part >= 0 && a.part <= 1)), s); } assert.equal(avancement(machine('libre')).t, 'PC complet'); assert.match(avancement(machine('demontage')).t, /^Étape 1 sur \d+$/);
  const m = machine('instruction'), s = C.stepOf(m.cycle); transfert(m.cycle, { from: 'ual', to: 'ual' }); assert.equal(m.cycle.k, 0); transfert(m.cycle, { from: s.from, to: s.to }); assert.equal(m.cycle.k, 1); transfert(m.cycle, { demo: true }); assert.ok(m.cycle.k > 2);
});
test('recommencer sa table n’efface que son propre passé ; une salle accueille 24 personnes', () => {
  const h = new Hub(), a = conn(), b = conn(); h.receive(a, { t: 'create', subject: 'architecture', name: 'Awa' }); const { code } = a.last('in').room; h.receive(b, { t: 'join', code, name: 'Moussa' });
  h.receive(a, { t: 'do', a: { t: 'start', mode: 'libre', reset: true } }); h.receive(a, { t: 'do', a: { t: 'p', k: 0, d: {} } }); h.receive(b, { t: 'do', a: { t: 'p', k: 1, d: {} } }); h.receive(b, { t: 'do', a: { t: 'start', k: 1, mode: 'libre' } });
  const c = conn(); h.receive(c, { t: 'join', code, name: 'Fatou' }); assert.deepEqual(c.last('in').log.map((e) => [e.a.t, e.a.k]), [['start', undefined], ['p', 0], ['start', 1]]);
  for (let i = 4; i <= 24; i++) { const x = conn(); h.receive(x, { t: 'join', code, name: `P${i}` }); assert.ok(x.last('in'), `personne ${i}`); } const x = conn(); h.receive(x, { t: 'join', code, name: 'De trop' }); assert.equal(x.last('err').code, 'complet'); assert.equal(new Set(a.last('who').members.map((m) => m.color)).size, 24);
});
