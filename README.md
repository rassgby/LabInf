# Salles de TP 3D

Plateforme de travaux pratiques en 3D, à plusieurs, dans un navigateur ou un casque de réalité virtuelle. Trois salles :

- **Architecture des ordinateurs** : 20 tables, chacune avec son PC, pour démonter, remonter, câbler et dépanner un PC, puis suivre une instruction de la mémoire au processeur.
- **Réseaux** : 12 PC, deux baies, une imprimante et une borne Wi-Fi. Partir d'un ticket d'incident, tester depuis les postes, suivre et rebrancher les câbles à la main, régler les équipements en ligne de commande, puis nommer la couche OSI en cause.
- **Big Data** : sept baies et 8 PC. Répartir un fichier sur douze nœuds, en débrancher un, rétablir la réplication, changer un disque, perdre le NameNode, puis lancer un calcul MapReduce.

L'accueil est une place avec trois bâtiments, un par salle. Pour entrer : cliquer un bâtiment (on s'y rend à pied ; un second clic fait entrer tout de suite), marcher jusqu'à sa porte, ou prendre le bouton de couleur en bas de l'écran. Sans 3D, ou en mode économie de données, une photo de la place et ces boutons suffisent. En casque, l'accueil s'utilise à l'écran : on entre en VR une fois dans une salle.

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

Le créateur est l'hôte : lui seul lance ou change la séance. Il peut nommer un autre hôte. On peut arriver en cours de route ou recharger la page sans rien perdre. Une salle vide se ferme après 45 minutes, et toutes les salles disparaissent si le serveur s'arrête. 24 personnes au maximum par salle. « S'exercer seul » n'enregistre rien et ne demande pas d'invitation.

## Le bâtiment commun (hors de l'accueil)

Il n'est plus proposé sur la place, mais reste ouvert à l'adresse `?solo=batiment`. Un rez-de-chaussée : hall avec accueil et plan, couloir, salles 01 Architecture, 02 Réseaux et 03 Big Data. Au sol, une ligne de couleur mène à chaque porte. Pour entrer : marcher contre la porte, la cliquer, appuyer sur E devant elle, ou choisir la salle dans le panneau. Dans une salle, on repart par la porte ou par le bouton « Couloir », et on ressort devant la bonne porte.

- Chaque salle garde son travail quand on en sort. « Recommencer » ne remet à neuf que la salle où l'on se trouve (en Architecture : que sa table).
- L'équipe reste connectée, même répartie dans plusieurs salles. Les panneaux du couloir et le panneau « Équipe » disent qui est où. On ne voit les gestes que des personnes présentes au même endroit.
- L'hôte du bâtiment lance la séance dans la salle où il est. Dans une salle où il n'est pas, c'est la première personne arrivée.

Un seul lieu est chargé à la fois : un court écran d'attente s'affiche à chaque porte. En casque, il faut appuyer de nouveau sur « Entrer en VR » après chaque porte. Seul (sans salle partagée), quitter ou recharger la page efface le travail.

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

S'approcher à moins de deux mètres, puis :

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

Flèches haut et bas (ou Z et S) pour avancer et reculer, flèches gauche et droite pour tourner sur place, Q et D pour faire un pas de côté, Maj pour aller plus vite. Page préc. et Page suiv. lèvent et baissent les yeux (avec Maj : se relever, se baisser). La tête se tourne aussi à la souris : la poser vers un bord de l'écran, ou glisser (le décor suit la souris ou le doigt) ; pincer pour zoomer. Tourner la tête ne déplace jamais la personne. Le corps prend son élan, s'arrête en un pas, ne traverse ni murs ni meubles et contourne tout seul le coin d'une table. La molette, ou + et -, zoome vers ce que vise la souris ; « Tout voir » (touche I) recadre. Le joystick sert sur tablette et téléphone.

En Architecture, on est toujours une personne : debout, ou penché sur sa table (« Se relever », « À ma table »). « Vue » (touche V) fait changer de place à pied. Réseaux et Big Data s'ouvrent debout, près de la porte ; dans ces deux salles, « Vue » tourne encore autour des objets.

## Tutoriel

Chaque salle a son tutoriel, proposé en tête du menu des séances et par le bouton « Tutoriel » : 15 étapes en Architecture, 10 en Réseaux, 13 en Big Data. Le trajet d'une instruction a le sien, en 5 étapes. Une étape demande un seul geste et se valide quand ce geste est réellement fait. Une flèche jaune désigne l'objet, le bouton attendu est entouré, « Montrer » y conduit la caméra. Les consignes s'adaptent à la souris, au tactile et au casque ; en casque, elles s'affichent au tableau mural.

L'hôte lance le tutoriel pour toute l'équipe, dans une salle où tout fonctionne : la séance en cours s'arrête, après confirmation. Un invité peut l'ouvrir seul pendant une séance : les étapes qui modifient le matériel sont alors retirées, pour ne pas gêner l'équipe.

## Les 20 tables de la salle Architecture

La salle fait 18 m sur 12,5 m : quatre rangs de cinq tables. Chaque table a son propre PC, démontable jusqu'à la dernière vis, avec son avancement, ses erreurs et sa note.

- **Changer de table** : s'arrêter devant en marchant, cliquer une table, ou ouvrir le plan (bouton « Table N », touche T). En casque : marcher jusqu'à elle ou la viser.
- **À l'arrivée** dans une salle partagée, chacun reçoit une table différente. À partir de la 21e personne, on partage. Dans le bâtiment, on choisit sa table en marchant.
- **À plusieurs sur un PC** : se mettre à la même table. Une pièce tenue par quelqu'un ne peut pas être prise par un autre.
- **Suivre la classe** : l'écran au-dessus de chaque table et le plan montrent qui s'y trouve et où il en est.
- **Séance** : l'hôte la lance sur les 20 tables à la fois. En dépannage, deux tables voisines n'ont jamais la même panne.
- **Recommencer** remet à neuf la seule machine de sa table ; tout le monde y a droit. Pendant un tutoriel, on reste à sa table.

Le PC de sa table est complet. Ceux des autres sont des copies qui montrent leur état réel : pièces retirées, câbles, boîtier couché, PC allumé. Loin de soi, elles sont simplifiées pour garder l'image fluide.

## Séances de la salle Architecture

- **Démontage guidé** et **Montage guidé** : étapes dans l'ordre, avec l'explication de chaque geste.
- **Dépannage** : 13 pannes tirées au sort, présentées comme une plainte de client.
- **Évaluation** : montage complet sans aide, chronométré, noté sur 20.
- **Trajet d'une instruction** : l'étudiant conduit un petit programme (7 + 5) à travers le cycle lecture, décodage, exécution, écriture. Il clique le bloc qui envoie, puis celui qui reçoit. L'aide diminue d'une instruction à l'autre. « Dérouler cette instruction » sert de démonstration à l'enseignant. Machine simplifiée : une instruction par case mémoire, sans cache ni pipeline.
- **Atelier libre** : aucune consigne.

## Séances de la salle Réseaux

16 tickets, un ticket surprise et un réseau libre. La salle fait 14,4 m sur 10,8 m. Quatre services occupent 12 PC, chacun dans son VLAN :

| VLAN | Service | Adresses |
|---|---|---|
| 10 | Compta : 4 PC et l'imprimante | fixes |
| 20 | Direction : 2 PC | fixes |
| 30 | Serveur 1 (intranet, DNS), serveur 2 (DHCP, fichiers) | fixes |
| 40 | Commercial : 3 PC | DHCP |
| 50 | Technique : 3 PC | DHCP |
| 60 | Wi-Fi invités : Internet seulement | fixes |

Chaque PC est relié à une prise murale, puis au panneau de brassage, puis au commutateur. Un cordon peut être coupé à l'intérieur : l'établi a un testeur à huit voyants et trois cordons neufs. Le ticket se ferme quand tous les postes accèdent à l'intranet et à Internet. La note baisse si l'on modifie un réglage correct, demande un indice, ferme trop tôt ou se trompe de couche OSI.

**S'asseoir à un poste** : cliquer sa chaise ou son écran, ou appuyer sur E. L'écran s'agrandit et montre un bureau façon Windows : ticket, terminal, navigateur, carte réseau (adresse fixe ou DHCP), équipements, plan d'adressage, explorateur et Bloc-notes. Dans le navigateur, l'intranet, un site Internet et la page de l'imprimante s'ouvrent, ou échouent, selon l'état réel du réseau.

**Dans le terminal** : `ipconfig` (`/all`, `/release`, `/renew`), `ping`, `tracert`, `nslookup`, `arp -a`, `route print`, `Test-NetConnection`, `curl`, `ssh`. Par SSH, on administre :

- le commutateur (`ssh admin@192.168.30.2`) et le routeur (`ssh admin@192.168.30.1`), avec des commandes proches de Cisco IOS : `show vlan brief`, `show interfaces status`, `configure terminal`, `switchport access vlan 10`, `no shutdown`, `show access-lists`… Les mots s'abrègent, « ? » donne la liste ;
- les serveurs (`192.168.30.10` et `.11`), sous Linux : `systemctl`, `ss -tlnp`, `journalctl`, `ip a`, `sudo poweroff`…

Une erreur tapée au terminal compte comme une erreur faite au panneau. Couper son propre port ferme la session, comme en vrai. Limites : un seul commutateur, VLAN et règles de filtrage fixés d'avance, connexion SSH sans mot de passe. En casque, le tableau mural propose les commandes les plus courantes.

## Séances de la salle Big Data

Un parcours de huit missions et un atelier libre, dans une salle de 14,4 m sur 10,2 m. Douze nœuds occupent six baies ; la septième, au centre, porte le NameNode et son secours. Disques et boutons sont en façade des baies ; les cordons réseau et secteur sont à l'arrière, il faut en faire le tour. Simplifications assumées : le délai de détection d'un nœud perdu est ramené à 10 secondes (environ 10 minutes et demie par défaut dans HDFS), et l'équipe fait elle-même les copies que HDFS lance automatiquement.

## Postes de travail simulés (salle Big Data)

Huit PC font face aux baies, indépendants les uns des autres. Cliquer une chaise ou un écran, ou appuyer sur E pour le plus proche : on y va à pied, on s'assoit, et l'écran s'agrandit. « Voir la salle » (Échap) le rend à sa taille réelle sans quitter la chaise ; « Se lever », ou un pas au clavier, remet debout. Si un collègue occupe la chaise, on regarde par-dessus son épaule. Le bureau, façon Windows, contient : terminal, explorateur, navigateur, Bloc-notes, variables d'environnement et gestionnaire des tâches. Rien n'est téléchargé ni exécuté pour de vrai.

Le guide du poste mène en 11 étapes vérifiées sur l'état réel du poste : Java 17, Hadoop 3.5.0, winutils, variables, fichiers XML, formatage, HDFS, envoi d'un fichier, YARN et MapReduce, Spark, puis connexion au cluster de la salle par SSH. Les oublis courants donnent le message du vrai outil : `JAVA_HOME` avec un espace, `winutils.exe` absent, terminal pas rouvert, NameNode non formaté ou reformaté (`Incompatible clusterIDs`), `mapreduce_shuffle` manquant…

Le poste voit le cluster de la salle : un nœud débranché dans les baies apparaît dans `hdfs dfsadmin -report`, `hdfs fsck` et sur `http://namenode:9870`. Le terminal, le disque et les réglages de chaque PC sont communs à l'équipe ; la place des fenêtres est propre à chacun. Pendant le parcours, chaque PC est aussi un client du cluster : une fenêtre montre le fichier et le résultat du calcul. En casque, le tableau mural propose les commandes de l'étape sous forme de boutons.

Limites : PySpark n'accepte que les opérations courantes sur les tableaux (pas de SQL, de boucles ni de jointures). L'archive winutils vient du TP : Apache n'en fournit pas. « Recommencer » et « Changer de séance » remettent les huit PC à neuf : ce qui y est installé est perdu.

## Adresses utiles

`?solo=batiment`, `?solo=architecture`, `?solo=reseaux`, `?solo=bigdata` : exercice individuel. `?mode=demontage`, `montage`, `panne`, `examen`, `instruction` ou `libre` : séance de la salle Architecture. `?tuto` : ouvre directement le tutoriel, par exemple `?solo=reseaux&tuto`. `?rendu=ancien` : salle Big Data sans les modèles Blender, pour comparer. `?q=low` ou `?q=high` : qualité graphique (allégée par défaut sur casque et mobile).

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
| `src/campus.js`, `src/parvis.js` | Place d'accueil en 3D ; son plan (façades, portes, obstacles), sans 3D. `src/img/campus.jpg` : photo affichée pendant le chargement |
| `src/jardin.js` | Ciel, herbe, arbres et bancs, communs à la place et au hall |
| `src/batiment.js` | Plan du bâtiment : lieux, portes, murs, qui est où. Modèle pur, utilisé aussi par `server/hub.js` |
| `src/hall.js`, `src/porte.js` | Hall et couloir ; portes, communes au hall et aux trois salles |
| `src/vie.js` | Vie d'un lieu : minuteurs et écouteurs arrêtés, mémoire rendue quand on passe une porte |
| `src/net.js`, `src/social.js`, `src/presence.js` | Connexion, équipe et journal, avatars |
| `src/stage.js` | Socle des salles Réseaux et Big Data : 3D, panneaux, tableau mural, casque |
| `src/salles.js`, `src/postes.js`, `src/moules.js` | Réseaux et Big Data : cotes des salles ; bureaux, PC et chaises où l'on s'assoit ; objets répétés dessinés en une fois |
| `src/network.js`, `src/equipements.js` | Réseaux : modèle, tickets et commandes ; commutateur, routeur et serveurs en SSH. Modèles purs, testés seuls |
| `src/reseaux.js`, `src/bureau-reseaux.js` | Réseaux : salle ; applications du bureau des PC |
| `src/cluster.js`, `src/bigdata.js` | Big Data : modèle et salle |
| `src/windows.js`, `src/fichiers.js`, `src/hadoop.js`, `src/pyspark.js` | Poste simulé : terminal et installations, disque, Hadoop, scripts PySpark. Modèle pur, testé seul |
| `src/bureau.js`, `src/bureau.css` | Bureau du poste : fenêtres et applications |
| `src/links.js`, `src/rope.js`, `src/hand.js`, `src/rack.js` | Câblage, cordons souples, main qui saisit, baies et prises |
| `src/walk.js`, `src/zoom.js` | Marche et zoom, communs aux trois salles |
| `src/tuto.js`, `src/marker.js` | Tutoriel : étapes, moteur et carte ; flèche jaune, commune aux trois salles |
| `src/tables.js` | Architecture : plan des 20 tables et état de chaque machine. Modèle pur, testé seul |
| `src/atelier.js`, `src/copies.js` | Architecture : changement de table (le vrai PC reste au centre, la salle glisse) ; copies des autres PC |
| `src/share.js` | Partage de la salle Architecture, table par table |
| `src/rules.js` | Règles : ordre de montage, contrôle, démarrage, pannes, textes pédagogiques |
| `src/cycle.js`, `src/trace.js` | Trajet d'une instruction : modèle et vue 3D |
| `src/models.js` | Modèles 3D des pièces, à l'échelle 1:1 |
| `src/cables.js` | Câbles souples et connecteurs |
| `src/lab.js` | Gestes et animations |
| `src/controls.js`, `src/xr.js` | Souris et tactile, casque VR |
| `src/vr.js` | Confort en casque, commun aux trois salles : taille, tenue en main, éclairage, fluidité |
| `src/babylon.js`, `src/babylon-xr.js` | Parties de Babylon.js utilisées (ne jamais importer `@babylonjs/core` directement : 7 Mo) ; casque chargé à part |
| `src/room.js`, `src/materials.js` | Salle, lumière, matériaux |
| `blender/`, `src/modeles/`, `src/modeles.js`, `src/lumiere.js` | Salle Big Data : modèles et lumière fabriqués dans Blender, et leur chargement (voir `blender/README.md`) |
| `src/screens.js`, `src/ui.js` | Écran du PC, tableau mural, interface |

`npm test` vérifie les règles, les pannes, les tables, le cluster, la place d'accueil, le bâtiment et les salles partagées. `server/` lit `src/batiment.js` : déployer les deux dossiers ensemble. `npm run dev` avec `?emu` simule un Quest 3 dans le navigateur.
