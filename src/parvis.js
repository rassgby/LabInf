// L'accueil est un lieu : une place et trois bâtiments. Plan vu du dessus, sans 3D (testé seul).
// Repère : x vers l'est, z vers le nord, en mètres. On arrive par le sud, les façades sont en arc de cercle face à soi.
import { cap } from './batiment.js';

/** De gauche à droite, dans l'ordre des numéros. Le bâtiment commun n'est pas sur la place : on y entre par ?solo=batiment */
export const ORDRE = ['architecture', 'reseaux', 'bigdata'], NUM = { architecture: '01', reseaux: '02', bigdata: '03' };
export const RAYON = 17, ECART = Math.PI / 5, L = 10, P = 9; // distance des façades au centre, angle entre deux façades, largeur et profondeur d'un bâtiment
/** Portes d'entrée, au milieu de chaque façade. n : vers la place */
export const ENTREES = ORDRE.map((id, i) => { const t = (i - (ORDRE.length - 1) / 2) * ECART, s = Math.sin(t), c = Math.cos(t); return { id, num: NUM[id], t, x: RAYON * s, z: RAYON * c, n: [-s, -c] }; });
/** Massif rond au centre de la place */
export const MASSIF = 2.1;
export const BANCS = [[-6.2, -5.6], [6.2, -5.6]], REVERBERES = [[-5.3, 14.9], [5.3, 14.9], [-13.6, -9], [13.6, -9]]; // hors de la vue sur les enseignes
/** Plan de marche. tournes : bâtiments, dans leur propre repère (voir walk.js) */
export const PLAN = { room: { x0: -17.5, x1: 17.5, z0: -17, z1: 17 }, boxes: BANCS.map(([x, z]) => [x - 0.25, z - 0.95, x + 0.25, z + 0.95]), discs: [[0, 0, MASSIF], ...REVERBERES.map(([x, z]) => [x, z, 0.12])], tournes: ENTREES.map((e) => ({ x: e.x, z: e.z, r: Math.atan2(-e.n[0], -e.n[1]), b: [-L / 2, 0, L / 2, P] })) };
/** Où l'on se tient en arrivant : au sud de la place, face aux trois bâtiments. En revenant de l'un d'eux : décalé de son côté */
export function arrivee(id) { const e = ENTREES.find((p) => p.id === id), x = e ? e.x * 0.4 : 0, z = -14; return { x, z, a: cap(-x * 0.8, 20), b: 1.5 }; }
