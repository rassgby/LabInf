// Cluster de stockage et de calcul simulé (principes de HDFS et MapReduce). Modèle pur, testé seul.
import { trace, move, pos } from './links.js';
import * as W from './windows.js';
import { espace, ecrire } from './hadoop.js';
/** Six baies de deux nœuds, et au milieu la baie M : les deux NameNode et le commutateur central */
export const BAIES = [...'ABCMDEF'], NODES = Array.from({ length: 12 }, (_, i) => `dn${i + 1}`), RACK = Object.fromEntries(NODES.map((n, i) => [n, 'ABCDEF'[i >> 1]])), BLOCKS = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6'], RF = 3, POSTES = 8, TAILLE = BLOCKS.length * 128;
export const label = (n) => (n === 'nn' ? 'NameNode' : `Nœud ${n.slice(2)}`), bl = (b) => `bloc ${b.slice(1)}`;
export const PART = { b1: { Dakar: 420, Thiès: 130, 'Saint-Louis': 90 }, b2: { Dakar: 310, Thiès: 180, Ziguinchor: 75 }, b3: { Dakar: 505, 'Saint-Louis': 120, Ziguinchor: 60 }, b4: { Dakar: 265, Thiès: 140, 'Saint-Louis': 85, Ziguinchor: 95 }, b5: { Dakar: 380, Thiès: 160, Ziguinchor: 110 }, b6: { Dakar: 290, 'Saint-Louis': 105, Ziguinchor: 70 } };
export const STEPS = [['place', 'Répartir le fichier'], ['read', 'Lire le fichier'], ['fail', 'Perdre un nœud'], ['heal', 'Rétablir la réplication'], ['back', 'Accueillir le nœud réparé'], ['disk', 'Changer un disque'], ['name', 'Perdre le NameNode'], ['map', 'Calculer près des données']];
export const QUIZ = {
  quiz: { q: 'Un nœud a disparu. Le fichier est-il encore lisible en entier ?', o: ['Non, ses blocs sont perdus', 'Oui, chaque bloc garde au moins deux copies', 'Oui, mais seulement après le retour du nœud'], ok: 1, why: 'Avec trois copies par bloc, la perte d’un nœud en laisse toujours deux.', next: 'heal' },
  nnq: { q: 'Tous les blocs sont encore sur les disques. Pourquoi ne peut-on plus lire le fichier ?', o: ['Les blocs ont été effacés', 'Les nœuds refusent de répondre', 'Plus personne ne sait quels blocs forment le fichier, ni où ils sont'], ok: 2, why: 'Le NameNode ne stocke pas les données : il en tient la carte. Sans lui, les blocs existent mais restent introuvables.', next: 'standby' },
};
// ---- matériel : prises, cordons, disques. Chaque machine a un cordon réseau (e) et un cordon secteur (p)
export const HOSTS = [...NODES, 'nn', 'nn2'], RK = { ...RACK, nn: 'M', nn2: 'M' };
export const JACKS = Object.fromEntries([...HOSTS.flatMap((h) => [[`${h}.e`, 'rj'], [`${h}.p`, 'c13']]), ...BAIES.flatMap((k) => [1, 2, 3, 4, 5, 6, 7, 8].flatMap((i) => [[`s${k}${i}`, 'rj'], [`p${k}${i}`, 'c14']]))]);
export const jackName = (j) => { const [h, k] = j.split('.'); return k ? `${k === 'e' ? 'prise réseau' : 'alimentation'} : ${h === 'nn2' ? 'NameNode de secours' : label(h)}` : `${j[0] === 's' ? 'commutateur' : 'bandeau électrique'} ${j[1]}, prise ${j[2]}`; };
const cords = () => { const o = {}, n = Object.fromEntries(BAIES.map((k) => [k, 0])); for (const h of HOSTS) { const k = RK[h], i = ++n[k]; o['e_' + h] = { a: h + '.e', b: `s${k}${i}` }; o['p_' + h] = { a: h + '.p', b: `p${k}${i}`, ta: 'c13', tb: 'c14' }; } [...'ABCDEF'].forEach((k, i) => { o['u' + k] = { a: `s${k}8`, b: `sM${i + 3}` }; }); return o; };
export const powered = (s, h) => /^p/.test(trace(s, h + '.p').end || '');
const joined = (s, k) => k === 'M' || [1, 2, 3, 4, 5, 6, 7, 8].some((i) => /^sM/.test(trace(s, `s${k}${i}`).end || ''));
/** Atteint-on le cœur du réseau depuis cette machine ? */
export const netted = (s, h) => { const t = trace(s, h + '.e').end || ''; return /^s[A-FM]/.test(t) && joined(s, t[1]); };
export const alive = (s, h) => s.on[h] && powered(s, h) && netted(s, h);
export const why = (s, h) => (!powered(s, h) ? 'sans courant' : !s.on[h] ? 'éteint' : !netted(s, h) ? 'hors réseau' : 'en marche');
const nodeOf = (d) => d.at && d.at.split('.')[0], sick = (s) => Object.values(s.disks).find((d) => d.at && !d.ok);
const diskOf = (s, n, b) => Object.values(s.disks).find((d) => d.ok && d.has === b && nodeOf(d) === n);
export const room = (s, n) => Object.values(s.disks).filter((d) => d.ok && !d.has && nodeOf(d) === n).sort((a, b) => (a.at < b.at ? -1 : 1));
function put(s, n, b) { const l = room(s, n), d = l.find((x) => x.at.endsWith('.' + b.slice(1))) || l[0]; if (!d) return false; d.has = b; s.blocks[b].push(n); return true; }
function del(s, n, b) { const d = diskOf(s, n, b); if (d) d.has = null; s.blocks[b] = s.blocks[b].filter((x) => x !== n); }
/** Après un geste sur les disques : quels blocs sont vraiment présents ? */
function scan(s) { for (const b of BLOCKS) { const now = NODES.filter((n) => diskOf(s, n, b)); s.blocks[b] = [...s.blocks[b].filter((n) => now.includes(n)), ...now.filter((n) => !s.blocks[b].includes(n))]; } }
const enTrop = (s) => BLOCKS.some((b) => s.blocks[b].length > RF);
/** Le cluster est de nouveau complet : un disque lâche */
function panne(s) { const d = diskOf(s, s.blocks.b1[0], 'b1'); d.ok = false; scan(s); s.phase = 'disk'; return 'Le cluster est de nouveau au complet. Mais un disque vient de tomber en panne.'; }
/** Après un geste sur les câbles ou les boutons : qui vit, qui ne répond plus ? */
function pulse(s) {
  const o = {}; for (const n of NODES) { const v = alive(s, n); if (v === s.up[n]) continue; s.up[n] = v; s.k++; if (v) { s.seen[n] = true; if (s.phase === 'wait') s.phase = 'fail'; Object.assign(o, { msg: s.phase === 'back' ? (enTrop(s) ? 'Le nœud revient avec ses anciens blocs : certains ont maintenant quatre copies.' : panne(s)) : `${label(n)} répond de nouveau.`, kind: 'info', fx: 'on' }); } else { s.lost = n; if (s.phase === 'fail') s.phase = 'wait'; Object.assign(o, { msg: `${label(n)} ne répond plus. Le NameNode attend encore ses signaux avant de le déclarer perdu.`, kind: 'warn', fx: 'off' }); } }
  const v = alive(s, 'nn'), w = alive(s, 'nn2'); if (!s.spare && v !== s.nn) { s.nn = v; if (!v) { if (s.phase === 'name') s.phase = 'nnq'; Object.assign(o, { msg: 'Le NameNode ne répond plus. Le client ne peut plus lire le fichier.', kind: 'danger', fx: 'off' }); } else Object.assign(o, { msg: 'Le NameNode répond de nouveau.', kind: 'ok', fx: 'on' }); } else if (s.spare && w !== s.nn) { s.nn = w; Object.assign(o, w ? { msg: 'Le NameNode de secours répond de nouveau.', kind: 'ok', fx: 'on' } : { msg: 'Le NameNode de secours ne répond plus.', kind: 'danger', fx: 'off' }); } return o;
}
/** Pendant le parcours, on ne coupe que ce que la mission demande */
export function allowed(s, h) { if (s.mode === 'libre') return true; if (NODES.includes(h)) return s.phase === 'fail' || (s.phase === 'back' && !s.up[h]); return h === 'nn' && s.phase === 'name'; }
export const cordHost = (c) => (/^[ep]_/.test(c) ? c.slice(2) : null);
export const diskFree = (s, d) => { const x = s.disks[d]; return !x.at || s.mode === 'libre' || (s.phase === 'disk' && !x.ok); };
const WAITING = { msg: 'Pas maintenant : cette machine travaille. Suivez la mission en cours, ou choisissez l’atelier libre.', kind: 'info' };

export function init(a = {}) {
  const s = { mode: a.mode === 'libre' ? 'libre' : 'parcours', phase: 'place', blocks: Object.fromEntries(BLOCKS.map((b) => [b, []])), up: Object.fromEntries(NODES.map((n) => [n, true])), seen: Object.fromEntries(NODES.map((n) => [n, true])), nn: true, spare: false, asked: false, read: [], maps: {}, total: null, lost: null, errs: 0, hints: 0, k: 0 };
  s.cords = cords(); s.on = Object.fromEntries(HOSTS.map((h) => [h, true])); s.disks = {}; for (const n of NODES) for (let i = 1; i <= 4; i++) s.disks[`${n}-${i}`] = { at: `${n}.${i}`, ok: true, has: null }; for (const i of [1, 2, 3]) s.disks['neuf' + i] = { at: null, ok: true, has: null, neuf: true };
  s.pcs = Array.from({ length: POSTES }, (_, i) => W.machine(i + 1)); s.jobs = []; s.hdfs = espace(); for (const [d, o] of [['/data', 'hadoop'], ['/tmp', 'hadoop'], ['/user', 'hadoop'], ['/user/etudiant', 'etudiant']]) s.hdfs.f[d] = { d: 1, o, k: s.hdfs.k++ };
  if (s.mode === 'libre') { fill(s); s.phase = 'libre'; } return s;
}
export const load = (s, n) => BLOCKS.filter((b) => s.blocks[b].includes(n)).length, live = (s, b) => s.blocks[b].filter((n) => s.up[n]), known = (s, b) => s.blocks[b].filter((n) => s.seen[n]);
export const upCount = (s) => NODES.filter((n) => s.up[n]).length, readable = (s) => s.nn && BLOCKS.every((b) => live(s, b).length), want = (s) => Math.min(RF, NODES.filter((n) => s.seen[n]).length);
export function fill(s) { for (const b of BLOCKS) while (s.blocks[b].length < RF) { const n = NODES.filter((x) => s.up[x] && !s.blocks[b].includes(x) && room(s, x).length).sort((x, y) => load(s, x) - load(s, y))[0]; if (!n || !put(s, n, b)) break; } }
export const totals = () => { const t = {}; for (const b of BLOCKS) for (const c in PART[b]) t[c] = (t[c] || 0) + PART[b][c]; return t; };
export const note = (s) => Math.max(0, Math.round((20 - s.errs * 0.5 - s.hints) * 2) / 2);
export const stepIndex = (s) => ({ place: 0, read: 1, fail: 2, wait: 2, quiz: 2, heal: 3, back: 4, disk: 5, name: 6, nnq: 6, standby: 6, map: 7, fini: 8, libre: -1 })[s.phase];
export const HINT = { place: 'Un nœud ne garde jamais deux copies du même bloc : une panne les perdrait ensemble.', read: 'Le client demande d’abord au NameNode où se trouvent les blocs. Il lit ensuite chaque bloc sur un nœud qui le possède.', fail: 'Derrière les baies, débranchez le cordon secteur ou réseau d’un nœud. Son bouton, en façade, marche aussi.', heal: 'Un bloc à deux copies doit être recopié vers le nœud actif qui ne l’a pas encore.', disk: 'Le disque en panne a un voyant orange. Tirez-le, prenez un disque neuf sur la table et glissez-le dans le même logement.', back: 'Rebranchez le nœud ou rallumez-le, puis supprimez une copie de chaque bloc qui en a quatre.', name: 'Le NameNode est en haut de la baie M, au milieu. Débranchez-le par l’arrière ou appuyez sur son bouton.', standby: 'Le NameNode de secours tient la même carte à jour.', map: 'Confiez chaque bloc à un nœud qui le possède déjà.' };

// ---- ordinateurs de la salle : ce qu'ils voient du cluster par le réseau
export const VENTES = '/data/ventes_2026.csv', NOM = { nn: 'namenode', ...Object.fromEntries(NODES.map((n, i) => [n, `noeud${i + 1}`])) };
const IP = { nn: 10, ...Object.fromEntries(NODES.map((n, i) => [n, 11 + i])) }, ip = (h) => `192.168.30.${IP[h]}`, CSV = 'ville,mois,montant\n' + BLOCKS.flatMap((b, i) => Object.entries(PART[b]).map(([v, n]) => `${v},2026-0${i + 1},${n}`)).join('\n') + '\n';
export function lan(s) {
  const node = (n) => ({ id: n, nom: NOM[n], ip: ip(n), up: s.up[n], seen: s.seen[n], rack: 'baie-' + RACK[n].toLowerCase() }), F = s.hdfs.f; if (BLOCKS.every((b) => s.blocks[b].length)) { if (!F[VENTES]) ecrire(s.hdfs, VENTES, { s: TAILLE * 1048576, t: CSV, r: RF, salle: true }, 'hadoop'); } else delete F[VENTES];
  return { nn: s.nn, ns: s.hdfs, jobs: s.jobs, nodes: () => NODES.map(node), blocs: (i) => s.blocks[BLOCKS[i]].map(node),
    /** Nom ou adresse, résolu par le fichier hosts du poste */
    hote(h, m) { h = String(h || '').toLowerCase(); if (/^(localhost|127\.0\.0\.1|0\.0\.0\.0)$/.test(h) || h === m.nom.toLowerCase() || h === m.ip) return { local: true, ip: '127.0.0.1', up: true, nom: m.nom }; let a = /^[\d.]+$/.test(h) ? h : null; if (!a) for (const l of (W.get(m, 'C:\\Windows\\System32\\drivers\\etc\\hosts')?.t || '').split('\n')) { const [x, ...n] = l.replace(/#.*/, '').trim().split(/\s+/); if (n.some((y) => y.toLowerCase() === h)) { a = x; break; } } if (!a) return null; if (a === '192.168.30.1') return { ip: a, up: true }; const k = Object.keys(IP).find((n) => ip(n) === a); return k ? { id: k, nom: NOM[k], ip: a, up: k === 'nn' ? s.nn : s.up[k] } : { ip: a, up: s.pcs.some((p) => p && p.ip === a && p.on) }; } };
}

export function reduce(s, a) {
  const free = s.mode === 'libre', no = (msg) => { s.errs++; return { msg, kind: 'warn', fx: 'error' }; }, isN = NODES.includes(a.n), isB = BLOCKS.includes(a.b), go = (p) => { s.phase = p; }, L = (log, o = {}) => ({ log, ...o });
  switch (a.t) {
    case 'pc': { const m = Number.isInteger(a.i) && s.pcs[a.i]; if (!m) return; let r; try { r = W.reduce(m, a, lan(s)); } catch (e) { console.warn('Poste simulé :', e); m.term.out.push('\x01Cette commande n’est pas comprise par la simulation.'); r = { term: true, bogue: e }; } return r && { ...r, poste: a.i }; }
    case 'place': {
      if (s.phase !== 'place' || !isB || !isN) return; const l = s.blocks[a.b]; if (l.includes(a.n)) return no(`${label(a.n)} a déjà une copie du ${bl(a.b)}. Deux copies au même endroit ne protègent de rien.`); if (l.length >= RF) return { msg: `Le ${bl(a.b)} a déjà ses trois copies.`, kind: 'info' };
      const from = l.at(-1) || 'client'; if (!put(s, a.n, a.b)) return { msg: `${label(a.n)} n’a plus de disque libre.`, kind: 'warn' }; const end = BLOCKS.every((b) => s.blocks[b].length === RF); if (end) go('read'); return L(`copie le ${bl(a.b)} sur ${label(a.n)}.`, { fly: { b: a.b, from, to: a.n }, ...(end ? { msg: 'Fichier réparti : dix-huit copies sur douze nœuds.', kind: 'ok', fx: 'ok' } : l.length === 1 ? { msg: 'Les copies suivantes passent de nœud en nœud, sans revenir au client.', kind: 'info' } : {}) });
    }
    case 'auto': if (s.phase !== 'place') return; s.hints += 0.5; fill(s); go('read'); return L('laisse le NameNode finir la répartition.', { msg: 'Répartition terminée, en équilibrant la charge.', kind: 'ok', fx: 'ok' });
    case 'ask': if (s.phase !== 'read' || s.asked) return; if (a.n !== 'nn') return isN ? no('Ce nœud ne connaît que ses propres blocs. Qui possède la carte de tout le fichier ?') : undefined; s.asked = true; return L('demande la carte des blocs au NameNode.', { fly: { ask: true }, msg: 'Le NameNode répond avec la liste des nœuds. Les données, elles, ne passent pas par lui.', kind: 'info' });
    case 'read': {
      if (s.phase !== 'read' || !isB || !isN) return; if (!s.asked) return no('Le client ne sait pas encore où sont les blocs. À qui doit-il le demander ?'); if (!s.blocks[a.b].includes(a.n)) return no(`${label(a.n)} ne possède pas le ${bl(a.b)}.`); if (s.read.includes(a.b)) return { msg: `Le ${bl(a.b)} est déjà lu.`, kind: 'info' };
      s.read.push(a.b); const end = s.read.length === BLOCKS.length; if (end) go('fail'); return L(`lit le ${bl(a.b)} sur ${label(a.n)}.`, { fly: { b: a.b, from: a.n, to: 'client' }, ...(end ? { msg: 'Fichier reconstitué dans l’ordre.', kind: 'ok', fx: 'ok' } : {}) });
    }
    case 'btn': { if (!HOSTS.includes(a.n)) return; if (!powered(s, a.n)) return { msg: 'Rien ne s’allume : cette machine n’a pas de courant.', kind: 'info', fx: 'tap' }; if (a.n === 'nn2' && !s.spare && !s.nn) return reduce(s, { t: 'standby' }); if (!allowed(s, a.n)) return WAITING; s.on[a.n] = !s.on[a.n]; const x = pulse(s), w = a.n === 'nn2' ? 'le NameNode de secours' : label(a.n); return L(`${s.on[a.n] ? 'allume' : 'éteint'} ${w}.`, { fx: s.on[a.n] ? 'on' : 'off', ...x }); }
    case 'stop': if (!isN || !s.up[a.n]) return; return reduce(s, { t: 'btn', n: a.n });
    case 'cord': {
      if (!Object.hasOwn(s.cords, a.c) || (a.e !== 'a' && a.e !== 'b')) return; const c = s.cords[a.c], h = cordHost(a.c); if ((c[a.e] || a.j) && !(h ? allowed(s, h) : free)) return WAITING;
      const m = move(s, a, JACKS); if (!m || m.msg) return m || undefined; if (m.from === m.to) return {}; const x = pulse(s); return L(`${m.to ? 'branche' : 'débranche'} un cordon (${jackName(m.to || m.from)}).`, { ...x, fx: m.to ? 'plug' : 'unplug' });
    }
    case 'disk': {
      const d = Object.hasOwn(s.disks, a.d) && s.disks[a.d]; if (!d) return; const p = pos(a.p);
      if (a.at == null) { if (!d.at) { d.p = p || d.p; return {}; } if (!diskFree(s, a.d)) return s.phase === 'disk' ? no('Ce disque est sain : le retirer ferait perdre une copie de plus. Cherchez le voyant orange.') : WAITING; const n = nodeOf(d); d.at = null; d.p = p; scan(s); return L(`retire un disque de ${label(n)}.`, { fx: 'unplug', ...(d.ok && d.has ? { msg: `Le ${bl(d.has)} vient de perdre une copie.`, kind: 'warn' } : {}) }); }
      const [n, i] = String(a.at).split('.'); if (d.at || !NODES.includes(n) || !/^[1-4]$/.test(i)) return; if (Object.values(s.disks).some((x) => x.at === a.at)) return { msg: 'Ce logement est déjà occupé.', kind: 'warn' }; if (!d.ok && s.phase === 'disk') return no('C’est le disque en panne. Prenez un disque neuf sur la table.');
      if (d.has && s.blocks[d.has].includes(n)) d.has = null; d.at = a.at; d.p = null; scan(s); let fly = null, b = null; if (d.ok && !d.has && s.nn && s.up[n]) { b = BLOCKS.find((k) => live(s, k).length && live(s, k).length < want(s) && !s.blocks[k].includes(n)); if (b) { const from = live(s, b)[0]; d.has = b; s.blocks[b].push(n); fly = { b, from, to: n }; } }
      const end = s.phase === 'disk' && !sick(s) && BLOCKS.every((k) => s.blocks[k].length >= RF); if (end) go('name'); return L(`glisse un disque dans ${label(n)}.`, { fx: 'plug', ...(fly ? { fly, msg: `Disque reconnu sans éteindre la machine. Le NameNode y recopie le ${bl(b)}.`, kind: 'ok' } : {}) });
    }
    case 'dead': if (!isN || s.up[a.n] || !s.seen[a.n]) return; s.seen[a.n] = false; if (s.phase === 'wait') go('quiz'); return { msg: `${label(a.n)} est déclaré perdu : plus aucun signal reçu.`, kind: 'danger', fx: 'error' };
    case 'answer': { const q = QUIZ[s.phase]; if (!q || !Number.isInteger(a.i) || !q.o[a.i]) return; if (a.i !== q.ok) return { ...no('Ce n’est pas la bonne explication. Regardez où se trouvent les blocs.'), log: 'propose une réponse.' }; go(q.next); const vide = s.phase === 'heal' && BLOCKS.every((b) => live(s, b).length >= want(s)); if (vide) go('back'); return L('trouve la bonne réponse.', { msg: q.why + (vide ? ' Ici, le nœud perdu n’avait aucun bloc de ce fichier : rien à recopier.' : ''), kind: 'ok', fx: 'ok' }); }
    case 'copy': {
      if (!(free || s.phase === 'heal') || !isB || !isN || !NODES.includes(a.from)) return; if (!s.nn) return { msg: 'Sans NameNode, personne ne peut ordonner de copie.', kind: 'warn' }; const l = s.blocks[a.b]; if (!l.includes(a.from) || !s.up[a.from]) return no(`${label(a.from)} ne peut pas fournir le ${bl(a.b)}.`); if (!s.up[a.n]) return no(`${label(a.n)} est arrêté.`); if (!l.includes(a.n) && !room(s, a.n).length) return { msg: `${label(a.n)} n’a plus de disque libre.`, kind: 'warn' }; if (l.includes(a.n)) return no(`${label(a.n)} a déjà ce bloc. Cherchez un nœud qui ne l’a pas.`); if (known(s, a.b).length >= want(s)) return { msg: `Le ${bl(a.b)} a déjà assez de copies.`, kind: 'info' };
      put(s, a.n, a.b); const end = !free && BLOCKS.every((b) => live(s, b).length >= want(s)); if (end) go('back'); return L(`recopie le ${bl(a.b)} vers ${label(a.n)}.`, { fly: { b: a.b, from: a.from, to: a.n }, ...(end ? { msg: 'Chaque bloc a de nouveau trois copies. Un vrai NameNode lance ces copies tout seul : vous venez de jouer son rôle.', kind: 'ok', fx: 'ok' } : {}) });
    }
    case 'start': { if (!isN || s.up[a.n] || !(free || s.phase === 'back')) return; if (!powered(s, a.n) || !netted(s, a.n)) return { msg: `${label(a.n)} est ${why(s, a.n)} : rebranchez son cordon derrière la baie.`, kind: 'info' }; return s.on[a.n] ? undefined : reduce(s, { t: 'btn', n: a.n }); }
    case 'drop': { if (!(free || s.phase === 'back') || !isB || !isN || !s.blocks[a.b].includes(a.n)) return; if (!s.up[a.n]) return { msg: `${label(a.n)} est arrêté.`, kind: 'info' }; if (live(s, a.b).length <= RF) return no(`Le ${bl(a.b)} n’a pas de copie en trop.`); del(s, a.n, a.b); const end = !free && NODES.every((n) => s.up[n]) && BLOCKS.every((b) => s.blocks[b].length === RF); if (end) panne(s); return L(`supprime une copie du ${bl(a.b)}.`, { fx: 'unplug', ...(end ? { msg: 'Copies en trop supprimées. Mais un disque vient de tomber en panne.', kind: 'warn' } : {}) }); }
    case 'stopnn': if (!s.nn || s.spare) return; return reduce(s, { t: 'btn', n: 'nn' });
    case 'standby': if (s.nn || s.spare || !(free || s.phase === 'standby')) return s.phase === 'nnq' ? { msg: 'Répondez d’abord à la question.', kind: 'info' } : undefined; if (!alive(s, 'nn2')) return { msg: `Le NameNode de secours est ${why(s, 'nn2')}.`, kind: 'warn' }; s.nn = true; s.spare = true; if (!free) go('map'); return L('active le NameNode de secours.', { fx: 'on', msg: 'Le secours prend le relais avec la même carte des blocs.', kind: 'ok' });
    case 'map': { if (s.phase !== 'map' || !isB || !isN || s.total) return; if (!s.blocks[a.b].includes(a.n)) return no(`${label(a.n)} n’a pas le ${bl(a.b)} : 128 Mo traverseraient le réseau. Envoyez le calcul là où est la donnée.`); s.maps[a.b] = a.n; const busy = Object.values(s.maps).filter((n) => n === a.n).length > 1; return L(`confie le ${bl(a.b)} à ${label(a.n)}.`, { fx: 'plug', ...(busy ? { msg: 'Ce nœud a déjà une tâche : la seconde attendra. Un nœud libre irait plus vite.', kind: 'info' } : {}) }); }
    case 'reduce': if (s.phase !== 'map' || BLOCKS.some((b) => !s.maps[b])) return; s.total = totals(); go('fini'); return L('lance le regroupement des résultats.', { end: true, reduce: true, fx: 'ok' });
    case 'hint': { const h = HINT[s.phase]; if (!h) return; s.hints++; return { msg: h, kind: 'info', log: 'demande un indice.' }; }
  }
}
