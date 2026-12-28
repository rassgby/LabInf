// Salle Architecture : plan des 20 tables et état de la machine de chacune. Aucune 3D ici (testé seul).
// Repère de la salle : x vers l'est, z vers le nord. On travaille au sud de sa table, face au nord.
import * as R from './rules.js';
import * as C from './cycle.js';

const COLS = [6.46, 3.8, 0, -3.8, -6.46], RANGS = [-7.8, -5.2, -2.6, 0];
/** Milieu de chaque table. La 1 est la plus proche de la porte */
export const TABLES = RANGS.flatMap((z) => COLS.map((x) => ({ x, z })));
export const SALLE = { x0: -9, x1: 9, z0: -10.5, z1: 1.95, h: 3.2 };
/** Encombrement d'une table autour de son milieu, cloison de prises comprise : [x0, z0, x1, z1] */
export const TABLE = [-1.3, -0.5, 1.3, 0.64];
export const ETAGERES = [[-8.77, -1.4], [-8.77, -6.2], [8.77, -1.4], [8.77, -4.2]];
const boite = ({ x, z }) => [x + TABLE[0], z + TABLE[1], x + TABLE[2], z + TABLE[3]];
/** Deux tables accolées ne font qu'un obstacle : on ne se retrouve jamais dans la fente */
const accole = (B) => B.reduce((l, b) => { const v = l.find((c) => c[1] === b[1] && b[0] - c[2] < 0.3 && c[0] - b[2] < 0.3); if (v) { v[0] = Math.min(v[0], b[0]); v[2] = Math.max(v[2], b[2]); } else l.push([...b]); return l; }, []);
/** Plan de marche */
export const PLAN = { room: { x0: SALLE.x0, x1: SALLE.x1, z0: SALLE.z0, z1: SALLE.z1 }, boxes: [...accole(TABLES.map(boite)), ...ETAGERES.map(([x, z]) => [x - 0.23, z - 0.82, x + 0.23, z + 0.82])], discs: [] };
/** Où se tenir pour travailler à une table */
export const place = (k) => ({ x: TABLES[k].x - 0.15, z: TABLES[k].z - 0.95 });
/** Table devant laquelle on se trouve ; k : la table actuelle, gardée tant qu'on ne s'en éloigne pas franchement */
export function devantTable({ x, z }, k = -1) {
  let m = k, d = Infinity; TABLES.forEach((t, i) => { const dx = Math.abs(x - t.x), dz = z - t.z; if (dz < -1.5 || dz > 0.66 || dx > 1.75) return; const e = dx - (i === k ? 0.25 : 0); if (e < d) { d = e; m = i; } }); return m;
}

// ------------------------------------------------------------ état d'une machine
export const SEANCES = ['demontage', 'montage', 'panne', 'examen', 'instruction', 'libre'];
/** Machine prête pour une séance ; f : panne choisie */
export function depart(mode, f) {
  const s = R.createState(!['montage', 'examen'].includes(mode)); let fault = null;
  if (mode === 'panne') { fault = R.FAULTS.find((x) => x.id === f) || R.FAULTS[0]; fault.set(s); }
  if (mode === 'instruction') { s.upright = false; s.paste = 'none'; for (const p of ['panel', 'cooler', 'gpu']) { s.parts[p] = null; R.SCREW_IDS.filter((k) => k.startsWith(p + ':')).forEach((k) => (s.screws[k] = false)); } for (const k of ['cord', 'hdmi', 'pcie', 'cpuFan']) s.cables[k] = false; s.far.pcie = false; s.psuSwitch = false; }
  return { s, fault };
}
/** Panne de la table k quand l'hôte en a tiré une : deux tables voisines n'ont jamais la même */
export const panneDe = (f, k) => { const i = Math.max(0, R.FAULTS.findIndex((x) => x.id === f)), n = R.FAULTS.length; return R.FAULTS[(i + k * 5) % n].id; };
/** Tout ce qui est propre à une table. pose : pièces laissées ailleurs qu'à leur place, « x,y,z » */
export const machine = (mode, f, t0 = 0) => ({ mode, ...depart(mode, f), stats: { errors: 0, esd: 0, hints: 0, t0 }, pose: {}, esd: {}, boot: null, bootAt: 0, finished: false, cycle: mode === 'instruction' ? C.createCycle() : null, last: null });

const UN = ['paste', 'lever', 'psuSwitch', 'upright', 'power'], PATE = ['none', 'fresh', 'spread', 'dry'], a = (o, k) => Object.hasOwn(o, k);
/** État partagé, clé par clé : p. pièces, s. vis, c. et e. bouts des câbles, d. défauts, a. pièces posées */
export function plat({ s, pose }) {
  const d = {}; for (const k in s.parts) d['p.' + k] = s.parts[k]; for (const k in s.screws) d['s.' + k] = s.screws[k]; for (const k in s.cables) { d['c.' + k] = s.cables[k]; d['e.' + k] = s.far[k]; }
  for (const k in R.PARTS) { d['d.' + k] = s.defects[k] ?? null; d['a.' + k] = (!s.parts[k] && pose[k]) || null; } for (const k of UN) d[k] = s[k]; return d;
}
/** Applique des changements reçus à une machine que l'on n'a pas devant soi */
export function applique(m, d) {
  const s = m.s; for (const q in d) {
    const [t, k] = q.split(/\.(.*)/), v = d[q];
    if (t === 'p' && a(R.PARTS, k)) s.parts[k] = R.PARTS[k].slots.includes(v) ? v : null; else if (t === 's' && a(s.screws, k)) s.screws[k] = !!v; else if (t === 'c' && a(s.cables, k)) s.cables[k] = !!v; else if (t === 'e' && a(s.far, k) && R.CABLES[k].a) s.far[k] = !!v;
    else if (t === 'd' && a(R.PARTS, k)) { if (v == null) delete s.defects[k]; else s.defects[k] = v; } else if (t === 'a' && a(R.PARTS, k)) { if (point(v)) m.pose[k] = v; else delete m.pose[k]; }
    else if (q === 'lever') s.lever = v === 'open' ? 'open' : 'closed'; else if (q === 'paste') s.paste = PATE.includes(v) ? v : 'none'; else if (UN.includes(q)) { s[q] = !!v; if (q === 'power') m.boot = null; }
  } return m;
}
/** « x,y,z » -> [x, y, z], ou null */
export const point = (v) => { const p = typeof v === 'string' ? v.split(',').map(Number) : []; return p.length === 3 && p.every((x) => Number.isFinite(x) && Math.abs(x) < 5) ? p : null; };
/** Transfert du trajet d'une instruction, joué sans animation. demo : toute l'instruction en cours */
export function transfert(c, x) { let l = null; const go = (f, t) => { const r = C.check(c, f, t); if (r.ok) l = C.advance(c); }; if (x.demo) { const i = C.stepOf(c)?.i; for (let s; (s = C.stepOf(c)) && s.i === i;) go(s.from, s.to); } else if (C.nameOf(x.from)) go(x.from, x.to); return l; }

/** Où en est cette table : part (0 à 1, ou null si rien ne se mesure) et phrase courte */
export function avancement({ mode, s, cycle }) {
  const n = Object.values(s.parts).filter(Boolean).length, N = Object.keys(s.parts).length, L = mode === 'demontage' ? R.DISASSEMBLE : mode === 'montage' ? R.ASSEMBLE : null;
  if (L) { const i = R.nextStep(L, s); return i < 0 ? { part: 1, t: 'Terminé' } : { part: i / L.length, t: `Étape ${i + 1} sur ${L.length}` }; }
  if (cycle) return cycle.k >= cycle.steps.length ? { part: 1, t: 'Terminé' } : { part: cycle.k / cycle.steps.length, t: `Transfert ${cycle.k + 1} sur ${cycle.steps.length}` };
  return { part: mode === 'examen' ? n / N : null, t: s.power ? 'PC allumé' : n === N ? 'PC complet' : `${n} pièces sur ${N}` };
}
