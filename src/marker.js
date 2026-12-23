// Flèche jaune qui désigne un objet, commune aux trois salles : étape guidée, indice, tutoriel.
import { TransformNode, Vector3, Quaternion } from '@babylonjs/core';
import { Geo } from './geo.js';
import { M } from './materials.js';

export class Marker {
  /** max : grossissement au plus loin */
  constructor(scene, max = 1.1) {
    this.scene = scene; this.max = max; const g = new Geo(); g.cyl(M.guide, 0.0, 0.028, [0, 0.014, 0], { dt: 0.02, t: 20 }); g.cyl(M.guide, 0.007, 0.03, [0, 0.042, 0], { t: 14 });
    this.node = new TransformNode('marker', scene); g.build('marker', this.node, scene, null, { noCast: true }).forEach((m) => { m.isPickable = false; }); this.node.setEnabled(false);
  }
  setEnabled(v) { this.node.setEnabled(v); }
  /** Flèche posée « au-dessus » de la cible à l'écran, quel que soit l'angle, et de taille constante quand on zoome : elle ne la cache jamais */
  point(p, gap = 0.012 + Math.abs(Math.sin((performance.now() / 1000) * 3)) * 0.018) {
    const c = this.scene.activeCamera, m = this.node, d = Vector3.Up(); let k = 1;
    if (c && !/XR/i.test(c.getClassName())) { d.copyFrom(c.getDirection(Vector3.Up()).add(c.getDirection(Vector3.Backward()).scale(0.45)).normalize()); k = Math.max(0.18, Math.min(this.max, Vector3.Distance(p, c.globalPosition) * c.fov * 1.4)); }
    m.scaling.setAll(k); m.rotationQuaternion = Quaternion.FromUnitVectorsToRef(Vector3.Up(), d, m.rotationQuaternion || new Quaternion()); p.addToRef(d.scale(gap * k), m.position); m.setEnabled(true);
  }
}
