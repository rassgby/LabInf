# Salles de TP 3D

Plateforme de travaux pratiques en 3D, à plusieurs, dans un navigateur ou un casque de réalité virtuelle. Trois salles :

- **Architecture des ordinateurs** : démonter, remonter, câbler et dépanner un PC, puis suivre une instruction de la mémoire au processeur.
- **Réseaux** : partir d'un ticket d'incident, tester depuis les postes, suivre et rebrancher les câbles à la main, corriger la panne et nommer la couche OSI.
- **Big Data** : répartir un fichier sur quatre nœuds, en débrancher un, rétablir la réplication, changer un disque, perdre le NameNode, puis lancer un calcul MapReduce.

## Lancer sur un ordinateur

```bash
npm install
npm run dev
```

Ouvrir l'adresse « Local » affichée. Le serveur est aussi visible des autres appareils du même réseau : c'est ce qui permet de les inviter.

## Travailler à plusieurs

1. Choisir une salle, saisir son nom (et son groupe), puis « Créer la salle ».
2. Partager le QR code, le lien ou le code à 5 caractères. Les invités saisissent leur nom avant d'entrer.
3. Chaque geste apparaît chez tout le monde. On voit où regardent et pointent les autres. Quatre rôles sont proposés : opérateur, analyste, vérificateur, rapporteur.

Le créateur est l'hôte : lui seul lance ou change la séance. Il peut nommer un autre hôte. On peut arriver en cours de route ou recharger la page sans rien perdre. Une salle vide se ferme après 45 minutes, et toutes les salles disparaissent si le serveur s'arrête. 12 personnes au maximum par salle. « S'exercer seul » n'enregistre rien et ne demande pas d'invitation.

## Lancer dans un casque (Meta Quest, Pico...)

1. Mettre l'ordinateur et le casque sur le même Wi-Fi.
2. Sur l'ordinateur : `npm run vr`. Une adresse « Network » s'affiche, par exemple `https://192.168.1.20:5443`.
3. Ouvrir cette adresse dans le navigateur du casque. Il affiche un avertissement, car le certificat est créé localement : choisir « Avancé », puis « Continuer ». (WebXR exige HTTPS.)
4. Rejoindre ou créer une salle, puis appuyer sur « Entrer en VR ». Pour mélanger casques et ordinateurs dans une même salle, tous doivent ouvrir cette adresse `https`.

**Taille.** On arrive debout, les yeux à 1,70 m au moins, même assis. Garder appuyé **Y** (plus haut) ou **X** (plus bas) sur la manette gauche pour régler ; la hauteur est gardée pour la fois suivante.

**Fluidité.** Un casque reçoit d'office la version allégée. Si l'image ralentit, le rendu s'allège encore tout seul.

Salle Architecture :

| Geste en VR | Effet |
|---|---|
| Gâchette ou poignée, main près d'un objet | Saisir, brancher, actionner |
| Gâchette en visant de loin | Attirer la pièce dans la main, utiliser le tableau mural |
| Relâcher près de la silhouette | Monter (la silhouette devient verte, la manette vibre) |
| Saisir le tournevis, approcher la pointe d'une vis | Le tournevis s'aligne sur la vis (la manette vibre) |
| Gâchette, tournevis sur la vis | Visser ou dévisser. L'outil reste en main sans rien serrer |
| A, B, X ou Y, main qui tient l'outil | Ranger l'outil |
| Joystick gauche | Marcher librement |
| Joystick droit | Tourner, se téléporter |

Salles Réseaux et Big Data : approcher la main d'une fiche ou d'un disque, serrer la gâchette ou la poignée pour le prendre, l'amener devant une prise ou un logement libre (la manette vibre), puis relâcher. Le tableau mural reprend tous les panneaux.

## Prendre et brancher (salles Réseaux et Big Data)

On arrive sur la vue d'ensemble, comme dans la salle Architecture. En marchant, s'approcher à moins de deux mètres, puis :

| Geste (souris ou doigt) | Effet |
|---|---|
| Cliquer une fiche ou un disque | Le débrancher et le garder en main, même en marchant |
| Cliquer une prise ou un logement libre | Brancher ou insérer |
| Cliquer un câble tombé, par la fiche ou par le fil | Le ramasser, même au sol |
| Cliquer une table ou le sol, objet en main | Le poser là : enroulé si ses deux bouts sont libres, sinon la fiche à plat |
| Cliquer ailleurs, ou Échap | Lâcher : l'objet tombe |
| Garder appuyé et tirer | Même geste en une fois |
| Bouton rond d'un serveur | Allumer ou éteindre |

Un cordon a une longueur : trop tendu, il échappe des mains. Un câble débranché coupe vraiment la liaison ou le courant. Dans une salle partagée, un objet tenu par quelqu'un ne peut pas être pris par un autre.

## Se déplacer dans la salle (navigateur)

ZQSD ou flèches pour marcher (Maj : plus vite), poser la souris vers un bord de l'écran pour regarder tout autour (ou glisser), Page préc. et Page suiv. pour se relever ou se baisser. Le bouton « Marcher » affiche un joystick, utile sur tablette et téléphone. « Vue » (touche V) change de point de vue ou ramène à la vue d'ensemble. La molette, ou + et -, zoome vers ce que vise la souris, y compris en marchant ; « Tout voir » (touche I) recadre. Les commandes sont les mêmes dans les trois salles.

## Tutoriel

Chaque salle a son tutoriel, proposé en tête du menu des séances et par le bouton « Tutoriel » : 15 étapes en Architecture, 10 en Réseaux, 12 en Big Data. Le trajet d'une instruction a le sien, en 5 étapes. Une étape demande un seul geste et se valide quand ce geste est réellement fait. Une flèche jaune désigne l'objet, le bouton attendu est entouré, « Montrer » y conduit la caméra. Les consignes s'adaptent à la souris, au tactile et au casque ; en casque, elles s'affichent au tableau mural.

L'hôte lance le tutoriel pour toute l'équipe, dans une salle où tout fonctionne : la séance en cours s'arrête, après confirmation. Un invité peut l'ouvrir seul pendant une séance : les étapes qui modifient le matériel sont alors retirées, pour ne pas gêner l'équipe.

## Séances de la salle Architecture

- **Démontage guidé** et **Montage guidé** : étapes dans l'ordre, avec l'explication de chaque geste.
- **Dépannage** : 13 pannes tirées au sort, présentées comme une plainte de client.
- **Évaluation** : montage complet sans aide, chronométré, noté sur 20.
- **Trajet d'une instruction** : l'étudiant conduit un petit programme (7 + 5) à travers le cycle lecture, décodage, exécution, écriture. Il clique le bloc qui envoie, puis celui qui reçoit. L'aide diminue d'une instruction à l'autre. « Dérouler cette instruction » sert de démonstration à l'enseignant. Machine simplifiée : une instruction par case mémoire, sans cache ni pipeline.
- **Atelier libre** : aucune consigne.

## Séances de la salle Réseaux

13 tickets, un ticket surprise et un réseau libre. Commandes disponibles sur les postes : `ipconfig`, `ping`, `tracert`, `nslookup`, `web`. Chaque PC est relié à une prise murale, puis au panneau de brassage, puis au commutateur. Un cordon peut être coupé à l'intérieur : l'établi a un testeur à huit voyants et trois cordons neufs. Le ticket se ferme quand tous les postes accèdent à l'intranet et à Internet. La note baisse si l'on modifie un réglage correct, demande un indice, ferme trop tôt ou se trompe de couche OSI.

## Séances de la salle Big Data

Un parcours de huit missions et un atelier libre. Disques et boutons sont en façade des baies ; les cordons réseau et secteur sont à l'arrière, il faut en faire le tour. Simplifications assumées : le délai de détection d'un nœud perdu est ramené à 10 secondes (environ 10 minutes et demie par défaut dans HDFS), et l'équipe fait elle-même les copies que HDFS lance automatiquement.

## Adresses utiles

`?solo=architecture`, `?solo=reseaux`, `?solo=bigdata` : exercice individuel. `?mode=demontage`, `montage`, `panne`, `examen`, `instruction` ou `libre` : séance de la salle Architecture. `?tuto` : ouvre directement le tutoriel, par exemple `?solo=reseaux&tuto`. `?q=low` ou `?q=high` : qualité graphique (allégée par défaut sur casque et mobile).

## Mettre en ligne

```bash
npm run build
npm start
```

`npm start` sert les pages et les salles partagées sur le port 8080 (variable `PORT` pour en changer). Il faut un hébergement qui exécute Node.js, placé derrière du HTTPS (exigé par les casques) et laissant passer les WebSockets. Un hébergement de fichiers seul ne permet que l'exercice individuel. Il n'y a pas de compte : toute personne qui a le lien ou le code peut entrer.

### Sur Vercel (exercice individuel)

`vercel.json` est prêt : importer le dépôt GitHub dans Vercel et garder les réglages proposés. Cette version (`npm run build:solo`) contient les trois salles et le mode casque, sans salles partagées ni QR code, car Vercel ne fait pas tourner `server/`. Pour travailler à plusieurs, utiliser `npm run build` puis `npm start` comme ci-dessus.

## Organisation du code

| Fichier | Contenu |
|---|---|
| `server/hub.js`, `server/ws.js`, `server/index.js` | Salles partagées, connexions, serveur de production |
| `src/app.js`, `src/subjects.js`, `src/invite.js` | Accueil, choix de la salle, QR code |
| `src/net.js`, `src/social.js`, `src/presence.js` | Connexion, équipe et journal, avatars |
| `src/stage.js` | Socle des salles Réseaux et Big Data : 3D, panneaux, tableau mural, casque |
| `src/network.js`, `src/reseaux.js` | Réseaux : modèle et salle |
| `src/cluster.js`, `src/bigdata.js` | Big Data : modèle et salle |
| `src/links.js`, `src/rope.js`, `src/hand.js`, `src/rack.js` | Câblage, cordons souples, main qui saisit, baies et prises |
| `src/walk.js`, `src/zoom.js` | Marche et zoom, communs aux trois salles |
| `src/tuto.js`, `src/marker.js` | Tutoriel : étapes, moteur et carte ; flèche jaune, commune aux trois salles |
| `src/share.js` | Partage de la salle Architecture |
| `src/rules.js` | Règles : ordre de montage, contrôle, démarrage, pannes, textes pédagogiques |
| `src/cycle.js`, `src/trace.js` | Trajet d'une instruction : modèle et vue 3D |
| `src/models.js` | Modèles 3D des pièces, à l'échelle 1:1 |
| `src/cables.js` | Câbles souples et connecteurs |
| `src/lab.js` | Gestes et animations |
| `src/controls.js`, `src/xr.js` | Souris et tactile, casque VR |
| `src/vr.js` | Confort en casque, commun aux trois salles : taille, tenue en main, éclairage, fluidité |
| `src/babylon.js`, `src/babylon-xr.js` | Parties de Babylon.js utilisées (ne jamais importer `@babylonjs/core` directement : 7 Mo) ; casque chargé à part |
| `src/room.js`, `src/materials.js` | Salle, lumière, matériaux |
| `src/screens.js`, `src/ui.js` | Écran du PC, tableau mural, interface |

`npm test` vérifie les règles, les pannes, le cluster et les salles partagées. `npm run dev` avec `?emu` simule un Quest 3 dans le navigateur.
