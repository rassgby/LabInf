import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../src/network.js';
import * as C from '../src/cluster.js';
import { place } from '../src/links.js';
test('réseau sain : tout le monde accède à tout', () => { const s = N.init(); assert.ok(N.allGood(s)); assert.deepEqual(N.reach(s, 'pc1', '192.168.10.12').path, ['pc1', 'sw', 'pc2']); assert.deepEqual(N.reach(s, 'pc1', '192.168.30.10').path, ['pc1', 'sw', 'r1', 'sw', 'srv']); assert.deepEqual(N.reach(s, 'pc3', '203.0.113.80').path, ['pc3', 'sw', 'r1', 'wan']); });
test('chaque ticket casse vraiment le poste du plaignant, et se répare', () => {
  const FIX = { cable: { t: 'cord', c: 'd1', e: 'b', j: 'w1' }, wan: { t: 'cord', c: 'o', e: 'b', j: 'wan' }, brassage: { t: 'cord', c: 'p1', e: 'b', j: 'sw1' }, defect: [['d3', 'a', null], ['d3', 'b', null], ['n1', 'a', 'pc3'], ['n1', 'b', 'w5']].map(([c, e, j]) => ({ t: 'cord', c, e, j })), port: { t: 'port', n: 2, on: true }, vlan: { t: 'port', n: 2, vlan: 10 }, trunk: { t: 'trunk', v: 20, on: true }, ip: { t: 'host', h: 'pc1', k: 'ip', v: '192.168.10.11' }, gw: { t: 'host', h: 'pc3', k: 'gw', v: '192.168.20.1' }, acl: { t: 'acl', i: 'a2', on: false }, dns: { t: 'host', h: 'pc2', k: 'dns', v: '192.168.30.10' }, web: { t: 'svc', k: 'web', on: true }, svcdns: { t: 'svc', k: 'dns', on: true } };
  for (const t of N.TICKETS) { const s = N.init({ ticket: t.id }), w = ['intranet.tp.lan', 'www.exemple.org'].map((x) => N.web(s, t.who, x).ok); assert.ok(w.includes(false), t.id); assert.match(N.reduce(s, { t: 'close', layer: t.layers[0] }).msg, /ne peut pas/); assert.ok(FIX[t.id], t.id); for (const a of [FIX[t.id]].flat()) N.reduce(s, a); assert.ok(N.allGood(s), t.id); assert.equal(s.errs, 0, t.id); assert.ok(N.reduce(s, { t: 'close', layer: t.layers[0] }).end); assert.equal(N.note(s), 19); }
});
test('les récits des tickets correspondent aux symptômes', () => {
  let s = N.init({ ticket: 'acl' }); assert.ok(N.reach(s, 'pc1', '192.168.30.10').ok); assert.ok(N.web(s, 'pc1', 'www.exemple.org').ok); assert.ok(N.web(s, 'pc3', 'intranet.tp.lan').ok);
  s = N.init({ ticket: 'dns' }); assert.ok(N.reach(s, 'pc2', '203.0.113.80').ok); s = N.init({ ticket: 'trunk' }); assert.ok(N.web(s, 'pc1', 'intranet.tp.lan').ok); s = N.init({ ticket: 'web' }); assert.match(N.command(s, 'pc1', 'web intranet.tp.lan').out[0], /refusé/); assert.ok(N.web(s, 'pc1', 'www.exemple.org').ok); s = N.init({ ticket: 'gw' }); assert.ok(N.reach(s, 'pc3', '192.168.20.1').ok);
});
test('un cordon se pose à plat ou enroulé, puis se rebranche', () => {
  const s = N.init(), P = (o) => N.reduce(s, { t: 'cord', c: 'd1', ...o }), d = () => s.cords.d1; P({ e: 'b', j: null, p: [1, 0.907, -3.5], r: 0.5 }); assert.equal(place(d(), 'b'), 'pose1,0.907,-3.5'); assert.equal(place(d(), 'a'), 'pc1');
  P({ e: 'b', j: null, h: [1, 0.9, -3.5] }); assert.equal(d().a, 'pc1'); assert.ok(!d().h, 'un cordon encore branché ne s’enroule pas');
  P({ e: 'a', j: null, p: [0, 1, 0] }); P({ e: 'a', j: null, h: [1, 0.9, -3.5] }); assert.equal(place(d(), 'a'), 'rond1,0.9,-3.5'); assert.equal(place(d(), 'b'), place(d(), 'a'));
  P({ e: 'a', j: 'pc1' }); assert.equal(place(d(), 'b'), null); P({ e: 'b', j: 'w1' }); assert.equal(N.portOf(s, 'pc1'), 1);
});
test('modifier un réglage correct est compté, une action invalide est ignorée', () => { const s = N.init({ ticket: 'web' }); N.reduce(s, { t: 'port', n: 1, on: false }); assert.equal(s.errs, 1); for (const a of [{ t: 'port', n: '__proto__', on: true }, { t: 'host', h: 'pc1', k: 'ip', v: '<b>' }, { t: 'cord', c: 'zz', e: 'a', j: 'sw1' }, { t: 'cord', c: 'd1', e: 'a', j: 'toString' }, { t: 'x' }]) assert.equal(N.reduce(s, a), undefined); });
test('cluster : parcours complet', () => {
  for (const dead of C.NODES) {
    const s = C.init(), R = (a) => C.reduce(s, a); R({ t: 'place', b: 'b1', n: 'dn1' }); assert.match(R({ t: 'place', b: 'b1', n: 'dn1' }).msg, /déjà/); R({ t: 'auto' }); assert.equal(s.phase, 'read'); for (const n of C.NODES) assert.equal(C.load(s, n), 3);
    assert.match(R({ t: 'read', b: 'b1', n: 'dn1' }).msg, /demander/); assert.match(R({ t: 'ask', n: 'dn1' }).msg, /carte/); R({ t: 'ask', n: 'nn' }); for (const b of C.BLOCKS) R({ t: 'read', b, n: s.blocks[b][0] }); assert.equal(s.phase, 'fail'); R({ t: 'stop', n: dead }); R({ t: 'dead', n: dead }); R({ t: 'dead', n: dead }); assert.equal(s.phase, 'quiz'); assert.ok(C.readable(s)); R({ t: 'answer', i: 1 });
    for (const b of C.BLOCKS) if (C.live(s, b).length < 3) R({ t: 'copy', b, from: C.live(s, b)[0], n: C.NODES.find((n) => s.up[n] && !s.blocks[b].includes(n)) }); assert.equal(s.phase, 'back'); R({ t: 'start', n: dead }); for (const b of C.BLOCKS) if (s.blocks[b].length > 3) R({ t: 'drop', b, n: C.NODES.filter((n) => s.blocks[b].includes(n)).sort((x, y) => C.load(s, y) - C.load(s, x))[0] }); assert.equal(s.phase, 'disk'); const bad = Object.keys(s.disks).find((d) => !s.disks[d].ok), bay = s.disks[bad].at, good = Object.keys(s.disks).find((d) => s.disks[d].ok && s.disks[d].at); assert.match(R({ t: 'disk', d: good, at: null }).msg, /sain/); R({ t: 'disk', d: bad, at: null, p: [0, 1, 0] }); assert.match(R({ t: 'disk', d: bad, at: bay }).msg, /neuf/); assert.equal(R({ t: 'disk', d: 'neuf1', at: bay }).fly.b, 'b1'); assert.equal(s.phase, 'name');
    R({ t: 'stopnn' }); assert.ok(!C.readable(s)); R({ t: 'answer', i: 2 }); R({ t: 'standby' }); assert.equal(s.phase, 'map'); assert.equal(R({ t: 'reduce' }), undefined); assert.match(R({ t: 'map', b: 'b1', n: C.NODES.find((n) => !s.blocks.b1.includes(n)) }).msg, /réseau/); for (const b of C.BLOCKS) R({ t: 'map', b, n: s.blocks[b][0] }); assert.ok(R({ t: 'reduce' }).end); assert.equal(s.total.Dakar, 1500);
  }
});

test('câblage : suivre, tester, boucler, refuser une prise occupée', () => {
  const s = N.init({ ticket: 'defect' }), P = (c, e, j) => N.reduce(s, { t: 'cord', c, e, j }); assert.equal(N.linked(s, 5), null); assert.match(P('n1', 'a', 'sw1').msg, /occupée/); P('d3', 'a', 't1'); assert.equal(N.tester(s), 'demi'); assert.match(P('d3', 'b', 't2').msg, /coupé/); P('d3', 'a', null); P('d3', 'b', null); P('n1', 'a', 't1'); assert.match(P('n1', 'b', 't2').msg, /bon/);
  assert.match((P('n2', 'a', 'sw12'), P('n2', 'b', 'sw13')).msg, /Boucle/); const d = N.init(); N.reduce(d, { t: 'cord', c: 'd1', e: 'b', j: 'sw12' }); assert.equal(N.portOf(d, 'pc1'), 12); assert.equal(N.linkDown(d, 'pc1'), null);
});

test('cluster : câbles, courant et disques agissent vraiment', () => {
  const s = C.init({ mode: 'libre' }), R = (a) => C.reduce(s, a), P = (c, e, j) => R({ t: 'cord', c, e, j }); P('p_dn1', 'a', null); assert.ok(!s.up.dn1); assert.equal(C.why(s, 'dn1'), 'sans courant'); assert.equal(P('p_dn1', 'a', 'dn1.e'), undefined); P('p_dn1', 'a', 'dn1.p'); assert.ok(s.up.dn1);
  P('uA', 'a', null); assert.ok(!s.up.dn1 && !s.up.dn2 && s.up.dn3 && C.readable(s)); P('uA', 'a', 'sA5'); assert.ok(s.up.dn1 && s.up.dn2); P('e_nn', 'b', null); assert.ok(!s.nn && !C.readable(s)); R({ t: 'btn', n: 'nn2' }); assert.ok(s.nn && s.spare);
  const d = Object.keys(s.disks).find((k) => s.disks[k].has === 'b2'), bay = s.disks[d].at, n = s.blocks.b2.length; R({ t: 'disk', d, at: null }); assert.equal(s.blocks.b2.length, n - 1); R({ t: 'disk', d, at: bay }); assert.equal(s.blocks.b2.length, n);
  const p = C.init(); assert.match(C.reduce(p, { t: 'cord', c: 'p_dn1', e: 'a', j: null }).msg, /Pas maintenant/); assert.ok(p.up.dn1);
});
