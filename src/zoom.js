// Zoom vers ce que l'on vise. Autour de l'établi la caméra s'approche ; en marchant, le regard se resserre (comme une loupe).
import { Matrix, Vector3 } from './babylon.js';
import { addEventListener } from './vie.js';

export const FOV = 0.8, MIN_FOV = 0.14, CLOSE = 0.13;
const BOX = [[-1.4, 1.4], [0.85, 1.9], [-0.6, 0.55]]; // limites du point visé autour de l'établi, voir main.js
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Direction (monde) d'un point de l'écran (nx, ny dans [-1, 1], y vers le haut) pour une caméra orbitale */
export function rayDir(a, b, fov, asp, nx, ny) {
  const f = [-Math.cos(a) * Math.sin(b), -Math.cos(b), -Math.sin(a) * Math.sin(b)], l = Math.hypot(f[0], f[2]) || 1e-6, r = [f[2] / l, 0, -f[0] / l];
  const u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]], t = Math.tan(fov / 2), d = f.map((v, i) => v + r[i] * nx * t * asp + u[i] * ny * t), n = Math.hypot(...d); return d.map((v) => v / n);
}
/** Change le champ en gardant sous le curseur ce qui s'y trouvait : renvoie [alpha, beta] */
export function keepAim(a, b, f0, f1, asp, nx, ny) {
  const d = rayDir(a, b, f0, asp, nx, ny); for (let i = 0; i < 4; i++) { const e = rayDir(a, b, f1, asp, nx, ny), da = Math.atan2(d[2], d[0]) - Math.atan2(e[2], e[0]); a += Math.atan2(Math.sin(da), Math.cos(da)); b += Math.acos(clamp(-d[1], -1, 1)) - Math.acos(clamp(-e[1], -1, 1)); } return [a, b];
}
/** Cadrage d'un carré de côté s (m) dans la zone libre {l, t, r, b} (px) d'un écran w × h : distance et décalage du centre (m) */
export function fit(s, z, w, h, fov = FOV) {
  const side = Math.max(80, Math.min(z.r - z.l, z.b - z.t)), ppm = side / s; return { dist: h / 2 / (Math.tan(fov / 2) * ppm), dx: ((z.l + z.r) / 2 - w / 2) / ppm, dy: (h / 2 - (z.t + z.b) / 2) / ppm };
}

export class Zoom {
  /** box : limites du point visé. solid(origine, direction) : distance du premier meuble, pour ceux qui ne se cliquent pas. out(position) : vrai hors de la salle, on cesse alors de reculer */
  constructor(scene, cam, walk, { blocked, onUse, box = BOX, solid, out }) {
    Object.assign(this, { scene, cam, walk, box, solid, out }); this.left = 0; this.p = null; this.n = [0, 0]; cam.inputs.removeByType('ArcRotateCameraMouseWheelInput');
    scene.getEngine().getRenderingCanvas().addEventListener('wheel', (e) => {
      if (blocked()) return; e.preventDefault(); onUse(); walk.aim = null; const px = e.deltaY * (e.deltaMode === 1 ? 30 : 1);
      this.push(clamp(-px * (e.ctrlKey ? 0.012 : 0.0022), -0.35, 0.35), e.clientX, e.clientY); // ctrlKey : pincement sur pavé tactile
    }, { passive: false });
    // à deux doigts en marchant : Babylon ne sait pincer que pour s'approcher d'un objet
    const el = scene.getEngine().getRenderingCanvas(), T = new Map(); let gap = 0;
    el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') { T.set(e.pointerId, e); gap = 0; } }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => { T.delete(e.pointerId); gap = 0; });
    el.addEventListener('pointermove', (e) => { if (!T.has(e.pointerId)) return; T.set(e.pointerId, e); if (T.size !== 2 || !walk.on || blocked()) return; const [a, b] = [...T.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (gap > 0 && d > 0) { onUse(); walk.aim = null; this.push(clamp(Math.log(d / gap) * 1.2, -0.35, 0.35), (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2); } gap = d; });
  }
  /** k > 0 : approcher. (x, y) : point de l'écran à garder en place, le centre par défaut */
  push(k, x = innerWidth / 2, y = innerHeight / 2) {
    const now = performance.now(); this.n = [(x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2];
    if (!this.walk.on && (!this.at || now - this.at > 250 || Math.hypot(x - this.x, y - this.y) > 6)) this.seat(x, y); this.at = now; this.x = x; this.y = y;
    this.left = clamp(Math.sign(k) === Math.sign(this.left) ? this.left + k : k, -1.2, 1.2);
  }
  /** Ramène le centre de rotation à la profondeur de l'objet visé : on s'arrête devant lui au lieu de le traverser */
  seat(x, y) {
    const c = this.cam, o = c.position, f = c.target.subtract(o).normalize(), h = this.scene.pick(x, y, (m) => m.isPickable && m.isEnabled() && m.metadata), ray = this.scene.createPickingRay(x, y, Matrix.Identity(), c).direction;
    const near = Math.min(h?.hit ? Vector3.Distance(h.pickedPoint, o) : Infinity, this.solid?.(o, ray) ?? Infinity);
    if (near < Infinity) { const d = near * Vector3.Dot(ray, f), t = o.add(f.scale(d)); if (d > CLOSE && [t.x, t.y, t.z].every((v, i) => v >= this.box[i][0] && v <= this.box[i][1])) { c.target.copyFrom(t); c.radius = d; } }
    this.p = o.add(ray.scale(c.radius / Math.max(0.2, Vector3.Dot(ray, f))));
  }
  update(dt) {
    if (!this.left) return; const c = this.cam, w = this.walk; let q = this.left * (1 - Math.exp(-dt * 13)); if (Math.abs(this.left) < 0.004) q = this.left; this.left -= q; const s = Math.exp(-q);
    if (w.on) { const e = this.scene.getEngine(), f = clamp(c.fov * s, MIN_FOV, Math.max(w.fov || FOV, c.fov)), [a, b] = keepAim(c.alpha, c.beta, c.fov, f, e.getAspectRatio(c), ...this.n); c.fov = f; c.alpha = a; c.beta = clamp(b, c.lowerBetaLimit, c.upperBetaLimit); return; }
    const r = clamp(c.radius * s, CLOSE, c.upperRadiusLimit), k = r / c.radius, t = this.p ? this.p.add(c.target.subtract(this.p).scale(k)) : c.target;
    if (k > 1 && this.out?.(t.add(c.position.subtract(c.target).scale(k)))) { this.left = 0; return; }
    c.target.copyFrom(t); c.radius = r; // copyFrom : affecter target recalculerait les angles
  }
}
