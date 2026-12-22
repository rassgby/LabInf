import test from 'node:test';
import assert from 'node:assert/strict';
import { createCycle, stepOf, check, advance, finished, valueOf } from '../src/cycle.js';
const run = (c, n = 99) => { while (!finished(c) && n--) { const s = stepOf(c); assert.ok(check(c, s.from, s.to).ok); assert.notEqual(valueOf(c, s), 'null'); advance(c); } };
test('le programme calcule 7 + 5 et range 12 en mémoire', () => { const c = createCycle(); assert.equal(c.steps.length, 21); run(c); assert.equal(c.mem[202], 12); assert.equal(c.r3, 12); assert.equal(c.co, 104); assert.equal(c.mem[200], 7); });
test('le compteur ordinal donne toujours l’adresse lue', () => { const c = createCycle(); while (!finished(c)) { const s = stepOf(c); if (s.from === 'co') assert.equal(valueOf(c, s), String(c.co)); advance(c); } });
test('les deux opérandes partent dans l’ordre voulu', () => { const c = createCycle(); run(c, 13); assert.ok(check(c, 'r2', 'ual').ok); advance(c); assert.equal(c.ual.out, null); assert.ok(!check(c, 'r2', 'ual').ok); assert.ok(check(c, 'r1', 'ual').ok); advance(c); assert.equal(c.ual.out, 12); });
test('toute mauvaise proposition est refusée avec une explication', () => {
  const ids = ['co', 'ri', 'uc', 'ual', 'r1', 'r2', 'r3', 'chipset', 'm100', 'm101', 'm102', 'm103', 'm200', 'm201', 'm202'], c = createCycle();
  while (!finished(c)) { let good = 0; for (const a of ids) for (const b of ids) if (a !== b) { const s = stepOf(c), r = check(c, a, b); if (r.ok) { good++; if (s.free) check(c, s.from, s.to); } else assert.ok(r.reason.length > 20 && !/undefined|null/.test(r.reason), r.reason); } assert.ok(good === 1 || (good === 2 && stepOf(c).free)); advance(c); }
  assert.match(check(createCycle(), 'm100', 'chipset').reason, /directement/); assert.match(check(createCycle(), 'm100', 'co').reason, /sens/);
});
