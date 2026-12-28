// Écran du PC (POST, BIOS, système) et tableau mural interactif (utile surtout en VR).
import { DynamicTexture, Texture, Color3 } from './babylon.js';
import { M, pbr, txt, canvasTex, FONT } from './materials.js';
import { Geo } from './geo.js';
import * as C from './cycle.js';
import * as R from './rules.js';

const MONO = 'Menlo,Consolas,"DejaVu Sans Mono",monospace';
export class PCScreen {
  constructor(scene, lab) { this.lab = lab; this.bios = false; this.last = ''; this.acc = 0; this.tex = new DynamicTexture('screenT', { width: 1280, height: 720 }, scene, true, Texture.TRILINEAR_SAMPLINGMODE); this.tex.anisotropicFilteringLevel = 8; M.screen = pbr('screenM', { c: '#050607', r: 0.2, emTex: this.tex, noShadow: true }); M.screen.emissiveIntensity = 1.15; this.draw(); }
  update(dt) { this.acc += dt; if (this.acc < 0.2) return; this.acc = 0; this.draw(); }
  phase() {
    const l = this.lab, b = l.boot; if (!l.s?.power || !b) return 'off'; const t = (performance.now() - l.bootAt) / 1000; if (!R.linked(l.s, 'hdmi') || b.screen === 'nosignal') return t > 1.5 ? 'nosignal' : 'black';
    if (t < 1.8) return 'black'; if (t < 4.2) return 'splash'; if (b.screen !== 'os') return b.screen; if (this.bios) return 'bios'; if (t < 7.4) return 'post'; if (t < 10.4) return 'load'; return 'desk';
  }
  sys() { const s = this.lab.s, b = this.lab.boot, t = Math.max(0, (performance.now() - this.lab.bootAt) / 1000); const base = b?.temp ?? 38; const cpu = b?.shutdown ? Math.min(103, 34 + t * 9) : 28 + (base - 28) * (1 - Math.exp(-t / 14)) + Math.sin(t) * 0.7; return { cpu, ram: ['ram1', 'ram2'].filter((r) => s.parts[r]).length * 16, rpm: s.cables.cpuFan ? 1180 + Math.sin(t * 1.3) * 14 : 0, sys: s.cables.sysFan && s.parts.fan ? 1010 + Math.sin(t) * 9 : 0, front: s.cables.frontFan ? 990 + Math.sin(t * 0.8) * 9 : 0, hdd: s.parts.hdd && R.linked(s, 'sataD') && R.linked(s, 'sataP'), cmos: s.parts.battery && !s.defects.battery }; }
  draw() {
    const p = this.phase(), c = this.tex.getContext(), W = 1280, HH = 720; if (p === this.last && ['off', 'black', 'noboot', 'pciepower', 'fanerror'].includes(p)) return; this.last = p;
    const T = (s, x, y, z = 24, o = {}) => txt(c, s, x, y, z, { w: 500, ...o }); c.fillStyle = '#000'; c.fillRect(0, 0, W, HH); const y = this.lab.s ? this.sys() : { cmos: true }, t = performance.now() / 1000, clock = y.cmos ? new Date() : new Date(2000, 0, 1, 0, Math.floor(t / 60) % 60);
    if (p === 'nosignal') { const x = 440 + Math.sin(t * 0.25) * 180, q = 330 + Math.cos(t * 0.3) * 140; c.fillStyle = '#1d3d8f'; c.fillRect(x, q, 400, 110); T('HDMI', x + 200, q + 36, 26, { a: 'center', w: 700 }); T('Aucun signal', x + 200, q + 74, 30, { a: 'center' }); }
    if (p === 'splash') { T('ATELIER', 640, 320, 110, { a: 'center', w: 800, ls: 18, c: '#e9edf0' }); T('Z7-PRO', 640, 410, 44, { a: 'center', c: '#f2b705', ls: 12 }); T('Appuyez sur Suppr pour ouvrir le BIOS', 640, 670, 22, { a: 'center', c: '#9aa3aa' }); }
    if (['post', 'fanerror', 'noboot', 'pciepower', 'overheat'].includes(p)) {
      const m = (s, i, o = {}) => T(s, 40, 50 + i * 34, 23, { f: MONO, c: '#d5dadd', ...o }); m('ATELIER UEFI BIOS v1.2  Z7-PRO', 0, { c: '#fff', w: 700 });
      if (p === 'pciepower') { T('VEUILLEZ ÉTEINDRE LE PC ET BRANCHER', 640, 320, 40, { a: 'center', w: 700 }); T('LE CÂBLE D’ALIMENTATION PCIe DE LA CARTE GRAPHIQUE.', 640, 380, 36, { a: 'center', w: 700 }); }
      else { m('Processeur : PRISMA Core P7-14700F, 14 cœurs', 2); m(`Mémoire    : ${y.ram} Go DDR5 (${R.dual(this.lab.s) ? 'double canal' : 'simple canal'})`, 3); m(`NVMe  M2_1 : ${this.lab.s.parts.ssd && !this.lab.s.defects.ssd ? 'COMÈTE N4 1 To' : 'aucun périphérique'}`, 4); m(`SATA 1     : ${y.hdd ? 'GRANIT 4 To' : 'aucun périphérique'}`, 5); m(`Graphique  : VORTEX X70 12 Go`, 6);
        if (!y.cmos) m('ERREUR CMOS : somme de contrôle invalide, date et heure réinitialisées', 8, { c: '#ffb020' });
        if (p === 'fanerror') { m('CPU Fan Error : ventilateur du processeur non détecté !', 10, { c: '#ff5a4a', w: 700 }); m('Démarrage interrompu pour protéger le processeur.', 11); }
        if (p === 'noboot') { m('Aucun périphérique de démarrage trouvé.', 10, { c: '#ff5a4a', w: 700 }); m('Insérez un disque système puis appuyez sur une touche_', 11); }
        if (p === 'overheat') { m(`Température CPU : ${y.cpu.toFixed(0)} °C`, 10, { c: y.cpu > 80 ? '#ff5a4a' : '#ffb020', w: 700 }); c.fillStyle = '#333'; c.fillRect(40, 440, 800, 26); c.fillStyle = y.cpu > 80 ? '#ff3b2a' : '#ffb020'; c.fillRect(40, 440, 8 * Math.min(100, y.cpu), 26); if (y.cpu > 85) m('SURCHAUFFE : arrêt de sécurité imminent', 13, { c: '#ff5a4a', w: 700 }); }
        if (p === 'post') m('Démarrage du système...', 10); }
    }
    if (p === 'bios') {
      const g = c.createLinearGradient(0, 0, 0, HH); g.addColorStop(0, '#101b2b'); g.addColorStop(1, '#070b12'); c.fillStyle = g; c.fillRect(0, 0, W, HH); c.fillStyle = '#f2b705'; c.fillRect(0, 0, W, 5); T('UEFI BIOS', 40, 52, 38, { w: 800 }); T(clock.toLocaleDateString('fr-FR') + '   ' + clock.toLocaleTimeString('fr-FR'), 1240, 52, 26, { a: 'right', c: y.cmos ? '#fff' : '#ffb020' });
      const box = (x, q, w, h, title) => { c.fillStyle = 'rgba(255,255,255,.055)'; c.fillRect(x, q, w, h); T(title, x + 22, q + 34, 23, { c: '#f2b705', w: 700 }); };
      box(40, 100, 580, 250, 'Processeur et mémoire'); T('PRISMA Core P7-14700F', 62, 180, 26); T(`Température : ${y.cpu.toFixed(0)} °C`, 62, 222, 26, { c: y.cpu > 65 ? '#ffb020' : '#7fe0a0' }); T(`Mémoire : ${y.ram} Go DDR5-6000`, 62, 264, 26); T(R.dual(this.lab.s) ? 'Double canal A2 + B2' : 'Simple canal', 62, 306, 26, { c: R.dual(this.lab.s) ? '#7fe0a0' : '#ffb020' });
      box(660, 100, 580, 250, 'Ventilateurs (tr/min)');[['CPU_FAN', y.rpm], ['SYS_FAN1  arrière', y.sys], ['SYS_FAN2  avant', y.front]].forEach(([a, b], i) => { T(a, 682, 182 + i * 48, 26); T(b ? b.toFixed(0) : 'non détecté', 1215, 182 + i * 48, 26, { a: 'right', c: b ? '#7fe0a0' : '#ff6a5a' }); });
      box(40, 380, 1200, 220, 'Ordre de démarrage et stockage'); T('1.  NVMe  COMÈTE N4 1 To  (système)', 62, 465, 26); T(y.hdd ? '2.  SATA1  GRANIT 4 To  (données)' : '2.  SATA1  aucun périphérique', 62, 510, 26, { c: y.hdd ? '#fff' : '#ff6a5a' }); T('Lecture seule dans ce TP. Appuyez de nouveau sur « BIOS » pour quitter et démarrer.', 40, 660, 24, { c: '#9fb0c4' });
    }
    if (p === 'load') { T('ATELIER', 640, 300, 70, { a: 'center', w: 800, ls: 10 }); for (let i = 0; i < 8; i++) { const a = i * 0.785 + t * 4; c.fillStyle = `rgba(255,255,255,${0.15 + (i / 8) * 0.85})`; c.beginPath(); c.arc(640 + Math.cos(a) * 34, 450 + Math.sin(a) * 34, 5, 0, 7); c.fill(); } }
    if (p === 'desk') {
      const g = c.createLinearGradient(0, 0, W, HH); g.addColorStop(0, '#0f4c5c'); g.addColorStop(0.6, '#2c7a7b'); g.addColorStop(1, '#e8a33d'); c.fillStyle = g; c.fillRect(0, 0, W, HH); c.fillStyle = 'rgba(10,18,22,.75)'; c.fillRect(0, 676, W, 44); T(clock.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + '  ' + clock.toLocaleDateString('fr-FR'), 1255, 699, 20, { a: 'right' }); c.fillStyle = '#f2b705'; c.fillRect(18, 687, 22, 22);
      c.fillStyle = '#f7f8f8'; c.fillRect(150, 60, 980, 570); c.fillStyle = '#1b2327'; c.fillRect(150, 60, 980, 48); T('Informations système', 172, 85, 23, { w: 600 }); T('×', 1100, 84, 30);
      const k = { c: '#1b2327' }, W2 = this.lab.boot.warnings; T(W2.length ? 'Le PC démarre, avec des points à corriger' : 'Tout fonctionne : montage réussi', 180, 150, 32, { c: W2.length ? '#a85b00' : '#12703f', w: 800 });
      [['Processeur', 'PRISMA Core P7-14700F'], ['Mémoire', `${y.ram} Go DDR5, ${R.dual(this.lab.s) ? 'double canal' : 'simple canal'}`], ['Graphique', 'VORTEX X70 12 Go'], ['Système (C:)', 'COMÈTE N4 1 To'], ['Données (D:)', y.hdd ? 'GRANIT 4 To' : 'non détecté'], ['Température CPU', `${y.cpu.toFixed(0)} °C`], ['Ventilateur CPU', `${y.rpm.toFixed(0)} tr/min`]].forEach(([a, b], i) => { T(a, 180, 205 + i * 34, 23, { c: '#5b666c' }); T(b, 430, 205 + i * 34, 23, { ...k, w: 600 }); });
      W2.slice(0, 5).forEach((w, i) => T('•  ' + w.text, 180, 462 + i * 32, 21, { c: '#a85b00', w: 600 }));
    }
    this.tex.update(true);
  }
}

export class Board {
  constructor(scene, lab, actions) {
    this.lab = lab; this.act = actions; this.tex = new DynamicTexture('boardT', { width: 1536, height: 896 }, scene, true, Texture.TRILINEAR_SAMPLINGMODE); this.tex.anisotropicFilteringLevel = 8; const m = pbr('boardM', { c: '#050607', r: 0.35, emTex: this.tex, noShadow: true }); m.emissiveIntensity = 0.95;
    const g = new Geo(); g.quad(m, [1.3, 0.758], [0, 0, 0], { r: [-Math.PI / 2, 0, 0] }); this.mesh = g.build('board', null, scene, { kind: 'board' })[0]; this.mesh.position.set(0.83, 1.78, 0.577); this.msg = null; this.zones = []; this.dirty = true;
    for (const e of ['change', 'table']) lab.on(e, () => (this.dirty = true)); lab.on('msg', (t, k) => { this.msg = { t, k, at: performance.now() }; this.dirty = true; }); lab.on('tool', () => (this.dirty = true));
  }
  update() { if (this.msg && performance.now() - this.msg.at > 9000) { this.msg = null; this.dirty = true; } if (this.dirty) { this.dirty = false; this.draw(); } }
  wrap(c, s, x, y, w, size, lh, o) { c.font = `${o.w || 500} ${size}px ${FONT}`; let l = ''; for (const k of s.split(' ')) { if (c.measureText(l + k).width > w && l) { txt(c, l.trim(), x, y, size, o); y += lh; l = ''; c.font = `${o.w || 500} ${size}px ${FONT}`; } l += k + ' '; } if (l.trim()) { txt(c, l.trim(), x, y, size, o); y += lh; } return y; }
  draw() {
    const c = this.tex.getContext(), W = 1536, HH = 896, s = this.lab.s, cur = this.lab.current(); this.zones = []; c.fillStyle = '#f3f2ed'; c.fillRect(0, 0, W, HH); c.fillStyle = '#1b2023'; c.fillRect(0, 0, W, 92);
    txt(c, `Table ${(this.table?.() ?? 0) + 1} : ${this.lab.mode === 'instruction' ? 'dans le processeur' : 'montage d’un PC'}`, 36, 48, 42, { w: 700 }); txt(c, ({ libre: 'Atelier libre', demontage: 'Démontage guidé', montage: 'Montage guidé', panne: 'Dépannage', examen: 'Évaluation', instruction: 'Trajet d’une instruction' })[this.lab.mode], W - 36, 48, 36, { a: 'right', c: '#f2b705', w: 700 });
    let y = 150; const k = { c: '#1b2023' }, tu = this.coach?.view(true);
    if (tu) { txt(c, tu.kicker, 36, y, 30, { c: tu.ok ? '#12703f' : '#6a7378', w: 600 }); c.fillStyle = '#d9d7cf'; c.fillRect(460, y - 7, 500, 12); c.fillStyle = '#e09600'; c.fillRect(460, y - 7, 500 * tu.part, 12); y = this.wrap(c, tu.title, 36, y + 60, 930, 46, 54, { ...k, w: 700 }); this.wrap(c, tu.text, 36, y, 930, 30, 38, { c: '#4c555a' }); }
    else if (cur && cur.step) { txt(c, `Étape ${cur.i + 1} sur ${cur.n}`, 36, y, 30, { c: '#6a7378', w: 600 }); c.fillStyle = '#d9d7cf'; c.fillRect(260, y - 7, 640, 12); c.fillStyle = '#e09600'; c.fillRect(260, y - 7, (640 * cur.i) / cur.n, 12); y = this.wrap(c, cur.step.text, 36, y + 66, 930, 54, 62, { ...k, w: 700 }); y = this.wrap(c, cur.step.why || '', 36, y + 4, 930, 32, 42, { c: '#4c555a' }); }
    else if (cur) this.wrap(c, 'Toutes les étapes sont terminées. Bravo !', 36, y + 60, 930, 54, 62, { ...k, w: 700 });
    else if (this.lab.cycle) { const cy = this.lab.cycle, st = C.stepOf(cy); if (st) { txt(c, `${C.PROGRAM[st.i].text}  ·  ${C.PHASES[st.phase]}`, 36, y, 30, { c: '#6a7378', w: 600 }); y = this.wrap(c, st.ask, 36, y + 60, 930, 44, 54, { ...k, w: 700 }); if (C.guidance(st)) this.wrap(c, C.pathText(st), 36, y + 6, 930, 32, 42, { c: '#4c555a' }); } else this.wrap(c, 'Programme terminé : la case 202 contient 12.', 36, y + 60, 930, 54, 62, { ...k, w: 700 }); }
    else { const t = this.lab.mode === 'panne' ? this.lab.fault?.text + ' Trouvez la cause, réparez, puis rallumez.' : this.lab.mode === 'examen' ? 'Remontez entièrement le PC, sans aide, puis démarrez-le.' : 'Démontez, remontez et testez librement. Passez la main sur une pièce pour connaître son rôle.'; this.wrap(c, t, 36, y + 40, 930, 44, 56, { ...k, w: 600 }); }
    const n = Object.values(s.parts).filter(Boolean).length, v = Object.values(s.screws).filter(Boolean).length, q = Object.keys(R.CABLES).filter((k) => R.linked(s, k)).length; if (this.lab.cycle) txt(c, `Transferts ${this.lab.cycle.k}/${this.lab.cycle.steps.length}`, 36, 560, 32, { c: '#4c555a', w: 600 }); else txt(c, `Pièces ${n}/13     Vis ${v}/${R.SCREW_IDS.length}     Câbles ${q}/11`, 36, 560, 32, { c: '#4c555a', w: 600 });
    if (this.msg) { const col = { danger: '#b3261e', warn: '#9a5b00', esd: '#9a5b00', ok: '#12703f', info: '#22506e' }[this.msg.k] || '#22506e'; c.fillStyle = col; c.fillRect(36, 430, 930, 96); this.wrap(c, this.msg.t, 56, 460, 890, 30, 36, { c: '#fff', w: 600 }); }
    const B = (id, t, x, yy, w, h, on, col, z = 29) => { this.zones.push({ id, x, y: yy, w, h }); c.fillStyle = on ? '#e09600' : col || '#2c3438'; c.beginPath(); c.roundRect(x, yy, w, h, 12); c.fill(); txt(c, t, x + w / 2, yy + h / 2 + 2, z, { a: 'center', w: 700, c: on ? '#1b2023' : '#fff' }); };
    if (!this.lab.cycle) { txt(c, 'Outils', 1010, 140, 28, { c: '#6a7378' }); Object.entries(R.TOOLS).forEach(([id, t], i) => B('tool:' + id, t, 1010 + (i % 2) * 248, 166 + Math.floor(i / 2) * 84, 238, 72, this.lab.tool === id)); B('strap', s.strap ? 'Bracelet : porté' : 'Mettre le bracelet', 1010, 334, 486, 72, s.strap); B('tilt', s.upright ? 'Coucher le boîtier' : 'Redresser le boîtier', 1010, 434, 486, 72); B('power', s.power ? 'Éteindre le PC' : 'Allumer le PC', 1010, 518, 486, 72, s.power, '#12703f'); }
    txt(c, 'Séances', 36, 634, 28, { c: '#6a7378' });[['libre', 'Libre'], ['demontage', 'Démontage'], ['montage', 'Montage'], ['panne', 'Dépannage'], ['examen', 'Évaluation'], ['instruction', 'Instruction']].forEach(([id, t], i) => B('mode:' + id, t, 36 + i * 157, 660, 149, 76, this.lab.mode === id, null, 24)); if (tu) tu.b.filter((b) => b.id !== 'tuto:montrer').forEach((b, i) => B(b.id, b.label, 36 + i * 314, 752, 306, 76, b.pri)); else B(...(this.lab.cycle ? ['tuto', 'Tutoriel : comment faire ?'] : ['mode:tuto', 'Tutoriel : apprendre les gestes']), 36, 752, 620, 76); B('hint', 'Indice', 1010, 660, 238, 76); B(...(this.lab.cycle ? ['demo', 'Dérouler'] : ['check', 'Contrôler']), 1258, 660, 238, 76);
    this.tex.update(true);
  }
  click(uv) { const x = uv.x * 1536, y = (1 - uv.y) * 896; const z = this.zones.find((q) => x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h); if (z) this.act(z.id); return !!z; }
}
