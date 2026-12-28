// Les 20 tables, chacune avec sa machine. Une seule machine est complète à la fois : celle de la table où l'on est.
// Quand on change de table, ce n'est pas l'établi qui bouge mais toute la salle : le vrai PC reste au centre du repère.
import { Vector3 } from './babylon.js';
import { glisse } from './walk.js';
import { TABLES, machine, devantTable, place } from './tables.js';

export class Atelier {
  /** o : { lab, room, copies, light, cam, walk, ui, controls, coach, passage(), xr(), vue() } */
  constructor(o) {
    Object.assign(this, o); this.k = 0; this.T = TABLES.map(() => machine('libre')); this.tc = 0; this.cible = -1; this.tp = 0; const L = this.light; this.lampes = [L.key, L.fill].map((l) => ({ l, p: l.position.clone() })); this.ecart = new Vector3();
    this._salle(-TABLES[0].x, -TABLES[0].z);
  }
  /** Position de la table actuelle dans la salle : à ajouter pour passer du repère de l'établi à celui de la salle */
  get ici() { return TABLES[this.k]; }
  machine(k) { return k === this.k ? this.lab.range() : this.T[k]; }
  /** Participants à cette table, soi d'abord */
  gens(k) { return [...(k === this.k && this.moi ? [this.moi()] : []), ...(this.pres?.table(k) || [])].filter(Boolean); }
  _salle(dx, dz) { const r = this.room; r.room.position.x += dx; r.room.position.z += dz; r.room.computeWorldMatrix(true); for (const m of r.meshes) m.freezeWorldMatrix(); this.copies.refige(); glisse(dx, dz); for (const p of r.portes) { p.x += dx; p.z += dz; } }
  /** Un geste en cours, un panneau ouvert ou un tutoriel : on reste à sa table */
  get libre() { return this.lab.libre && !this.ui.modal && !this.passage()?.en && !this.coach.on && !this.controls.d; }
  /** S'installe à la table k, sans déplacer la personne */
  bascule(k) {
    if (k === this.k || !TABLES[k]) return; const a = this.ici, b = TABLES[k], dx = a.x - b.x, dz = a.z - b.z, S = this.share; S?.part(); this.controls.setHover(null); this.T[this.k] = this.lab.range(); this.k = k;
    this._salle(dx, dz); this.cam.target.addInPlaceFromFloats(dx, 0, dz); this.walk.glisse(dx, dz); this.pres?.glisse(dx, dz); this.xr()?.glisse(dx, dz); if (this.zoom) this.zoom.left = 0;
    this.ecart.addInPlaceFromFloats(dx, 0, dz); if (this.ecart.length() > 6) this.ecart.setAll(0); // d'une table à sa voisine, la lumière suit en douceur
    this.lab.prend(this.T[k]); S?.arrive(); this.copies.sale = true; this.ui.table(k); this.garde?.(k);
  }
  /** Va à la table k, à pied, et se place devant la machine */
  aller(k) {
    if (!TABLES[k]) return; const { ui, walk } = this; if (k === this.k) return this.vue(); if (this.coach.on) return ui.toast(`Le tutoriel se poursuit à la table ${this.k + 1}. Quittez-le pour changer de table.`, 'info'); if (!this.lab.libre) return ui.toast('Terminez d’abord le geste en cours.', 'info');
    if (this.controls.xr) { this.bascule(k); return this.xr()?.devant(); }
    const p = place(k), o = this.ici; walk.rejoindre({ x: p.x - o.x, z: p.z - o.z }, () => { if (this.lab.libre) this.bascule(k); if (this.k === k) this.vue(); });
  }
  tick(dt) {
    const { walk, cam } = this, xr = this.xr(), casque = this.controls.xr, o = this.ici, pied = casque || walk.on; this._suit(dt, pied, casque ? xr?.xr.baseExperience.camera : null);
    if (this.ecart.lengthSquared() > 0) { this.ecart.scaleInPlace(Math.exp(-dt * 6)); if (this.ecart.length() < 0.01) this.ecart.setAll(0); this.lampes.forEach(({ l, p }, i) => (i && casque) || l.position.copyFrom(p).addInPlace(this.ecart)); }
    const c = this.copies; if (c.sale) c.pose(this.T, this.k); if ((this.tp += dt) > 0.4) { this.tp = 0; c.peins(1, TABLES.map((_, i) => this.machine(i)), (i) => this.gens(i)); }
  }
  /** À pied : la machine devant laquelle on s'arrête devient la sienne */
  _suit(dt, pied, cx) {
    const { walk, cam } = this, o = this.ici, p = cx ? cx.position : cam.target; if (!pied || walk.auto || walk.seat) { this.tc = 0; return; } const k = devantTable({ x: p.x + o.x, z: p.z + o.z }, this.k); if (k < 0 || k === this.k) { this.tc = 0; this.cible = -1; return; }
    if (k !== this.cible) { this.cible = k; this.tc = 0; this.dit = false; } const n = cx ? cx.getForwardRay(1).direction.z > 0.2 : -Math.sin(cam.alpha) > 0.2, lent = cx || Math.hypot(walk.v.x, walk.v.z) < 0.9; this.tc += dt * (n || lent ? 1 : 0.25);
    if (this.tc > 0.3 && this.libre) { this.bascule(k); this.tc = 0; } else if (this.tc > 1.2 && this.coach.on && !this.dit) { this.dit = true; this.ui.toast(`Le tutoriel se poursuit à la table ${this.k + 1}. Quittez-le pour travailler ici.`, 'info'); }
  }
}
