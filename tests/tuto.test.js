import test from 'node:test';
import assert from 'node:assert/strict';
import { TUTOS, Coach, Moves } from '../src/tuto.js';
import * as C from '../src/cluster.js';
import * as N from '../src/network.js';
import * as R from '../src/rules.js';

const APP = ['souris', 'doigt', 'casque'];
/** Salle factice : même contexte que stage.js, sans 3D */
const salle = (id, s, o = {}) => { const st = { s, blk: null, sel: null, scr: { pc1: { node: { position: {} } } }, leds: Array(24).fill([{}]), lcd: { dn1: { node: { position: {} } } } }, x = { st, montre: [], cible: null, tient: null }; const c = new Coach({ ctx: () => ({ st, tient: x.tient, objet: (i) => ({ objet: i }), prise: (i) => ({ prise: i }) }), appareil: () => o.appareil || 'souris', libre: () => o.libre ?? true, hote: () => o.hote ?? true, cible: (p) => { x.cible = p; }, montre: (v, p) => x.montre.push([v, p]), change() {} }); c.start(id); return { c, st, x, M: { bigdata: C, reseaux: N }[id] }; };
const jusqua = (c, id) => { for (let n = 0; c.step && c.step.id !== id && n < 30; n++) c.act('passer'); assert.equal(c.step?.id, id); };
const fini = (c) => { c.tick(0.01); assert.ok(c.ok > 0, `étape ${c.step?.id} non validée`); c.tick(5); };
const geste = (w, a) => { const r = w.M.reduce(w.st.s, a); w.c.did(a.t, { a, r }); return r; };

test('chaque étape a un titre, une fin et une consigne pour chaque appareil', () => {
  for (const [id, T] of Object.entries(TUTOS)) {
    assert.equal(new Set(T.etapes.map((e) => e.id)).size, T.etapes.length, id); assert.ok(T.nom && T.fin);
    for (const e of T.etapes) { assert.ok(e.t && (e.lu || typeof e.fait === 'function'), `${id}/${e.id}`); for (const a of APP) if (!e.sauf?.includes(a)) { const t = e[a] || e.souris; assert.ok(typeof t === 'function' || t.length > 15, `${id}/${e.id}/${a}`); if (a !== 'souris' && typeof t === 'string') assert.ok(!/\bcliquez\b|\[[^\]]+\]|molette/i.test(t), `${id}/${e.id}/${a} parle de souris ou de clavier`); } }
  }
});

test('les mouvements de caméra valident regarder, zoomer, marcher', () => {
  const { c } = salle('bigdata', C.init({ mode: 'libre' })); c.tick(0.1); assert.equal(c.ok, 0); c.moved(0.7, 0, 0); fini(c); assert.equal(c.step.id, 'zoomer'); c.moved(0, 0.7, 0); fini(c); assert.equal(c.step.id, 'marcher'); c.moved(0, 0, 1); fini(c); assert.equal(c.step.id, 'vue'); c.did('view'); fini(c); assert.equal(c.step.id, 'noeud');
});

test('Big Data : les gestes suivent le modèle du cluster jusqu’à la carte finale', () => {
  const w = salle('bigdata', C.init({ mode: 'libre' })), { c, st, x } = w; jusqua(c, 'noeud'); st.sel = { kind: 'node', id: 'dn1' }; fini(c); assert.equal(c.step.id, 'disque');
  x.tient = 'disk.dn1-1'; geste(w, { t: 'disk', d: 'dn1-1', at: null, p: [0, 0, 0] }); fini(c); assert.equal(c.step.id, 'poser'); x.tient = null; fini(c); assert.equal(c.step.id, 'copier');
  const b = C.BLOCKS.find((k) => C.live(st.s, k).length === 2); assert.match(c.text(), new RegExp(`Bloc ${b[1]}`)); assert.equal(c.step.ui(c.c()), `#steps [data-act="block:${b}"]`); st.blk = b; const noeuds = [...c.step.ui(c.c()).matchAll(/node:(\w+)/g)].map((m) => m[1]); assert.ok(noeuds.length); for (const n of noeuds) assert.ok(!st.s.blocks[b].includes(n) && C.room(st.s, n).length);
  geste(w, { t: 'copy', b, n: noeuds[0], from: C.live(st.s, b)[0] }); fini(c); assert.equal(c.step.id, 'remettre'); assert.match(c.text(), /reprendre/); x.tient = 'disk.dn1-1'; assert.match(c.text(), /logement vide/); c.tick(0.01); assert.deepEqual(x.cible, { prise: 'dn1.1' });
  geste(w, { t: 'disk', d: 'dn1-1', at: 'dn1.1' }); x.tient = null; fini(c); assert.equal(c.step.id, 'debrancher'); const j = st.s.cords.e_dn1.a; geste(w, { t: 'cord', c: 'e_dn1', e: 'a', j: null, p: [0, 0, 0] }); fini(c); assert.equal(c.step.id, 'brancher'); geste(w, { t: 'cord', c: 'e_dn1', e: 'a', j }); fini(c); assert.equal(c.step.id, 'bouton');
  geste(w, { t: 'btn', n: 'dn3' }); c.tick(0.1); assert.equal(c.ok, 0, 'éteindre ne suffit pas'); geste(w, { t: 'btn', n: 'dn3' }); fini(c); assert.equal(c.step.id, 'assise'); c.did('assis'); fini(c); assert.ok(c.end); assert.ok(c.view().b.some((k) => k.id === 'start:parcours'));
});

test('Réseaux : ping, débranchement et rebranchement réels', () => {
  const w = salle('reseaux', N.init({})), { c, st } = w; jusqua(c, 'poste'); st.sel = { kind: 'pc', id: 'pc1' }; fini(c); geste(w, { t: 'run', h: 'pc1', c: 'ping 192.168.30.10' }); fini(c); assert.equal(c.step.id, 'debrancher');
  const j = st.s.cords.p1.b; assert.equal(j, 'sw1', 'la fiche désignée est bien sur le port 1'); geste(w, { t: 'cord', c: 'p1', e: 'b', j: null, p: [0, 0, 0] }); fini(c); assert.equal(c.step.id, 'brancher'); geste(w, { t: 'cord', c: 'p1', e: 'b', j }); fini(c); assert.equal(c.step.id, 'port'); assert.ok(N.allGood(st.s)); st.sel = { kind: 'port', id: 7 }; fini(c); st.sel = { kind: 'plan', id: 'plan' }; fini(c); assert.ok(c.end);
});

test('pendant une séance d’équipe, un invité ne touche pas au matériel', () => {
  for (const id of ['bigdata', 'reseaux']) { const { c } = salle(id, id === 'bigdata' ? C.init({ mode: 'libre' }) : N.init({}), { libre: false, hote: false }); for (let n = 0; c.step && n < 30; n++) { assert.ok(!c.step.mains, `${id}/${c.step.id}`); c.act('passer'); } assert.ok(c.end); assert.match(c.view().text, /hôte/); assert.equal(c.view().b.length, 1); }
});

test('en casque, pas d’étape de zoom ; quitter arrête tout', () => {
  const { c, x } = salle('reseaux', N.init({}), { appareil: 'casque' }); const vus = []; for (let n = 0; c.step && n < 30; n++) { vus.push(c.step.id); assert.ok(!/\[|\]/.test(c.view(true).text)); c.act('passer'); } assert.ok(!vus.includes('zoomer') && !vus.includes('vue')); c.start('reseaux'); jusqua(c, 'poste'); c.tick(0.1); assert.ok(x.cible); c.act('quitter'); assert.equal(c.on, false); assert.equal(x.cible, null); assert.equal(c.view(), null);
});

test('Architecture : l’ordre respecte les règles de sécurité et de montage', () => {
  const s = R.createState(), ids = TUTOS.architecture.etapes.map((e) => e.id), avant = (a, b) => assert.ok(ids.indexOf(a) < ids.indexOf(b), `${a} avant ${b}`); avant('cordon', 'visser'); avant('visser', 'panneau'); avant('panneau', 'fiche'); avant('panneau', 'coucher'); avant('coucher', 'vis'); avant('ram', 'remonter');
  s.strap = true; assert.ok(!R.canRemove(s, 'panel').ok); s.cables.cord = s.far.cord = false; for (const k of ['panel:0', 'panel:1']) { assert.ok(R.canScrew(s, k).ok); s.screws[k] = false; } assert.ok(R.canRemove(s, 'panel').ok); s.parts.panel = null; s.upright = false; assert.ok(R.canScrew(s, 'gpu:0').ok); assert.ok(R.canRemove(s, 'ram1').ok);
});

test('la caméra est mesurée à la souris et en casque, sans compter vols automatiques ni tremblements', () => {
  const { c } = salle('reseaux', N.init({})), m = new Moves(c), w = { on: false, v: { x: 0, z: 0 } }, z = { left: 0 }, cam = { alpha: 0, beta: 1, radius: 4, globalPosition: { x: 0, z: 0 } }, pas = (o, fly) => { Object.assign(cam, o); m.tick(0.02, cam, w, z, fly, false); };
  pas({}); pas({ alpha: 0.5 }); assert.ok(Math.abs(c.look - 0.5) < 1e-9); pas({ alpha: 2 }, true); pas({}); assert.ok(Math.abs(c.look - 0.5) < 1e-9, 'vol automatique ignoré'); pas({ radius: 2 }); assert.ok(c.zoom > 0.6); w.on = true; w.v = { x: 0, z: 2 }; pas({}); pas({}); assert.ok(Math.abs(c.walk - 0.04) < 1e-9);
  let a = 0; const x = { globalPosition: { x: 0, z: 0 }, getForwardRay: () => ({ direction: { x: Math.cos(a), y: 0, z: Math.sin(a) } }) }, xr = () => m.tick(0.014, x, w, z, false, true), avant = c.look; xr(); for (let i = 0; i < 500; i++) { a += i % 2 ? 0.002 : -0.002; xr(); } assert.equal(c.look, avant, 'tremblements ignorés'); for (let i = 0; i < 20; i++) { a += 0.04; xr(); } assert.ok(c.look > avant + 0.7);
});
