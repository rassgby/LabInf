// Tutoriel des salles : une étape = un geste, validée quand le geste est vraiment fait. Moteur et textes sans 3D (testés seuls), carte HTML en fin de fichier.
import * as K from './cluster.js';
import { setTimeout } from './vie.js';

/** Étape : { id, t : titre, souris, doigt, casque : consigne selon l'appareil, fait(c), et au besoin
 *  sauf : appareils sans cette étape ; mains : manipule le matériel (atelier libre seulement) ; si(c) : étape utile maintenant ?
 *  cible(c) : ce que montre la flèche 3D ; ui : bouton à entourer (ou fonction) ; montre : vue du bouton « Montrer » (true : la cible) ; panneau : a besoin du panneau de gauche ;
 *  lu : simple lecture, validée par un bouton }. [V] dans un texte : touche du clavier. */
const VUE = (t) => ({ id: 'vue', t: 'Changez de vue', sauf: ['casque'], ui: '#bar [data-a=view]', souris: `Appuyez sur [V] ou sur « Vue ». ${t}`, doigt: `Touchez « Vue ». ${t}`, fait: (c) => c.n('view') });
const REGARDER = { id: 'regarder', t: 'Regardez autour de vous', souris: 'Faites glisser le décor, ou posez la souris près d’un bord de l’écran : vous tournez la tête. [←] et [→] aussi.', doigt: 'Faites glisser un doigt sur le décor : la vue tourne.', casque: 'Tournez la tête, ou poussez le joystick droit sur le côté.', fait: (c) => c.look > 0.6 };
const ZOOMER = { id: 'zoomer', t: 'Approchez-vous', sauf: ['casque'], ui: '#zoom', souris: 'Tournez la molette, ou appuyez sur [+] et [-]. Le zoom va vers ce que vise la souris.', doigt: 'Écartez deux doigts, ou touchez + et −.', fait: (c) => c.zoom > 0.6 || c.n('zoom') };
const MARCHER = { id: 'marcher', t: 'Marchez dans la salle', ui: '#bar [data-a=walk]', souris: 'Avancez avec [↑], tournez-vous avec [←] et [→]. [Maj] : plus vite.', doigt: 'Touchez « Marcher », puis poussez le joystick rond : vers l’avant pour marcher, sur le côté pour tourner.', casque: 'Poussez le joystick gauche. Le joystick droit, poussé vers l’avant, téléporte.', fait: (c) => c.walk > 0.8 };

const vis = (s, p) => Object.keys(s.screws).filter((k) => k.startsWith(p + ':') && s.screws[k]), ram = (c) => ['ram1', 'ram2'].find((r) => !c.lab.s.parts[r]);
const ARCHI = {
  nom: 'Tutoriel de l’atelier', etapes: [
    REGARDER, ZOOMER, { ...MARCHER, ui: '#pad', doigt: 'Poussez le joystick rond : vers l’avant pour marcher, sur le côté pour tourner.' }, VUE('Vous revenez devant votre machine, puis vous passez d’un point de vue à l’autre.'),
    { id: 'bracelet', t: 'Mettez le bracelet', mains: true, ui: '#bar [data-a=strap]', cible: () => ({ kind: 'strap' }), souris: 'Cliquez « Bracelet », ou appuyez sur [5]. Il évite les décharges électrostatiques, qui abîment les composants.', doigt: 'Touchez « Bracelet ». Il évite les décharges électrostatiques, qui abîment les composants.', casque: 'Approchez la main du bracelet bleu, sur le tapis, et serrez la gâchette. Il évite les décharges électrostatiques.', fait: (c) => c.lab.s.strap },
    { id: 'cordon', t: 'Débranchez le cordon secteur', mains: true, montre: true, cible: () => ({ kind: 'cable', id: 'cord' }), souris: 'Cliquez la fiche noire, au mur ou derrière le boîtier. On n’ouvre jamais un PC sous tension.', doigt: 'Touchez la fiche noire, au mur ou derrière le boîtier. On n’ouvre jamais un PC sous tension.', casque: 'Prenez la fiche noire, au mur ou derrière le boîtier, puis tirez. On n’ouvre jamais un PC sous tension.', fait: (c) => !c.lab.s.cables.cord || !c.lab.s.far.cord },
    { id: 'visser', t: 'Dévissez le panneau', mains: true, montre: true, cible: (c) => ({ kind: 'screw', id: vis(c.lab.s, 'panel')[0] || 'panel:0' }), souris: 'Cliquez les deux grosses vis noires, à l’arrière. [Maj] + clic les retire ensemble. Elles se dévissent à la main.', doigt: 'Touchez les deux grosses vis noires, à l’arrière. Elles se dévissent à la main.', casque: 'Approchez la main des deux grosses vis noires, à l’arrière, et serrez la gâchette.', fait: (c) => !vis(c.lab.s, 'panel').length },
    { id: 'panneau', t: 'Retirez le panneau vitré', mains: true, montre: true, cible: () => ({ kind: 'part', id: 'panel' }), souris: 'Gardez le clic appuyé sur la vitre et faites-la glisser sur l’établi, puis relâchez.', doigt: 'Gardez le doigt sur la vitre et faites-la glisser sur l’établi, puis relâchez.', casque: 'Prenez la vitre avec la gâchette, écartez-la du boîtier et relâchez.', fait: (c) => !c.lab.s.parts.panel && !c.lab.held.has('panel') },
    { id: 'fiche', t: 'Lisez la fiche d’une pièce', sauf: ['casque'], souris: 'Cliquez une pièce du PC. Sa fiche s’ouvre à droite : rôle, caractéristiques, bon geste.', doigt: 'Touchez une pièce du PC. Sa fiche s’ouvre : rôle, caractéristiques, bon geste.', fait: (c) => c.ui.sel?.kind === 'part' && (c.ui.sel.id !== 'panel' || !c.libre) },
    { id: 'coucher', t: 'Couchez le boîtier', mains: true, ui: '#bar [data-a=tilt]', souris: 'Appuyez sur [C] ou sur « Coucher ». À plat, les pièces ne tombent pas.', doigt: 'Touchez « Coucher ». À plat, les pièces ne tombent pas.', casque: 'Sur le tableau mural, visez « Coucher le boîtier » et serrez la gâchette.', fait: (c) => !c.lab.s.upright && !c.lab.tilting },
    { id: 'tournevis', t: 'Prenez le tournevis', mains: true, ui: '#bar [data-a="tool:driver"]', cible: () => ({ kind: 'tool', id: 'driver' }), souris: 'Appuyez sur [2], ou cliquez « Tournevis ».', doigt: 'Touchez « Tournevis ».', casque: 'Prenez le tournevis orange posé sur le tapis.', fait: (c) => c.lab.tool === 'driver' },
    { id: 'vis', t: 'Dévissez la carte graphique', mains: true, montre: true, si: (c) => !!c.lab.s.parts.gpu && vis(c.lab.s, 'gpu').length > 0, cible: (c) => ({ kind: 'screw', id: vis(c.lab.s, 'gpu')[0] || 'gpu:0' }), souris: 'Cliquez une des deux vis de la carte graphique. « Montrer » vous y amène.', doigt: 'Touchez une des deux vis de la carte graphique. « Montrer » vous y amène.', casque: 'Approchez la pointe d’une vis de la carte graphique : l’outil s’aligne. Puis serrez la gâchette.', fait: (c) => c.n('screw', (e) => !/^panel/.test(e.id)) },
    { id: 'ram', t: 'Sortez une barrette de mémoire', mains: true, montre: true, si: (c) => !ram(c), cible: (c) => (c.lab.tool === 'hand' ? { kind: 'part', id: 'ram1' } : null), ui: '#bar [data-a="tool:hand"]', souris: 'Reprenez la main avec [1], puis faites glisser une barrette hors de la carte mère.', doigt: 'Touchez « Main », puis faites glisser une barrette hors de la carte mère.', casque: 'Rangez l’outil avec A ou X, puis prenez une barrette de mémoire.', fait: (c) => c.n('remove', (e) => /^ram/.test(e.id)) },
    { id: 'remonter', t: 'Remettez la barrette', mains: true, montre: 'plat', si: (c) => !!ram(c), cible: (c) => (ram(c) ? { kind: 'part', id: ram(c) } : null), souris: 'Faites-la glisser du tapis vers une silhouette bleue. Relâchez quand la silhouette devient verte.', doigt: 'Faites-la glisser du tapis vers une silhouette bleue. Relâchez quand la silhouette devient verte.', casque: 'Amenez-la sur une silhouette bleue. Relâchez quand la manette vibre et que la silhouette devient verte.', fait: (c) => c.n('install', (e) => /^ram/.test(e.id)) },
    { id: 'controler', t: 'Contrôlez le montage', mains: true, ui: '#bar [data-a=check]', souris: 'Cliquez « Contrôler » : la liste de ce qui manque s’affiche, et « Montrer » vous y conduit.', doigt: 'Touchez « Contrôler » : la liste de ce qui manque s’affiche, et « Montrer » vous y conduit.', casque: 'Sur le tableau mural, visez « Contrôler » : il annonce ce qui manque.', fait: (c) => c.n('check') && !c.ui.modal },
  ],
  fin: 'Le démontage guidé reprend ces gestes dans l’ordre, avec une explication à chaque étape. « Indice » vous aide quand vous êtes bloqué.', suite: ['mode:demontage', 'Démontage guidé'],
};

const CYCLE = {
  nom: 'Tutoriel du trajet', etapes: [
    { id: 'envoie', t: 'Choisissez le bloc qui envoie', souris: 'À gauche, l’intérieur du processeur ; à droite, la mémoire. Lisez la question, puis cliquez le bloc d’où part l’information. Au début, il est entouré de bleu.', doigt: 'À gauche, l’intérieur du processeur ; à droite, la mémoire. Lisez la question, puis touchez le bloc d’où part l’information. Au début, il est entouré de bleu.', casque: 'À gauche, l’intérieur du processeur ; à droite, la mémoire. Visez le bloc d’où part l’information, puis serrez la gâchette.', fait: (c) => !!c.trace.sel || c.k > c.k0 },
    { id: 'recoit', t: 'Choisissez le bloc qui reçoit', souris: 'Cliquez maintenant la destination. Une bille part avec l’adresse, l’instruction ou la donnée.', doigt: 'Touchez maintenant la destination. Une bille part avec l’adresse, l’instruction ou la donnée.', casque: 'Visez maintenant la destination et serrez la gâchette. Une bille part avec l’adresse, l’instruction ou la donnée.', fait: (c) => c.k > c.k0 },
    { ...ZOOMER, id: 'lire', t: 'Approchez-vous des panneaux', souris: 'Tournez la molette vers un panneau pour lire les registres. [V] passe des panneaux au PC, puis revient.', doigt: 'Écartez deux doigts sur un panneau pour lire les registres. « Vue » passe des panneaux au PC, puis revient.' },
    { id: 'phases', t: 'Continuez le cycle', souris: 'Lecture, décodage, exécution, écriture : la phase en cours est en jaune dans le panneau de gauche. Faites le transfert suivant.', casque: 'Lecture, décodage, exécution, écriture : la phase en cours est écrite sur le tableau mural. Faites le transfert suivant.', fait: (c) => c.k > c.k0 },
    { id: 'aide', t: 'Demandez de l’aide si besoin', lu: true, ui: '#bar [data-a=hint], #steps [data-a=demo]', souris: '« Indice » montre le trajet attendu et coûte un point. « Dérouler cette instruction » la joue devant vous. L’aide diminue d’une instruction à l’autre.' },
  ],
  fin: 'Terminez le programme : il calcule 7 + 5 et range le résultat dans la case 202.',
};

const FICHE = 'Fiche en main : cliquez une prise libre';
/** Cordon en attente : sa prise si on le tient, sinon la fiche qui pend */
const attente = (c, prise) => { if (c.tient) return prise(c.tient); const [k, o] = Object.entries(c.st.s.cords).find(([, x]) => (!x.a !== !x.b)) || []; return k && c.objet(`${k}.${o.a ? 'b' : 'a'}`); };
const RESEAUX = {
  nom: 'Tutoriel de la salle Réseaux', etapes: [
    REGARDER, ZOOMER, MARCHER, VUE('Il montre tour à tour l’ensemble, la baie réseau, l’arrière des postes, l’établi et les serveurs.'),
    { id: 'poste', t: 'Ouvrez un poste', panneau: true, ui: '#steps [data-act="sel:pc:pc1"]', cible: (c) => c.st.scr.pc1.node.position, montre: (c) => c.st.go([-5.18, 1.2, -3.9], -Math.PI / 2, 1.4, 1.25), souris: 'Cliquez « PC Compta 1 » dans le panneau de gauche. Pour l’utiliser comme un vrai PC, cliquez son écran ou sa chaise : vous vous asseyez devant.', doigt: 'Touchez « PC Compta 1 » dans le panneau. Pour l’utiliser comme un vrai PC, touchez son écran ou sa chaise : vous vous asseyez devant.', casque: 'Visez l’écran de PC Compta 1, ou son nom au tableau mural, puis serrez la gâchette.', fait: (c) => c.st.sel?.kind === 'pc' },
    { id: 'ping', t: 'Testez la liaison', mains: true, assis: 'Ouvrez le Terminal, tapez ping 192.168.30.10, puis Entrée. « Voir la salle » montre ensuite la bille qui suit les vrais câbles.', ui: '#fiche [data-act$=":ping 192.168.30.10"]', souris: 'Cliquez « ping serveur ». Une bille suit les vrais câbles : verte si le serveur répond, rouge là où elle s’arrête.', doigt: 'Touchez « ping serveur ». Une bille suit les vrais câbles : verte si le serveur répond, rouge là où elle s’arrête.', casque: 'Au tableau mural, visez « ping serveur ». Une bille suit les vrais câbles : verte si le serveur répond, rouge là où elle s’arrête.', fait: (c) => c.n('run', (e) => !!e.r.run) || c.n('pc', (e) => !!e.r.run) },
    { id: 'debrancher', t: 'Débranchez un cordon', mains: true, montre: 1, cible: (c) => c.objet('p1.b'), souris: 'Dans la baie, cliquez la fiche bleue du port 1 du commutateur. Vous la gardez en main, et le voyant du port s’éteint.', doigt: 'Dans la baie, touchez la fiche bleue du port 1 du commutateur. Vous la gardez en main, et le voyant du port s’éteint.', casque: 'Dans la baie, approchez la main de la fiche bleue du port 1 et gardez la gâchette serrée. Le voyant du port s’éteint.', fait: (c) => c.n('cord', (e) => e.r.fx === 'unplug') },
    { id: 'brancher', t: 'Rebranchez-le', mains: true, montre: 1, si: (c) => Object.values(c.st.s.cords).some((k) => !k.a !== !k.b), cible: (c) => attente(c, () => c.prise('sw1')), souris: `${FICHE}, ici le port 1. [Échap] la lâche. Un cordon tombé se reprend par la fiche ou par le câble.`, doigt: 'Fiche en main : touchez une prise libre, ici le port 1. Un cordon tombé se reprend par la fiche ou par le câble.', casque: 'Amenez la fiche devant le port 1. Quand la manette vibre, relâchez la gâchette.', fait: (c) => c.n('cord', (e) => e.r.fx === 'plug') },
    { id: 'port', t: 'Lisez un port du commutateur', montre: 1, cible: (c) => c.st.leds[10][0].position, souris: 'Cliquez une prise vide du commutateur : son état et son VLAN s’affichent. C’est là qu’ils se règlent.', doigt: 'Touchez une prise vide du commutateur : son état et son VLAN s’affichent. C’est là qu’ils se règlent.', casque: 'Visez une prise vide du commutateur et serrez la gâchette : son état et son VLAN s’affichent au tableau mural.', fait: (c) => ['port', 'sw'].includes(c.st.sel?.kind) },
    { id: 'plan', t: 'Consultez le plan d’adressage', panneau: true, ui: '#steps [data-act="sel:plan:plan"]', souris: 'Cliquez « Plan d’adressage » dans le panneau de gauche. Il donne le port, le VLAN et l’adresse corrects de chaque appareil.', doigt: 'Touchez « Plan d’adressage » dans le panneau. Il donne le port, le VLAN et l’adresse corrects de chaque appareil.', casque: 'Au tableau mural, visez « Plan d’adressage ». Il donne le port, le VLAN et l’adresse corrects de chaque appareil.', fait: (c) => c.st.sel?.kind === 'plan' },
  ],
  fin: 'Dans un ticket, testez depuis les postes, suivez les câbles, réparez, puis choisissez « Fermer le ticket » et la couche OSI en cause. Un cordon suspect se vérifie sur le testeur de l’établi.', suite: ['start:hasard', 'Prendre un ticket surprise'],
};

const libres = (s, b) => K.NODES.filter((n) => s.up[n] && !s.blocks[b].includes(n) && K.room(s, n).length);
const manque = (c) => { const s = c.st.s; return s.nn && K.BLOCKS.find((b) => { const l = K.live(s, b); return l.length && l.length < K.want(s) && libres(s, b).length; }); };
const boutons = (c) => { const b = manque(c); return !b ? '' : c.st.blk !== b ? `#steps [data-act="block:${b}"]` : libres(c.st.s, b).map((n) => `#steps [data-act="node:${n}"]`).join(); };
const trou = (c) => { const u = new Set(Object.values(c.st.s.disks).map((d) => d.at)); return K.NODES.flatMap((n) => [1, 2, 3, 4].map((i) => `${n}.${i}`)).find((x) => !u.has(x)); };
const sorti = (c) => Object.keys(c.st.s.disks).find((d) => !c.st.s.disks[d].at && !c.st.s.disks[d].neuf);
const copie = (c, verbe) => { const b = manque(c); return b ? `Le ${K.bl(b)} n’a plus que ${K.live(c.st.s, b).length} copies sur 3. Dans le panneau, ${verbe} « Bloc ${b.slice(1)} », puis un nœud qui ne l’a pas encore.` : 'Choisissez un bloc, puis le nœud qui le reçoit.'; };
const BIGDATA = {
  nom: 'Tutoriel de la salle Big Data', etapes: [
    REGARDER, ZOOMER, MARCHER, VUE('Il montre tour à tour l’ensemble, la façade, l’arrière des baies, les disques neufs et les postes de travail.'),
    { id: 'noeud', t: 'Lisez l’état d’un nœud', panneau: true, montre: 1, si: (c) => c.libre, ui: '#steps [data-act="see:dn1"]', cible: (c) => c.st.lcd.dn1.node.position, souris: 'Cliquez l’afficheur du nœud 1, ou son nom dans le panneau de gauche : état, stockage et blocs s’affichent.', doigt: 'Touchez l’afficheur du nœud 1, ou son nom dans le panneau : état, stockage et blocs s’affichent.', casque: 'Visez l’afficheur du nœud 1 et serrez la gâchette : état, stockage et blocs s’affichent au tableau mural.', fait: (c) => c.st.sel?.kind === 'node' },
    { id: 'disque', t: 'Retirez un disque', mains: true, montre: 1, cible: (c) => c.objet('disk.dn1-1'), souris: 'Cliquez un disque de couleur, en façade d’un nœud. Il contient un bloc du fichier, et il vous reste en main.', doigt: 'Touchez un disque de couleur, en façade d’un nœud. Il contient un bloc du fichier, et il vous reste en main.', casque: 'Approchez la main d’un disque de couleur, en façade, et gardez la gâchette serrée. Il contient un bloc du fichier.', fait: (c) => c.n('disk', (e) => e.r.fx === 'unplug') },
    { id: 'poser', t: 'Posez-le', mains: true, si: (c) => c.tient, souris: 'Cliquez le sol ou une table pour poser le disque. [Échap] le lâche.', doigt: 'Touchez le sol ou une table pour poser le disque.', casque: 'Relâchez la gâchette au-dessus du sol ou d’une table.', fait: (c) => !c.tient },
    { id: 'copier', t: 'Recopiez le bloc perdu', mains: true, panneau: true, si: (c) => !!manque(c), ui: boutons, souris: (c) => copie(c, 'cliquez'), doigt: (c) => copie(c, 'touchez'), casque: (c) => copie(c, 'visez'), fait: (c) => c.n('copy', (e) => !!e.r.fly) },
    { id: 'remettre', t: 'Remettez le disque', mains: true, montre: 1, si: (c) => !!trou(c), cible: (c) => (c.tient ? c.prise(trou(c)) : c.objet('disk.' + sorti(c))), souris: (c) => (c.tient ? 'Disque en main : cliquez le logement vide. « Montrer » vous y amène.' : 'Cliquez le disque pour le reprendre. « Montrer » le retrouve.'), doigt: (c) => (c.tient ? 'Disque en main : touchez le logement vide. « Montrer » vous y amène.' : 'Touchez le disque pour le reprendre. « Montrer » le retrouve.'), casque: 'Reprenez le disque et amenez-le devant le logement vide. Quand la manette vibre, relâchez.', fait: (c) => c.n('disk', (e) => !!e.a.at) },
    { id: 'debrancher', t: 'Débranchez un nœud', mains: true, montre: 2, cible: (c) => c.objet('e_dn1.a'), souris: 'Les cordons sont à l’arrière des baies : faites-en le tour, ou appuyez sur [V]. Cliquez la fiche bleue d’un nœud. Le NameNode ne le reçoit plus.', doigt: 'Les cordons sont à l’arrière des baies : faites-en le tour, ou touchez « Vue ». Touchez la fiche bleue d’un nœud. Le NameNode ne le reçoit plus.', casque: 'Faites le tour des baies : les cordons sont à l’arrière. Prenez la fiche bleue d’un nœud et tirez. Le NameNode ne le reçoit plus.', fait: (c) => c.n('cord', (e) => e.r.fx === 'unplug') },
    { id: 'brancher', t: 'Rebranchez-le', mains: true, montre: 2, si: (c) => Object.values(c.st.s.cords).some((k) => !k.a || !k.b), cible: (c) => attente(c, (id) => { const [, t, h, e] = /^([ep])_(\w+)\.(\w)/.exec(id) || []; return e === 'a' ? c.prise(`${h}.${t}`) : null; }), souris: `${FICHE}, sur le nœud. Un cordon tombé se reprend par la fiche ou par le câble.`, doigt: 'Fiche en main : touchez une prise libre, sur le nœud. Un cordon tombé se reprend par la fiche ou par le câble.', casque: 'Amenez la fiche devant la prise libre du nœud. Quand la manette vibre, relâchez.', fait: (c) => c.n('cord', (e) => e.r.fx === 'plug') },
    { id: 'bouton', t: 'Éteignez un nœud, puis rallumez-le', mains: true, montre: 1, cible: (c) => c.objet('btn.dn3'), souris: 'Chaque machine a un bouton rond, à droite de sa façade. Cliquez-le une fois pour éteindre, une autre pour rallumer.', doigt: 'Chaque machine a un bouton rond, à droite de sa façade. Touchez-le une fois pour éteindre, une autre pour rallumer.', casque: 'Chaque machine a un bouton rond, à droite de sa façade. Approchez la main et serrez la gâchette, deux fois.', fait: (c) => c.n('btn') && K.NODES.every((n) => c.st.s.on[n]) },
    { id: 'assise', t: 'Asseyez-vous à un poste', sauf: ['casque'], cible: (c) => c.st.chaise?.siege, montre: (c) => c.st.def.assise(c.st), souris: 'Cliquez une chaise, face aux baies, ou appuyez sur [E]. L’écran s’agrandit. « Se lever » vous remet debout.', doigt: 'Touchez une chaise, face aux baies. L’écran s’agrandit. « Se lever » vous remet debout.', fait: (c) => c.n('assis') },
  ],
  fin: 'Le parcours complet enchaîne huit missions avec ces mêmes gestes : répartir, lire, réparer, puis calculer. La carte des blocs, à droite, dit toujours où sont les copies.', suite: ['start:parcours', 'Commencer le parcours'],
};
export const TUTOS = { architecture: ARCHI, instruction: CYCLE, reseaux: RESEAUX, bigdata: BIGDATA };

const mem = { get: (k) => { try { return localStorage.getItem('tuto:' + k); } catch { return null; } }, set: (k) => { try { localStorage.setItem('tuto:' + k, '1'); } catch { /* sans mémoire */ } } };
/** Déjà suivi jusqu'au bout sur cet appareil ? */
export const vu = (id) => !!mem.get(id);
/** Texte de l'entrée « Tutoriel » des menus de séance */
export const invite = (id) => (vu(id) ? 'Revoir les gestes de la salle, pas à pas.' : 'Première visite ? Apprenez les gestes de la salle, pas à pas.');

export class Coach {
  /** o : { ctx() : objets de la salle, appareil() : 'souris' | 'doigt' | 'casque', libre(), hote(), cible(x | null), montre(x), change(etape), son(ok) } */
  constructor(o) { this.o = o; this.on = false; this.ev = []; }
  start(id) { this.stop(); this.id = id; this.T = TUTOS[id]; this.on = true; this.i = -1; this.end = false; this.next(); }
  stop() { if (!this.on) return; this.on = false; this.ok = 0; this.point(null); this.o.change(null); }
  get step() { return this.on && !this.end ? this.T.etapes[this.i] : null; }
  /** Étapes prévues pour cet appareil et cette séance */
  has(e) { return !e.sauf?.includes(this.o.appareil()) && (!e.mains || this.o.libre()); }
  c() { const x = this.o.ctx(), k = x.trace?.c?.k ?? 0; return { ...x, k, k0: this.k0 ?? k, libre: this.o.libre(), look: this.look, zoom: this.zoom, walk: this.walk, n: (t, f) => this.ev.some((e) => e.t === t && (!f || f(e))) }; }
  /** k0 : avancement du programme au moment du geste précédent, pour ne rien perdre si l'on va vite */
  next(k0) {
    if (!this.on) return; const L = this.T.etapes; this.ok = 0; this.ev = []; this.look = this.zoom = this.walk = 0; this.k0 = null; this.k0 = k0 ?? this.c().k;
    for (this.i++; this.i < L.length; this.i++) { const e = L[this.i], c = this.c(); if (this.has(e) && (!e.si || e.si(c)) && (e.lu || !e.fait(c))) break; }
    if (this.i >= L.length) { this.end = true; mem.set(this.id); this.point(null); } this.o.change(this.step);
  }
  /** Geste de l'utilisateur : did('cord', { a, r }) */
  did(t, d = {}) { if (this.step && !this.ok) this.ev.push({ ...d, t }); }
  /** Mouvements de caméra voulus par l'utilisateur : angle (rad), zoom, marche (m) */
  moved(look, zoom, walk) { if (!this.step) return; this.look += look; this.zoom += zoom; this.walk += walk; }
  tick(dt) {
    const e = this.step; if (!e) return; if (this.ok) { if ((this.ok -= dt) <= 0) this.next(this.k1); return; } if (!this.has(e)) return this.next(); const c = this.c();
    if (!e.lu && e.fait(c)) { this.ok = 0.9; this.k1 = c.k; this.point(null); this.o.son?.(true); this.o.change(e); return; } this.point(e.cible?.(c) || null);
  }
  point(x) { if (!x && !this.pt) return; this.pt = !!x; this.o.cible(x); }
  act(k) { const e = this.step; if (k === 'passer' || k === 'suivant') { if (e) this.next(this.ok ? this.k1 : null); } else if (k === 'quitter') this.stop(); else if (k === 'montrer' && e?.montre != null) this.o.montre(e.montre, e.cible?.(this.c())); }
  text(e = this.step) { const t = e && (e[this.o.appareil()] || e.souris); return typeof t === 'function' ? t(this.c()) : t || ''; }
  /** Contenu de la carte, identique en HTML et sur les tableaux muraux. brut : sans les crochets des touches */
  view(brut) {
    if (!this.on) return null; const f = (t) => (brut ? t.replace(/\[([^\]]+)\]/g, '$1') : t).replace(/ (?=[:;?!»])|(?<=«) /g, '\u00a0'), B = (id, label, pri) => ({ id: /:/.test(id) ? id : 'tuto:' + id, label, pri });
    if (this.end) { const s = this.o.hote() && this.T.suite, sans = !this.o.libre() && this.id !== 'instruction'; return { kicker: this.T.nom, title: 'À vous de jouer', text: f(sans ? 'Vous savez vous déplacer et lire les panneaux. Pour vous entraîner aux gestes, demandez à l’hôte de lancer le tutoriel.' : this.T.fin), part: 1, ok: true, b: [...(s ? [B(s[0], s[1], true)] : []), B('quitter', 'Fermer', !s)] }; }
    const e = this.step, L = this.T.etapes.filter((x) => this.has(x)), i = L.indexOf(e);
    return { kicker: this.ok ? 'C’est fait' : `Tutoriel, étape ${i + 1} sur ${L.length}`, title: e.t, text: f(this.text(e)), part: (i + (this.ok ? 1 : 0)) / L.length, ok: !!this.ok, b: [...(e.lu ? [B('suivant', 'J’ai compris', true)] : e.montre != null ? [B('montrer', 'Montrer')] : []), ...(e.lu ? [] : [B('passer', 'Passer')]), B('quitter', 'Quitter')] };
  }
}

/** Mesure ce que l'utilisateur fait de la caméra, sans compter les déplacements automatiques */
export class Moves {
  constructor(coach) { this.c = coach; this.p = null; }
  /** cam : caméra active ; fly : vol automatique en cours ; xr : casque */
  tick(dt, cam, walk, zoom, fly, xr) {
    if (!this.c.step) { this.p = null; return; } const g = cam.globalPosition, d = xr ? cam.getForwardRay(1).direction : null, n = xr ? { xr, a: Math.atan2(d.z, d.x), b: Math.asin(Math.max(-1, Math.min(1, d.y))), x: g.x, z: g.z } : { xr, a: cam.alpha, b: cam.beta, r: cam.radius, w: walk.on }, p = this.p; this.p = n;
    if (!p || p.xr !== xr || fly || (!xr && (walk.aim || walk.auto?.vue || walk.seat?.t < 1 || p.w !== n.w))) return; // on y est conduit : ce n'est pas un geste de l'utilisateur
    const da = n.a - p.a, look = Math.abs(Math.atan2(Math.sin(da), Math.cos(da))) + Math.abs(n.b - p.b);
    if (xr) { const m = Math.hypot(n.x - p.x, n.z - p.z); this.c.moved(look > 0.004 ? look : 0, 0, m > 0.004 ? m : 0); return; } // sans les tremblements naturels
    this.c.moved(zoom.left ? 0 : look, zoom.left ? dt * 3 : walk.on ? 0 : Math.abs(Math.log(n.r / p.r)), walk.on ? Math.hypot(walk.v.x, walk.v.z) * dt : 0);
  }
}

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** Carte affichée dans l'interface ; elle pousse le panneau de gauche vers le bas et entoure le bouton attendu */
export class Card {
  constructor(root, coach) {
    this.root = root; this.c = coach; const e = (this.el = document.createElement('section')); e.id = 'tuto'; e.className = 'pn'; e.hidden = true; e.setAttribute('aria-label', 'Tutoriel'); e.innerHTML = '<div aria-live="polite"></div><div class="row"></div>'; root.append(e);
    new ResizeObserver(() => root.style.setProperty('--th', e.hidden ? '0px' : `${e.offsetHeight + 8}px`)).observe(e);
  }
  draw() {
    const v = this.c.view(), e = this.el, j = JSON.stringify(v); this.root.classList.toggle('tuto', !!v); this.root.classList.toggle('seul', !!v && this.c.o.libre()); this.root.querySelector('#bar [data-a=tuto]')?.setAttribute('aria-pressed', !!v);
    if (j !== this.j) { this.j = j; e.hidden = !v; if (v) { e.classList.toggle('ok', v.ok); e.firstChild.innerHTML = `<p>${esc(v.kicker)}</p><div class="bar"><i style="width:${v.part * 100}%"></i></div><h2>${esc(v.title)}</h2><p class="do">${esc(v.text).replace(/\[([^\]]+)\]/g, '<kbd>$1</kbd>')}</p>`; e.lastChild.innerHTML = v.b.map((b) => `<button class="b ${b.pri ? 'pri' : 'lin'}" data-${/^start:/.test(b.id) ? 'act' : 'a'}="${b.id}">${esc(b.label)}</button>`).join(''); } else this.root.style.setProperty('--th', '0px'); }
    const s = this.c.step, u = s && !this.c.ok && (typeof s.ui === 'function' ? s.ui(this.c.c()) : s.ui), on = u ? [...this.root.querySelectorAll(u)] : []; for (const x of this.root.querySelectorAll('.vise')) if (!on.includes(x)) x.classList.remove('vise'); on.forEach((x) => x.classList.add('vise'));
    if (on.length && this.seen !== s) { this.seen = s; setTimeout(() => { const x = this.root.querySelector('#steps .vise,#fiche .vise'), p = x?.closest('#steps,#fiche'); if (p) p.scrollTop += Math.max(0, x.getBoundingClientRect().bottom + 14 - p.getBoundingClientRect().bottom); const k = this.root.querySelector('#bar .vise'), q = k?.closest('#bar'); if (q) q.scrollLeft += k.getBoundingClientRect().left + k.offsetWidth / 2 - q.getBoundingClientRect().left - q.offsetWidth / 2; }, 200); } // une fois le panneau à sa taille, sans gêner ensuite le défilement
  }
}
