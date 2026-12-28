// Postes de travail des salles Réseaux et Big Data : un bureau, un PC, une chaise. On s'assoit, et son écran s'ouvre en grand (bureau.js).
import { TransformNode, Vector3, Matrix } from './babylon.js';
import { screen } from './stage.js';
import { M, txt } from './materials.js';
import { bench, monitor } from './room.js';
import { rj45, iec } from './rack.js';
import { Moule } from './moules.js';
import { prompt } from './windows.js';

const H = Math.PI / 2, EW = 0.5325, EH = 0.2995, MONO = 'Menlo,Consolas,monospace';
/** Cotes d'un poste. p : { x, z, m }, milieu du bureau ; m : 1, tour à droite de l'écran, -1 à gauche. On s'assoit au sud, face au nord */
const tour = (p) => p.x + 0.5 * p.m, ecranDe = (p) => [p.x - 0.1 * p.m, 1.216, p.z + 0.1115], chaiseDe = (p) => ({ x: p.x - 0.1 * p.m, z: p.z - 0.82 });
/** Prise réseau et prise électrique, à l'arrière de la tour */
export const priseReseau = (p) => ({ p: [tour(p) - 0.045, 1.11, p.z + 0.326], ry: Math.PI });
export const priseSecteur = (p) => [tour(p) + 0.035, 0.945, p.z + 0.326];
/** Place prise au sol, et volumes que les câbles ne traversent pas */
export const emprise = (L) => ({ boxes: L.map((p) => [p.x - 0.7, p.z - 0.4, p.x + 0.7, p.z + 0.4]), discs: L.map((p) => { const c = chaiseDe(p); return [c.x, c.z, 0.24]; }) });
export const volumes = (L) => L.flatMap((p) => [[p.x - 0.7, 0.868, p.z - 0.4, p.x + 0.7, 0.9, p.z + 0.4], [tour(p) - 0.09, 0.9, p.z - 0.08, tour(p) + 0.09, 1.302, p.z + 0.322]]);

function pc(q, m) {
  monitor(q, -0.1 * m, 0.9, 0.1); q.box(M.plastic, [0.42, 0.014, 0.13], [-0.1 * m, 0.908, -0.2], { c: '#202327', b: 0.004 }); for (let j = 0; j < 4; j++) for (let i = 0; i < 14; i++) q.box(M.plastic, [0.024, 0.006, 0.022], [-0.1 * m - 0.183 + i * 0.0282, 0.918, -0.242 + j * 0.028], { c: '#343a3f', b: 0.002 }); q.sphere(M.plastic, [0.06, 0.036, 0.1], [0.3 - 0.1 * m, 0.913, -0.2], { c: '#1d2023' });
  const tx = 0.5 * m, tz = 0.12, bk = 0.32; q.box(M.paint, [0.18, 0.4, 0.4], [tx, 1.102, tz], { c: '#1d2226', b: 0.005 }); q.box(M.grille, [0.12, 0.26, 0.002], [tx, 1.1, tz - 0.201], { b: 0 }); q.cyl(M.metal, 0.016, 0.004, [tx, 1.265, tz - 0.202], { ax: 'z', c: '#d5dadd' });
  // face arrière : connecteurs, ventilateur, équerres, alimentation
  q.box(M.metal, [0.168, 0.386, 0.002], [tx, 1.102, bk], { c: '#9aa1a6', b: 0 }); q.box(M.metal, [0.044, 0.16, 0.003], [tx - 0.045, 1.175, bk + 0.001], { c: '#c3c9cd', b: 0 }); q.box(M.plastic, [0.012, 0.028, 0.006], [tx - 0.045, 1.235, bk + 0.003], { c: '#1a1d20' }); for (let i = 0; i < 4; i++) q.box(M.plastic, [0.0065, 0.0135, 0.005], [tx - 0.054 + (i % 2) * 0.018, 1.205 - (i >> 1) * 0.02, bk + 0.003], { c: '#1a4fa0', b: 0 }); ['#3aa76d', '#2f7fd0', '#d06a8a'].forEach((c, i) => q.cyl(M.plastic, 0.0085, 0.005, [tx - 0.045, 1.155 - i * 0.012, bk + 0.003], { ax: 'z', c, t: 12 })); rj45(q, tx - 0.045, 1.11, bk + 0.003, Math.PI);
  q.torus(M.metal, 0.09, 0.003, [tx + 0.035, 1.21, bk + 0.003], { ax: 'z', t: 20 }); q.box(M.plastic, [0.09, 0.09, 0.001], [tx + 0.035, 1.21, bk + 0.001], { c: '#0c0e0f', b: 0 }); for (const a of [0.03, 0.06]) q.torus(M.metal, a, 0.002, [tx + 0.035, 1.21, bk + 0.003], { ax: 'z', t: 14 }); for (let i = 0; i < 4; i++) q.box(M.metal, [0.09, 0.011, 0.002], [tx + 0.02, 1.075 - i * 0.02, bk + 0.002], { c: '#7f878d', b: 0 }); q.box(M.paint, [0.14, 0.07, 0.003], [tx, 0.945, bk + 0.001], { c: '#24292d', b: 0 }); iec(q, tx + 0.035, 0.945, bk + 0.004, Math.PI);
}
function chaise(q) { q.cyl(M.rubber, 0.42, 0.06, [0, 0.48, 0], { c: '#2b3a48', t: 28 }); q.box(M.rubber, [0.4, 0.42, 0.05], [0, 0.82, -0.21], { c: '#2b3a48', b: 0.02 }); q.box(M.metal, [0.05, 0.22, 0.02], [0, 0.56, -0.2], { c: '#30363a' }); q.cyl(M.metal, 0.05, 0.36, [0, 0.27, 0], { c: '#30363a' }); for (let i = 0; i < 5; i++) { const t = (i / 5) * 6.283; q.box(M.metal, [0.28, 0.025, 0.035], [Math.cos(t) * 0.14, 0.08, Math.sin(t) * 0.14], { c: '#30363a', r: [0, -t, 0] }); q.sphere(M.rubber, [0.05, 0.05, 0.05], [Math.cos(t) * 0.27, 0.027, Math.sin(t) * 0.27], { c: '#111', t: 5 }); } }

/** Image d'un écran vu dans la salle : bureau et terminal du poste */
export function imagePC(c, w, h, m, teinte = ['#1d4a63', '#3f8f9c'], pied = '') {
  if (!m.on) { c.fillStyle = '#050607'; c.fillRect(0, 0, w, h); return; } fond(c, w, h, m, 'Terminal', teinte, pied); c.fillStyle = '#0f1724'; c.fillRect(40, 58, w - 80, h - 118);
  [...m.term.out.slice(-17), prompt(m)].slice(-17).forEach((x, n) => { const e = x[0] === '\x01'; txt(c, (e ? x.slice(1) : x).replace(/\t/g, '  ').slice(0, 82), 54, 78 + n * 26, 18, { f: MONO, c: e ? '#ff8d80' : '#e4e9ee' }); });
}
export function fond(c, w, h, m, titre, teinte = ['#1d4a63', '#3f8f9c'], pied = '') { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, teinte[0]); g.addColorStop(1, teinte[1]); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#e6edf1'; c.fillRect(0, h - 38, w, 38); txt(c, m.nom, w - 16, h - 18, 22, { a: 'right', c: '#1c2429', w: 600 }); txt(c, 'Démarrer', 16, h - 18, 22, { c: '#1c2429', w: 600 }); if (pied) txt(c, pied, w / 2, h - 18, 20, { a: 'center', c: '#1c2429' }); c.fillStyle = '#d3e1ec'; c.fillRect(40, 24, w - 80, 34); txt(c, titre, 56, 42, 21, { c: '#1c2429', w: 600 }); }

/** Tous les postes d'une salle.
 *  o : { image(c, w, h, i), signe(i) : ce qui fait redessiner l'écran, options(i) : pour bureau.js, assis(i) : appelé une fois en place } */
export class Postes {
  constructor(st, g, L, o) {
    Object.assign(this, { st, o, i: null }); const sc = st.scene, k = (this.k = st.low ? 0.5 : 1), mp = Object.fromEntries([1, -1].filter((m) => L.some((p) => p.m === m)).map((m) => [m, new Moule(sc, 'pc' + m, (q) => pc(q, m))])), mc = new Moule(sc, 'chaise', chaise);
    this.P = L.map((p, i) => {
      g.push([p.x, 0, p.z]); bench(g, 0, 0, 1.4, 0.8, false); g.pop(); const meta = { kind: 'poste', id: i }, ms = mp[p.m].pose(st.world, meta, { pos: [p.x, 0, p.z], fixe: true }), E = ecranDe(p), C = chaiseDe(p), n = new TransformNode('chaise' + i, sc); n.parent = st.world; n.position.set(C.x, 0, C.z); n.siege = new Vector3(C.x, 1.1, C.z); const cs = mc.pose(n, { kind: 'chaise', id: i });
      st.map['poste' + i] = ms; st.map['chaise' + i] = cs;
      const vise = (x, z, eye, bord, debout) => { const d = [E[0] - x, E[1] - eye, E[2] - z], l = Math.hypot(...d); return { x, z, eye, bord, debout, a: Math.atan2(-d[2], -d[0]), b: Math.acos(-d[1] / l) }; };
      return { ...p, E, chaise: n, ms: [...ms, ...cs], S: screen(sc, 'ecran' + i, EW, EH, 1024 * k, 576 * k, E, { meta }), assis: vise(C.x, C.z + 0.1, 1.19, { x: C.x - 0.56 * p.m, z: C.z - 0.05 }), epaule: vise(C.x + 0.5 * p.m, C.z - 0.12, 1.52, { x: C.x + 0.6 * p.m, z: C.z - 0.25 }, true) };
    });
  }
  get meshes() { return this.P.flatMap((p) => p.ms); }
  /** Va jusqu'à la chaise en marchant, s'assoit, puis l'écran s'agrandit */
  asseoir(i) {
    const st = this.st, w = st.walk, p = this.P[i]; if (!p) return; if (st.xrOn) return st.select({ kind: 'poste', id: i }); if (w.seat) { if (this.i === i) return w.seat.t >= 1 ? this.ecran() : null; this.i = null; return w.lever(() => this.asseoir(i)); }
    const c = p.chaise.position, qui = st.pres.pres(c.x, c.z, 0.4); st.fly = null; st.hover(null); st.hand.release(true); this.i = i;
    if (qui) st.say(`${qui.name} est déjà assis à cette place : vous regardez par-dessus son épaule.`, 'info'); w.install(qui ? p.epaule : p.assis, () => { st.coach.did('assis', { i }); this.o.assis?.(i); st.refresh(); this.ecran(); }); st.refresh();
  }
  lever() { const st = this.st; if (st.bureau?.ici) return st.bureau.reduire(() => this.lever()); this.i = null; st.walk.lever(); st.refresh(); }
  /** Touche E : se lever, ou s'asseoir à la chaise la plus proche */
  bascule() { if (this.st.walk.seat) return this.lever(); const c = this.st.cam.globalPosition, d = (p) => Math.hypot(p.chaise.position.x - c.x, p.chaise.position.z - c.z); this.asseoir(this.P.map((p, i) => [d(p), i]).sort((a, b) => a[0] - b[0])[0][1]); }
  /** Rectangle occupé par la dalle à l'écran, en pixels de la page : l'agrandissement part de là */
  dalle(i) {
    const { st } = this, [X0, Y0, Z0] = this.P[i].E, e = st.engine, c = st.cam, k = e.getHardwareScalingLevel(), w = e.getRenderWidth(), h = e.getRenderHeight(), P = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => Vector3.Project(new Vector3(X0 + (a * EW) / 2, Y0 + (b * EH) / 2, Z0), Matrix.Identity(), st.scene.getTransformMatrix(), c.viewport.toGlobal(w, h))), X = P.map((p) => p.x * k), Y = P.map((p) => p.y * k), x = Math.min(...X), y = Math.min(...Y); return { x, y, w: Math.max(...X) - x, h: Math.max(...Y) - y };
  }
  ecran() { const st = this.st, i = this.i; return import('./bureau.js').then((b) => { if (!st.walk.seat || st.xrOn || st.hud.modal || this.i !== i || i == null) return; b.ouvrir(st, i, { de: () => this.dalle(i), lever: () => this.lever(), client: () => null, ...this.o.options?.(i) }); st.mv = false; st.hover(null); }, () => st.say('L’écran n’a pas pu se charger.', 'warn')); }
  sync(r) {
    const { st, k } = this; this.P.forEach((p, i) => { const j = JSON.stringify(this.o.signe(i)); if (p.j === j) return; p.j = j; p.S.draw((c) => { c.save(); c.scale(k, k); this.o.image(c, 1024, 576, i); c.restore(); }); });
    if (st.bureau?.ici) { if (r) st.bureau.recu(r); else st.bureau.maj(); }
  }
  /** La chaise pivote avec la personne assise */
  frame(dt) { const { st } = this, w = st.walk; if (this.i != null && !w.seat && !w.auto) this.i = null; this.P.forEach((p, i) => { const c = i === this.i && w.seat && !w.seat.debout && w.seat.t > 0.6, y = c ? Math.atan2(-Math.cos(st.cam.alpha), -Math.sin(st.cam.alpha)) : 0, r = p.chaise.rotation; if (Math.abs(r.y - y) > 1e-3) st.eveil = 0.2, r.y += Math.atan2(Math.sin(y - r.y), Math.cos(y - r.y)) * (1 - Math.exp(-dt * 7)); }); }
}
