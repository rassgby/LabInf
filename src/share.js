// Partage de la salle Architecture : l'état de chaque machine est diffusé clé par clé, puis rejoué chez chacun.
import * as R from './rules.js';
import { setInterval } from './vie.js';
import { SEANCES, TABLES, machine, panneDe, plat, applique, transfert } from './tables.js';
const obj = (o) => o && typeof o === 'object', NOTES = ['errors', 'esd', 'hints'];
export class LabShare {
  constructor(lab, trace, session, ui, social, presence, atelier) {
    Object.assign(this, { lab, trace, ses: session, ui, social, pr: presence, at: atelier }); this.wait = {}; this.live = false; const me = this; lab.share = atelier.share = this;
    this._start = lab.start.bind(lab); lab.start = (mode, _, tuto) => { if (!session.isHost) { lab.emit('msg', 'L’hôte de la salle choisit la séance.', 'info'); return; } session.do({ t: 'start', mode, f: mode === 'panne' ? lab.pickFault() : null, reset: true, ...(tuto && { tuto: true }) }); };
    /** Remet à neuf la machine de sa table, sans toucher aux autres */
    lab.recommence = (tuto) => session.do({ t: 'start', k: this.k, mode: lab.mode, f: lab.mode === 'panne' ? lab.pickFault() : null, ...(tuto && { tuto: true }) });
    const grab = lab.grab; lab.grab = (id) => { const h = presence.holder(id); if (h) { lab.emit('msg', `${h.name} tient déjà cette pièce.`, 'info'); return false; } return grab(id); };
    lab.on('change', () => { if (!me.busy && !me.queued) { me.queued = true; queueMicrotask(() => { me.queued = false; me.flush(); }); } }); setInterval(() => this.stats(), 700); this.arrive();
  }
  /** Table où l'on travaille */
  get k() { return this.at.k; }
  flat() { return plat(this.lab); }
  flush() { if (this.busy || !this.live) return; const f = this.flat(), d = {}; let n = 0; for (const k in f) if (f[k] !== this.base[k]) { d[k] = f[k]; n++; } if (!n) return; this.base = f; if (this.ses.do({ t: 'p', k: this.k, d })) for (const k in d) { const w = this.k + '|' + k; this.wait[w] = (this.wait[w] || 0) + 1; } }
  stats() { if (!this.live) return; const d = {}; let n = 0; for (const k of NOTES) { const v = this.lab.stats[k] - this.sb[k]; if (Math.abs(v) > 1e-6) { d[k] = v; n++; } } if (n) { this.sb = { ...this.lab.stats }; this.ses.do({ t: 'st', k: this.k, d }); } }
  /** On quitte cette table : ce qui n'est pas encore parti part maintenant */
  part() { this.flush(); this.stats(); this.busy = true; }
  /** Une autre machine est en place : on repart de son état */
  arrive() { this.base = this.flat(); this.sb = { ...this.lab.stats }; this.busy = false; }
  apply(e, live) {
    const a = e.a, mine = live && e.by === this.ses.you, L = this.lab, A = this.at; if (!obj(a)) return; const seule = Number.isInteger(a.k) && a.k >= 0 && a.k < TABLES.length, k = seule ? a.k : 0, ici = k === this.k;
    if (a.t === 'start') return SEANCES.includes(a.mode) ? this.depart(e, live, seule ? k : null) : undefined;
    const M = ici ? null : A.T[k];
    if (a.t === 'st' && obj(a.d)) { if (!mine) for (const q of NOTES) if (Number.isFinite(a.d[q])) { if (ici) { L.stats[q] += a.d[q]; this.sb[q] += a.d[q]; } else M.stats[q] += a.d[q]; } return; }
    if (a.t === 'cy' || a.t === 'demo') {
      const x = a.t === 'demo' ? { demo: true, mine } : { from: String(a.from), to: String(a.to) }; if (!ici) { if (M.cycle) M.last = transfert(M.cycle, x) || M.last; return; }
      this.trace.remote(x, live); if (live && a.t === 'cy') this.say(e, `propose un transfert vers ${this.trace.label(a.to)}.`); return;
    }
    if (a.t !== 'p' || !obj(a.d)) return; const d = {}; for (const q in a.d) { const w = k + '|' + q; if (mine && this.wait[w]) this.wait[w]--; if (this.wait[w] > 0) continue; if (!ici || (q in this.base && this.base[q] !== a.d[q])) d[q] = a.d[q]; }
    if (!ici) { applique(M, d); A.copies.sale = true; return; }
    if (live && !mine) this.tell(e, a.d); if (!Object.keys(d).length) return; this.busy = true; try { L.applyRemote(d, live); } finally { this.base = this.flat(); this.busy = false; }
  }
  /** Départ d'une séance. k : une seule table recommence ; null : toute la salle, chaque table avec sa panne */
  depart(e, live, k) {
    const a = e.a, L = this.lab, A = this.at, t0 = performance.now() - Math.max(0, this.ses.now() - e.at), toutes = k == null, ici = toutes || k === this.k, f = (i) => (a.mode === 'panne' ? (toutes ? panneDe(a.f, i) : a.f) : null);
    if (toutes) { this.wait = {}; A.T = TABLES.map((_, i) => machine(a.mode, f(i), t0)); } else { for (const w in this.wait) if (w.startsWith(k + '|')) delete this.wait[w]; A.T[k] = machine(a.mode, f(k), t0); } A.copies.sale = true; if (!ici) return;
    this.busy = true; this._start(a.mode, f(this.k)); L.stats.t0 = t0; this.arrive(); this.tuto = !!a.tuto; this.ui.began = true; if (!live) return;
    const moi = toutes || e.by === this.ses.you; if (moi) { this.ui.close(); this.ui.h.home(); } this.say(e, a.tuto ? 'lance le tutoriel.' : toutes ? `lance la séance « ${this.ui.title(a.mode)} ».` : 'remet cette machine à neuf.'); this.ui.coach.stop(); if (a.tuto && moi) this.ui.coach.start('architecture');
  }
  say(e, t) { this.social.log(e.by, t); }
  tell(e, d) { const n = (k) => R.PARTS[k]?.name.replace(/ \(.*/, '').toLowerCase(); let sc = {}; for (const k in d) { const [t, i] = k.split(/\.(.*)/); if (t === 'p' && R.PARTS[i]) this.say(e, d[k] ? `monte : ${n(i)}.` : `retire : ${n(i)}.`); else if (t === 's') { const p = i.split(':')[0]; sc[p + d[k]] = `${d[k] ? 'visse' : 'dévisse'} : ${n(p)}.`; } else if ((t === 'c' || t === 'e') && R.CABLES[i]?.[t === 'e' ? 'a' : 'b']) this.say(e, `${d[k] ? 'branche' : 'débranche'} : ${R.cableName(i, t === 'e' ? 'a' : 'b')}.`); else if (k === 'power') this.say(e, d[k] ? 'allume le PC.' : 'éteint le PC.'); else if (k === 'upright') this.say(e, d[k] ? 'redresse le boîtier.' : 'couche le boîtier.'); else if (k === 'lever') this.say(e, 'actionne le levier du socket.'); else if (k === 'paste' && d[k] === 'fresh') this.say(e, 'applique la pâte thermique.'); } Object.values(sc).forEach((t) => this.say(e, t)); }
}
