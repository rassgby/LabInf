// Salle de TP : murs, plafonniers, établi, écran, panneau d'outils, tableau.
import { TransformNode, SpotLight, DirectionalLight, HemisphericLight, Vector3, ShadowGenerator, ReflectionProbe, HDRFiltering, Constants, Color3, CubeMapToSphericalPolynomialTools, SphericalPolynomial } from './babylon.js';
import { Geo, rng } from './geo.js';
import { M, pbr, label, canvasTex, normalTex, txt } from './materials.js';
import { battant, mur, trou } from './porte.js';
import { SORTIE } from './batiment.js';
import { TABLES, SALLE, ETAGERES } from './tables.js';

const H = Math.PI / 2;
export const BENCH = 0.9, WZ = 0.6;

export function bench(g, x, z, w, d, extras = true) {
  g.push([x, 0, z]);
  g.box(M.wood, [w, 0.032, d], [0, BENCH - 0.016, 0], { b: 0.002 }); g.box(M.plastic, [w + 0.004, 0.026, 0.004], [0, BENCH - 0.016, -d / 2 - 0.001], { c: '#2a2d30' });
  for (const s of [-1, 1]) for (const k of [-1, 1]) { g.box(M.paint, [0.05, BENCH - 0.032, 0.05], [s * (w / 2 - 0.08), (BENCH - 0.032) / 2, k * (d / 2 - 0.08)], { c: '#4a5157', b: 0.004 }); g.cyl(M.rubber, 0.055, 0.012, [s * (w / 2 - 0.08), 0.006, k * (d / 2 - 0.08)], { c: '#111' }); }
  for (const k of [-1, 1]) g.box(M.paint, [w - 0.2, 0.06, 0.03], [0, BENCH - 0.065, k * (d / 2 - 0.08)], { c: '#4a5157', b: 0.003 });
  for (const s of [-1, 1]) g.box(M.paint, [0.03, 0.05, d - 0.2], [s * (w / 2 - 0.08), 0.16, 0], { c: '#4a5157', b: 0.003 });
  if (extras) { g.box(M.paint, [0.42, 0.5, 0.6], [w / 2 - 0.36, 0.6, 0.02], { c: '#59626a', b: 0.004 }); for (let i = 0; i < 3; i++) { g.box(M.paint, [0.4, 0.15, 0.012], [w / 2 - 0.36, 0.44 + i * 0.16, -0.285], { c: '#6a747c', b: 0.003 }); g.box(M.metal, [0.12, 0.012, 0.018], [w / 2 - 0.36, 0.48 + i * 0.16, -0.3], { c: '#c9ced2' }); } }
  g.pop();
}
export function monitor(g, x, y, z, ry = 0) {
  g.push([x, y, z], [0, ry, 0]);
  g.box(M.plastic, [0.556, 0.325, 0.016], [0, 0.31, 0.02], { c: '#131518', b: 0.003 }); g.box(M.plastic, [0.36, 0.2, 0.03], [0, 0.29, 0.04], { c: '#131518', b: 0.008 });
  g.box(M.plastic, [0.556, 0.018, 0.018], [0, 0.156, 0.018], { c: '#1d2023', b: 0.002 });
  g.box(M.metal, [0.05, 0.24, 0.02], [0, 0.13, 0.065], { c: '#8c9399', b: 0.004 }); g.box(M.metal, [0.24, 0.01, 0.18], [0, 0.005, 0.045], { c: '#8c9399', b: 0.004 });
  g.pop();
}

/** Une table et son équipement, autour de son milieu. La cloison du fond porte les prises et l'écran mural */
function table(g) {
  bench(g, 0, 0, 2.6, 1.0);
  const matG = [0.305, -0.185]; g.box(M.rubber, [0.96, 0.0025, 0.58], [matG[0], BENCH + 0.0012, matG[1]], { c: '#1d3a4f', b: 0.0008 }); g.quad(M.mat, [0.957, 0.577], [matG[0], BENCH + 0.0027, matG[1]]);
  // cordon de terre du tapis
  g.cyl(M.chrome, 0.014, 0.004, [-0.155, BENCH + 0.004, 0.085], { c: '#d5dadd' });
  // écran principal (la dalle est à part : allumée ou éteinte), clavier, souris
  monitor(g, 0.35, BENCH, 0.36);
  const kb = [0.33, 0.185]; g.box(M.plastic, [0.4, 0.012, 0.122], [kb[0], BENCH + 0.009, kb[1]], { c: '#17191c', b: 0.004, r: [-0.05, 0, 0] });
  for (let j = 0; j < 5; j++) { const n = 15; for (let i = 0; i < n; i++) { if (j === 0 && i > 3 && i < 10) continue; g.box(M.plastic, [0.0175, 0.0065, 0.0175], [kb[0] - 0.176 + i * 0.0251, BENCH + 0.0175 + j * 0.0011, kb[1] - 0.044 + j * 0.0215], { c: j === 4 && i === 0 ? '#c4532d' : '#2a2e32', b: 0.0024, r: [-0.05, 0, 0] }); } } g.box(M.plastic, [0.142, 0.0065, 0.0175], [kb[0] - 0.013, BENCH + 0.0175, kb[1] - 0.044], { c: '#2a2e32', b: 0.0024 });
  g.sphere(M.plastic, [0.062, 0.04, 0.108], [0.62, BENCH + 0.012, 0.185], { c: '#1d2023', t: 14 }); g.cyl(M.rubber, 0.012, 0.006, [0.62, BENCH + 0.031, 0.21], { ax: 'x', c: '#4a4f55' });
  // coupelle aimantée
  g.surf(M.metal, (u, v) => { const r = [0, 0.036, 0.046, 0.05][Math.round(v * 3)], y = [0.002, 0.002, 0.014, 0.0145][Math.round(v * 3)], a = u * 2 * Math.PI; return [Math.cos(a) * r, y, Math.sin(a) * r]; }, 40, 3, [0.63, BENCH + 0.0028, -0.115], { c: '#d9dde0', double: true }); g.cyl(M.rubber, 0.06, 0.003, [0.63, BENCH + 0.0035, -0.115], { c: '#1b1c1d', t: 32 });
  // tabouret, rangé sous le plateau
  const [x, z] = [-0.35, -0.3]; g.cyl(M.rubber, 0.34, 0.05, [x, 0.66, z], { c: '#23272b', t: 24 }); g.cyl(M.metal, 0.05, 0.4, [x, 0.44, z], { c: '#b9bfc4', t: 12 }); g.torus(M.chrome, 0.38, 0.02, [x, 0.3, z], { c: '#c9ced2', t: 20 }); for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; g.box(M.metal, [0.28, 0.025, 0.035], [x + Math.cos(a) * 0.14, 0.09, z - Math.sin(a) * 0.14], { c: '#8c9399', r: [0, a, 0] }); g.sphere(M.rubber, 0.05, [x + Math.cos(a) * 0.27, 0.027, z - Math.sin(a) * 0.27], { c: '#111', t: 4 }); }
}
/** Ce qui se dresse derrière l'établi : cloison, prises, portique de l'écran mural */
function dos(g) {
  g.box(M.paint, [2.6, 0.4, 0.03], [0, 1.04, WZ + 0.016], { c: '#e9ebec', b: 0.003 }); g.box(M.anod, [2.6, 0.018, 0.036], [0, 1.249, WZ + 0.016], { c: '#a7adb2', b: 0.003 });
  // goulotte, prises
  g.box(M.plastic, [2.6, 0.11, 0.03], [0, 1.09, WZ - 0.015], { c: '#dedfdc', b: 0.004 }); for (const x of [-1.12, -1.0, -0.88, 0.0, 0.12, 0.9, 1.02]) { g.box(M.gloss, [0.082, 0.082, 0.006], [x, 1.09, WZ - 0.031], { c: '#f2f2f0', b: 0.003 }); if (x !== -1.12) { g.cyl(M.plastic, 0.041, 0.003, [x, 1.09, WZ - 0.0335], { ax: 'z', c: '#d4d5d2', t: 28 }); for (const s of [-1, 1]) g.cyl(M.plastic, 0.0055, 0.001, [x + s * 0.0095, 1.09, WZ - 0.0353], { ax: 'z', c: '#0c0d0e', t: 10 }); g.cyl(M.chrome, 0.0045, 0.012, [x, 1.101, WZ - 0.036], { ax: 'z', t: 10 }); } }
  for (const x of [-0.45, 0.45]) g.box(M.paint, [0.05, 2.12, 0.025], [0.83 + x, 1.06, WZ + 0.02], { c: '#4a5157', b: 0.003 });
  g.box(M.anod, [1.34, 0.8, 0.02], [0.83, 1.78, WZ - 0.007], { c: '#a7adb2', b: 0.004 }); // cadre de l'écran mural
}
/** bat : dans le bâtiment, la porte s'ouvre sur le couloir. modele et fond : maillages d'une table et de sa cloison, à répéter (copies.js) */
export function buildRoom(scene, q, bat) {
  const D = bat && SORTIE.architecture, P = SORTIE.architecture;
  const room = new TransformNode('room', scene), g = new Geo(), R = rng(77);
  const { x0: X0, x1: X1, z0: Z0, z1: Z1, h: HT } = SALLE, L = Z1 - Z0, W = X1 - X0, ZM = (Z0 + Z1) / 2;
  const wall = (w, h, pos, r) => g.quad(M.wall, [w, h], pos, { r });
  g.quad(M.floor, [W, L], [0, 0, ZM]); { const u = g.b.get(M.floor).uvs; for (let i = 0; i < u.length; i += 2) { u[i] *= W; u[i + 1] *= L; } }
  wall(W, HT, [0, HT / 2, Z1], [-H, 0, 0]); wall(W, HT, [0, HT / 2, Z0], [-H, Math.PI, 0]); if (D) mur(g, M.wall, 'est', X1, Z0, Z1, HT, [trou(D.z)]); else wall(L, HT, [X1, HT / 2, ZM], [-H, H, 0]);
  wall(L, HT, [X0, HT / 2, ZM], [-H, -H, 0]);
  g.quad(M.ceil, [W, L], [0, HT, ZM], { r: [Math.PI, 0, 0] });
  for (let x = X0 + 0.6; x < X1; x += 1.2) g.box(M.plastic, [0.012, 0.006, L], [x, HT - 0.003, ZM], { c: '#d5d5d2', b: 0 }); for (let z = Z1 - 0.6; z > Z0; z -= 1.2) g.box(M.plastic, [W, 0.006, 0.012], [0, HT - 0.003, z], { c: '#d5d5d2', b: 0 });
  const lamps = [...TABLES.map((t) => [t.x, t.z - 0.55]), ...TABLES.slice(0, 5).map((t) => [t.x, t.z - 1.95])];
  for (const [x, z] of lamps) { g.box(M.paint, [1.2, 0.03, 0.32], [x, HT - 0.02, z], { c: '#e6e6e4', b: 0.004 }); g.box(M.led, [1.14, 0.006, 0.26], [x, HT - 0.037, z], { b: 0 }); }
  for (const [w, x, z, r] of [[W, 0, Z1 - 0.007, 0], [W, 0, Z0 + 0.007, 0], ...(D ? [[D.z - 0.5 - Z0, X1 - 0.007, (Z0 + D.z - 0.5) / 2, H], [Z1 - D.z - 0.5, X1 - 0.007, (Z1 + D.z + 0.5) / 2, H]] : [[L, X1 - 0.007, ZM, H]]), [L, X0 + 0.007, ZM, H]]) g.box(M.plastic, [w, 0.09, 0.014], [x, 0.045, z], { c: '#51585e', b: 0.003, r: [0, r, 0] });
  // mur du fond : bandeau, panneaux d'outils et affiches dans l'axe des allées
  g.push([0, 0, Z1 - WZ]); g.box(M.paint, [W, 0.5, 0.02], [0, 2.86, WZ - 0.012], { c: '#1c5ca6', b: 0.002 }); g.quad(M.bandeau, [5.6, 0.44], [0, 2.86, WZ - 0.023], { r: [-H, 0, 0] });
  for (const X of [-1.23, 5.8]) { g.push([X, 0, 0]);
  g.box(M.peg, [1.26, 0.66, 0.012], [-0.67, 1.55, WZ - 0.012], { c: '#ffffff', b: 0.002 });
  const TZ = WZ - 0.035;
  const drv = (x, y, c, l) => { g.cyl(M.gloss, 0.024, 0.085, [x, y, TZ], { c, dt: 0.02, t: 8 }); g.cyl(M.rubber, 0.019, 0.018, [x, y - 0.05, TZ], { c: '#1a1c1e', t: 12 }); g.cyl(M.chrome, 0.0055, l, [x, y - 0.058 - l / 2, TZ], {}); g.box(M.metal, [0.03, 0.004, 0.03], [x, y - 0.044, TZ + 0.008], { c: '#a9afb4' }); };
  [['#c4532d', 0.12], ['#c4532d', 0.09], ['#2467a6', 0.12], ['#2467a6', 0.08], ['#d9a514', 0.07], ['#d9a514', 0.06]].forEach(([c, l], i) => drv(-1.22 + i * 0.055, 1.76, c, l));
  const plier = (x, y, c) => { for (const s of [-1, 1]) { g.tube(M.gloss, [[x, y, TZ], [x + s * 0.02, y - 0.04, TZ], [x + s * 0.026, y - 0.09, TZ], [x + s * 0.017, y - 0.13, TZ]], 0.0065, { c }); g.box(M.metal, [0.009, 0.05, 0.008], [x + s * 0.0055, y + 0.026, TZ], { c: '#8a9197', r: [0, 0, s * 0.08] }); } g.cyl(M.metal, 0.02, 0.012, [x, y, TZ], { ax: 'z', c: '#8a9197' }); };
  plier(-0.8, 1.74, '#b8322a'); plier(-0.7, 1.74, '#2467a6'); plier(-0.6, 1.74, '#1f8a55');
  g.box(M.plastic, [0.085, 0.16, 0.035], [-0.44, 1.72, TZ], { c: '#d9a514', b: 0.008 }); g.quad(M.dmm, [0.07, 0.135], [-0.44, 1.72, TZ - 0.018], { r: [-H, 0, 0] });
  g.torus(M.rubber, 0.15, 0.012, [-0.24, 1.72, TZ], { ax: 'z', c: '#2467a6' }); g.torus(M.rubber, 0.13, 0.012, [-0.24, 1.725, TZ - 0.012], { ax: 'z', c: '#b8322a' });
  for (let i = 0; i < 7; i++) { const x = -1.2 + i * 0.165; g.box(M.plastic, [0.15, 0.075, 0.11], [x + 0.03, 1.29, WZ - 0.075], { c: ['#2467a6', '#c4532d', '#d9a514'][i % 3], b: 0.004 }); g.box(M.plastic, [0.138, 0.004, 0.098], [x + 0.03, 1.327, WZ - 0.075], { c: '#1a1c1e', b: 0 }); }
  g.pop(); }
  for (const X of [1.55, -5.46]) { g.quad(M.poster1, [0.5, 0.7], [X, 1.7, WZ - 0.004], { r: [-H, 0, 0] }); g.quad(M.poster2, [0.5, 0.7], [X + 0.67, 1.7, WZ - 0.004], { r: [-H, 0, 0] }); } g.pop();
  // tableau blanc, au sud
  g.push([0, 0, Z0], [0, Math.PI, 0]); g.box(M.anod, [3.7, 1.3, 0.02], [0, 1.55, -0.012], { c: '#a7adb2', b: 0.004 }); g.quad(M.gloss, [3.62, 1.22], [0, 1.55, -0.0235], { r: [-H, 0, 0], c: '#f7f8f8' }); g.box(M.anod, [3.4, 0.02, 0.09], [0, 0.89, -0.05], { c: '#a7adb2', b: 0.003 }); for (const [x, c] of [[-0.3, '#1c5ca6'], [-0.12, '#b3201a'], [0.06, '#1d2428']]) g.cyl(M.plastic, 0.016, 0.13, [x, 0.908, -0.05], { ax: 'x', c, t: 10 }); g.pop();
  // étagères de stock, le long des murs
  for (const [X, Z] of ETAGERES) { g.push([X, 0, Z], [0, H, 0]); for (let j = 0; j < 5; j++) { g.box(M.metal, [1.6, 0.03, 0.45], [0, 0.12 + j * 0.5, 0], { c: '#aeb4b9' }); if (j < 4) for (let i = 0; i < 4; i++) { if (R() < 0.12) continue; const w = 0.24 + R() * 0.12, h = 0.2 + R() * 0.2; g.box(M.plastic, [w, h, 0.34], [-0.58 + i * 0.39, 0.136 + j * 0.5 + h / 2, (R() - 0.5) * 0.05], { c: ['#b08a5b', '#a9835a', '#c19a6b', '#3b4046', '#e3e4e2'][Math.floor(R() * 5)], b: 0.003 }); } } for (const x of [-0.79, 0.79]) for (const z of [-0.21, 0.21]) g.box(M.metal, [0.035, 2.2, 0.035], [x, 1.1, z], { c: '#8c9399' }); g.pop(); }
  // porte
  const portes = D ? [battant(scene, room, D)] : []; if (!D) { g.box(M.gloss, [0.05, 2.08, 0.98], [X1 - 0.02, 1.04, P.z], { c: '#7d8f9a' }); g.box(M.gloss, [0.03, 2.03, 0.88], [X1 - 0.045, 1.015, P.z], { c: '#c8d0d3' }); g.cyl(M.chrome, 0.02, 0.13, [X1 - 0.09, 1.02, P.z + 0.35], { ax: 'z' }); }
  const meshes = g.build('room', room, scene, null), t = new Geo(), u = new Geo(); table(t); dos(u); const modele = t.build('table', room, scene, null), fond = u.build('dos', room, scene, null);
  // écran du poste (dalle séparée) : celui de la table où l'on travaille, il ne suit pas la salle
  const sg = new Geo(); sg.quad(M.screen, [0.5325, 0.2995], [0.35, BENCH + 0.316, 0.3715], { r: [-H, 0, 0] }); const scr = sg.build('screen', null, scene, { kind: 'screen' })[0]; scr.receiveShadows = false; scr.freezeWorldMatrix();
  return { room, meshes: [...meshes, ...modele, ...fond], modele, fond, portes };
}

export function roomMaterials() {
  M.peg = pbr('peg', { c: '#d8cbb2', r: 0.7, bump: normalTex('pegN', 128, 128, (c, w) => { c.fillStyle = '#c0c0c0'; c.fillRect(0, 0, w, w); c.fillStyle = '#000'; c.beginPath(); c.arc(64, 64, 15, 0, 7); c.fill(); }, 3, { scale: [40, 40] }), tex: canvasTex('pegT', 128, 128, (c, w) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, w); c.fillStyle = '#2b251d'; c.beginPath(); c.arc(64, 64, 14, 0, 7); c.fill(); }, { scale: [40, 40] }) });
  M.bandeau = label('bandeau', 2560, 200, (c, w, h) => { c.fillStyle = '#1c5ca6'; c.fillRect(0, 0, w, h); txt(c, 'Architecture des ordinateurs', w / 2, h / 2 + 4, 118, { a: 'center', w: 700 }); });
  M.offScreen = pbr('offScreen', { c: '#07080a', r: 0.18 });
  M.dmm = label('dmm', 280, 540, (c, w, h) => { c.fillStyle = '#23272b'; c.fillRect(0, 0, w, h); c.fillStyle = '#a9b8a1'; c.fillRect(30, 30, w - 60, 120); txt(c, '12.04', w - 45, 92, 84, { a: 'right', c: '#1d261a', f: 'monospace' }); c.fillStyle = '#0d0f10'; c.beginPath(); c.arc(w / 2, 320, 92, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 9; c.beginPath(); c.moveTo(w / 2, 320); c.lineTo(w / 2 + 52, 262); c.stroke(); ['#b8322a', '#111', '#e8e8e8'].forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.arc(65 + i * 75, 480, 22, 0, 7); c.fill(); }); });
  const P = (n, title, col, rows) => label(n, 1000, 1400, (c, w, h) => { c.fillStyle = '#f4f3ee'; c.fillRect(0, 0, w, h); c.fillStyle = col; c.fillRect(0, 0, w, 250); txt(c, title[0], 60, 95, 78, { w: 800 }); txt(c, title[1], 60, 180, 58, { w: 500 }); rows.forEach((r, i) => { const y = 350 + i * 168; c.fillStyle = col; c.fillRect(60, y - 48, 96, 96); txt(c, String(i + 1), 108, y + 3, 60, { a: 'center', w: 800 }); txt(c, r[0], 190, y - 20, 44, { c: '#1a1d20', w: 700 }); txt(c, r[1], 190, y + 32, 34, { c: '#4a5056', w: 500 }); }); });
  M.poster1 = P('p1', ['Avant d’ouvrir', 'Les réflexes de sécurité'], '#b5442a', [['Éteindre le PC', 'Arrêt complet, pas de veille'], ['Interrupteur sur O', 'À l’arrière de l’alimentation'], ['Débrancher le secteur', 'Puis appuyer 5 s sur Marche'], ['Bracelet antistatique', 'Relié à la terre'], ['Tenir par les bords', 'Jamais par les contacts'], ['Ranger les vis', 'Une coupelle, un compartiment']]);
  M.poster2 = P('p2', ['Codes sonores', 'Diagnostic au démarrage'], '#1f5c86', [['1 bip court', 'Tout va bien'], ['3 bips longs', 'Mémoire vive absente ou HS'], ['1 long + 2 courts', 'Carte graphique'], ['Aucun bip, voyant CPU', 'Processeur ou câble 8 broches'], ['Rien du tout', 'Secteur, alimentation, ATX, façade'], ['Coupure rapide', 'Surchauffe : ventirad ou pâte']]);
}

export async function lighting(scene, room, hiQ, at = {}) {
  const hemi = new HemisphericLight('hemi', new Vector3(0.1, 1, -0.2), scene); hemi.intensity = 0.35; hemi.groundColor = new Color3(0.35, 0.33, 0.3);
  // at.large : grande salle, éclairée partout pareil par ses rangées de plafonniers (largeur couverte par les ombres, en mètres)
  const key = at.large ? new DirectionalLight('key', new Vector3(...at.dir), scene) : new SpotLight('key', new Vector3(...(at.key || [-0.35, 2.92, -0.6])), new Vector3(...(at.dir || [0.1, -1, 0.22])), 1.75, 1.2, scene); key.diffuse = new Color3(1, 0.975, 0.94);
  if (at.large) { const d = key.direction.normalize(); key.position = new Vector3(...at.key).subtract(d.scale(6)); key.intensity = 2.3 * (at.gain || 1); key.shadowFrustumSize = at.large; key.shadowMinZ = 1; key.shadowMaxZ = 14; } else { key.intensity = 26 * (at.gain || 1); key.shadowMinZ = 0.8; key.shadowMaxZ = 4; }
  const fill = new SpotLight('fill', new Vector3(...(at.fill || [1.3, 2.9, -1.5])), new Vector3(-0.35, -1, 0.5), 2.2, 1, scene); fill.intensity = 11; fill.diffuse = new Color3(0.94, 0.97, 1);
  const sh = new ShadowGenerator(hiQ ? 4096 : 2048, key); sh.usePercentageCloserFiltering = true; sh.filteringQuality = hiQ ? ShadowGenerator.QUALITY_HIGH : ShadowGenerator.QUALITY_LOW; sh.bias = 0.0006; sh.normalBias = 0.004; sh.darkness = 0.12; sh.transparencyShadow = false;
  // réflexions : la salle elle-même est capturée puis pré-filtrée
  const probe = new ReflectionProbe('env', hiQ ? 512 : 256, scene, true, true, true); probe.renderList.push(...room.meshes); probe.position = new Vector3(...(at.probe || [0, 1.45, -0.5])); 
  return { hemi, key, fill, sh, probe, async bakeEnv() { this.sp = await reflets(scene, probe); } };
}
/** Capture ce qui entoure la sonde, puis s'en sert pour les reflets et la lumière ambiante */
export async function reflets(scene, probe, force = 1.3) {
  // on s'arrête dès que tous les matériaux de la salle sont prêts à être capturés (41 images au plus)
  await new Promise((r) => { let n = 0, last = performance.now(); const o = scene.onAfterRenderObservable.add(() => { last = performance.now(); probe.cubeTexture.render(); if (++n > 40 || (n > 2 && probe.cubeTexture.isReadyForRendering())) { scene.onAfterRenderObservable.remove(o); clearInterval(iv); r(); } });
    const iv = setInterval(() => { if (scene.isDisposed) { clearInterval(iv); r(); } else if (performance.now() - last > 250) { last = performance.now(); for (let i = 0; i < 12 && n <= 40; i++) scene.render(); } }, 300); }); // onglet en arrière-plan : le navigateur suspend le rendu
  if (scene.isDisposed) return null; // lieu quitté entre-temps
  probe.cubeTexture._shouldRender = () => false; // capture unique : sinon la salle se refléterait dans sa propre texture
  let sp = null; try { sp = await CubeMapToSphericalPolynomialTools.ConvertCubeMapTextureToSphericalPolynomial(probe.cubeTexture); } catch (e) { console.warn(e); }
  try { const f = new HDRFiltering(scene.getEngine(), { hdrScale: 1 }); f.quality = Constants.TEXTURE_FILTERING_QUALITY_OFFLINE; await f.prefilter(probe.cubeTexture); } catch (e) { console.warn('Pré-filtrage indisponible', e); }
  if (!sp || !(sp.yy.x + sp.zz.x > 0.02)) { sp = new SphericalPolynomial(); for (const k of ['xx', 'yy', 'zz']) sp[k].set(0.5, 0.49, 0.47); sp.y.set(0.18, 0.18, 0.19); }
  probe.cubeTexture.sphericalPolynomial = sp; scene.environmentTexture = probe.cubeTexture; scene.environmentIntensity = force; return sp;
}
