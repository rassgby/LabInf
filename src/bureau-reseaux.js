// Applications des postes de la salle Réseaux, ouvertes dans le bureau simulé (bureau.js) : ticket, carte réseau, navigateur, équipements, plan d'adressage.
import * as N from './network.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), num = (s) => N.TICKETS.findIndex((t) => t.id === s.ticket) + 1;
const cmd = (t) => `<div class="cod"><pre>${esc(t)}</pre><button data-pc="tape" data-v="${esc(t)}">Vers le terminal</button></div>`, lien = (u, t) => `<a href="#" data-pc="url" data-v="${esc(u)}">${esc(t)}</a>`;
const EQUIP = [['sw', 'Commutateur COMM1', N.GESTION, '24 ports, un VLAN par service', ['show interfaces status', 'show vlan brief', 'show mac address-table']], ['r1', 'Routeur pare-feu R1', N.RIF[30], 'Relie les VLAN et Internet, filtre', ['show ip interface brief', 'show ip route', 'show access-lists']], ['srv', 'Serveur 1', N.SRV, 'Site intranet et DNS', ['systemctl status nginx', 'systemctl status named', 'ss -tlnp']], ['srv2', 'Serveur 2', N.SRV2, 'DHCP et fichiers partagés', ['systemctl status isc-dhcp-server', 'cat /var/lib/dhcp/dhcpd.leases']]];
const ETAPES = [['ipconfig', 'Le poste a-t-il une adresse correcte, et une passerelle ?'], ['ping', 'La passerelle répond-elle ? Puis le serveur, puis Internet ?'], ['nslookup intranet.tp.lan', 'Les noms se traduisent-ils ?'], ['Comparer', 'Un poste voisin a-t-il le même problème ?'], ['Réparer', 'Changez une seule chose à la fois, puis testez à nouveau.']];

/** Pages servies par les machines de la salle et par Internet */
const PAGES = {
  'intranet.tp.lan': (s) => `<h1>Intranet</h1><p>Bienvenue. Ce site tourne sur le serveur 1, à l’adresse ${N.SRV}.</p><h2>Annuaire</h2><table><tr><th>Personne</th><th>Service</th><th>Poste</th></tr>${N.PCS.map((h) => { const [p, v] = N.USER[h].split(', '); return `<tr><td>${esc(p)}</td><td>${esc(v)}</td><td>${esc(N.NAME[h])}</td></tr>`; }).join('')}</table><h2>Liens</h2><ul class="cartes"><li>${lien('http://imprimante.tp.lan/', 'Imprimante')}<span>État et réglages</span></li><li>${lien('https://www.exemple.org/', 'www.exemple.org')}<span>Un site Internet</span></li></ul>`,
  'www.exemple.org': () => `<h1>www.exemple.org</h1><p>Ce site se trouve sur Internet, à l’adresse 203.0.113.80. S’il s’affiche, le poste, le commutateur, le routeur, la fibre et le DNS fonctionnent.</p>`,
  'imprimante.tp.lan': (s) => `<h1>Imprimante de l’étage</h1><table><tr><td>État</td><td>Prête</td></tr><tr><td>Adresse IP</td><td>${esc(s.hosts.imp.ip)}</td></tr><tr><td>Passerelle</td><td>${esc(s.hosts.imp.gw)}</td></tr><tr><td>Papier</td><td>Bac 1 plein, bac 2 à moitié</td></tr><tr><td>Encre noire</td><td>62 %</td></tr></table>`,
};
const hote = (u) => u.replace(/^https?:\/\//, '').replace(/[/:].*/, '').toLowerCase(), PAR_IP = { [N.SRV]: 'intranet.tp.lan', '203.0.113.80': 'www.exemple.org', '192.168.10.50': 'imprimante.tp.lan', 'srv1.tp.lan': 'intranet.tp.lan' };
const ECHEC = { nx: ['Ce site est introuvable', 'Aucune adresse ne correspond à ce nom. Vérifiez l’orthographe.', 'DNS_PROBE_FINISHED_NXDOMAIN'], dns: ['Ce site est inaccessible', 'Le serveur DNS n’a pas répondu : le nom n’a pas pu être traduit.', 'ERR_NAME_NOT_RESOLVED'], delai: ['Ce site est inaccessible', 'La page met trop de temps à répondre.', 'ERR_CONNECTION_TIMED_OUT'], refus: ['Ce site est inaccessible', 'La machine a refusé la connexion.', 'ERR_CONNECTION_REFUSED'], lien: ['Aucun accès à Internet', 'Vérifiez le câble réseau, le commutateur et le routeur.', 'ERR_INTERNET_DISCONNECTED'] };

const VUES = {
  ticket(f) {
    const s = this.st.s, t = N.ticketOf(s), e = this.st.coach?.step; /* le bureau cache la carte du tutoriel : sa consigne est reprise ici */ if (!t) return `<div class="defile gd">${e ? `<h2>Tutoriel : ${esc(e.t)}</h2><p class="cit">${esc(e.assis || 'Cette étape se fait dans la salle : cliquez « Se lever », en bas à droite.')}</p>` : ''}<h2>Réseau libre</h2><p>Tout fonctionne. Débranchez un cordon, arrêtez un service ou changez un VLAN, puis observez ce qui tombe.</p><h2>Pour commencer</h2>${cmd('ipconfig /all')}${cmd('ping 192.168.30.10')}${cmd('ssh admin@192.168.30.2')}</div>`;
    const moi = N.PCS[this.i] === t.who; return `<div class="defile gd"><h2>Ticket n° ${num(s)}${s.done ? ', résolu' : ''}</h2><p><b>${esc(N.NAME[t.who])}</b>, ${esc(N.USER[t.who])}</p><p class="cit">« ${esc(t.text)} »</p>${s.done ? `<p>${esc(t.cause)}</p>` : `${moi ? '<p>Vous êtes assis à ce poste.</p>' : `<p>Le poste en panne est ${esc(N.NAME[t.who])}. Vous êtes sur ${esc(N.NAME[N.PCS[this.i]])}.</p>`}<h2>Méthode</h2><ol>${ETAPES.map(([a, b]) => `<li><b>${esc(a)}</b> : ${esc(b)}</li>`).join('')}</ol><p><button data-pc="indice">Demander un indice</button></p>${f.d.fin ? `<h2>Dans quelle couche se trouvait la panne ?</h2><div class="osi">${[7, 6, 5, 4, 3, 2, 1].map((n) => `<button data-pc="couche" data-v="${n}">${n}. ${N.OSI[n]}</button>`).join('')}</div>` : '<p><button class="bp" data-pc="fermer">Fermer le ticket</button></p>'}`}</div>`;
  },
  reglages(f) {
    const s = this.st.s, h = N.PCS[this.i], X = s.hosts[h], d = N.linkDown(s, h), auto = X.ip.startsWith('169.254'), D = N.double(s, h), dh = f.d.dhcp ?? !!X.dhcp, etat = d ? ['Non connecté : câble débranché ou port coupé', 'ko'] : D ? [`Conflit d’adresse IP avec ${N.NAME[D]}`, 'ko'] : auto ? ['Connecté, sans adresse valable', 'ko'] : X.gw ? ['Connecté', ''] : ['Connecté, sans passerelle', 'ko'];
    const champ = (k, t, v) => `<label>${t} <input data-k="${k}" name="${k}" value="${esc(v)}" inputmode="decimal" spellcheck="false"${dh ? ' disabled' : ''}></label>`;
    return `<div class="defile"><table><tr><td>Ethernet</td><td class="${etat[1]}">${esc(etat[0])}</td></tr><tr><td>Adresse physique</td><td>${N.mac(h)}</td></tr><tr><td>Adresse IPv4</td><td>${esc(X.ip)}</td></tr><tr><td>Masque</td><td>${auto ? '255.255.0.0' : '255.255.255.0'}</td></tr><tr><td>Passerelle</td><td>${esc(X.gw || 'aucune')}</td></tr><tr><td>Serveur DNS</td><td>${esc(X.dns || 'aucun')}</td></tr></table></div><form data-f="ipv4" class="edi"><div class="outils ong"><button type="button" data-pc="mode" data-v="1" aria-pressed="${dh}">Automatique (DHCP)</button><button type="button" data-pc="mode" data-v="" aria-pressed="${!dh}">Manuel</button></div>${champ('ip', 'Adresse IP', X.ip)}${champ('gw', 'Passerelle', X.gw)}${champ('dns', 'Serveur DNS', X.dns)}<div class="outils"><button class="bp">Appliquer</button>${X.dhcp && dh ? '<button type="button" data-pc="renouveler">Redemander une adresse</button>' : ''}</div></form>`;
  },
  web(f) {
    const s = this.st.s, u = f.d.u, R = f.d.r, fav = [['http://intranet.tp.lan/', 'Intranet'], ['https://www.exemple.org/', 'Internet'], ['http://imprimante.tp.lan/', 'Imprimante']], n = hote(u), page = PAGES[PAR_IP[n] || n], e = R && !R.ok && ECHEC[R.lien ? 'lien' : R.why];
    return `<div class="outils"><button data-pc="prec" aria-label="Page précédente"${f.d.h.length ? '' : ' disabled'}>←</button><button data-pc="recharger" aria-label="Recharger la page">↻</button><form data-f="url"><input data-k="url" aria-label="Adresse web" value="${esc(u)}" spellcheck="false"></form></div><div class="outils fav">${fav.map(([v, t]) => `<button data-pc="url" data-v="${v}">${t}</button>`).join('')}</div><div class="defile page">${!R ? '<h1>Nouvel onglet</h1><p>Tapez une adresse, ou choisissez un favori.</p>' : e ? `<h1>${esc(e[0])}</h1><p><b>${esc(n)}</b></p><p>${esc(e[1])}</p><p class="nota">${e[2]}</p><p><button class="bp" data-pc="recharger">Actualiser</button></p>` : page ? page(s) : `<h1>${esc(n)}</h1><p>Cette machine répond, mais n’a pas de page à montrer.</p>`}</div>`;
  },
  equip() { return `<div class="defile gd"><p>Ouvrez une session sur un équipement, comme un administrateur. « exit » la ferme.</p>${EQUIP.map(([k, t, ip, d, c]) => `<h2>${esc(t)}</h2><p>${esc(d)}. Adresse ${ip}.</p><p><button class="bp" data-pc="ssh" data-v="${ip}">Ouvrir une session SSH</button></p><p>À essayer une fois connecté :</p>${c.map(cmd).join('')}`).join('')}</div>`; },
  plan() { return `<div class="defile"><table><tr><th>Appareil</th><th>Port</th><th>VLAN</th><th>Adresse</th></tr>${N.planAdressage().map((l) => `<tr>${l.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</table><p class="nota">Masque 255.255.255.0 partout. Passerelle : .1 dans chaque VLAN. DNS : ${N.SRV}. DHCP : ${N.SRV2}. Commutateur : ${N.GESTION}.</p></div>`; },
};
/** Gestes propres à ces applications. Renvoie false si ce n'en est pas un */
function geste(k, v, f) {
  const { st } = this, h = N.PCS[this.i]; switch (k) {
    case 'indice': st.do({ t: 'hint' }); return; case 'fermer': f.d.fin = true; return this.maj(); case 'couche': f.d.fin = false; st.do({ t: 'close', layer: +v }); return this.maj();
    case 'mode': f.d.dhcp = !!v; return this.maj(); case 'renouveler': return void st.do({ t: 'dhcp', h }); case 'recharger': return this.va(f, f.d.u, true);
    case 'ssh': { this.ouvre('term'); if (this.m.term.sh === 'eq') this.fait('cmd', { c: 'end' }), this.fait('cmd', { c: 'exit' }); return this.fait('cmd', { c: `ssh admin@${v}` }); }
  } return false;
}
function formulaire(f, F) {
  if (F.dataset.f !== 'ipv4') return false; const { st } = this, h = N.PCS[this.i], X = st.s.hosts[h], dh = f.d.dhcp ?? !!X.dhcp, L = { ip: F.ip.value.trim(), gw: F.gw.value.trim(), dns: F.dns.value.trim() }; document.activeElement?.blur?.();
  if (!dh) { const ko = Object.entries(L).find(([, x]) => !/^(\d{1,3}\.){3}\d{1,3}$/.test(x) || x.split('.').some((n) => +n > 255)); if (ko) return this.avis(`${{ ip: 'L’adresse IP', gw: 'La passerelle', dns: 'Le serveur DNS' }[ko[0]]} n’est pas une adresse valable. Exemple : 192.168.10.11`, 'warn'); }
  f.d.dhcp = undefined; f.sig = null; st.do(dh ? { t: 'ipv4', h, dhcp: true } : { t: 'ipv4', h, ...L }); this.avis('Réglage appliqué.', 'ok'); this.maj();
}
/** Réglages du bureau pour le poste i (postes.js, bureau.js) */
export const bureau = (st, i) => ({
  apps: ['ticket', 'term', 'web', 'reglages', 'equip', 'plan', 'fichiers', 'notes'], debut: 'ticket', accueil: 'about:accueil', vues: VUES, geste, formulaire,
  /** Le navigateur charge une page : le trajet s'anime dans la salle, le résultat reste affiché jusqu'au prochain chargement */
  visite(f, u) { if (/^about:/.test(u)) { f.d.r = null; return; } const s = st.s, h = N.PCS[i], n = hote(u); f.d.r = { ...N.web(s, h, n), lien: !!N.linkDown(s, h), r: undefined }; st.do({ t: 'pc', i, op: 'web', u: n }); },
});
