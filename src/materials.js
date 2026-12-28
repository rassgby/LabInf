import { PBRMaterial, Color3, DynamicTexture, Texture, Material } from './babylon.js';
import { rng } from './geo.js';
import { enPartant } from './vie.js';

export const M = {};
let scene;
const hex = (h) => Color3.FromHexString(h).toLinearSpace();
export const FONT = '"Avenir Next","Segoe UI",Roboto,Helvetica,Arial,sans-serif';

export function canvasTex(name, w, h, draw, o = {}) {
  const t = new DynamicTexture(name, { width: w, height: h }, scene, true, Texture.TRILINEAR_SAMPLINGMODE);
  const c = t.getContext();
  c.fillStyle = o.bg || '#000'; if (!o.alpha) c.fillRect(0, 0, w, h);
  draw(c, w, h);
  t.update(true);
  t.anisotropicFilteringLevel = 8;
  t.hasAlpha = !!o.alpha;
  if (o.scale) { t.wrapU = t.wrapV = Texture.WRAP_ADDRESSMODE; t.uScale = o.scale[0]; t.vScale = o.scale[1]; }
  return t;
}
/** Carte de normales calculée depuis une carte de hauteur dessinée au canvas */
export function normalTex(name, w, h, draw, k = 2, o = {}) {
  return canvasTex(name, w, h, (c) => {
    c.fillStyle = '#808080'; c.fillRect(0, 0, w, h);
    draw(c, w, h);
    const s = c.getImageData(0, 0, w, h), S = s.data, d = c.createImageData(w, h), D = d.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const at = (X, Y) => S[(((Y + h) % h) * w + ((X + w) % w)) * 4] / 255;
      const dx = (at(x - 1, y) - at(x + 1, y)) * k, dy = (at(x, y + 1) - at(x, y - 1)) * k;
      const l = 1 / Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
      D[i] = (dx * l * 0.5 + 0.5) * 255; D[i + 1] = (dy * l * 0.5 + 0.5) * 255; D[i + 2] = (l * 0.5 + 0.5) * 255; D[i + 3] = 255;
    }
    c.putImageData(d, 0, 0);
  }, o);
}
export function pbr(name, o = {}) {
  const m = new PBRMaterial(name, scene);
  m.albedoColor = hex(o.c || '#ffffff');
  m.metallic = o.m ?? 0; m.roughness = o.r ?? 0.5;
  if (o.tex) { m.albedoTexture = o.tex; if (o.alphaTest) { m.transparencyMode = Material.MATERIAL_ALPHATEST; m.alphaCutOff = 0.5; m.backFaceCulling = false; m.twoSidedLighting = true; } }
  if (o.bump) { m.bumpTexture = o.bump; m.bumpTexture.level = o.bl ?? 1; }
  if (o.emTex) { m.emissiveTexture = o.emTex; m.emissiveColor = Color3.White(); }
  if (o.em) m.emissiveColor = hex(o.em);
  if (o.ei != null) m.emissiveIntensity = o.ei;
  if (o.alpha != null) { m.alpha = o.alpha; m.transparencyMode = Material.MATERIAL_ALPHABLEND; m.noShadow = true; }
  if (o.coat) { m.clearCoat.isEnabled = true; m.clearCoat.intensity = o.coat; m.clearCoat.roughness = 0.12; }
  if (o.noShadow) m.noShadow = true;
  m.maxSimultaneousLights = 4;
  return m;
}
/** Étiquette imprimée (dessin au canvas) */
export function label(name, w, h, draw, o = {}) {
  return pbr(name, { r: o.r ?? 0.42, m: o.m ?? 0, tex: canvasTex(name + 'T', w, h, draw, o), noShadow: true });
}
export function txt(c, s, x, y, size, o = {}) {
  c.font = `${o.w || 600} ${size}px ${o.f || FONT}`; c.fillStyle = o.c || '#fff'; c.textAlign = o.a || 'left'; c.textBaseline = o.bl || 'middle';
  if (o.ls && 'letterSpacing' in c) c.letterSpacing = o.ls + 'px';
  c.fillText(s, x, y);
  if ('letterSpacing' in c) c.letterSpacing = '0px';
}
export function barcode(c, x, y, w, h, seed = 1, col = '#111') {
  const r = rng(seed); c.fillStyle = col;
  for (let i = 0; i < w;) { const b = 1 + Math.floor(r() * 4); c.fillRect(x + i, y, b, h); i += b + 1 + Math.floor(r() * 4); }
}

export function initMaterials(s) {
  scene = s; enPartant(() => { for (const k in M) delete M[k]; });
  const R = rng(7);
  const grain = (n, a, sz = 1) => (c, w, h) => { for (let i = 0; i < n; i++) { const v = Math.floor(128 + (R() - 0.5) * a); c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(R() * w, R() * h, sz + R() * sz, sz + R() * sz); } };
  const fine = normalTex('fineN', 256, 256, grain(26000, 110), 1.1, { scale: [40, 40] });
  const brushed = normalTex('brushN', 256, 256, (c, w, h) => { for (let i = 0; i < 2600; i++) { const v = Math.floor(128 + (R() - 0.5) * 70); c.fillStyle = `rgba(${v},${v},${v},.6)`; c.fillRect(0, R() * h, w, 1); } }, 0.9, { scale: [22, 22] });

  M.plastic = pbr('plastic', { r: 0.46, bump: fine, bl: 0.35 });
  M.gloss = pbr('gloss', { r: 0.16, coat: 0.6 });
  M.rubber = pbr('rubber', { r: 0.85, bump: fine, bl: 0.6 });
  M.paint = pbr('paint', { r: 0.52, bump: fine, bl: 0.7, m: 0.1 });       // acier thermolaqué
  M.metal = pbr('metal', { m: 1, r: 0.34, bump: brushed, bl: 0.5 });
  M.anod = pbr('anod', { m: 0.85, r: 0.42, bump: fine, bl: 0.5 });         // aluminium anodisé
  M.chrome = pbr('chrome', { m: 1, r: 0.14 });
  M.gold = pbr('gold', { m: 1, r: 0.28, c: '#e8b75a' });
  M.copper = pbr('copper', { m: 1, r: 0.28, c: '#d98a5f' });
  M.sleeve = pbr('sleeve', { r: 0.72, bump: normalTex('sleeveN', 64, 64, (c, w, h) => { for (let i = -64; i < 128; i += 8) { c.strokeStyle = '#d0d0d0'; c.lineWidth = 3; c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 64, 64); c.stroke(); c.strokeStyle = '#404040'; c.beginPath(); c.moveTo(i + 64, 0); c.lineTo(i, 64); c.stroke(); } }, 1.5, { scale: [3, 260] }), bl: 0.7 });
  M.glass = pbr('glass', { c: '#0b0f12', r: 0.04, alpha: 0.2 }); M.glass.backFaceCulling = false;
  M.paste = pbr('paste', { c: '#9aa0a3', r: 0.38, m: 0.3 });
  M.pasteDry = pbr('pasteDry', { c: '#8b8d8c', r: 0.8, m: 0.1 });

  const grille = canvasTex('grilleT', 256, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.fillStyle = '#17191b'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-out';
    const hexa = (x, y, r) => { c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(x + r * Math.cos(Math.PI / 6 + i * Math.PI / 3), y + r * Math.sin(Math.PI / 6 + i * Math.PI / 3)); c.fill(); };
    const p = 64, q = 64; for (let j = -1; j < 5; j++) for (let i = -1; i < 5; i++) hexa(i * p + (j & 1 ? p / 2 : 0) + 16, j * q, 29);
    c.globalCompositeOperation = 'source-over';
  }, { alpha: true, scale: [1 / 0.0165, 1 / 0.0165] });
  M.grille = pbr('grille', { r: 0.5, m: 0.2, tex: grille, alphaTest: true });

  // ------- circuits imprimés génériques -------
  M.pcb = pbr('pcb', { r: 0.38, tex: canvasTex('pcbT', 1024, 512, (c, w, h) => traces(c, w, h, 260, '#0c1512', '#14231d', 3), { scale: [6, 12] }) });
  M.pcbGreen = pbr('pcbGreen', { r: 0.36, tex: canvasTex('pcbGT', 512, 512, (c, w, h) => traces(c, w, h, 150, '#0d3b26', '#145434', 5), { scale: [9, 9] }) });

  // ------- pièce -------
  M.wall = pbr('wall', { c: '#e4e2dc', r: 0.92, bump: normalTex('wallN', 512, 512, grain(30000, 60, 2), 1, { scale: [2.5, 2.5] }), bl: 0.18 });
  M.wood = pbr('wood', { r: 0.42, coat: 0.25, tex: canvasTex('woodT', 2048, 1024, wood, { scale: [0.75, 1.3] }) });
  M.floor = pbr('floor', { r: 0.42, tex: canvasTex('floorT', 1024, 1024, floor, { scale: [0.8, 0.8] }) });
  M.ceil = pbr('ceil', { c: '#f1f0ec', r: 0.95 });
  M.led = pbr('led', { c: '#000000', em: '#ffffff', noShadow: true }); M.led.emissiveIntensity = 7;
  M.mat = pbr('esdmat', { r: 0.82, bump: fine, bl: 0.5, tex: canvasTex('matT', 2048, 1240, esdMat) });
  M.ghost = pbr('ghost', { c: '#37c8ff', em: '#1d9fe0', alpha: 0.32, r: 0.6 });
  M.ghostOk = pbr('ghostOk', { c: '#58e08a', em: '#2fc46a', alpha: 0.42, r: 0.6 });
  M.guide = pbr('guide', { c: '#000000', em: '#ffc21a', alpha: 0.9 }); M.guide.emissiveIntensity = 1.6;
  M.hole = pbr('hole', { c: '#000000', em: '#ff8a00', noShadow: true }); M.hole.emissiveIntensity = 1.8;
  for (const m of [M.ghost, M.ghostOk, M.guide, M.hole]) m.disableLighting = false;
}

function traces(c, w, h, n, bg, fg, seed, lw = 2) {
  const r = rng(seed); c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.strokeStyle = fg; c.lineWidth = lw; c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    let x = r() * w, y = r() * h; const k = 1 + Math.floor(r() * 5);
    let a = Math.floor(r() * 8) * Math.PI / 4; const L = [];
    for (let s = 0; s < 4; s++) { const l = 15 + r() * 110; L.push([x, y]); x += Math.cos(a) * l; y += Math.sin(a) * l; a += (r() < 0.5 ? 1 : -1) * Math.PI / 4; }
    for (let q = 0; q < k; q++) { c.beginPath(); L.forEach((p) => c.lineTo(p[0] + q * lw * 2.2, p[1] + q * lw * 2.2)); c.stroke(); }
    c.fillStyle = fg; c.beginPath(); c.arc(L[0][0], L[0][1], lw * 1.8, 0, 7); c.fill(); c.fillStyle = bg; c.beginPath(); c.arc(L[0][0], L[0][1], lw * 0.8, 0, 7); c.fill();
  }
}
export { traces };

function wood(c, w, h) {
  const r = rng(21); c.fillStyle = '#b98f63'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 1500; i++) {
    const y = r() * h, a = 0.03 + r() * 0.1; c.strokeStyle = r() < 0.6 ? `rgba(96,60,30,${a})` : `rgba(235,200,150,${a})`; c.lineWidth = 0.5 + r() * 2.4;
    const f = 1 + r() * 2, p = r() * 6, A = 2 + r() * 7; c.beginPath();
    for (let x = 0; x <= w; x += 32) c.lineTo(x, y + Math.sin((x / w) * Math.PI * 2 * Math.round(f) + p) * A); c.stroke();
  }
  for (let i = 1; i < 6; i++) { c.fillStyle = 'rgba(60,35,15,.35)'; c.fillRect(0, (i * h) / 6, w, 1.5); }
}
function floor(c, w, h) {
  const r = rng(5); c.fillStyle = '#8f9294'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 26000; i++) { const v = 110 + r() * 90; c.fillStyle = `rgba(${v},${v},${v + 3},.5)`; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
  c.strokeStyle = 'rgba(60,62,64,.6)'; c.lineWidth = 3; c.strokeRect(0, 0, w / 2, h / 2); c.strokeRect(w / 2, 0, w / 2, h / 2); c.strokeRect(0, h / 2, w / 2, h / 2); c.strokeRect(w / 2, h / 2, w / 2, h / 2);
}
function esdMat(c, w, h) {
  c.fillStyle = '#274a63'; c.fillRect(0, 0, w, h);
  const r = rng(9); for (let i = 0; i < 30000; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},.05)`; c.fillRect(r() * w, r() * h, 2, 2); }
  c.strokeStyle = 'rgba(190,215,230,.13)'; c.lineWidth = 2;
  for (let x = 0; x < w; x += 107.8) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
  for (let y = 0; y < h; y += 107.8) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  c.strokeStyle = 'rgba(214,230,240,.55)'; c.lineWidth = 5; c.strokeRect(24, 24, w - 48, h - 48);
  // symbole ESD
  c.save(); c.translate(w - 330, 82); c.fillStyle = '#f2c21a'; c.beginPath(); c.moveTo(0, 34); c.lineTo(38, -32); c.lineTo(76, 34); c.fill();
  c.strokeStyle = '#1c2a33'; c.lineWidth = 6; c.beginPath(); c.moveTo(22, 24); c.lineTo(52, -2); c.stroke(); c.restore();
  txt(c, 'TAPIS', w - 235, 68, 30, { c: '#d9e6ee', w: 700 }); txt(c, 'ANTISTATIQUE', w - 235, 100, 24, { c: '#d9e6ee', w: 500 });
}
