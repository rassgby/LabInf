// Câbles souples : faisceaux de brins recalculés quand leurs extrémités bougent.
import { Mesh, VertexData, Vector3, Quaternion, TransformNode, Color4, Color3 } from '@babylonjs/core';
import { Geo } from './geo.js';
import { M } from './materials.js';
import { MB } from './models.js';

const H = Math.PI / 2, SEG = 44, SIDES = 6;
const RZ = [0, 0, -H]; // sortie vers +X

// ---------- connecteurs mâles : origine = face d'accouplement, +Y = sortie du câble, X = largeur
function plugGeo(type) {
  const g = new Geo(), P = M.plastic, c = '#141619';
  const mini = (cols) => { const w = cols * 0.0042 - 0.0004; g.box(P, [w, 0.0165, 0.0082], [0, 0.0085, 0], { c, b: 0.0006 }); g.box(P, [0.0046, 0.013, 0.0012], [0, 0.0095, 0.0062], { c }); g.box(P, [0.0046, 0.003, 0.003], [0, 0.0135, 0.0052], { c }); };
  switch (type) {
    case 'mini12': mini(12); break;
    case 'mini4': mini(4); break;
    case 'mini3': mini(3); break;
    case 'sataP': g.box(P, [0.024, 0.013, 0.0062], [0, 0.0065, 0], { c, b: 0.0008 }); g.box(P, [0.022, 0.006, 0.0085], [0, 0.014, 0], { c, b: 0.001 }); break;
    case 'sataD': g.box(P, [0.0125, 0.014, 0.0052], [0, 0.007, 0], { c: '#22262a', b: 0.0008 }); g.box(P, [0.0105, 0.008, 0.0045], [0, 0.017, 0], { c: '#22262a', b: 0.001 }); g.box(M.metal, [0.005, 0.012, 0.0006], [0, 0.0095, 0.0031], { b: 0.0002 }); break;
    case 'fan4': g.box(P, [0.0102, 0.0112, 0.0045], [0, 0.0075, 0], { c, b: 0.0005 }); g.box(P, [0.0012, 0.008, 0.0012], [-0.0025, 0.008, 0.0027], { c }); g.box(P, [0.0012, 0.008, 0.0012], [0.0025, 0.008, 0.0027], { c }); break;
    case 'fp': g.box(P, [0.0128, 0.0135, 0.0053], [0, 0.0085, 0], { c, b: 0.0004 }); break;
    case 'hdmi': g.box(M.metal, [0.0139, 0.0115, 0.0045], [0, -0.0045, 0], { c: '#d9c07a', b: 0.0004 }); g.box(P, [0.0205, 0.031, 0.0105], [0, 0.0165, 0], { c, b: 0.002 }); g.cyl(M.rubber, 0.0085, 0.012, [0, 0.038, 0], { c, dt: 0.0065 }); break;
    case 'c13': g.box(P, [0.0268, 0.028, 0.0208], [0, 0.007, 0], { c, b: 0.003 }); g.box(P, [0.024, 0.018, 0.0185], [0, 0.029, 0], { c, b: 0.004 }); g.cyl(M.rubber, 0.012, 0.018, [0, 0.045, 0], { c, dt: 0.0085 }); break;
    case 'mains': g.cyl(P, 0.037, 0.03, [0, 0.015, 0], { c, t: 28 }); g.cyl(P, 0.026, 0.016, [0, 0.036, 0], { c, dt: 0.012 }); break;
    case 'none': break;
  }
  return g;
}
const TOP = { mini12: 0.0168, mini4: 0.0168, mini3: 0.0168, sataP: 0.0165, sataD: 0.0205, fan4: 0.0128, fp: 0.015, hdmi: 0.043, c13: 0.053, mains: 0.043, none: 0 };

// Zone de rangement des câbles sur l'établi : boucle posée
const BY = 0.0;
const coil = (x, w, len = 0.3, z = -0.41) => ({
  a: ['bench', [x, BY + 0.0055, z], [H, 0, 0]], b: ['bench', [x + w, BY + 0.0055, z], [H, 0, 0]],
  via: ['bench', [[x - 0.004, BY + 0.007, z + len * 0.6], [x + w * 0.2, BY + 0.007, z + len], [x + w * 0.8, BY + 0.008, z + len], [x + w + 0.004, BY + 0.007, z + len * 0.6]]],
});
const board = (p, r = [0, 0, 0], y = 0.0075) => ['motherboard', [p[0], y, p[1]], r];
const psuP = (y, z) => ['psu', [0.078, y, z], [0, 0, -H]];

// brins : [colonnes, rangées, pas, rayon, matériau, couleurs]
export const CABLE_DEF = {
  atx: { a: 'mini12', b: 'mini12', s: [12, 2, 0.0042, 0.0016, 'sleeve', ['#1a1c1f', '#d9dde0']], conn: { a: psuP(0.035, -0.025), b: board(MB.atx, [0, H, 0], 0.0055), via: ['case', [[-0.005, 0.062, -0.157], [0.042, 0.03, -0.12], [0.052, 0.012, -0.06], [0.052, 0.012, 0.055], [0.051, 0.045, 0.088]]] }, loose: coil(0.86, 0.075, 0.33) },
  eps: { a: 'mini4', b: 'mini4', s: [4, 2, 0.0042, 0.0016, 'sleeve', ['#1a1c1f', '#d9dde0']], conn: { a: psuP(0.046, 0.009), b: board(MB.eps, [0, 0, 0], 0.0055), via: ['case', [[-0.03, 0.1, -0.15], [0.02, 0.05, -0.125], [0.05, 0.013, -0.05], [0.02, 0.012, 0.08], [-0.1, 0.012, 0.19], [-0.16, 0.013, 0.219], [-0.166, 0.05, 0.222]]] }, loose: coil(0.965, 0.04, 0.3) },
  pcie: { a: 'mini4', b: 'mini4', s: [4, 2, 0.0042, 0.0016, 'sleeve', ['#1a1c1f', '#d9dde0']], conn: { a: psuP(0.046, 0.026), b: ['gpu', [0.098, 0.1085, -0.0145], [0, 0, 0]], via: ['case', [[-0.03, 0.155, -0.158], [0.0, 0.185, -0.11], [-0.015, 0.193, -0.045]]] }, loose: coil(1.035, 0.04, 0.27) },
  sataP: { a: 'mini3', b: 'sataP', s: [5, 1, 0.0032, 0.0011, 'plastic', ['#e0b400', '#111315', '#c22b22', '#111315', '#e07a1a']], conn: { a: psuP(0.046, -0.008), b: ['hdd', [-0.0768, -0.0275, 0.009], [0, 0, H]], via: ['case', [[-0.03, 0.09, -0.19], [0.0, 0.07, -0.186]]] }, loose: coil(1.105, 0.04, 0.25) },
  sataD: { a: 'sataD', b: 'sataD', s: [2, 1, 0.0036, 0.0021, 'plastic', ['#b3261e']], conn: { a: ['motherboard', [0.1235, 0.0045, MB.sata[1]], [H, H, 0]], b: ['hdd', [-0.0768, -0.004, 0.009], [0, 0, H]], via: ['case', [[0.062, 0.05, -0.04], [0.045, 0.075, -0.1], [0.0, 0.084, -0.15], [-0.002, 0.084, -0.172]]] }, loose: coil(1.175, 0.035, 0.24) },
  cpuFan: { a: 'none', b: 'fan4', s: [4, 1, 0.0014, 0.0008, 'plastic', ['#17191b']], conn: { a: ['cooler', [0.0385, 0.04, 0.057], [H, 0, 0]], b: board(MB.cpuFan, [0, 0, 0], 0.0035), via: ['motherboard', [[0.028, 0.035, 0.137], [0.021, 0.034, 0.1455]]] }, loose: { a: ['cooler', [0.0385, 0.04, 0.057], [H, 0, 0]], b: ['cooler', [0.012, 0.157, 0.01], [H, 0, 0]], via: ['cooler', [[0.034, 0.07, 0.072], [0.026, 0.14, 0.07], [0.014, 0.16, 0.045]]] } },
  sysFan: { a: 'none', b: 'fan4', s: [4, 1, 0.0014, 0.0008, 'plastic', ['#17191b']], conn: { a: ['fan', [0, -0.03, 0.059], [H, 0, 0]], b: board(MB.sys1, [0, 0, 0], 0.0035), via: ['case', [[-0.195, 0.085, 0.215], [-0.165, 0.075, 0.222], [-0.137, 0.075, 0.206]]] }, loose: { a: ['fan', [0, -0.03, 0.059], [H, 0, 0]], b: ['fan', [0.0165, 0.012, 0.03], [H, 0, 0]], via: ['fan', [[0.004, -0.028, 0.076], [0.016, -0.012, 0.078], [0.017, 0.006, 0.062]]] } },
  frontFan: { a: 'none', b: 'fan4', s: [4, 1, 0.0014, 0.0008, 'plastic', ['#17191b']], conn: { a: ['case', [0.178, 0.066, 0.067], RZ.map((v) => -v)], b: board(MB.sys2, [0, H, 0], 0.0035), via: ['case', [[0.13, 0.045, 0.066], [0.075, 0.05, 0.06], [0.03, 0.075, 0.053]]] }, loose: { a: ['case', [0.178, 0.066, 0.067], RZ.map((v) => -v)], b: ['case', [0.085, 0.034, 0.06], [0, 0, -H]], via: ['case', [[0.15, 0.04, 0.066], [0.125, 0.033, 0.064]]] } },
  fpanel: { a: 'none', b: 'fp', s: [6, 1, 0.0014, 0.0008, 'plastic', ['#17191b', '#17191b', '#b9bdc0', '#17191b', '#b3261e', '#17191b']], conn: { a: ['case', [0.2, 0.17, 0.228], [-H, 0, 0]], b: board(MB.fp, [0, 0, 0], 0.003), via: ['case', [[0.17, 0.05, 0.19], [0.11, 0.032, 0.1], [0.09, 0.03, -0.04], [0.05, 0.05, -0.105], [0.005, 0.075, -0.1]]] }, loose: { a: ['case', [0.2, 0.17, 0.228], [-H, 0, 0]], b: ['case', [0.1, 0.034, -0.03], [H, 0, 0]], via: ['case', [[0.17, 0.05, 0.19], [0.12, 0.032, 0.12], [0.104, 0.031, 0.04]]] } },
  hdmi: { a: 'hdmi', b: 'hdmi', ext: true, s: [1, 1, 0, 0.0032, 'rubber', ['#121416']], conn: { a: ['world', [0.35, 1.045, 0.395], [Math.PI, 0, 0]], b: ['gpu', [-0.0945, 0.0295, 0], [0, 0, H]], via: ['bench', [[0.3, 0.013, 0.42], [-0.2, 0.013, 0.43], [-0.66, 0.013, 0.4], [-0.82, 0.02, 0.28]]] }, loose: { a: ['world', [0.35, 1.045, 0.395], [Math.PI, 0, 0]], b: ['bench', [-0.88, 0.0065, 0.33], [0, 0, -H]], via: ['bench', [[0.3, 0.013, 0.42], [-0.2, 0.013, 0.44], [-0.6, 0.013, 0.43], [-0.75, 0.006, 0.37]]] }, free: { a: ['bench', [0.2, 0.0065, 0.4], [0, 0, H]], cut: 1 } },
  cord: { a: 'mains', b: 'c13', ext: true, s: [1, 1, 0, 0.0036, 'rubber', ['#121416']], conn: { a: ['world', [-1.12, 1.09, 0.592], [-H, 0, 0]], b: ['psu', [-0.0745, 0.053, -0.017], [0, 0, H]], via: ['bench', [[-1.12, 0.05, 0.545], [-1.115, 0.012, 0.46], [-1.06, 0.008, 0.36], [-0.93, 0.02, 0.1]]] }, loose: { a: ['world', [-1.12, 1.09, 0.592], [-H, 0, 0]], b: ['bench', [-0.98, 0.0115, 0.27], [0, 0, H]], via: ['bench', [[-1.12, 0.05, 0.545], [-1.135, 0.012, 0.47], [-1.2, 0.008, 0.4], [-1.17, 0.009, 0.29]]] }, free: { a: ['bench', [-1.0, 0.0195, 0.44], [0, 0, H]], cut: 2 } },
};

const v3 = (a) => new Vector3(a[0], a[1], a[2]);
export class Cable {
  constructor(id, nodes, scene) {
    this.id = id; this.nodes = nodes; this.scene = scene; const d = (this.def = CABLE_DEF[id]);
    this.meta = { kind: 'cable', id }; this.captive = d.a === 'none';
    this.plugA = new TransformNode('plugA_' + id, scene); this.plugB = new TransformNode('plugB_' + id, scene);
    for (const [n, t, end] of [[this.plugA, d.a, 'a'], [this.plugB, d.b, 'b']]) { n.rotationQuaternion = new Quaternion(); const g = plugGeo(t); n.meshes = g.build('plug_' + id, n, scene, { ...this.meta, end }); }
    for (const [n, end] of [[this.plugA, 'a'], [this.plugB, 'b']]) { if (end === 'a' && this.captive) continue; const hit = new Geo(); hit.box(M.ghostHit, [end === 'a' ? 0.024 : 0.03, 0.03, end === 'a' && !this.def.ext ? 0.014 : 0.022], [0, 0.012, 0], { b: 0 }); hit.build('plugHit_' + id, n, scene, { ...this.meta, end }); }
    this.strands = []; const [nc, nr, p] = d.s;
    for (let i = 0; i < nc; i++) for (let j = 0; j < nr; j++) this.strands.push([(i - (nc - 1) / 2) * p, (j - (nr - 1) / 2) * p]);
    this._mesh(); this.meshes = [this.tube, ...this.plugA.meshes, ...this.plugB.meshes];
    this.blend = 1; this.key = ''; this.state = null;
  }
  _mesh() {
    const [nc, nr, , r, mat, cols] = this.def.s, n = this.strands.length;
    const nv = n * (SEG + 1) * SIDES; this.P = new Float32Array(nv * 3); this.N = new Float32Array(nv * 3);
    const C = new Float32Array(nv * 4), U = new Float32Array(nv * 2), I = [];
    for (let s = 0; s < n; s++) {
      const hex = cols.length === 2 && nr === 2 ? cols[(s % 2 + Math.floor(s / 2 / 2)) % 2 && s % 4 < 2 ? 1 : 0] : cols[Math.floor(s / nr) % cols.length];
      const c = Color3.FromHexString(hex).toLinearSpace();
      for (let k = 0; k <= SEG; k++) for (let q = 0; q < SIDES; q++) {
        const i = (s * (SEG + 1) + k) * SIDES + q; C.set([c.r, c.g, c.b, 1], i * 4); U.set([q / SIDES, k / SEG], i * 2);
        if (k < SEG) { const a = i, b = (s * (SEG + 1) + k) * SIDES + ((q + 1) % SIDES), e = a + SIDES, f = b + SIDES; I.push(a, b, e, b, f, e); }
      }
    }
    const m = (this.tube = new Mesh('cable_' + this.id, this.scene)); const vd = new VertexData();
    vd.positions = this.P; vd.normals = this.N; vd.colors = C; vd.uvs = U; vd.indices = I; vd.applyToMesh(m, true);
    m.material = M[mat]; m.hasVertexAlpha = false; m.receiveShadows = true; m.castShadow = true; m.metadata = this.meta; m.alwaysSelectAsActiveMesh = true; this.r = r;
  }
  pose(an) { // ancre -> {p,q} monde
    const m = this.nodes(an[0]); const p = Vector3.TransformCoordinates(v3(an[1]), m); const q = new Quaternion(); m.decompose(undefined, q);
    if (an[2].to) { // bout libre : le câble en sort vers le point donné
      const y = v3(an[2].to).subtract(v3(an[1])).normalize(), x = Vector3.Cross(Vector3.Up(), y); if (x.lengthSquared() < 1e-4) x.set(1, 0, 0); x.normalize();
      return { p, q: q.multiply(Quaternion.RotationQuaternionFromAxis(x, y, Vector3.Cross(x, y))) };
    }
    return { p, q: q.multiply(Quaternion.FromEulerAngles(...an[2])) };
  }
  portPose(end = 'b') { return this.pose(this.def.conn[end]); }
  plug(end) { return end === 'a' ? this.plugA : this.plugB; }
  /** Bout du câble le plus proche d'un point (quand on touche la gaine) */
  endAt(p) { return !this.captive && p && Vector3.Distance(p, this.plugA.position) < Vector3.Distance(p, this.plugB.position) ? 'a' : 'b'; }
  /** Tracé selon les bouts branchés. Un seul bout débranché : il reste écarté de son port, l'autre ne bouge pas */
  route() {
    const { conn, loose, ext, free } = this.def, { a, b } = this.on; if (a && b) return conn;
    if (this.captive || ext && a) return loose; if (ext) { const r = b ? conn : loose; return { a: free.a, b: r.b, via: [r.via[0], r.via[1].slice(free.cut)] }; }
    if (!a && !b) return loose;
    const [n, v] = conn.via, up = (p) => [p[0], p[1] + 0.02, p[2]];
    return a ? { a: conn.a, b: [n, up(v.at(-1)), { to: v.at(-2) }], via: [n, v.slice(0, -1)] } : { a: [n, up(v[0]), { to: v[1] }], b: conn.b, via: [n, v.slice(1)] };
  }
  points(A, B, via) {
    const up = (o, k) => o.p.add(Vector3.Up().applyRotationQuaternion(o.q).scale(k));
    const tA = TOP[this.def.a], tB = TOP[this.def.b], e = this.def.ext ? 0.03 : 0.016;
    return [up(A, tA), up(A, tA + e), ...via, up(B, tB + e), up(B, tB)];
  }
  target(drag) {
    const rt = this.rt, A = drag?.end === 'a' ? drag : this.pose(rt.a), B = drag?.end === 'b' ? drag : this.pose(rt.b); let via;
    if (drag) { const a = A.p, b = B.p, mid = Vector3.Lerp(a, b, 0.5); mid.y = Math.max(0.92, Math.min(a.y, b.y) - 0.03 + 0.0); via = [mid]; }
    else { const m = this.nodes(rt.via[0]); via = rt.via[1].map((p) => Vector3.TransformCoordinates(v3(p), m)); }
    return { A, B, pts: resample(this.points(A, B, via), SEG + 1) };
  }
  /** a, b : bouts branchés ; drag : { end, p, q } */
  set(a, b, instant) { const state = `${+!!a}${+!!b}`; if (this.state === state && !instant && !this.drag) return; this.state = state; this.on = { a, b }; this.rt = this.route(); this.from = instant ? null : this.cur; this.drag = null; this.blend = instant ? 1 : 0; this.key = ''; }
  update(dt) {
    if (!this.state) return;
    if (this.blend < 1) this.blend = Math.min(1, this.blend + dt / 0.55);
    const rt = this.rt; let key = '';
    if (!this.drag) for (const an of [rt.a, rt.b, rt.via]) { const m = this.nodes(an[0]).m; key += m[12].toFixed(5) + m[13].toFixed(5) + m[14].toFixed(5) + m[0].toFixed(4) + m[5].toFixed(4) + m[6].toFixed(4); }
    if (!this.drag && this.blend >= 1 && key === this.key) return; this.key = this.blend < 1 ? '' : key;
    const t = this.target(this.drag);
    if (this.from && this.blend < 1) {
      const k = this.blend * this.blend * (3 - 2 * this.blend), f = this.from, lift = Math.sin(k * Math.PI) * (this.def.ext ? 0.03 : 0.12);
      const h = (a, b) => lift * Math.min(1, Vector3.Distance(a.p, b.p) / 0.1), hA = h(f.A, t.A), hB = h(f.B, t.B); // un bout resté branché ne bouge pas
      const L = (a, b, y) => ({ p: Vector3.Lerp(a.p, b.p, k).add(new Vector3(0, y, 0)), q: Quaternion.Slerp(a.q, b.q, k) });
      t.A = L(f.A, t.A, hA); t.B = L(f.B, t.B, hB);
      t.pts = t.pts.map((p, i) => { const q = Vector3.Lerp(f.pts[i], p, k); q.y += hA + (hB - hA) * i / SEG; return q; });
      const up = (o, h) => o.p.add(Vector3.Up().applyRotationQuaternion(o.q).scale(h)); t.pts[0] = up(t.A, TOP[this.def.a]); t.pts[SEG] = up(t.B, TOP[this.def.b]);
    }
    this.cur = t; this.plugA.position.copyFrom(t.A.p); this.plugA.rotationQuaternion.copyFrom(t.A.q); this.plugB.position.copyFrom(t.B.p); this.plugB.rotationQuaternion.copyFrom(t.B.q);
    this.draw(t);
  }
  draw({ A, B, pts }) {
    const xa = Vector3.Right().applyRotationQuaternion(A.q), xb = Vector3.Right().applyRotationQuaternion(B.q);
    const T = new Vector3(), X = new Vector3(), Y = new Vector3(); const n = this.strands.length; let prev = null;
    for (let k = 0; k <= SEG; k++) {
      pts[Math.min(SEG, k + 1)].subtractToRef(pts[Math.max(0, k - 1)], T); T.normalize();
      const u = k / SEG; Vector3.LerpToRef(xa, xb, u * u * (3 - 2 * u), X);
      if (prev && k < SEG - 6 && k > 5) Vector3.LerpToRef(X, prev, 0.65, X); // évite les vrilles
      X.subtractInPlace(T.scale(Vector3.Dot(X, T))); if (X.lengthSquared() < 1e-5) X.copyFrom(prev || new Vector3(T.y, -T.x, 0.01)); X.normalize();
      if (prev && Vector3.Dot(prev, X) < -0.2 && k < SEG - 3) X.scaleInPlace(-1);
      prev = X.clone(); Vector3.CrossToRef(T, X, Y);
      const sp = 1 - 0.42 * Math.pow(Math.sin(u * Math.PI), 0.6);
      for (let s = 0; s < n; s++) {
        const [ox, oy] = this.strands[s];
        const cx = pts[k].x + X.x * ox * sp + Y.x * oy * sp, cy = pts[k].y + X.y * ox * sp + Y.y * oy * sp, cz = pts[k].z + X.z * ox * sp + Y.z * oy * sp;
        for (let q = 0; q < SIDES; q++) {
          const a = (q / SIDES) * 2 * Math.PI, c = Math.cos(a), d = Math.sin(a), i = ((s * (SEG + 1) + k) * SIDES + q) * 3;
          const nx = X.x * c + Y.x * d, ny = X.y * c + Y.y * d, nz = X.z * c + Y.z * d;
          this.N[i] = nx; this.N[i + 1] = ny; this.N[i + 2] = nz; this.P[i] = cx + nx * this.r; this.P[i + 1] = cy + ny * this.r; this.P[i + 2] = cz + nz * this.r;
        }
      }
    }
    this.tube.updateVerticesData('position', this.P, true); this.tube.updateVerticesData('normal', this.N);
  }
}

/** Catmull-Rom centripète puis rééchantillonnage régulier */
function resample(P, n) {
  const pts = [P[0].add(P[0].subtract(P[1])), ...P, P.at(-1).add(P.at(-1).subtract(P.at(-2)))], out = [];
  for (let i = 0; i < pts.length - 3; i++) {
    const [a, b, c, d] = pts.slice(i, i + 4); const dt = (x, y) => Math.max(1e-4, Math.sqrt(Vector3.Distance(x, y)));
    const t1 = dt(a, b), t2 = t1 + dt(b, c), t3 = t2 + dt(c, d);
    for (let k = 0; k < 14; k++) {
      const t = t1 + ((t2 - t1) * k) / 14, l = (x, y, ta, tb) => Vector3.Lerp(x, y, (t - ta) / (tb - ta));
      const A1 = l(a, b, 0, t1), A2 = l(b, c, t1, t2), A3 = l(c, d, t2, t3); out.push(l(l(A1, A2, 0, t2), l(A2, A3, t1, t3), t1, t2));
    }
  }
  out.push(P.at(-1).clone());
  const D = [0]; for (let i = 1; i < out.length; i++) D.push(D[i - 1] + Vector3.Distance(out[i], out[i - 1]));
  const R = []; let j = 0; for (let i = 0; i < n; i++) { const s = (D.at(-1) * i) / (n - 1); while (j < D.length - 2 && D[j + 1] < s) j++; R.push(Vector3.Lerp(out[j], out[j + 1], Math.min(1, (s - D[j]) / Math.max(1e-6, D[j + 1] - D[j])))); }
  return R;
}
export { v3 };
