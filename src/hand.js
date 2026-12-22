// La main : viser, saisir, porter, présenter devant une prise, enficher ou lâcher. Souris, doigt et manettes VR.
import { Vector3, Quaternion, Matrix } from '@babylonjs/core';
import { makeGlove } from './xr.js';
import { look, hitSolid } from './rope.js';

const REACH = 1.9, ID = Matrix.Identity();
export class Hand {
  constructor(st) { this.st = st; this.items = new Map(); this.held = null; this.vr = new Map(); this.glove = makeGlove(st.scene, 'right'); this.glove.root.rotationQuaternion = new Quaternion(); this.glove.root.setEnabled(false); }
  add(it) { this.items.set(it.id, it); }
  ray(x = this.st.scene.pointerX, y = this.st.scene.pointerY) { return this.st.scene.createPickingRay(x, y, ID, this.st.cam); }
  /** Ce que l'on vise, avec une tolérance d'écran (plus large au doigt) */
  aim(r, list, tol) { let b = null; for (const t of list) { const p = t.p || t.pos(), v = p.subtract(r.origin), k = Vector3.Dot(v, r.direction); if (k < 0.05) continue; const d = v.subtract(r.direction.scale(k)).length(), w = d / Math.max(t.size || 0.012, k * tol); if (w < 1 && (!b || w < b.w)) b = { t, w, k }; } return b && hitSolid(r.origin, r.direction) > b.k - 0.1 ? b : null; }
  get tol() { return this.st.touch ? 0.04 : 0.02; }
  near(k) { return !this.st.walk.on || k < REACH; }
  at() { const b = this.aim(this.ray(), [...this.items.values()].filter((i) => !i.off?.()), this.tol); return b && { it: b.t, k: b.k, far: !this.near(b.k) }; }
  take(a) {
    const it = a.it, st = this.st; if (a.far) { st.say('Trop loin. Approchez-vous pour l’attraper.', 'info'); return false; } const who = st.pres?.holder(it.id); if (who) { st.say(`${who.name} le tient déjà.`, 'info'); return false; }
    if (it.press) { it.press(); return false; } if (it.can && !it.can()) { it.refuse?.(); return false; } it.take(); this.held = { it, k: Math.max(0.3, a.k), p: it.pos().clone(), q: null, t: null }; this.st.hover(null); return true;
  }
  update(dt) {
    const h = this.held, G = this.glove.root; if (!h) { G.setEnabled(false); return; } const st = this.st, r = this.ray(), T = this.aim(r, h.it.targets(), this.tol * 1.6), ok = T && this.near(T.k) ? T.t : null; let want = st.walk.on ? 0.62 : h.k; want = Math.min(want, Math.max(0.18, hitSolid(r.origin, r.direction) - 0.07)); h.k += (want - h.k) * Math.min(1, dt * 8);
    const s = 1 - Math.exp(-dt * 20), d = r.direction, raw = r.origin.add(d.scale(h.k)), free = h.it.limit ? h.it.limit(raw) : raw; let p = free, q = h.it.face ? h.it.face(d) : look(d); if (ok) { q = ok.q; p = ok.p.subtract(Vector3.Forward().rotateByQuaternionToRef(q, new Vector3()).scale(h.it.out)); const l = h.it.limit ? h.it.limit(p) : p; if (Vector3.Distance(l, p) > 0.02) { h.t = null; p = l; if (!h.short) { h.short = true; st.say('Le cordon est trop court pour cette prise.', 'warn'); } } else h.t = ok; } else { h.t = null; h.short = false; if (Vector3.Distance(raw, free) > 1.1) { st.say('Le cordon est tendu : il vous échappe des mains.', 'warn'); this.release(true); return; } }
    h.p = Vector3.Lerp(h.p, p, s); h.q = h.q ? Quaternion.Slerp(h.q, q, s) : q; h.it.move(h.p.clone(), h.q.clone()); st.hud.tip(h.t ? [h.t.label[0].toUpperCase() + h.t.label.slice(1), 'Relâchez ou cliquez pour brancher'] : null);
    G.setEnabled(st.walk.on); if (st.walk.on) { const c = st.cam, cq = look(c.getForwardRay(1).direction), o = new Vector3(0.055, -0.05, -0.13).rotateByQuaternionToRef(cq, new Vector3()); G.position.copyFrom(h.p.add(o)); G.rotationQuaternion.copyFrom(cq.multiply(Quaternion.RotationYawPitchRoll(-0.35, -0.3, 0.5))); this.glove.pose(0.75); }
  }
  release(lose) { const h = this.held; if (!h) return; if (!lose) this.update(0.4); const t = this.held?.t; this.held = null; this.glove.root.setEnabled(false); this.st.hud.tip(null); h.it.drop(lose ? null : t); }
  forget(id) { if (this.held?.it.id === id) { this.held = null; this.glove.root.setEnabled(false); } for (const [h, v] of this.vr) if (v.it.id === id) this.vr.delete(h); }
  /** Objet tenu, transmis aux autres participants */
  shared() { const v = this.held || [...this.vr.values()][0]; return v?.q ? { id: v.it.id, p: v.p, q: v.q } : null; }
  // ------------------------------------------------------------ casque
  xrPos(h) { return Vector3.TransformCoordinates(new Vector3(0, 0, 0.06), h.a.computeWorldMatrix(true)); }
  xrPress(h, ray) {
    const P = this.xrPos(h); let it = null, m = 0.1; for (const i of this.items.values()) { if (i.off?.()) continue; const d = Vector3.Distance(P, i.pos()); if (d < m) { m = d; it = i; } } if (!it) { const b = this.aim(ray, [...this.items.values()].filter((i) => !i.off?.()), 0.03); if (b && b.k < 2) it = b.t; } if (!it) return false;
    const who = this.st.pres?.holder(it.id) || [...this.vr.values()].some((v) => v.it === it); if (who) return true; if (it.press) { it.press(); return true; } if (it.can && !it.can()) { it.refuse?.(); return true; } it.take(); this.vr.set(h, { it, p: it.pos().clone(), q: h.a.rotationQuaternion.clone(), t: null }); return true;
  }
  xrMove(h, dt) { const v = this.vr.get(h); if (!v) return; const P = this.xrPos(h), s = 1 - Math.exp(-dt * 25); let p = v.it.limit ? v.it.limit(P) : P, q = v.it.face ? v.it.face(Vector3.Forward().rotateByQuaternionToRef(h.a.rotationQuaternion, new Vector3())) : h.a.rotationQuaternion.clone(), b = null; for (const t of v.it.targets()) { const d = Vector3.Distance(t.p, P); if (d < 0.075 && (!b || d < b.d)) b = { t, d }; } if (b && b.t.id !== v.t?.id) h.buzz?.(0.35, 25); v.t = b?.t || null; if (b) { q = b.t.q; p = b.t.p.subtract(Vector3.Forward().rotateByQuaternionToRef(q, new Vector3()).scale(v.it.out)); } v.p = Vector3.Lerp(v.p, p, s); v.q = Quaternion.Slerp(v.q, q, s); v.it.move(v.p.clone(), v.q.clone()); }
  xrRelease(h) { const v = this.vr.get(h); if (!v) return; this.vr.delete(h); if (v.t) h.buzz?.(0.8, 70); v.it.drop(v.t); }
}
