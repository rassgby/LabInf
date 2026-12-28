// Déplacement libre dans la salle : marche à hauteur d'homme et collisions (vue du dessus).
import { Vector3 } from './babylon.js';
import { addEventListener, enPartant } from './vie.js';
import { PLAN as ATELIER } from './tables.js';

const R = 0.24, EYE = 1.65, NEAR = 0.01; // NEAR : la tête pivote sur place ; plus grand, le regard décrirait un cercle
const BRAS = 0.75, HAUT = 1.72, BAS = 1, CHAMP = [0.14, 1.1]; // se pencher : écart entre les pieds et les yeux, hauteurs d'yeux possibles, champ de vision
let ROOM = ATELIER.room, BOXES = ATELIER.boxes, DISCS = ATELIER.discs, TOURNES = [];
/** Plan de la salle vue du dessus : murs, meubles [x0, z0, x1, z1], objets ronds [x, z, rayon], blocs de biais { x, z, r : angle, b : [x0, z0, x1, z1] dans leur repère } */
export const setPlan = (o = ATELIER) => { ROOM = o.room || ROOM; BOXES = o.boxes || []; DISCS = o.discs || []; TOURNES = o.tournes || []; };
/** Toute la salle glisse : on a changé de table (voir atelier.js) */
export const glisse = (dx, dz) => { ROOM = { x0: ROOM.x0 + dx, x1: ROOM.x1 + dx, z0: ROOM.z0 + dz, z1: ROOM.z1 + dz }; BOXES = BOXES.map(([a, b, c, d]) => [a + dx, b + dz, c + dx, d + dz]); DISCS = DISCS.map(([x, z, r]) => [x + dx, z + dz, r]); };

export const inRoom = (x, z, m = 0.1) => x > ROOM.x0 + m && x < ROOM.x1 - m && z > ROOM.z0 + m && z < ROOM.z1 - m;

/** Repousse un point (x,z) hors des murs et des meubles */
export function resolve(p) {
  for (let n = 0; n < 4; n++) {
    for (const [cx, cz, r] of DISCS) { const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz) || 1e-4, m = r + R; if (d < m) { p.x = cx + (dx / d) * m; p.z = cz + (dz / d) * m; } }
    for (const [x0, z0, x1, z1] of BOXES) {
      const a = p.x - (x0 - R), b = x1 + R - p.x, c = p.z - (z0 - R), d = z1 + R - p.z; if (a <= 0 || b <= 0 || c <= 0 || d <= 0) continue;
      const free = [[a, x0 - R > ROOM.x0 + R, () => (p.x = x0 - R)], [b, x1 + R < ROOM.x1 - R, () => (p.x = x1 + R)], [c, z0 - R > ROOM.z0 + R, () => (p.z = z0 - R)], [d, z1 + R < ROOM.z1 - R, () => (p.z = z1 + R)]].filter((q) => q[1]).sort((q, s) => q[0] - s[0]);
      free[0]?.[2]();
    }
    for (const { x, z, r, b: [x0, z0, x1, z1] } of TOURNES) {
      const c = Math.cos(r), s = Math.sin(r), X = p.x - x, Z = p.z - z, u = X * c - Z * s, v = X * s + Z * c, a = u - (x0 - R), b = x1 + R - u, d = v - (z0 - R), e = z1 + R - v; if (a <= 0 || b <= 0 || d <= 0 || e <= 0) continue;
      const m = Math.min(a, b, d, e), U = m === a ? x0 - R : m === b ? x1 + R : u, V = m === d ? z0 - R : m === e ? z1 + R : v; p.x = x + U * c + V * s; p.z = z - U * s + V * c;
    }
    p.x = Math.max(ROOM.x0 + R, Math.min(ROOM.x1 - R, p.x)); p.z = Math.max(ROOM.z0 + R, Math.min(ROOM.z1 - R, p.z));
  }
  return p;
}

/** Coin de meuble devant soi : côté par lequel le contourner (vecteur unitaire), ou null s'il n'y a pas de passage à moins de `reach` mètres */
export function skirt(p, dx, dz, reach = 0.45) {
  const l = Math.hypot(dx, dz) || 1, fx = dx / l, fz = dz / l, free = (x, z) => { const q = resolve({ x, z }); return Math.hypot(q.x - x, q.z - z) < 0.01; };
  for (let d = 0.04; d <= reach; d += 0.04) for (const s of [1, -1]) { const x = p.x + fz * s * d, z = p.z - fx * s * d; if (free(x, z) && free(x + fx * 0.12, z + fz * 0.12)) return { x: fz * s, z: -fx * s }; }
  return null;
}

/** Chemin à pied d'un point à un autre, en contournant murs et meubles : liste de points, le départ exclu */
export function route(a, b, pas = 0.14) {
  const libre = (x, z) => { const q = resolve({ x, z }); return Math.hypot(q.x - x, q.z - z) < 0.01; }, voit = (p, q) => { const l = Math.hypot(q.x - p.x, q.z - p.z), n = Math.ceil(l / 0.06); for (let i = 1; i < n; i++) if (!libre(p.x + ((q.x - p.x) * i) / n, p.z + ((q.z - p.z) * i) / n)) return false; return true; };
  a = resolve({ x: a.x, z: a.z }); b = resolve({ x: b.x, z: b.z }); if (voit(a, b)) return [b]; const nx = Math.round((ROOM.x1 - ROOM.x0) / pas), nz = Math.round((ROOM.z1 - ROOM.z0) / pas), P = (k) => ({ x: ROOM.x0 + (k % nx) * pas, z: ROOM.z0 + Math.floor(k / nx) * pas }), ok = Array.from({ length: nx * nz }, (_, k) => { const p = P(k); return libre(p.x, p.z); });
  const pres = (p) => { let m = -1, d = 1; for (let k = 0; k < ok.length; k++) if (ok[k]) { const q = P(k), e = Math.hypot(q.x - p.x, q.z - p.z); if (e < d && voit(p, q)) { d = e; m = k; } } return m; }, s = pres(a), t = pres(b); if (s < 0 || t < 0) return [b];
  const de = new Map([[s, -1]]), F = [s]; for (let i = 0; i < F.length && !de.has(t); i++) { const k = F[i], x = k % nx; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const n = k + dx + dz * nx; if (x + dx < 0 || x + dx >= nx || n < 0 || n >= ok.length || !ok[n] || de.has(n) || (dx && dz && (!ok[k + dx] || !ok[k + dz * nx]))) continue; de.set(n, k); F.push(n); } }
  if (!de.has(t)) return [b]; const L = [b]; for (let k = t; k !== -1; k = de.get(k)) L.unshift(P(k)); L.unshift(a); const o = []; for (let i = 0; i < L.length - 1; ) { let j = L.length - 1; while (j > i + 1 && !voit(L[i], L[j])) j--; o.push(L[j]); i = j; } return o; // on ne garde que les virages utiles
}

/** Où se tenir pour bien voir un point t = [x, y, z] sous l'angle (a, b), à r mètres : les pieds au sol devant le meuble, la tête penchée au-dessus si besoin.
 *  Ce qu'un corps ne peut pas atteindre est rattrapé par le champ de vision f : ce que l'on regarde garde sa taille à l'écran */
export function poste([tx, ty, tz], a, b, r, fov = 0.8, bras = BRAS) {
  const s = Math.sin(b), h = [Math.cos(a), Math.sin(a)]; let x = tx + r * h[0] * s, z = tz + r * h[1] * s, y = Math.max(BAS, Math.min(HAUT, ty + r * Math.cos(b)));
  const libre = (X, Z) => { const q = resolve({ x: X, z: Z }); return Math.hypot(q.x - X, q.z - Z) < 0.01; }; let p = null, m = Infinity;
  for (const [dx, dz] of bras > BRAS ? [[0, -1]] : [h, [0, -1]]) for (let d = 0; d < Math.min(m, 2.4); d += 0.04) if (libre(x + dx * d, z + dz * d)) { p = { x: x + dx * d, z: z + dz * d }; m = d; break; } // du côté d'où l'on regarde, ou devant la table
  p ||= resolve({ x, z }); const l = Math.hypot(x - p.x, z - p.z); if (l > bras) { x = p.x + ((x - p.x) * bras) / l; z = p.z + ((z - p.z) * bras) / l; }
  let dx = tx - x, dz = tz - z; if (Math.hypot(dx, dz) < 0.05) { x = tx + h[0] * 0.05; z = tz + h[1] * 0.05; dx = tx - x; dz = tz - z; } // à l'aplomb : on garde le haut de l'image vers le fond de la table
  const dy = ty - y, L = Math.hypot(dx, dy, dz); return { x, z, eye: y, a: Math.atan2(-dz, -dx), b: Math.acos(-dy / L), f: Math.max(CHAMP[0], Math.min(CHAMP[1], 2 * Math.atan((Math.tan(fov / 2) * r) / L))), bord: p };
}

const DRAG = -1300; // négatif : le décor suit la souris ou le doigt, comme autour d'un objet
const KEYS = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'tg', KeyD: 'r', ArrowRight: 'td', PageUp: 'u', PageDown: 'd' }; // flèches gauche et droite : on tourne la tête et le corps ; Q et D : un pas de côté
const DEMI = 1.9; // rotation au clavier et au joystick, en radians par seconde
export class Walk {
  /** La caméra orbitale devient une vue à la première personne quand son rayon est quasi nul */
  constructor(cam, { onChange, blocked, still }) {
    Object.assign(this, { cam, onChange, blocked, still }); this.on = false; this.k = {}; this.v = new Vector3(); this.eye = EYE; this.pad = { x: 0, y: 0 }; this.fov = cam.fov; this.aim = this.seat = this.auto = null; this.y = EYE; this.pas = 0; this.veut = [0, 0]; this.vt = this.vl = 0; this.allure = 1; this.fige = false; this.calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
    this.orbit = { lo: cam.lowerRadiusLimit, hi: cam.upperRadiusLimit, b0: cam.lowerBetaLimit, b1: cam.upperBetaLimit, pan: cam.panningSensibility, sx: cam.angularSensibilityX };
    addEventListener('keydown', (e) => { if (e.key === 'Shift') this.run = true; const d = KEYS[e.code]; if (!d || e.metaKey || e.ctrlKey || e.altKey || blocked()) return; e.preventDefault(); this.k[d] = true; this.run = e.shiftKey; if (!this.on) this.start(); });
    addEventListener('keyup', (e) => { const d = KEYS[e.code]; if (d) this.k[d] = false; if (e.key === 'Shift') this.run = false; });
    addEventListener('blur', () => { this.k = {}; });
    this._pad(); this._gaze();
  }
  start() {
    if (this.on) return; const c = this.cam, p = c.position.clone(), dir = c.target.subtract(p).normalize(); this.on = true; this.eye = EYE; this.v.setAll(0);
    c.lowerRadiusLimit = c.upperRadiusLimit = NEAR; c.radius = NEAR; c.lowerBetaLimit = 0.05; c.upperBetaLimit = 2.9; c.panningSensibility = 0; c.angularSensibilityX = c.angularSensibilityY = DRAG;
    c.inertialAlphaOffset = c.inertialBetaOffset = c.inertialRadiusOffset = c.inertialPanningX = c.inertialPanningY = 0; c.target = p.add(dir.scale(NEAR)); this.y = c.target.y; this.el.hidden = false; this.onChange(true);
  }
  /** Pose la personne debout à cet endroit, le regard dans cette direction */
  placer({ x, z, a, b = 1.55 }) { this.start(); const c = this.cam; this.seat = this.auto = this.aim = null; this.eye = this.y = EYE; this.v.setAll(0); c.fov = this.fov; c.target.set(x, EYE, z); c.alpha = a; c.beta = b; c.radius = NEAR; }
  stop() {
    if (!this.on) return; const c = this.cam, o = this.orbit; this.on = false; this.k = {}; this.seat = this.auto = null; c.lowerRadiusLimit = o.lo; c.upperRadiusLimit = o.hi; c.lowerBetaLimit = o.b0; c.upperBetaLimit = o.b1; c.panningSensibility = o.pan; c.angularSensibilityX = c.angularSensibilityY = o.sx; c.fov = this.fov; this.aim = null; this.el.hidden = true; this.onChange(false);
  }
  /** Rejoint une place à pied, puis s'y installe. S : { x, z, eye, a, b, bord } ; fin() une fois en place */
  install(S, fin) {
    this.start(); const c = this.cam; this.aim = null; this.k = {}; const pts = route(c.target, S.bord), long = pts.reduce((n, p, i) => n + Math.hypot(p.x - (pts[i - 1] || c.target).x, p.z - (pts[i - 1] || c.target).z), 0); this.auto = { pts, vite: Math.max(1, Math.min(2, long / 4)) /* place éloignée : on presse le pas */, fin: () => { this.v.setAll(0); this.seat = { ...S, t: 0, fin, de: { x: c.target.x, y: this.y, z: c.target.z, a: c.alpha, b: c.beta, f: c.fov } }; } };
  }
  /** Va à pied jusqu'à un point */
  rejoindre(p, fin) { this.start(); if (this.seat) return this.lever(() => this.rejoindre(p, fin)); this.aim = null; this.k = {}; this.auto = { pts: route(this.cam.target, p), fin, max: 45 }; }
  /** Va voir un point sous un certain angle, comme une personne : à pied si c'est loin, puis en se penchant. net : tout de suite, sans trajet ; bras : jusqu'où se pencher */
  regarder(t, a, b, r, { net, bras } = {}) {
    this.start(); const c = this.cam, S = poste(t, a, b, r, this.fov, bras), pres = Math.hypot(S.x - c.target.x, S.z - c.target.z) < 1.5; this.aim = null; this.k = {}; c.inertialAlphaOffset = c.inertialBetaOffset = 0;
    const la = () => { this.auto = null; this.v.setAll(0); this.seat = { ...S, t: net ? 0.999 : 0, debout: true, vue: true, de: { x: c.target.x, y: this.y, z: c.target.z, a: c.alpha, b: c.beta, f: c.fov } }; };
    if (net || pres) la(); else { this.seat = null; this.eye = EYE; this.auto = { pts: route(c.target, S.bord), fin: la, vue: true, max: 45 }; }
  }
  /** Se relève et s'écarte du siège */
  lever(fin) { const S = this.seat; if (!S) return; this.seat = this.aim = null; this.v.setAll(0); this.eye = EYE; this.auto = { pts: [{ ...S.bord }], libre: true, fin }; }
  /** La salle a glissé (changement de table) : le trajet en cours suit */
  glisse(dx, dz) { const S = this.seat, L = [...(this.auto?.pts || []), ...(S ? [S, S.de, S.bord] : [])]; for (const p of new Set(L)) { p.x += dx; p.z += dz; } }
  /** Regard sans clic : la souris posée près d'un bord fait tourner la vue. Rien sur les panneaux, au doigt ou bouton appuyé */
  _gaze() {
    const el = this.cam.getScene().getEngine().getRenderingCanvas(), g = (this.g = { x: 0, y: 0, vx: 0, vy: 0, at: 0, el }), off = () => { g.x = g.y = 0; };
    const see = (e) => {
      if (e.pointerType === 'touch' || e.buttons || (e.target !== el && (Math.min(e.clientX, innerWidth - e.clientX) > 28 || this.blocked()))) return off(); const pres = !!this.seat?.vue, zone = (v, n, w) => { const k = (v / n) * 2 - 1, a = Math.max(0, (Math.abs(k) - 1 + w) / w); return Math.sign(k) * Math.min(1, a); };
      const x = zone(e.clientX, innerWidth, pres ? 0.12 : 0.42), y = zone(e.clientY, innerHeight, pres ? 0.1 : 0.5); /* penché sur le matériel : la souris y travaille, la tête ne tourne qu'au bord */ if (!g.x && !g.y) g.in = performance.now(); g.x = x; g.y = y; g.at = performance.now();
    };
    addEventListener('pointermove', see); addEventListener('pointerup', see); addEventListener('pointerdown', off); addEventListener('blur', off); const D = document.documentElement; D.addEventListener('pointerleave', off); enPartant(() => D.removeEventListener('pointerleave', off));
  }
  gaze(dt) {
    const g = this.g, c = this.cam, now = performance.now(), go = !this.auto && !(this.seat?.t < 1) && (g.x || g.y) && now - g.in > 180 && now - g.at < 9000 && !this.blocked() && !this.still?.(), s = 1 - Math.exp(-dt * 7);
    g.vx += ((go ? g.x * Math.abs(g.x) * 1.3 : 0) - g.vx) * s; g.vy += ((go && this.on ? g.y * Math.abs(g.y) * 0.8 : 0) - g.vy) * s;
    const cur = go && g.x && Math.abs(g.vx) > 0.05 ? (g.x > 0 ? 'e-resize' : 'w-resize') : ''; if (cur !== (g.cur || '')) { if (cur || /-resize$/.test(g.el.style.cursor)) g.el.style.cursor = cur || 'default'; g.cur = cur; }
    const z = this.on ? c.fov / this.fov : 1; if (Math.abs(g.vx) + Math.abs(g.vy) < 1e-3) return; const a = c.alpha - g.vx * z * dt; // vue resserrée : on tourne d'autant moins vite
    if (!this.on) { const h = c.radius * Math.sin(c.beta), z = c.target.z + Math.sin(a) * h, x = c.target.x + Math.cos(a) * h, out = (X, Z) => Math.max(0, ROOM.x0 + 0.2 - X, X - ROOM.x1 + 0.2, ROOM.z0 + 0.2 - Z, Z - ROOM.z1 + 0.2), now0 = out(c.target.x + Math.cos(c.alpha) * h, c.target.z + Math.sin(c.alpha) * h); if (out(x, z) > now0) return; } // autour d'un objet : on ne traverse pas les murs
    c.alpha = a; c.beta = Math.max(c.lowerBetaLimit, Math.min(c.upperBetaLimit, c.beta - g.vy * z * dt));
  }
  /** Tourne le regard vers un point et le grossit pour voir environ `size` mètres autour */
  lookAt(p, size = 0.3) { const d = p.subtract(this.cam.position), l = d.length(); this.aim = { a: Math.atan2(-d.z, -d.x), b: Math.acos(-d.y / l), f: Math.max(0.14, Math.min(this.fov, 2 * Math.atan(size / 2 / l))), t: 0 }; }
  /** Tourne la tête et le corps sur place : flèches gauche et droite, joystick, Page préc. et Page suiv. */
  _tourne(dt, k) {
    const c = this.cam, p = this.pad.x, j = Math.sign(p) * Math.max(0, (Math.abs(p) - 0.2) / 0.8) ** 1.5, x = (k.td ? 1 : 0) - (k.tg ? 1 : 0) + j, y = this.run ? 0 : (k.u ? 1 : 0) - (k.d ? 1 : 0), s = 1 - Math.exp(-dt * 9), z = c.fov / this.fov;
    this.vt += (x * DEMI - this.vt) * s; this.vl += (y * 0.9 - this.vl) * s; if (x || y) { this.aim = null; if (this.auto && !this.auto.libre) this.auto = null; } if (Math.abs(this.vt) + Math.abs(this.vl) < 1e-3) return;
    c.alpha -= this.vt * z * dt; c.beta = Math.max(c.lowerBetaLimit, Math.min(c.upperBetaLimit, c.beta + this.vl * z * dt));
  }
  _zoom(dt, moving) {
    const c = this.cam, m = this.aim, k = 1 - Math.exp(-dt * 6);
    if (moving) { this.aim = null; c.fov += (this.fov - c.fov) * (1 - Math.exp(-dt * 4)); } // en marchant, la vue reprend son champ normal
    else if (m) { c.alpha += Math.atan2(Math.sin(m.a - c.alpha), Math.cos(m.a - c.alpha)) * k; c.beta += (m.b - c.beta) * k; c.fov += (m.f - c.fov) * k; if ((m.t += dt) > 1.4) this.aim = null; }
    c.angularSensibilityX = c.angularSensibilityY = (DRAG * this.fov) / c.fov;
  }
  update(dt) {
    this.veut = [0, 0]; if (this.fige) return; this.gaze(dt); if (!this.on) return; const c = this.cam, k = this.blocked() ? {} : this.k, x = (k.r ? 0.7 : 0) - (k.l ? 0.7 : 0), y = (k.f ? 1 : 0) - (k.b ? 1 : 0) + this.pad.y;
    if (!(this.seat?.t < 1)) this._tourne(dt, k); const veut = Math.hypot(x, y) > 0.3; if (this.seat) { if (this._assis(dt) || !veut) return; this.lever(); } else if (this.auto && veut && !this.auto.libre) this.auto = null; // un pas au clavier reprend la main
    if (this.auto) return this._suit(dt);
    this._zoom(dt, Math.hypot(x, y) > 0.05); const l = Math.max(1, Math.hypot(x, y)), sp = (this.run ? 2.9 : 1.55) * this.allure * (y < -0.1 ? 0.7 : 1), f = [-Math.cos(c.alpha), -Math.sin(c.alpha)]; // direction du regard au sol
    const want = new Vector3(((f[0] * y + f[1] * x) / l) * sp, 0, ((f[1] * y - f[0] * x) / l) * sp); Vector3.LerpToRef(this.v, want, 1 - Math.exp(-dt * (Math.hypot(x, y) > 0.05 ? 7 : 10)), this.v); this.veut = [want.x, want.z]; // on prend son élan, on s'arrête en un pas
    this.eye = Math.max(0.75, Math.min(1.95, this.eye + (this.run ? (k.u ? 1 : 0) - (k.d ? 1 : 0) : 0) * dt * 0.7));
    const o = c.target, p = resolve({ x: o.x + this.v.x * dt, z: o.z + this.v.z * dt }), w = Math.hypot(want.x, want.z), va = w ? (this.v.x * want.x + this.v.z * want.z) / w : 0; // va : allure réelle, qui monte pendant l'élan
    if (va > 0.2 && dt > 0 && ((p.x - o.x) * want.x + (p.z - o.z) * want.z) / w < va * dt * 0.3) { const e = skirt(p, want.x, want.z); if (e) { p.x += e.x * w * 0.7 * dt; p.z += e.z * w * 0.7 * dt; resolve(p); } } // arrêté par un coin de table : on le contourne, comme on le ferait à pied
    this._corps(dt, p);
  }
  /** Place le corps au sol et les yeux à leur hauteur, avec le léger balancement des pas */
  _corps(dt, p) {
    const c = this.cam, s = 1 - Math.exp(-dt * 9), m = (a, b) => (Math.abs(b - a) > 0.08 ? a + (b - a) * s : b); // entrée en douceur si la vue partait d'au-dessus d'un meuble
    const x = m(c.target.x, p.x), z = m(c.target.z, p.z), v = dt > 0 ? Math.min(3, Math.hypot(x - c.target.x, z - c.target.z) / dt) : 0; this.pas += v * dt; this.am = (this.am || 0) + (Math.min(1, v / 1.5) - (this.am || 0)) * (1 - Math.exp(-dt * 6)); this.y += (this.eye - this.y) * (1 - Math.exp(-dt * 6));
    c.target.set(x, this.y + (this.calme ? 0 : Math.sin((this.pas / 0.72) * 2 * Math.PI) * 0.011 * this.am), z); // un pas : 72 cm
  }
  /** Marche seule vers les points d'un chemin, en regardant où elle va */
  _suit(dt) {
    const A = this.auto, c = this.cam, o = c.target, q = A.pts[0]; this._zoom(dt, true); if (!q) { this.auto = null; A.fin?.(); return; } const dx = q.x - o.x, dz = q.z - o.z, d = Math.hypot(dx, dz), seul = A.pts.length === 1; if (d < (seul ? 0.03 : 0.12) || (A.t = (A.t || 0) + dt) > (A.max || 14)) { A.pts.shift(); return; }
    const sp = A.libre ? 0.9 : Math.min(1.9 * this.allure * (A.vite || 1), seul ? d * 3 + 0.12 : 9), want = new Vector3((dx / d) * sp, 0, (dz / d) * sp); Vector3.LerpToRef(this.v, want, 1 - Math.exp(-dt * 9), this.v); let p = { x: o.x + this.v.x * dt, z: o.z + this.v.z * dt }; if (!A.libre) p = resolve(p);
    if (!A.libre && d > 0.35) { const a = Math.atan2(-dz, -dx), k = 1 - Math.exp(-dt * 4.5); c.alpha += Math.atan2(Math.sin(a - c.alpha), Math.cos(a - c.alpha)) * k; c.beta += (1.52 - c.beta) * k; } this._corps(dt, p);
  }
  /** Assis : le corps descend sur le siège, puis ne bouge plus ; la tête reste libre. Vrai pendant le mouvement */
  _assis(dt) {
    const S = this.seat, c = this.cam, L = (a, b, k) => a + (b - a) * k; if (S.t >= 1) { this._zoom(dt, false); c.target.set(S.x, S.eye, S.z); return false; }
    S.t = Math.min(1, S.t + dt / (S.debout ? 0.6 : 1.1)); const e = S.t * S.t * (3 - 2 * S.t), D = S.de, h = S.vue ? S.t : Math.max(0, S.t * 1.35 - 0.35), y = h * h * (3 - 2 * h); this.y = L(D.y, S.eye, y); c.target.set(L(D.x, S.x, e), this.y, L(D.z, S.z, e)); c.alpha = D.a + Math.atan2(Math.sin(S.a - D.a), Math.cos(S.a - D.a)) * e; c.beta = L(D.b, S.b, e); c.fov = L(D.f, S.f || this.fov, e); if (S.t >= 1) S.fin?.(); return true; // on se place, puis on descend
  }
  _pad() { // joystick à l'écran (souris ou doigt)
    const e = (this.el = document.createElement('div')); e.id = 'pad'; e.hidden = true; e.setAttribute('aria-label', 'Joystick de déplacement'); e.innerHTML = '<i></i>'; document.getElementById('ui').append(e); const n = e.firstChild; let id = null;
    const set = (ev) => { const r = e.getBoundingClientRect(), q = r.width / 2; let x = (ev.clientX - r.left - q) / q, y = (ev.clientY - r.top - q) / q; const l = Math.max(1, Math.hypot(x, y)); x /= l; y /= l; n.style.transform = `translate(${x * q * 0.6}px,${y * q * 0.6}px)`; this.pad.x = x; this.pad.y = -y; };
    e.addEventListener('pointerdown', (ev) => { id = ev.pointerId; e.setPointerCapture(id); set(ev); }); e.addEventListener('pointermove', (ev) => ev.pointerId === id && set(ev));
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(t, () => { id = null; this.pad.x = this.pad.y = 0; n.style.transform = ''; });
  }
}
