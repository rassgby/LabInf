// Les autres participants dans la scène : tête et buste, nom, pointeur, mains en VR, objet tenu.
import { TransformNode, Vector3, Quaternion, MeshBuilder, DynamicTexture, Texture, Mesh, PointerEventTypes } from './babylon.js';
import { pbr, FONT } from './materials.js';

const brut = (v) => [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)], num = (a, n) => Array.isArray(a) && a.length === n && a.every((x) => Number.isFinite(x) && Math.abs(x) < 50);
export class Presence {
  /** o.repere() -> { x, z } : ce qui sépare le repère de la scène de celui de la salle ; o.table() : table où l'on est (salle Architecture)
   *  o.hold() -> { id, p, q } | null ; o.onHold(id, pose | null, membre) ; o.hands() -> [Vector3] */
  constructor(scene, session, o = {}) {
    Object.assign(this, { scene, s: session, o }); this.av = new Map(); this.t = 0; this.last = ''; this.point = null; if (session.solo) return;
    scene.onPointerObservable.add((e) => { if (e.type === PointerEventTypes.POINTERMOVE || e.type === PointerEventTypes.POINTERDOWN) this.moved = true; });
    scene.onBeforeRenderObservable.add(() => this.tick(Math.min(0.05, scene.getEngine().getDeltaTime() / 1000)));
    session.on('see', (id, p) => this.see(id, p)).on('who', () => this.sync());
  }
  sync() { for (const [id, a] of this.av) { const m = this.s.ici.find((x) => x.id === id); if (!m?.on) { this.drop(a); this.av.delete(id); } } }
  drop(a) { if (a.hold) this.o.onHold?.(a.hold, null, a.m); a.root.dispose(false, true); a.dot.dispose(false, true); a.hs.forEach((h) => h.dispose()); }
  make(id) {
    const m = this.s.who(id), sc = this.scene, mat = pbr('av_' + id, { c: m.color, r: 0.55, noShadow: true }), dark = pbr('avd_' + id, { c: '#14181b', r: 0.15, noShadow: true }), root = new TransformNode('av_' + id, sc), body = new TransformNode('avb', sc); root.rotationQuaternion = new Quaternion(); body.parent = root;
    const add = (q, mt, p, par = root) => { q.material = mt; q.parent = par; q.position.set(...p); q.isPickable = false; return q; };
    add(MeshBuilder.CreateSphere('tete', { diameterX: 0.17, diameterY: 0.22, diameterZ: 0.19, segments: 16 }, sc), mat, [0, 0, 0]); add(MeshBuilder.CreateSphere('visiere', { diameterX: 0.15, diameterY: 0.075, diameterZ: 0.09, segments: 14 }, sc), dark, [0, 0.015, 0.062]);
    add(MeshBuilder.CreateCapsule('buste', { height: 0.46, radius: 0.13, tessellation: 18 }, sc), mat, [0, -0.38, 0], body).scaling.z = 0.62;
    const tx = new DynamicTexture('nom_' + id, { width: 512, height: 96 }, sc, true, Texture.TRILINEAR_SAMPLINGMODE), c = tx.getContext(); c.fillStyle = m.color; c.fillRect(0, 0, 512, 96); c.fillStyle = 'rgba(10,14,18,.62)'; c.fillRect(0, 0, 512, 96); c.fillStyle = m.color; c.fillRect(0, 84, 512, 12); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; let z = 50; do c.font = `600 ${z}px ${FONT}`; while (c.measureText(m.name).width > 480 && (z -= 2) > 18); c.fillText(m.name, 256, 44); tx.update(true);
    const tm = pbr('nomM', { c: '#000000', emTex: tx, noShadow: true }), tag = add(MeshBuilder.CreatePlane('nom', { width: 0.32, height: 0.06 }, sc), tm, [0, 0.19, 0], body); tag.billboardMode = Mesh.BILLBOARDMODE_ALL;
    const glow = pbr('pt_' + id, { c: '#000000', em: m.color, noShadow: true }); glow.emissiveIntensity = 2; const dot = MeshBuilder.CreateSphere('pointeur', { diameter: 0.014, segments: 8 }, sc); dot.material = glow; dot.isPickable = false; dot.renderingGroupId = 1; dot.setEnabled(false); const t2 = add(MeshBuilder.CreatePlane('nom2', { width: 0.1, height: 0.01875 }, sc), tm, [0, 0.02, 0], dot); t2.billboardMode = Mesh.BILLBOARDMODE_ALL; t2.renderingGroupId = 1;
    const hs = [0, 1].map(() => { const h = MeshBuilder.CreateSphere('main', { diameterX: 0.07, diameterY: 0.05, diameterZ: 0.1, segments: 10 }, sc); h.material = mat; h.isPickable = false; h.setEnabled(false); return h; });
    const a = { m, root, body, dot, hs, p: null, d: Vector3.Forward(), pt: null, hold: null }; this.av.set(id, a); return a;
  }
  see(id, p) {
    const O = this.o.repere?.() || { x: 0, z: 0 }, V = (a) => new Vector3(a[0] - O.x, a[1], a[2] - O.z);
    if (id === this.s.you || !this.s.ici.some((m) => m.id === id && m.on) || !num(p.p, 3) || !num(p.d, 3)) return; const a = this.av.get(id) || this.make(id); if (!a.p) a.root.position = V(p.p); a.p = V(p.p); a.d = new Vector3(...p.d).normalize(); a.pt = num(p.o, 3) ? V(p.o) : null; if (a.pt && !a.dot.isEnabled()) a.dot.position.copyFrom(a.pt); a.dot.setEnabled(!!a.pt);
    a.h = Array.isArray(p.h) ? p.h.filter((x) => num(x, 3)).slice(0, 2).map(V) : []; const t = this.o.table?.(); if (t != null) a.k = Number.isInteger(p.k) ? p.k : null; const g = p.g && typeof p.g.id === 'string' && num(p.g.p, 3) && num(p.g.q, 4) && (t == null || a.k === t) ? p.g : null; if (a.hold && a.hold !== g?.id) this.o.onHold?.(a.hold, null, a.m); a.hold = g?.id || null; if (g) this.o.onHold?.(g.id, { p: new Vector3(...g.p), q: new Quaternion(...g.q) }, a.m);
  }
  /** Qui tient cet objet ? */
  holder(id) { for (const a of this.av.values()) if (a.hold === id) return a.m; return null; }
  /** Qui est à cette table ? */
  table(k) { return [...this.av.values()].filter((a) => a.k === k).map((a) => a.m); }
  /** La salle a glissé : ses occupants aussi. Ce qu'ils tiennent reste à leur table */
  glisse(dx, dz) { this.last = ''; for (const a of this.av.values()) { a.hold = null; for (const v of [a.root.position, a.dot.position, a.p, a.pt, ...(a.h || []), ...a.hs.map((h) => h.position)]) v?.addInPlaceFromFloats(dx, 0, dz); } }
  /** Qui se tient à cet endroit ? */
  pres(x, z, r) { for (const a of this.av.values()) if (a.p && Math.hypot(a.p.x - x, a.p.z - z) < r) return a.m; return null; }
  tick(dt) {
    const cam = this.scene.activeCamera, me = cam.globalPosition, k = 1 - Math.exp(-dt * 10);
    for (const a of this.av.values()) { if (!a.p) continue; Vector3.LerpToRef(a.root.position, a.p, k, a.root.position); const yaw = Math.atan2(a.d.x, a.d.z), q = Quaternion.RotationYawPitchRoll(yaw, -Math.asin(Math.max(-1, Math.min(1, a.d.y))), 0); Quaternion.SlerpToRef(a.root.rotationQuaternion, q, k, a.root.rotationQuaternion); a.body.rotationQuaternion = Quaternion.Inverse(a.root.rotationQuaternion).multiply(Quaternion.RotationAxis(Vector3.Up(), yaw)); a.root.setEnabled(Vector3.Distance(a.root.position, me) > 0.55); if (a.pt) Vector3.LerpToRef(a.dot.position, a.pt, 1 - Math.exp(-dt * 18), a.dot.position); a.hs.forEach((h, i) => { const t = a.h?.[i]; h.setEnabled(!!t); if (t) Vector3.LerpToRef(h.position, t, k, h.position); }); }
    this.t += dt; if (this.t < 0.1) return; this.t = 0; if (this.s.ici.filter((m) => m.on).length < 2) { this.last = ''; return; }
    const hd = this.o.hands?.() || []; if (this.moved && !hd.length) { this.moved = false; const r = this.scene.pick(this.scene.pointerX, this.scene.pointerY, (m) => m.isEnabled() && m.isVisible && m.isPickable); this.point = r?.hit && r.distance < 6 ? r.pickedPoint : null; }
    const O = this.o.repere?.() || { x: 0, z: 0 }, r3 = (v) => [+(v.x + O.x).toFixed(3), +v.y.toFixed(3), +(v.z + O.z).toFixed(3)], tb = this.o.table?.(), g = this.o.hold?.(), m = { ...(tb != null && { k: tb }), p: r3(me), d: brut(cam.getForwardRay(1).direction) }; if (this.point && !g && !hd.length) m.o = r3(this.point); if (hd.length) m.h = hd.map(r3); if (g) m.g = { id: g.id, p: brut(g.p), q: [g.q.x, g.q.y, g.q.z, g.q.w].map((x) => +x.toFixed(3)) };
    const j = JSON.stringify(m), n = performance.now(); if (j !== this.last || n - this.lt > 3000) { this.last = j; this.lt = n; this.s.see(m); }
  }
}
