// Accueil en 3D : une place, trois bâtiments. On marche jusqu'à une porte, ou l'on clique un bâtiment pour s'y rendre à pied.
import { Engine, Scene, ArcRotateCamera, Vector3, Color3, Color4, ImageProcessingConfiguration, TransformNode, HemisphericLight, DirectionalLight, ShadowGenerator, ReflectionProbe, PointerEventTypes } from './babylon.js';
import { initMaterials, M, pbr, label, canvasTex, txt } from './materials.js';
import { Geo, rng, circle } from './geo.js';
import { reflets } from './room.js';
import { Audio } from './audio.js';
import { Walk, setPlan } from './walk.js';
import { battant, trou, photo, Passage } from './porte.js';
import { banc, ciel, verdure, arbre } from './jardin.js';
import { HEADSET } from './vr.js';
import { SUBJECTS } from './subjects.js';
import { addEventListener, enPartant } from './vie.js';
import { ENTREES, PLAN, RAYON, MASSIF, BANCS, REVERBERES, L, P, arrivee } from './parvis.js';

const H = Math.PI / 2, ENCRE = '#1d2428', TEINTE = { architecture: '#1c5ca6', reseaux: '#b54715', bigdata: '#1b7349' };

// ------------------------------------------------------------ matières et formes
/** Rectangle vertical face à soi, texture à l'échelle du mètre */
function pan(g, mat, u0, u1, y0, y1, z = 0, o = {}) { if (u1 - u0 < 1e-3 || y1 - y0 < 1e-3) return; g.quad(mat, [u1 - u0, y1 - y0], [(u0 + u1) / 2, (y0 + y1) / 2, z], { ...o, r: [-H, 0, 0] }); const t = g.b.get(mat).uvs; [u0, y0, u1, y0, u1, y1, u0, y1].forEach((v, i) => (t[t.length - 8 + i] = v)); }
/** Rectangle quelconque, vu des deux côtés : a, b en bas, d, e en haut */
function toit(g, mat, a, b, d, e, o = {}) { g.surf(mat, (u, v) => [0, 1, 2].map((i) => (a[i] * (1 - u) + b[i] * u) * (1 - v) + (d[i] * (1 - u) + e[i] * u) * v), 1, 1, [0, 0, 0], { ...o, double: true }); }
/** Volume du bâtiment, percé de sa porte */
function murs(g, mat, h, o = {}) {
  const [a, b, , y] = trou(0), W = L / 2; pan(g, mat, -W, a, 0, h, 0, o); pan(g, mat, b, W, 0, h, 0, o); pan(g, mat, a, b, y, h, 0, o);
  for (const [x, z, r, w] of [[W, P / 2, -H, P / 2], [-W, P / 2, H, P / 2], [0, P, Math.PI, W]]) { g.push([x, 0, z], [0, r, 0]); pan(g, mat, -w, w, 0, h, 0, o); g.pop(); }
}
const pourtour = (g, y, h, c, s = 0.06, mat = M.paint) => { for (const [x, z, w, d] of [[-L / 4 - 0.4, 0, L / 2 - 0.8, 0], [L / 4 + 0.4, 0, L / 2 - 0.8, 0], [0, P, L, 0], [L / 2, P / 2, 0, P], [-L / 2, P / 2, 0, P]]) g.box(mat, [w + 2 * s, h, d + 2 * s], [x, y + h / 2, z], { c, b: 0.01 }); };
const acrotere = (g, y, h, c) => { for (const [x, z, w, d] of [[0, 0, L, 0], [0, P, L, 0], [L / 2, P / 2, 0, P], [-L / 2, P / 2, 0, P]]) g.box(M.paint, [w + 0.24, h, d + 0.24], [x, y + h / 2, z], { c, b: 0.015 }); };
/** Fenêtre posée sur la façade : vitre, cadre et montants */
function fenetre(g, x, y, w, h, n = 1, c = '#2a3136', m = 0) {
  g.box(M.baie, [w, h, 0.03], [x, y + h / 2, -0.015], { b: 0 }); const o = { c, b: 0.006 }; for (const s of [-1, 1]) g.box(M.paint, [w + 0.12, 0.07, 0.12], [x, y + h / 2 + (s * h) / 2, -0.04], o); for (let i = 0; i <= n; i++) g.box(M.paint, [0.07, h, 0.12], [x - w / 2 + (i * w) / n, y + h / 2, -0.04], o); for (let j = 1; j <= m; j++) g.box(M.paint, [w, 0.05, 0.1], [x, y + (j * h) / (m + 1), -0.04], o);
}
/** Vitrine : une photo prise à l'intérieur, derrière une vitre */
function vitrine(g, sc, id, x, vue, c) { const w = 2.72, h = 2.04, y = 0.72; g.quad(photo(id, sc, vue), [w, h], [x, y + h / 2, -0.03], { r: [-H, 0, 0] }); for (const s of [-1, 1]) { g.box(M.paint, [w + 0.24, 0.12, 0.2], [x, y + h / 2 + s * (h / 2 + 0.06), -0.06], { c, b: 0.01 }); g.box(M.paint, [0.12, h, 0.2], [x + s * (w / 2 + 0.06), y + h / 2, -0.06], { c, b: 0.01 }); } g.box(M.vitre, [w, h, 0.01], [x, y + h / 2, -0.1], { b: 0 }); }

const SIGLE = { // un dessin par bâtiment : processeur, réseau, disques
  architecture(c, s) { c.strokeRect(s * 0.27, s * 0.27, s * 0.46, s * 0.46); c.fillRect(s * 0.39, s * 0.39, s * 0.22, s * 0.22); for (let i = 0; i < 4; i++) { const p = s * (0.335 + i * 0.11); for (const [a, b, d, e] of [[p, s * 0.12, p, s * 0.27], [p, s * 0.73, p, s * 0.88], [s * 0.12, p, s * 0.27, p], [s * 0.73, p, s * 0.88, p]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); } } },
  reseaux(c, s) { const N = [[0.5, 0.2], [0.2, 0.76], [0.8, 0.76], [0.5, 0.56]].map((p) => p.map((v) => v * s)); for (const [a, b] of [[0, 3], [1, 3], [2, 3], [1, 2]]) { c.beginPath(); c.moveTo(...N[a]); c.lineTo(...N[b]); c.stroke(); } for (const [x, y] of N) { c.beginPath(); c.arc(x, y, s * 0.1, 0, 7); c.fill(); } },
  bigdata(c, s) { for (let i = 0; i < 3; i++) { const y = s * (0.27 + i * 0.22); c.beginPath(); c.ellipse(s / 2, y, s * 0.31, s * 0.09, 0, 0, 7); i ? c.stroke() : c.fill(); c.beginPath(); c.moveTo(s * 0.19, y); c.lineTo(s * 0.19, y + s * 0.18); c.moveTo(s * 0.81, y); c.lineTo(s * 0.81, y + s * 0.18); c.stroke(); } c.beginPath(); c.ellipse(s / 2, s * 0.89, s * 0.31, s * 0.09, 0, 0, Math.PI); c.stroke(); },
};
/** Enseigne au-dessus de l'entrée : dessin, numéro et nom, lisibles depuis l'autre bout de la place */
function enseigne(g, e, y) {
  const w = 6.6, h = 1.5, S = SUBJECTS[e.id]; g.box(M.paint, [w + 0.16, h + 0.16, 0.16], [0, y + h / 2, -0.09], { c: ENCRE, b: 0.01 });
  g.quad(label('ens_' + e.id, 1760, 400, (c, W, HH) => { c.fillStyle = TEINTE[e.id]; c.fillRect(0, 0, W, HH); c.save(); c.translate(44, 40); c.fillStyle = c.strokeStyle = '#fff'; c.lineWidth = 15; c.lineCap = 'round'; SIGLE[e.id](c, 320); c.restore(); const t = S.short; let z = 210; c.font = `800 ${z}px "Avenir Next","Segoe UI",sans-serif`; const m = c.measureText(t).width; if (m > 1300) z *= 1300 / m; txt(c, e.num, 420, 92, 88, { w: 700 }); txt(c, t, 412, 246, z, { w: 800 }); }), [w, h], [0, y + h / 2, -0.176], { r: [-H, 0, 0] });
}
/** Entrée : auvent, marches de lumière, paillasson et porte */
function entree(g, e, y = 3.05) { const c = TEINTE[e.id]; g.box(M.paint, [3.4, 0.16, 1.7], [0, y, -0.85], { c, b: 0.02 }); g.box(M.led, [3, 0.015, 0.08], [0, y - 0.088, -1.35], { b: 0 }); for (const s of [-1, 1]) g.cyl(M.metal, 0.07, y - 0.08, [s * 1.55, (y - 0.08) / 2, -1.55], { c: '#c9ced2', t: 16 }); g.box(M.rubber, [1.7, 0.014, 1], [0, 0.03, -0.75], { c: '#2c3135', b: 0.004 }); for (const s of [-1, 1]) g.box(M.paint, [0.34, 2.13, 0.05], [s * 0.72, 1.065, -0.03], { c: ENCRE, b: 0.005 }); g.box(M.paint, [1.78, 0.5, 0.05], [0, 2.36, -0.03], { c: ENCRE, b: 0.005 }); }

// ------------------------------------------------------------ les bâtiments, porte en (0, 0), façade vers -z
const BATIR = {
  /** Atelier : murs clairs, toit en dents de scie */
  architecture(g, sc, e) {
    const h = 5.4, n = 4, w = L / n, t = 1.7, c = TEINTE[e.id]; murs(g, M.enduit, h); pourtour(g, 0, 0.5, '#5b6670'); vitrine(g, sc, e.id, -3.2, false, c); vitrine(g, sc, e.id, 3.2, true, c);
    for (let i = 0; i < n; i++) { const x = -L / 2 + i * w, A = [x, h, 0], B = [x + w, h, 0], C = [x, h + t, 0], q = (p) => [p[0], p[1], P]; toit(g, M.enduit, A, B, C, C, { c: '#ffffff' }); toit(g, M.enduit, q(A), q(B), q(C), q(C)); toit(g, M.paint, B, q(B), C, q(C), { c: '#41617f' }); toit(g, M.baie, A, q(A), C, q(C)); g.box(M.paint, [0.12, 0.12, P + 0.3], [x, h + t, P / 2], { c }); g.box(M.paint, [Math.hypot(w, t) + 0.1, 0.12, 0.16], [x + w / 2, h + t / 2, -0.03], { c, r: [0, 0, -Math.atan2(t, w)] }); }
    g.box(M.paint, [L + 0.2, 0.14, 0.18], [0, h, -0.03], { c }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.box(M.paint, [0.1, 4.9, 0.22], [s * (4.55 + i * 0.17), 2.95, -0.08], { c, b: 0.01 }); entree(g, e); enseigne(g, e, 3.5);
  },
  /** Télécoms : brique, bandeau vitré, mât et paraboles */
  reseaux(g, sc, e) {
    const h = 6.2, c = TEINTE[e.id]; murs(g, M.brique, h); pourtour(g, 0, 0.42, '#4a423e'); acrotere(g, h, 0.34, '#e8e2d8'); g.quad(M.gravier, [L, P], [0, h + 0.1, P / 2]); vitrine(g, sc, e.id, -3.2, false, ENCRE); vitrine(g, sc, e.id, 3.2, true, ENCRE); fenetre(g, 0, 5.22, 8.6, 0.62, 9); entree(g, e); enseigne(g, e, 3.5);
    const m = [2.9, h + 0.1, 3.4], T = 6.5; for (let i = 0; i < 3; i++) { const a = i * 2.094; g.tube(M.metal, [[m[0] + Math.cos(a) * 0.5, m[1], m[2] + Math.sin(a) * 0.5], [m[0] + Math.cos(a) * 0.09, m[1] + T, m[2] + Math.sin(a) * 0.09]], 0.035, { c: '#d9dde0', t: 6 }); }
    for (let j = 0; j < 9; j++) { const q = (k, i) => { const a = i * 2.094, r = 0.5 - (0.41 * k) / 9; return [m[0] + Math.cos(a) * r, m[1] + (T * k) / 9, m[2] + Math.sin(a) * r]; }; for (let i = 0; i < 3; i++) g.tube(M.metal, [q(j, i), q(j + 1, i + 1)], 0.018, { c: j % 2 ? '#d9dde0' : '#d2553a', t: 5 }); }
    g.sphere(M.feu, 0.16, [m[0], m[1] + T + 0.08, m[2]]); const plat = (x, y, z, d, ry, rx) => { g.push([x, y, z], [rx, ry, 0]); g.surf(M.gloss, (u, v) => { const a = u * 6.2832, r = (v * d) / 2; return [Math.cos(a) * r, Math.sin(a) * r, -r * r * 0.7]; }, 24, 5, [0, 0, 0], { c: '#eef0ef', double: true }); g.tube(M.metal, [[0, 0, 0], [0, 0, -d * 0.45]], 0.02, { c: '#8c9399' }); g.sphere(M.paint, 0.1, [0, 0, -d * 0.45], { c: ENCRE }); g.pop(); };
    plat(m[0] - 0.15, m[1] + 4.6, m[2] - 0.4, 1.1, 0.3, 0); plat(m[0] - 0.4, m[1] + 3.3, m[2] - 0.35, 0.8, 0.9, 0); g.cyl(M.metal, 0.12, 1.2, [-2.6, h + 0.6, 2.6], { c: '#8c9399' }); plat(-2.6, h + 1.7, 2.4, 2.3, -0.4, 0.55);
  },
  /** Centre de données : bardage sombre, fentes lumineuses, groupes froids sur le toit */
  bigdata(g, sc, e) {
    const h = 6.4, c = TEINTE[e.id]; murs(g, M.bardage, h); pourtour(g, 0, 0.42, '#1b2126'); acrotere(g, h, 0.26, c); g.quad(M.gravier, [L, P], [0, h + 0.1, P / 2]); vitrine(g, sc, e.id, -3.2, false, c); vitrine(g, sc, e.id, 3.2, true, c); const R = rng(4);
    for (let i = 0; i < 24; i++) { const x = -4.6 + i * 0.4; g.box(M.paint, [0.16, 0.72, 0.05], [x, 5.72, -0.02], { c: '#0e1316', b: 0.004 }); const k = 2 + Math.floor(R() * 4); for (let j = 0; j < k; j++) g.box(M.voyant, [0.08, 0.07, 0.02], [x, 5.43 + j * 0.13, -0.05], { b: 0 }); } entree(g, e); enseigne(g, e, 3.5);
    for (const x of [-3, 0, 3]) for (const z of [2.6, 6]) { g.box(M.paint, [2.3, 1.1, 2.3], [x, h + 0.75, z], { c: '#c5cbce', b: 0.03 }); for (let i = 0; i < 5; i++) g.box(M.paint, [2.1, 0.05, 0.03], [x, h + 0.42 + i * 0.17, z - 1.16], { c: '#7f888d', b: 0.004 }); g.cyl(M.paint, 1.7, 0.24, [x, h + 1.4, z], { c: '#59626a', t: 32 }); g.cyl(M.paint, 1.5, 0.02, [x, h + 1.525, z], { c: '#14191c', t: 32 }); for (let i = 0; i < 5; i++) g.box(M.paint, [1.4, 0.02, 0.16], [x, h + 1.54, z], { c: '#8c9399', r: [0.25, (i * Math.PI) / 5, 0] }); }
  },
};

function place(sc, monde, low) {
  const R = rng(41), g = new Geo(), voute = ciel(sc, monde, R, 170, 0); verdure(R); M.herbe.albedoTexture.uScale = M.herbe.albedoTexture.vScale = 60; g.quad(M.herbe, [170, 170], [0, -0.05, 0]);
  g.poly(M.pave, circle(0, 0, RAYON + 0.4, 96), [], 0.05, [0, 0, 0]); g.poly(M.pave, [[-2.2, -60], [2.2, -60], [2.2, -RAYON + 0.6], [-2.2, -RAYON + 0.6]], [], 0.05, [0, -0.002, 0]);
  for (const e of ENTREES) { g.push([0, 0, 0], [0, e.t, 0]); g.box(M.plastic, [0.34, 0.012, RAYON - MASSIF - 1.1], [0, 0.006, (RAYON + MASSIF - 0.7) / 2], { c: TEINTE[e.id], b: 0 }); g.pop(); } g.torus(M.plastic, 2 * MASSIF + 0.75, 0.02, [0, 0.004, 0], { c: ENCRE, t: 64 }); // lignes de couleur, comme dans le couloir
  // massif central
  g.surf(M.gloss, (u, v) => { const a = u * 6.2832, [r, y] = [[MASSIF, 0], [MASSIF, 0.46], [MASSIF - 0.36, 0.46], [MASSIF - 0.36, 0.3]][Math.round(v * 3)]; return [Math.cos(a) * r, y, Math.sin(a) * r]; }, 64, 3, [0, 0, 0], { c: '#e4e0d6', double: true }); g.cyl(M.rubber, 2 * MASSIF - 0.7, 0.04, [0, 0.32, 0], { c: '#3a2d22', t: 48 });
  for (let i = 0; i < (low ? 70 : 150); i++) { const a = R() * 7, r = (MASSIF - 0.55) * Math.sqrt(R()), d = 0.16 + R() * 0.2; g.sphere(M.feuille, [d, d * 0.9, d], [Math.cos(a) * r, 0.36 + R() * 0.1, Math.sin(a) * r], { c: ['#4d7f41', '#5d8f4a', '#3f6f3a'][i % 3], t: 3 }); if (i % 2) g.sphere(M.feuille, 0.09 + R() * 0.05, [Math.cos(a) * r, 0.5 + R() * 0.1, Math.sin(a) * r], { c: ['#f2b705', '#ffffff', '#d2553a', '#8a78d6'][(i >> 1) % 4], t: 3 }); }
  for (const [x, z] of BANCS) banc(g, x, z, 1.9);
  for (const [x, z] of REVERBERES) { g.cyl(M.paint, 0.2, 0.3, [x, 0.15, z], { c: ENCRE }); g.cyl(M.paint, 0.1, 4.1, [x, 2.05, z], { c: ENCRE, dt: 0.07 }); const s = -Math.sign(x); g.box(M.paint, [1, 0.07, 0.16], [x + s * 0.45, 4.1, z], { c: ENCRE }); g.box(M.led, [0.6, 0.012, 0.11], [x + s * 0.6, 4.06, z], { b: 0 }); }
  // haies : le bord de la place
  const haie = (x, z, l, r) => { g.push([x, 0, z], [0, r, 0]); g.box(M.feuille, [l, 1, 0.7], [0, 0.5, 0], { c: '#456f3b', b: 0.1 }); const n = Math.round(l * (low ? 3 : 7)); for (let i = 0; i < n; i++) { const d = 0.26 + R() * 0.22; g.sphere(M.feuille, [d, d * 0.8, d], [(R() - 0.5) * l, 0.35 + R() * 0.72, (R() - 0.5) * 0.7], { c: ['#4d7f41', '#5d8f4a', '#3f6f3a'][i % 3], t: 3 }); } g.pop(); };
  for (const s of [-1, 1]) { haie(s * 10.2, -17.7, 15.6, 0); haie(s * 18.1, -7.2, 20.5, H); } for (const t of [-0.5, 0.5]) { const a = t * (ENTREES[1].t - ENTREES[0].t), d = RAYON + 1.6; haie(Math.sin(a) * d, Math.cos(a) * d, 1.5, a); }
  for (const [x, z, k] of [[-13.4, -13.6, 1.3], [13.6, -13.2, 1.2], [-15.6, -3.2, 1.15], [15.4, -3.8, 1.3], [-22, -12, 1.7], [23, -9, 1.8], [-25, 4, 1.6], [25.5, 5, 1.7], [0.4, 27, 2], [-13, 25, 2.1], [13.6, 26, 2], [-24, 21, 2.2], [25, 20, 2.2], [-8, -25, 1.8], [8.5, -26, 1.9]]) arbre(g, R, x, z, k);
  return { voute, sol: g };
}

/** o : { depart : bâtiment d'où l'on revient, choisir(id), survol(id ou null), dire(texte), bloque() } */
export async function ouvrir(o) {
  let mort = false; enPartant(() => { mort = true; }); const canvas = document.getElementById('c'), low = HEADSET || matchMedia('(pointer:coarse)').matches, audio = new Audio(), souffle = () => new Promise((r) => setTimeout(r, 15));
  const engine = new Engine(canvas, true, { stencil: false, powerPreference: 'high-performance', audioEngine: false, loseContextOnDispose: true }, false); if (engine.webGLVersion < 2) { engine.dispose(); throw new Error('Ce navigateur ne prend pas en charge WebGL 2.'); }
  const scene = new Scene(engine); enPartant(() => { engine.stopRenderLoop(); audio.close(); scene.dispose(); engine.dispose(); }); const nette = () => { engine.setHardwareScalingLevel(1 / Math.min(devicePixelRatio || 1, low ? 1.25 : 2)); engine.resize(); }; nette(); scene.clearColor = new Color4(0.75, 0.85, 0.92, 1); scene.skipPointerMovePicking = true;
  const ip = scene.imageProcessingConfiguration; ip.toneMappingEnabled = true; ip.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES; ip.exposure = 1.05; ip.contrast = 1.15;
  const cam = new ArcRotateCamera('cam', -H, 1.5, 0.01, new Vector3(0, 1.65, -14), scene); Object.assign(cam, { minZ: 0.05, maxZ: 220, fov: 0.95, lowerRadiusLimit: 0.01, inertia: 0.82, angularSensibilityX: 620, angularSensibilityY: 620 }); cam.attachControl(true); for (const k of ['ArcRotateCameraKeyboardMoveInput', 'ArcRotateCameraMouseWheelInput']) cam.inputs.removeByType(k);
  const large = () => { cam.fov = innerWidth < innerHeight ? 1.2 : 0.95; }; large();
  initMaterials(scene); await souffle(); if (mort) return null; const R = rng(8);
  M.vitre = pbr('vitre', { c: '#0e1a20', r: 0.03, alpha: 0.12 }); M.baie = pbr('baie', { c: '#22343f', r: 0.06, m: 0.35 }); M.enduit = pbr('enduit', { c: '#f1ede4', r: 0.9 }); M.feu = pbr('feu', { c: '#000000', em: '#ff3b20', noShadow: true }); M.feu.emissiveIntensity = 3; M.voyant = pbr('voyant', { c: '#000000', em: '#38e08a', noShadow: true }); M.voyant.emissiveIntensity = 2.2;
  M.brique = pbr('brique', { r: 0.9, tex: canvasTex('briqueT', 512, 512, (c, w) => { c.fillStyle = '#c9b8a6'; c.fillRect(0, 0, w, w); const n = 14, k = w / n; for (let j = 0; j < n; j++) for (let i = -1; i < 5; i++) { c.fillStyle = ['#a4523a', '#b05c41', '#97482f', '#ab5a45', '#8f4530'][Math.floor(R() * 5)]; c.fillRect(i * (w / 4) + (j % 2) * (w / 8) + 2.5, j * k + 2.5, w / 4 - 5, k - 5); } }, { scale: [1, 1] }) });
  M.bardage = pbr('bardage', { r: 0.45, m: 0.35, tex: canvasTex('bardageT', 256, 64, (c, w, h) => { for (let i = 0; i < 4; i++) { const q = c.createLinearGradient((i * w) / 4, 0, ((i + 1) * w) / 4, 0); for (const [a, b] of [[0, '#3d474e'], [0.55, '#46515a'], [0.62, '#242b30'], [0.9, '#2b3338'], [1, '#3d474e']]) q.addColorStop(a, b); c.fillStyle = q; c.fillRect((i * w) / 4, 0, w / 4 + 1, h); } }, { scale: [1, 1] }) });
  M.gravier = pbr('gravier', { c: '#a9a7a0', r: 1 }); M.pave = pbr('pave', { r: 0.85, tex: canvasTex('paveT', 1024, 1024, (c, w) => { c.fillStyle = '#a7a196'; c.fillRect(0, 0, w, w); const n = 8, k = w / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = 196 + R() * 26; c.fillStyle = `rgb(${v},${v - 5},${v - 15})`; c.fillRect(i * k + 2, j * k + 2, k - 4, k - 4); } for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${R() < 0.5 ? '90,84,74' : '255,255,250'},.10)`; c.fillRect(R() * w, R() * w, 2 + R() * 3, 2 + R() * 3); } }, { scale: [0.25, 0.25] }) });
  const monde = new TransformNode('monde', scene), { voute, sol } = place(scene, monde, low), fixes = sol.build('place', monde, scene, null), portes = [], corps = {}; await souffle(); if (mort) return null;
  for (const e of ENTREES) { const g = new Geo(); g.push([e.x, 0, e.z], [0, Math.atan2(-e.n[0], -e.n[1]), 0]); BATIR[e.id](g, scene, e); corps[e.id] = g.build('bat_' + e.id, monde, scene, { kind: 'porte', id: e.id }); portes.push(battant(scene, monde, e, TEINTE[e.id])); await souffle(); if (mort) return null; }
  const pierres = [...fixes, ...Object.values(corps).flat()]; for (const m of pierres) m.freezeWorldMatrix(); for (const m of [voute, ...pierres]) m.alwaysSelectAsActiveMesh = false;
  const hemi = new HemisphericLight('hemi', new Vector3(0.1, 1, -0.2), scene); hemi.intensity = 0.25; hemi.groundColor = new Color3(0.42, 0.42, 0.36); hemi.specular = Color3.Black(); const soleil = new DirectionalLight('soleil', new Vector3(0.22, -1, 0.8), scene); soleil.position.set(-11, 50, -40); soleil.intensity = 4.3; soleil.diffuse = new Color3(1, 0.95, 0.85);
  const sh = new ShadowGenerator(low ? 2048 : 4096, soleil); sh.usePercentageCloserFiltering = true; sh.bias = 0.00015; sh.normalBias = 0.015; sh.darkness = 0.05; for (const m of pierres) if (m.castShadow && !['herbe', 'pave'].includes(m.material.name)) sh.addShadowCaster(m, false); sh.getShadowMap().refreshRate = 0; // rien ne bouge : une seule fois

  // ------------------------------------------------ marche, portes, souris
  setPlan(PLAN); const occupe = () => !!passage.en || o.bloque(), walk = new Walk(cam, { onChange: () => {}, blocked: () => occupe(), still: () => false }); let vise = null; const passage = new Passage({ cam, walk, portes, bat: { aller: (id) => o.choisir(id) }, audio, dire: (t) => o.dire(t), modal: () => o.bloque() });
  walk.placer(arrivee(o.depart)); cam.upperBetaLimit = 2.2;
  const vers = () => { const r = scene.pick(scene.pointerX, scene.pointerY, (m) => m.isPickable && !!m.metadata); return r?.hit ? r.pickedMesh.metadata.id : null; };
  const eclaire = (id) => { canvas.style.cursor = id ? 'pointer' : 'default'; if (id === vise) return; for (const [k, v] of [[vise, false], [id, true]]) for (const m of corps[k] || []) { m.renderOverlay = v; m.overlayColor = Color3.White(); m.overlayAlpha = 0.09; } vise = id; o.survol(id); };
  let x = 0, y = 0, bouge = false; scene.onPointerObservable.add((e) => {
    if (e.type === PointerEventTypes.POINTERDOWN) { audio.init(); walk.aim = null; x = scene.pointerX; y = scene.pointerY; document.activeElement?.blur?.(); }
    else if (e.type === PointerEventTypes.POINTERMOVE) bouge = e.event.pointerType !== 'touch';
    else if (e.type === PointerEventTypes.POINTERUP && Math.hypot(scene.pointerX - x, scene.pointerY - y) < 10 && !passage.en) { const id = vers(); if (!id) return; if (walk.auto && id === but) return o.choisir(id); but = id; passage.franchir(id); eclaire(id); } // un second clic : tout de suite à l'intérieur
  }); let but = null; canvas.addEventListener('pointerleave', () => eclaire(null));
  addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'e' && !occupe() && passage.pres) passage.franchir(passage.pres.id); });
  scene.onBeforeRenderObservable.add(() => { const dt = Math.min(0.05, engine.getDeltaTime() / 1000); walk.allure = walk.auto ? 2.3 : 1.5; if (!walk.auto) but = null; passage.tick(dt); walk.update(dt); if (bouge) { bouge = false; eclaire(vers()); } });

  const sonde = new ReflectionProbe('env', low ? 128 : 256, scene, true, true, true); sonde.renderList.push(voute, ...pierres); sonde.position = new Vector3(0, 3, -2);
  addEventListener('resize', () => { large(); walk.fov = cam.fov; nette(); }); const ro = new ResizeObserver(nette); ro.observe(canvas); enPartant(() => ro.disconnect()); engine.runRenderLoop(() => scene.render()); await Promise.race([scene.whenReadyAsync(), new Promise((r) => setTimeout(r, 6000))]); if (mort) return null; sh.getShadowMap().resetRefreshCounter(); /* toutes les formes sont prêtes : l'ombre se calcule maintenant */ await reflets(scene, sonde, 0.5); if (mort) return null;
  Object.assign(window, { __scene: scene, __cam: cam, __walk: walk, __engine: engine }); return { eclaire, passage, walk };
}
