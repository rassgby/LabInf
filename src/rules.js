// Règles métier du TP : état du PC, contraintes de montage, démarrage, diagnostic.
// Aucun code 3D ici : ce module est testé seul (npm test).

export const PARTS = {
  panel: { name: 'Panneau latéral', slots: ['panel'], spec: 'Verre trempé 4 mm, 2 vis moletées', role: 'Ferme le boîtier, guide le flux d’air et protège les composants de la poussière.', tip: 'Le verre trempé se brise par les coins : posez-le à plat, jamais debout sur du carrelage.' },
  ioshield: { name: 'Plaque d’E/S (I/O shield)', slots: ['ioshield'], spec: 'Acier, découpe propre à la carte mère', role: 'Habille l’ouverture arrière autour des ports et limite les perturbations électromagnétiques.', tip: 'À clipser AVANT la carte mère : c’est l’oubli le plus fréquent au montage.' },
  motherboard: { name: 'Carte mère ATX', slots: ['motherboard'], esd: true, spec: 'ATX 305 × 244 mm, socket LGA1700, 4 × DDR5, 2 × PCIe x16, 1 × M.2', role: 'Relie tous les composants entre eux et distribue l’alimentation.', tip: 'Vissez en étoile, sans forcer, sur les 9 entretoises. Tenez-la par les bords.' },
  cpu: { name: 'Processeur (CPU)', slots: ['cpu'], esd: true, spec: 'LGA1700, 14 cœurs, 5,3 GHz, 125 W, sans circuit graphique intégré', role: 'Exécute les instructions des programmes.', tip: 'Alignez le triangle doré avec celui du socket. Aucune force : il se pose, il ne s’enfonce pas.' },
  cooler: { name: 'Ventirad (dissipateur CPU)', slots: ['cooler'], spec: 'Tour 5 caloducs, ventilateur 120 mm PWM', role: 'Évacue la chaleur du processeur grâce aux caloducs et au ventilateur.', tip: 'Nettoyez puis renouvelez la pâte thermique à chaque démontage.' },
  ram1: { name: 'Barrette mémoire n° 1', slots: ['dimm1', 'dimm2', 'dimm3', 'dimm4'], esd: true, spec: 'DDR5-6000, 16 Go, CL36', role: 'Mémoire de travail rapide et volatile.', tip: 'Avec deux barrettes, utilisez A2 et B2 (2e et 4e emplacements depuis le CPU) pour le double canal.' },
  ram2: { name: 'Barrette mémoire n° 2', slots: ['dimm1', 'dimm2', 'dimm3', 'dimm4'], esd: true, spec: 'DDR5-6000, 16 Go, CL36', role: 'Mémoire de travail rapide et volatile.', tip: 'L’encoche décentrée (détrompeur) impose le sens d’insertion.' },
  ssd: { name: 'SSD M.2 NVMe', slots: ['m2'], esd: true, spec: 'M.2 2280, PCIe 4.0 x4, 1 To', role: 'Contient le système d’exploitation.', tip: 'Insérez-le incliné à environ 20°, rabattez-le puis vissez.' },
  battery: { name: 'Pile CMOS', slots: ['cmos'], spec: 'CR2032, lithium 3 V', role: 'Conserve l’heure et les réglages du BIOS quand le PC est débranché.', tip: 'La retirer quelques minutes réinitialise le BIOS (Clear CMOS).' },
  gpu: { name: 'Carte graphique (GPU)', slots: ['pcie'], esd: true, spec: 'PCIe 4.0 x16, 12 Go GDDR6X, 220 W, alimentation 8 broches', role: 'Calcule et affiche l’image. Utilisée aussi pour l’IA et le calcul parallèle.', tip: 'Dévissez l’équerre puis libérez le loquet du port PCIe avant de tirer.' },
  psu: { name: 'Alimentation (PSU)', slots: ['psu'], spec: 'ATX 750 W, 80 PLUS Gold, modulaire', role: 'Transforme le 230 V alternatif en 12 V, 5 V et 3,3 V continus.', tip: 'Ne jamais l’ouvrir : ses condensateurs restent chargés même débranchée.' },
  hdd: { name: 'Disque dur 3,5"', slots: ['hdd'], esd: true, spec: 'SATA III, 4 To, 7200 tr/min', role: 'Stockage de masse pour les données.', tip: 'Mécanique fragile : pas de choc, surtout en fonctionnement.' },
  fan: { name: 'Ventilateur arrière', slots: ['fan'], spec: '120 mm, 1200 tr/min, extraction', role: 'Extrait l’air chaud du boîtier.', tip: 'L’air sort du côté des bras de fixation du moteur.' },
};

export const SLOTS = {
  panel: 'case', ioshield: 'case', motherboard: 'case', psu: 'case', hdd: 'case', fan: 'case', pcie: 'motherboard',
  cpu: 'motherboard', cooler: 'motherboard', dimm1: 'motherboard', dimm2: 'motherboard', dimm3: 'motherboard', dimm4: 'motherboard', m2: 'motherboard', cmos: 'motherboard',
};
export const SLOT_NAMES = { dimm1: 'A1', dimm2: 'A2', dimm3: 'B1', dimm4: 'B2' };
export const SCREWS = { panel: 2, motherboard: 9, cooler: 2, ssd: 1, gpu: 2, psu: 4, fan: 4 };
export const SCREW_IDS = Object.entries(SCREWS).flatMap(([p, n]) => Array.from({ length: n }, (_, i) => `${p}:${i}`));

export const CABLES = {
  atx: { name: 'Câble ATX 24 broches', links: ['psu', 'motherboard'], a: 'psu', b: 'motherboard', role: 'Alimentation principale de la carte mère (3,3 V, 5 V, 12 V, veille).' },
  eps: { name: 'Câble CPU 8 broches (EPS 12V)', links: ['psu', 'motherboard'], a: 'psu', b: 'motherboard', role: 'Alimentation 12 V dédiée au processeur. Sans lui, pas de démarrage.' },
  pcie: { name: 'Câble PCIe 8 broches', links: ['psu', 'gpu'], a: 'psu', b: 'gpu', role: 'Alimentation supplémentaire de la carte graphique (150 W).' },
  sataP: { name: 'Câble d’alimentation SATA', links: ['psu', 'hdd'], a: 'psu', b: 'hdd', role: 'Alimente le disque dur.' },
  sataD: { name: 'Câble de données SATA', links: ['motherboard', 'hdd'], a: 'motherboard', b: 'hdd', role: 'Transporte les données entre le disque et la carte mère.' },
  cpuFan: { name: 'Câble CPU_FAN', links: ['cooler', 'motherboard'], b: 'motherboard', role: 'Alimente et pilote (PWM) le ventilateur du processeur.' },
  sysFan: { name: 'Câble SYS_FAN1 (ventilateur arrière)', links: ['fan', 'motherboard'], b: 'motherboard', role: 'Alimente le ventilateur d’extraction.' },
  frontFan: { name: 'Câble SYS_FAN2 (ventilateurs avant)', links: ['motherboard'], b: 'motherboard', role: 'Alimente les deux ventilateurs de façade.' },
  fpanel: { name: 'Câble F_PANEL (façade)', links: ['motherboard'], b: 'motherboard', role: 'Relie le bouton d’allumage et les voyants à la carte mère.' },
  hdmi: { name: 'Câble HDMI', links: ['gpu'], a: 'screen', b: 'gpu', ext: true, role: 'Relie la carte graphique à l’écran.' },
  cord: { name: 'Cordon secteur', links: ['psu'], a: 'wall', b: 'psu', ext: true, role: 'Alimente le PC en 230 V.' },
};

// Chaque câble a deux bouts, a et b, qui se branchent séparément : s.far[id] pour a, s.cables[id] pour b.
// Sans « a », le câble est soudé à son ventilateur ou à la façade : une seule fiche.
const SIDES = { psu: 'alimentation', motherboard: 'carte mère', gpu: 'carte graphique', hdd: 'disque dur', screen: 'écran', wall: 'prise murale' };
export const endsOf = (id) => (CABLES[id].a ? ['a', 'b'] : ['b']);
export const plugged = (s, id, end) => !!(end === 'a' ? s.far : s.cables)[id];
export const setEnd = (s, id, end, v) => { (end === 'a' ? s.far : s.cables)[id] = !!v; };
export const linked = (s, id) => !!s.cables[id] && !!s.far[id];
export const sideName = (id, end) => `côté ${SIDES[CABLES[id][end]]}`;
export const cableName = (id, end) => (CABLES[id].a ? `${CABLES[id].name}, ${sideName(id, end)}` : CABLES[id].name);
/** Bout concerné quand on ne le précise pas : celui qui manque, sinon le premier à débrancher (le cordon : d'abord au mur) */
export const missingEnd = (s, id) => (id !== 'cord' && !s.far[id] && !s.cables[id] ? 'a' : !s.cables[id] ? 'b' : !s.far[id] ? 'a' : null);
export const nextOff = (s, id) => (id === 'cord' && s.far[id] ? 'a' : s.cables[id] ? 'b' : CABLES[id].a && s.far[id] ? 'a' : null);

export const TOOLS = {
  hand: 'Main', driver: 'Tournevis', paste: 'Pâte thermique', wipe: 'Chiffon + alcool',
};

const INTERNAL = Object.keys(PARTS).filter((p) => p !== 'panel');
const ON_BOARD = ['cpu', 'cooler', 'ram1', 'ram2', 'ssd', 'battery', 'gpu'];
const n = (id) => PARTS[id].name;

export function createState(assembled = true) {
  const s = { parts: {}, screws: {}, cables: {}, far: {}, defects: {}, paste: assembled ? 'spread' : 'none', lever: assembled ? 'closed' : 'open', psuSwitch: assembled, power: false, strap: false, upright: assembled };
  for (const id in PARTS) s.parts[id] = null;
  if (assembled) {
    for (const id in PARTS) s.parts[id] = PARTS[id].slots[0];
    s.parts.ram1 = 'dimm2'; s.parts.ram2 = 'dimm4';
  }
  for (const id of SCREW_IDS) s.screws[id] = assembled;
  for (const id in CABLES) { s.cables[id] = assembled; s.far[id] = assembled || !CABLES[id].a; }
  return s;
}

export const slotUsed = (s, slot) => Object.keys(s.parts).find((p) => s.parts[p] === slot);
export const inCase = (s, id) => !!s.parts[id] && (SLOTS[s.parts[id]] === 'case' || !!s.parts.motherboard);
const screwsIn = (s, id) => SCREW_IDS.filter((k) => k.startsWith(id + ':') && s.screws[k]);
const no = (reason, target, danger) => ({ ok: false, reason, target, danger });
const OK = { ok: true };

/** Conditions communes pour intervenir à l’intérieur du boîtier */
function access(s, { external = false } = {}) {
  if (s.power) return no('Le PC est allumé : éteignez-le avant toute intervention.', { kind: 'power' }, true);
  if (external) return OK;
  if (linked(s, 'cord')) return no('Danger électrique : débranchez le cordon secteur avant d’intervenir.', { kind: 'cable', id: 'cord' }, true);
  if (s.parts.panel) return no('Le panneau latéral est encore en place.', { kind: 'part', id: 'panel' });
  if (s.upright) return no('Couchez d’abord le boîtier pour travailler à plat.', { kind: 'case' });
  return OK;
}

export function canRemove(s, id) {
  if (!s.parts[id]) return no('Cette pièce est déjà démontée.');
  if (inCase(s, id)) {
    const a = access(s, { external: id === 'panel' }); if (!a.ok) return a;
    if (id === 'panel' && linked(s, 'cord')) return no('Danger électrique : débranchez le cordon secteur avant d’ouvrir.', { kind: 'cable', id: 'cord' }, true);
  }
  for (const c in CABLES) {
    if (id === 'motherboard' && c === 'cpuFan') continue; // le ventirad part avec la carte
    const end = CABLES[c].a ? endsOf(c).find((e) => CABLES[c][e] === id && plugged(s, c, e)) : s.cables[c] && CABLES[c].links.includes(id) && 'b';
    if (end) return no(`Débranchez d’abord : ${cableName(c, end)}.`, { kind: 'cable', id: c, end });
  }
  const sc = screwsIn(s, id);
  if (id === 'cpu' && s.parts.cooler) return no('Le ventirad recouvre le processeur : retirez-le d’abord.', { kind: 'part', id: 'cooler' });
  if (id === 'cpu' && s.lever === 'closed') return no('Relevez le levier du socket pour libérer le processeur.', { kind: 'lever' });
  if (id === 'battery' && s.parts.gpu) return no('La carte graphique masque la pile : retirez-la d’abord.', { kind: 'part', id: 'gpu' });
  if (id === 'ssd' && s.parts.gpu) return no('La carte graphique gêne l’accès au SSD : retirez-la d’abord.', { kind: 'part', id: 'gpu' });
  if (id === 'motherboard' && s.parts.gpu) return no('Retirez d’abord la carte graphique.', { kind: 'part', id: 'gpu' });
  if (id === 'ioshield' && s.parts.motherboard) return no('La carte mère bloque la plaque d’E/S : retirez-la d’abord.', { kind: 'part', id: 'motherboard' });
  if (sc.length) return no(`Il reste ${sc.length} vis sur : ${n(id)}.`, { kind: 'screw', id: sc[0] });
  return OK;
}

export function canInstall(s, id, slot) {
  if (s.parts[id]) return no('Cette pièce est déjà montée.');
  if (!PARTS[id].slots.includes(slot)) return no('Cette pièce ne va pas dans cet emplacement.');
  if (slotUsed(s, slot)) return no('Cet emplacement est déjà occupé.');
  const host = SLOTS[slot];
  if (id === 'gpu' && !s.parts.motherboard) return no('Fixez d’abord la carte mère dans le boîtier.', { kind: 'part', id: 'motherboard' });
  if (host === 'case' || s.parts.motherboard) {
    if (id === 'panel') { if (s.power) return access(s); }
    else { const a = access(s); if (!a.ok) return a; }
  }
  if (id === 'panel' && s.upright) return no('Couchez le boîtier pour poser le panneau.', { kind: 'case' });
  if (id === 'ioshield' && s.parts.motherboard) return no('Trop tard : la carte mère bloque l’ouverture. Il faut la retirer pour poser la plaque.', { kind: 'part', id: 'motherboard' });
  if (id === 'cpu' && s.parts.cooler) return no('Retirez d’abord le ventirad.', { kind: 'part', id: 'cooler' });
  if (id === 'cpu' && s.lever === 'closed') return no('Relevez d’abord le levier du socket.', { kind: 'lever' });
  if (id === 'cooler' && !s.parts.cpu) return no('Installez d’abord le processeur.', { kind: 'part', id: 'cpu' });
  if (id === 'cooler' && s.lever === 'open') return no('Rabattez d’abord le levier du socket.', { kind: 'lever' });
  if ((id === 'ssd' || id === 'battery') && s.parts.gpu) return no('La carte graphique gêne l’accès : retirez-la d’abord.', { kind: 'part', id: 'gpu' });
  return OK;
}

export function canScrew(s, key) {
  const p = key.split(':')[0], out = s.screws[key];
  if (!s.parts[p]) return no('La pièce n’est pas en place.');
  if (inCase(s, p)) {
    const a = access(s, { external: ['panel', 'psu', 'fan'].includes(p) }); if (!a.ok) return a;
    if (linked(s, 'cord')) return no('Danger électrique : débranchez le cordon secteur d’abord.', { kind: 'cable', id: 'cord' }, true);
  }
  if (p === 'ssd' && s.parts.gpu) return no('La carte graphique gêne l’accès à cette vis.', { kind: 'part', id: 'gpu' });
  return { ok: true, out };
}

/** Brancher ou débrancher UN bout du câble */
export function canCable(s, id, end = 'b') {
  const c = CABLES[id], on = plugged(s, id, end);
  if (!on) for (const l of c.a ? [c[end]] : c.links) if (l in PARTS) if (!s.parts[l]) return no(`Montez d’abord : ${n(l)}.`, { kind: 'part', id: l });
  if (c.ext) {
    if (id === 'cord' && !on && plugged(s, id, end === 'a' ? 'b' : 'a') && s.psuSwitch) return { ok: true, warn: 'Bon réflexe à prendre : interrupteur de l’alimentation sur O avant de brancher le cordon.' };
    if (id === 'cord' && on && s.power) return no('Éteignez le PC avant de débrancher le cordon.', { kind: 'power' }, true);
    return OK;
  }
  if (id === 'cpuFan' && !s.parts.motherboard) return OK;
  if (!s.parts.motherboard && c[end] === 'motherboard') return no('Fixez d’abord la carte mère dans le boîtier.', { kind: 'part', id: 'motherboard' });
  return access(s);
}

export function canLever(s) {
  if (s.parts.cooler) return no('Le ventirad recouvre le socket.', { kind: 'part', id: 'cooler' });
  return s.parts.motherboard ? access(s) : OK;
}
export function canPaste(s, tool) {
  if (tool === 'wipe' && !s.parts.cpu) return s.paste === 'none' ? no('Le processeur est déjà propre.') : OK; // processeur sorti : on peut aussi le nettoyer sur l'établi
  if (!s.parts.cpu) return no('La pâte s’applique sur le processeur, une fois installé.', { kind: 'part', id: 'cpu' });
  if (s.parts.cooler) return no('Retirez d’abord le ventirad.', { kind: 'part', id: 'cooler' });
  if (s.parts.motherboard) { const a = access(s); if (!a.ok) return a; }
  if (tool === 'wipe') return s.paste === 'none' ? no('Le processeur est déjà propre.') : OK;
  if (s.lever === 'open') return no('Rabattez d’abord le levier du socket.', { kind: 'lever' });
  if (s.paste === 'dry') return no('Nettoyez d’abord l’ancienne pâte avec le chiffon et l’alcool.', { kind: 'tool', id: 'wipe' });
  if (s.paste === 'fresh') return no('Il y a déjà assez de pâte : une noisette suffit.');
  return OK;
}

/** Contrôle du montage : tout ce qui manque ou est mal monté. level = error | warn */
export function inspect(s) {
  const L = []; const add = (level, text, target) => L.push({ level, text, target });
  const crit = { motherboard: 1, cpu: 1, cooler: 1, psu: 1, gpu: 1, ssd: 1 };
  for (const id in PARTS) if (!s.parts[id] && !id.startsWith('ram')) add(crit[id] ? 'error' : 'warn', `Pièce manquante : ${n(id)}`, { kind: 'part', id });
  const ram = ['ram1', 'ram2'].filter((r) => s.parts[r]);
  if (!ram.length) add('error', 'Pièces manquantes : aucune barrette mémoire', { kind: 'part', id: 'ram1' });
  else if (ram.length === 1) add('warn', `Pièce manquante : ${n(ram[0] === 'ram1' ? 'ram2' : 'ram1')}`, { kind: 'part', id: ram[0] === 'ram1' ? 'ram2' : 'ram1' });
  else if (!dual(s)) add('warn', 'Mémoire en simple canal : placez les barrettes en A2 et B2', { kind: 'part', id: 'ram1' });
  if (s.parts.cpu && s.lever === 'open') add('error', 'Levier du socket non verrouillé', { kind: 'lever' });
  if (s.parts.cooler && s.paste === 'none') add('error', 'Pâte thermique absente entre le CPU et le ventirad', { kind: 'part', id: 'cooler' });
  if (s.parts.cooler && s.paste === 'dry') add('warn', 'Ancienne pâte thermique réutilisée : nettoyez et renouvelez-la', { kind: 'part', id: 'cooler' });
  for (const id in CABLES) if (!linked(s, id) && CABLES[id].links.every((l) => s.parts[l])) add(['frontFan', 'sysFan', 'sataP', 'sataD'].includes(id) ? 'warn' : 'error', `Non branché : ${s.cables[id] || s.far[id] ? cableName(id, missingEnd(s, id)) : CABLES[id].name}`, { kind: 'cable', id, end: missingEnd(s, id) });
  for (const p in SCREWS) {
    if (!s.parts[p]) continue; const m = SCREWS[p] - screwsIn(s, p).length;
    if (m) add(p === 'cooler' ? 'error' : 'warn', `${m} vis manquante${m > 1 ? 's' : ''} : ${n(p)}`, { kind: 'screw', id: SCREW_IDS.find((k) => k.startsWith(p + ':') && !s.screws[k]) });
  }
  if (!s.psuSwitch && s.parts.psu) add('error', 'Interrupteur de l’alimentation sur O (arrêt)', { kind: 'psuSwitch' });
  return L;
}
export function dual(s) { const a = [s.parts.ram1, s.parts.ram2].sort().join(); return a === 'dimm2,dimm4' || a === 'dimm1,dimm3'; }

/** Simulation d’un appui sur le bouton d’allumage */
export function boot(s) {
  const P = s.parts, C = Object.fromEntries(Object.keys(CABLES).map((k) => [k, linked(s, k)])), D = s.defects;
  const r = { power: false, spin: false, screen: 'nosignal', led: null, beeps: '', symptom: '', cause: '', target: null, warnings: [], ok: false };
  const dead = (cause, target) => Object.assign(r, { symptom: 'Rien ne se passe : aucun voyant, aucun ventilateur.', cause, target });
  if (!P.psu) return dead('Aucune alimentation dans le boîtier.', { kind: 'part', id: 'psu' });
  if (!C.cord) return dead('Le cordon secteur n’est pas branché.', { kind: 'cable', id: 'cord' });
  if (!s.psuSwitch) return dead('L’interrupteur de l’alimentation est sur O.', { kind: 'psuSwitch' });
  if (D.psu) return dead('L’alimentation est hors service.', { kind: 'part', id: 'psu' });
  if (!P.motherboard) return dead('Il n’y a pas de carte mère.', { kind: 'part', id: 'motherboard' });
  if (!C.atx) return dead('Le câble ATX 24 broches n’est pas branché.', { kind: 'cable', id: 'atx' });
  if (!C.fpanel) return dead('Le bouton d’allumage n’est pas relié à la carte mère (F_PANEL).', { kind: 'cable', id: 'fpanel' });
  r.power = r.spin = true;
  const nopost = (led, beeps, symptom, cause, target) => Object.assign(r, { led, beeps, symptom, cause, target });
  if (!C.eps) return nopost('CPU', '', 'Les ventilateurs tournent, voyant CPU rouge, écran noir.', 'Le processeur n’est pas alimenté : câble CPU 8 broches débranché.', { kind: 'cable', id: 'eps' });
  if (!P.cpu) return nopost('CPU', '', 'Les ventilateurs tournent, voyant CPU rouge, écran noir.', 'Aucun processeur dans le socket.', { kind: 'part', id: 'cpu' });
  if (s.lever === 'open') return nopost('CPU', '', 'Les ventilateurs tournent, voyant CPU rouge, écran noir.', 'Le levier du socket est ouvert : mauvais contact du processeur.', { kind: 'lever' });
  if (D.cpu) return nopost('CPU', '', 'Les ventilateurs tournent, voyant CPU rouge, écran noir.', 'Processeur défectueux.', { kind: 'part', id: 'cpu' });
  if (!P.cooler) { r.shutdown = 5; return nopost('CPU', '', 'Le PC démarre puis se coupe au bout de quelques secondes.', 'Aucun dissipateur sur le processeur : protection thermique immédiate.', { kind: 'part', id: 'cooler' }); }
  const ram = ['ram1', 'ram2'].filter((q) => P[q]);
  if (!ram.length) return nopost('DRAM', 'LLL', 'Trois bips longs, voyant DRAM orange, écran noir.', 'Aucune mémoire vive détectée.', { kind: 'part', id: 'ram1' });
  const bad = ram.find((q) => D[q]);
  if (bad) return nopost('DRAM', 'LLL', 'Trois bips longs, voyant DRAM orange, écran noir.', `${n(bad)} défectueuse.`, { kind: 'part', id: bad });
  if (!P.gpu) return nopost('VGA', 'LCC', 'Un bip long et deux courts, voyant VGA blanc, écran noir.', 'Aucune carte graphique (ce processeur n’a pas de circuit graphique intégré).', { kind: 'part', id: 'gpu' });
  if (D.gpu) return nopost('VGA', 'LCC', 'Un bip long et deux courts, voyant VGA blanc, écran noir.', 'Carte graphique défectueuse.', { kind: 'part', id: 'gpu' });
  const vis = (x) => (C.hdmi ? x : 'nosignal');
  if (!C.pcie) return Object.assign(nopost('VGA', '', 'Message à l’écran : câble d’alimentation PCIe absent.', 'Le câble PCIe 8 broches de la carte graphique n’est pas branché.', { kind: 'cable', id: 'pcie' }), { screen: vis('pciepower') });
  r.beeps = 'C';
  const W = (t, target) => r.warnings.push({ text: t, target });
  if (!P.battery || D.battery) W('Pile CMOS absente ou vide : date et réglages perdus', { kind: 'part', id: 'battery' });
  if (ram.length === 1) W('16 Go en simple canal : une barrette manque', { kind: 'part', id: P.ram1 ? 'ram2' : 'ram1' });
  else if (!dual(s)) W('Mémoire en simple canal : préférez A2 + B2', { kind: 'part', id: 'ram1' });
  if (!P.hdd || !C.sataP || !C.sataD) W('Disque dur de données non détecté', !P.hdd ? { kind: 'part', id: 'hdd' } : { kind: 'cable', id: C.sataP ? 'sataD' : 'sataP' });
  if (!P.fan || !C.sysFan) W('Ventilateur arrière à l’arrêt', P.fan ? { kind: 'cable', id: 'sysFan' } : { kind: 'part', id: 'fan' });
  if (!C.frontFan) W('Ventilateurs avant à l’arrêt', { kind: 'cable', id: 'frontFan' });
  const loose = Object.keys(SCREWS).filter((p) => P[p]).reduce((a, p) => a + SCREWS[p] - screwsIn(s, p).length, 0);
  if (loose) W(`${loose} vis manquante${loose > 1 ? 's' : ''} dans le montage`, null);
  if (!P.ioshield) W('Plaque d’E/S oubliée', { kind: 'part', id: 'ioshield' });
  if (!P.panel) W('Panneau latéral non remonté', { kind: 'part', id: 'panel' });
  r.temp = 38;
  const noScrew = !screwsIn(s, 'cooler').length;
  if (s.paste === 'none' || noScrew) {
    r.shutdown = 9; r.temp = 101;
    return Object.assign(r, { screen: vis('overheat'), symptom: 'La température du processeur s’envole, puis le PC se coupe.', cause: noScrew ? 'Le ventirad n’est pas vissé : aucun contact avec le processeur.' : 'Pas de pâte thermique entre le processeur et le ventirad.', target: { kind: 'part', id: 'cooler' } });
  }
  if (s.paste === 'dry') { r.temp = 71; W('Pâte thermique usagée : températures élevées', { kind: 'part', id: 'cooler' }); }
  if (!C.cpuFan || D.cooler) return Object.assign(r, { led: 'BOOT', screen: vis('fanerror'), symptom: 'Message « CPU Fan Error » à l’écran, démarrage interrompu.', cause: D.cooler ? 'Le ventilateur du ventirad est en panne.' : 'Le câble CPU_FAN n’est pas branché.', target: D.cooler ? { kind: 'part', id: 'cooler' } : { kind: 'cable', id: 'cpuFan' } });
  if (!P.ssd || D.ssd) return Object.assign(r, { led: 'BOOT', screen: vis('noboot'), symptom: 'Le BIOS ne trouve aucun périphérique de démarrage.', cause: P.ssd ? 'SSD système défectueux.' : 'Le SSD système est absent.', target: { kind: 'part', id: 'ssd' } });
  if (!C.hdmi) return Object.assign(r, { symptom: 'Le PC semble démarrer normalement, mais l’écran affiche « Aucun signal ».', cause: 'Le câble HDMI n’est pas branché sur la carte graphique.', target: { kind: 'cable', id: 'hdmi' } });
  return Object.assign(r, { ok: true, screen: 'os', symptom: 'Le système démarre correctement.' });
}

// ------------------------------------------------------------------ étapes guidées
const st = (text, target, done, why) => ({ text, target, done, why });
const T = (kind, id) => ({ kind, id });
const scr = (p, inn) => (s) => (inn ? !!s.parts[p] && screwsIn(s, p).length === SCREWS[p] : screwsIn(s, p).length === 0);
const firstScrew = (p, inn) => (s) => T('screw', SCREW_IDS.find((k) => k.startsWith(p + ':') && s.screws[k] !== inn) || `${p}:0`);
const out = (p, why) => st(`Retirer : ${n(p)}`, T('part', p), (s) => !s.parts[p], why ?? PARTS[p].tip);
const inn = (p, why) => st(`Monter : ${n(p)}`, T('part', p), (s) => !!s.parts[p], why ?? PARTS[p].tip);
const two = (c) => (CABLES[c].a ? ' (les 2 bouts)' : '');
const unplug = (c) => st(`Débrancher${two(c)} : ${CABLES[c].name}`, (s) => ({ ...T('cable', c), end: nextOff(s, c) || 'b' }), (s) => !nextOff(s, c), CABLES[c].role);
const plug = (c) => st(`Brancher${two(c)} : ${CABLES[c].name}`, (s) => ({ ...T('cable', c), end: missingEnd(s, c) || 'b' }), (s) => linked(s, c), CABLES[c].role);
const unscrew = (p) => st(`Dévisser ${SCREWS[p]} vis : ${n(p)}`, firstScrew(p, false), scr(p, false), p === 'panel' ? 'Vis moletées : elles se dévissent à la main.' : 'Prenez le tournevis cruciforme. Les vis vont dans la coupelle aimantée.');
const screw = (p) => st(`Visser ${SCREWS[p]} vis : ${n(p)}`, firstScrew(p, true), scr(p, true), p === 'motherboard' ? 'Commencez toutes les vis avant de serrer, en croix.' : 'Serrez sans forcer.');
const strap = st('Mettre le bracelet antistatique', T('strap'), (s) => s.strap, 'Une décharge électrostatique imperceptible peut détruire un composant.');

export const DISASSEMBLE = [
  st('Couper l’interrupteur de l’alimentation (position O)', T('psuSwitch'), (s) => !s.psuSwitch, 'À l’arrière du boîtier.'),
  unplug('cord'), unplug('hdmi'), strap,
  unscrew('panel'), out('panel'),
  st('Coucher le boîtier sur l’établi', T('case'), (s) => !s.upright, 'On travaille à plat : les pièces ne tombent pas.'),
  unplug('pcie'), unscrew('gpu'), out('gpu'),
  unplug('sataD'), unplug('sataP'), out('hdd'),
  unplug('atx'), unplug('eps'), unplug('fpanel'), unplug('frontFan'), unplug('sysFan'), unplug('cpuFan'),
  unscrew('cooler'), out('cooler'),
  st('Nettoyer la pâte thermique du processeur', T('paste', 'wipe'), (s) => s.paste === 'none', 'Chiffon non pelucheux et alcool isopropylique.'),
  st('Relever le levier du socket', T('lever'), (s) => s.lever === 'open' || !s.parts.cpu, 'Appuyez légèrement vers le bas, écartez, puis relevez.'),
  out('cpu'), out('ram1'), out('ram2'), unscrew('ssd'), out('ssd'), out('battery'),
  unscrew('motherboard'), out('motherboard'), out('ioshield'),
  unscrew('psu'), out('psu'), unscrew('fan'), out('fan'),
];
export const ASSEMBLE = [
  strap,
  st('Coucher le boîtier sur l’établi', T('case'), (s) => !s.upright || (!!s.parts.panel && !!s.parts.motherboard && s.cables.atx), ''),
  st('Relever le levier du socket', T('lever'), (s) => s.lever === 'open' || !!s.parts.cpu, 'On prépare la carte mère hors du boîtier : c’est plus confortable.'),
  inn('cpu'),
  st('Rabattre le levier du socket', T('lever'), (s) => s.lever === 'closed' && !!s.parts.cpu, 'Une résistance est normale.'),
  inn('ram1'), inn('ram2'), inn('ssd'), screw('ssd'), inn('battery'),
  inn('ioshield'), inn('motherboard'), screw('motherboard'),
  inn('psu'), screw('psu'), inn('fan'), screw('fan'), inn('hdd'),
  st('Appliquer la pâte thermique sur le processeur', T('paste', 'paste'), (s) => s.paste === 'fresh' || s.paste === 'spread', 'Une noisette au centre : la pression du ventirad l’étale.'),
  inn('cooler'), screw('cooler'),
  plug('cpuFan'), plug('sysFan'), plug('frontFan'), plug('fpanel'), plug('atx'), plug('eps'), plug('sataP'), plug('sataD'),
  inn('gpu'), screw('gpu'), plug('pcie'),
  inn('panel'), screw('panel'),
  st('Redresser le boîtier', T('case'), (s) => s.upright, ''),
  plug('hdmi'), plug('cord'),
  st('Basculer l’interrupteur de l’alimentation sur I', T('psuSwitch'), (s) => s.psuSwitch, ''),
  st('Appuyer sur le bouton d’allumage', T('power'), (s) => s.power, 'Le test de vérité.'),
];
export const nextStep = (list, s) => list.findIndex((x) => !x.done(s));

// ------------------------------------------------------------------ pannes
export const FAULTS = [
  { id: 'eps', text: 'Le client dit : « Les ventilateurs tournent mais l’écran reste noir. »', set: (s) => { s.cables.eps = false; } },
  { id: 'atx', text: 'Le client dit : « Plus rien quand j’appuie sur le bouton. »', set: (s) => { s.cables.atx = false; } },
  { id: 'fpanel', text: 'Le client dit : « J’ai nettoyé le PC, depuis le bouton ne fait plus rien. »', set: (s) => { s.cables.fpanel = false; } },
  { id: 'psu', text: 'Le client dit : « Il y a eu un orage, depuis il est mort. »', set: (s) => { s.defects.psu = true; } },
  { id: 'ram', text: 'Le client dit : « Il fait trois longs bips et rien ne s’affiche. »', set: (s) => { s.defects.ram2 = true; } },
  { id: 'gpu', text: 'Le client dit : « Un message bizarre apparaît au démarrage. »', set: (s) => { s.cables.pcie = false; } },
  { id: 'gpudead', text: 'Le client dit : « Ça bipe et plus d’image du tout. »', set: (s) => { s.defects.gpu = true; } },
  { id: 'hdmi', text: 'Le client dit : « L’écran dit qu’il n’y a pas de signal. »', set: (s) => { s.cables.hdmi = false; } },
  { id: 'ssd', text: 'Le client dit : « Il ne trouve plus le système. »', set: (s) => { s.defects.ssd = true; } },
  { id: 'paste', text: 'Le client dit : « Il s’éteint tout seul après quelques secondes. »', set: (s) => { s.paste = 'none'; } },
  { id: 'cpufan', text: 'Le client dit : « Il reste bloqué sur un message d’erreur avant de démarrer. »', set: (s) => { s.cables.cpuFan = false; } },
  { id: 'battery', text: 'Le client dit : « La date est fausse à chaque démarrage. »', set: (s) => { s.defects.battery = true; } },
  { id: 'hdd', text: 'Le client dit : « Mon disque de données a disparu. »', set: (s) => { s.cables.sataD = false; } },
];
