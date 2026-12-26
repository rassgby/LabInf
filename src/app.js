// Plateforme : choix de la salle, création, invitation, entrée. La 3D n'est chargée qu'en entrant.
import { Session, Solo, saved } from './net.js';
import '@fontsource-variable/archivo/standard.css';
import { SUBJECTS } from './subjects.js';
import { inviteURL, netNote, qr, bindCopy } from './invite.js';

const q = new URLSearchParams(location.search), home = document.getElementById('home'), esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const mem = { get: (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* sans mémoire */ } } };
const field = (id, l, o = {}) => `<label class="f"><span>${l}${o.req ? '' : ' <small>facultatif</small>'}</span><input id="${id}" name="${id}" maxlength="${o.max || 40}" autocomplete="${o.ac || 'off'}" data-1p-ignore data-lpignore="true" value="${esc(o.v || '')}" placeholder="${esc(o.ph || '')}"${o.req ? ' required' : ''}></label>`;
/** Version en ligne sans serveur de salles (« vite build --mode solo ») : exercice individuel seulement */
const SOLO = import.meta.env.MODE === 'solo';
const ROOT = location.pathname, photo = (k) => `<img class="ph" src="${SUBJECTS[k].img}" alt="" style="object-position:${SUBJECTS[k].at}">`;
/** Change d'écran ; la photo et la couleur de la salle glissent d'un écran à l'autre quand le navigateur sait le faire */
const show = (cls, k, h) => {
  const put = () => { home.className = cls; if (k) home.dataset.s = k; else delete home.dataset.s; home.innerHTML = h; home.hidden = false; home.scrollTop = 0; document.title = 'Salles de TP 3D'; home.querySelector('h1')?.focus?.({ preventScroll: true }); };
  if (home.hidden || !document.startViewTransition || document.hidden || matchMedia('(prefers-reduced-motion:reduce)').matches) { put(); return Promise.resolve(); } const t = document.startViewTransition(put); t.ready.catch(() => {}); t.finished.catch(() => {}); return t.updateCallbackDone;
};
/** Écran en deux parties : la salle à gauche, le formulaire à droite */
const split = (k, side, form) => show('split', k, `<section class="room">${photo(k)}<div class="tint">${side}</div></section><main class="panel">${form}</main>`);
const fail = (t) => { const e = home.querySelector('.err'); if (e) { e.textContent = t; e.hidden = false; } };
const busy = (f, v) => { const b = f.querySelector('[type=submit]'); b.disabled = v; };

/** Télécharge le moteur 3D pendant que l'on choisit sa salle ou saisit son nom (sauf en mode économie de données) */
const preload = () => { if (navigator.connection?.saveData) return; const go = () => import('./babylon.js').catch(() => {}); if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true }); }; // après les photos de l'accueil

async function enter(s) {
  home.hidden = true; home.innerHTML = ''; const S = SUBJECTS[s.room.subject], L = document.getElementById('load'); L.hidden = false; L.dataset.s = s.room.subject; L.style.backgroundImage = `url("${S.img}")`; L.style.backgroundPosition = S.at; L.querySelector('b').textContent = s.solo ? S.name : s.room.title; document.getElementById('loadt').textContent = S.load; document.title = `${s.room.title} · ${S.short}`;
  if (!s.solo) history.replaceState(null, '', `?salle=${s.room.code}${['q', 'emu', 'ao'].filter((k) => q.has(k)).map((k) => `&${k}=${encodeURIComponent(q.get(k))}`).join('')}`);
  try { const m = await (s.room.subject === 'architecture' ? import('./main.js') : s.room.subject === 'reseaux' ? import('./reseaux.js') : import('./bigdata.js')); await m.run(s); } catch (e) { console.error(e); L.innerHTML = `<div><b>Impossible d’ouvrir la salle</b><p>${esc(e.message)}</p><p><a href="${location.pathname}">Revenir à l’accueil</a></p></div>`; }
}
async function choose() {
  await show('pick', null, `<header><h1 tabindex="-1">Choisissez votre salle</h1>${SOLO ? '' : `<form class="join"><label for="acces">Vous avez reçu un code ?</label><input id="acces" name="acces" maxlength="5" autocomplete="off" data-1p-ignore data-lpignore="true" autocapitalize="characters" spellcheck="false" placeholder="K7M2P" required><button type="submit">Rejoindre</button><p class="err" role="alert" hidden></p></form>`}</header>
  <main class="panes">${Object.entries(SUBJECTS).map(([k, s]) => `<button data-s="${k}"><span class="frame">${photo(k)}</span><span class="tint"><b>${s.name}</b><span>${s.what}</span></span></button>`).join('')}</main>`);
  preload();
  home.querySelector('.panes').onclick = async (e) => { const b = e.target.closest('[data-s]'); if (!b) return; b.classList.add('go'); history.pushState({ k: b.dataset.s }, ''); if (SOLO) enter(new Solo(b.dataset.s)); else create(b.dataset.s); };
  if (SOLO) return;
  home.querySelector('.join').onsubmit = async (e) => { e.preventDefault(); const c = home.querySelector('#acces').value.trim().toUpperCase(); busy(e.target, true); const p = await Session.peek(c); if (!home.querySelector('.join')) return; busy(e.target, false); if (!p) fail('Serveur de salles injoignable.'); else if (!p.ok) fail('Aucune salle ouverte avec ce code.'); else { history.pushState({}, ''); join(p); } };
}
addEventListener('popstate', () => { if (home.hidden) location.reload(); else choose(); });
async function create(k) {
  const S = SUBJECTS[k]; await split(k, `<b>${S.name}</b><p>${S.what}</p><a href="${ROOT}" data-back>Changer de salle</a>`, `<h1 tabindex="-1">Ouvrez la salle</h1><p class="lead">Vous en serez l’hôte. Le QR code d’invitation vient juste après.</p>
  <form>${field('name', 'Votre nom', { v: mem.get('nom'), ac: 'name', ph: 'Awa Ndiaye', req: true })}<fieldset><legend>Vous êtes</legend><div class="seg"><label><input type="radio" name="qui" value=""${mem.get('prof') ? '' : ' checked'}><span>Étudiant</span></label><label><input type="radio" name="qui" value="1"${mem.get('prof') ? ' checked' : ''}><span>Enseignant</span></label></div></fieldset>${field('group', 'Classe ou groupe', { v: mem.get('groupe'), ph: 'DUT 2, groupe B' })}${field('title', 'Nom de la salle', { max: 60, ph: 'TP du mardi, équipe 3' })}<p class="err" role="alert" hidden></p><button class="go" type="submit">Créer la salle</button><button class="alt" type="button" data-solo>S’exercer seul, sans inviter</button></form>`);
  home.querySelector('[data-back]').onclick = (e) => { e.preventDefault(); history.back(); }; home.querySelector('[data-solo]').onclick = () => enter(new Solo(k, home.querySelector('#name').value.trim() || 'Vous'));
  home.querySelector('form').onsubmit = async (e) => { e.preventDefault(); const v = (i) => home.querySelector('#' + i).value.trim(), teacher = home.querySelector('[name=qui]:checked').value === '1'; mem.set('nom', v('name')); mem.set('groupe', v('group')); mem.set('prof', teacher ? '1' : ''); busy(e.target, true); const s = new Session(); try { await s.open({ t: 'create', subject: k, name: v('name'), group: v('group'), title: v('title'), teacher }); share(s); } catch (x) { fail(x.code === 'reseau' ? 'Serveur de salles injoignable. Vous pouvez vous exercer seul en attendant.' : x.message); busy(e.target, false); } };
}
async function share(s) {
  history.replaceState(null, '', `?salle=${s.room.code}`); const u = inviteURL(s);
  await show('split share', s.room.subject, `<section class="room tint">${qr(u)}<div><p>ou saisissez ce code sur la page d’accueil</p><strong>${s.room.code}</strong></div></section><main class="panel"><h1 tabindex="-1">${esc(s.room.title)}</h1><p class="lead">La salle est ouverte. Votre équipe scanne le QR code, maintenant ou plus tard.</p>
  <div class="link"><input readonly value="${esc(u)}" data-link aria-label="Lien à partager"><button class="alt" data-copy>Copier le lien</button></div><p class="small">${netNote(u)}</p><h2></h2><ul class="who" aria-live="polite"></ul><button class="go" data-go>Entrer dans la salle</button></main>`); bindCopy(home);
  const list = () => { const w = home.querySelector('.who'); if (!w) return; const on = s.members.filter((m) => m.on); home.querySelector('h2').textContent = on.length > 1 ? `${on.length} personnes présentes` : 'Vous êtes seul pour l’instant'; w.innerHTML = on.map((m) => `<li><i style="background:${m.color}"></i><b>${esc(m.name)}</b><span>${esc([m.role, m.group].filter(Boolean).join(', '))}</span></li>`).join(''); }; list(); s.on('who', list); home.querySelector('[data-go]').onclick = () => enter(s);
}
async function join(p) {
  const S = SUBJECTS[p.subject]; await split(p.subject, `<b>${esc(p.title)}</b><p>${S.name}. Salle ouverte par ${esc(p.by)}.</p>`, `<h1 tabindex="-1">Rejoignez l’équipe</h1><p class="lead">${p.names.length ? `Déjà dans la salle : ${esc(p.names.join(', '))}.` : 'Personne n’est connecté pour l’instant.'}</p>
  <form>${field('name', 'Votre nom', { v: mem.get('nom'), ac: 'name', ph: 'Moussa Diop', req: true })}${field('group', 'Classe ou groupe', { v: mem.get('groupe'), ph: 'DUT 2, groupe B' })}<p class="err" role="alert" hidden></p><button class="go" type="submit">Entrer dans la salle</button></form>`);
  preload();
  home.querySelector('form').onsubmit = async (e) => { e.preventDefault(); const name = home.querySelector('#name').value.trim(), group = home.querySelector('#group').value.trim(); mem.set('nom', name); mem.set('groupe', group); busy(e.target, true); const s = new Session(); try { await s.open({ t: 'join', code: p.code, name, group }); enter(s); } catch (x) { fail(x.message); busy(e.target, false); } };
}
async function start() {
  const code = q.get('salle'), solo = q.get('solo') || (q.has('mode') ? 'architecture' : ''); if (SUBJECTS[solo]) return enter(new Solo(solo)); if (!code || SOLO) return choose();
  const o = saved(); if (o?.code === code.toUpperCase()) { const s = new Session(); try { await s.open({ t: 'resume', code: o.code, token: o.token }); return enter(s); } catch { /* salle fermée ou jeton périmé */ } }
  const p = await Session.peek(code); if (p?.ok) return join(p); await choose(); fail(p ? 'Cette salle n’existe plus. Demandez un nouveau lien, ou créez une salle.' : 'Serveur de salles injoignable.');
}
start();
