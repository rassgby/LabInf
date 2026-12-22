// Les trois salles de la plateforme. Les photos sont prises dans les salles 3D elles-mêmes.
import architecture from './img/architecture.jpg';
import reseaux from './img/reseaux.jpg';
import bigdata from './img/bigdata.jpg';
export const SUBJECTS = {
  architecture: { img: architecture, at: '58% 40%', name: 'Architecture des ordinateurs', short: 'Architecture', what: 'Démonter, remonter et dépanner un PC, puis suivre une instruction de la mémoire au processeur.', load: 'Ouverture de l’atelier…' },
  reseaux: { img: reseaux, at: '54% 50%', name: 'Réseaux', short: 'Réseaux', what: 'Partir d’un ticket d’incident, suivre les câbles, les débrancher, les tester, puis corriger la panne.', load: 'Mise sous tension de la baie…' },
  bigdata: { img: bigdata, at: '58% 50%', name: 'Big Data', short: 'Big Data', what: 'Répartir un fichier sur quatre serveurs, en débrancher un, changer un disque et garder les données accessibles.', load: 'Démarrage du cluster…' },
};
