// L'atelier : relie les règles (rules.js) aux objets 3D, joue les gestes et les animations.
import { TransformNode, Vector3, Quaternion, Mesh, Matrix, Color3 } from './babylon.js';
import { setTimeout } from './vie.js';
import * as R from './rules.js';
import { buildPC, SLOT_POSE, SCREW_POSE } from './models.js';
import { Cable, CABLE_DEF, v3 } from './cables.js';
import { Geo, rng } from './geo.js';
import { M } from './materials.js';
import { BENCH } from './room.js';
import { Marker } from './marker.js';
import { depart } from './tables.js';

const H = Math.PI / 2, E = (r) => Quaternion.FromEulerAngles(...r);
const ease = (t) => t * t * (3 - 2 * t);
export const MAT_Y = BENCH + 0.0028;

// Place de chaque pièce démontée : [x, z, rotation]
const HOME = {
  motherboard: [-0.04, -0.305, [0, 0, 0]], gpu: [0.245, -0.395, [H, 0, 0]], psu: [0.485, -0.385, [H, 0, 0]], hdd: [0.5, -0.24, [H, 0, 0]],
  cooler: [0.185, -0.245, [0, 0, 0]], fan: [0.335, -0.255, [0, 0, H]], ioshield: [-0.06, -0.09, [0, H, -H]], cpu: [0.115, -0.03, [0, 0, 0]],
  ram1: [0.265, -0.125, [0, H, H]], ram2: [0.265, -0.07, [0, H, H]], ssd: [0.415, -0.125, [0, 0, 0]], battery: [0.415, -0.075, [0, 0, 0]], panel: [-0.99, -0.12, [0, 0, 0]],
};
const DISH = [0.63, -0.115];
export const LYING = { p: new Vector3(-0.45, BENCH + 0.001, 0), q: Quaternion.Identity() };
export const UPRIGHT = { p: new Vector3(-0.45, BENCH + 0.249, 0.11), q: E([-H, 0, 0]) };

export class Lab {
  constructor(scene, audio) {
    this.scene = scene; this.audio = audio; this.L = {}; this.tweens = new Set(); this.held = new Set(); this.tool = 'hand'; this.mode = 'libre'; this.stats = { errors: 0, esd: 0, hints: 0, t0: performance.now() };
    this.bench = new TransformNode('bench', scene); this.bench.position.y = BENCH; this.caseNode = new TransformNode('caseRoot', scene); this.caseNode.rotationQuaternion = LYING.q.clone(); this.caseNode.position.copyFrom(LYING.p);
    this.world = new TransformNode('world0', scene);
    const pc = buildPC(scene, this.caseNode); this.case = pc.case; this.parts = pc.parts;
    for (const p of Object.values(this.parts)) p.node.rotationQuaternion = Quaternion.Identity();
    this._home(); this._screws(); this._tools();
    this.cables = {}; for (const id in R.CABLES) this.cables[id] = new Cable(id, (n) => this.nodeOf(n).computeWorldMatrix(true), scene);
    this.ghosts = {}; this.marker = new Marker(scene);
    this.s = R.createState(true); this.boot = null; this.leverT = 0; this.rot = 0; this.temp = 24;
    scene.onBeforeRenderObservable.add(() => this.update(Math.min(0.05, scene.getEngine().getDeltaTime() / 1000)));
    this.applyAll();
    for (const k of ['grab', 'screw', 'allScrews', 'cable', 'grabCable', 'lever', 'usePaste', 'tilt', 'power', 'psuSwitch', 'replace', 'auto', 'strap']) { const f = this[k].bind(this); this[k] = (...a) => (this.locked() ? false : f(...a)); }
  }
  /** Pendant le trajet d'une instruction, le matériel ne se démonte pas */
  locked() { if (this.mode !== 'instruction') return false; this.emit('msg', 'Dans cette séance, on suit l’instruction : cliquez les blocs des deux panneaux. Le matériel est verrouillé.', 'info'); return true; }
  on(t, f) { (this.L[t] ||= []).push(f); return this; }
  emit(t, ...a) { (this.L[t] || []).forEach((f) => f(...a)); }
  nodeOf(n) { return n === 'case' ? this.caseNode : n === 'bench' ? this.bench : n === 'world' ? this.world : this.parts[n].node; }
  meshes() { return [...this.case.meshes, ...this.case.buttonMeshes, ...Object.values(this.parts).flatMap((p) => [...p.meshes, ...(p.leverMeshes || []), ...(p.plateMeshes || []), ...(p.switchMeshes || [])]), ...Object.values(this.cables).flatMap((c) => c.meshes), ...this.toolMeshes, ...this.screwSrc]; }

  // ------------------------------------------------------------ construction
  _home() {
    this.home = {};
    for (const id in HOME) {
      const [x, z, r] = HOME[id], p = this.parts[id], q = E(r), m = Matrix.Compose(Vector3.One(), q, Vector3.Zero()); const lo = new Vector3(9, 9, 9), hi = new Vector3(-9, -9, -9);
      for (let i = 0; i < 8; i++) { const c = Vector3.TransformCoordinates(new Vector3(i & 1 ? p.lo.x : p.hi.x, i & 2 ? p.lo.y : p.hi.y, i & 4 ? p.lo.z : p.hi.z), m); lo.minimizeInPlace(c); hi.maximizeInPlace(c); }
      p.restLo = lo; p.restHi = hi; const base = id === 'panel' ? BENCH + 0.0005 : MAT_Y;
      this.home[id] = { p: new Vector3(x - (lo.x + hi.x) / 2, base - lo.y, z - (lo.z + hi.z) / 2), q, base };
      p.center = p.lo.add(p.hi).scale(0.5); p.size = p.hi.subtract(p.lo);
    }
  }
  _screws() {
    const mk = (n, k) => {
      const g = new Geo(); const d = 0.0066 * k, c = k > 1.2 ? '#2b2e31' : '#c3c8cc', m = k > 1.2 ? M.anod : M.metal;
      if (k > 1.2) { g.cyl(m, d * 1.25, 0.0085, [0, 0.0045, 0], { c, t: 26 }); for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; g.box(m, [0.0007, 0.0075, 0.0009], [Math.cos(a) * d * 0.63, 0.0045, Math.sin(a) * d * 0.63], { c, b: 0, r: [0, -a, 0] }); } }
      else { g.cyl(m, d, 0.0011, [0, 0.0006, 0], { c, t: 6 }); g.cyl(m, d * 0.86, 0.0016, [0, 0.0019, 0], { c, dt: d * 0.55, t: 20 }); }
      const y = k > 1.2 ? 0.0088 : 0.0027; for (const r of [0, H]) g.box(M.plastic, [d * 0.46, 0.0002, d * 0.1], [0, y, 0], { c: '#0a0b0b', b: 0, r: [0, r, 0] });
      g.cyl(m, 0.0032, 0.0065, [0, -0.0032, 0], { c, t: 10 }); for (let i = 0; i < 6; i++) g.torus(m, 0.0031, 0.0006, [0, -0.001 - i * 0.001, 0], { c, t: 10 });
      const ms = g.build(n, null, this.scene, {}); ms.forEach((q) => { q.isVisible = false; q.isPickable = false; }); return ms;
    };
    const std = mk('screw', 1), thumb = mk('thumb', 1.7); this.screwSrc = [...std, ...thumb]; this.screws = {}; const r = rng(99);
    for (const key of R.SCREW_IDS) {
      const [p, i] = key.split(':'), [pos, rot] = SCREW_POSE[p][+i], n = new TransformNode('s_' + key, this.scene); n.rotationQuaternion = Quaternion.Identity();
      const ms = (p === 'panel' ? thumb : std).map((q) => { const k = q.createInstance('si_' + key); k.parent = n; k.metadata = { kind: 'screw', id: key }; k.isPickable = true; return k; });
      const a = r() * 6.283, d = Math.sqrt(r()) * 0.027; const out = { p: new Vector3(DISH[0] + Math.cos(a) * d, MAT_Y + 0.0062 + r() * 0.004, DISH[1] + Math.sin(a) * d), q: E([H * 0.92, r() * 6.28, 0]) };
      const hg = new Geo(); hg.torus(M.hole, p === 'panel' ? 0.016 : 0.0125, 0.0015, [0, 0.0012, 0], { t: 24 }); const hole = new TransformNode('h_' + key, this.scene); hole.parent = this.parts[p].node; hole.position.copyFrom(v3(pos)); hole.rotationQuaternion = E(rot); hg.build('hole', hole, this.scene, { kind: 'screw', id: key }, { noCast: true });
      const hit = new Geo(); hit.cyl(M.ghostHit, 0.014, 0.008, [0, 0.003, 0], { t: 8 }); hit.build('holehit', hole, this.scene, { kind: 'screw', id: key }, { noCast: true }); hole.setEnabled(false);
      this.screws[key] = { node: n, part: p, pos: v3(pos), rot: E(rot), out, hole, meshes: ms, thumb: p === 'panel' };
    }
  }
  _tools() {
    this.tools = {}; this.toolMeshes = [];
    const mk = (id, g, p, r) => { const n = new TransformNode('tool_' + id, this.scene); n.rotationQuaternion = E(r); n.position.set(p[0], p[1], p[2]); const ms = g.build('tool_' + id, n, this.scene, { kind: 'tool', id }); this.toolMeshes.push(...ms); this.tools[id] = { node: n, home: { p: n.position.clone(), q: n.rotationQuaternion.clone() }, meshes: ms }; };
    let g = new Geo(); g.cyl(M.chrome, 0.0055, 0.1, [0, 0.052, 0], { t: 14 }); g.cyl(M.metal, 0.0014, 0.006, [0, 0.002, 0], { dt: 0.0055, c: '#33373a', t: 8 }); g.cyl(M.rubber, 0.019, 0.02, [0, 0.112, 0], { c: '#17191b', dt: 0.023, t: 16 }); g.cyl(M.gloss, 0.026, 0.07, [0, 0.157, 0], { c: '#c4532d', t: 8 }); g.cyl(M.rubber, 0.028, 0.012, [0, 0.198, 0], { c: '#17191b', dt: 0.02, t: 16 });
    mk('driver', g, [0.715, MAT_Y + 0.0145, -0.44], [H, 0, 0]);
    g = new Geo(); g.cyl(M.gloss, 0.0025, 0.014, [0, 0.007, 0], { c: '#e5e7e8', dt: 0.004, t: 12 }); g.cyl(M.gloss, 0.012, 0.055, [0, 0.0415, 0], { c: '#c9cdd0', t: 20 }); g.cyl(M.paste, 0.0122, 0.03, [0, 0.032, 0], { t: 20 }); g.cyl(M.plastic, 0.02, 0.002, [0, 0.069, 0], { c: '#e5e7e8', t: 20 }); g.cyl(M.plastic, 0.007, 0.03, [0, 0.084, 0], { c: '#e5e7e8', t: 12 }); g.cyl(M.plastic, 0.016, 0.0025, [0, 0.1, 0], { c: '#e5e7e8', t: 20 });
    mk('paste', g, [0.545, MAT_Y + 0.0095, 0.005], [0, 0, -H]);
    g = new Geo(); for (let i = 0; i < 4; i++) g.surf(M.cloth, (u, v) => [(u - 0.5) * 0.07, 0.0018 + i * 0.0022 + Math.sin(u * 9 + i) * Math.cos(v * 7 + i * 2) * 0.0011, (v - 0.5) * 0.06], 12, 12, [0, 0, 0], { double: true, c: i & 1 ? '#e7e9ea' : '#ffffff' });
    mk('wipe', g, [0.735, MAT_Y, 0.0], [0, 0.2, 0]);
    g = new Geo(); g.cyl(M.gloss, 0.044, 0.1, [0, 0.05, 0], { c: '#dfe9ee', t: 28 }); g.cyl(M.gloss, 0.044, 0.018, [0, 0.109, 0], { c: '#dfe9ee', dt: 0.02, t: 28 }); g.cyl(M.plastic, 0.022, 0.022, [0, 0.128, 0], { c: '#2467a6', t: 20 }); g.surf(M.ipa, (u, v) => { const a = (u - 0.5) * 3.6; return [Math.sin(a) * 0.0222, 0.02 + v * 0.06, -Math.cos(a) * 0.0222]; }, 20, 1, [0, 0, 0], { double: false });
    const b = new TransformNode('ipa', this.scene); b.position.set(0.84, BENCH, 0.05); this.toolMeshes.push(...g.build('ipa', b, this.scene, { kind: 'tool', id: 'wipe' }));
    // bracelet antistatique
    g = new Geo(); g.torus(M.rubber, 0.068, 0.007, [0, 0.0045, 0], { c: '#2467a6', t: 40 }); g.box(M.metal, [0.016, 0.009, 0.008], [0.034, 0.005, 0], { c: '#c9ced2', r: [0, H, 0] }); g.cyl(M.chrome, 0.009, 0.006, [0.04, 0.0095, 0], {});
    const cord = []; for (let i = 0; i < 220; i++) { const t = i / 219, a = i * 0.9; cord.push([0.042 + (-0.33 - 0.042) * t * 0.1 - 0.0 + Math.sin(t * 3) * 0.02 + Math.cos(a) * 0.0035, 0.0055 + Math.sin(a) * 0.0035, 0.012 + t * 0.07]); } g.tube(M.gloss, cord, 0.0011, { c: '#1c4f7f', t: 6 });
    mk('strap', g, [0.0, MAT_Y, 0.02], [0, 0, 0]);
  }
  ghost(id, slot) {
    const key = id + slot; if (this.ghosts[key]) return this.ghosts[key];
    const p = this.parts[id]; p.node.computeWorldMatrix(true); const inv = p.node.getWorldMatrix().clone().invert();
    const cl = p.meshes.filter((m) => m.material !== M.ghostHit).map((m) => { const c = m.clone('g', null); c.parent = null; m.computeWorldMatrix(true); c.position.setAll(0); c.rotationQuaternion = Quaternion.Identity(); c.makeGeometryUnique(); c.bakeTransformIntoVertices(m.getWorldMatrix().multiply(inv)); return c; });
    const g = Mesh.MergeMeshes(cl, true, true); g.name = 'ghost_' + key; g.material = M.ghost; g.useVertexColors = false; g.isPickable = false; g.receiveShadows = false; g.metadata = null;
    g.parent = this.nodeOf(SLOT_POSE[slot][0]); g.position = v3(SLOT_POSE[slot][1]); g.rotationQuaternion = Quaternion.Identity(); g.setEnabled(false); return (this.ghosts[key] = g);
  }
  freeSlots(id) { return R.PARTS[id].slots.filter((s) => !R.slotUsed(this.s, s) && (s !== 'pcie' || this.s.parts.motherboard)); }
  showGhosts(id) { this.hideGhosts(); for (const s of this.freeSlots(id)) { const g = this.ghost(id, s); g.material = M.ghost; g.setEnabled(true); } }
  hideGhosts() { for (const g of Object.values(this.ghosts)) g.setEnabled(false); }
  hotSlot(id, slot) { for (const s of this.freeSlots(id)) this.ghost(id, s).material = s === slot ? M.ghostOk : M.ghost; }
  slotWorld(slot) { const [n, p] = SLOT_POSE[slot], m = this.nodeOf(n).computeWorldMatrix(true), q = new Quaternion(), pos = Vector3.TransformCoordinates(v3(p), m); m.decompose(undefined, q); return { p: pos, q }; }
  approach(slot) { const m = this.nodeOf(SLOT_POSE[slot][0]).computeWorldMatrix(true), b = v3(SLOT_POSE[slot][1]); return SLOT_POSE[slot][2].map((d) => Vector3.TransformCoordinates(b.add(v3(d)), m)); }

  // ------------------------------------------------------------ boucle
  tween(dur, f, done) { const t = { t: 0, dur, f, done }; this.tweens.add(t); return t; }
  wait(s) { return new Promise((r) => this.tween(s, () => {}, r)); }
  update(dt) {
    for (const t of [...this.tweens]) { t.t += dt; const k = Math.min(1, t.t / t.dur); t.f(k); if (k >= 1) { this.tweens.delete(t); t.done?.(); } }
    const on = this.s.power && this.boot?.spin; this.rot += ((on ? 1 : 0) - this.rot) * Math.min(1, dt * (on ? 1.6 : 0.8)); this.audio.fan(this.rot);
    const sp = (p, v) => this.parts[p].rotors.forEach((r) => (r.rotation.y += v * dt * this.rot));
    if (this.rot > 0.002) { const c = this.s.cables, d = this.s.defects, P = this.s.parts; if (P.cooler && c.cpuFan && !d.cooler) sp('cooler', 32); if (P.fan && c.sysFan) sp('fan', 24); if (c.frontFan) this.case.rotors.forEach((r) => (r.rotation.y += 24 * dt * this.rot)); if (P.gpu && R.linked(this.s, 'pcie')) sp('gpu', 20); if (P.psu) sp('psu', 14); }
    const rgb = this.rot * 1.0, t = performance.now() / 1000; M.rgb.emissiveIntensity = rgb * 2.6; M.bladeRgb.emissiveIntensity = rgb * 0.35; M.powerLed.emissiveIntensity = this.s.power ? 3 : 0;
    M.rgb.emissiveColor.copyFromFloats(0.06 + 0.05 * Math.sin(t * 0.5), 0.5 + 0.12 * Math.sin(t * 0.37 + 1), 1);
    for (const k in this.parts.motherboard.leds) this.parts.motherboard.leds[k].emissiveIntensity = this.s.power && this.boot?.led === k ? 5 : 0;
    const lt = this.s.lever === 'open' ? 1 : 0; this.leverT += Math.sign(lt - this.leverT) * Math.min(Math.abs(lt - this.leverT), dt * 1.8); const a = ease(Math.min(1, this.leverT * 1.6)), b = ease(Math.max(0, this.leverT * 1.6 - 0.6)); this.parts.motherboard.lever.rotation.x = a * 2.05; this.parts.motherboard.plate.rotation.x = b * 1.95;
    this.parts.psu.switch.rotation.z = this.s.psuSwitch ? 0.16 : -0.16;
    const mp = this.markT && this.targetPos(this.markT); if (mp) this.marker.point(mp); else this.marker.setEnabled(false);
    for (const c of Object.values(this.cables)) c.update(dt);
    for (const p of Object.values(this.parts)) if (p.remote) { const k = 1 - Math.exp(-dt * 12); Vector3.LerpToRef(p.node.position, p.remote.p, k, p.node.position); Quaternion.SlerpToRef(p.node.rotationQuaternion, p.remote.q, k, p.node.rotationQuaternion); }
  }
  move(id, pts, q, dur, done) { // déplacement d'une pièce le long de points monde
    const n = this.parts[id].node; this.parts[id].tw && this.tweens.delete(this.parts[id].tw); n.setParent(null); n.scaling.setAll(1); const P = [n.position.clone(), ...pts], q0 = n.rotationQuaternion.clone(); const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Vector3.Distance(P[i], P[i - 1]) + 1e-5);
    this.parts[id].tw = this.tween(dur, (k) => { const e = ease(k), s = e * D.at(-1); let i = 0; while (i < P.length - 2 && D[i + 1] < s) i++; Vector3.LerpToRef(P[i], P[i + 1], Math.min(1, (s - D[i]) / (D[i + 1] - D[i])), n.position); Quaternion.SlerpToRef(q0, q, Math.min(1, e * 1.25), n.rotationQuaternion); }, () => { this.parts[id].tw = null; done?.(); });
  }

  // ------------------------------------------------------------ état -> 3D
  applyAll() {
    this.tweens.clear(); this.pasting = false; this.held.clear(); this.hideGhosts(); const s = this.s, c = s.upright ? UPRIGHT : LYING; this.caseNode.position.copyFrom(c.p); this.caseNode.rotationQuaternion.copyFrom(c.q);
    for (const id of ['motherboard', ...Object.keys(this.parts).filter((k) => k !== 'motherboard')]) { this.parts[id].tw = null; const n = this.parts[id].node; n.setParent(null); n.scaling.setAll(1); if (s.parts[id]) this._seat(id, s.parts[id]); else { n.position.copyFrom(this.parts[id].dropped?.p || this.home[id].p); n.rotationQuaternion.copyFrom(this.home[id].q); } }
    for (const k in this.screws) this._screwPose(k);
    for (const k in this.cables) this.cables[k].set(s.far[k], s.cables[k], true);
    for (const k in this.tools) this._toolHome(k); this.tools.strap.node.setEnabled(!s.strap); this.leverT = s.lever === 'open' ? 1 : 0; this.refresh();
  }
  _seat(id, slot) { const n = this.parts[id].node, [h, p] = SLOT_POSE[slot]; n.parent = this.nodeOf(h); n.position.copyFrom(v3(p)); n.rotationQuaternion.copyFrom(Quaternion.Identity()); n.scaling.setAll(1); }
  _screwPose(k) { const c = this.screws[k], n = c.node; if (this.s.screws[k]) { n.parent = this.parts[c.part].node; n.position.copyFrom(c.pos); n.rotationQuaternion.copyFrom(c.rot); } else { n.parent = null; n.position.copyFrom(c.out.p); n.rotationQuaternion.copyFrom(c.out.q); } }
  _toolHome(k) { const t = this.tools[k]; if (t.hand) return; t.node.setParent(null); t.node.position.copyFrom(t.home.p); t.node.rotationQuaternion.copyFrom(t.home.q); }
  refresh() {
    const s = this.s, cpu = this.parts.cpu; cpu.pasteFresh.forEach((m) => m.setEnabled(s.paste === 'fresh' && !!s.parts.cpu)); cpu.pasteDry.forEach((m) => m.setEnabled(s.paste === 'dry'));
    for (const k in this.screws) { const c = this.screws[k]; c.hole.setEnabled(!!s.parts[c.part] && !s.screws[k] && !c.busy); }
    this.emit('change');
  }
  changed() { this.refresh(); }

  // ------------------------------------------------------------ messages
  fail(r) { if (r.danger) this.stats.errors++; else this.stats.errors += 0.34; this.audio.error(); this.emit('msg', r.reason, r.danger ? 'danger' : 'warn'); if (r.target && this.mode !== 'examen') { this.flash = r.target; this.mark(r.target, 2.6); } return false; }
  mark(t, dur) { this.markT = t; clearTimeout(this._mt); if (dur) this._mt = setTimeout(() => { this.markT = this.guideT || null; }, dur * 1000); }
  setGuide(t) { this.guideT = t; clearTimeout(this._mt); this.markT = t; }
  targetPos(t) {
    const top = (id) => { const p = this.parts[id], m = p.node.computeWorldMatrix(true); let y = -9; for (let i = 0; i < 8; i++) y = Math.max(y, Vector3.TransformCoordinates(new Vector3(i & 1 ? p.lo.x : p.hi.x, i & 2 ? p.lo.y : p.hi.y, i & 4 ? p.lo.z : p.hi.z), m).y); const c = Vector3.TransformCoordinates(p.center, m); return new Vector3(c.x, y, c.z); };
    switch (t.kind) {
      case 'part': return this.held.has(t.id) ? null : top(t.id);
      case 'screw': { const c = this.screws[t.id]; return this.s.parts[c.part] ? Vector3.TransformCoordinates(c.pos, this.parts[c.part].node.getWorldMatrix()) : null; }
      case 'cable': return this.cables[t.id].plug(t.end || R.missingEnd(this.s, t.id) || R.nextOff(this.s, t.id)).position.add(new Vector3(0, 0.03, 0));
      case 'lever': return this.parts.motherboard.lever.getAbsolutePosition().add(new Vector3(0, 0.01, 0));
      case 'psuSwitch': return this.parts.psu.switch.getAbsolutePosition().add(new Vector3(0, 0.015, 0));
      case 'power': return this.case.button.getAbsolutePosition().add(new Vector3(0, 0.012, 0));
      case 'paste': return top('cpu'); case 'tool': case 'strap': return (this.tools[t.id || 'strap'].node.getAbsolutePosition()).add(new Vector3(0, 0.02, 0));
      case 'case': return this.caseNode.position.add(new Vector3(0, 0.25, 0)); default: return null;
    }
  }

  // ------------------------------------------------------------ gestes : pièces
  /** Saisit une pièce. Renvoie false si elle est bloquée. */
  grab(id) {
    if (this.held.has(id)) return false;
    const slot = this.s.parts[id];
    if (slot) {
      const r = R.canRemove(this.s, id); if (!r.ok) return this.fail(r);
      const app = this.approach(slot); this.s.parts[id] = null; if (id === 'cooler' && this.s.paste !== 'none') this.s.paste = 'dry';
      this.audio.out(); this.parts[id].app = app; this.emit('done', 'remove', id);
    } else this.parts[id].app = null;
    if (R.PARTS[id].esd && !this.s.strap) { const p = this.parts[id]; if (!p.esd) { p.esd = true; this.stats.esd++; this.emit('msg', `Attention : ${R.PARTS[id].name} manipulé(e) sans bracelet antistatique.`, 'esd'); } }
    this.parts[id].dropped = null; this.held.add(id); this.parts[id].node.setParent(null); this.parts[id].tw && this.tweens.delete(this.parts[id].tw); this.parts[id].tw = null; this.showGhosts(id); this.emit('hold', id); this.changed(); return true;
  }
  /** Pose dans un emplacement */
  place(id, slot) {
    this.held.delete(id); this.hideGhosts(); const r = R.canInstall(this.s, id, slot); if (!r.ok) { this.fail(r); this.toHome(id); return false; }
    this.s.parts[id] = slot; if (id === 'cooler' && this.s.paste === 'fresh') this.s.paste = 'spread';
    const w = this.slotWorld(slot), app = this.approach(slot).reverse(); const n = this.parts[id].node; if (Vector3.Distance(n.position, w.p) < 0.08) app.shift(); this.parts[id].seating = true;
    this.move(id, [...app, w.p], w.q, 0.55, () => { this.parts[id].seating = false; if (this.s.parts[id] === slot) this._seat(id, slot); this.audio.click(id); this.refresh(); });
    this.emit('done', 'install', id); this.changed(); return true;
  }
  toHome(id) { this.parts[id].dropped = null; this.held.delete(id); this.hideGhosts(); const h = this.home[id], n = this.parts[id].node, up = Math.max(n.position.y, BENCH + 0.26); const pre = this.parts[id].app || []; this.parts[id].app = null; this.move(id, [...pre, new Vector3(h.p.x, up, h.p.z), h.p], h.q, 0.75, () => this.audio.drop(this.parts[id].size.length())); this.changed(); }
  /** Lâche : la pièce tombe sur l'établi à l'endroit survolé, sinon regagne sa place */
  drop(id) {
    const p = this.parts[id], n = p.node, h = this.home[id], x0 = n.position.x + p.restLo.x, x1 = n.position.x + p.restHi.x, z0 = n.position.z + p.restLo.z, z1 = n.position.z + p.restHi.z;
    const over = x0 > -0.17 && x1 < 0.8 && z0 > -0.49 && z1 < 0.11 && n.position.y > BENCH - 0.02;
    const clash = Object.keys(this.parts).some((o) => { if (o === id || this.s.parts[o] || this.held.has(o)) return false; const q = this.parts[o], m = q.dropped || this.home[o]; return m.p.x + q.restLo.x < x1 && m.p.x + q.restHi.x > x0 && m.p.z + q.restLo.z < z1 && m.p.z + q.restHi.z > z0; });
    if (!over || clash) return this.toHome(id);
    this.held.delete(id); this.hideGhosts(); const to = new Vector3(n.position.x, h.base - p.restLo.y, n.position.z); p.dropped = { p: to }; const dy = Math.max(0.01, n.position.y - to.y), q0 = n.rotationQuaternion.clone(), y0 = n.position.y;
    p.tw = this.tween(Math.sqrt((2 * dy) / 9.81) + 0.09, (k) => { n.position.y = y0 + (to.y - y0) * k * k; Quaternion.SlerpToRef(q0, h.q, k, n.rotationQuaternion); }, () => { p.tw = null; this.audio.drop(p.size.length()); }); this.changed();
  }
  /** Raccourci (double-clic / bouton de la fiche) */
  auto(id) {
    if (this.s.parts[id]) { if (!this.grab(id)) return false; this.held.delete(id); this.toHome(id); return true; }
    let sl = this.freeSlots(id); if (id.startsWith('ram')) sl = ['dimm2', 'dimm4', 'dimm1', 'dimm3'].filter((q) => sl.includes(q));
    const r = sl.length ? R.canInstall(this.s, id, sl[0]) : { ok: false, reason: id === 'gpu' ? 'Fixez d’abord la carte mère dans le boîtier.' : 'Aucun emplacement libre.' }; if (!r.ok) return this.fail(r);
    if (!this.grab(id)) return false; return this.place(id, sl[0]);
  }
  replace(id) { if (this.s.parts[id]) return this.fail({ reason: 'Démontez la pièce avant de la remplacer.' }); if (this.s.defects[id]) { delete this.s.defects[id]; this.emit('msg', `${R.PARTS[id].name} : pièce neuve prise en stock.`, 'ok'); } else { this.stats.errors++; this.emit('msg', 'Pièce remplacée, mais l’ancienne fonctionnait : remplacement inutile.', 'warn'); } this.audio.out(); this.changed(); }

  // ------------------------------------------------------------ gestes : vis, câbles, socket, outils
  screw(key, force) {
    const c = this.screws[key]; if (c.busy) return false; if (!this.s.parts[c.part]) { this.emit('msg', 'Montez d’abord la pièce, puis cliquez sur ses trous de vis (anneaux orange).', 'info'); return false; }
    if (!force && !c.thumb && this.tool !== 'driver') { this.audio.error(); this.emit('msg', 'Il faut le tournevis pour cette vis (touche 2).', 'warn'); this.mark({ kind: 'tool', id: 'driver' }, 2); return false; }
    const r = R.canScrew(this.s, key); if (!r.ok) return this.fail(r);
    const inn = !this.s.screws[key]; this.s.screws[key] = inn; c.busy = true; const n = c.node, host = this.parts[c.part].node, m = () => host.computeWorldMatrix(true);
    const axis = () => Vector3.TransformNormal(Vector3.Up().applyRotationQuaternion(c.rot), m()).normalize(), seat = () => Vector3.TransformCoordinates(c.pos, m()), wq = () => { const q = new Quaternion(); m().decompose(undefined, q); return q.multiply(c.rot); };
    const turn = (k, dir) => { n.position = seat().add(axis().scale(0.007 * k)); n.rotationQuaternion = wq().multiply(Quaternion.RotationAxis(Vector3.Up(), dir * k * 18)); if (!c.thumb) this._driverAt(n.position.add(axis().scale(0.0026)), n.rotationQuaternion); };
    const fly = (rev, done) => { const a = seat().add(axis().scale(0.007)), qa = wq(); this.tween(0.42, (k) => { const e = ease(rev ? 1 - k : k); Vector3.LerpToRef(a, c.out.p, e, n.position); n.position.addInPlace(axis().scale(Math.sin(e * Math.PI) * 0.09)); n.position.y += Math.sin(e * Math.PI) * 0.06; Quaternion.SlerpToRef(qa, c.out.q, e, n.rotationQuaternion); }, done); };
    n.setParent(null); n.scaling.setAll(1); const end = () => { c.busy = false; this._screwPose(key); if (!inn) this.audio.tink(); this._driverFree(); this.refresh(); };
    if (inn) fly(true, () => { this.audio.ratchet(); this.tween(0.42, (k) => turn(1 - k, 1), end); }); else { this.audio.ratchet(); this.tween(0.42, (k) => turn(k, 1), () => { this._driverFree(); fly(false, end); }); }
    this.emit('done', 'screw', key); this.changed(); return true;
  }
  allScrews(part) { const keys = R.SCREW_IDS.filter((k) => k.startsWith(part + ':')), first = !this.s.screws[keys[0]] || keys.some((k) => !this.s.screws[k]); let i = 0; for (const k of keys) if (this.s.screws[k] !== first) { const d = i++ * 260; setTimeout(() => this.s.screws[k] !== first && this.screw(k), d); } }
  _driverAt(p, q) { const t = this.tools.driver; if (t.hand) return; clearTimeout(this._df); t.node.position.copyFrom(p); t.node.rotationQuaternion.copyFrom(q); }
  _driverFree() { clearTimeout(this._df); this._df = setTimeout(() => this._toolHome('driver'), 500); }

  cable(id, end = 'b') { // branche ou débranche un seul bout
    const r = R.canCable(this.s, id, end); if (!r.ok) return this.fail(r); if (r.warn) { this.stats.errors++; this.emit('msg', r.warn, 'warn'); }
    const on = !R.plugged(this.s, id, end); R.setEnd(this.s, id, end, on); this.cables[id].set(this.s.far[id], this.s.cables[id]); this.audio[on ? 'plug' : 'unplug'](); this.emit('done', 'cable', id);
    const o = end === 'a' ? 'b' : 'a'; if (!on && !this.steps() && R.CABLES[id].a && R.plugged(this.s, id, o)) this.emit('msg', `Un bout est débranché. Il reste l’autre : ${R.sideName(id, o)}.`, 'info'); this.changed(); return true;
  }
  grabCable(id, end = 'b') { if (R.plugged(this.s, id, end) && !this.cable(id, end)) return false; const n = this.cables[id].plug(end); this.cables[id].drag = { end, p: n.position.clone(), q: n.rotationQuaternion.clone() }; this.heldCable = id; this.emit('holdCable', id); return true; }
  releaseCable(id, end, on) { const c = this.cables[id]; this.heldCable = null; const st = c.cur; c.drag = null; c.cur = st; const r = R.canCable(this.s, id, end); if (on && r.ok) { this.cable(id, end); return; } if (on) this.fail(r); c.state = null; c.set(this.s.far[id], this.s.cables[id]); this.emit('change'); }
  /** Port le plus proche d'un point, pour un connecteur donné ; signale les mauvais ports */
  portNear(id, end, test) {
    let best = null; for (const k in this.cables) for (const e of R.endsOf(k)) {
      const L = CABLE_DEF[k].conn[e][0]; if (this.parts[L] && !this.s.parts[L] || R.plugged(this.s, k, e)) continue; const ok = k === id && e === end, d = test(this.cables[k].portPose(e)); if (d == null) continue;
      const w = ok ? d * 0.5 : d; if (!best || w < best.w) best = { k, end: e, ok, w }; // les ports de l'alimentation se touchent presque : le bon a la priorité
    } return best;
  }

  lever() { const r = R.canLever(this.s); if (!r.ok) return this.fail(r); this.s.lever = this.s.lever === 'open' ? 'closed' : 'open'; this.audio.lever(); this.emit('done', 'lever'); this.changed(); return true; }
  /** L'outil en main (chiffon, pâte) a-t-il quelque chose à faire là où on touche ? Le cadre du socket et le tour du processeur comptent : la cible est petite */
  pasteAt(d, tool, point) {
    const s = this.s, c = this.parts.cpu; if (!(tool === 'wipe' ? s.paste !== 'none' : tool === 'paste' && s.paste !== 'fresh') || s.parts.cooler || this.held.has('cpu')) return false;
    if (d?.kind === 'part' && d.id === 'cpu') return true; if (tool === 'paste' && s.lever === 'open') return false; if (d?.kind === 'lever' && s.parts.cpu) return true;
    return !!point && Vector3.Distance(point, Vector3.TransformCoordinates(c.center, c.node.computeWorldMatrix(true))) < 0.036;
  }
  usePaste(tool) {
    if (this.pasting) return false; const r = R.canPaste(this.s, tool); if (!r.ok) return this.fail(r); const cpu = this.parts.cpu.node, t = this.tools[tool]; const w = () => Vector3.TransformCoordinates(new Vector3(0, 0.0052, 0), cpu.computeWorldMatrix(true));
    const act = () => { this.pasting = false; this.s.paste = tool === 'wipe' ? 'none' : 'fresh'; this.emit('done', tool); this.changed(); };
    if (t.hand) { this.audio.squish(); act(); return true; }
    const n = t.node, a = n.position.clone(), qa = n.rotationQuaternion.clone(), qb = tool === 'wipe' ? Quaternion.Identity() : E([0.35, 0, 0.25]); this.audio.squish(); this.pasting = true;
    this.tween(0.5, (k) => { const e = ease(k); Vector3.LerpToRef(a, w(), e, n.position); n.position.y += Math.sin(e * Math.PI) * 0.12; Quaternion.SlerpToRef(qa, qb, e, n.rotationQuaternion); }, () => this.tween(0.8, (k) => { const p = w(); if (tool === 'wipe') { p.x += Math.sin(k * 22) * 0.008; p.z += Math.cos(k * 15) * 0.006; } n.position.copyFrom(p); }, () => { act(); this.tween(0.5, (k) => { const e = ease(k); Vector3.LerpToRef(w(), t.home.p, e, n.position); n.position.y += Math.sin(e * Math.PI) * 0.12; Quaternion.SlerpToRef(qb, t.home.q, e, n.rotationQuaternion); }, () => this._toolHome(tool)); })); return true;
  }
  setTool(id) { if (id === 'strap') return this.strap(); this.tool = id; this.audio.tap(); this.emit('tool', id); }
  strap() { this.s.strap = !this.s.strap; this.tools.strap.node.setEnabled(!this.s.strap); this.audio.tap(); this.emit('msg', this.s.strap ? 'Bracelet antistatique au poignet, relié à la terre.' : 'Bracelet retiré.', this.s.strap ? 'ok' : 'info'); this.changed(); }
  tilt() {
    if (this.tilting) return; if (this.s.power) return this.fail({ reason: 'Éteignez le PC avant de déplacer le boîtier.', danger: true });
    this.s.upright = !this.s.upright; this._tilt(); this.changed();
  }

  // ------------------------------------------------------------ gestes des autres participants
  applyRemote(d, live) {
    const s = this.s, by = { p: [], s: [], c: [], e: [], d: [], a: [] }, one = {}; for (const k in d) { const i = k.indexOf('.'); if (i > 0 && by[k.slice(0, i)]) by[k.slice(0, i)].push([k.slice(i + 1), d[k]]); else one[k] = d[k]; }
    for (const [id, v] of by.d) { if (v == null) delete s.defects[id]; else s.defects[id] = v; }
    for (const [id, v] of by.a) this.parts[id].dropped = typeof v === 'string' ? { p: new Vector3(...v.split(',').map(Number)) } : null;
    if ('upright' in one && one.upright !== s.upright) { s.upright = !!one.upright; if (live) this._tilt(); else { const c = s.upright ? UPRIGHT : LYING; this.caseNode.position.copyFrom(c.p); this.caseNode.rotationQuaternion.copyFrom(c.q); } }
    for (const [id, v] of by.p) {
      const p = this.parts[id], slot = R.PARTS[id].slots.includes(v) ? v : null; if (this.held.has(id)) { this.held.delete(id); this.hideGhosts(); } s.parts[id] = slot; p.seating = false;
      if (!slot) { if (live) { this.audio.out(); setTimeout(() => this.settle(id), 350); } else this.settle(id, true); }
      else if (live) { p.remote = null; const w = this.slotWorld(slot), app = this.approach(slot).reverse(); if (Vector3.Distance(p.node.position, w.p) < 0.1) app.length = 0; p.seating = true; this.move(id, [...app, w.p], w.q, 0.6, () => { p.seating = false; if (s.parts[id] === slot) this._seat(id, slot); this.audio.click(id); }); } else this._seat(id, slot);
    }
    for (const [k, v] of by.s) { s.screws[k] = !!v; if (!this.screws[k].busy) this._screwPose(k); } if (live && by.s.length) this.audio.ratchet();
    for (const [end, l] of [['a', by.e], ['b', by.c]]) for (const [k, v] of l) if (R.CABLES[k]?.[end]) R.setEnd(s, k, end, v); for (const k of new Set([...by.c, ...by.e].map((x) => x[0]))) if (this.cables[k]) { this.cables[k].drag = null; this.cables[k].set(s.far[k], s.cables[k], !live); } if (live && by.c.length + by.e.length) this.audio.plug();
    if ('lever' in one) { s.lever = one.lever === 'open' ? 'open' : 'closed'; if (live) this.audio.lever(); } if ('paste' in one) s.paste = String(one.paste); if ('psuSwitch' in one) { s.psuSwitch = !!one.psuSwitch; if (live) this.audio.rocker(); }
    if ('power' in one && !!one.power !== s.power) { if (one.power) this._power(); else this.off(); } this.refresh();
  }
  /** Pièce libre : la remettre là où l'équipe l'a posée */
  settle(id, now) { const p = this.parts[id]; if (this.s.parts[id] || this.held.has(id) || p.remote) return; const h = this.home[id], to = p.dropped?.p || h.p, n = p.node; if (now) { n.setParent(null); n.scaling.setAll(1); n.position.copyFrom(to); n.rotationQuaternion.copyFrom(h.q); return; } if (Vector3.Distance(n.position, to) < 0.002 && !n.parent) return; this.move(id, [new Vector3(to.x, Math.max(n.getAbsolutePosition().y, BENCH + 0.26), to.z), to.clone()], h.q, 0.7, () => this.audio.drop(p.size.length())); }
  remoteHold(id, pose) { const p = this.parts[id]; if (!p || this.held.has(id)) return; if (!pose) { p.remote = null; setTimeout(() => this.settle(id), 350); return; } if (this.s.parts[id]) return; if (p.tw) { this.tweens.delete(p.tw); p.tw = null; } if (p.node.parent) { p.node.setParent(null); p.node.scaling.setAll(1); } p.remote = pose; }
  _tilt() { const a = { p: this.caseNode.position.clone(), q: this.caseNode.rotationQuaternion.clone() }, b = this.s.upright ? UPRIGHT : LYING; this.tilting = true; this.tween(1.1, (k) => { const e = ease(k); Vector3.LerpToRef(a.p, b.p, e, this.caseNode.position); this.caseNode.position.y += Math.sin(e * Math.PI) * 0.09; Quaternion.SlerpToRef(a.q, b.q, e, this.caseNode.rotationQuaternion); }, () => { this.tilting = false; this.audio.drop(0.7); this.refresh(); }); this.emit('done', 'tilt'); }

  // ------------------------------------------------------------ alimentation
  psuSwitch() { if (!this.s.parts.psu) return; this.s.psuSwitch = !this.s.psuSwitch; this.audio.rocker(); if (!this.s.psuSwitch && this.s.power) { this.stats.errors++; this.off(); this.emit('msg', 'Coupure brutale : éteignez d’abord le PC avec son bouton.', 'warn'); } this.changed(); }
  power() {
    this.audio.button(); if (this.s.power) { this.off(); return null; } return this._power();
  }
  _power() {
    const r = R.boot(this.s); this.boot = r; this.s.power = r.power; this.bootAt = performance.now(); clearTimeout(this._sd); (this._bt || []).forEach(clearTimeout);
    if (r.power) { this._bt = [setTimeout(() => this.audio.beeps(r.beeps), 1300)]; if (r.shutdown) this._sd = setTimeout(() => this._coupe(r), r.shutdown * 1000); }
    this.emit('boot', r); this.changed(); return r;
  }
  _coupe(r) { this.off(); this.emit('msg', 'Le PC s’est coupé tout seul : protection thermique.', 'danger'); this.emit('shutdown', r); }
  off() { this.s.power = false; clearTimeout(this._sd); (this._bt || []).forEach(clearTimeout); this.emit('off'); this.changed(); }

  // ------------------------------------------------------------ séances
  pickFault() { let f; do f = R.FAULTS[Math.floor(Math.random() * R.FAULTS.length)]; while (f.id === this.lastFault); return f.id; }
  start(mode, fid) {
    this.off(); this.mode = mode; this.boot = null; this.finished = false; Object.assign(this, depart(mode, fid)); if (this.fault) this.lastFault = this.fault.id; this.stats = { errors: 0, esd: 0, hints: 0, t0: performance.now() }; for (const p of Object.values(this.parts)) { p.esd = false; p.dropped = null; p.remote = null; }
    this.setGuide(null); this.setTool('hand'); this.applyAll(); this.emit('start', mode);
  }
  /** Rien en main, rien en mouvement : on peut passer à une autre machine sans couper un geste */
  get libre() { return !this.held.size && !this.heldCable && !this.tweens.size && !this.pasting && !this.tilting && !this.trace?.busy && !this.trace?.demo && !Object.values(this.parts).some((p) => p.remote); }
  /** Pièces posées ailleurs qu'à leur place : { id: 'x,y,z' } */
  get pose() { const d = {}; for (const k in this.parts) { const q = this.parts[k].dropped; if (q && !this.s.parts[k]) d[k] = [q.p.x, q.p.y, q.p.z].map((v) => +v.toFixed(3)).join(); } return d; }
  /** Ce qu'il faut garder de cette machine avant d'aller à une autre table */
  range() { const esd = {}; for (const k in this.parts) if (this.parts[k].esd) esd[k] = true; return { mode: this.mode, s: this.s, fault: this.fault, stats: this.stats, pose: this.pose, esd, boot: this.boot, bootAt: this.bootAt || 0, finished: this.finished, cycle: this.cycle || null, last: this.trace?.last || null }; }
  /** Installe la machine d'une autre table à la place de celle-ci, dans l'état où elle a été laissée */
  prend(m) {
    clearTimeout(this._sd); clearTimeout(this._df); (this._bt || []).forEach(clearTimeout); this.setGuide(null); for (const k in this.tools) if (!this.tools[k].hand) this._toolHome(k);
    Object.assign(this, { mode: m.mode, s: m.s, fault: m.fault, stats: m.stats, finished: m.finished, boot: m.boot, bootAt: m.bootAt }); for (const k in this.screws) this.screws[k].busy = false;
    for (const k in this.parts) { const p = this.parts[k], v = m.pose[k]; Object.assign(p, { esd: !!m.esd[k], dropped: v && !m.s.parts[k] ? { p: new Vector3(...v.split(',').map(Number)) } : null, remote: null, seating: false, app: null }); }
    this.trace?.pose(m.cycle, m.last); if (this.s.power && !this.boot) { this.boot = R.boot(this.s); this.bootAt = performance.now() - 12000; } this.rot = this.s.power && this.boot?.spin ? 1 : 0; this.applyAll(); this.emit('table'); this.update(0);
    if (this.s.power && this.boot.shutdown) this._sd = setTimeout(() => this._coupe(this.boot), Math.max(200, this.boot.shutdown * 1000 - (performance.now() - this.bootAt)));
  }
  steps() { return this.mode === 'demontage' ? R.DISASSEMBLE : this.mode === 'montage' ? R.ASSEMBLE : null; }
  current() { const l = this.steps(); if (!l) return null; const i = R.nextStep(l, this.s); if (i < 0) return { i, n: l.length }; const st = l[i]; return { i, n: l.length, step: st, target: typeof st.target === 'function' ? st.target(this.s) : st.target }; }
  score() { const t = (performance.now() - this.stats.t0) / 1000, e = Math.round(this.stats.errors), miss = ['demontage', 'instruction'].includes(this.mode) ? 0 : R.inspect(this.s).length; return { t, errors: e, esd: this.stats.esd, hints: this.stats.hints, miss, note: Math.max(0, Math.round((20 - e * 0.5 - this.stats.esd * 0.5 - this.stats.hints * 1 - miss * 1.5) * 2) / 2) }; }
}
