// Le bâtiment et les trois salles de la plateforme. Les photos sont prises dans les salles 3D elles-mêmes ; `vue` : ce qu'on aperçoit depuis la porte.
import architecture from './img/architecture.jpg';
import reseaux from './img/reseaux.jpg';
import bigdata from './img/bigdata.jpg';
import batiment from './img/batiment.jpg';
import vueArchitecture from './img/vue-architecture.jpg';
import vueReseaux from './img/vue-reseaux.jpg';
import vueBigdata from './img/vue-bigdata.jpg';
export const SUBJECTS = {
  batiment: { img: batiment, vue: batiment, at: '50% 55%', name: 'Bâtiment commun', short: 'Bâtiment commun', what: 'Les trois salles sous un même toit : un hall, un couloir, et l’on passe de l’une à l’autre.', load: 'Ouverture des portes…' },
  architecture: { img: architecture, vue: vueArchitecture, at: '58% 40%', name: 'Architecture des ordinateurs', short: 'Architecture', what: 'Démonter, remonter et dépanner un PC, puis suivre une instruction de la mémoire au processeur.', load: 'Ouverture de l’atelier…' },
  reseaux: { img: reseaux, vue: vueReseaux, at: '54% 50%', name: 'Réseaux', short: 'Réseaux', what: 'Dépanner le réseau d’une entreprise de douze PC : câbles, commutateur, routeur et serveurs.', load: 'Mise sous tension de la baie…' },
  bigdata: { img: bigdata, vue: vueBigdata, at: '58% 50%', name: 'Big Data', short: 'Big Data', what: 'Répartir un fichier sur douze serveurs, en débrancher un, changer un disque et garder les données accessibles.', load: 'Démarrage du cluster…' },
};
