// Souris / tactile : survol, clic, glisser-déposer en 3D.
import { PointerEventTypes, Plane, Vector3, Quaternion, Matrix, Color3 } from './babylon.js';
import * as R from './rules.js';
import { BENCH } from './room.js';
import { CABLE_DEF } from './cables.js';

const same = (a, b) => a && b && a.kind === b.kind && a.id === b.id && a.end === b.end;
export class Controls {
  constructor(scene, cam, lab, ui) {
    Object.assign(this, { scene, cam, lab, ui }); this.hover = null; this.xr = false; this.quat = new Quaternion();
    scene.onPointerObservable.add((e) => { if (this.xr) return; if (e.type === PointerEventTypes.POINTERDOWN) this.down(e); else if (e.type === PointerEventTypes.POINTERUP) this.up(e); else if (e.type === PointerEventTypes.POINTERMOVE) this.moved = true; });
    scene.onBeforeRenderObservable.add(() => { if (!this.xr) this.frame(); });
  }
  pick() { const s = this.scene; const r = s.pick(s.pointerX, s.pointerY, (m) => m.isPickable && m.isEnabled() && m.metadata); return r?.hit ? r : null; }
  /** Objet touché ; sur la gaine d'un câble, on vise la fiche la plus proche */
  meta(r) { const d = r?.pickedMesh.metadata || null; return d?.kind === 'cable' && !d.end ? { ...d, end: this.lab.cables[d.id].endAt(r.pickedPoint) } : d; }
  describe(d) {
    const s = this.lab.s; if (!d) return null;
    switch (d.kind) {
      case 'part': if (d.id === 'cpu' && this.lab.pasteAt(d, this.lab.tool)) return [R.PARTS.cpu.name, this.lab.tool === 'wipe' ? 'Cliquer ou frotter pour nettoyer la pâte' : 'Cliquer pour déposer la pâte'];
        return [R.PARTS[d.id].name, s.parts[d.id] ? 'Glisser pour démonter' : 'Glisser vers son emplacement'];
      case 'screw': { const p = d.id.split(':')[0]; return [s.screws[d.id] ? `Vis : ${R.PARTS[p].name}` : s.parts[p] ? 'Trou de vis' : 'Vis', s.parts[p] ? (s.screws[d.id] ? 'Cliquer pour dévisser' : 'Cliquer pour visser') + ' (Maj : toutes)' : 'Pièce non montée']; }
      case 'cable': return [R.cableName(d.id, d.end), R.plugged(s, d.id, d.end) ? 'Cliquer pour débrancher' : 'Glisser vers le port'];
      case 'lever': return ['Levier du socket', s.lever === 'open' ? 'Cliquer pour rabattre' : 'Cliquer pour relever']; case 'psuSwitch': return ['Interrupteur de l’alimentation', s.psuSwitch ? 'Position I (marche)' : 'Position O (arrêt)'];
      case 'power': return ['Bouton d’allumage', 'Cliquer pour appuyer']; case 'porte': return this.passage?.tip(d.id); case 'table': return this.ui.tipTable(d.id); case 'tool': return [d.id === 'strap' ? 'Bracelet antistatique' : R.TOOLS[d.id === 'driver' ? 'driver' : d.id], 'Cliquer pour prendre']; default: return null;
    }
  }
  overlay(d, on) { const L = this.lab; const ms = !d ? [] : d.kind === 'part' ? L.parts[d.id].meshes : d.kind === 'cable' ? L.cables[d.id].plug(d.end).meshes : d.kind === 'lever' ? L.parts.motherboard.leverMeshes : d.kind === 'psuSwitch' ? L.parts.psu.switchMeshes : d.kind === 'power' ? L.case.buttonMeshes : d.kind === 'porte' ? this.passage?.portes[0].ms || [] : d.kind === 'tool' && L.tools[d.id] ? L.tools[d.id].meshes : []; for (const m of ms) { if (m.material.name === 'hit' || m.material.name === 'glass') continue; m.renderOverlay = on; m.overlayColor = Color3.FromHexString('#4cc3ff'); m.overlayAlpha = 0.16; } }
  setHover(d) { if (same(d, this.hover)) return; this.overlay(this.hover, false); this.hover = d; this.overlay(d, true); this.ui.tip(this.describe(d)); if (d?.kind === 'screw' && this.lab.tool === 'driver' && !this.lab.screws[d.id].busy && this.lab.s.parts[d.id.split(':')[0]]) { const h = this.lab.screws[d.id].hole; h.computeWorldMatrix(true); const m = h.getWorldMatrix(), q = new Quaternion(), p = new Vector3(); m.decompose(undefined, q, p); this.lab._driverAt(p.add(Vector3.TransformNormal(Vector3.Up(), m).normalize().scale(0.006)), q); } else if (!this.scene_busy) this.lab._driverFree(); }
  down(e) {
    if (e.event.button !== 0) return; const r = this.pick(); this.x0 = this.scene.pointerX; this.y0 = this.scene.pointerY; this.d = this.meta(r); this.r = r; this.shift = e.event.shiftKey; const d = this.d; if (!d) return;
    if (this.lab.mode !== 'instruction' && this.lab.pasteAt(d, this.lab.tool, r.pickedPoint)) { this.d = null; this.wiping = true; this.cam.detachControl(); this.lab.usePaste(this.lab.tool); return; } // cliquer ou frotter : la vue ne tourne pas
    const drag = this.lab.mode !== 'instruction' && this.lab.tool === 'hand' && (d.kind === 'part' ? !this.lab.held.size && !this.lab.parts[d.id].seating : d.kind === 'cable'); this.can = drag && (d.kind === 'part' ? !this.lab.s.parts[d.id] || R.canRemove(this.lab.s, d.id).ok : R.canCable(this.lab.s, d.id, d.end).ok || !R.plugged(this.lab.s, d.id, d.end));
    if (this.can) this.cam.detachControl();
  }
  start() {
    const d = this.d, L = this.lab; if (d.kind === 'part') { if (!L.grab(d.id)) return this.cancel(); this.part = d.id; const p = L.parts[d.id], app = p.app; p.app = null; this.pull = app ? app.map((v) => v.clone()) : null; this.carryQ = Quaternion.Identity(); this.setHover(null); }
    else { if (!L.grabCable(d.id, d.end)) return this.cancel(); this.cab = d.id; this.end = d.end; this.setHover(null); } this.ui.dragging(true);
  }
  cancel() { this.can = false; this.d = null; this.cam.attachControl(true); }
  screenDist(p) { const e = this.scene.getEngine(), v = Vector3.Project(p, Matrix.IdentityReadOnly, this.scene.getTransformMatrix(), this.cam.viewport.toGlobal(e.getRenderWidth(), e.getRenderHeight())); const k = e.getHardwareScalingLevel(); return v.z < 0 || v.z > 1 ? 1e9 : Math.hypot(v.x * k - this.scene.pointerX, v.y * k - this.scene.pointerY); }
  ground(y) { const r = this.scene.createPickingRay(this.scene.pointerX, this.scene.pointerY, Matrix.Identity(), this.cam), t = r.intersectsPlane(Plane.FromPositionAndNormal(new Vector3(0, y, 0), Vector3.Up())); const p = t != null && t < 6 ? r.origin.add(r.direction.scale(t)) : r.origin.add(r.direction.scale(Math.max(1.2, this.cam.radius))); p.x = Math.max(-1.25, Math.min(1.25, p.x)); p.z = Math.max(-0.55, Math.min(0.5, p.z)); p.y = Math.max(p.y, BENCH + 0.02); return p; }
  frame() {
    const L = this.lab, dt = Math.min(0.05, this.scene.getEngine().getDeltaTime() / 1000), k = 1 - Math.exp(-dt * 14);
    if (this.can && this.d && !this.part && !this.cab && Math.hypot(this.scene.pointerX - this.x0, this.scene.pointerY - this.y0) > 6) this.start();
    if (this.part) {
      const id = this.part, n = L.parts[id].node; let best = null; for (const s of L.freeSlots(id)) { const d = this.screenDist(L.slotWorld(s).p); if (d < 85 && (!best || d < best.d)) best = { s, d }; }
      this.slot = best?.s || null; L.hotSlot(id, this.slot); let to, q = Quaternion.Identity();
      if (this.pull) { to = this.pull[0]; if (Vector3.Distance(n.position, to) < 0.012) { this.pull.shift(); if (!this.pull.length) this.pull = null; } }
      if (!this.pull && this.slot) { const w = L.slotWorld(this.slot), a = L.approach(this.slot).at(-1); to = Vector3.Lerp(w.p, a, 0.55); q = w.q; }
      else if (!this.pull) { const inside = this.ground(BENCH + 0.02); const over = inside.x < -0.18 && inside.x > -0.7; q = over ? Quaternion.Identity() : L.home[id].q; const h = L.parts[id]; const c = Vector3.Zero(); h.center.rotateByQuaternionToRef(q, c); to = this.ground(BENCH + (over ? 0.33 : 0.13)).subtract(c); }
      Vector3.LerpToRef(n.position, to, this.pull ? 1 - Math.exp(-dt * 22) : k, n.position); Quaternion.SlerpToRef(n.rotationQuaternion, q, k, n.rotationQuaternion); return;
    }
    if (this.cab) {
      const c = L.cables[this.cab]; const near = L.portNear(this.cab, this.end, (w) => { const d = this.screenDist(w.p); return d < 60 ? d : null; }); this.port = near; let p, q;
      L.mark(near?.ok ? null : { kind: 'port', id: this.cab }); if (near) { const w = L.cables[near.k].portPose(near.end); q = w.q; p = w.p.add(Vector3.Up().applyRotationQuaternion(w.q).scale(0.022)); } else { p = this.ground(BENCH + (this.scene.pointerX && this.ground(BENCH).x < -0.2 ? 0.27 : 0.1)); q = c.drag.q; }
      this.ui.portHint(this.cab, this.port); const dr = c.drag; dr.p = Vector3.Lerp(dr.p, p, k); dr.q = Quaternion.Slerp(dr.q, q, k); L.marker.setEnabled(false); return;
    }
    if (this.moved && !this.d) { this.moved = false; const r = this.pick(); let d = this.meta(r); if (d && this.lab.pasteAt(d, this.lab.tool, r.pickedPoint)) d = this.lab.parts.cpu.meshes[0].metadata; if (d && ['screen', 'board'].includes(d.kind)) d = null; const cy = d?.kind === 'cy'; if (cy) d = null; this.setHover(d); this.scene.getEngine().getRenderingCanvas().style.cursor = cy ? 'pointer' : d ? (d.kind === 'case' ? 'default' : d.kind === 'part' || d.kind === 'cable' ? 'grab' : 'pointer') : 'default'; }
  }
  up() {
    if (this.wiping) { this.wiping = false; this.cam.attachControl(true); return; }
    const L = this.lab; if (this.part) { const id = this.part; this.part = null; this.ui.dragging(false); if (this.slot) L.place(id, this.slot); else L.drop(id); this.cancel(); return; }
    if (this.cab) { const id = this.cab, port = this.port; this.cab = null; this.ui.dragging(false); this.ui.portHint(null); L.markT = L.guideT || null; if (port && !port.ok) { L.releaseCable(id, this.end, false); L.stats.errors++; L.audio.error(); L.emit('msg', `Ce connecteur n’entre pas ici : ce port attend « ${R.cableName(port.k, port.end)} ».`, 'warn'); } else L.releaseCable(id, this.end, !!port); this.cancel(); return; }
    const d = this.d, still = Math.hypot(this.scene.pointerX - this.x0, this.scene.pointerY - this.y0) < 6; const was = this.can; this.d = null; this.can = false; if (was) this.cam.attachControl(true); if (!d || !still) return; const now = performance.now(), dbl = same(d, this.lastD) && now - this.lastT < 380; this.lastD = d; this.lastT = now; this.act(d, dbl, this.shift, this.r);
  }
  act(d, dbl, shift, r) {
    const L = this.lab; switch (d.kind) {
      case 'porte': this.passage?.franchir(d.id); break; case 'table': this.ui.atelier.aller(d.id); break;
      case 'screw': shift ? L.allScrews(d.id.split(':')[0]) : L.screw(d.id); break;
      case 'cable': this.ui.select(d); if (R.plugged(L.s, d.id, d.end) || dbl) L.cable(d.id, d.end); break;
      case 'lever': L.lever(); break; case 'psuSwitch': L.psuSwitch(); break; case 'power': L.power(); break; case 'tool': L.setTool(d.id === L.tool ? 'hand' : d.id); break;
      case 'case': if (dbl) L.tilt(); break; case 'cy': r && L.trace.click(d.id, r.getTextureCoordinates()); break; case 'board': r && this.ui.board.click(r.getTextureCoordinates()); break;
      case 'part': if (d.id === 'cpu' && (L.tool === 'paste' || L.tool === 'wipe')) { L.usePaste(L.tool); break; } this.ui.select(d); if (dbl) L.auto(d.id); else if (L.mode !== 'instruction' && L.tool === 'hand' && L.s.parts[d.id]) { const c = R.canRemove(L.s, d.id); if (d.id === 'cpu' && L.pasteAt(d, 'wipe')) L.emit('msg', 'Pour nettoyer la pâte, prenez le chiffon (touche 4), puis frottez le processeur.', 'info'); else if (!c.ok) L.emit('msg', c.reason, c.danger ? 'danger' : 'info'); } break;
    }
  }
}
