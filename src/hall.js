// Hall d'accueil et couloir : l'entrée du bâtiment. Les trois salles s'ouvrent chacune derrière leur porte.
import { TransformNode, PointLight, HemisphericLight, Vector3, Color3 } from './babylon.js';
import { Stage, screen } from './stage.js';
import { Geo, rng } from './geo.js';
import { M, pbr, label, canvasTex, txt } from './materials.js';
import { monitor } from './room.js';
import { banc, ciel, verdure, arbre } from './jardin.js';
import { battant, mur, trou, sens, photo } from './porte.js';
import { SUBJECTS } from './subjects.js';
import { HALL, COULOIR, PORTES, PLAN, ENTREE, NOM, seuil, presents } from './batiment.js';

const H = Math.PI / 2, X = HALL.x, Z0 = HALL.z0, HH = HALL.h, CX = COULOIR.x, CZ = COULOIR.z1, CH = COULOIR.h, TEINTE = { architecture: '#1c5ca6', reseaux: '#b54715', bigdata: '#1b7349' }, ENCRE = '#1d2428';
/** Point du repère d'une porte vers le repère du bâtiment */
const monde = (p, x, y, z) => { const r = sens(p), c = Math.cos(r), s = Math.sin(r); return [p.x + x * c + z * s, y, p.z - x * s + z * c]; };
const sol = (g, mat, w, h, x, z) => { g.quad(mat, [w, h], [x, 0, z]); const u = g.b.get(mat).uvs, n = u.length - 8; for (let i = n; i < u.length; i += 2) { u[i] *= w; u[i + 1] *= h; } };

function plante(g, x, z, h = 1.5, graine = 1) {
  const R = rng(graine); g.cyl(M.plastic, 0.32, 0.42, [x, 0.21, z], { dt: 0.4, c: '#e9e7e1', t: 28 }); g.cyl(M.rubber, 0.37, 0.02, [x, 0.41, z], { c: '#2a211a', t: 24 });
  for (let i = 0; i < 17; i++) { const a = i * 2.4 + R(), l = h * (0.45 + R() * 0.5), o = 0.16 + R() * 0.34, w = 0.05 + R() * 0.035, tw = R() * 0.5, c = ['#2f6b3a', '#3d7f45', '#275a32', '#4a8d4c'][i % 4]; g.surf(M.plastic, (u, v) => { const t = v, k = w * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)) * (u - 0.5) * 2, r = o * t * t + 0.03, b = a + tw * t; return [Math.cos(b) * r - Math.sin(b) * k, l * Math.sin(t * 1.75) / Math.sin(1.571) * (1 - 0.18 * t), Math.sin(b) * r + Math.cos(b) * k]; }, 2, 9, [x, 0.41, z], { c, double: true }); }
}
/** Vitrage : montants sombres, vitre légèrement teintée. Dans le plan z = 0 du repère courant */
function vitrage(g, w, h, y, n, tr = []) { const k = 0.055, c = { c: '#2a3136', b: 0.004 }; for (let i = 0; i <= n; i++) g.box(M.paint, [k, h, 0.09], [-w / 2 + (i * w) / n, y + h / 2, 0], c); for (const v of [0, ...tr, h]) g.box(M.paint, [w + k, k, 0.09], [0, y + v, 0], c); g.box(M.vitre, [w, h, 0.01], [0, y + h / 2, 0.01], { b: 0 }); }

function dehors(st) {
  const sc = st.scene, R = rng(12), s = ciel(sc, st.world, R), g = new Geo(); verdure(R); g.quad(M.herbe, [80, 80], [0, -0.06, 3]); g.box(M.paint, [5, 0.04, 16], [0, -0.045, Z0 - 8], { c: '#c9c5bb', b: 0 }); g.box(M.paint, [60, 0.04, 4], [0, -0.044, Z0 - 17], { c: '#8d9195', b: 0 });
  for (const [x, z, k] of [[-5.2, -13, 1], [5.4, -14.5, 1.15], [-9, -19, 1.3], [9.5, -11.5, 0.95], [8.4, 9.4, 1], [9.6, 13.2, 1.2], [7.2, 17.5, 0.9], [-2.6, 26, 1.1], [2.9, 28, 1.2]]) arbre(g, R, x, z, k);
  const jour = new HemisphericLight('jour', new Vector3(0.45, 1, -0.5), sc); jour.intensity = 1.7; jour.diffuse = new Color3(1, 0.97, 0.9); jour.groundColor = new Color3(0.42, 0.48, 0.5); jour.specular = Color3.Black();
  const ms = g.build('dehors', st.world, sc, null, { noCast: true }); jour.includedOnlyMeshes = ms; ms.forEach((m) => { m.receiveShadows = false; m.freezeWorldMatrix(); }); return [s, ...ms];
}

function build(st, g) {
  const sc = st.scene, out = []; M.vitre = pbr('vitre', { c: '#0e1a20', r: 0.03, alpha: 0.1 }); M.vitre.backFaceCulling = false; M.carreau = pbr('carreau', { r: 0.3, tex: canvasTex('carreauT', 1024, 1024, (c, w) => { const R = rng(31); c.fillStyle = '#b9b7b0'; c.fillRect(0, 0, w, w); for (let i = 0; i < 5200; i++) { c.fillStyle = ['#8e8d88', '#d8d6cf', '#a39a8c', '#77787a', '#c7b9a4'][i % 5]; c.globalAlpha = 0.75; c.beginPath(); c.ellipse(R() * w, R() * w, 1.5 + R() * 5, 1.5 + R() * 4, R() * 3, 0, 7); c.fill(); } c.globalAlpha = 1; c.strokeStyle = 'rgba(70,70,68,.55)'; c.lineWidth = 3; c.strokeRect(0, 0, w, w); }, { scale: [0.8, 0.8] }) });
  // ---------------------------------------------------------------- hall
  sol(g, M.carreau, 2 * X, -Z0, 0, Z0 / 2); g.quad(M.ceil, [2 * X, -Z0], [0, HH, Z0 / 2], { r: [Math.PI, 0, 0] });
  mur(g, M.wall, 'nord', 0, -X, X, HH, [[-CX, CX, 0, CH]]); mur(g, M.wall, 'est', X, Z0, 0, HH); mur(g, M.wall, 'ouest', -X, Z0, 0, HH); mur(g, M.wall, 'sud', Z0, -X, X, HH, [[-4.2, 4.2, 0, 3.3]]);
  g.push([0, 0, Z0]); g.push([-2.65, 0, 0]); vitrage(g, 3.1, 3.3, 0, 2, [2.3]); g.pop(); g.push([2.65, 0, 0]); vitrage(g, 3.1, 3.3, 0, 2, [2.3]); g.pop(); g.push([0, 2.3, 0]); vitrage(g, 2.2, 1, 0, 1); g.pop(); vitrage(g, 2.2, 2.3, 0, 2); for (const s of [-1, 1]) { g.cyl(M.chrome, 0.028, 0.9, [s * 0.09, 1.1, 0.09]); for (const y of [0.72, 1.48]) g.cyl(M.chrome, 0.018, 0.08, [s * 0.09, y, 0.055], { ax: 'z' }); } g.pop();
  g.box(M.rubber, [2.6, 0.012, 1.3], [0, 0.006, -7.15], { c: '#2c3135', b: 0.003 }); for (let i = 0; i < 24; i++) g.box(M.rubber, [2.5, 0.004, 0.018], [0, 0.0135, -7.75 + i * 0.052], { c: '#43494e', b: 0 });
  const plinthe = (q, w, x, z, r) => q.box(M.plastic, [w, 0.09, 0.014], [x, 0.045, z], { c: '#51585e', b: 0.003, r: [0, r, 0] }); plinthe(g, X - CX, -(X + CX) / 2, -0.007, 0); plinthe(g, X - CX, (X + CX) / 2, -0.007, 0); plinthe(g, -Z0, -X + 0.007, Z0 / 2, H); plinthe(g, -Z0, X - 0.007, Z0 / 2, H);
  for (const x of [-3.1, 0, 3.1]) { g.box(M.paint, [0.13, 0.05, 6.2], [x, HH - 0.025, -4], { c: ENCRE, b: 0.004 }); g.box(M.led, [0.085, 0.008, 6.1], [x, HH - 0.053, -4], { b: 0 }); }
  // passage vers le couloir : encadrement de bois
  for (const s of [-1, 1]) g.box(M.wood, [0.09, CH, 0.24], [s * (CX - 0.045), CH / 2, 0.02], { b: 0.004 }); g.box(M.wood, [2 * CX, 0.09, 0.24], [0, CH - 0.045, 0.02], { b: 0.004 });
  g.quad(label('sallesDe', 1536, 224, (c, w, h) => { c.fillStyle = ENCRE; c.fillRect(0, 0, w, h); txt(c, 'Salles de TP  01  02  03', w / 2, h / 2 + 4, 104, { a: 'center', w: 700 }); }), [2.6, 0.38], [0, 3.38, -0.012], { r: [-H, 0, 0] }); g.box(M.paint, [2.66, 0.44, 0.01], [0, 3.38, -0.004], { c: ENCRE, b: 0.002 });
  g.box(M.metal, [2 * CX - 0.18, 0.01, 0.07], [0, 0.002, 0], { c: '#aeb4b9', b: 0.002 }); // barre de seuil
  // accueil : banque, panneau de bois, suspensions
  g.box(M.wood, [3.2, 2.7, 0.03], [-3.25, 1.35, -0.02], { b: 0.003 }); for (let i = 1; i < 16; i++) g.box(M.paint, [0.008, 2.7, 0.006], [-4.85 + i * 0.2, 1.35, -0.037], { c: '#5d4227', b: 0 });
  g.quad(label('nomBat', 1536, 512, (c, w, h) => { c.clearRect(0, 0, w, h); txt(c, 'Bâtiment', w / 2, 150, 190, { a: 'center', w: 800 }); txt(c, 'des travaux pratiques', w / 2, 340, 128, { a: 'center', w: 600 }); }, { alpha: true }), [2.4, 0.8], [-3.25, 1.95, -0.046], { r: [-H, 0, 0] }); { const m = g.b.keys(); for (const k of m) if (k.name === 'nomBat') { k.transparencyMode = 2; k.useAlphaFromAlbedoTexture = true; k.emissiveTexture = k.albedoTexture; k.emissiveColor = Color3.White(); k.emissiveIntensity = 0.5; } }
  g.push([-3.1, 0, -2.35]); g.box(M.wood, [2.4, 1.02, 0.06], [0, 0.55, -0.32], { b: 0.004 }); g.box(M.paint, [2.36, 0.08, 0.6], [0, 0.04, 0], { c: ENCRE, b: 0.002 }); for (const s of [-1, 1]) g.box(M.paint, [0.05, 1.02, 0.66], [s * 1.175, 0.55, 0], { c: '#e9ebec', b: 0.004 }); g.box(M.gloss, [2.5, 0.04, 0.42], [0, 1.09, -0.2], { c: '#f4f4f1', b: 0.006 }); g.box(M.gloss, [2.3, 0.03, 0.62], [0, 0.74, 0.05], { c: '#f0f0ec', b: 0.004 }); g.box(M.led, [2.3, 0.012, 0.012], [0, 0.1, -0.345], { b: 0 }); g.push([0.4, 0.755, 0.05], [0, Math.PI, 0]); monitor(g, 0, 0, 0); g.pop(); g.box(M.plastic, [0.4, 0.014, 0.13], [0.4, 0.765, 0.27], { c: '#202327', b: 0.004 });
  g.quad(label('accueil', 768, 160, (c, w, h) => { c.fillStyle = ENCRE; c.fillRect(0, 0, w, h); txt(c, 'Accueil', w / 2, h / 2 + 4, 100, { a: 'center', w: 700 }); }), [0.82, 0.17], [0, 0.7, -0.352], { r: [-H, 0, 0] }); g.pop();
  for (const [x, d] of [[-3.7, 0.55], [-2.55, 0.8]]) { g.torus(M.paint, d, 0.045, [x, 2.95, -2.35], { c: ENCRE, t: 48 }); g.torus(M.led, d, 0.02, [x, 2.926, -2.35], { t: 48 }); for (let i = 0; i < 3; i++) { const a = i * 2.094; g.tube(M.paint, [[x + (Math.cos(a) * d) / 2, 2.95, -2.35 + (Math.sin(a) * d) / 2], [x, HH, -2.35]], 0.0025, { c: ENCRE, t: 5 }); } }
  banc(g, 4.54, -4.7, 2.3); plante(g, 4.4, -0.65, 1.7, 3); plante(g, -4.4, -7.3, 1.9, 5); plante(g, 4.4, -7.3, 1.8, 8);
  // plan du rez-de-chaussée, sur le mur de gauche
  g.push([-X + 0.004, 0, -4.7], [0, -H, 0]); g.box(M.anod, [2.5, 1.9, 0.02], [0, 1.7, -0.008], { c: '#9aa1a6', b: 0.004 }); g.quad(label('planRdc', 1600, 1200, planRdc), [2.42, 1.815], [0, 1.7, -0.02], { r: [-H, 0, 0] }); g.pop();
  // affiches au-dessus du banc
  g.push([X - 0.004, 0, -4.7], [0, H, 0]); PORTES.forEach((p, i) => { const x = (i - 1) * 0.92; g.box(M.paint, [0.8, 1.12, 0.03], [x, 1.75, -0.012], { c: ENCRE, b: 0.003 }); g.quad(photo(p.id, sc), [0.76, 0.57], [x, 1.99, -0.029], { r: [-H, 0, 0] }); g.quad(label('aff' + p.id, 760, 480, (c, w, h) => { c.fillStyle = TEINTE[p.id]; c.fillRect(0, 0, w, h); txt(c, p.num, 40, 90, 110, { w: 800 }); txt(c, SUBJECTS[p.id].short, 40, 205, 78, { w: 700 }); lignes(c, SUBJECTS[p.id].what, 40, 280, w - 80, 34, 42); }), [0.76, 0.48], [x, 1.455, -0.029], { r: [-H, 0, 0] }); }); g.pop();

  // ---------------------------------------------------------------- couloir
  const k = new Geo(), O = PORTES.filter((p) => p.x < 0), E = PORTES.filter((p) => p.x > 0), F = [8.2, 10.3, 12.4, 14.5, 16.6].map((z) => [z, z + 1.7, 0.85, 2.5]);
  sol(k, M.carreau, 2 * CX, CZ, 0, CZ / 2); k.quad(M.ceil, [2 * CX, CZ], [0, CH, CZ / 2], { r: [Math.PI, 0, 0] }); mur(k, M.wall, 'ouest', -CX, 0, CZ, CH, O.map((p) => trou(p.z))); mur(k, M.wall, 'est', CX, 0, CZ, CH, [...E.map((p) => trou(p.z)), ...F]); mur(k, M.wall, 'nord', CZ, -CX, CX, CH, [[-0.95, 0.95, 0, 2.5]]);
  for (const [a, b, y0, y1] of F) { k.push([CX + 0.06, 0, (a + b) / 2], [0, H, 0]); vitrage(k, b - a, y1 - y0, y0, 2); k.box(M.gloss, [b - a, 0.03, 0.2], [0, y0, -0.05], { c: '#f0f0ec', b: 0.004 }); for (const s of [-1, 1]) k.quad(M.wall, [0.12, y1 - y0], [(s * (b - a)) / 2, (y0 + y1) / 2, 0], { r: [-H, -s * H, 0] }); k.pop(); }
  k.push([0, 0, CZ + 0.05]); vitrage(k, 1.9, 2.5, 0, 2, [2.1]); k.box(M.metal, [1.5, 0.05, 0.05], [0, 1.02, -0.09], { c: '#b8322a', b: 0.01 }); k.pop(); k.quad(label('issue', 640, 200, (c, w, h) => { c.fillStyle = '#0e8a4d'; c.fillRect(0, 0, w, h); txt(c, 'Issue de secours', w / 2, h / 2 + 4, 68, { a: 'center', w: 700 }); }), [0.62, 0.19], [0, 2.68, CZ - 0.012], { r: [-H, 0, 0] });
  for (const s of [-1, 1]) { const L = (s < 0 ? O : E).map((p) => p.z).sort((a, b) => a - b); let u = 0; for (const z of [...L, CZ + 0.5]) { const b = Math.min(CZ, z - 0.5); if (b > u) plinthe(k, b - u, s * (CX - 0.007), (u + b) / 2, H); u = z + 0.5; } }
  for (let z = 1.2; z < CZ - 0.6; z += 2.1) { k.box(M.paint, [1.3, 0.03, 0.2], [0, CH - 0.015, z], { c: '#e6e6e4', b: 0.004 }); k.box(M.led, [1.24, 0.006, 0.14], [0, CH - 0.032, z], { b: 0 }); }
  // lignes de couleur au sol : une par salle, de l'entrée jusqu'à la porte
  const ligne = (p, x) => { const c = { c: TEINTE[p.id], b: 0 }, l = p.z + 6.3, s = Math.sign(p.x); g.box(M.plastic, [0.09, 0.008, 6.3], [x, 0.001, -3.15], c); k.box(M.plastic, [0.09, 0.008, l - 6.3 + 0.045], [x, 0.001, (l - 6.3 + 0.045) / 2], c); k.box(M.plastic, [Math.abs(p.x - x) - 0.1, 0.008, 0.09], [(x + p.x - s * 0.1) / 2, 0.001, p.z], c); }; ligne(PORTES[0], -0.32); ligne(PORTES[1], -0.18); ligne(PORTES[2], 0.18);
  st.aff = {};
  for (const p of PORTES) { // numéro géant, nom, photo de la salle et enseigne
    st.portes.push(battant(sc, st.world, p, TEINTE[p.id])); const S = SUBJECTS[p.id]; k.push([p.x, 0, p.z], [0, sens(p), 0]);
    k.quad(label('num' + p.id, 700, 1900, (c, w, h) => { c.fillStyle = TEINTE[p.id]; c.fillRect(0, 0, w, h); txt(c, p.num, 50, 260, 400, { w: 800 }); txt(c, S.short, 56, 520, 104, { w: 700 }); lignes(c, S.what, 56, 640, w - 110, 46, 62); }), [0.98, 2.66], [1.09, 1.42, -0.004], { r: [-H, 0, 0] });
    k.box(M.paint, [2.02, 1.54, 0.05], [2.79, 1.62, -0.02], { c: ENCRE, b: 0.004 }); k.pop();
    { const q = new Geo(), n = new TransformNode('vue_' + p.id, sc); n.parent = st.world; n.position.set(p.x, 0, p.z); n.rotation.y = sens(p); q.quad(photo(p.id, sc), [1.94, 1.455], [2.79, 1.62, -0.047], { r: [-H, 0, 0] }); st.portes.at(-1).ms.push(...q.build('vue_' + p.id, n, sc, { kind: 'porte', id: p.id }, { noCast: true })); }
    const z = p.z, x = p.x + p.n[0] * 0.42; k.box(M.paint, [0.7, 0.3, 0.03], [x, 2.62, z - 0.62], { c: TEINTE[p.id], b: 0.004 }); for (const [d, r] of [[-1, 0], [1, Math.PI]]) k.quad(label('ens' + p.id, 700, 300, (c, w, h) => { c.fillStyle = TEINTE[p.id]; c.fillRect(0, 0, w, h); txt(c, p.num, 34, 108, 130, { w: 800 }); txt(c, S.short, 36, 226, 88, { w: 700 }); }), [0.68, 0.29], [x, 2.62, z - 0.62 + d * 0.0165], { r: [-H, r, 0] }); for (const i of [-1, 1]) k.cyl(M.metal, 0.006, CH - 2.77, [x + i * 0.28, (CH + 2.77) / 2, z - 0.62], { t: 8 });
    st.aff[p.id] = screen(sc, 'aff_' + p.id, 0.84, 0.27, 840, 270, monde(p, 1.09, 0.4, -0.012), { ry: sens(p) });
  }
  banc(k, -1.25, 9.1, 1.5); plante(k, 1.2, CZ - 0.5, 1.3, 11); plante(k, -1.2, CZ - 0.5, 1.4, 14); { const u = (z) => { k.cyl(M.gloss, 0.14, 0.5, [CX - 0.11, 0.55, z], { c: '#b3201a', t: 24 }); k.sphere(M.gloss, [0.14, 0.08, 0.14], [CX - 0.11, 0.8, z], { c: '#b3201a', t: 14 }); k.box(M.plastic, [0.05, 0.05, 0.12], [CX - 0.11, 0.87, z], { c: '#15181a', b: 0.006 }); }; u(7.7); }
  const cs = k.build('couloir', st.world, sc, null); cs.forEach((m) => m.freezeWorldMatrix());
  for (const z of [3.4, 10, 16.6]) { const l = new PointLight('couloir' + z, new Vector3(0, 2.6, z), sc); l.intensity = 5; l.range = 7.6; l.diffuse = new Color3(1, 0.98, 0.95); l.specular = l.diffuse.scale(0.25); l.includedOnlyMeshes = [...cs, ...st.portes.flatMap((p) => [...p.ms, ...p.node.getChildMeshes()])]; }
  st.cs = cs;
  out.push(...cs, ...dehors(st)); return out;
}
/** Texte sur plusieurs lignes */
function lignes(c, t, x, y, w, z, pas) { c.font = `500 ${z}px "Avenir Next","Segoe UI",sans-serif`; let l = ''; const L = []; for (const m of t.split(' ')) { if (l && c.measureText(l + m).width > w) { L.push(l); l = ''; } l += m + ' '; } L.push(l); L.forEach((s, i) => txt(c, s.trim(), x, y + i * pas, z, { w: 500 })); }
function planRdc(c, w, h) {
  c.fillStyle = '#fbfaf6'; c.fillRect(0, 0, w, h); txt(c, 'Rez-de-chaussée', 70, 96, 76, { w: 800, c: ENCRE }); txt(c, 'Vous êtes dans le hall', 70, 176, 44, { w: 500, c: '#566067' });
  const k = 32, X0 = 480, px = (z) => X0 + z * k, py = (x) => 860 + x * k, R = (a, b, d, e, f, s) => { c.fillStyle = f; c.fillRect(px(b), py(a), (e - b) * k, (d - a) * k); if (s) { c.strokeStyle = ENCRE; c.lineWidth = 7; c.strokeRect(px(b), py(a), (e - b) * k, (d - a) * k); } }; // le nord est à droite
  R(-HALL.x, HALL.z0, HALL.x, 0, '#e7e3d8', 1); R(-CX, 0, CX, CZ, '#e7e3d8', 1); c.fillStyle = '#e7e3d8'; c.fillRect(px(0) - 5, py(-CX) + 4, 10, 2 * CX * k - 8);
  for (const p of PORTES) { const [a, b, d, e] = p.salle; R(a, b, d, e, TEINTE[p.id], 1); const x = px((b + e) / 2), y = py((a + d) / 2); txt(c, p.num, x, y - 26, 76, { a: 'center', w: 800 }); txt(c, SUBJECTS[p.id].short, x, y + 36, 34, { a: 'center', w: 700 }); c.fillStyle = '#fbfaf6'; c.fillRect(px(p.z - 0.5), py(p.x) - 6, k, 12); }
  c.fillStyle = '#b8322a'; c.beginPath(); c.arc(px(-6.4), py(0), 17, 0, 7); c.fill(); txt(c, 'Vous êtes ici', px(-6.4) + 32, py(0) + 2, 36, { w: 700, c: '#b8322a' }); txt(c, 'Accueil', px(-2.35), py(-3.4), 28, { a: 'center', w: 600, c: ENCRE }); txt(c, 'Entrée', px(-8) + 14, py(4.4), 32, { w: 600, c: ENCRE });
}

const ici = (st, id) => st.ses.members.filter((m) => m.on && m.at === id && m.id !== st.ses.you), ouverte = (st, id) => (st.ses.s.J[id] || []).some((e) => e.a?.reset);
const etat = (st, id) => { const L = ici(st, id); return `${ouverte(st, id) ? 'Séance en cours' : L.length ? 'Occupée' : 'Libre'}${L.length ? `. ${presents(L)}` : ''}`; };
function panel(st) {
  for (const p of PORTES) { const L = ici(st, p.id), t = ouverte(st, p.id) ? 'Séance en cours' : L.length ? 'Salle occupée' : 'Salle libre', q = presents(L), a = st.aff[p.id], j = t + q; if (a.j !== j) { a.j = j; a.draw((c, w, h) => { c.fillStyle = '#10161a'; c.fillRect(0, 0, w, h); c.fillStyle = t === 'Salle libre' ? '#4fc583' : '#f2b705'; c.beginPath(); c.arc(58, 84, 20, 0, 7); c.fill(); txt(c, t, 100, 88, 62, { w: 700 }); txt(c, q === 'Personne' ? 'Personne à l’intérieur' : `À l’intérieur : ${q}`, 40, 188, 48, { c: '#b9c4ca', w: 500 }); }); } }
  return { main: { kicker: 'Rez-de-chaussée', title: 'Où voulez-vous aller ?', rows: PORTES.flatMap((p) => [{ b: [{ id: 'aller:' + p.id, label: `${p.num}  ${NOM[p.id]}`, c: TEINTE[p.id] }] }, { p: etat(st, p.id) }]) } };
}
const DEF = {
  hall: true, build, panel, plan: PLAN, loin: 110, wall: [3.32, 1.72, -0.012], wallW: 2.5, light: { key: [0, 3.7, -3.4], dir: [0, -1, 0.05], fill: [2.4, 3.6, -5.4], probe: [0, 1.6, -4], gain: 1.15 }, stand: [0, -6.2], sols: [[9.4, 7.6, 0, -4], [2.8, 19.6, 0, 9.9]],
  arrivee: (de) => { const p = PORTES.find((q) => q.id === de); return p ? seuil(p) : ENTREE; }, ouvert(st) { st.ses.on('who', () => st.refresh()); }, eclaire(st) { const L = st.light, l = new PointLight('hall', new Vector3(0, 3.3, -4.4), st.scene); l.intensity = 8; l.range = 11; l.diffuse = new Color3(1, 0.98, 0.95); l.specular = l.diffuse.scale(0.15); for (const x of [L.key, L.fill, l]) x.excludedMeshes.push(...st.cs); },
  init: () => ({}), reduce: () => null, sync() {}, title: () => '', over: () => true, libre: () => true, views: [{ t: [0, 1.5, -2], r: 4 }], help: [['Lignes au sol', 'Suivre la couleur jusqu’à la salle'], ['Photo ou porte d’une salle', 'Cliquer pour y aller à pied']], solids: [], click() {}, tip: () => null,
  act(st, id) { const [k, a] = id.split(':'); if (k === 'aller') st.passage.franchir(a); },
};
export async function run(session) { await new Stage(session, DEF).open(); }
