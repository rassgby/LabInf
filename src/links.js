// Câblage réel : des cordons à deux bouts, branchés (ou non) dans des prises. Modèle pur, partagé par les salles Réseaux et Big Data.
const own = (o, k) => Object.hasOwn(o, k), other = (e) => (e === 'a' ? 'b' : 'a');
/** Quel bout de cordon occupe cette prise ? [cordon, 'a' | 'b'] */
export function plugged(s, j) { for (const c in s.cords) for (const e of ['a', 'b']) if (s.cords[c][e] === j) return [c, e]; return null; }
/** Suit le câble depuis une prise, à travers les liaisons fixes du bâtiment (wires : prise -> prise) */
export function trace(s, j, wires = {}) {
  const segs = []; let bad = false; for (let n = 0; n < 30; n++) { const k = plugged(s, j); if (!k) return { end: null, stop: j, segs, bad }; const [c, e] = k, t = s.cords[c][other(e)]; segs.push({ c, from: e }); bad ||= !!s.cords[c].bad; if (t == null) return { end: null, stop: j, segs, bad }; if (!own(wires, t)) return { end: t, segs, bad }; segs.push({ w: t }); j = wires[t]; } return { end: null, segs, bad };
}
const pos = (p) => (Array.isArray(p) && p.length === 3 && p.every((x) => Number.isFinite(x) && Math.abs(x) < 12) ? p.map((x) => +x.toFixed(3)) : null);
export { pos };
/** Déplace un bout : { c, e, j : prise ou null, p : position lâchée }. Renvoie null (invalide), { msg } (refus) ou { from, to } */
export function move(s, a, jacks) {
  if (!own(s.cords, a.c) || (a.e !== 'a' && a.e !== 'b')) return null; const c = s.cords[a.c], from = c[a.e];
  if (a.j == null) { c['p' + a.e] = pos(a.p) || c['p' + a.e]; c[a.e] = null; return { from, to: null }; }
  if (typeof a.j !== 'string' || !own(jacks, a.j) || jacks[a.j] !== (c['t' + a.e] || 'rj')) return null; const k = plugged(s, a.j); if (k && !(k[0] === a.c && k[1] === a.e)) return { msg: 'Cette prise est déjà occupée.', kind: 'warn' }; c[a.e] = a.j; c['p' + a.e] = null; return { from, to: a.j };
}
