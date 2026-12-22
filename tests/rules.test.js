import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/rules.js';

// Joue une étape guidée uniquement avec des actions autorisées par les règles
function play(s, step) {
  const t = typeof step.target === 'function' ? step.target(s) : step.target;
  const must = (r) => assert.ok(r.ok, `${step.text} -> ${r.reason}`);
  switch (t.kind) {
    case 'psuSwitch': s.psuSwitch = !s.psuSwitch; break;
    case 'strap': s.strap = true; break;
    case 'case': s.upright = !s.upright; break;
    case 'power': s.power = true; break;
    case 'lever': must(R.canLever(s)); s.lever = s.lever === 'open' ? 'closed' : 'open'; break;
    case 'paste': must(R.canPaste(s, t.id)); s.paste = t.id === 'wipe' ? 'none' : 'fresh'; break;
    case 'cable': must(R.canCable(s, t.id, t.end)); R.setEnd(s, t.id, t.end, !R.plugged(s, t.id, t.end)); break;
    case 'screw': must(R.canScrew(s, t.id)); s.screws[t.id] = !s.screws[t.id]; break;
    case 'part':
      if (s.parts[t.id]) { must(R.canRemove(s, t.id)); s.parts[t.id] = null; if (t.id === 'cooler') s.paste = 'dry'; } else {
        const slot = { ram1: 'dimm2', ram2: 'dimm4' }[t.id] || R.PARTS[t.id].slots[0];
        must(R.canInstall(s, t.id, slot)); s.parts[t.id] = slot; if (t.id === 'cooler') s.paste = 'spread';
      }
  }
}
function run(list, s) { let i, g = 0; while ((i = R.nextStep(list, s)) >= 0) { play(s, list[i]); assert.ok(++g < 200, 'boucle : ' + list[i].text); } return g; }

test('PC monté : démarre sans avertissement', () => {
  const s = R.createState(true); const b = R.boot(s);
  assert.ok(b.ok); assert.deepEqual(b.warnings, []); assert.deepEqual(R.inspect(s), []);
});
test('démontage guidé complet puis remontage guidé complet', () => {
  const s = R.createState(true);
  run(R.DISASSEMBLE, s);
  assert.ok(Object.values(s.parts).every((p) => !p)); assert.ok(Object.values(s.screws).every((x) => !x)); for (const c in R.CABLES) for (const e of R.endsOf(c)) assert.ok(!R.plugged(s, c, e), c + e);
  run(R.ASSEMBLE, s);
  assert.deepEqual(R.inspect(s), []); const b = R.boot(s); assert.ok(b.ok); assert.equal(b.warnings.length, 0);
});
test('remontage depuis un PC en pièces', () => { const s = R.createState(false); run(R.ASSEMBLE, s); assert.ok(R.boot(s).ok); });
test('chaque pièce, vis ou câble manquant est signalé', () => {
  for (const p in R.PARTS) { const s = R.createState(true); s.parts[p] = null; assert.ok(R.inspect(s).length, p); const b = R.boot(s); assert.ok(!b.ok || b.warnings.length, p); }
  for (const c in R.CABLES) for (const e of R.endsOf(c)) { const s = R.createState(true); R.setEnd(s, c, e, false); assert.ok(R.inspect(s).length, c); const b = R.boot(s); assert.ok(!b.ok || b.warnings.length, c); }
  for (const k of R.SCREW_IDS) { const s = R.createState(true); s.screws[k] = false; assert.ok(R.inspect(s).length, k); }
});
test('chaque panne produit un symptôme', () => {
  for (const f of R.FAULTS) { const s = R.createState(true); f.set(s); const b = R.boot(s); assert.ok(!b.ok || b.warnings.length, f.id); }
});
test('sécurité : on n’ouvre pas un PC branché', () => { const s = R.createState(true); const r = R.canRemove(s, 'gpu'); assert.ok(!r.ok && r.danger); });
test('l’ancienne pâte se nettoie processeur en place ou sorti', () => {
  const s = R.createState(true); Object.assign(s, { psuSwitch: false, upright: false, paste: 'dry' }); s.cables.cord = false; s.parts.panel = null; assert.equal(R.canPaste(s, 'wipe').ok, false); s.parts.cooler = null;
  assert.equal(R.canPaste(s, 'wipe').ok, true); s.parts.cpu = null; assert.equal(R.canPaste(s, 'wipe').ok, true); assert.equal(R.canPaste(s, 'paste').ok, false);
});
test('les deux bouts d’un câble se débranchent séparément', () => {
  const s = R.createState(true); Object.assign(s, { psuSwitch: false, upright: false }); for (const e of ['a', 'b']) R.setEnd(s, 'cord', e, false); s.parts.panel = null;
  for (const k of R.SCREW_IDS) s.screws[k] = false; s.parts.gpu = null; for (const c of ['eps', 'pcie', 'sataP']) R.setEnd(s, c, 'a', false);
  R.setEnd(s, 'atx', 'b', false); assert.equal(R.plugged(s, 'atx', 'a'), true); assert.equal(R.linked(s, 'atx'), false);
  const r = R.canRemove(s, 'psu'); assert.equal(r.ok, false); assert.deepEqual(r.target, { kind: 'cable', id: 'atx', end: 'a' });
  R.setEnd(s, 'atx', 'a', false); assert.equal(R.canRemove(s, 'psu').ok, true); assert.deepEqual(R.endsOf('cpuFan'), ['b']);
});
