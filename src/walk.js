// Déplacement libre dans la salle : marche à hauteur d'homme et collisions (vue du dessus).
import { Vector3 } from '@babylonjs/core';

const R = 0.24, EYE = 1.65, NEAR = 0.05;
const POSTS = [[-1.9, -3.1], [1.9, -3.1], [-1.9, -5.0], [1.9, -5.0]];
let ROOM = { x0: -4.2, x1: 4.2, z0: -6.4, z1: 0.6 }, BOXES = [[-1.3, -0.5, 1.3, 0.6], [3.45, -2.25, 4.2, -0.55], ...POSTS.map(([x, z]) => [x - 1.1, z - 0.425, x + 1.1, z + 0.425])], DISCS = [[1.65, -0.35, 0.2], ...POSTS.map(([x, z]) => [x + 0.2, z - 0.8, 0.2])];
/** Plan de la salle vue du dessus : murs, meubles [x0, z0, x1, z1], objets ronds [x, z, rayon] */
export const setPlan = (o) => { ROOM = o.room || ROOM; BOXES = o.boxes || []; DISCS = o.discs || []; };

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
    p.x = Math.max(ROOM.x0 + R, Math.min(ROOM.x1 - R, p.x)); p.z = Math.max(ROOM.z0 + R, Math.min(ROOM.z1 - R, p.z));
  }
  return p;
}

const KEYS = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', PageUp: 'u', PageDown: 'd' };
export class Walk {
  /** La caméra orbitale devient une vue à la première personne quand son rayon est quasi nul */
  constructor(cam, { onChange, blocked, still }) {
    Object.assign(this, { cam, onChange, blocked, still }); this.on = false; this.k = {}; this.v = new Vector3(); this.eye = EYE; this.pad = { x: 0, y: 0 }; this.fov = cam.fov; this.aim = null;
    this.orbit = { lo: cam.lowerRadiusLimit, hi: cam.upperRadiusLimit, b0: cam.lowerBetaLimit, b1: cam.upperBetaLimit, pan: cam.panningSensibility, sx: cam.angularSensibilityX };
    addEventListener('keydown', (e) => { const d = KEYS[e.code]; if (!d || e.metaKey || e.ctrlKey || e.altKey || blocked()) return; e.preventDefault(); this.k[d] = true; this.run = e.shiftKey; if (!this.on) this.start(); });
    addEventListener('keyup', (e) => { const d = KEYS[e.code]; if (d) this.k[d] = false; if (e.key === 'Shift') this.run = false; });
    addEventListener('blur', () => { this.k = {}; });
    this._pad(); this._gaze();
  }
  start() {
    if (this.on) return; const c = this.cam, p = c.position.clone(), dir = c.target.subtract(p).normalize(); this.on = true; this.eye = EYE; this.v.setAll(0);
    c.lowerRadiusLimit = c.upperRadiusLimit = NEAR; c.radius = NEAR; c.lowerBetaLimit = 0.25; c.upperBetaLimit = 2.9; c.panningSensibility = 0; c.angularSensibilityX = c.angularSensibilityY = 480;
    c.inertialAlphaOffset = c.inertialBetaOffset = c.inertialRadiusOffset = c.inertialPanningX = c.inertialPanningY = 0; c.target = p.add(dir.scale(NEAR)); this.el.hidden = false; this.onChange(true);
  }
  stop() {
    if (!this.on) return; const c = this.cam, o = this.orbit; this.on = false; this.k = {}; c.lowerRadiusLimit = o.lo; c.upperRadiusLimit = o.hi; c.lowerBetaLimit = o.b0; c.upperBetaLimit = o.b1; c.panningSensibility = o.pan; c.angularSensibilityX = c.angularSensibilityY = o.sx; c.fov = this.fov; this.aim = null; this.el.hidden = true; this.onChange(false);
  }
  /** Regard sans clic : la souris posée près d'un bord fait tourner la vue. Rien sur les panneaux, au doigt ou bouton appuyé */
  _gaze() {
    const el = this.cam.getScene().getEngine().getRenderingCanvas(), g = (this.g = { x: 0, y: 0, vx: 0, vy: 0, at: 0, el }), off = () => { g.x = g.y = 0; };
    const see = (e) => {
      if (e.pointerType === 'touch' || e.buttons || (e.target !== el && (Math.min(e.clientX, innerWidth - e.clientX) > 28 || this.blocked()))) return off(); const zone = (v, n, w) => { const k = (v / n) * 2 - 1, a = Math.max(0, (Math.abs(k) - 1 + w) / w); return Math.sign(k) * Math.min(1, a); };
      const x = zone(e.clientX, innerWidth, 0.42), y = zone(e.clientY, innerHeight, 0.26); if (!g.x && !g.y) g.in = performance.now(); g.x = x; g.y = y; g.at = performance.now();
    };
    addEventListener('pointermove', see); addEventListener('pointerup', see); addEventListener('pointerdown', off); addEventListener('blur', off); document.documentElement.addEventListener('pointerleave', off);
  }
  gaze(dt) {
    const g = this.g, c = this.cam, now = performance.now(), go = (g.x || g.y) && now - g.in > 180 && now - g.at < 9000 && !this.blocked() && !this.still?.(), s = 1 - Math.exp(-dt * 7);
    g.vx += ((go ? g.x * Math.abs(g.x) * 1.3 : 0) - g.vx) * s; g.vy += ((go && this.on ? g.y * Math.abs(g.y) * 0.8 : 0) - g.vy) * s;
    const cur = go && g.x && Math.abs(g.vx) > 0.05 ? (g.x > 0 ? 'e-resize' : 'w-resize') : ''; if (cur !== (g.cur || '')) { if (cur || /-resize$/.test(g.el.style.cursor)) g.el.style.cursor = cur || 'default'; g.cur = cur; }
    const z = this.on ? c.fov / this.fov : 1; if (Math.abs(g.vx) + Math.abs(g.vy) < 1e-3) return; const a = c.alpha - g.vx * z * dt; // vue resserrée : on tourne d'autant moins vite
    if (!this.on) { const h = c.radius * Math.sin(c.beta), z = c.target.z + Math.sin(a) * h, x = c.target.x + Math.cos(a) * h, out = (X, Z) => Math.max(0, ROOM.x0 + 0.2 - X, X - ROOM.x1 + 0.2, ROOM.z0 + 0.2 - Z, Z - ROOM.z1 + 0.2), now0 = out(c.target.x + Math.cos(c.alpha) * h, c.target.z + Math.sin(c.alpha) * h); if (out(x, z) > now0) return; } // autour d'un objet : on ne traverse pas les murs
    c.alpha = a; c.beta = Math.max(c.lowerBetaLimit, Math.min(c.upperBetaLimit, c.beta - g.vy * z * dt));
  }
  /** Tourne le regard vers un point et le grossit pour voir environ `size` mètres autour */
  lookAt(p, size = 0.3) { const d = p.subtract(this.cam.position), l = d.length(); this.aim = { a: Math.atan2(-d.z, -d.x), b: Math.acos(-d.y / l), f: Math.max(0.14, Math.min(this.fov, 2 * Math.atan(size / 2 / l))), t: 0 }; }
  _zoom(dt, moving) {
    const c = this.cam, m = this.aim, k = 1 - Math.exp(-dt * 6);
    if (moving) { this.aim = null; c.fov += (this.fov - c.fov) * (1 - Math.exp(-dt * 4)); } // en marchant, la vue reprend son champ normal
    else if (m) { c.alpha += Math.atan2(Math.sin(m.a - c.alpha), Math.cos(m.a - c.alpha)) * k; c.beta += (m.b - c.beta) * k; c.fov += (m.f - c.fov) * k; if ((m.t += dt) > 1.4) this.aim = null; }
    c.angularSensibilityX = c.angularSensibilityY = (480 * this.fov) / c.fov;
  }
  update(dt) {
    this.gaze(dt); if (!this.on) return; const c = this.cam, k = this.blocked() ? {} : this.k, x = (k.r ? 1 : 0) - (k.l ? 1 : 0) + this.pad.x, y = (k.f ? 1 : 0) - (k.b ? 1 : 0) + this.pad.y;
    this._zoom(dt, Math.hypot(x, y) > 0.05); const l = Math.max(1, Math.hypot(x, y)), sp = this.run ? 2.9 : 1.55, f = [-Math.cos(c.alpha), -Math.sin(c.alpha)]; // direction du regard au sol
    const want = new Vector3(((f[0] * y + f[1] * x) / l) * sp, 0, ((f[1] * y - f[0] * x) / l) * sp); Vector3.LerpToRef(this.v, want, 1 - Math.exp(-dt * 11), this.v);
    this.eye = Math.max(0.75, Math.min(1.95, this.eye + ((k.u ? 1 : 0) - (k.d ? 1 : 0)) * dt * 0.7));
    const p = resolve({ x: c.target.x + this.v.x * dt, z: c.target.z + this.v.z * dt }), s = 1 - Math.exp(-dt * 9), m = (a, b) => (Math.abs(b - a) > 0.08 ? a + (b - a) * s : b); // entrée en douceur si la vue partait d'au-dessus d'un meuble
    c.target.set(m(c.target.x, p.x), c.target.y + (this.eye - c.target.y) * (1 - Math.exp(-dt * 6)), m(c.target.z, p.z));
  }
  _pad() { // joystick à l'écran (souris ou doigt)
    const e = (this.el = document.createElement('div')); e.id = 'pad'; e.hidden = true; e.setAttribute('aria-label', 'Joystick de déplacement'); e.innerHTML = '<i></i>'; document.getElementById('ui').append(e); const n = e.firstChild; let id = null;
    const set = (ev) => { const r = e.getBoundingClientRect(), q = r.width / 2; let x = (ev.clientX - r.left - q) / q, y = (ev.clientY - r.top - q) / q; const l = Math.max(1, Math.hypot(x, y)); x /= l; y /= l; n.style.transform = `translate(${x * q * 0.6}px,${y * q * 0.6}px)`; this.pad.x = x; this.pad.y = -y; };
    e.addEventListener('pointerdown', (ev) => { id = ev.pointerId; e.setPointerCapture(id); set(ev); }); e.addEventListener('pointermove', (ev) => ev.pointerId === id && set(ev));
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(t, () => { id = null; this.pad.x = this.pad.y = 0; n.style.transform = ''; });
  }
}
