// Le bâtiment : plan du rez-de-chaussée, portes et règles de passage. Aucune 3D ici (testé seul).
// Repère : x vers l'est, z vers le nord, en mètres. L'entrée est au sud, le couloir part vers le nord.
import { SALLES } from './salles.js';
export const LIEUX = ['hall', 'architecture', 'reseaux', 'bigdata'];
export const NOM = { hall: 'Hall et couloir', architecture: 'Salle Architecture', reseaux: 'Salle Réseaux', bigdata: 'Salle Big Data' };
export const OU = { hall: 'dans le couloir', architecture: 'en salle Architecture', reseaux: 'en salle Réseaux', bigdata: 'en salle Big Data' };
export const HALL = { x: 5, z0: -8, z1: 0, h: 3.8 }, COULOIR = { x: 1.6, z0: 0, z1: 20, h: 3 };
const cote = ({ x, z0, z1 }) => [2 * x, z1 - z0], [RL, RP] = cote(SALLES.reseaux), [BL, BP] = cote(SALLES.bigdata);
/** salle : la place qu'elle occupe derrière sa porte (voir salles.js ; Architecture fait 18 m sur 12,5 m pour ses 20 tables). n : côté d'où l'on arrive */
export const PORTES = [
  { id: 'architecture', num: '01', x: -COULOIR.x, z: 2.4, n: [1, 0], salle: [-COULOIR.x - 18, 0.4, -COULOIR.x, 12.85] },
  { id: 'reseaux', num: '02', x: -COULOIR.x, z: 14.8, n: [1, 0], salle: [-COULOIR.x - RL, 13, -COULOIR.x, 13 + RP] },
  { id: 'bigdata', num: '03', x: COULOIR.x, z: 5.6, n: [-1, 0], salle: [COULOIR.x, 0.4, COULOIR.x + BL, 0.4 + BP] },
];
/** Vers le couloir, vu de l'intérieur d'une salle : la porte est au fond, sur le mur de droite (Architecture : repère de la salle, voir tables.js) */
export const SORTIE = { architecture: { id: 'hall', x: 9, z: -8.5, n: [-1, 0] }, reseaux: { id: 'hall', x: SALLES.reseaux.x, z: SALLES.reseaux.porte, n: [-1, 0] }, bigdata: { id: 'hall', x: SALLES.bigdata.x, z: SALLES.bigdata.porte, n: [-1, 0] } };
/** Meubles du hall [x0, z0, x1, z1] ; les deux premiers sont les murs de part et d'autre du couloir */
export const PLAN = { room: { x0: -HALL.x, x1: HALL.x, z0: HALL.z0, z1: COULOIR.z1 }, boxes: [[-HALL.x, 0, -COULOIR.x, COULOIR.z1], [COULOIR.x, 0, HALL.x, COULOIR.z1], [-4.3, -2.7, -1.9, -2.0], [4.28, -5.9, 4.8, -3.5], [-1.45, 8.3, -1.05, 9.9]], discs: [[4.4, -0.65, 0.3], [-4.4, -7.3, 0.3], [4.4, -7.3, 0.3], [1.2, 19.5, 0.24], [-1.2, 19.5, 0.24]] };
export const ENTREE = { x: 0, z: -6.9, a: -Math.PI / 2, b: 1.52 };
/** Angle de caméra pour regarder dans la direction (dx, dz) */
export const cap = (dx, dz) => Math.atan2(-dz, -dx);
/** Devant une porte, à d mètres */
export const devant = (p, d = 0.75) => ({ x: p.x + p.n[0] * d, z: p.z + p.n[1] * d });
/** Où l'on se trouve en sortant d'une salle : devant sa porte, dos à elle */
export const seuil = (p) => ({ ...devant(p, 0.8), a: cap(...p.n), b: 1.53 });
/** Assez près d'une porte pour l'ouvrir */
export const aPortee = (p, q, d = 1.5) => { const u = (q.x - p.x) * p.n[0] + (q.z - p.z) * p.n[1], w = Math.abs((q.z - p.z) * p.n[0] - (q.x - p.x) * p.n[1]); return u > 0 && u < d && w < 0.8; };
/** On pousse la porte : contre elle, en marchant droit dessus. v : pas voulu [x, z] */
export const pousse = (p, q, v) => aPortee(p, q, 0.42) && Math.abs((q.z - p.z) * p.n[0] - (q.x - p.x) * p.n[1]) < 0.5 && -(v[0] * p.n[0] + v[1] * p.n[1]) > 0.7 * Math.max(0.4, Math.hypot(...v));
/** L'hôte d'un lieu : celui du bâtiment s'il y est, sinon le premier arrivé parmi les présents */
export const chef = (membres, hote, lieu) => { const L = membres.filter((m) => m.on && m.at === lieu); return L.some((m) => m.id === hote) ? hote : L.sort((a, b) => a.da - b.da)[0]?.id ?? hote; };
/** Phrase courte : qui est là */
export const presents = (L) => (!L.length ? 'Personne' : L.length < 3 ? L.map((m) => m.name.split(' ')[0]).join(' et ') : `${L.length} personnes`);
/** Où l'on se trouve en entrant dans une salle : la porte dans le dos, le regard vers le matériel */
export const ARRIVEE = { architecture: { x: 8.2, z: -8.75, a: cap(-5.2, 2.6), b: 1.52 }, reseaux: { x: SALLES.reseaux.x - 0.8, z: SALLES.reseaux.porte, a: cap(-5, 5), b: 1.5 }, bigdata: { x: SALLES.bigdata.x - 0.8, z: SALLES.bigdata.porte, a: cap(-5, 5), b: 1.5 } };
