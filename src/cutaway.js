// Vue en coupe : une fois le panneau retiré, les parois du boîtier couché situées entre l'œil et l'intérieur s'effacent.
const W = 0.45, D = 0.47, H = 0.219, GHOST = 0.07, FAR = 1.9;

/** Parois à effacer pour un œil en (x, y, z) dans le repère du boîtier (Y = vers l'ouverture) */
export function hiddenWalls({ x, y, z }) {
  if (y < H + 0.05 || Math.hypot(x, y, z) > FAR) return []; // vu de côté ou de loin, le boîtier reste plein
  const out = []; if (z < -D / 2) out.push('bottom'); if (z > D / 2) out.push('top'); if (x > W / 2) out.push('front');
  if (x < -W / 2 && y > H + 0.3) out.push('rear'); // la face arrière porte vis et prises : elle ne s'efface que vue de haut
  return out;
}

export class Cutaway {
  constructor(lab) { this.lab = lab; this.a = {}; for (const k in lab.case.walls) this.a[k] = 1; }
  update(dt, eye, off) {
    const L = this.lab, s = L.s, n = L.caseNode.position; // boîtier couché : ses axes sont ceux de la salle
    const cut = off || s.upright || s.parts.panel || L.tilting ? [] : hiddenWalls(eye.subtract(n));
    for (const k in this.a) {
      const to = cut.includes(k) ? GHOST : 1; if (this.a[k] === to) continue;
      let v = this.a[k] + (to - this.a[k]) * (1 - Math.exp(-dt * 9)); if (Math.abs(v - to) < 0.01) v = to; this.a[k] = v;
      for (const m of L.case.walls[k]) { m.visibility = v; m.isPickable = to === 1; } // une paroi effacée laisse passer les clics
    }
  }
}
