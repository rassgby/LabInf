// Modèles fabriqués dans Blender (dossier blender/). Lecteur glTF binaire minimal : il ne garde que les formes, à fondre avec le reste par Geo.
// Le nom de la matière dit laquelle prendre dans materials.js, et sa teinte : « plastic|#2c3236 ». La couleur des sommets porte l'ombre des creux.
const N = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, K = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const MAX = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };

export function parseGlb(buf) {
  const v = new DataView(buf); if (v.getUint32(0, true) !== 0x46546c67) throw new Error('Fichier glTF illisible'); const nj = v.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, nj))), bin = 28 + nj;
  const read = (i) => { const a = j.accessors[i], b = j.bufferViews[a.bufferView], T = N[a.componentType], k = K[a.type], at = bin + (b.byteOffset || 0) + (a.byteOffset || 0), step = (b.byteStride || k * T.BYTES_PER_ELEMENT) / T.BYTES_PER_ELEMENT, src = new T(buf.slice(at, at + ((a.count - 1) * step + k) * T.BYTES_PER_ELEMENT)), out = new Array(a.count * k), m = a.normalized ? 1 / MAX[a.componentType] : 1; for (let n = 0; n < a.count; n++) for (let c = 0; c < k; c++) out[n * k + c] = src[n * step + c] * m; return { d: out, k }; };
  return j.meshes.flatMap((m) => m.primitives.map((p) => {
    const [mat, c] = j.materials[p.material].name.split('|'), P = read(p.attributes.POSITION).d, V = read(p.attributes.NORMAL).d, C = p.attributes.COLOR_0 != null && read(p.attributes.COLOR_0), I = read(p.indices).d, uvs = [], ao = [];
    for (let i = 0; i < P.length; i += 3) { // glTF est orienté à droite, la salle à gauche : z change de signe. Textures posées à plat, en mètres.
      P[i + 2] *= -1; V[i + 2] *= -1; const [x, y, z] = [Math.abs(V[i]), Math.abs(V[i + 1]), Math.abs(V[i + 2])]; uvs.push(x > y && x > z ? P[i + 2] : P[i], y >= x && y > z ? P[i + 2] : P[i + 1]); ao.push(C && mat !== 'grille' ? 0.2 + 0.8 * C.d[(i / 3) * C.k] : 1);
    }
    return { mat, c, vd: { positions: P, normals: V, uvs, ao, indices: I } };
  }));
}
export async function charger(urls) { return Object.fromEntries(await Promise.all(Object.entries(urls).map(async ([k, u]) => { const r = await fetch(u); if (!r.ok) throw new Error(`${k} : ${r.status}`); return [k, parseGlb(await r.arrayBuffer())]; }))); }
