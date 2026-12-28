import test from 'node:test';
import assert from 'node:assert/strict';
import { Hub } from '../server/hub.js';
import { Solo, Lieu } from '../src/net.js';
import { PORTES, PLAN, SORTIE, LIEUX, ENTREE, devant, seuil, pousse, aPortee, chef, cap } from '../src/batiment.js';
const conn = () => { const c = { got: [], send: (m) => c.got.push(structuredClone(m)) }; c.last = (t) => c.got.filter((m) => m.t === t).at(-1); return c; };
const equipe = () => { const h = new Hub(), a = conn(), b = conn(); h.receive(a, { t: 'create', subject: 'batiment', name: 'Awa' }); const { room, token } = a.last('in'); h.receive(b, { t: 'join', code: room.code, name: 'Moussa' }); return { h, a, b, room, token }; };

test('chaque lieu garde son journal ; remettre une salle à zéro n’efface pas les autres', () => {
  const { h, a, b, room } = equipe(); assert.equal(room.title, 'Bâtiment d’Awa'); assert.equal(b.last('who').members[1].at, 'hall');
  h.receive(a, { t: 'lieu', l: 'reseaux' }); h.receive(a, { t: 'do', l: 'reseaux', a: { t: 'x' } }); h.receive(b, { t: 'lieu', l: 'bigdata' }); h.receive(b, { t: 'do', l: 'bigdata', a: { t: 'y' } });
  h.receive(a, { t: 'do', l: 'reseaux', a: { reset: true } }); const c = conn(); h.receive(c, { t: 'join', code: room.code, name: 'Fatou' }); assert.deepEqual(c.last('in').log.map((e) => [e.l, e.a.t]), [['bigdata', 'y'], ['reseaux', undefined]]);
  h.receive(a, { t: 'do', l: 'bigdata', a: { t: 'z' } }); assert.equal(b.last('do').e.a.reset, true); // on n'agit que là où l'on est
  h.receive(a, { t: 'lieu', l: 'cave' }); assert.equal(a.last('who').members[0].at, 'reseaux');
});
test('on ne voit que les personnes du même lieu', () => {
  const { h, a, b } = equipe(); h.receive(a, { t: 'see', p: { x: 1 } }); assert.ok(b.last('see')); b.got.length = 0; h.receive(a, { t: 'lieu', l: 'reseaux' }); h.receive(a, { t: 'see', p: { x: 2 } }); assert.ok(!b.last('see')); assert.equal(b.last('who').members[0].at, 'reseaux');
});
test('hôte d’une salle : celui du bâtiment s’il est là, sinon le premier arrivé', () => {
  const { h, a, b, room } = equipe(), c = conn(); h.receive(c, { t: 'join', code: room.code, name: 'Fatou' }); h.receive(c, { t: 'lieu', l: 'bigdata' }); h.receive(b, { t: 'lieu', l: 'bigdata' });
  h.receive(b, { t: 'do', l: 'bigdata', a: { reset: true } }); assert.equal(b.last('err').code, 'hote'); h.receive(c, { t: 'do', l: 'bigdata', a: { reset: true } }); assert.ok(b.last('do').e.a.reset);
  h.receive(a, { t: 'lieu', l: 'bigdata' }); h.receive(c, { t: 'do', l: 'bigdata', a: { reset: true } }); assert.equal(c.last('err').code, 'hote');
  assert.equal(chef([{ id: 'x', on: false, at: 'hall', da: 1 }, { id: 'y', on: true, at: 'hall', da: 5 }, { id: 'z', on: true, at: 'hall', da: 3 }], 'x', 'hall'), 'z');
});
test('après une coupure, on retrouve son lieu et ce qui a été manqué', () => {
  const { h, a, b, room, token } = equipe(); h.receive(a, { t: 'lieu', l: 'reseaux' }); h.receive(a, { t: 'do', l: 'reseaux', a: { t: 'x' } }); h.closed(a); h.receive(b, { t: 'lieu', l: 'reseaux' }); h.receive(b, { t: 'do', l: 'reseaux', a: { reset: true } });
  const d = conn(); h.receive(d, { t: 'resume', code: room.code, token, since: 1 }); const m = d.last('in'); assert.equal(m.fresh, false); assert.deepEqual(m.log.map((e) => e.n), [2]); assert.equal(m.members[0].at, 'reseaux');
});
test('les salles simples ne changent pas', () => { const h = new Hub(), a = conn(); h.receive(a, { t: 'create', subject: 'reseaux', name: 'Awa' }); h.receive(a, { t: 'lieu', l: 'bigdata' }); h.receive(a, { t: 'do', a: { t: 'x' } }); assert.equal('l' in a.last('do').e, false); assert.equal('at' in a.last('who').members[0], false); });
test('seul : ce que l’on a fait dans une salle y est encore quand on revient', async () => {
  const s = new Solo('batiment'), vu = []; s.aller('reseaux'); let l = new Lieu(s, 'reseaux', {}); assert.equal(l.start((e, live) => vu.push([e.a.t, live])), 0); l.do({ t: 'x' }); await 0; await 0; assert.deepEqual(vu, [['x', true]]);
  s.aller('hall'); l = new Lieu(s, 'hall', {}); assert.equal(l.start(() => assert.fail()), 0); s.aller('reseaux'); l = new Lieu(s, 'reseaux', {}); vu.length = 0; assert.equal(l.start((e, live) => vu.push([e.a.t, live])), 1); assert.deepEqual(vu, [['x', false]]); assert.ok(l.isHost); assert.equal(l.room.subject, 'reseaux');
});
test('le plan : portes accessibles à pied depuis l’entrée, salles sans chevauchement', async () => {
  const { route, resolve, setPlan } = await import('../src/walk.js'); setPlan(PLAN);
  for (const p of PORTES) { const d = devant(p), r = resolve({ ...d }); assert.ok(Math.hypot(r.x - d.x, r.z - d.z) < 0.01, p.id); const f = route(ENTREE, d).at(-1); assert.ok(Math.hypot(f.x - d.x, f.z - d.z) < 0.01, p.id); const s = resolve({ x: seuil(p).x, z: seuil(p).z }); assert.ok(aPortee(p, s)); assert.ok(SORTIE[p.id]); assert.ok(LIEUX.includes(p.id)); }
  for (const p of PORTES) for (const q of PORTES) if (p !== q) { const [a, b] = [p.salle, q.salle]; assert.ok(a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1], `${p.id} ${q.id}`); }
  // les meubles ne se recouvrent pas : sinon on resterait coincé
  for (const [x, z, r] of PLAN.discs) for (const b of PLAN.boxes) assert.ok(x + r <= b[0] || x - r >= b[2] || z + r <= b[1] || z - r >= b[3], `${x} ${z}`);
});
test('une porte s’ouvre si l’on marche droit dessus, pas si l’on passe devant', () => {
  const p = PORTES[0], q = devant(p, 0.25); assert.ok(pousse(p, q, [-1.5, 0])); assert.ok(!pousse(p, q, [0, 1.5])); assert.ok(!pousse(p, q, [1.5, 0])); assert.ok(!pousse(p, q, [0, 0])); assert.ok(!pousse(p, devant(p, 1), [-1.5, 0])); assert.ok(!pousse(p, { x: q.x, z: q.z + 0.7 }, [-1.5, 0]));
  assert.ok(Math.abs(Math.cos(cap(1, 0)) + 1) < 1e-9);
});
