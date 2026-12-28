// Petit modeleur procédural : on accumule des formes par matériau, puis on fusionne
// en un seul maillage par matériau (peu d'appels de rendu, indispensable en VR).
import { VertexData, Matrix, Quaternion, Vector3, Color3, Mesh, MeshBuilder } from './babylon.js';
import earcut from 'earcut';

const WIND = (() => {
  const d = VertexData.CreateBox({ size: 1 });
  const p = (i) => new Vector3(...d.positions.slice(d.indices[i] * 3, d.indices[i] * 3 + 3));
  const n = new Vector3(...d.normals.slice(d.indices[0] * 3, d.indices[0] * 3 + 3));
  return Math.sign(Vector3.Dot(Vector3.Cross(p(1).subtract(p(0)), p(2).subtract(p(0))), n));
})();

const colorCache = new Map();
function lin(hex) {
  if (!colorCache.has(hex)) {
    const c = Color3.FromHexString(hex).toLinearSpace();
    colorCache.set(hex, [c.r, c.g, c.b, 1]);
  }
  return colorCache.get(hex);
}

function chamferBox(w, h, d, b) {
  const H = [w / 2, h / 2, d / 2];
  b = Math.min(b, H[0] * 0.95, H[1] * 0.95, H[2] * 0.95);
  const P = [], N = [], U = [], I = [];
  const id = (a, s) => a * 8 + (s[0] > 0 ? 1 : 0) + (s[1] > 0 ? 2 : 0) + (s[2] > 0 ? 4 : 0);
  for (let a = 0; a < 3; a++) {
    const u = a === 0 ? 2 : 0, v = a === 1 ? 2 : 1;
    for (let k = 0; k < 8; k++) {
      const s = [k & 1 ? 1 : -1, k & 2 ? 1 : -1, k & 4 ? 1 : -1];
      const p = s.map((q, i) => q * (i === a ? H[i] : H[i] - b));
      P.push(...p); N.push(a === 0 ? s[0] : 0, a === 1 ? s[1] : 0, a === 2 ? s[2] : 0);
      U.push(p[u], p[v]);
    }
  }
  const g = (i) => new Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
  const tri = (i, j, k, o) => {
    const c = Vector3.Cross(g(j).subtract(g(i)), g(k).subtract(g(i)));
    if (c.lengthSquared() < 1e-22) return;
    Math.sign(Vector3.Dot(c, o)) === WIND ? I.push(i, j, k) : I.push(i, k, j);
  };
  const S = [-1, 1];
  for (let a = 0; a < 3; a++) {
    const u = (a + 1) % 3, v = (a + 2) % 3;
    for (const s of S) {
      const q = (su, sv) => { const x = []; x[a] = s; x[u] = su; x[v] = sv; return id(a, x); };
      const o = new Vector3(...[0, 1, 2].map((i) => (i === a ? s : 0)));
      tri(q(-1, -1), q(1, -1), q(1, 1), o); tri(q(-1, -1), q(1, 1), q(-1, 1), o);
    }
    if (b > 0) for (const sa of S) for (const su of S) {
      const q = (ax, sv) => { const x = []; x[a] = sa; x[u] = su; x[v] = sv; return id(ax, x); };
      const o = new Vector3(...[0, 1, 2].map((i) => (i === a ? sa : i === u ? su : 0)));
      tri(q(a, -1), q(a, 1), q(u, 1), o); tri(q(a, -1), q(u, 1), q(u, -1), o);
    }
  }
  if (b > 0) for (const x of S) for (const y of S) for (const z of S) {
    const s = [x, y, z];
    tri(id(0, s), id(1, s), id(2, s), new Vector3(x, y, z));
  }
  return { positions: P, normals: N, uvs: U, indices: I };
}

export class Geo {
  constructor() { this.b = new Map(); this.stack = [Matrix.Identity()]; }
  push(pos = [0, 0, 0], r = [0, 0, 0], s = 1) {
    const m = Matrix.Compose(new Vector3(s, s, s), Quaternion.FromEulerAngles(...r), new Vector3(...pos));
    this.stack.push(m.multiply(this.stack.at(-1)));
    return this;
  }
  pop() { this.stack.pop(); return this; }
  add(mat, vd, pos = [0, 0, 0], o = {}) {
    let k = this.b.get(mat);
    if (!k) this.b.set(mat, (k = { positions: [], normals: [], uvs: [], colors: [], indices: [] }));
    const m = Matrix.Compose(Vector3.One(), Quaternion.FromEulerAngles(...(o.r || [0, 0, 0])), new Vector3(...pos)).multiply(this.stack.at(-1));
    const base = k.positions.length / 3, col = lin(o.c || '#ffffff');
    const t = new Vector3(), v = new Vector3();
    const n = vd.positions.length / 3;
    for (let i = 0; i < n; i++) {
      v.set(vd.positions[i * 3], vd.positions[i * 3 + 1], vd.positions[i * 3 + 2]);
      Vector3.TransformCoordinatesToRef(v, m, t); k.positions.push(t.x, t.y, t.z);
      v.set(vd.normals[i * 3], vd.normals[i * 3 + 1], vd.normals[i * 3 + 2]);
      Vector3.TransformNormalToRef(v, m, t); t.normalize(); k.normals.push(t.x, t.y, t.z);
      k.uvs.push(vd.uvs ? vd.uvs[i * 2] : 0, vd.uvs ? vd.uvs[i * 2 + 1] : 0);
      if (vd.ao) { const a = vd.ao[i]; k.colors.push(col[0] * a, col[1] * a, col[2] * a, 1); } else k.colors.push(...col);
    }
    for (const i of vd.indices) k.indices.push(i + base);
    return this;
  }
  /** Modèle Blender lu par modeles.js : fondu avec les autres formes, donc sans appel de rendu en plus */
  model(parts, pos, mats) {
    for (const { mat, c, vd } of parts) { if (WIND > 0 && !vd.ok) for (let i = 0; i < vd.indices.length; i += 3) [vd.indices[i + 1], vd.indices[i + 2]] = [vd.indices[i + 2], vd.indices[i + 1]]; vd.ok = true; this.add(mats[mat], vd, pos, { c }); }
    return this;
  }
  /** Boîte à arêtes adoucies. s=[largeur,hauteur,profondeur] en mètres, b = chanfrein */
  box(mat, s, pos, o = {}) { return this.add(mat, chamferBox(...s, o.b ?? Math.min(...s) * 0.12), pos, o); }
  cyl(mat, d, h, pos, o = {}) {
    const vd = VertexData.CreateCylinder({ diameterTop: o.dt ?? d, diameterBottom: d, height: h, tessellation: o.t || 20 });
    const r = o.ax === 'x' ? [0, 0, -Math.PI / 2] : o.ax === 'z' ? [Math.PI / 2, 0, 0] : o.r;
    return this.add(mat, vd, pos, { ...o, r });
  }
  torus(mat, d, th, pos, o = {}) {
const n = o.t || 32, R = d / 2, path = Array.from({ length: n + 1 }, (_, i) => new Vector3(Math.cos((i / n) * 2 * Math.PI) * R, 0, Math.sin((i / n) * 2 * Math.PI) * R));
    const m = MeshBuilder.CreateTube('t', { path, radius: th / 2, tessellation: 8 }), vd = VertexData.ExtractFromMesh(m); m.dispose();
    const r = o.ax === 'x' ? [0, 0, -Math.PI / 2] : o.ax === 'z' ? [Math.PI / 2, 0, 0] : o.r;
    return this.add(mat, vd, pos, { ...o, r });
  }
  sphere(mat, d, pos, o = {}) {
    return this.add(mat, VertexData.CreateSphere({ diameterX: d[0] ?? d, diameterY: d[1] ?? d, diameterZ: d[2] ?? d, segments: o.t || 8 }), pos, o);
  }
  /** Rectangle texturé, normale +Y, x = droite, z = haut de l'image */
  quad(mat, s, pos, o = {}) {
    const [w, h] = [s[0] / 2, s[1] / 2];
    const I = WIND > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
    const [a, b, c, d] = o.uv || [0, 0, 1, 1]; // o.uv : la part de l'image à montrer
    return this.add(mat, { positions: [-w, 0, -h, w, 0, -h, w, 0, h, -w, 0, h], normals: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], uvs: [a, b, c, b, c, d, a, d], indices: I }, pos, o);
  }
  /** Surface paramétrique f(u,v) -> [x,y,z] */
  surf(mat, f, nu, nv, pos = [0, 0, 0], o = {}) {
    const P = [], U = [], I = [], N = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { P.push(...f(i / nu, j / nv)); U.push(i / nu, j / nv); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a = i * (nv + 1) + j, b = a + nv + 1;
      I.push(a, b, a + 1, b, b + 1, a + 1);
    }
    VertexData.ComputeNormals(P, I, N);
    this.add(mat, { positions: P, normals: N, uvs: U, indices: I }, pos, o);
    if (o.double) {
      const J = []; for (let i = 0; i < I.length; i += 3) J.push(I[i], I[i + 2], I[i + 1]);
      this.add(mat, { positions: P, normals: N.map((x) => -x), uvs: U, indices: J }, pos, o);
    }
    return this;
  }
  /** Tube le long d'une polyligne */
  tube(mat, pts, r, o = {}) {
    const m = MeshBuilder.CreateTube('t', { path: pts.map((p) => new Vector3(...p)), radius: r, tessellation: o.t || 10, cap: 3 });
    const vd = VertexData.ExtractFromMesh(m); m.dispose();
    return this.add(mat, vd, [0, 0, 0], o);
  }
  /** Plaque découpée : contour + trous [[x,z]...] dans le plan XZ, épaisseur vers -Y */
  poly(mat, shape, holes, depth, pos, o = {}) {
    const V = (l) => l.map((p) => new Vector3(p[0], 0, p[1]));
    const m = MeshBuilder.ExtrudePolygon('p', { shape: V(shape), holes: holes.map(V), depth }, undefined, earcut);
    const vd = VertexData.ExtractFromMesh(m); m.dispose();
    vd.uvs = []; for (let i = 0; i < vd.positions.length; i += 3) vd.uvs.push(vd.positions[i], vd.positions[i + 2]);
    return this.add(mat, vd, pos, o);
  }
  build(name, parent, scene, meta, o = {}) {
    const out = [];
    for (const [mat, k] of this.b) {
      const vd = new VertexData();
      Object.assign(vd, k);
      const m = new Mesh(`${name}_${mat.name}`, scene);
      vd.applyToMesh(m);
      m.hasVertexAlpha = false;
      m.material = mat; m.parent = parent; m.receiveShadows = !mat.noShadow;
      m.metadata = meta; m.isPickable = !!meta || !!o.pick;
      m.castShadow = !mat.noShadow && !o.noCast;
      if (mat.name === 'hit') m.isVisible = false; // zone de clic : jamais dessinée
      out.push(m);
    }
    return out;
  }
}
export const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export const circle = (x, z, r, n = 40) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * 2 * Math.PI), z + r * Math.sin((i / n) * 2 * Math.PI)]);
export function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
