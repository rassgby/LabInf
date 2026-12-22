import test from 'node:test';
import assert from 'node:assert/strict';
import { Hub } from '../server/hub.js';
const conn = () => { const c = { got: [], send: (m) => c.got.push(structuredClone(m)) }; c.last = (t) => c.got.filter((m) => m.t === t).at(-1); return c; };
test('créer, inviter, agir ensemble', () => {
  const h = new Hub(), a = conn(), b = conn(); h.receive(a, { t: 'create', subject: 'reseaux', name: 'Awa <b>', title: 'TP 1' }); const code = a.last('in').room.code; assert.match(code, /^[A-Z2-9]{5}$/); assert.equal(a.last('in').members[0].name, 'Awa b');
  h.receive(b, { t: 'peek', code: code.toLowerCase() }); assert.equal(b.last('peek').title, 'TP 1'); h.receive(a, { t: 'do', a: { t: 'x', v: 1 } });
  h.receive(b, { t: 'join', code, name: 'Awa b' }); assert.equal(b.last('in').log.length, 1); assert.equal(b.last('in').members[1].name, 'Awa b (2)'); assert.notEqual(b.last('in').members[0].role, b.last('in').members[1].role);
  h.receive(b, { t: 'do', a: { t: 'y' } }); assert.equal(a.last('do').e.a.t, 'y'); assert.equal(b.last('do').e.n, 2); h.receive(b, { t: 'see', p: { x: 1 } }); assert.ok(a.last('see')); assert.ok(!b.last('see'));
  assert.ok(!JSON.stringify(b.last('who')).includes('token'));
});
test('seul l’hôte réinitialise ; l’hôte change s’il part ; reprise après coupure', () => {
  const h = new Hub(), a = conn(), b = conn(), c = conn(); h.receive(a, { t: 'create', subject: 'bigdata', name: 'A' }); const { room, token } = a.last('in'); h.receive(b, { t: 'join', code: room.code, name: 'B' });
  h.receive(b, { t: 'do', a: { reset: true } }); assert.equal(b.last('err').code, 'hote'); h.receive(a, { t: 'do', a: { reset: true } }); h.closed(a); assert.equal(b.last('who').host, b.last('in').you); h.receive(b, { t: 'do', a: { t: 'z' } });
  h.receive(c, { t: 'resume', code: room.code, token, since: 1 }); assert.deepEqual([c.last('in').fresh, c.last('in').log.length], [false, 1]); assert.equal(b.last('who').host, a.last('in').you); h.closed(c); h.receive(b, { t: 'do', a: { reset: true } }); const d = conn(); h.receive(d, { t: 'resume', code: room.code, token, since: 1 }); assert.equal(d.last('in').fresh, true);
  const e = conn(); h.receive(e, { t: 'join', code: 'ZZZZZ', name: 'E' }); assert.equal(e.last('err').code, 'inconnue');
});
test('une salle vide finit par se fermer', () => { let t = 0; const h = new Hub({ now: () => t }), a = conn(); h.receive(a, { t: 'create', subject: 'reseaux', name: 'A' }); h.closed(a); t = 44 * 60e3; h.sweep(); assert.equal(h.rooms.size, 1); t = 46 * 60e3; h.sweep(); assert.equal(h.rooms.size, 0); });
