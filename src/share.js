// Partage de la salle Architecture : l'état du PC est diffusé clé par clé, puis rejoué chez chacun.
import * as R from './rules.js';
const ONE = ['paste', 'lever', 'psuSwitch', 'upright', 'power'], obj = (o) => o && typeof o === 'object';
export class LabShare {
  constructor(lab, trace, session, ui, social, presence) {
    Object.assign(this, { lab, trace, ses: session, ui, social, pr: presence }); this.wait = {}; this.st = {}; this.live = false; const me = this; lab.share = this;
    const start = lab.start.bind(lab); this._start = start; lab.start = (mode, _, tuto) => { if (!session.isHost) { lab.emit('msg', 'L’hôte de la salle choisit la séance.', 'info'); return; } const f = mode === 'panne' ? lab.pickFault() : null; session.do({ t: 'start', mode, f, reset: true, ...(tuto && { tuto: true }) }); };
    const grab = lab.grab; lab.grab = (id) => { const h = presence.holder(id); if (h) { lab.emit('msg', `${h.name} tient déjà cette pièce.`, 'info'); return false; } return grab(id); };
    lab.on('change', () => { if (!me.busy && !me.queued) { me.queued = true; queueMicrotask(() => { me.queued = false; me.flush(); }); } }); setInterval(() => this.stats(), 700); this.base = this.flat(); this.sb = { ...lab.stats };
  }
  flat() { const s = this.lab.s, d = {}; for (const k in s.parts) d['p.' + k] = s.parts[k]; for (const k in s.screws) d['s.' + k] = s.screws[k]; for (const k in s.cables) { d['c.' + k] = s.cables[k]; d['e.' + k] = s.far[k]; } for (const k in R.PARTS) { d['d.' + k] = s.defects[k] ?? null; const q = this.lab.parts[k].dropped; d['a.' + k] = q && !s.parts[k] ? [q.p.x, q.p.y, q.p.z].map((v) => +v.toFixed(3)).join() : null; } for (const k of ONE) d[k] = s[k]; return d; }
  flush() { if (this.busy || !this.live) return; const f = this.flat(), d = {}; let n = 0; for (const k in f) if (f[k] !== this.base[k]) { d[k] = f[k]; n++; } if (!n) return; this.base = f; if (this.ses.do({ t: 'p', d })) for (const k in d) this.wait[k] = (this.wait[k] || 0) + 1; }
  stats() { if (!this.live) return; const d = {}; let n = 0; for (const k of ['errors', 'esd', 'hints']) { const v = this.lab.stats[k] - this.sb[k]; if (Math.abs(v) > 1e-6) { d[k] = v; n++; } } if (n) { this.sb = { ...this.lab.stats }; this.ses.do({ t: 'st', d }); } }
  apply(e, live) {
    const a = e.a, mine = live && e.by === this.ses.you, L = this.lab; if (!obj(a)) return;
    if (a.t === 'start') { if (!['demontage', 'montage', 'panne', 'examen', 'instruction', 'libre'].includes(a.mode)) return; this.busy = true; this.wait = {}; this._start(a.mode, a.f); L.stats.t0 = performance.now() - Math.max(0, this.ses.now() - e.at); this.base = this.flat(); this.sb = { ...L.stats }; this.busy = false; this.tuto = !!a.tuto; this.ui.began = true; if (live) { this.ui.close(); this.ui.h.home(); this.say(e, a.tuto ? 'lance le tutoriel.' : `lance la séance « ${this.ui.title(a.mode)} ».`); this.ui.coach.stop(); if (a.tuto) this.ui.coach.start('architecture'); } return; }
    if (a.t === 'st' && obj(a.d)) { if (!mine) for (const k of ['errors', 'esd', 'hints']) if (Number.isFinite(a.d[k])) { L.stats[k] += a.d[k]; this.sb[k] += a.d[k]; } return; }
    if (a.t === 'cy') { this.trace.remote({ from: String(a.from), to: String(a.to) }, live, mine); if (live) this.say(e, `propose un transfert vers ${this.trace.label(a.to)}.`); return; } if (a.t === 'demo') { this.trace.remote({ demo: true, mine }, live, mine); return; }
    if (a.t !== 'p' || !obj(a.d)) return; const d = {}; for (const k in a.d) { if (mine && this.wait[k]) this.wait[k]--; if (this.wait[k] > 0) continue; if (k in this.base && this.base[k] !== a.d[k]) d[k] = a.d[k]; }
    if (live && !mine) this.tell(e, a.d); if (!Object.keys(d).length) return; this.busy = true; try { L.applyRemote(d, live); } finally { this.base = this.flat(); this.busy = false; }
  }
  say(e, t) { this.social.log(e.by, t); }
  tell(e, d) { const n = (k) => R.PARTS[k]?.name.replace(/ \(.*/, '').toLowerCase(); let sc = {}; for (const k in d) { const [t, i] = k.split(/\.(.*)/); if (t === 'p' && R.PARTS[i]) this.say(e, d[k] ? `monte : ${n(i)}.` : `retire : ${n(i)}.`); else if (t === 's') { const p = i.split(':')[0]; sc[p + d[k]] = `${d[k] ? 'visse' : 'dévisse'} : ${n(p)}.`; } else if ((t === 'c' || t === 'e') && R.CABLES[i]?.[t === 'e' ? 'a' : 'b']) this.say(e, `${d[k] ? 'branche' : 'débranche'} : ${R.cableName(i, t === 'e' ? 'a' : 'b')}.`); else if (k === 'power') this.say(e, d[k] ? 'allume le PC.' : 'éteint le PC.'); else if (k === 'upright') this.say(e, d[k] ? 'redresse le boîtier.' : 'couche le boîtier.'); else if (k === 'lever') this.say(e, 'actionne le levier du socket.'); else if (k === 'paste' && d[k] === 'fresh') this.say(e, 'applique la pâte thermique.'); } Object.values(sc).forEach((t) => this.say(e, t)); }
}
