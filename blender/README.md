# Modèles et lumière fabriqués dans Blender

Essai sur la salle Big Data. Blender 5.3 suffit, aucun module à ajouter. S'il n'est pas dans `/Applications`, indiquer son chemin dans la variable `BLENDER`.

| Commande | Effet |
|---|---|
| `npm run blender:serveur` | Refait le tiroir de disque et les deux serveurs (`src/modeles/*.glb`), et `serveur.blend` pour les regarder |
| `npm run blender:scene` | Attend les volumes de la salle. Avec `npm run dev` lancé, ouvrir `http://localhost:5173/?solo=bigdata&export` |
| `npm run blender:lumiere` | Recalcule la lumière du sol, des murs et du plafond (`src/modeles/bigdata-lumiere.*`) |

- Les cotes de la salle (`src/salles.js`) partent avec ses volumes. Si elles changent, la salle s'affiche avec un éclairage en temps réel jusqu'au prochain calcul.
- Un meuble ou une baie change de place : relancer `blender:scene`, puis `blender:lumiere`. Sinon les ombres au sol restent à l'ancien endroit.
- `serveur.py` réécrit `serveur.blend` et les `.glb` : une retouche faite à la main dans Blender serait perdue. Reporter la modification dans le script, ou enregistrer sous un autre nom.
- Nom d'une matière : matière du code et teinte, par exemple `plastic|#2c3236` (voir `src/materials.js`).
- `?rendu=ancien` affiche la salle sans rien de Blender, pour comparer.
- Si un modèle ne se charge pas, la salle revient aux formes simples.
