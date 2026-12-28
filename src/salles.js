// Cotes des salles bâties par shell() (stage.js), en mètres. x : demi-largeur ; z0 : mur du fond ; z1 : mur nord ; porte : sa place sur le mur de droite.
// Le sol est fait de dalles de 60 cm : garder des multiples. blender/lumiere.py reçoit ces cotes avec les volumes de la salle.
export const SALLES = {
  reseaux: { x: 7.2, z0: -10.2, z1: 0.6, h: 3, porte: -9.35 },
  bigdata: { x: 7.2, z0: -9.6, z1: 0.6, h: 3, porte: -8.75 },
};
export const SIMPLE = { x: 4.2, z0: -6.4, z1: 0.6, h: 3, porte: -4.6 };
/** Plafonniers en quadrillage régulier */
export const plafonniers = (S, nx = 4, nz = 4) => Array.from({ length: nx * nz }, (_, i) => [-S.x + (S.x * 2 * ((i % nx) + 0.5)) / nx, S.z0 + ((S.z1 - S.z0) * (Math.floor(i / nx) + 0.5)) / nz]);
