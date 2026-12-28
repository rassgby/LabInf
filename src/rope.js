// Câbles souples : corde simulée (Verlet), fiches aux deux bouts, prises, sol et meubles. Chaque poste calcule la sienne.
import { Vector3, Quaternion, MeshBuilder, TransformNode, Matrix } from './babylon.js';
import { Geo } from './geo.js';
import { M, pbr } from './materials.js';
import { pos, place } from './links.js';
import { Moule } from './moules.js';

const V = (a) => new Vector3(...a), DT = 1 / 90, FWD = Vector3.Forward(), rot = (q, v) => v.rotateByQuaternionToRef(q, new Vector3()), yaw = (r) => Quaternion.RotationYawPitchRoll(r, 0, 0);
export const look = (d) => Quaternion.RotationYawPitchRoll(Math.atan2(d.x, d.z), -Math.asin(Math.max(-1, Math.min(1, d.y))), 0);
/** Obstacles : boîtes [x0, y0, z0, x1, y1, z1] */
export const solids = { list: [] };
/** Distance jusqu'au premier obstacle le long d'un rayon */
export function hitSolid(o, d, max = 9) { let best = max; for (const b of solids.list) { let a = 0, c = best, ok = true; for (const [k, i] of [['x', 0], ['y', 1], ['z', 2]]) { if (Math.abs(d[k]) < 1e-6) { if (o[k] < b[i] || o[k] > b[i + 3]) ok = false; continue; } const t0 = (b[i] - o[k]) / d[k], t1 = (b[i + 3] - o[k]) / d[k]; a = Math.max(a, Math.min(t0, t1)); c = Math.min(c, Math.max(t0, t1)); } if (ok && a <= c && a > 0) best = a; } if (d.y < -1e-4) best = Math.min(best, -o.y / d.y); return best; }
/** Hauteur de la surface sous un point */
export const under = (p) => { let y = 0; for (const b of solids.list) if (p.x > b[0] && p.x < b[3] && p.z > b[2] && p.z < b[5] && b[4] <= p.y + 0.05 && b[4] > y) y = b[4]; return y; };

export class Rope {
  constructor(st, id, len, r, mat, plugs, tail) {
    Object.assign(this, { st, id, len, r, mat, plugs, tail }); this.n = Math.max(12, Math.min(44, Math.round(len / 0.055))); this.seg = len / (this.n - 1); this.x = new Float64Array(this.n * 3); this.o = new Float64Array(this.n * 3); this.pin = [null, null]; this.sleep = true; this.age = 0; this.acc = 0; this.path = Array.from({ length: (this.n - 1) * 3 + 1 }, () => new Vector3());
  }
  at(i) { return new Vector3(this.x[i * 3], this.x[i * 3 + 1], this.x[i * 3 + 2]); }
  put(i, v) { for (const [k, q] of [[0, v.x], [1, v.y], [2, v.z]]) this.x[i * 3 + k] = this.o[i * 3 + k] = q; }
  /** Point de départ du câble derrière une fiche, puis un second point qui impose sa direction */
  root(e, k = 0) { const p = this.pin[e]; return p.p.add(rot(p.q, FWD).scale(-this.tail[e] - k * this.seg * 0.8)); }
  pinIn() { for (const e of [0, 1]) if (this.pin[e]) { this.put(e ? this.n - 1 : 0, this.root(e)); this.put(e ? this.n - 2 : 1, this.root(e, 1)); } }
  wake() { this.sleep = false; this.age = 0; this.calm = 0; this.k = 0; }
  /** Obstacles à portée du câble : inutile de tester toute la salle à chaque pas */
  voisins() { const { x } = this, a = [9e9, 9e9, 9e9], b = [-9e9, -9e9, -9e9]; for (let i = 0; i < x.length; i += 3) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], x[i + k]); b[k] = Math.max(b[k], x[i + k]); } this.pres = solids.list.filter((s) => s[0] < b[0] + 0.3 && s[3] > a[0] - 0.3 && s[1] < b[1] + 0.3 && s[4] > a[1] - 0.3 && s[2] < b[2] + 0.3 && s[5] > a[2] - 0.3); }
  /** Pose de départ : tendu mou entre deux points, ou enroulé */
  lay(a, b) { const D = Vector3.Distance(a, b), sag = Math.sqrt(Math.max(0, 0.375 * Math.max(D, 0.05) * (this.len - D))); for (let i = 0; i < this.n; i++) { const k = i / (this.n - 1), v = Vector3.Lerp(a, b, k); v.y = Math.max(0.01, v.y - Math.min(sag, 0.5) * 4 * k * (1 - k)); v.z += Math.sin(k * Math.PI) * 0.01; this.put(i, v); } this.pinIn(); }
  coil(c) { let t = 0; for (let i = 0; i < this.n; i++) { const R = 0.075 + 0.045 * (i / this.n); this.put(i, new Vector3(c.x + Math.cos(t) * R, c.y + this.r + (i / this.n) * 0.016, c.z + Math.sin(t) * R)); t += this.seg / R; } this.sleep = true; }
  step() {
    const { x, o, n, seg, r } = this, a = this.pin[0] ? 2 : 0, z = this.pin[1] ? n - 2 : n, W = (i) => (i >= a && i < z ? 1 : 0); let mv = 0; if (!this.pres || (this.k = (this.k || 0) + 1) % 8 === 1) this.voisins();
    for (let i = a; i < z; i++) for (let k = 0; k < 3; k++) { const j = i * 3 + k, v = (x[j] - o[j]) * 0.972; o[j] = x[j]; x[j] += v + (k === 1 ? -9.81 * DT * DT : 0); }
    this.pinIn();
    for (let it = 0; it < 14; it++) {
      for (let g = 1; g <= 2; g++) for (let i = 0; i < n - g; i++) { const p = i * 3, q = (i + g) * 3, dx = x[q] - x[p], dy = x[q + 1] - x[p + 1], dz = x[q + 2] - x[p + 2], d = Math.hypot(dx, dy, dz) || 1e-6, L = g === 1 ? seg : seg * 1.72; if (g === 2 && d > L) continue; const wa = W(i), wb = W(i + g), w = wa + wb; if (!w) continue; const f = ((d - L) / d / w) * (g === 1 ? 1 : 0.35); x[p] += dx * f * wa; x[p + 1] += dy * f * wa; x[p + 2] += dz * f * wa; x[q] -= dx * f * wb; x[q + 1] -= dy * f * wb; x[q + 2] -= dz * f * wb; }
      if (it % 4 === 1) for (let i = a; i < z; i++) this.touch(i * 3, r);
    }
    const cut = this.untangle(W);
    for (let i = a; i < z; i++) { const j = i * 3; mv = Math.max(mv, Math.abs(x[j] - o[j]) + Math.abs(x[j + 1] - o[j + 1]) + Math.abs(x[j + 2] - o[j + 2])); } this.age += DT; this.calm = mv < 2.2e-4 && !cut ? (this.calm || 0) + 1 : 0; if (this.calm > 35 || this.age > 7) this.sleep = true;
  }
  /** Un plateau est plus mince qu'un maillon : si le câble passe au travers, il glisse jusqu'au bord libre le plus proche */
  untangle(W) {
    const { x, o, r } = this; let cut = false;
    for (const b of this.pres) { if (b[4] - b[1] > 0.06) continue; const y = (b[1] + b[4]) / 2;
      for (let i = 0; i < this.n - 1; i++) {
        const p = i * 3, q = p + 3, ya = x[p + 1] - y, yb = x[q + 1] - y; if (ya * yb >= 0) continue; const t = ya / (ya - yb), X = x[p] + (x[q] - x[p]) * t, Z = x[p + 2] + (x[q + 2] - x[p + 2]) * t; if (X <= b[0] || X >= b[3] || Z <= b[2] || Z >= b[5]) continue;
        const free = (u, v) => !this.pres.some((c) => c !== b && u > c[0] && u < c[3] && v > c[2] && v < c[5] && y > c[1] && y < c[4]), E = [[X - b[0], 0, -1, free(b[0] - 0.01, Z)], [b[3] - X, 0, 1, free(b[3] + 0.01, Z)], [Z - b[2], 2, -1, free(X, b[2] - 0.01)], [b[5] - Z, 2, 1, free(X, b[5] + 0.01)]].filter((e) => e[3]).sort((e, f) => e[0] - f[0])[0]; if (!E) continue;
        cut = true; const m = Math.min(0.012, E[0] + r + 0.002) * E[2]; for (const [k, j] of [[i, p], [i + 1, q]]) if (W(k)) { x[j + E[1]] += m; o[j + E[1]] += m; }
      } }
    return cut;
  }
  touch(j, r) {
    const { x, o } = this, rub = (f) => { o[j] += (x[j] - o[j]) * f; o[j + 2] += (x[j + 2] - o[j + 2]) * f; o[j + 1] = x[j + 1]; }; if (x[j + 1] < r) { x[j + 1] = r; rub(0.3); }
    for (const b of this.pres) { const px = x[j], py = x[j + 1], pz = x[j + 2]; if (px <= b[0] - r || px >= b[3] + r || py <= b[1] - r || py >= b[4] + r || pz <= b[2] - r || pz >= b[5] + r) continue; const c = [px - b[0] + r, b[3] + r - px, py - b[1] + r, b[4] + r - py, pz - b[2] + r, b[5] + r - pz]; let m = 0; for (let k = 1; k < 6; k++) if (c[k] < c[m]) m = k; if (o[j + 1] >= b[4]) m = 3; x[j + (m >> 1)] += m & 1 ? c[m] : -c[m]; rub(0.3); }
  }
  warm(k = 260) { this.wake(); for (let i = 0; i < k && !this.sleep; i++) this.step(); this.sleep = true; this.draw(); }
  tick(dt) { if (this.sleep) return; this.acc = Math.min(this.acc + dt, DT * 4); while (this.acc >= DT) { this.acc -= DT; this.step(); } this.draw(); }
  draw() {
    const { x, n, path } = this; for (let i = 0; i < n - 1; i++) for (let q = 0; q < 3; q++) { const t = q / 3, P = path[i * 3 + q], c = (k) => { const a = x[Math.max(0, i - 1) * 3 + k], b = x[i * 3 + k], d = x[(i + 1) * 3 + k], e = x[Math.min(n - 1, i + 2) * 3 + k]; return 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t); }; P.set(c(0), c(1), c(2)); } path.at(-1).copyFrom(this.at(n - 1));
    this.tube = MeshBuilder.CreateTube('cordon', { path, radius: this.r, tessellation: 8, updatable: true, instance: this.tube }, this.st.scene); if (!this.tube.material) { this.tube.material = this.mat; this.tube.parent = this.st.world; this.tube.metadata = { kind: 'cable', id: this.id }; this.tube.receiveShadows = true; } this.tube.refreshBoundingInfo();
    for (const e of [0, 1]) { const N = this.plugs[e], p = this.pin[e]; if (p) { N.position.copyFrom(p.p); N.rotationQuaternion.copyFrom(p.q); } else { const a = this.at(e ? n - 1 : 0), d = a.subtract(this.at(e ? n - 3 : 2)).normalize(); N.position.copyFrom(a.add(d.scale(this.tail[e]))); N.position.y = Math.max(under(N.position) + 0.006, N.position.y); N.rotationQuaternion.copyFrom(look(d)); } }
  }
}

/** Fiches : RJ45 à languette, prise électrique C13 (appareil) et C14 (bandeau) */
const PLUG = {
  rj(q, m) { q.box(M.rjc, [0.0117, 0.0082, 0.0215], [0, 0, 0], { b: 0.0008 }); for (let i = 0; i < 8; i++) q.box(M.rjc, [0.0007, 0.0005, 0.007], [-0.0036 + i * 0.00102, 0.0042, 0.0068], { c: '#d9a53a', b: 0 }); q.box(M.rjc, [0.0055, 0.0011, 0.017], [0, -0.0058, -0.002], { r: [0.16, 0, 0], b: 0.0003 }); q.box(m, [0.0128, 0.0105, 0.015], [0, -0.0002, -0.0165], { b: 0.0025 }); q.cyl(m, 0.0072, 0.014, [0, 0, -0.029], { ax: 'z', t: 12 }); },
  c13(q) { const c = '#17191b'; q.box(M.rubber, [0.028, 0.021, 0.03], [0, 0, -0.012], { c, b: 0.004 }); q.box(M.rubber, [0.0235, 0.0165, 0.016], [0, 0, 0.008], { c: '#0c0d0e', b: 0.003 }); q.cyl(M.rubber, 0.017, 0.022, [0, 0, -0.036], { ax: 'z', c, t: 14 }); q.cyl(M.rubber, 0.0115, 0.02, [0, 0, -0.054], { ax: 'z', c, t: 12 }); },
};
PLUG.c14 = PLUG.c13; const TAIL = { rj: 0.036, c13: 0.064, c14: 0.064 }, IN = { rj: 0.011, c13: 0.012, c14: 0.012 }, FLAT = { rj: 0.007, c13: 0.011, c14: 0.011 }, COIL = 0.13, posed = (k) => /^pose/.test(k || '');

/** Tous les cordons d'une salle, reliés à l'état partagé s.cords */
export class Cords {
  /** jacks : { id: { p, ry, t } } (ry = direction d'enfichage) ; def : { id: { color, len, r, home:[x,y,z], ta, tb } } */
  constructor(st, jacks, def, o = {}) {
    Object.assign(this, { st, jacks, def, o }); this.r = {}; const moules = {}; M.rjc ||= pbr('rjClair', { c: '#c9d3d8', r: 0.12 });
    for (const c in def) { const d = def[c], mat = (st['cord' + d.color] ||= pbr('cord' + d.color, { c: d.color, r: 0.46, coat: 0.2 })), t = [d.ta || 'rj', d.tb || 'rj'], plugs = t.map((k, e) => { const N = new TransformNode(`fiche${c}${e}`, st.scene), m = k === 'rj' ? k + d.color : k; N.parent = st.world; N.rotationQuaternion = new Quaternion(); N.ms = (moules[m] ||= new Moule(st.scene, 'fiche' + m, (q) => PLUG[k](q, mat))).pose(N, null); return N; }); this.r[c] = new Rope(st, c, d.len, d.r || 0.0029, mat, plugs, t.map((k) => TAIL[k])); this.r[c].cur = [undefined, undefined]; for (const e of [0, 1]) st.hand.add(this.item(c, e)); }
  }
  pose(j) { const k = this.jacks[j], q = yaw(k.ry); return { p: V(k.p).add(rot(q, FWD).scale(-IN[k.t || 'rj'])), q }; }
  /** Position tenue d'un bout : dans sa prise, ou posé à plat */
  spot(S, k) { return S[k] ? this.pose(S[k]) : posed(place(S, k)) ? { p: V(S['p' + k]), q: yaw(S['r' + k]) } : null; }
  item(c, e) {
    const k = 'ab'[e], R = this.r[c], d = this.def[c], type = d['t' + k] || 'rj', S = () => this.st.s.cords[c], T = this, z = 1 - e, far = (p) => { const v = p.subtract(R.root(z)), l = v.length(), m = d.len * 0.97 - 0.02; return l > m ? R.root(z).add(v.scale(m / l)) : null; };
    return {
      id: `${c}.${k}`, size: 0.014, meshes: R.plugs[e].ms,
      /** Un bout libre se ramasse aussi par le câble : la moitié la plus proche s'il est libre des deux côtés */
      body() { if (S()[k] || R.held?.[e] || R.far?.[e]) return []; const P = R.path, h = P.length >> 1; return S()['ab'[z]] || R.held?.[z] || R.far?.[z] ? P : e ? P.slice(h) : P.slice(0, h); },
      tip: () => [`${d.name}`, S()[k] ? `${this.o.label(S()[k])}. Cliquer ou tirer pour débrancher` : 'Débranché. Cliquer pour le prendre'], pos: () => R.plugs[e].position, axis: 0.035,
      can: () => !S()[k] || !this.o.can || this.o.can(c, k), refuse: () => this.st.do({ t: 'cord', c, e: k, j: null }), tick: () => (R.held ||= [])[e],
      take() { (R.held ||= [])[e] = true; const n = R.plugs[e]; R.pin[e] = { p: n.position.clone(), q: n.rotationQuaternion.clone() }; R.cur[e] = 'main'; R.wake(); if (S()[k]) T.st.do({ t: 'cord', c, e: k, j: null, p: n.position.asArray() }); },
      move(p, q) { R.pin[e] = { p, q }; if (posed(R.cur[z]) && R.pin[z] && far(p)) { const w = R.pin[z].p.asArray(); R.pin[z] = R.cur[z] = null; T.st.do({ t: 'cord', c, e: 'ab'[z], j: null, p: w }); } /* l'autre fiche, simplement posée, suit */ if (R.age > 0.3 || R.sleep) R.wake(); },
      limit(p) { return (R.pin[z] && !posed(R.cur[z]) && far(p)) || p; },
      /** Poser sur une surface { p, b : meuble ou null } : enroulé si l'autre bout est libre, sinon la fiche à plat */
      rest(s, dir) {
        const r = Math.atan2(dir.x, dir.z), q = yaw(r), p = s.p.clone(); if (S()['ab'[z]] || R.held?.[z] || R.far?.[z]) { p.y += FLAT[type]; return this.limit(p) === p ? { p, q, r, label: 'Poser la fiche ici' } : null; }
        if (s.b) for (const [a, i] of [['x', 0], ['z', 2]]) { if (s.b[i + 3] - s.b[i] < 2 * COIL) return null; p[a] = Math.max(s.b[i] + COIL, Math.min(s.b[i + 3] - COIL, p[a])); }
        if (solids.list.some((b) => b !== s.b && b[4] > p.y + 0.01 && b[1] < p.y + 0.03 && p.x > b[0] - COIL && p.x < b[3] + COIL && p.z > b[2] - COIL && p.z < b[5] + COIL)) return null; return { p: p.add(new Vector3(0, 0.03, 0)), q, h: p, label: 'Poser le cordon ici' };
      },
      drop(t, f) { R.held[e] = false; R.wake(); if (!t && f?.h) { const h = pos(f.h.asArray()); T.wind(c, h); T.st.do({ t: 'cord', c, e: k, j: null, h }); } else if (!t && f) { const p = pos(f.p.asArray()); R.pin[e] = { p: V(p), q: f.q }; R.cur[e] = 'pose' + p; T.st.do({ t: 'cord', c, e: k, j: null, p, r: f.r }); } else if (t) { R.pin[e] = T.pose(t.id); R.cur[e] = t.id; T.st.do({ t: 'cord', c, e: k, j: t.id }); } else { const p = R.pin[e].p.asArray(); R.pin[e] = null; R.cur[e] = null; T.st.do({ t: 'cord', c, e: k, j: null, p }); } },
      targets: () => Object.keys(this.jacks).filter((j) => (this.jacks[j].t || 'rj') === type && !this.used.has(j)).map((j) => ({ id: j, ...this.pose(j), label: this.o.label(j) })), out: 0.03,
      remote(p) { if (R.held?.[e]) return; if (p) { const o = R.pin[e]; R.far = R.far || []; R.far[e] = true; R.cur[e] = 'main'; R.pin[e] = o ? { p: Vector3.Lerp(o.p, p.p, 0.5), q: Quaternion.Slerp(o.q, p.q, 0.5) } : p; R.wake(); } else if (R.far?.[e]) { R.far[e] = false; T.sync(true); } },
    };
  }
  /** Le cordon s'enroule là où on le pose */
  wind(c, h, live = true) {
    const R = this.r[c], key = 'rond' + h, a = Float64Array.from(R.x); R.pin = [null, null]; R.cur = [key, key]; R.coil(V(h)); if (!live) { R.draw(); return; } const b = Float64Array.from(R.x);
    const at = (t) => { if (R.cur[0] !== key || R.cur[1] !== key) return; const u = t * t * (3 - 2 * t); for (let i = 0; i < b.length; i++) R.x[i] = R.o[i] = a[i] + (b[i] - a[i]) * u; R.draw(); }; at(0); this.st.tween(0.35, at);
  }
  get used() { const u = new Set(); for (const c in this.st.s.cords) for (const e of 'ab') u.add(this.st.s.cords[c][e]); return u; }
  sync(live) {
    for (const c in this.r) { const R = this.r[c], S = this.st.s.cords[c], H = this.def[c].home; let init = !live || R.cur[0] === undefined, moved = false;
      if (init) { this.st.hand?.forget(c + '.a'); this.st.hand?.forget(c + '.b'); R.held = []; R.pin = [0, 1].map((e) => this.spot(S, 'ab'[e])); R.cur = [place(S, 'a'), place(S, 'b')]; if (S.h) { this.wind(c, S.h, false); continue; } const f = (e) => (R.pin[e] ? R.root(e) : S['p' + 'ab'[e]] ? V(S['p' + 'ab'[e]]) : R.pin[1 - e] ? R.root(1 - e).add(new Vector3(0.05, -0.3, 0)) : null), a = f(0), b = f(1); if (!a && !b) { R.coil(V(H || [0, 0.9, 0])); R.draw(); } else { R.lay(a || b.add(new Vector3(0.2, 0, 0)), b || a.add(new Vector3(0.2, 0, 0))); R.warm(); } continue; }
      if (S.h) { if (![0, 1].some((e) => R.held?.[e] || R.far?.[e]) && (R.cur[0] !== place(S, 'a') || R.cur[1] !== place(S, 'b'))) this.wind(c, S.h); continue; }
      for (const e of [0, 1]) { if (R.held?.[e] || R.far?.[e]) continue; const j = place(S, 'ab'[e]); if (R.cur[e] === j) continue; moved = true; R.cur[e] = j; if (j) { const to = this.spot(S, 'ab'[e]), from = R.pin[e] || { p: R.plugs[e].position.clone(), q: R.plugs[e].rotationQuaternion.clone() }; this.st.tween(0.16, (k) => { if (R.held?.[e] || R.cur[e] !== j) return; R.pin[e] = { p: Vector3.Lerp(from.p, to.p, k), q: Quaternion.Slerp(from.q, to.q, k) }; R.wake(); }); } else R.pin[e] = null; }
      if (moved) R.wake(); }
  }
  tick(dt) { for (const c in this.r) this.r[c].tick(dt); }
  /** Tracé d'un cordon, du bout « from » vers l'autre */
  line(c, from = 'a') { const p = this.r[c].path.map((v) => v.clone()); return from === 'a' ? p : p.reverse(); }
}
