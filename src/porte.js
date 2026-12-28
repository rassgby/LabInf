// Portes du bâtiment : le battant, son cadre, et le passage d'un lieu à l'autre (à pied, au clic ou au clavier).
import { TransformNode, Texture } from './babylon.js';
import { Geo } from './geo.js';
import { M, pbr } from './materials.js';
import { SUBJECTS } from './subjects.js';
import { NOM, cap, devant, aPortee, pousse } from './batiment.js';

const H = Math.PI / 2, W = 0.88, HT = 2.03, FACE = { nord: 0, est: H, sud: Math.PI, ouest: -H };
/** Mur plat percé d'ouvertures. cote : mur nord, est, sud ou ouest de la pièce ; de a à b le long du mur ; trous : [[u0, u1, y0, y1]] */
export function mur(g, mat, cote, c, a, b, h, trous = [], y = 0) {
  const ns = cote === 'nord' || cote === 'sud', q = (u0, u1, y0, y1) => { if (u1 - u0 < 1e-3 || y1 - y0 < 1e-3) return; const u = (u0 + u1) / 2, v = (y0 + y1) / 2; g.quad(mat, [u1 - u0, y1 - y0], ns ? [u, v, c] : [c, v, u], { r: [-H, FACE[cote], 0] }); };
  let u = a; for (const [u0, u1, y0, y1] of [...trous].sort((p, r) => p[0] - r[0])) { q(u, u0, y, h); q(u0, u1, y, y0); q(u0, u1, y1, h); u = u1; } q(u, b, y, h);
}
/** Ouverture à prévoir dans le mur pour une porte dont l'axe est en u */
export const trou = (u) => [u - W / 2 - 0.04, u + W / 2 + 0.04, 0, HT + 0.05];
/** Repère d'une porte : -z vers celui qui arrive, +x à sa droite */
export const sens = (p) => Math.atan2(-p.n[0], -p.n[1]);
const photo = (id, scene, vue) => (M[(vue ? 'vue_' : 'photo_') + id] ||= (() => { const t = new Texture(SUBJECTS[id][vue ? 'vue' : 'img'], scene, false, true, Texture.TRILINEAR_SAMPLINGMODE); t.anisotropicFilteringLevel = 8; const m = pbr((vue ? 'vue_' : 'photo_') + id, { c: '#000000', r: 0.5, emTex: t, noShadow: true }); m.emissiveIntensity = 0.85; return m; })());
export { photo };

/** Porte battante. p : { id, x, z, n } ; c : couleur du battant. Derrière, la photo du lieu où elle mène */
export function battant(scene, parent, p, c = '#c8d0d3') {
  const N = new TransformNode('porte_' + p.id, scene), L = new TransformNode('battant_' + p.id, scene), g = new Geo(), q = new Geo(), meta = { kind: 'porte', id: p.id }; N.parent = parent; N.position.set(p.x, 0, p.z); N.rotation.y = sens(p); L.parent = N; L.position.set(-W / 2, 0, 0.035);
  for (const s of [-1, 1]) { g.box(M.gloss, [0.06, HT + 0.08, 0.17], [s * (W / 2 + 0.03), (HT + 0.08) / 2, 0.055], { c: '#7d8f9a', b: 0.004 }); } g.box(M.gloss, [W + 0.12, 0.06, 0.17], [0, HT + 0.05, 0.055], { c: '#7d8f9a', b: 0.004 }); g.box(M.metal, [W, 0.008, 0.16], [0, 0.004, 0.06], { c: '#9aa1a6', b: 0.002 });
  g.quad(photo(p.id === 'hall' ? 'batiment' : p.id, scene, true), [3.4, 2.55], [0, 1.2, 1.05], { r: [-H, 0, 0] });
  // battant : montants, traverses, oculus vitré, béquille, plaque de propreté, ferme-porte
  const o = [0.56, 0.72, 0.95, 1.75], T = 0.044, b = (x0, x1, y0, y1) => q.box(M.gloss, [x1 - x0, y1 - y0, T], [(x0 + x1) / 2, (y0 + y1) / 2, 0], { c, b: 0 }); b(0.004, o[0], 0.01, HT); b(o[1], W - 0.004, 0.01, HT); b(o[0], o[1], 0.01, o[2]); b(o[0], o[1], o[3], HT);
  q.box(M.glass, [o[1] - o[0], o[3] - o[2], 0.008], [(o[0] + o[1]) / 2, (o[2] + o[3]) / 2, 0], { b: 0 }); for (const s of [-1, 1]) { q.box(M.metal, [0.045, 0.2, 0.006], [W - 0.07, 1.02, s * (T / 2 + 0.003)], { c: '#c9ced2', b: 0.002 }); q.cyl(M.chrome, 0.02, 0.05, [W - 0.07, 1.05, s * (T / 2 + 0.028)], { ax: 'z' }); q.box(M.chrome, [0.13, 0.018, 0.016], [W - 0.125, 1.05, s * (T / 2 + 0.05)], { b: 0.006 }); q.box(M.metal, [W - 0.12, 0.22, 0.002], [W / 2, 0.14, s * (T / 2 + 0.001)], { c: '#b4babe', b: 0 }); }
  q.box(M.metal, [0.24, 0.055, 0.045], [0.2, HT - 0.07, -(T / 2 + 0.022)], { c: '#8c9399', b: 0.004 });
  const cadre = g.build('cadre_' + p.id, N, scene, null), ms = q.build('battant_' + p.id, L, scene, meta, { noCast: true }); for (const m of [...cadre, ...ms]) m.castShadow = false;
  return { ...p, node: N, ms, ouvre: (k) => { L.rotation.y = -1.45 * k * k * (3 - 2 * k); } };
}

let appris = false;
/** Passage d'un lieu à l'autre. bat.aller(id) : change de lieu */
export class Passage {
  constructor({ cam, walk, portes, bat, audio, dire, modal }) { Object.assign(this, { cam, walk, portes, bat, audio, dire, modal }); this.en = null; this.t = 0; }
  /** Porte devant soi, à portée de main : on la regarde, on ne lui tourne pas le dos */
  get pres() { const c = this.cam, t = c.target; return this.walk.on && !this.walk.seat ? this.portes.find((p) => aPortee(p, t) && Math.cos(c.alpha) * p.n[0] + Math.sin(c.alpha) * p.n[1] > 0.5) : null; }
  tip(id) { return [id === 'hall' ? 'Porte du couloir' : NOM[id], 'Cliquer pour y aller']; }
  /** Va jusqu'à la porte, puis la franchit */
  franchir(id) { const p = this.portes.find((q) => q.id === id); if (!p || this.en) return; if (!this.walk.on) return this.ouvrir(p); this.walk.rejoindre(devant(p, 0.7), () => this.ouvrir(p)); }
  ouvrir(p) { if (this.en) return; const c = this.cam; this.walk.fige = this.walk.on; this.audio.init(); this.audio.porte(); this.en = { p, t: 0, x: c.target.x, z: c.target.z, a: c.alpha, b: c.beta, f: c.fov }; }
  tick(dt) {
    const E = this.en, c = this.cam, W = this.walk; if (!E) {
      const p = this.pres; if (!p) { this.t = 0; return; } if (!appris) { appris = true; this.dire('Pour passer la porte : avancez contre elle, cliquez dessus, ou appuyez sur E.'); }
      this.t = !W.auto && !this.modal() && pousse(p, c.target, W.veut) ? this.t + dt : 0; if (this.t > 0.22) this.ouvrir(p); return;
    }
    E.t = Math.min(1, E.t + dt / 0.95); const k = Math.min(1, E.t * 1.5); E.p.ouvre(k); if (W.on) { const e = E.t * E.t * (3 - 2 * E.t), [nx, nz] = E.p.n, a = cap(-nx, -nz), m = Math.max(0, E.t * 1.4 - 0.4); c.alpha = E.a + Math.atan2(Math.sin(a - E.a), Math.cos(a - E.a)) * e; c.beta = E.b + (1.54 - E.b) * e; c.fov = E.f + (W.fov - E.f) * e; c.target.x = E.x + (E.p.x - nx * 0.1 - E.x) * m * m; c.target.z = E.z + (E.p.z - nz * 0.1 - E.z) * m * m; }
    if (E.t > 0.45 && !E.parti) { E.parti = true; this.bat.aller(E.p.id); }
  }
}
