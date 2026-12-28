// Lumière précalculée dans Blender (blender/lumiere.py) pour le sol, les murs et le plafond des salles bâties par shell().
import { Texture } from './babylon.js';
const FORCE = 0.92; // niveau général
const face = (n) => (n[1] > 0.5 ? 'sol' : n[1] < -0.5 ? 'plafond' : n[2] < -0.5 ? 'nord' : n[2] > 0.5 ? 'sud' : n[0] < 0 ? 'est' : 'ouest');
/** Le calcul correspond-il encore aux cotes de la salle ? Sinon l'éclairage en temps réel suffit */
export const valable = (plan, S) => !!plan.salle && ['x', 'z0', 'z1', 'h'].every((k) => plan.salle[k] === S[k]);
/** À appeler après la capture des reflets. Ces surfaces ne coûtent plus aucune lumière en temps réel. */
export function plaquer(scene, fixed, { url, plan }, sp) {
  const ms = fixed.filter((m) => ['tech', 'wall', 'ceil'].includes(m.material.name)); if (!ms.length) return;
  const { x: X, z0: Z0, z1, h: HT } = plan.salle, L = z1 - Z0; // cotes de la salle au moment du calcul
  const t = new Texture(url, scene, false, true, Texture.TRILINEAR_SAMPLINGMODE); t.coordinatesIndex = 1; t.level = plan.haut; t.wrapU = t.wrapV = Texture.CLAMP_ADDRESSMODE;
  // l'ambiance reçue dépend de l'orientation : on l'annule, pour que seule l'image décide
  const E = ([x, y, z]) => ['x', 'y', 'z'].map((k) => Math.max(0.05, sp.x[k] * x + sp.y[k] * y + sp.z[k] * z + sp.xx[k] * x * x + sp.yy[k] * y * y + sp.zz[k] * z * z + sp.xy[k] * x * y + sp.yz[k] * y * z + sp.zx[k] * z * x));
  for (const m of ms) {
    const P = m.getVerticesData('position'), N = m.getVerticesData('normal'), uv = [], c = [];
    for (let i = 0; i < P.length; i += 3) { const n = [N[i], N[i + 1], N[i + 2]].map((v) => Math.round(v)), f = face(n), [x, y, w, h] = plan.place[f], flat = f === 'sol' || f === 'plafond', u = f === 'est' || f === 'ouest' ? (P[i + 2] - Z0) / L : (P[i] + X) / (2 * X), v = flat ? (P[i + 2] - Z0) / L : P[i + 1] / HT; uv.push(x + u * w, y + v * h); c.push(...E(n).map((e) => FORCE / (e * scene.environmentIntensity)), 1); }
    m.setVerticesData('uv2', uv); m.setVerticesData('color', c); m.material.lightmapTexture = t; m.material.useLightmapAsShadowmap = true; m.receiveShadows = false; for (const l of scene.lights) l.excludedMeshes.push(m);
  }
}
