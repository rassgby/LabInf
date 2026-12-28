// Formes répétées : un moule par matière, dessiné en une seule fois par la carte graphique, quel que soit le nombre d'exemplaires.
import { MeshBuilder } from './babylon.js';
import { Geo } from './geo.js';
import { label } from './materials.js';

/** Un objet que l'on trouve en plusieurs exemplaires : serveur, tiroir de disque, PC, chaise, fiche de cordon */
export class Moule {
  constructor(scene, nom, faire) { const g = new Geo(); faire(g); this.nom = nom; this.src = g.build('moule_' + nom, null, scene, null); for (const m of this.src) m.setEnabled(false); }
  /** Un exemplaire, accroché à un nœud. o.pos, o.ry : sa place ; o.fixe : il ne bougera plus */
  pose(parent, meta, o = {}) {
    return this.src.map((s) => { const m = s.createInstance(`${o.nom || this.nom}_${s.material.name}`); m.parent = parent; if (o.pos) m.position.set(...o.pos); if (o.ry) m.rotation.y = o.ry; m.metadata = meta; m.isPickable = !!meta; m.castShadow = s.castShadow; if (o.fixe) m.freezeWorldMatrix(); return m; });
  }
}
/** Étiquettes d'une même famille, dessinées l'une sous l'autre dans une seule image. Rend (i) => [matière, part de l'image] pour Geo.quad */
export function planche(nom, w, h, n, dessine) {
  const m = label(nom, w, h * n, (c) => { for (let i = 0; i < n; i++) { c.save(); c.translate(0, i * h); c.beginPath(); c.rect(0, 0, w, h); c.clip(); dessine(c, w, h, i); c.restore(); } });
  return (i) => [m, [0, 1 - (i + 1) / n, 1, 1 - i / n]];
}
/** Voyants : une boîte lumineuse par couleur, partagée par tous. S'utilise comme un maillage : material, isVisible, position */
class Voyant {
  constructor(V, parent, p, s, mat) { Object.assign(this, { V, parent, position: p, s, i: new Map(), vu: true }); this.material = mat; }
  get material() { return this.mat; }
  set material(m) {
    if (m === this.mat) return; const old = this.i.get(this.mat); if (old) old.setEnabled(false); this.mat = m; let k = this.i.get(m);
    if (!k) { k = this.V.moule(m).createInstance('voyant'); k.parent = this.parent; k.position = this.position; k.scaling.set(...this.s); k.isPickable = k.castShadow = false; if (!this.parent?.mobile) k.freezeWorldMatrix(); this.i.set(m, k); } k.setEnabled(this.vu);
  }
  get isVisible() { return this.vu; }
  set isVisible(v) { v = !!v; if (v === this.vu) return; this.vu = v; this.i.get(this.mat).setEnabled(v); }
  get mesh() { return this.i.get(this.mat); }
}
export class Voyants {
  /** plat : de petites étiquettes, tournées vers -z, au lieu de boîtes */
  constructor(scene, plat) { this.scene = scene; this.plat = plat; this.m = new Map(); }
  moule(mat) { let b = this.m.get(mat); if (!b) { b = this.plat ? MeshBuilder.CreatePlane('moule_etiquette', { size: 1 }, this.scene) : MeshBuilder.CreateBox('moule_voyant', { size: 1 }, this.scene); b.material = mat; b.receiveShadows = false; b.setEnabled(false); this.m.set(mat, b); } return b; }
  cree(parent, p, s, mat) { return new Voyant(this, parent, p, s, mat); }
}
