// Salles partagées : créer, rejoindre, reprendre, diffuser. Aucune dépendance réseau ici (testé seul).
import { randomBytes, randomInt } from 'node:crypto';
import { LIEUX, chef } from '../src/batiment.js';

export const SUBJECTS = ['architecture', 'reseaux', 'bigdata', 'batiment']; // « batiment » : un hall et les trois salles, chacune avec son journal
export const ROLES = ['Opérateur', 'Analyste', 'Vérificateur', 'Rapporteur'];
export const COLORS = ['#e07a1f', '#2f7fd1', '#2a9d63', '#c2408f', '#8a5cd6', '#c9a100', '#1b9aa0', '#d1495b', '#6b7d2a', '#a0622d', '#5468c9', '#7a7f87', '#e0559b', '#3f8f86', '#b5651d', '#4aa3df', '#9b3fb5', '#7fa32a', '#c0392b', '#52658f', '#d98c00', '#2f6f4f', '#a34a6b', '#8c7a4f'];
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', MAX = { members: 24, rooms: 300, log: 12000, action: 6000 }; // 20 tables en Architecture : un participant par table, et l'enseignant
const clean = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

export class Hub {
  constructor(o = {}) { this.rooms = new Map(); this.now = o.now || Date.now; this.lan = o.lan || (() => []); }
  code() { let c; do c = Array.from({ length: 5 }, () => ABC[randomInt(ABC.length)]).join(''); while (this.rooms.has(c)); return c; }
  /** conn = { send(objet) } ; conn.room et conn.id sont gérés ici */
  receive(conn, m) {
    if (!m || typeof m !== 'object') return; const r = conn.room, me = r?.members.get(conn.id);
    switch (m.t) {
      case 'peek': { const q = this.rooms.get(clean(m.code, 8).toUpperCase()); return conn.send(q ? { t: 'peek', ok: true, ...this.head(q), names: [...q.members.values()].filter((x) => x.on).map((x) => x.name) } : { t: 'peek', ok: false }); }
      case 'create': {
        if (r) return; const name = clean(m.name, 40), subject = m.subject; if (!name) return this.err(conn, 'nom', 'Indiquez votre nom.'); if (!SUBJECTS.includes(subject)) return this.err(conn, 'matiere', 'Salle inconnue.');
        this.sweep(); if (this.rooms.size >= MAX.rooms) return this.err(conn, 'plein', 'Trop de salles ouvertes sur ce serveur.');
        const q = { code: this.code(), subject, title: clean(m.title, 60) || `${subject === 'batiment' ? 'Bâtiment' : 'Salle'} ${/^[aeiouyhàâéèêëîïôûü]/i.test(name) ? "d’" : "de "}${name}`, members: new Map(), log: [], n: 0, host: null, by: name, seen: this.now() }; this.rooms.set(q.code, q); return this.enter(conn, q, name, clean(m.group, 40), !!m.teacher);
      }
      case 'join': {
        if (r) return; const q = this.rooms.get(clean(m.code, 8).toUpperCase()), name = clean(m.name, 40); if (!q) return this.err(conn, 'inconnue', 'Cette salle n’existe pas ou plus. Vérifiez le code.'); if (!name) return this.err(conn, 'nom', 'Indiquez votre nom.');
        if (q.members.size >= MAX.members) { for (const [id, x] of q.members) if (!x.on) q.members.delete(id); if (q.members.size >= MAX.members) return this.err(conn, 'complet', `Cette salle est complète (${MAX.members} personnes).`); } return this.enter(conn, q, name, clean(m.group, 40), false);
      }
      case 'resume': {
        if (r) return; const q = this.rooms.get(clean(m.code, 8).toUpperCase()), x = q && [...q.members.values()].find((k) => k.token === m.token); if (!x) return this.err(conn, 'expiree', 'Cette salle a été fermée. Créez-en une nouvelle ou rejoignez-en une autre.');
        if (x.conn && x.conn !== conn) { x.conn.room = null; x.conn.send({ t: 'err', code: 'ailleurs', text: 'Cette salle a été ouverte dans un autre onglet.' }); } this.attach(conn, q, x, Number.isInteger(m.since) ? m.since : -1); return;
      }
      case 'do': {
        if (!me || !m.a || typeof m.a !== 'object' || Array.isArray(m.a) || JSON.stringify(m.a).length > MAX.action) return; const reset = !!m.a.reset, l = me.at; if (l && m.l !== l) return; /* action partie d'un lieu que l'on vient de quitter */ if (reset && (l ? chef(this.list(r), r.host, l) : r.host) !== conn.id) return this.err(conn, 'hote', 'Seul l’hôte de la salle peut changer ou recommencer la séance.');
        if (reset) r.log = l ? r.log.filter((e) => e.l !== l) : []; else if ((l || r.subject) === 'architecture' && m.a.t === 'start' && Number.isInteger(m.a.k)) r.log = r.log.filter((e) => e.l !== l || e.a.k !== m.a.k); // une seule table recommence : son passé ne sert plus
        if (r.log.length >= MAX.log * (l ? 3 : 1)) return this.err(conn, 'journal', 'Séance trop longue : l’hôte doit la recommencer.'); const e = { n: ++r.n, by: conn.id, at: this.now(), a: m.a, ...(l && { l }) }; r.log.push(e); r.seen = e.at; return this.cast(r, { t: 'do', e });
      }
      case 'see': if (me && m.p && typeof m.p === 'object' && JSON.stringify(m.p).length < 1500) this.cast(r, { t: 'see', by: conn.id, p: m.p }, conn.id, me.at); return;
      case 'lieu': if (!me?.at || !LIEUX.includes(m.l)) return; if (me.at !== m.l) { me.at = m.l; me.da = ++r.k; } return this.who(r);
      case 'me': if (!me) return; if (ROLES.includes(m.role)) me.role = m.role; return this.who(r);
      case 'host': if (me && r.host === conn.id && r.members.get(m.id)?.on) { r.host = r.own = m.id; this.who(r); } return;
      case 'leave': if (me) { r.members.delete(conn.id); conn.room = null; this.rehost(r); if (r.own === conn.id) r.own = r.host; this.who(r); } return;
    }
  }
  head(q) { return { code: q.code, subject: q.subject, title: q.title, by: q.by }; }
  list(q) { return [...q.members.values()].map(({ id, name, group, role, color, on, at, da }) => ({ id, name, group, role, color, on, ...(at && { at, da }) })); }
  enter(conn, q, name, group, teacher) {
    const used = new Set([...q.members.values()].map((x) => x.color)), taken = [...q.members.values()].map((x) => x.role), id = randomBytes(5).toString('hex'); let nm = name, k = 2; while ([...q.members.values()].some((x) => x.name === nm)) nm = `${name} (${k++})`;
    const role = teacher ? 'Enseignant' : [...ROLES].sort((a, b) => taken.filter((t) => t === a).length - taken.filter((t) => t === b).length)[0];
    const x = { id, token: randomBytes(18).toString('base64url'), name: nm, group, role, color: COLORS.find((c) => !used.has(c)) || COLORS[0], on: true, conn, ...(q.subject === 'batiment' && { at: 'hall', da: (q.k = (q.k || 0) + 1) }) }; q.members.set(id, x); q.host ||= id; q.own ||= id; this.attach(conn, q, x, -1);
  }
  attach(conn, q, x, since) { conn.room = q; conn.id = x.id; x.conn = conn; x.on = true; q.seen = this.now(); if (x.id === q.own || !q.members.get(q.host)?.on) q.host = x.id; const keep = since >= 0 && (x.at /* bâtiment : une remise à zéro ne touche qu'un lieu, et son départ est dans le journal */ || (!q.log.length ? since === q.n : q.log[0].n <= since + 1)); conn.send({ t: 'in', you: x.id, token: x.token, room: this.head(q), host: q.host, members: this.list(q), log: keep ? q.log.filter((e) => e.n > since) : q.log, fresh: !keep, now: this.now(), lan: this.lan() }); this.who(q); }
  closed(conn) { const q = conn.room; conn.room = null; const x = q?.members.get(conn.id); if (!x || x.conn !== conn) return; x.on = false; x.conn = null; q.seen = this.now(); this.rehost(q); this.who(q); }
  rehost(q) { if (!q.members.get(q.host)?.on) q.host = [...q.members.values()].find((x) => x.on)?.id || q.host; }
  who(q) { this.cast(q, { t: 'who', host: q.host, members: this.list(q) }); }
  cast(q, m, but, at) { for (const x of q.members.values()) if (x.on && x.id !== but && (!at || x.at === at)) x.conn?.send(m); }
  err(conn, code, text) { conn.send({ t: 'err', code, text }); }
  /** Ferme les salles vides depuis 45 minutes */
  sweep() { for (const [c, q] of this.rooms) if (![...q.members.values()].some((x) => x.on) && this.now() - q.seen > 45 * 60e3) this.rooms.delete(c); }
}
