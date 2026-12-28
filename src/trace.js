// Vue 3D du trajet d'une instruction : panneaux « processeur agrandi » et « mémoire », pistes lumineuses, paquet animé.
import { DynamicTexture, Texture, TransformNode, Vector3, MeshBuilder, Mesh } from './babylon.js';
import * as C from './cycle.js';
import { M, pbr, txt } from './materials.js';
import { Geo } from './geo.js';
import { MB } from './models.js';
import { transfert } from './tables.js';

const H = Math.PI / 2, COL = { adresse: '#5fb8ff', instruction: '#f2b705', 'donnée': '#62d694' };
const CPU = { w: 1024, h: 760, x: -0.565, sx: 0.4 }, MEM = { w: 620, h: 760, x: -0.222, sx: 0.4 * 620 / 1024 };
// blocs cliquables [x, y, largeur, hauteur]
const BOX = { co: [40, 110, 356, 130], ri: [420, 110, 564, 130], uc: [40, 280, 944, 130], r1: [40, 480, 300, 72], r2: [40, 564, 300, 72], r3: [40, 648, 300, 72], ual: [400, 450, 584, 270] };
const ROWS = [...C.PROGRAM.map((p) => p.at), ...Object.keys(C.DATA).map(Number)];
ROWS.forEach((a, i) => { BOX['m' + a] = [30, 110 + i * 82 + (i > 3 ? 56 : 0), 560, 72]; });
const inMem = (id) => /^m\d/.test(id);

export class Trace {
  constructor(scene, lab) {
    this.scene = scene; this.lab = lab; this.root = new TransformNode('trace', scene); this.panels = {};
    for (const [k, P, t] of [['cpu', CPU, 'cpuT'], ['mem', MEM, 'memT']]) {
      const tex = new DynamicTexture(t, { width: P.w, height: P.h }, scene, true, Texture.TRILINEAR_SAMPLINGMODE); tex.anisotropicFilteringLevel = 8; tex.update(); /* jamais envoyée au GPU, une texture bloque scene.whenReadyAsync() */ const m = pbr(t + 'M', { c: '#050607', r: 0.5, emTex: tex, noShadow: true }); m.emissiveIntensity = 0.95;
      const n = new TransformNode('tr_' + k, scene), sy = (P.sx * P.h) / P.w, g = new Geo(); n.parent = this.root; n.position.set(P.x, 1.335, 0.2); n.rotation.x = 0.3; g.quad(m, [P.sx, sy], [0, 0, 0], { r: [-H, 0, 0] }); g.box(M.anod, [P.sx + 0.012, sy + 0.012, 0.006], [0, 0, 0.0045], { c: '#2c3438', b: 0.002 });
      g.build('tr_' + k, n, scene, { kind: 'cy', id: k }, { noCast: true }); this.panels[k] = { P, n, tex, sy };
    }
    // pistes : la mémoire est reliée directement au processeur
    const mb = lab.parts.motherboard.node, [cx, cz] = MB.cpu, bus = (name, col, dz) => { const pts = [[cx + 0.016, 0.0095, cz + dz], [cx + 0.036, 0.0035, cz + dz], [MB.dimm[1] - 0.012, 0.0035, cz + dz * 1.7], [MB.dimm[1], 0.0065, cz + dz * 1.7]].map((p) => new Vector3(...p)); const mt = pbr(name, { c: '#000000', em: col, noShadow: true }), t = MeshBuilder.CreateTube(name, { path: pts, radius: 0.0013, tessellation: 8, cap: Mesh.CAP_ALL }, scene); t.material = mt; t.parent = mb; t.isPickable = false; return { m: mt, mesh: t, pts }; };
    this.bus = { adresse: bus('busA', COL.adresse, 0.013), donnée: bus('busD', COL['donnée'], -0.013) };
    const cg = new Geo(); cg.box(M.ghostHit, [0.054, 0.012, 0.052], [0.076, 0.007, -0.05], { b: 0 }); this.chip = cg.build('chipHit', mb, scene, { kind: 'cy', id: 'chipset' }, { noCast: true });
    // paquet : bille lumineuse et étiquette
    this.pk = new TransformNode('paquet', scene); this.ball = MeshBuilder.CreateSphere('bille', { diameter: 0.011, segments: 12 }, scene); this.pm = pbr('paquetM', { c: '#000000', em: '#ffffff', noShadow: true }); this.ball.material = this.pm; this.ball.parent = this.pk; this.ball.isPickable = false;
    this.lt = new DynamicTexture('paquetT', { width: 512, height: 96 }, scene, true); this.lt.update(); const lm = pbr('paquetL', { c: '#050607', r: 0.6, emTex: this.lt, noShadow: true }); this.tag = MeshBuilder.CreatePlane('etiquette', { width: 0.128, height: 0.024 }, scene); this.tag.material = lm; this.tag.parent = this.pk; this.tag.position.y = 0.021; this.tag.billboardMode = Mesh.BILLBOARDMODE_ALL; this.tag.isPickable = false; this.tag.renderingGroupId = this.ball.renderingGroupId = 1;
    this.hide(); lab.on('start', (m) => (m === 'instruction' ? this.show() : this.hide()));
  }
  show(c = C.createCycle(), last = null) { this.c = this.lab.cycle = c; this.shown = this.sel = null; this.queue = []; this.busy = false; this.demo = false; this.last = last; this.on = true; this.root.setEnabled(true); this.chip.forEach((m) => m.setEnabled(true)); for (const b of Object.values(this.bus)) b.mesh.setEnabled(true); this.glow(null); this.pk.setEnabled(false); this.links(); this.refresh(); }
  /** Reprend le programme d'une autre table là où il en était */
  pose(c, last) { if (c) this.show(c, last); else if (this.on) this.hide(); }
  hide() { this.on = false; this.lab.cycle = null; this.busy = false; this.root.setEnabled(false); this.pk.setEnabled(false); this.chip.forEach((m) => m.setEnabled(false)); for (const b of Object.values(this.bus)) b.mesh.setEnabled(false); }
  links() { // traits entre chaque panneau et la vraie pièce
    if (this.link) return; const m = pbr('lienM', { c: '#000000', em: '#7d8a92', alpha: 0.55 }); this.link = ['cpu', 'mem'].map((k) => { const t = MeshBuilder.CreateTube('lien', { path: [this.foot(k), this.chipTop(k)], radius: 0.0009, tessellation: 6 }, this.scene); t.material = m; t.parent = this.root; t.isPickable = false; return t; });
  }
  foot(k) { const p = this.panels[k]; return Vector3.TransformCoordinates(new Vector3(k === 'mem' ? -p.P.sx * 0.3 : 0, -p.sy / 2 - 0.006, 0), p.n.computeWorldMatrix(true)); }
  chipTop(k) { const w = this.lab.parts.motherboard.node.computeWorldMatrix(true); return Vector3.TransformCoordinates(k === 'cpu' ? new Vector3(MB.cpu[0], 0.01, MB.cpu[1]) : new Vector3(MB.dimm[1], 0.037, MB.cpu[1]), w); }
  at(id) { const p = this.panels[inMem(id) ? 'mem' : 'cpu'], [x, y, w, h] = BOX[id], P = p.P; return Vector3.TransformCoordinates(new Vector3(((x + w / 2) / P.w - 0.5) * P.sx, (0.5 - (y + h / 2) / P.h) * p.sy, -0.014), p.n.computeWorldMatrix(true)); }
  route(st) {
    const a = this.at(st.from), b = this.at(st.to); if (inMem(st.from) === inMem(st.to)) return [a, b];
    const w = this.lab.parts.motherboard.node.computeWorldMatrix(true), l = this.bus[st.kind === 'adresse' ? 'adresse' : 'donnée'].pts.map((p) => Vector3.TransformCoordinates(p.add(new Vector3(0, 0.004, 0)), w)); const cpu = [this.foot('cpu'), this.chipTop('cpu')], mem = [this.chipTop('mem'), this.foot('mem')], go = [...cpu, ...l, ...mem]; if (inMem(st.from)) go.reverse(); return [a, ...go, b];
  }
  glow(k) { for (const b in this.bus) this.bus[b].m.emissiveIntensity = b === k ? 3.2 : 0.5; }

  click(id, uv) {
    if (!this.on) return false; let hit = id; if (id !== 'chipset') { const P = this.panels[id].P, x = uv.x * P.w, y = (1 - uv.y) * P.h; hit = Object.keys(BOX).find((k) => inMem(k) === (id === 'mem') && x > BOX[k][0] && x < BOX[k][0] + BOX[k][2] && y > BOX[k][1] && y < BOX[k][1] + BOX[k][3]); } if (!hit) return false; return this.choose(hit);
  }
  choose(id) {
    if (this.busy || C.finished(this.c)) return false; const L = this.lab; if (this.sel === id) { this.sel = null; L.audio.tap(); this.refresh(); return true; }
    if (!this.sel) { this.sel = id; L.audio.tap(); this.refresh(); return true; }
    const from = this.sel; this.sel = null; const r = C.check(this.c, from, id); if (!r.ok) { L.stats.errors++; L.audio.error(); L.emit('msg', r.reason, 'warn'); this.refresh(); return true; }
    if (L.share && !L.share.ses.solo) { L.share.ses.do({ t: 'cy', k: L.share.k, from, to: id }); this.refresh(); } else this.send(r.step); return true;
  }
  send(st, done) {
    this.busy = true; this.sel = null; const col = COL[st.kind], P = this.route(st), D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Vector3.Distance(P[i], P[i - 1]) + 1e-5); const far = P.length > 2, c = this.lt.getContext();
    c.fillStyle = '#101517'; c.fillRect(0, 0, 512, 96); c.fillStyle = col; c.fillRect(0, 0, 512, 7); txt(c, C.valueOf(this.c, st), 256, 54, 42, { a: 'center', w: 700 }); this.lt.update(true); this.pm.emissiveColor = this.bus.adresse.m.emissiveColor.clone(); this.pm.emissiveColor.copyFrom(M.guide.emissiveColor); if (st.kind !== 'instruction') this.pm.emissiveColor.copyFrom(this.bus[st.kind].m.emissiveColor); this.pm.emissiveIntensity = 2.6;
    if (far) this.glow(st.kind === 'adresse' ? 'adresse' : 'donnée'); this.pk.position.copyFrom(P[0]); this.pk.setEnabled(true); this.lab.audio.out(); this.refresh();
    this.lab.tween(far ? 2.6 : 0.9, (k) => { const s = (far ? k : k * k * (3 - 2 * k)) * D.at(-1); let i = 0; while (i < P.length - 2 && D[i + 1] < s) i++; Vector3.LerpToRef(P[i], P[i + 1], Math.min(1, (s - D[i]) / (D[i + 1] - D[i])), this.pk.position); }, () => {
      this.pk.setEnabled(false); this.glow(null); this.last = C.advance(this.c); this.busy = false; this.lab.audio.plug(); this.refresh(); if (C.finished(this.c)) { this.demo = false; this.lab.emit('cycleEnd'); } else if (done) done(); else this.next();
    });
  }
  /** Déroule l'instruction en cours sans l'étudiant (compte comme des indices) */
  play() { if (this.busy || this.demo || !C.stepOf(this.c)) return; if (this.lab.share && !this.lab.share.ses.solo) this.lab.share.ses.do({ t: 'demo', k: this.lab.share.k }); else this.run(true); }
  label(id) { return C.nameOf(String(id)); }
  /** Transferts décidés par l'équipe : joués l'un après l'autre, dans l'ordre du serveur */
  remote(x, live) {
    if (!this.on) return; if (!live) { this.last = transfert(this.c, x) || this.last; this.refresh(); return; }
    this.queue.push(x); this.next();
  }
  next() { if (this.busy || this.demo || !this.queue.length || C.finished(this.c)) return; const x = this.queue.shift(); if (x.demo) return this.run(x.mine); const r = C.check(this.c, x.from, x.to); if (r.ok) this.send(r.step); else this.next(); }
  run(count) { if (this.busy || this.demo || !C.stepOf(this.c)) return; this.demo = true; const i = C.stepOf(this.c).i, next = () => { const st = C.stepOf(this.c); if (!st || st.i !== i) { this.demo = false; this.refresh(); this.next(); return; } if (count) this.lab.stats.hints += 0.25; this.send(st, next); }; next(); }
  hint() { const st = C.stepOf(this.c); if (!st || this.busy) return null; this.shown = this.c.k; this.refresh(); return C.pathText(st); }
  guided() { const st = C.stepOf(this.c); return st && !this.busy && (C.guidance(st) === 2 || this.shown === this.c.k) ? st : null; }
  refresh() { this.draw(); this.lab.emit('change'); }

  draw() {
    const s = this.c, g = this.guided(), last = this.last, act = (id) => (this.sel === id ? 'sel' : g && id === (this.sel === g.from ? g.to : this.sel ? null : g.from) ? 'guide' : last?.to === id ? 'new' : '');
    const box = (c, id, title) => { const [x, y, w, h] = BOX[id], a = act(id); c.fillStyle = a === 'sel' ? '#4a3d10' : a === 'new' ? '#1d3a2c' : '#212a2f'; c.beginPath(); c.roundRect(x, y, w, h, 10); c.fill(); c.lineWidth = a === 'sel' || a === 'guide' ? 7 : 2; c.strokeStyle = a === 'sel' ? '#f2b705' : a === 'guide' ? '#5fb8ff' : a === 'new' ? '#62d694' : '#46535a'; c.stroke(); if (title) txt(c, title, x + 18, y + 30, 30, { c: '#b9c4ca', w: 600 }); return [x, y, w, h]; };
    const head = (c, w, t) => { c.fillStyle = '#12181b'; c.fillRect(0, 0, w, 760); txt(c, t, 40, 52, 40, { w: 700 }); }; const v = (x) => (x == null ? '–' : String(x));
    let c = this.panels.cpu.tex.getContext(); head(c, CPU.w, 'Dans le processeur'); let b = box(c, 'co', 'CO · compteur ordinal'); txt(c, v(s.co), b[0] + 178, b[1] + 84, 58, { a: 'center', w: 700, c: COL.adresse });
    b = box(c, 'ri', 'RI · registre d’instruction'); txt(c, v(s.ri), b[0] + 18, b[1] + 84, 46, { w: 700, c: COL.instruction }); b = box(c, 'uc', 'UC · unité de contrôle'); txt(c, s.dec || '–', b[0] + 18, b[1] + 84, 42, { w: 600 });
    txt(c, 'Registres', 40, 455, 28, { c: '#a9b5bb', w: 600 }); for (const r of ['r1', 'r2', 'r3']) { b = box(c, r); txt(c, r.toUpperCase(), b[0] + 20, b[1] + 38, 34, { w: 700 }); txt(c, v(s[r]), b[0] + 275, b[1] + 38, 44, { a: 'right', w: 700, c: COL['donnée'] }); }
    b = box(c, 'ual', 'UAL · unité de calcul'); const u = s.ual; txt(c, `${v(u.a)}  +  ${v(u.b)}`, b[0] + 292, b[1] + 118, 64, { a: 'center', w: 700 }); txt(c, `=  ${v(u.out)}`, b[0] + 292, b[1] + 208, 64, { a: 'center', w: 700, c: COL['donnée'] }); this.panels.cpu.tex.update(true);
    c = this.panels.mem.tex.getContext(); head(c, MEM.w, 'Dans la mémoire vive'); txt(c, 'Données', 30, BOX.m200[1] - 24, 28, { c: '#a9b5bb', w: 600 });
    ROWS.forEach((a, i) => { b = box(c, 'm' + a); txt(c, String(a), b[0] + 18, b[1] + 38, 32, { w: 700, c: COL.adresse }); txt(c, i < 4 ? C.PROGRAM[i].text : String(s.mem[a]), b[0] + 110, b[1] + 38, i < 4 ? 34 : 42, { w: 700, c: i < 4 ? COL.instruction : COL['donnée'] }); }); this.panels.mem.tex.update(true);
  }
}
