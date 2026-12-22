// Modèles 3D des composants, à l'échelle 1:1 (mètres).
// Repère boîtier couché : X = arrière(-) → avant(+), Y = vers l'ouverture, Z = bas(-) → haut(+) du boîtier.
import { TransformNode, Vector3 } from '@babylonjs/core';
import { Geo, rect, circle, rng } from './geo.js';
import { M, pbr, label, canvasTex, normalTex, txt, barcode, traces } from './materials.js';

const PI = Math.PI, H = PI / 2;
let scene;
const meta = (id) => ({ kind: 'part', id });

function finish(id, g, node, extra = {}) {
  const meshes = g.build(id, node, scene, meta(id));
  return { id, node, meshes, rotors: [], ...extra };
}

/** Ventilateur, axe Y. Renvoie le nœud du rotor. */
function fan(g, name, parent, pos, r, o = {}) {
  const S = o.size || 0.12, T = o.th || 0.025, R = S / 2 - 0.0028, c = o.c || '#15171a';
  const holes = [circle(0, 0, R, 48), ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map((k) => circle(k[0] * S * 0.4375, k[1] * S * 0.4375, 0.0022, 10))];
  const q = S / 2, e = 0.006, sh = [[-q + e, -q], [q - e, -q], [q, -q + e], [q, q - e], [q - e, q], [-q + e, q], [-q, q - e], [-q, -q + e]];
  g.push(pos, r);
  g.poly(M.plastic, sh, holes, 0.004, [0, T / 2, 0], { c });
  g.poly(M.plastic, sh, holes, 0.004, [0, -T / 2 + 0.004, 0], { c });
  g.surf(M.plastic, (u, v) => [Math.cos(u * 2 * PI) * R, (v - 0.5) * T, Math.sin(u * 2 * PI) * R], 48, 1, [0, 0, 0], { c, double: true });
  for (const k of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.cyl(M.plastic, 0.008, T - 0.006, [k[0] * S * 0.4375, 0, k[1] * S * 0.4375], { c, t: 10 });
  for (let i = 0; i < 4; i++) { const a = i * H + 0.5; g.box(M.plastic, [R - 0.016, 0.003, 0.005], [Math.cos(a) * (R + 0.016) / 2, -T / 2 + 0.002, -Math.sin(a) * (R + 0.016) / 2], { c, r: [0, a, 0] }); }
  g.cyl(M.plastic, 0.042, 0.003, [0, -T / 2 + 0.002, 0], { c });
  if (o.rgb) g.torus(M.rgb, R * 2 - 0.003, 0.0032, [0, T / 2 - 0.004, 0], { t: 48 });
  g.pop();
  const hold = new TransformNode(name + '_h', scene); hold.parent = parent; hold.position.set(...pos); hold.rotation.set(...r);
  const rotor = new TransformNode(name + '_rotor', scene); rotor.parent = hold;
  const b = new Geo(), n = o.blades || 9, bc = o.bc || '#2a2e33';
  b.cyl(M.plastic, 0.04, T * 0.62, [0, 0.001, 0], { c: '#101214', t: 32 }); b.quad(o.sticker || M.fanLabel, [0.034, 0.034], [0, T * 0.31 + 0.0013, 0]);
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * 2 * PI;
    b.surf(o.rgb ? M.bladeRgb : M.plastic, (u, v) => { const rr = 0.0195 + (R - 0.0015 - 0.0195) * u, a = a0 + v * (0.62 - u * 0.12) + u * u * 0.32; return [Math.cos(a) * rr, (v - 0.5) * T * (0.62 - 0.16 * u) + Math.sin(v * PI) * 0.0012, Math.sin(a) * rr]; }, 6, 4, [0, 0, 0], { c: o.rgb ? '#ffffff' : bc, double: true });
  }
  const ms = b.build(name + 'R', rotor, scene, o.meta || null, { noCast: true });
  return { rotor, meshes: ms };
}

function pins(g, x, z, nx, nz, p, c = '#d9b45c', h = 0.006) { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) g.box(M.gold, [0.00064, h, 0.00064], [x + (i - (nx - 1) / 2) * p, h / 2, z + (j - (nz - 1) / 2) * p], { b: 0, c: '#ffffff' }); }

/** Connecteur femelle type Mini-Fit (ATX/EPS/PCIe) : corps + alvéoles */
function miniFit(g, x, y, z, cols, r = [0, 0, 0], c = '#1a1c1f') {
  const w = cols * 0.0042 + 0.0016;
  g.push([x, y, z], r);
  g.box(M.plastic, [w, 0.011, 0.0012], [0, 0.0055, 0.0046], { c, b: 0.0003 }); g.box(M.plastic, [w, 0.011, 0.0012], [0, 0.0055, -0.0046], { c, b: 0.0003 });
  for (let i = 0; i <= cols; i++) g.box(M.plastic, [0.0007, 0.0105, 0.009], [(i - cols / 2) * 0.0042, 0.0052, 0], { c, b: 0 });
  g.box(M.plastic, [w, 0.0105, 0.0008], [0, 0.0052, 0], { c, b: 0 }); g.box(M.plastic, [w, 0.002, 0.0095], [0, 0.001, 0], { c, b: 0 });
  for (let i = 0; i < cols; i++) for (const s of [-1, 1]) g.box(M.gold, [0.0011, 0.008, 0.0011], [(i - (cols - 1) / 2) * 0.0042, 0.005, s * 0.0022], { b: 0 });
  g.box(M.plastic, [0.005, 0.004, 0.0018], [0, 0.0085, 0.006], { c });
  g.pop();
}

// ------------------------------------------------------------------ CARTE MÈRE
export const MB = { w: 0.244, h: 0.305, cpu: [-0.009, 0.0675], dimm: [0.056, 0.0654, 0.0748, 0.0842], pcie: [-0.03, -0.0388], m2: [-0.015, -0.018], bat: [0.03, -0.0595], atx: [0.113, 0.04], eps: [-0.075, 0.1425], sata: [0.117, -0.072], cpuFan: [0.02, 0.1465], sys1: [-0.044, 0.1465], sys2: [0.1135, 0.0], fp: [0.088, -0.1445],
  holes: [[-0.1155, 0.1485], [0.045, 0.1465], [0.1165, 0.1465], [-0.1155, -0.0195], [0.045, -0.0115], [0.1165, -0.0185], [-0.1155, -0.146], [0.045, -0.146], [0.1165, -0.146]] };

function boardTexture() {
  const S = 8, W = 244 * S, HH = 305 * S;
  const X = (m) => (m * 1000 + 122) * S, Y = (m) => (152.5 - m * 1000) * S;
  const base = (c, w, h) => {
    traces(c, w, h, 620, '#171c21', '#28303a', 11, 3);
    // bus mémoire et PCIe : faisceaux parallèles
    c.strokeStyle = '#2f3843'; c.lineWidth = 3;
    for (let i = 0; i < 46; i++) { const z = 0.108 - i * 0.0019; c.beginPath(); c.moveTo(X(0.022), Y(z)); c.lineTo(X(0.034), Y(z)); c.lineTo(X(0.043), Y(0.135 - i * 0.003)); c.lineTo(X(0.09), Y(0.135 - i * 0.003)); c.stroke(); }
    for (let i = 0; i < 32; i++) { const x = -0.07 + i * 0.0026; c.beginPath(); c.moveTo(X(-0.03 + i * 0.0012), Y(0.035)); c.lineTo(X(-0.03 + i * 0.0012), Y(0.004)); c.lineTo(X(x), Y(-0.012)); c.lineTo(X(x), Y(-0.037)); c.stroke(); }
  };
  const silk = (c) => {
    c.strokeStyle = 'rgba(225,230,235,.75)'; c.lineWidth = 3;
    const box = (x, z, w, h) => c.strokeRect(X(x - w / 2), Y(z + h / 2), w * 1000 * S, h * 1000 * S);
    box(...MB.cpu, 0.066, 0.074); box(...MB.m2, 0.092, 0.024); box(MB.fp[0], MB.fp[1], 0.0165, 0.0085); box(MB.sys1[0], MB.sys1[1], 0.0135, 0.0075); box(MB.cpuFan[0], MB.cpuFan[1], 0.0135, 0.0075); box(MB.sys2[0], MB.sys2[1], 0.0075, 0.0135);
    const T = (s, x, z, sz = 18, o = {}) => txt(c, s, X(x), Y(z), sz, { c: 'rgba(232,236,240,.9)', w: 600, a: 'center', ...o });
    T('CPU_FAN', MB.cpuFan[0], 0.1405); T('SYS_FAN1', MB.sys1[0], 0.1405); T('SYS_FAN2', MB.sys2[0] - 0.012, 0.0); T('F_PANEL', MB.fp[0], -0.138); T('F_USB', 0.062, -0.138); T('F_AUDIO', -0.09, -0.138); T('CPU_PWR1', MB.eps[0], 0.1335); T('ATX_PWR1', 0.1, 0.063, 16); T('SATA1-4', 0.102, -0.0945, 16);
    T('PCIE_X16_1', 0.034, -0.0388, 16); T('PCIE_X1', -0.045, -0.0795, 14); T('PCIE_X16_2', 0.034, -0.1, 16); T('M2_1  PCIe 4.0', -0.018, -0.0315, 14); T('CR2032', 0.03, -0.074, 14);
    ['A1', 'A2', 'B1', 'B2'].forEach((q, i) => T(q, MB.dimm[i], -0.0085, 22, { w: 800, c: i & 1 ? '#f2c21a' : 'rgba(232,236,240,.9)' }));
    ['CPU', 'DRAM', 'VGA', 'BOOT'].forEach((q, i) => T(q, 0.1035, 0.1 - i * 0.006, 15, { a: 'right' }));
    T('ATELIER  Z7-PRO', -0.055, -0.118, 44, { w: 800, ls: 4 }); T('ATX · LGA1700 · DDR5 · REV 1.2', -0.055, -0.1265, 18);
    for (const [x, z] of MB.holes) { c.fillStyle = '#c9b37a'; c.beginPath(); c.arc(X(x), Y(z), 4.6 * S, 0, 7); c.fill(); c.fillStyle = '#050607'; c.beginPath(); c.arc(X(x), Y(z), 2 * S, 0, 7); c.fill(); }
  };
  M.mobo = pbr('mobo', { r: 0.4, coat: 0.3, noShadow: true, tex: canvasTex('moboT', W, HH, (c, w, h) => { base(c, w, h); silk(c); }), bump: normalTex('moboN', W / 2, HH / 2, (c) => { c.scale(0.5, 0.5); base(c, W, HH); const im = c.getImageData(0, 0, W / 2, HH / 2); const d = im.data; for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = Math.min(255, 90 + d[i] * 3); c.putImageData(im, 0, 0); }, 1.4), bl: 0.6 });
}

function motherboard(root) {
  boardTexture();
  const node = new TransformNode('motherboard', scene); node.parent = root;
  const g = new Geo(), R = rng(42);
  g.box(M.plastic, [MB.w, 0.00155, MB.h], [0, -0.0008, 0], { c: '#15181b', b: 0.0002 });
  g.quad(M.mobo, [MB.w, MB.h], [0, 0.00006, 0]);
  // --- socket
  const [cx, cz] = MB.cpu; g.push([cx, 0, cz]);
  g.poly(M.plastic, rect(-0.0262, -0.03, 0.0262, 0.03), [rect(-0.0192, -0.023, 0.0192, 0.023)], 0.0036, [0, 0.0038, 0], { c: '#1c1f22' });
  g.quad(M.lgaPins, [0.0384, 0.046], [0, 0.0018, 0]);
  g.poly(M.metal, rect(-0.031, -0.0335, 0.031, 0.0335), [rect(-0.0262, -0.03, 0.0262, 0.03)], 0.0012, [0, 0.0014, 0], { c: '#aab0b5' });
  for (const s of [-1, 1]) for (const k of [-1, 1]) g.cyl(M.chrome, 0.0055, 0.002, [s * 0.039, 0.001, k * 0.039], { c: '#b8bcc0' });
  for (const k of [-1, 1]) g.cyl(M.chrome, 0.006, 0.0085, [0, 0.0042, k * 0.066], { c: '#a9aeb3', t: 6 });
  g.pop();
  // --- étage d'alimentation (VRM) : dissipateurs, bobines, condensateurs
  const fins = (x, z, w, d, along) => {
    g.box(M.anod, [w, 0.008, d], [x, 0.0055, z], { c: '#3a3f45', b: 0.0012 });
    const L = along === 'z' ? d : w, n = Math.floor(L / 0.0052);
    for (let i = 0; i < n; i++) { const p = -L / 2 + 0.0026 + i * (L / n); g.box(M.anod, along === 'z' ? [w, 0.017, 0.0032] : [0.0032, 0.017, d], along === 'z' ? [x, 0.018, z + p] : [x + p, 0.018, z], { c: '#434950', b: 0.0006 }); }
  };
  fins(-0.0775, 0.0705, 0.0215, 0.1, 'z'); fins(-0.04, 0.1285, 0.034, 0.014, 'x');
  for (let i = 0; i < 9; i++) { g.box(M.plastic, [0.0072, 0.0065, 0.0082], [-0.0585, 0.0033, 0.03 + i * 0.0098], { c: '#33373b', b: 0.0007 }); g.quad(M.choke, [0.006, 0.0068], [-0.0585, 0.0066, 0.03 + i * 0.0098]); }
  const cap = (x, z, d = 0.0063, h = 0.0085) => { g.cyl(M.metal, d, h, [x, h / 2 + 0.0008, z], { c: '#cfd3d6', t: 18 }); g.box(M.plastic, [d * 1.05, 0.001, d * 1.05], [x, 0.0005, z], { c: '#101214' }); g.cyl(M.plastic, d * 0.9, 0.0002, [x, h + 0.0009, z], { c: '#23262a', t: 18, dt: d * 0.88 }); };
  for (let i = 0; i < 7; i++) cap(-0.049, 0.036 + i * 0.012);
  for (let i = 0; i < 4; i++) cap(0.0305, 0.098 - i * 0.011, 0.0055, 0.007);
  [[-0.085, -0.045], [-0.085, -0.055], [0.058, -0.02], [0.066, -0.02], [0.098, 0.06], [0.098, 0.05], [-0.02, -0.09], [-0.005, -0.09], [0.035, -0.115], [-0.1, -0.1], [-0.108, -0.1], [0.1035, 0.014]].forEach((p) => cap(...p));
  // --- emplacements mémoire
  MB.dimm.forEach((x, i) => {
    const c = i & 1 ? '#6d747b' : '#1b1e21';
    g.push([x, 0, cz]);
    for (const s of [-1, 1]) g.box(M.plastic, [0.0021, 0.0075, 0.138], [s * 0.0026, 0.0038, 0], { c, b: 0.0003 });
    g.box(M.plastic, [0.006, 0.0025, 0.142], [0, 0.0013, 0], { c }); g.box(M.plastic, [0.004, 0.006, 0.0016], [0, 0.004, 0.004], { c });
    for (const s of [-1, 1]) { g.box(M.plastic, [0.0072, 0.012, 0.0055], [0, 0.006, s * 0.0715], { c }); g.box(M.plastic, [0.0052, 0.0085, 0.0035], [0, 0.0155, s * 0.0735], { c: '#dfe3e6', r: [s * -0.18, 0, 0] }); }
    for (let k = 0; k < 40; k++) { const z = -0.066 + k * 0.0034; if (Math.abs(z - 0.004) > 0.002) g.box(M.gold, [0.0026, 0.0004, 0.0009], [0, 0.0027, z], { b: 0 }); }
    g.pop();
  });
  // --- PCIe
  const slot = (x, z, L, c, steel) => {
    g.push([x, 0, z]); for (const s of [-1, 1]) g.box(steel ? M.metal : M.plastic, [L, 0.0112, 0.0026], [0, 0.0056, s * 0.0025], { c: steel ? '#c2c7cb' : c, b: 0.0004 });
    g.box(M.plastic, [L, 0.0025, 0.0075], [0, 0.0013, 0], { c }); g.box(M.plastic, [0.0018, 0.009, 0.005], [-L / 2 + 0.0135, 0.0046, 0], { c });
    for (let k = 0; k < L / 0.002 - 3; k++) for (const s of [-1, 1]) g.box(M.gold, [0.0007, 0.005, 0.0004], [-L / 2 + 0.003 + k * 0.002, 0.007, s * 0.0011], { b: 0 });
    if (L > 0.05) { g.box(M.plastic, [0.009, 0.013, 0.0085], [L / 2 + 0.0035, 0.0065, 0], { c }); g.box(M.plastic, [0.007, 0.003, 0.012], [L / 2 + 0.007, 0.0135, -0.002], { c: '#e1e4e6', r: [0, 0, 0.25] }); }
    g.pop();
  };
  slot(-0.03, -0.0388, 0.089, '#1b1e21', true); slot(-0.062, -0.0795, 0.025, '#1b1e21'); slot(-0.03, -0.1, 0.089, '#1b1e21');
  // --- M.2
  g.box(M.plastic, [0.0085, 0.0042, 0.0225], [0.0305, 0.0021, -0.018], { c: '#1b1e21' }); g.cyl(M.gold, 0.0055, 0.0032, [-0.0575, 0.0016, -0.018], { t: 6 });
  // --- pile
  g.cyl(M.plastic, 0.0235, 0.003, [MB.bat[0], 0.0015, MB.bat[1]], { c: '#1b1e21', t: 28 }); g.cyl(M.metal, 0.012, 0.0006, [MB.bat[0], 0.0032, MB.bat[1]], { c: '#c9cdd0' }); g.box(M.metal, [0.003, 0.0058, 0.006], [MB.bat[0] + 0.0118, 0.003, MB.bat[1]], { c: '#c9cdd0' });
  // --- chipset
  g.box(M.anod, [0.052, 0.0068, 0.05], [0.076, 0.0045, -0.05], { c: '#3a3f45', b: 0.0016 }); g.quad(M.chipLabel, [0.044, 0.042], [0.076, 0.008, -0.05]);
  // --- connecteurs
  miniFit(g, MB.atx[0], 0, MB.atx[1], 12, [0, H, 0]); miniFit(g, MB.eps[0], 0, MB.eps[1], 4);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { // SATA coudés
    const y = 0.004 + i * 0.0072, z = MB.sata[1] - j * 0.0165; g.box(M.plastic, [0.012, 0.0014, 0.0145], [0.1165, y - 0.0025, z], { c: '#22262a', b: 0.0003 }); g.box(M.plastic, [0.012, 0.0014, 0.0145], [0.1165, y + 0.0031, z], { c: '#22262a', b: 0.0003 });
    for (const s of [-1, 1]) g.box(M.plastic, [0.012, 0.0065, 0.0014], [0.1165, y + 0.0003, z + s * 0.0066], { c: '#22262a', b: 0.0003 }); g.box(M.plastic, [0.009, 0.0012, 0.0095], [0.1165, y + 0.0004, z], { c: '#0f1113', b: 0.0002 });
  }
  const hdr = (x, z, nx, nz) => { g.box(M.plastic, [nx * 0.00254, 0.0025, nz * 0.00254], [x, 0.00125, z], { c: '#17191b', b: 0.0002 }); pins(g, x, z, nx, nz, 0.00254, 0, 0.0085); };
  const fanH = (x, z, r) => { g.push([x, 0, z], [0, r, 0]); hdr(0, 0, 4, 1); g.box(M.plastic, [0.0075, 0.0075, 0.0012], [0, 0.0038, 0.0026], { c: '#e8eaec', b: 0.0002 }); g.pop(); };
  fanH(...MB.cpuFan, 0); fanH(...MB.sys1, 0); fanH(...MB.sys2, H); hdr(MB.fp[0], MB.fp[1], 5, 2); hdr(0.062, -0.1445, 5, 2); hdr(-0.09, -0.1445, 5, 2); hdr(0.02, -0.1445, 5, 2); hdr(-0.02, -0.1445, 5, 2);
  // --- bloc E/S arrière
  const X0 = -0.122; g.push([X0, 0, 0]);
  const P = (z, y, w, h, d, mat, c) => g.box(mat, [d, h, w], [d / 2 - 0.0015, y, z], { c, b: 0.0004 });
  const hole = (z, y, w, h, c = '#0a0b0c') => g.box(M.plastic, [0.001, h, w], [-0.0018, y, z], { c, b: 0 });
  const usbA = (z, y, c) => { hole(z, y, 0.0132, 0.0058); g.box(M.plastic, [0.0012, 0.0021, 0.0105], [-0.0022, y + 0.0011, z], { c, b: 0 }); };
  P(0.134, 0.015, 0.0165, 0.03, 0.018, M.metal, '#c6cbcf'); usbA(0.134, 0.0065, '#1b1b1b'); usbA(0.134, 0.0215, '#1b1b1b');
  P(0.114, 0.0085, 0.016, 0.017, 0.02, M.metal, '#c6cbcf'); hole(0.114, 0.0085, 0.0143, 0.0045);
  P(0.0935, 0.015, 0.0165, 0.03, 0.018, M.metal, '#c6cbcf'); usbA(0.0935, 0.0065, '#1467c9'); usbA(0.0935, 0.0215, '#1467c9');
  P(0.0735, 0.015, 0.0165, 0.03, 0.022, M.metal, '#c6cbcf'); usbA(0.0735, 0.005, '#c42b2b'); hole(0.0735, 0.021, 0.0122, 0.0108);
  P(0.0535, 0.0085, 0.016, 0.017, 0.02, M.metal, '#c6cbcf'); hole(0.0535, 0.009, 0.0088, 0.003);
  P(0.0125, 0.017, 0.034, 0.034, 0.014, M.plastic, '#1a1c1f');
  [['#79c25a', 0.0035], ['#4b9bd6', 0.0125], ['#dd7aa0', 0.0215]].forEach(([c, dz]) => [0.0085, 0.0225].forEach((y) => { g.cyl(M.plastic, 0.0075, 0.0025, [-0.0015, y, dz], { ax: 'x', c, t: 18 }); g.cyl(M.plastic, 0.0036, 0.0027, [-0.0016, y, dz], { ax: 'x', c: '#08090a', t: 12 }); }));
  g.pop();
  // --- composants montés en surface
  for (let i = 0; i < 420; i++) {
    const x = (R() - 0.5) * 0.225, z = (R() - 0.5) * 0.285;
    const bad = (x < -0.045 && z > -0.02) || (Math.abs(x - cx) < 0.036 && Math.abs(z - cz) < 0.05) || (x > 0.05 && x < 0.09 && z > -0.012) || (Math.abs(z + 0.0388) < 0.007 && x < 0.03) || (Math.abs(z + 0.1) < 0.007 && x < 0.03) || (Math.abs(z + 0.018) < 0.014 && x < 0.037) || Math.hypot(x - 0.03, z + 0.0595) < 0.016 || (Math.abs(x - 0.076) < 0.029 && Math.abs(z + 0.05) < 0.028) || x > 0.098 || z < -0.135 || Math.abs(z - 0.1335) < 0.017 || (z < -0.11 && z > -0.13 && x < 0.01) || MB.holes.some((q) => Math.hypot(x - q[0], z - q[1]) < 0.007);
    if (bad) continue; const t = R(), rot = R() < 0.5 ? 0 : H;
    if (t < 0.55) g.box(M.plastic, [0.0016, 0.0008, 0.0009], [x, 0.0004, z], { c: '#8a6a4a', b: 0, r: [0, rot, 0] });
    else if (t < 0.9) { g.box(M.plastic, [0.0014, 0.0005, 0.001], [x, 0.0003, z], { c: '#0d0e0f', b: 0, r: [0, rot, 0] }); g.box(M.metal, [0.002, 0.0004, 0.001], [x, 0.0002, z], { b: 0, r: [0, rot, 0] }); }
    else { g.box(M.plastic, [0.005, 0.0013, 0.005], [x, 0.0008, z], { c: '#141618', b: 0.0002 }); for (const s of [-1, 1]) g.box(M.metal, [0.0066, 0.0003, 0.0042], [x, 0.0003, z], { b: 0 }); }
  }
  g.box(M.plastic, [0.012, 0.0016, 0.012], [-0.098, 0.0009, -0.118], { c: '#121416', b: 0.0002 }); g.box(M.plastic, [0.009, 0.0014, 0.009], [-0.105, 0.0008, -0.032], { c: '#121416', b: 0.0002 });
  const p = finish('motherboard', g, node);
  // voyants de diagnostic
  p.leds = {}; [['CPU', '#ff2a1a'], ['DRAM', '#ff9d1a'], ['VGA', '#ffffff'], ['BOOT', '#3dff6a']].forEach(([k, c], i) => {
    const m = pbr('led' + k, { c: '#39393a', em: c, r: 0.3, noShadow: true }); m.emissiveIntensity = 0; const q = new Geo(); q.box(m, [0.0036, 0.0016, 0.002], [0.107, 0.0009, 0.1 - i * 0.006]); q.build('led' + k, node, scene, meta('motherboard')); p.leds[k] = m;
  });
  // levier + plaque de maintien du socket
  const hinge = new TransformNode('leverHinge', scene); hinge.parent = node; hinge.position.set(cx + 0.029, 0.0045, cz + 0.031);
  const l = new Geo(); l.tube(M.chrome, [[-0.012, 0, 0], [0, 0, 0], [0, 0.0005, -0.03], [0, 0.0008, -0.062], [0.0035, 0.0008, -0.066], [0.0035, 0.0008, -0.071]], 0.00085, { c: '#dfe3e6', t: 8 }); l.sphere(M.chrome, 0.0028, [0.0035, 0.0008, -0.071]);
  l.box(M.ghostHit, [0.012, 0.012, 0.075], [0, 0.002, -0.036], { b: 0 });
  p.leverMeshes = l.build('lever', hinge, scene, { kind: 'lever' }); p.lever = hinge;
  const ph = new TransformNode('plateHinge', scene); ph.parent = node; ph.position.set(cx, 0.0062, cz + 0.031);
  const q = new Geo(); q.poly(M.metal, rect(-0.0255, -0.0605, 0.0255, 0), [rect(-0.0145, -0.0475, 0.0145, -0.0125)], 0.0011, [0, 0.0006, 0], { c: '#d5dadd' }); q.box(M.metal, [0.008, 0.0011, 0.007], [0, 0, -0.063], { c: '#d5dadd' }); for (const s of [-1, 1]) q.box(M.metal, [0.0011, 0.003, 0.058], [s * 0.0255, -0.0009, -0.03], { c: '#c9ced2', b: 0 });
  p.plateMeshes = q.build('plate', ph, scene, { kind: 'lever' }); p.plate = ph;
  return p;
}

// ------------------------------------------------------------------ PROCESSEUR
function cpu(root) {
  const node = new TransformNode('cpu', scene); node.parent = root; const g = new Geo(), R = rng(3);
  g.box(M.plastic, [0.0375, 0.0011, 0.045], [0, 0.0006, 0], { c: '#1f4a37', b: 0.0001 });
  const ihs = label('ihs', 768, 900, (c, w, h) => {
    c.fillStyle = '#c4c8ca'; c.fillRect(0, 0, w, h); const r = rng(8); for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${r() < 0.5 ? 255 : 90},${r() < 0.5 ? 255 : 90},100,.05)`; c.fillRect(0, r() * h, w, 1); }
    const T = (s, y, z, q) => txt(c, s, w / 2, y, z, { c: 'rgba(52,56,60,.88)', a: 'center', w: q || 600 });
    T('PRISMA', 250, 104, 800); T('CORE P7-14700F', 360, 58, 600); T('SRMX4  2.10GHZ', 440, 44, 500); T('X334L812', 505, 44, 500); T('◆  LGA1700  ◆', 570, 36, 500); barcode(c, w / 2 - 60, 640, 120, 90, 4, 'rgba(52,56,60,.8)');
  }, { m: 0.92, r: 0.36 });
  g.box(M.metal, [0.0335, 0.0011, 0.041], [0, 0.0015, 0], { c: '#c6cbce', b: 0.0003 }); g.box(M.metal, [0.0275, 0.0024, 0.0335], [0, 0.0032, 0], { c: '#ccd1d4', b: 0.0006 }); g.quad(ihs, [0.0264, 0.0322], [0, 0.00443, 0]);
  g.surf(M.gold, (u, v) => [-0.0178 + u * 0.003 * (1 - v), 0.00118, -0.0215 + v * 0.003], 1, 1, [0, 0, 0], { double: true });
  g.quad(M.lgaPads, [0.036, 0.0435], [0, 0.00002, 0], { r: [PI, 0, 0] });
  for (let i = 0; i < 26; i++) g.box(M.plastic, [0.0008, 0.0004, 0.0005], [(R() - 0.5) * 0.012, -0.0002, (R() - 0.5) * 0.014], { c: '#a98d62', b: 0 });
  const p = finish('cpu', g, node);
  const b = new Geo(); b.sphere(M.paste, [0.0075, 0.0034, 0.0075], [0, 0.0049, 0], { t: 12 }); p.pasteFresh = b.build('pasteFresh', node, scene, meta('cpu'));
  const d = new Geo(); const rr = rng(6), edge = Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * 2 * PI, q = 0.0105 + rr() * 0.0035; return [Math.cos(a) * q, Math.sin(a) * q * 1.15]; }); d.poly(M.pasteDry, edge, [], 0.00025, [0, 0.0047, 0]); for (let i = 0; i < 16; i++) d.sphere(M.pasteDry, [0.004 + rr() * 0.003, 0.0004 + rr() * 0.0005, 0.0015], [(rr() - 0.5) * 0.017, 0.0047, (rr() - 0.5) * 0.02], { r: [0, rr() * 3, 0], t: 4 });
  p.pasteDry = d.build('pasteDry', node, scene, meta('cpu'));
  return p;
}

// ------------------------------------------------------------------ VENTIRAD
function cooler(root) {
  const node = new TransformNode('cooler', scene); node.parent = root; const g = new Geo();
  g.box(M.copper, [0.038, 0.007, 0.04], [0, 0.0035, 0], { b: 0.0006 }); g.box(M.anod, [0.046, 0.009, 0.044], [0, 0.0115, 0], { c: '#9ba1a6', b: 0.001 });
  g.box(M.metal, [0.016, 0.003, 0.144], [0, 0.0135, 0], { c: '#d2d7da', b: 0.0006 });
  for (let i = 0; i < 5; i++) { const x = -0.017 + i * 0.0085; g.tube(M.chrome, [[x, 0.15, -0.048 + (i % 2) * 0.012], [x, 0.05, -0.048 + (i % 2) * 0.012], [x, 0.022, -0.04 + (i % 2) * 0.008], [x, 0.0095, -0.022], [x, 0.0085, 0], [x, 0.0095, 0.022], [x, 0.022, 0.04 - (i % 2) * 0.008], [x, 0.05, 0.048 - (i % 2) * 0.012], [x, 0.15, 0.048 - (i % 2) * 0.012]], 0.003, { c: '#d9a07c', t: 12 }); }
  const half = [[-0.025, -0.0595], [0.0, -0.0595], [0.0, -0.0595], [0.025, -0.0595], [0.025, 0.0595], [-0.025, 0.0595], [-0.025, 0.02], [-0.021, 0.0], [-0.025, -0.02]].filter((p, i, a) => !i || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);
  for (let i = 0; i < 44; i++) g.poly(M.metal, half, [], 0.0005, [0, 0.043 + i * 0.0024, 0], { c: '#d4d9dc' });
  g.box(M.anod, [0.0505, 0.003, 0.12], [0, 0.1495, 0], { c: '#1d2024', b: 0.001 }); g.quad(M.coolerTop, [0.044, 0.112], [0, 0.15105, 0]);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) g.cyl(M.chrome, 0.006, 0.004, [-0.017 + i * 0.0085, 0.1525, s * (0.048 - (i % 2) * 0.012)], { c: '#d9a07c', dt: 0.003, t: 12 });
  const f = fan(g, 'cpufan', node, [0.0385, 0.0915, 0], [0, 0, -H], { rgb: true, meta: meta('cooler') });
  for (const s of [-1, 1]) g.tube(M.chrome, [[-0.024, 0.06, s * 0.0605], [0.026, 0.06, s * 0.0612], [0.0515, 0.04, s * 0.053], [0.0515, 0.143, s * 0.053], [0.026, 0.124, s * 0.0612], [-0.024, 0.124, s * 0.0605]], 0.0006, { t: 6 });
  const p = finish('cooler', g, node); p.meshes.push(...f.meshes); p.rotors.push(f.rotor); return p;
}

// ------------------------------------------------------------------ MÉMOIRE
function ram(root, id) {
  const node = new TransformNode(id, scene); node.parent = root; const g = new Geo();
  g.box(M.pcb, [0.0012, 0.0315, 0.1334], [0, 0.0158, 0], { b: 0.0001, c: '#ffffff' });
  for (const s of [-1, 1]) for (let k = 0; k < 74; k++) { const z = -0.0655 + k * 0.00177; if (Math.abs(z - 0.004) > 0.0016) g.box(M.gold, [0.0001, 0.0032, 0.0011], [s * 0.00065, 0.0021, z], { b: 0 }); }
  g.box(M.plastic, [0.0014, 0.004, 0.0016], [0, 0.0018, 0.004], { c: '#060707', b: 0 });
  for (const s of [-1, 1]) {
    g.box(M.anod, [0.0022, 0.025, 0.1325], [s * 0.0024, 0.0195, 0], { c: '#24282d', b: 0.0007 });
    for (let i = 0; i < 7; i++) g.box(M.anod, [0.0008, 0.0016, 0.036], [s * 0.0037, 0.0125 + i * 0.0026, -0.044], { c: '#3a4047', b: 0.0002 });
    g.quad(M.ramLabel, [0.05, 0.0165], [s * 0.00354, 0.0195, 0.036], { r: [-H, s > 0 ? -H : H, 0] });
  }
  g.box(M.rgb, [0.0046, 0.006, 0.128], [0, 0.0348, 0], { b: 0.0018 });
  return finish(id, g, node);
}

// ------------------------------------------------------------------ SSD M.2, PILE
function ssd(root) {
  const node = new TransformNode('ssd', scene); node.parent = root; const g = new Geo();
  g.box(M.pcb, [0.08, 0.0008, 0.022], [0, 0, 0], { b: 0.0001 }); g.box(M.plastic, [0.0135, 0.0013, 0.0145], [0.022, 0.001, 0], { c: '#17191b', b: 0.0002 });
  g.box(M.plastic, [0.0125, 0.0014, 0.0165], [0.0045, 0.001, 0], { c: '#121415', b: 0.0002 }); g.box(M.plastic, [0.0125, 0.0014, 0.0165], [-0.012, 0.001, 0], { c: '#121415', b: 0.0002 }); g.box(M.plastic, [0.008, 0.001, 0.01], [-0.026, 0.0009, 0], { c: '#121415', b: 0.0002 });
  g.quad(M.ssdLabel, [0.06, 0.0195], [-0.003, 0.00185, 0]);
  for (let i = 0; i < 36; i++) { const z = -0.009 + i * 0.0005; if (Math.abs(z - 0.0058) > 0.0008) g.box(M.gold, [0.0035, 0.0009, 0.00034], [0.0383, 0, z], { b: 0 }); }
  g.torus(M.gold, 0.0045, 0.0008, [-0.0395, 0.0002, 0], { t: 16 });
  return finish('ssd', g, node);
}
function battery(root) {
  const node = new TransformNode('battery', scene); node.parent = root; const g = new Geo();
  g.cyl(M.metal, 0.02, 0.0026, [0, 0.0016, 0], { c: '#d5d9db', t: 40 }); g.cyl(M.metal, 0.0185, 0.0004, [0, 0.0002, 0], { c: '#b9bec1', t: 40 }); g.quad(M.batLabel, [0.0172, 0.0172], [0, 0.00295, 0]);
  return finish('battery', g, node);
}

// ------------------------------------------------------------------ CARTE GRAPHIQUE
function gpu(root) {
  const node = new TransformNode('gpu', scene); node.parent = root; const g = new Geo();
  const x0 = -0.0925, x1 = 0.178, L = x1 - x0, xc = (x0 + x1) / 2;
  g.box(M.pcb, [L - 0.012, 0.098, 0.0016], [xc - 0.004, 0.06, 0], { b: 0.0002 });
  g.box(M.pcb, [0.0835, 0.0115, 0.0016], [0, 0.0055, 0], { b: 0.0002 });
  for (const s of [-1, 1]) for (let i = 0; i < 80; i++) { const x = -0.0405 + i * 0.00102; if (Math.abs(x + 0.0295) > 0.0014) g.box(M.gold, [0.0006, 0.0062, 0.0001], [x, 0.0036, s * 0.00086], { b: 0 }); }
  g.box(M.anod, [L - 0.006, 0.1, 0.0016], [xc, 0.062, 0.0032], { c: '#2a2e33', b: 0.0006 }); g.quad(M.gpuBack, [0.2, 0.08], [xc, 0.062, 0.0041], { r: [H, 0, 0] });
  // dissipateur
  for (let i = 0; i < 84; i++) g.box(M.metal, [0.0004, 0.092, 0.022], [x0 + 0.012 + i * 0.003, 0.061, -0.0135], { c: '#c4c9cd', b: 0 });
  for (let i = 0; i < 4; i++) g.tube(M.chrome, [[x0 + 0.02, 0.03 + i * 0.02, -0.012], [x1 - 0.012, 0.03 + i * 0.02, -0.012], [x1 - 0.004, 0.034 + i * 0.018, -0.012]], 0.003, { c: '#d9a07c' });
  // capot percé pour 2 ventilateurs
  const r = 0.0435, fx = [x0 + 0.068, x1 - 0.068], fy = 0.062;
  const sh = [[x0 + 0.004, 0.016], [x0 + 0.012, 0.008], [x1 - 0.018, 0.008], [x1, 0.026], [x1, 0.1], [x1 - 0.014, 0.114], [x0 + 0.02, 0.114], [x0 + 0.004, 0.1]];
  g.poly(M.plastic, sh, fx.map((x) => circle(x, fy, r, 56)), 0.008, [0, 0, -0.0425], { c: '#1e2125', r: [-H, 0, 0] });
  g.box(M.plastic, [L - 0.03, 0.002, 0.03], [xc, 0.1135, -0.0205], { c: '#1e2125', b: 0.0005 }); g.box(M.plastic, [L - 0.03, 0.002, 0.012], [xc, 0.0095, -0.031], { c: '#1e2125', b: 0.0005 }); g.box(M.plastic, [0.002, 0.075, 0.026], [x1 - 0.001, 0.063, -0.024], { c: '#1e2125', b: 0.0005 });
  g.box(M.anod, [0.012, 0.07, 0.002], [xc, fy, -0.0432], { c: '#8c939a', r: [0, 0, 0.5], b: 0.0006 });
  g.quad(M.gpuEdge, [0.11, 0.017], [xc - 0.012, 0.11465, -0.0195], { r: [0, 0, 0] });
  g.box(M.rgb, [0.11, 0.001, 0.0015], [xc - 0.012, 0.1145, -0.0305], { b: 0 });
  miniFit(g, 0.098, 0.103, -0.0145, 4);
  // équerre et sorties vidéo
  g.poly(M.metal, rect(0.006, -0.0425, 0.12, 0.006), [rect(0.022, -0.0035, 0.037, 0.0035), rect(0.044, -0.0035, 0.061, 0.0035), rect(0.068, -0.0035, 0.085, 0.0035), rect(0.092, -0.0035, 0.109, 0.0035), ...Array.from({ length: 11 }, (_, i) => rect(0.02 + i * 0.0085, -0.037, 0.0245 + i * 0.0085, -0.016))].map((h) => h), 0.0011, [x0, 0, 0], { c: '#d5dadd', r: [0, 0, H] });
  [[0.0295, 0.0135], [0.0525, 0.0155], [0.0765, 0.0155], [0.1005, 0.0155]].forEach(([y, w]) => { g.box(M.metal, [0.013, w, 0.0062], [x0 + 0.0065, y, 0], { c: '#a7adb2', b: 0.0004 }); g.box(M.plastic, [0.0004, w - 0.0022, 0.004], [x0 - 0.0001, y, 0], { c: '#08090a', b: 0 }); g.box(M.gold, [0.001, w - 0.005, 0.0009], [x0 - 0.0003, y, 0], { b: 0 }); });
  g.box(M.metal, [0.0115, 0.0011, 0.046], [x0 - 0.0052, 0.1205, -0.018], { c: '#d5dadd', b: 0.0002 });
  const f = fx.map((x, i) => fan(g, 'gpufan' + i, node, [x, fy, -0.037], [-H, 0, 0], { size: 0.0915, th: 0.012, blades: 11, meta: meta('gpu'), bc: '#30353b', sticker: M.gpuFanLabel }));
  const p = finish('gpu', g, node); f.forEach((q) => { p.meshes.push(...q.meshes); p.rotors.push(q.rotor); }); return p;
}

// ------------------------------------------------------------------ ALIMENTATION
function psu(root) {
  const node = new TransformNode('psu', scene); node.parent = root; const g = new Geo();
  const w = 0.14, h = 0.15, d = 0.086, c = '#1b1e21';
  g.box(M.paint, [w, 0.0014, d], [0, h / 2 - 0.0007, 0], { c }); g.box(M.paint, [w, 0.0014, d], [0, -h / 2 + 0.0007, 0], { c }); g.box(M.paint, [w, h, 0.0014], [0, 0, d / 2 - 0.0007], { c }); g.box(M.paint, [0.0014, h, d], [w / 2 - 0.0007, 0, 0], { c });
  g.box(M.plastic, [w - 0.006, h - 0.006, d - 0.032], [0, 0, 0.012], { c: '#0b0c0d', b: 0 });
  g.poly(M.paint, rect(-w / 2, -h / 2, w / 2, h / 2), [circle(0, 0, 0.062, 64)], 0.0014, [0, 0, -d / 2], { c, r: [-H, 0, 0] });
  const f = fan(g, 'psufan', node, [0, 0, -d / 2 + 0.0155], [-H, 0, 0], { meta: meta('psu') });
  for (let i = 1; i < 8; i++) g.torus(M.chrome, i * 0.0162, 0.0014, [0, 0, -d / 2 - 0.0008], { ax: 'z', c: '#4a4f55', t: 48 }); for (let i = 0; i < 2; i++) g.box(M.chrome, [0.128, 0.0016, 0.0016], [0, 0, -d / 2 - 0.0002], { c: '#4a4f55', r: [0, 0, i * H + PI / 4] });
  // face arrière : grille, prise C14, interrupteur
  const X = -w / 2; g.poly(M.paint, rect(-h / 2, -d / 2, h / 2, d / 2), [rect(-0.07, -0.038, 0.028, 0.038), rect(0.037, -0.03, 0.069, -0.004), rect(0.043, 0.008, 0.064, 0.028)], 0.0014, [X, 0, 0], { c, r: [0, 0, H] });
  g.quad(M.grille, [0.098, 0.076], [X + 0.0009, -0.021, 0], { r: [0, 0, H] }); g.b.get(M.grille).uvs = g.b.get(M.grille).uvs.map((v, i) => v * (i & 1 ? 0.076 : 0.098));
  g.box(M.plastic, [0.018, 0.0305, 0.0245], [X + 0.0115, 0.053, -0.017], { c: '#0d0e0f' }); for (const [y, z] of [[0.046, -0.02], [0.06, -0.02], [0.053, -0.0125]]) g.box(M.chrome, [0.012, 0.0016, 0.0045], [X + 0.0035, y, z], { b: 0.0003 });
  for (const s of [-1, 1]) { g.box(M.plastic, [0.004, 0.0015, 0.027], [X - 0.0008, 0.053 + s * 0.0168, -0.017], { c: '#0d0e0f' }); g.box(M.plastic, [0.004, 0.035, 0.0015], [X - 0.0008, 0.053, -0.017 + s * 0.0138], { c: '#0d0e0f' }); }
  // plaque des sorties modulaires
  const Y = w / 2; g.box(M.plastic, [0.0016, 0.13, 0.066], [Y + 0.0004, 0, 0], { c: '#101214' });
  // une rangée par câble, toutes au bord : boîtier couché, chaque fiche se voit et s'attrape du dessus
  miniFit(g, Y + 0.0005, 0.046, 0.026, 4, [0, 0, -H]); miniFit(g, Y + 0.0005, 0.046, 0.009, 4, [0, 0, -H]); miniFit(g, Y + 0.0005, 0.046, -0.008, 3, [0, 0, -H]); miniFit(g, Y + 0.0005, 0.035, -0.025, 12, [0, 0, -H]); miniFit(g, Y + 0.0005, 0.012, 0.026, 4, [0, 0, -H]); miniFit(g, Y + 0.0005, 0.012, -0.008, 3, [0, 0, -H]);
  g.quad(M.psuLabel, [0.13, 0.078], [0, h / 2 + 0.0002, 0]); g.quad(M.psuSide, [0.13, 0.06], [0, 0, d / 2 + 0.0002], { r: [H, 0, 0] });
  const p = finish('psu', g, node); p.meshes.push(...f.meshes); p.rotors.push(f.rotor);
  const sw = new TransformNode('psuSwitch', scene); sw.parent = node; sw.position.set(X + 0.0005, 0.0535, 0.018);
  const q = new Geo(); q.box(M.gloss, [0.0055, 0.0185, 0.0135], [0, 0, 0], { c: '#15171a', b: 0.0012 }); q.quad(M.swLabel, [0.0115, 0.0165], [-0.0029, 0, 0], { r: [-H, H, 0] }); q.box(M.ghostHit, [0.02, 0.026, 0.024], [-0.005, 0, 0], { b: 0 });
  p.switchMeshes = q.build('psuSwitch', sw, scene, { kind: 'psuSwitch' }); p.switch = sw;
  return p;
}

// ------------------------------------------------------------------ DISQUE DUR, VENTILATEUR, PLAQUE E/S, PANNEAU
function hdd(root) {
  const node = new TransformNode('hdd', scene); node.parent = root; const g = new Geo();
  g.box(M.metal, [0.147, 0.1016, 0.02], [0, 0, 0.0025], { c: '#7d8287', b: 0.0018 }); g.box(M.metal, [0.143, 0.0976, 0.0045], [0, 0, -0.0098], { c: '#c9ced1', b: 0.0012 });
  g.cyl(M.metal, 0.088, 0.001, [-0.02, 0, -0.0122], { ax: 'z', c: '#d8dcdf', t: 48 }); g.quad(M.hddLabel, [0.1, 0.083], [0.014, 0, -0.01285], { r: [-H, 0, 0] });
  for (const [x, y] of [[-0.067, 0.044], [0.067, 0.044], [-0.067, -0.044], [0.067, -0.044], [0, 0.044], [0, -0.044]]) { g.cyl(M.chrome, 0.0055, 0.0008, [x, y, -0.0123], { ax: 'z', c: '#999fa4', t: 14 }); g.cyl(M.plastic, 0.0026, 0.0003, [x, y, -0.0128], { ax: 'z', c: '#1a1b1c', t: 6 }); }
  g.box(M.pcbGreen, [0.09, 0.09, 0.0012], [-0.02, 0, 0.0131], { b: 0 }); for (const [x, y, s] of [[-0.03, 0.01, 0.014], [0, -0.02, 0.01], [-0.045, -0.025, 0.008]]) g.box(M.plastic, [s, s, 0.0014], [x, y, 0.0142], { c: '#111', b: 0.0002 });
  g.box(M.plastic, [0.007, 0.046, 0.006], [-0.0715, -0.018, 0.009], { c: '#0f1112' }); g.box(M.gold, [0.0016, 0.021, 0.0012], [-0.0755, -0.0275, 0.009], { b: 0 }); g.box(M.gold, [0.0016, 0.01, 0.0012], [-0.0755, -0.004, 0.009], { b: 0 });
  for (const y of [-1, 1]) g.box(M.plastic, [0.135, 0.004, 0.024], [0.004, y * 0.0525, 0], { c: '#2b6fb0', b: 0.001 }); // rails sans outil
  g.box(M.plastic, [0.05, 0.012, 0.006], [0.0, 0.0585, 0], { c: '#2b6fb0', b: 0.0015 });
  return finish('hdd', g, node);
}
function rearFan(root) { const node = new TransformNode('fan', scene); node.parent = root; const g = new Geo(); const f = fan(g, 'rearfan', node, [0, 0, 0], [0, 0, -H], { rgb: true, meta: meta('fan') }); const p = finish('fan', g, node); p.meshes.push(...f.meshes); p.rotors.push(f.rotor); return p; }

function ioshield(root) {
  const node = new TransformNode('ioshield', scene); node.parent = root; const g = new Geo();
  // plan (y,z) ; ports alignés sur ceux de la carte mère (z carte = z plaque + 0.0655, y carte = y + 0.0192)
  const q = (z, y, w, h) => rect(y - 0.0192 - h / 2, z - 0.0655 - w / 2, y - 0.0192 + h / 2, z - 0.0655 + w / 2);
  const holes = [q(0.134, 0.015, 0.0168, 0.0304), q(0.114, 0.0085, 0.0164, 0.0174), q(0.0935, 0.015, 0.0168, 0.0304), q(0.0735, 0.015, 0.0168, 0.0304), q(0.0535, 0.0085, 0.0164, 0.0174)];
  for (const dz of [0.0035, 0.0125, 0.0215]) for (const y of [0.0085, 0.0225]) holes.push(circle(y - 0.0192, dz - 0.0655, 0.0041, 18));
  g.poly(M.metal, rect(-0.0222, -0.0794, 0.0222, 0.0794), holes, 0.0004, [0, 0, 0], { c: '#cfd4d7', r: [0, 0, H] });
  for (const s of [-1, 1]) { g.box(M.metal, [0.005, 0.0008, 0.156], [0.0018, s * 0.0218, 0], { c: '#cfd4d7', b: 0.0002 }); g.box(M.metal, [0.005, 0.0436, 0.0008], [0.0018, 0, s * 0.079], { c: '#cfd4d7', b: 0.0002 }); }
  return finish('ioshield', g, node);
}
function panel(root) {
  const node = new TransformNode('panel', scene); node.parent = root; const g = new Geo();
  g.box(M.glass, [0.446, 0.004, 0.466], [0, 0, 0], { b: 0.0008 });
  const b = (w, d, x, z) => g.box(M.gloss, [w, 0.0006, d], [x, -0.0024, z], { c: '#08090a', b: 0 }); b(0.446, 0.014, 0, 0.226); b(0.446, 0.014, 0, -0.226); b(0.014, 0.44, -0.216, 0); b(0.014, 0.44, 0.216, 0);
  g.box(M.paint, [0.0016, 0.016, 0.466], [-0.2236, -0.006, 0], { c: '#1b1e21' });
  return finish('panel', g, node);
}

// ------------------------------------------------------------------ BOÎTIER
function chassis(root) {
  const g = new Geo(), c = '#2b2f33', c2 = '#4a5057'; // plateau gris moyen : l’intérieur reste lisible une fois les pièces sorties
  const wall = { bottom: new Geo(), top: new Geo(), front: new Geo(), rear: new Geo() }; // parois séparées : voir cutaway.js
  const W = 0.45, D = 0.47, HH = 0.219;
  g.box(M.paint, [W, 0.0015, D], [0, 0.0008, 0], { c });
  wall.top.box(M.paint, [W, HH, 0.0015], [0, HH / 2, D / 2 - 0.0008], { c }); wall.bottom.box(M.paint, [W, HH, 0.0015], [0, HH / 2, -D / 2 + 0.0008], { c });
  // grille supérieure
  wall.top.poly(M.paint, rect(-W / 2, 0, W / 2, HH), [], 0.001, [0, 0, D / 2 + 0.0002], { c, r: [-H, 0, 0] });
  // plateau carte mère avec passages de câbles
  g.poly(M.paint, rect(-0.2205, -0.137, 0.178, 0.234), [rect(0.038, 0.04, 0.062, 0.13), rect(0.038, -0.09, 0.062, 0.02), rect(-0.19, 0.2125, -0.13, 0.23), rect(-0.14, 0.075, -0.06, 0.165), rect(-0.06, 0.2125, 0.02, 0.23)], 0.0012, [0, 0.0262, 0], { c: c2 });
  for (const [z0, z1] of [[0.04, 0.13], [-0.09, 0.02]]) g.poly(M.rubber, rect(0.036, z0 - 0.002, 0.064, z1 + 0.002), [rect(0.041, z0 + 0.004, 0.059, z1 - 0.004)], 0.003, [0, 0.0277, 0], { c: '#0c0d0e' });
  for (const [x, z] of MB.holes) g.cyl(M.gold, 0.006, 0.0065, [x - 0.091, 0.0295, z + 0.0525], { t: 6 });
  // face arrière découpée : (y, z)
  const pci = Array.from({ length: 7 }, (_, i) => 0.0325 - i * 0.02032);

  wall.rear.poly(M.paint, rect(0, -D / 2, HH, D / 2), [rect(0.0308, 0.0405, 0.0762, 0.1965), circle(0.143, 0.13, 0.0565, 56), ...pci.map((z) => rect(0.043, z - 0.0062, 0.149, z + 0.0062)), [[0.0515, -0.2255], [0.1685, -0.2255], [0.1825, -0.2115], [0.1825, -0.1565], [0.1685, -0.1425], [0.0515, -0.1425], [0.0375, -0.1565], [0.0375, -0.2115]]], 0.0014, [-W / 2 + 0.0008, 0, 0], { c, r: [0, 0, H] });
  // équerres libres, retour pour vis
  pci.forEach((z, i) => { if (i !== 1 && i !== 2) { wall.rear.box(M.paint, [0.0012, 0.112, 0.0185], [-0.2215, 0.097, z], { c: '#2c3034' }); } });
  g.box(M.paint, [0.012, 0.0016, 0.15], [-0.2175, 0.1535, -0.028], { c });
  for (let i = 1; i < 6; i++) wall.rear.torus(M.chrome, i * 0.021, 0.0013, [-0.2246, 0.143, 0.13], { ax: 'x', c: '#3b4046', t: 40 }); for (let i = 0; i < 2; i++) wall.rear.box(M.chrome, [0.0014, 0.116, 0.0014], [-0.2242, 0.143, 0.13], { c: '#3b4046', r: [i * H + PI / 4, 0, 0] });
  // ouverture : rebords
  g.box(M.paint, [W, 0.0016, 0.012], [0, HH - 0.001, D / 2 - 0.006], { c }); g.box(M.paint, [W, 0.0016, 0.012], [0, HH - 0.001, -D / 2 + 0.006], { c }); g.box(M.paint, [0.012, 0.0016, D], [0.2, HH - 0.001, 0], { c });
  // cage disque
  for (const s of [-1, 1]) g.poly(M.paint, rect(0.03, 0.0262, 0.175, 0.135), [rect(0.05, 0.045, 0.095, 0.115), rect(0.11, 0.045, 0.155, 0.115)], 0.0012, [0, 0, -0.185 + s * 0.0165], { c: c2, r: [-H, 0, 0] });
  g.box(M.paint, [0.145, 0.0012, 0.034], [0.1025, 0.028, -0.185], { c: c2 });
  for (const z of [-0.2275, -0.1405]) g.box(M.rubber, [0.09, 0.006, 0.004], [-0.15, 0.031, z], { c: '#0c0d0e' });
  // support façade : cadre ventilateurs
  wall.front.poly(M.paint, rect(0, -D / 2, HH, D / 2), [circle(0.12, 0.13, 0.057, 48), circle(0.12, 0.004, 0.057, 48)], 0.0012, [0.206, 0, 0], { c, r: [0, 0, H] });
  // façade
  const X = 0.225; wall.front.push([X, HH / 2, 0], [0, 0, -H]); // plan : x local = -y, z = z, normale +X
  wall.front.quad(M.grille, [HH - 0.02, D - 0.02], [0, 0.006, 0]); { const u = wall.front.b.get(M.grille).uvs; for (let i = 0; i < u.length; i += 2) { u[i] *= HH; u[i + 1] *= D; } }
  wall.front.box(M.plastic, [HH, 0.012, 0.012], [0, 0.002, D / 2 - 0.006], { c, b: 0.003 }); wall.front.box(M.plastic, [HH, 0.012, 0.012], [0, 0.002, -D / 2 + 0.006], { c, b: 0.003 }); wall.front.box(M.plastic, [0.012, 0.012, D], [HH / 2 - 0.006, 0.002, 0], { c, b: 0.003 }); wall.front.box(M.plastic, [0.012, 0.012, D], [-HH / 2 + 0.006, 0.002, 0], { c, b: 0.003 });
  wall.front.pop();
  // pieds
  for (const x of [-0.17, 0.17]) for (const y of [0.03, 0.19]) wall.bottom.box(M.rubber, [0.05, 0.022, 0.014], [x, y, -D / 2 - 0.007], { c: '#101214', b: 0.003 });
  // connectique façade (dessus)
  g.box(M.plastic, [0.012, 0.11, 0.003], [0.2, 0.11, D / 2 + 0.0008], { c: '#0f1113' }); for (const y of [0.09, 0.11]) g.box(M.plastic, [0.0058, 0.0132, 0.0006], [0.2, y, D / 2 + 0.0025], { c: '#1467c9', b: 0 });
  const f = [0.13, 0.004].map((z, i) => fan(g, 'front' + i, root, [0.1925, 0.12, z], [0, 0, H], { rgb: true, meta: { kind: 'case' } }));
  const meshes = g.build('case', root, scene, { kind: 'case' }), walls = {};
  for (const k in wall) meshes.push(...(walls[k] = wall[k].build('case_' + k, root, scene, { kind: 'case' })));
  // bouton d'allumage
  const bn = new TransformNode('powerBtn', scene); bn.parent = root; bn.position.set(0.2, 0.18, D / 2 + 0.002);
  const b = new Geo(); b.cyl(M.anod, 0.0165, 0.004, [0, 0, 0], { ax: 'z', c: '#b9bfc4', t: 32 }); b.torus(M.powerLed, 0.018, 0.0014, [0, 0, 0.001], { ax: 'z', t: 32 }); b.box(M.ghostHit, [0.034, 0.034, 0.02], [0, 0, 0.004], { b: 0 });
  const bm = b.build('powerBtn', bn, scene, { kind: 'power' });
  return { meshes, walls, rotors: f.map((q) => q.rotor), button: bn, buttonMeshes: bm };
}

// ------------------------------------------------------------------ étiquettes
function labels() {
  M.ghostHit = pbr('hit', { alpha: 0.001, noShadow: true }); M.ghostHit.disableColorWrite = true; M.ghostHit.disableDepthWrite = true;
  M.rgb = pbr('rgb', { c: '#d9dee2', em: '#38d6ff', r: 0.35, noShadow: true }); M.rgb.emissiveIntensity = 0;
  M.bladeRgb = pbr('bladeRgb', { c: '#aab3b8', em: '#1d8fb5', r: 0.3 }); M.bladeRgb.emissiveIntensity = 0;
  M.powerLed = pbr('powerLed', { c: '#666a6e', em: '#ffffff', r: 0.4, noShadow: true }); M.powerLed.emissiveIntensity = 0;
  const dots = (bg, col, n, m, sz) => (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { if (Math.abs(i - n / 2) < n * 0.2 && Math.abs(j - m / 2) < m * 0.18) continue; c.fillStyle = col; c.fillRect(((i + 0.2) * w) / n, ((j + 0.2) * h) / m, (w / n) * sz, (h / m) * sz); } };
  M.lgaPins = label('lgaPins', 768, 920, dots('#1a1613', '#d8a94c', 40, 48, 0.5), { m: 0.7, r: 0.35 });
  M.lgaPads = label('lgaPads', 768, 920, dots('#1f4a37', '#e8c06a', 40, 48, 0.62), { m: 0.7, r: 0.3 });
  M.choke = label('choke', 64, 64, (c, w, h) => { c.fillStyle = '#33373b'; c.fillRect(0, 0, w, h); txt(c, 'R15', 32, 34, 26, { a: 'center', c: '#c8ccd0' }); });
  M.fanLabel = label('fanL', 256, 256, (c, w) => { c.fillStyle = '#101214'; c.fillRect(0, 0, w, w); c.fillStyle = '#d7dbde'; c.beginPath(); c.arc(128, 128, 122, 0, 7); c.fill(); txt(c, 'AÉRIS 120', 128, 92, 38, { c: '#15181b', a: 'center', w: 800 }); txt(c, 'DC 12V  0.18A  PWM', 128, 136, 20, { c: '#15181b', a: 'center' }); txt(c, '1200 tr/min', 128, 166, 20, { c: '#15181b', a: 'center' }); });
  M.gpuFanLabel = label('gfanL', 256, 256, (c, w) => { c.fillStyle = '#16191c'; c.fillRect(0, 0, w, w); c.strokeStyle = '#aab1b7'; c.lineWidth = 6; c.beginPath(); c.arc(128, 128, 96, 0, 7); c.stroke(); txt(c, 'VX', 128, 134, 92, { a: 'center', w: 800, c: '#d8dde1' }); });
  M.chipLabel = label('chipL', 512, 490, (c, w, h) => { c.fillStyle = '#33383d'; c.fillRect(0, 0, w, h); c.strokeStyle = '#59616a'; c.lineWidth = 10; for (let i = -6; i < 12; i++) { c.beginPath(); c.moveTo(i * 60, h); c.lineTo(i * 60 + 190, 0); c.stroke(); } c.fillStyle = '#33383d'; c.fillRect(0, 170, w, 150); txt(c, 'Z7-PRO', w / 2, 230, 96, { a: 'center', w: 800, c: '#dfe4e8', ls: 6 }); txt(c, 'CHIPSET', w / 2, 294, 30, { a: 'center', c: '#9aa2a9', ls: 8 }); }, { m: 0.6, r: 0.42 });
  M.coolerTop = label('coolT', 480, 1200, (c, w, h) => { c.fillStyle = '#1d2024'; c.fillRect(0, 0, w, h); c.save(); c.translate(w / 2, h / 2); c.rotate(-H); txt(c, 'AÉRIS', 0, -20, 130, { a: 'center', w: 800, c: '#cfd5da', ls: 14 }); txt(c, 'TOUR 120 · 5 CALODUCS', 0, 70, 44, { a: 'center', c: '#89919a', ls: 5 }); c.restore(); }, { m: 0.5, r: 0.4 });
  M.ramLabel = label('ramL', 900, 300, (c, w, h) => { c.fillStyle = '#e9ebec'; c.fillRect(0, 0, w, h); c.fillStyle = '#17191c'; c.fillRect(0, 0, w, 92); txt(c, 'FULGUR DDR5', 30, 48, 58, { w: 800 }); txt(c, '16 Go  6000 MT/s', 30, 138, 48, { c: '#17191c', w: 700 }); txt(c, 'CL36-38-38-80   1.35 V', 30, 196, 34, { c: '#17191c', w: 500 }); barcode(c, 620, 120, 240, 90, 12); txt(c, 'S/N F5-6000J3636', 30, 250, 28, { c: '#17191c', w: 500 }); });
  M.ssdLabel = label('ssdL', 1200, 390, (c, w, h) => { c.fillStyle = '#14171a'; c.fillRect(0, 0, w, h); c.fillStyle = '#e4572e'; c.fillRect(0, 0, 26, h); txt(c, 'COMÈTE N4', 70, 95, 100, { w: 800 }); txt(c, 'NVMe M.2 2280 · PCIe 4.0 x4', 70, 190, 46, { w: 500, c: '#c9ced3' }); txt(c, '1 To', w - 60, 105, 130, { w: 800, a: 'right' }); c.fillStyle = '#e9ebec'; c.fillRect(70, 245, 620, 110); barcode(c, 90, 258, 580, 84, 31); txt(c, '3.3V  2.8A', w - 60, 300, 44, { a: 'right', c: '#c9ced3', w: 500 }); });
  M.batLabel = label('batL', 256, 256, (c, w) => { c.fillStyle = '#d2d6d8'; c.fillRect(0, 0, w, w); const o = { a: 'center', c: 'rgba(60,64,68,.85)', w: 700 }; txt(c, '+', 128, 48, 70, o); txt(c, 'CR2032', 128, 122, 46, o); txt(c, 'LITHIUM', 128, 168, 26, o); txt(c, '3 V', 128, 206, 36, o); }, { m: 0.9, r: 0.35 });
  M.gpuBack = label('gpuB', 1600, 640, (c, w, h) => { c.fillStyle = '#2a2e33'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1e22'; for (let i = 0; i < 9; i++) c.fillRect(1010 + i * 56, 90, 26, h - 180); txt(c, 'VORTEX', 70, 270, 200, { w: 800, c: '#aeb6bd', ls: 10 }); txt(c, 'X70  12 Go', 78, 420, 90, { w: 500, c: '#79828a' }); }, { m: 0.6, r: 0.45 });
  M.gpuEdge = label('gpuE', 1320, 204, (c, w, h) => { c.fillStyle = '#1e2125'; c.fillRect(0, 0, w, h); txt(c, 'VORTEX X70', w / 2, h / 2 + 6, 130, { w: 800, a: 'center', c: '#e7ecef', ls: 12 }); });
  M.psuLabel = label('psuL', 1300, 780, (c, w, h) => {
    c.fillStyle = '#e8eaeb'; c.fillRect(0, 0, w, h); c.fillStyle = '#17191c'; c.fillRect(0, 0, w, 150); txt(c, 'VOLTA 750', 40, 78, 100, { w: 800 }); txt(c, 'ALIMENTATION ATX MODULAIRE', w - 40, 80, 36, { a: 'right', w: 500, c: '#c9ced3' });
    const T = (s, x, y, z = 34, q = {}) => txt(c, s, x, y, z, { c: '#17191c', ...q }); T('ENTRÉE  100-240 V~  10-5 A  50/60 Hz', 40, 200);
    const cols = ['+3.3V', '+5V', '+12V', '-12V', '+5Vsb'], a = ['20 A', '20 A', '62.5 A', '0.3 A', '3 A']; c.strokeStyle = '#17191c'; c.lineWidth = 3; c.strokeRect(40, 240, 1220, 230); cols.forEach((s, i) => { c.strokeRect(40 + i * 244, 240, 244, 230); T(s, 162 + i * 244, 295, 44, { a: 'center', w: 800 }); T(a[i], 162 + i * 244, 390, 40, { a: 'center', w: 500 }); });
    T('PUISSANCE TOTALE 750 W', 40, 525, 46, { w: 800 }); c.fillStyle = '#c9a227'; c.beginPath(); c.arc(1130, 630, 105, 0, 7); c.fill(); T('80 PLUS', 1130, 612, 40, { a: 'center', w: 800 }); T('GOLD', 1130, 656, 44, { a: 'center', w: 800 });
    c.fillStyle = '#f2c21a'; c.beginPath(); c.moveTo(40, 740); c.lineTo(110, 610); c.lineTo(180, 740); c.fill(); T('!', 110, 700, 90, { a: 'center', w: 800 }); T('DANGER : ne pas ouvrir.', 210, 655, 36, { w: 800 }); T('Tensions dangereuses à l’intérieur.', 210, 705, 32, { w: 500 });
  }, { r: 0.95 });
  M.psuSide = label('psuS', 1300, 600, (c, w, h) => { c.fillStyle = '#1b1e21'; c.fillRect(0, 0, w, h); txt(c, 'VOLTA', w / 2, h / 2 - 40, 230, { a: 'center', w: 800, c: '#d8dde1', ls: 24 }); txt(c, '750 W  GOLD', w / 2, h / 2 + 120, 70, { a: 'center', c: '#c9a227', ls: 10 }); });
  M.swLabel = label('swL', 128, 184, (c, w, h) => { c.fillStyle = '#15171a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.fillRect(60, 26, 8, 48); c.strokeStyle = '#fff'; c.lineWidth = 8; c.beginPath(); c.arc(64, 132, 22, 0, 7); c.stroke(); });
  M.hddLabel = label('hddL', 1000, 830, (c, w, h) => { c.fillStyle = '#eef0f0'; c.fillRect(0, 0, w, h); c.fillStyle = '#0f5f8f'; c.fillRect(0, 0, w, 210); txt(c, 'GRANIT', 45, 90, 118, { w: 800 }); txt(c, 'Disque dur 3,5 pouces', 48, 168, 40, { w: 500 }); const T = (s, y, z, q) => txt(c, s, 45, y, z, { c: '#15181b', w: q || 500 }); T('4 To', 310, 140, 800); T('7200 tr/min · 256 Mo cache · SATA 6 Gb/s', 420, 38); T('5 V 0.60 A   12 V 0.75 A', 480, 38); T('S/N  GRN4T-88K2-07F1', 540, 38); barcode(c, 45, 590, 620, 110, 77); T('Ne pas ouvrir : garantie annulée', 760, 32); });
}

export function buildPC(s, root) {
  scene = s; labels();
  const cs = chassis(root);
  const parts = {}; for (const p of [motherboard(root), cpu(root), cooler(root), ram(root, 'ram1'), ram(root, 'ram2'), ssd(root), battery(root), gpu(root), psu(root), hdd(root), rearFan(root), ioshield(root), panel(root)]) parts[p.id] = p;
  // boîte englobante propre à chaque pièce (repère local)
  for (const p of Object.values(parts)) {
    p.node.computeWorldMatrix(true); const inv = p.node.getWorldMatrix().clone().invert(); const lo = new Vector3(9, 9, 9), hi = new Vector3(-9, -9, -9);
    for (const m of p.meshes) { m.computeWorldMatrix(true); for (const v of m.getBoundingInfo().boundingBox.vectorsWorld) { const q = Vector3.TransformCoordinates(v, inv); lo.minimizeInPlace(q); hi.maximizeInPlace(q); } }
    p.lo = lo; p.hi = hi;
  }
  return { case: cs, parts };
}

// Emplacements : [pièce hôte, position, étapes d'approche depuis l'emplacement]
export const SLOT_POSE = {
  panel: ['case', [0, 0.2215, 0], [[0, 0.09, 0]]],
  ioshield: ['case', [-0.2215, 0.0535, 0.118], [[0.03, 0, 0], [0.05, 0.22, 0]]],
  motherboard: ['case', [-0.091, 0.0343, 0.0525], [[0.045, 0.06, 0], [0.045, 0.24, 0]]],
  psu: ['case', [-0.1505, 0.11, -0.184], [[0.004, 0, 0], [0.004, 0.2, 0]]],
  hdd: ['case', [0.105, 0.087, -0.185], [[0, 0.2, 0]]],
  fan: ['case', [-0.2085, 0.143, 0.13], [[0.028, 0, 0], [0.028, 0.17, 0]]],
  cpu: ['motherboard', [MB.cpu[0], 0.0024, MB.cpu[1]], [[0, 0.07, 0]]],
  cooler: ['motherboard', [MB.cpu[0], 0.0071, MB.cpu[1]], [[0, 0.12, 0]]],
  dimm1: ['motherboard', [MB.dimm[0], 0.003, MB.cpu[1]], [[0, 0.08, 0]]], dimm2: ['motherboard', [MB.dimm[1], 0.003, MB.cpu[1]], [[0, 0.08, 0]]],
  dimm3: ['motherboard', [MB.dimm[2], 0.003, MB.cpu[1]], [[0, 0.08, 0]]], dimm4: ['motherboard', [MB.dimm[3], 0.003, MB.cpu[1]], [[0, 0.08, 0]]],
  m2: ['motherboard', [MB.m2[0] - 0.003, 0.0036, MB.m2[1]], [[-0.012, 0.008, 0], [-0.012, 0.09, 0]]],
  cmos: ['motherboard', [MB.bat[0], 0.0036, MB.bat[1]], [[0, 0.05, 0]]],
  pcie: ['motherboard', [MB.pcie[0], 0.0055, MB.pcie[1]], [[0, 0.18, 0]]],
};
// Vis : [position, rotation] dans le repère de la pièce (axe Y = sortie de la vis)
export const SCREW_POSE = {
  panel: [-1, 1].map((s) => [[-0.2246, -0.007, s * 0.19], [0, 0, H]]),
  motherboard: MB.holes.map(([x, z]) => [[x, 0.0002, z], [0, 0, 0]]),
  cooler: [-1, 1].map((s) => [[0, 0.0152, s * 0.066], [0, 0, 0]]),
  ssd: [[[-0.0395, 0.0005, 0], [0, 0, 0]]],
  gpu: [[[-0.0982, 0.1212, -0.004], [0, 0, 0]], [[-0.0982, 0.1212, -0.0243], [0, 0, 0]]],
  psu: [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => [[-0.0742, a * 0.069, b * 0.0385], [0, 0, H]]),
  fan: [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => [[-0.0162, a * 0.0525, b * 0.0525], [0, 0, H]]),
};
