// Le trajet d'une instruction : modèle pur (sans 3D) du cycle lecture, décodage, exécution, écriture.
// Machine simplifiée : une case mémoire contient une instruction ou un nombre, sans cache ni pipeline.
export const PROGRAM = [
  { at: 100, op: 'load', r: 'r1', m: 200, text: 'CHARGER R1, [200]', plain: 'Copier la case 200 dans R1' },
  { at: 101, op: 'load', r: 'r2', m: 201, text: 'CHARGER R2, [201]', plain: 'Copier la case 201 dans R2' },
  { at: 102, op: 'add', r: 'r3', text: 'AJOUTER R3, R1, R2', plain: 'Calculer R1 + R2, résultat dans R3' },
  { at: 103, op: 'store', r: 'r3', m: 202, text: 'RANGER [202], R3', plain: 'Copier R3 dans la case 202' },
];
export const DATA = { 200: 7, 201: 5, 202: 0 };
export const PHASES = ['Lecture', 'Décodage', 'Exécution', 'Écriture'];
const NAMES = { co: 'le compteur ordinal (CO)', ri: 'le registre d’instruction (RI)', uc: 'l’unité de contrôle (UC)', ual: 'l’unité de calcul (UAL)', r1: 'le registre R1', r2: 'le registre R2', r3: 'le registre R3', chipset: 'le chipset' };
export const nameOf = (id) => NAMES[id] || `la case mémoire ${id.slice(1)}`;
const isMem = (id) => /^m\d+$/.test(id), isReg = (id) => /^r\d$/.test(id);

function build() {
  const L = []; PROGRAM.forEach((p, i) => {
    const add = (phase, from, to, kind, ask, why, apply, o = {}) => L.push({ i, phase, from, to, kind, ask, why, apply, ...o }), R = p.r.toUpperCase();
    add(0, 'co', 'm' + p.at, 'adresse', 'Où se trouve la prochaine instruction ? Envoyez son adresse à la mémoire.', 'Le compteur ordinal contient toujours l’adresse de la prochaine instruction.', (s) => { s.dec = null; s.ual = { a: null, b: null, out: null }; s.addr = p.at; });
    add(0, 'm' + p.at, 'ri', 'instruction', 'La mémoire a reçu l’adresse. Où doit arriver l’instruction ?', 'Le registre d’instruction garde l’instruction en cours. Le compteur ordinal avance alors de 1.', (s) => { s.ri = p.text; s.co = p.at + 1; });
    add(1, 'ri', 'uc', 'instruction', 'Le processeur tient l’instruction, mais ne l’a pas encore comprise. Qui doit la décoder ?', 'L’unité de contrôle reconnaît l’opération et commande les autres blocs.', (s) => { s.dec = p.plain; });
    if (p.op === 'load') {
      add(2, 'ri', 'm' + p.m, 'adresse', 'L’instruction cite une case mémoire. Envoyez cette adresse à la mémoire.', 'L’adresse de la donnée est écrite dans l’instruction elle-même.', (s) => { s.addr = p.m; });
      add(3, 'm' + p.m, p.r, 'donnée', 'La mémoire renvoie la donnée. Dans quel registre l’écrire ?', `La valeur est copiée dans ${R}. La mémoire garde la sienne.`, (s) => { s[p.r] = s.mem[p.m]; });
    } else if (p.op === 'add') {
      for (const [r, k] of [['r1', 'a'], ['r2', 'b']]) add(2, r, 'ual', 'donnée', 'Il faut calculer R1 + R2. Où envoyer les deux nombres ? L’ordre est libre.', 'Les nombres sont déjà dans le processeur : aucun aller-retour vers la mémoire.', (s) => { s.ual[k] = s[r]; if (s.ual.a != null && s.ual.b != null) s.ual.out = s.ual.a + s.ual.b; }, { free: true });
      add(3, 'ual', p.r, 'donnée', 'Le résultat est prêt. Où l’instruction demande-t-elle de le ranger ?', 'Le résultat va dans un registre, pas encore en mémoire.', (s) => { s[p.r] = s.ual.out; });
    } else {
      add(2, 'ri', 'm' + p.m, 'adresse', 'Cette fois, on va écrire en mémoire. Désignez d’abord la case visée.', 'La mémoire doit savoir où écrire avant de recevoir la donnée.', (s) => { s.addr = p.m; });
      add(3, p.r, 'm' + p.m, 'donnée', 'La case est désignée. Quelle valeur y écrire ?', 'Sans cette écriture, le résultat resterait seulement dans le processeur.', (s) => { s.mem[p.m] = s[p.r]; });
    }
  });
  return L;
}

export function createCycle() { return { k: 0, steps: build(), co: 100, ri: null, dec: null, addr: null, r1: null, r2: null, r3: null, ual: { a: null, b: null, out: null }, mem: { ...DATA } }; }
export const stepOf = (c) => c.steps[c.k] || null;
/** Contenu actuel d'un bloc, tel qu'il circule dans le paquet */
export function valueOf(c, st) { if (st.kind === 'adresse') return String(st.to.slice(1)); if (st.kind === 'instruction') return PROGRAM[st.i].text; const f = st.from; return String(isMem(f) ? c.mem[f.slice(1)] : f === 'ual' ? c.ual.out : c[f]); }
/** Aide : 2 = trajet montré, 1 = trajet nommé, 0 = question seule */
export const guidance = (st) => (st.i === 0 ? 2 : st.i === 1 ? 1 : 0);
export const pathText = (st) => { const t = `De ${nameOf(st.from)} vers ${nameOf(st.to)}.`; return t.replace('De le ', 'Du ').replace('De la ', 'De la '); };

/** Vérifie un transfert proposé. { ok, step } ou { ok: false, reason } */
export function check(c, from, to) {
  const st = stepOf(c); if (!st) return { ok: false, reason: 'Le programme est terminé.' };
  if (st.free) { const j = c.steps.findIndex((x, n) => n >= c.k && x.i === st.i && x.free && x.from === from && x.to === to); if (j >= 0) { [c.steps[c.k], c.steps[j]] = [c.steps[j], c.steps[c.k]]; return { ok: true, step: c.steps[c.k] }; } }
  if (from === st.from && to === st.to) return { ok: true, step: st };
  if (from === 'chipset' || to === 'chipset') return { ok: false, reason: 'La mémoire est reliée directement au processeur : ce trajet ne passe pas par le chipset. Lui s’occupe surtout des ports USB et SATA.' };
  if (from === st.to && to === st.from) return { ok: false, reason: 'Les bons blocs, mais dans le mauvais sens : choisissez d’abord celui qui envoie.' };
  const fromOk = from === st.from || (st.free && (from === 'r1' || from === 'r2'));
  if (fromOk && isMem(st.to) && isMem(to)) return { ok: false, reason: st.kind === 'adresse' ? `Mauvaise case : relisez l’adresse indiquée dans ${nameOf(from)}.` : 'Mauvaise case : relisez l’adresse écrite dans l’instruction.' };
  if (fromOk && isReg(st.to) && isReg(to)) return { ok: false, reason: 'Mauvais registre : relisez l’instruction dans RI.' };
  if (st.phase === 0 && isMem(st.from) && to === 'uc') return { ok: false, reason: 'L’instruction doit d’abord être gardée dans le registre d’instruction, puis décodée.' };
  if (st.phase === 1 && from === 'ri') return { ok: false, reason: 'L’instruction n’est pas encore décodée : le processeur ne sait pas quoi en faire.' };
  if (st.free && isMem(from)) return { ok: false, reason: 'Inutile de retourner en mémoire : les deux nombres sont déjà dans R1 et R2.' };
  if (fromOk) return { ok: false, reason: `Bon point de départ, mais ${nameOf(to)} n’est pas la bonne destination ici.` };
  return { ok: false, reason: `Ce n’est pas ${nameOf(from)} qui envoie à cette étape. Phase en cours : ${PHASES[st.phase].toLowerCase()}.` };
}
export function advance(c) { const st = stepOf(c); if (!st) return null; st.apply(c); c.k++; return st; }
export const finished = (c) => c.k >= c.steps.length;
