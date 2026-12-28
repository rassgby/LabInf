// Plein air : ciel, herbe, arbres et bancs. Commun au hall (vu par les vitres) et à la place d'accueil.
import { MeshBuilder, Mesh } from './babylon.js';
import { M, pbr, canvasTex } from './materials.js';

const ENCRE = '#1d2428';
export function banc(g, x, z, l) { g.push([x, 0, z]); for (let i = 0; i < 4; i++) g.box(M.wood, [0.088, 0.034, l], [-0.15 + i * 0.1, 0.44, 0], { b: 0.006 }); for (const s of [-1, 1]) { g.box(M.paint, [0.36, 0.03, 0.05], [0, 0.41, s * (l / 2 - 0.25)], { c: ENCRE }); for (const k of [-1, 1]) g.box(M.paint, [0.035, 0.4, 0.05], [k * 0.16, 0.2, s * (l / 2 - 0.25)], { c: ENCRE }); } g.pop(); }
/** Voûte du ciel, avec ses nuages et les toits au loin. R : tirage au sort */
export function ciel(scene, parent, R, d = 90, z = 3) {
  const m = pbr('ciel', { c: '#000000', r: 1, noShadow: true, emTex: canvasTex('cielT', 2048, 1024, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3f7fc0'); g.addColorStop(0.36, '#8fbbdf'); g.addColorStop(0.5, '#dfeaf0'); g.addColorStop(1, '#dfeaf0'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) { const x = R() * w, y = h * (0.2 + R() * 0.24), s = 40 + R() * 110; for (let k = 0; k < 9; k++) { const X = x + (R() - 0.5) * s * 2.4, Y = y + (R() - 0.5) * s * 0.35, r = s * (0.25 + R() * 0.35), q = c.createRadialGradient(X, Y, 0, X, Y, r); q.addColorStop(0, 'rgba(255,255,255,.34)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(X - r, Y - r, 2 * r, 2 * r); } }
    for (const [col, a, b] of [['#c3d2da', 10, 30], ['#a5bcae', 5, 9]]) { c.fillStyle = col; for (let x = 0; x < w;) { const l = 12 + R() * 34, k = a + R() * R() * b; c.fillRect(x, h / 2 - k, l + 1, k + 30); x += l; } }
  }, { scale: [1, -1] }) }); m.emissiveIntensity = 1.5; m.backFaceCulling = false; m.disableLighting = true;
  const s = MeshBuilder.CreateSphere('ciel', { diameter: d, segments: 24, sideOrientation: Mesh.DOUBLESIDE }, scene); s.position.set(0, 0, z); s.material = m; s.parent = parent; s.isPickable = false; s.castShadow = false; return s;
}
export function verdure(R) { M.feuille = pbr('feuille', { r: 1 }); M.herbe = pbr('herbe', { r: 0.95, tex: canvasTex('herbeT', 512, 512, (c, w) => { c.fillStyle = '#5f8b46'; c.fillRect(0, 0, w, w); for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${R() < 0.5 ? '40,80,30' : '150,180,90'},.16)`; c.fillRect(R() * w, R() * w, 2, 5); } }, { scale: [30, 30] }) }); }
/** Arbre rond ; k : taille */
export function arbre(g, R, x, z, k) { g.cyl(M.paint, 0.2 * k, 1.9 * k, [x, 0.95 * k, z], { dt: 0.13 * k, c: '#6b5844' }); for (let i = 0; i < 26; i++) { const d = (0.55 + R() * 0.6) * k, a = R() * 7, v = R(), r = 0.95 * k * Math.sqrt(1 - (v * 2 - 1) ** 2 * 0.8) * (0.6 + R() * 0.4); g.sphere(M.feuille, [d, d * 0.82, d], [x + Math.cos(a) * r, (1.9 + v * 1.75) * k, z + Math.sin(a) * r], { c: ['#5d8f4a', '#6f9f55', '#4d7f41', '#7fab5f'][i % 4], t: 6 }); } }
