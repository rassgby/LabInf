// Lien avec le serveur de salles. Toutes les actions passent par lui : chacun les applique dans le même ordre.
const KEY = 'salle', store = { get: () => { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; } }, set: (v) => { try { v ? sessionStorage.setItem(KEY, JSON.stringify(v)) : sessionStorage.removeItem(KEY); } catch { /* stockage refusé */ } } };
export const saved = store.get;

class Base {
  constructor() { this.L = {}; this.n = 0; this.q = []; this.members = []; this.off = 0; }
  on(t, f) { (this.L[t] ||= []).push(f); return this; }
  emit(t, ...a) { (this.L[t] || []).forEach((f) => f(...a)); }
  get me() { return this.members.find((m) => m.id === this.you); }
  get isHost() { return this.host === this.you; }
  who(id) { return this.members.find((m) => m.id === id) || { id, name: 'Un participant', color: '#7a7f87', role: '' }; }
  now() { return Date.now() + this.off; }
  feed(e, live = true) { if (e.n <= this.n) return; this.n = e.n; if (this.h) this.h(e, live); else this.q.push(e); }
  /** Branche la salle 3D : rejoue d'abord ce qui s'est passé avant l'arrivée */
  start(h) { const past = this.q; this.q = []; past.forEach((e) => h(e, false)); this.h = h; this.q.forEach((e) => h(e, true)); this.q = []; return past.length; }
}

export class Session extends Base {
  open(first) {
    return new Promise((ok, no) => {
      const url = new URL('salles', location.href); url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'; url.search = ''; url.pathname = '/salles'; url.hash = '';
      let ws; try { ws = new WebSocket(url); } catch { no(new Error('Serveur de salles injoignable.')); return; } this.ws = ws; const to = setTimeout(() => ws.close(), 8000);
      ws.onopen = () => { clearTimeout(to); ws.send(JSON.stringify(first)); }; ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.t === 'in') { this.enter(m); ok(m); } else if (m.t === 'err' && !this.room) { no(Object.assign(new Error(m.text), { code: m.code })); ws.close(); } else this.receive(m); };
      ws.onclose = () => { clearTimeout(to); no(Object.assign(new Error('Serveur de salles injoignable.'), { code: 'reseau' })); if (this.room && this.ws === ws && !this.closed) this.lost(); };
    });
  }
  static peek(code) { return new Promise((ok) => { const s = new Session(); s.on('peek', (m) => { s.ws.close(); ok(m); }); s.open({ t: 'peek', code }).catch(() => ok(null)); }); }
  enter(m) { const again = !!this.room; this.you = m.you; this.token = m.token; this.room = m.room; this.host = m.host; this.members = m.members; this.off = m.now - Date.now(); this.lan = m.lan; store.set({ code: m.room.code, token: m.token }); if (again && m.fresh) { location.reload(); return; } m.log.forEach((e) => this.feed(e)); if (again) this.emit('up'); this.emit('who'); }
  receive(m) {
    if (m.t === 'do') this.feed(m.e); else if (m.t === 'see') this.emit('see', m.by, m.p); else if (m.t === 'who') { const old = this.members, h = this.host; this.members = m.members; this.host = m.host; for (const x of m.members) { const o = old.find((k) => k.id === x.id); if (x.id !== this.you && x.on && !o?.on) this.emit('news', `${x.name} est dans la salle.`); if (x.id !== this.you && !x.on && o?.on) this.emit('news', `${x.name} a perdu la connexion.`); } for (const o of old) if (!m.members.some((x) => x.id === o.id)) this.emit('news', `${o.name} a quitté la salle.`); if (h !== m.host && m.host === this.you) this.emit('news', 'Vous êtes maintenant l’hôte de la salle.'); this.emit('who'); }
    else if (m.t === 'peek') this.emit('peek', m); else if (m.t === 'err') { if (['ailleurs', 'expiree'].includes(m.code)) { this.closed = true; this.emit('end', m.text); } else this.emit('refus', m.text); }
  }
  lost() { this.emit('down'); let d = 800; const go = () => { if (this.closed) return; this.open({ t: 'resume', code: this.room.code, token: this.token, since: this.n }).catch(() => { }); clearTimeout(this.rt); this.rt = setTimeout(() => { if (this.ws.readyState !== 1) go(); }, (d = Math.min(8000, d * 1.6))); }; clearTimeout(this.rt); this.rt = setTimeout(go, d); }
  send(m) { if (this.ws?.readyState === 1) { this.ws.send(JSON.stringify(m)); return true; } return false; }
  do(a) { if (!this.send({ t: 'do', a })) { this.emit('refus', 'Connexion perdue : l’action n’a pas été partagée.'); return false; } return true; }
  see(p) { this.send({ t: 'see', p }); }
  role(role) { this.send({ t: 'me', role }); } give(id) { this.send({ t: 'host', id }); }
  leave() { this.closed = true; this.send({ t: 'leave' }); store.set(null); location.href = location.pathname; }
}
/** Sans serveur (hébergement statique) ou pour s'exercer seul */
export class Solo extends Base {
  constructor(subject, name = 'Vous') { super(); this.solo = true; this.you = this.host = 'moi'; this.room = { code: '', subject, title: 'Exercice individuel' }; this.members = [{ id: 'moi', name, role: 'Opérateur', color: '#e07a1f', on: true }]; }
  do(a) { const e = { n: (this.c = (this.c || 0) + 1), by: 'moi', at: Date.now(), a: structuredClone(a) }; queueMicrotask(() => this.feed(e)); return true; }
  see() {} role(r) { this.members[0].role = r; this.emit('who'); } give() {} leave() { location.href = location.pathname; }
}
