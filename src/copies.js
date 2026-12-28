// Les 20 tables de la salle Architecture. Le PC de la table où l'on travaille est le vrai (lab.js) ;
// ceux des autres sont des copies répétées par la carte graphique, posées d'après l'état réel de leur machine.
import { Mesh, VertexData, Matrix, Quaternion, Vector3, DynamicTexture, Texture } from './babylon.js';
import { Geo } from './geo.js';
import { M, pbr, label, txt } from './materials.js';
import { SLOT_POSE } from './models.js';
import { LYING, UPRIGHT } from './lab.js';
import { TABLES, TABLE, avancement, point } from './tables.js';
import * as R from './rules.js';

const H = Math.PI / 2, T = (x, y, z) => Matrix.Translation(x, y, z), pose = (p, q) => Matrix.Compose(Vector3.One(), q, p);
/** Détails invisibles de loin : sautés au-delà de `pres` mètres, où le reste passe à une forme simplifiée */
const FIN = new Set(['table', 'cpu', 'battery', 'ssd', 'ioshield', 'motherboard:lgaPins', 'motherboard:gold', 'motherboard:metal', 'motherboard:choke', 'motherboard:chrome', 'motherboard:chipL', 'case:rubber', 'case:gold', 'gpu:gold', 'psu:gold', 'hdd:gold']);
const SAUTE = new Set(['hit', 'hole', 'paste', 'pasteDry']), LUIT = ['rgb', 'bladeRgb', 'powerLed'];

export class Copies {
  /** room : { room, modele } ; lab : le vrai PC, qui sert de moule */
  constructor(scene, room, lab, hiQ) {
    Object.assign(this, { scene, room, lab }); this.pres = hiQ ? 7 : 3; this.pas = hiQ ? 0.008 : 0.014; this.k = 0; this.L = []; this.n = 0; this.sale = true;
    // meubles : une seule série de maillages pour les 20 tables
    this.meubles = room.modele; this.fond = room.fond; for (const m of [...this.meubles, ...this.fond]) this._hote(m);
    this._moules(); this._simples(); this._cables(); this._ecrans(); this._panneaux(); this._zones();
  }
  _hote(m) { m.parent = this.room.room; m.isPickable = false; m.alwaysSelectAsActiveMesh = true; m.metadata = null; m.freezeWorldMatrix(); m.setEnabled(false); return m; }
  /** Pose un maillage à chacune de ces places */
  _repete(m, l) { const n = l.length; if (n) { const b = new Float32Array(n * 16); l.forEach((x, i) => x.copyToArray(b, i * 16)); m.thinInstanceSetBuffer('matrix', b, 16, false); } if (m.isEnabled() !== n > 0) m.setEnabled(n > 0); }
  /** Un moule par pièce et par matière, tiré des vraies pièces : la géométrie est partagée, pas recopiée */
  _moules() {
    const mat = {}; for (const k of LUIT) { mat[k] = [0, 1].map((on) => { const c = M[k].clone(k + '_copie' + on); c.emissiveIntensity = on ? { rgb: 2.6, bladeRgb: 0.35, powerLed: 3 }[k] : 0; return c; }); if (k !== 'powerLed') mat[k][1].emissiveColor.copyFromFloats(0.06, 0.5, 1); }
    const de = (id, node, ms) => { const inv = frais(node).clone().invert(); for (const m of ms) {
      const n = m.material.name; if (SAUTE.has(n) || m.material === M.ghostHit) continue; const rel = frais(m).multiply(inv), lum = LUIT.find((k) => M[k] === m.material);
      for (const on of lum ? [0, 1] : [null]) { const c = m.clone(`copie_${id}_${n}`, null, true); c.material = lum ? mat[lum][on] : m.material; c.receiveShadows = false; c.castShadow = false; c.position.setAll(0); c.rotationQuaternion = Quaternion.Identity(); c.scaling.setAll(1); this.L.push({ m: this._hote(c), id, rel, on, fin: FIN.has(id) || FIN.has(`${id}:${n}`) }); }
    } };
    const L = this.lab; de('case', L.caseNode, [...L.case.meshes, ...L.case.buttonMeshes]); for (const id in L.parts) { const p = L.parts[id]; de(id, p.node, [...p.meshes, ...(p.leverMeshes || []), ...(p.plateMeshes || []), ...(p.switchMeshes || [])]); }
    de('table', L.world, L.toolMeshes); // outils posés sur le tapis
  }
  /** Vues de loin : un seul maillage simplifié par pièce, aux couleurs des matières. Étiquettes et vitres restent telles quelles */
  _simples() {
    const uni = (m) => { const a = m.material; return !a.albedoTexture && !a.emissiveTexture && !(a.alpha < 1) && !a.subSurface?.isRefractionEnabled; }, G = {};
    for (const x of this.L) if (!x.fin && x.id && uni(x.m)) { if (x.on !== 1) { (G[x.id] ||= []).push([x.m, x.rel]); x.simple = true; } }
    for (const id in G) this.L.push({ m: this._hote(simplifie('loin_' + id, G[id], this.scene, this.pas)), id, rel: Matrix.Identity(), loin: true });
    this.pleins = new Set(this.meubles.filter(uni)); this.meubleLoin = this._hote(simplifie('loin_meuble', [...this.pleins].map((m) => [m, Matrix.Identity()]), this.scene, this.pas)); this.fondLoin = this._hote(simplifie('loin_fond', this.fond.map((m) => [m, Matrix.Identity()]), this.scene, this.pas));
  }
  /** Câbles : la forme exacte prise sur le vrai PC, allégée, pour chaque façon d'être branché (« ab » : 1 = bout branché) */
  _cables() {
    const L = this.lab, s0 = L.s, S = (L.s = R.createState(true)), EXT = ['cord', 'hdmi'], cale = (debout, monte) => { L.s = R.createState(monte); L.s.upright = debout; L.applyAll(); };
    const prend = (id, a, b, repere, debout) => { const c = L.cables[id]; c.set(a, b, true); c.update(0); const m = this._hote(fige(c, repere ? frais(repere).clone().invert() : Matrix.Identity(), this.scene)); this.L.push({ m, cable: id, cas: `${+a}${+b}`, repere: !repere ? 'table' : repere === L.caseNode ? 'case' : repere === L.parts.motherboard.node ? 'motherboard' : repere === L.parts.cooler.node ? 'cooler' : 'fan', debout, fin: !EXT.includes(id) }); };
    cale(false, true); for (const id in S.cables) { if (EXT.includes(id)) continue; if (!R.CABLES[id].a) prend(id, true, true, id === 'cpuFan' ? L.parts.motherboard.node : L.caseNode); else for (const [a, b] of [[1, 1], [1, 0], [0, 1]]) prend(id, !!a, !!b, L.caseNode); }
    for (const d of [false, true]) { cale(d, true); for (const id of EXT) for (const a of [true, false]) prend(id, a, true, null, d); }
    cale(false, false); for (const id in S.cables) { if (EXT.includes(id)) for (const a of [true, false]) prend(id, a, false, null); else if (R.CABLES[id].a) prend(id, false, false, null); else prend(id, true, false, { cpuFan: L.parts.cooler.node, sysFan: L.parts.fan.node }[id] || L.caseNode); }
    L.s = s0; L.applyAll();
  }
  /** Dalles des écrans : noires, ou allumées sur un bureau */
  _ecrans() {
    const bureau = label('ecranCopie', 512, 288, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#0f4c5c'); g.addColorStop(0.6, '#2c7a7b'); g.addColorStop(1, '#e8a33d'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#f7f8f8'; c.fillRect(60, 24, 392, 228); c.fillStyle = '#1b2327'; c.fillRect(60, 24, 392, 20); c.fillRect(0, 270, w, 18); for (let i = 0; i < 8; i++) { c.fillStyle = i ? '#9aa4a9' : '#12703f'; c.fillRect(76, 60 + i * 23, i ? 80 : 240, 9); if (i) { c.fillStyle = '#3a444a'; c.fillRect(176, 60 + i * 23, 90 + ((i * 53) % 110), 9); } } }); bureau.emissiveTexture = bureau.albedoTexture; bureau.emissiveColor.set(1, 1, 1); bureau.emissiveIntensity = 1; bureau.albedoColor.set(0, 0, 0);
    [M.offScreen, bureau].forEach((mat, on) => { const g = new Geo(); g.quad(mat, [0.5325, 0.2995], [0.35, 1.216, 0.3715], { r: [-H, 0, 0] }); this.L.push({ m: this._hote(g.build('dalle', null, this.scene, null)[0]), dalle: on }); });
  }
  /** Écran mural de chaque table : numéro, qui est là, où il en est. Au dos, le numéro en grand */
  _panneaux() {
    this.tex = new DynamicTexture('panneauxT', { width: 1920, height: 896 }, this.scene, true, Texture.TRILINEAR_SAMPLINGMODE); this.tex.anisotropicFilteringLevel = 8; this.tex.update(); const mat = pbr('panneaux', { c: '#050607', r: 0.4, emTex: this.tex, noShadow: true }); mat.emissiveIntensity = 0.9; this.dessin = []; this.aPeindre = new Set(TABLES.keys()); this.tp = 9;
    this.pan = TABLES.map((t, k) => { const g = new Geo(), u = (k % 5) / 5, v = 1 - Math.floor(k / 5) / 4; g.quad(mat, [1.3, 0.758], [0.83, 1.78, 0.5812], { r: [-H, 0, 0] }); g.quad(mat, [0.6, 0.6], [0.83, 1.78, 0.6042], { r: [-H, Math.PI, 0] }); const q = g.b.get(mat).uvs; for (let i = 0; i < 4; i++) { q[i * 2] = u + q[i * 2] / 5; q[i * 2 + 1] = v - 0.25 + q[i * 2 + 1] / 4; } for (let i = 4; i < 8; i++) { q[i * 2] = u + (q[i * 2] * 110 + 8) / 1920; q[i * 2 + 1] = v - 0.25 + (106 + q[i * 2 + 1] * 110) / 896; }
      const m = g.build('panneau' + k, this.room.room, this.scene, null)[0]; m.position.set(t.x, 0, t.z); m.isPickable = false; m.receiveShadows = false; m.freezeWorldMatrix(); return m; });
  }
  /** Zones à cliquer : une par table */
  _zones() { const [x0, z0, x1, z1] = TABLE; this.zones = TABLES.map((t, k) => { const g = new Geo(); g.box(M.ghostHit, [x1 - x0, 2.2, z1 - z0], [(x0 + x1) / 2, 1.1, (z0 + z1) / 2], { b: 0 }); const m = g.build('zone' + k, this.room.room, this.scene, { kind: 'table', id: k }, { noCast: true })[0]; m.position.set(t.x, 0, t.z); m.freezeWorldMatrix(); return m; }); }

  /** Repose tout ce qui dépend de l'état des machines. T : les 20 machines ; k : table où l'on travaille */
  pose(machines, k) {
    this.k = k; const ici = TABLES[k], F = TABLES.map((t, i) => ({ i, t, loin: Math.hypot(t.x - ici.x, t.z - ici.z), m: machines[i] })), place = (l) => l.map((o) => T(o.t.x, 0, o.t.z)), tous = place(F), pres = place(F.filter((o) => o.loin <= this.pres)); for (const m of this.meubles) this._repete(m, this.pleins.has(m) ? pres : tous); const loin = place(F.filter((o) => o.loin > this.pres)); this._repete(this.meubleLoin, loin); this._repete(this.fondLoin, loin);
    for (const m of this.fond) this._repete(m, pres);
    const C = F.filter((o) => o.i !== k).map((o) => ({ ...o, s: o.m.s, P: this._place(o.m, T(o.t.x, 0, o.t.z)) }));
    for (const x of this.L) { const l = []; for (const o of C) {
      if ((x.fin || x.simple) && o.loin > this.pres || x.loin && o.loin <= this.pres) continue; const s = o.s;
      if (x.dalle != null) { if (!!s.power === !!x.dalle) l.push(o.P.table); } else if (x.cable) { if (x.cas === `${+!!s.far[x.cable]}${+!!s.cables[x.cable]}` && (x.debout == null || x.debout === !!s.upright)) l.push(o.P[x.repere]); }
      else if (x.on == null || !!s.power === !!x.on) l.push(x.rel.multiply(o.P[x.id]));
    } this._repete(x.m, l); }
    this.zones.forEach((m, i) => m.setEnabled(i !== k)); this.sale = false;
  }
  /** Place de chaque pièce d'une machine dans la salle */
  _place({ s, pose: ailleurs }, table) {
    const c = s.upright ? UPRIGHT : LYING, P = { table, case: pose(c.p, c.q).multiply(table) }, met = (id) => { if (P[id]) return; const [h, p] = SLOT_POSE[s.parts[id]] || []; if (h) { if (h !== 'case') met(h); P[id] = T(...p).multiply(P[h]); } else { const o = this.lab.home[id], v = point(ailleurs[id]); P[id] = pose(v ? new Vector3(...v) : o.p, o.q).multiply(table); } };
    for (const id in s.parts) met(id); return P;
  }
  /** Repeint les écrans muraux qui ont changé, deux fois par seconde au plus. gens(k) : participants à cette table */
  peins(dt, machines, gens) {
    if ((this.tp += dt) < 0.5) return; this.tp = 0; const c = this.tex.getContext(), W = 384, HH = 224; let n = 0;
    machines.forEach((m, k) => {
      const L = gens(k), a = avancement(m), j = JSON.stringify([L.map((x) => [x.name, x.color]), a, m.s.power, m.finished]); if (this.dessin[k] === j) return; this.dessin[k] = j; n++; const x = (k % 5) * W, y = Math.floor(k / 5) * HH, col = L[0]?.color || '#2c3a42';
      c.save(); c.beginPath(); c.rect(x, y, W, HH); c.clip(); c.fillStyle = '#12181b'; c.fillRect(x, y, W, HH); c.fillStyle = col; c.fillRect(x + 8, y + 8, 110, 110); txt(c, String(k + 1), x + 63, y + 68, 78, { a: 'center', w: 800 });
      txt(c, L.length ? L[0].name.slice(0, 16) : 'Table libre', x + 134, y + 42, 32, { w: 700, c: L.length ? '#fff' : '#9fb0b8' }); if (L.length > 1) txt(c, L.length === 2 ? `avec ${L[1].name.slice(0, 15)}` : `et ${L.length - 1} autres`, x + 134, y + 84, 25, { c: '#b9c4ca', w: 500 });
      txt(c, a.t, x + 14, y + 152, 27, { c: a.part === 1 || m.s.power ? '#7fe0a0' : '#d5dde1', w: 600 }); if (a.part != null) { c.fillStyle = '#2c3a42'; c.fillRect(x + 14, y + 184, W - 28, 14); c.fillStyle = a.part === 1 ? '#4fc583' : '#e09600'; c.fillRect(x + 14, y + 184, (W - 28) * a.part, 14); } c.restore();
    }); if (n) this.tex.update(true);
  }
  /** La salle a glissé : les maillages figés reprennent leur place */
  refige() { for (const m of [...this.meubles, ...this.fond, this.meubleLoin, this.fondLoin, ...this.L.map((x) => x.m), ...this.pan, ...this.zones]) m.freezeWorldMatrix(); }
}

/** Matrice à jour, parents compris */
const frais = (n) => { if (n.parent) frais(n.parent); return n.computeWorldMatrix(true); };
/** Un câble figé dans sa forme actuelle : un tour de gaine sur quatre (sur deux dehors, où il se voit), trois faces au lieu de six, fiches comprises */
function fige(c, inv, scene) {
  const P = [], N = [], K = [], I = [], S = 6, G = 44, p = new Vector3(), q = new Vector3(), cols = c.tube.getVerticesData('color'), pas = c.def.ext ? 2 : 4;
  const pt = (a, b, i, m) => { Vector3.TransformCoordinatesFromFloatsToRef(a[i * 3], a[i * 3 + 1], a[i * 3 + 2], m, p); Vector3.TransformNormalFromFloatsToRef(b[i * 3], b[i * 3 + 1], b[i * 3 + 2], m, q); P.push(p.x, p.y, p.z); N.push(q.x, q.y, q.z); };
  for (let s = 0; s < c.strands.length; s++) for (let k = 0; k <= G; k += pas) for (let a = 0; a < S; a += 2) { const n = P.length / 3, v = (s * (G + 1) + k) * S + a; pt(c.P, c.N, v, inv); K.push(...cols.slice(v * 4, v * 4 + 4)); if (k < G) { const b = n + (a === 4 ? -2 : 1); I.push(n, b, n + 3, b, b + 3, n + 3); } }
  for (const o of [...c.plugA.meshes, ...c.plugB.meshes]) { if (SAUTE.has(o.material.name)) continue; const n = P.length / 3, m = frais(o).multiply(inv), a = o.getVerticesData('position'), b = o.getVerticesData('normal'); for (let i = 0; i < a.length / 3; i++) pt(a, b, i, m); K.push(...o.getVerticesData('color')); for (const i of o.getIndices()) I.push(i + n); }
  const v = new VertexData(); Object.assign(v, { positions: P, normals: N, colors: K, uvs: new Array((P.length / 3) * 2).fill(0), indices: I }); const m = new Mesh('copieCable_' + c.id, scene); v.applyToMesh(m); m.hasVertexAlpha = false; m.material = M.plastic; m.receiveShadows = false; m.castShadow = false; return m;
}

/** Fond des maillages en un seul, sommets regroupés par petits cubes : les détails plus fins qu'un pixel vus de loin disparaissent */
function simplifie(nom, l, scene, pas) {
  const P = [], N = [], K = [], I = [], V = [], vus = new Set(), p = new Vector3(), q = new Vector3();
  for (const [m, rel] of l) {
    const a = m.getVerticesData('position'), b = m.getVerticesData('normal'), c = m.getVerticesData('color'), k = m.getIndices(), t = m.material.albedoColor, f = m.material.metallic > 0.5 ? 0.55 : 1, C = new Map(), id = [];
    for (let i = 0; i < a.length / 3; i++) {
      Vector3.TransformCoordinatesFromFloatsToRef(a[i * 3], a[i * 3 + 1], a[i * 3 + 2], rel, p); Vector3.TransformNormalFromFloatsToRef(b[i * 3], b[i * 3 + 1], b[i * 3 + 2], rel, q);
      const cube = `${Math.round(p.x / pas)},${Math.round(p.y / pas)},${Math.round(p.z / pas)}`, cle = `${cube}|${Math.round(q.x)}${Math.round(q.y)}${Math.round(q.z)}`; let n = C.get(cle);
      if (n == null) { n = P.length / 3; C.set(cle, n); P.push(p.x, p.y, p.z); N.push(q.x, q.y, q.z); V.push(cube); K.push(...[t.r, t.g, t.b].map((v, j) => v * f * (c ? c[i * 4 + j] : 1)), 1); } id.push(n);
    }
    for (let i = 0; i < k.length; i += 3) { const [x, y, z] = [id[k[i]], id[k[i + 1]], id[k[i + 2]]]; if (V[x] === V[y] || V[y] === V[z] || V[x] === V[z]) continue; const cle = [x, y, z].sort((u, v) => u - v).join(); if (vus.has(cle)) continue; vus.add(cle); I.push(x, y, z); }
  }
  const v = new VertexData(); Object.assign(v, { positions: P, normals: N, colors: K, uvs: new Array((P.length / 3) * 2).fill(0), indices: I }); const m = new Mesh(nom, scene); v.applyToMesh(m); m.hasVertexAlpha = false; m.material = M.plastic; m.receiveShadows = false; m.castShadow = false; return m;
}
