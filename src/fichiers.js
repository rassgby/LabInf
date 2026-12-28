// Disque du poste simulé : chemins, dossiers et fichiers. Clé en minuscules, comme NTFS qui ignore la casse.
export const HOME = 'C:\\Users\\etudiant', Mo = 1048576;
/** Ligne d'erreur, affichée en rouge dans le terminal */
export const E = (s) => '\x01' + s;
const COURT = { 'progra~1': 'Program Files', 'eclips~1': 'Eclipse Adoptium' };
export const parent = (p) => { const i = p.lastIndexOf('\\'); return i <= 2 ? p.slice(0, 3) : p.slice(0, i); };
export const base = (p) => p.slice(p.lastIndexOf('\\') + 1);
/** Chemin absolu et normalisé */
export function abs(p, cwd = HOME) {
  p = String(p).trim().replace(/^["']|["']$/g, '').replace(/^file:\/*/i, '').replace(/\//g, '\\').replace(/^~(?=\\|$)/, HOME).replace(/^\\+(?=[a-z]:)/i, '');
  if (/^[a-z]:$/i.test(p)) p += '\\'; if (/^\\/.test(p)) p = cwd.slice(0, 2) + p; else if (!/^[a-z]:\\/i.test(p)) p = `${cwd}\\${p}`;
  const out = []; for (const s of p.slice(3).split('\\')) { if (!s || s === '.') continue; if (s === '..') out.pop(); else out.push(COURT[s.toLowerCase()] || s); } return p[0].toUpperCase() + ':\\' + out.join('\\');
}
export const K = (p) => p.toLowerCase();
export const get = (m, p) => (p.length === 3 && K(p) === 'c:\\' ? { n: 'C:\\', d: 1 } : m.fs[K(p)]);
/** Chemin avec sa vraie casse */
export const vrai = (m, p) => { if (p.length <= 3) return p.toUpperCase(); const e = get(m, p); return `${vrai(m, parent(p)).replace(/\\$/, '')}\\${e ? e.n : base(p)}`; };
export function mkdir(m, p) { if (p.length <= 3 || get(m, p)) return; mkdir(m, parent(p)); m.fs[K(p)] = { n: base(p), d: 1 }; }
/** Limites : dans une salle partagée, une commande malheureuse ne doit bloquer personne */
export const MAXI = { texte: 200000, fichiers: 4000 };
export function put(m, p, o) { if (o.t?.length > MAXI.texte) o = { ...o, t: o.t.slice(0, MAXI.texte) }; mkdir(m, parent(p)); const old = get(m, p); m.fs[K(p)] = { n: old?.n || base(p), ...o }; }
export const list = (m, p) => { const k = K(p).replace(/\\$/, '') + '\\'; return Object.keys(m.fs).filter((x) => x.startsWith(k) && !x.slice(k.length).includes('\\')).map((x) => ({ p: k + x.slice(k.length), ...m.fs[x] })).sort((a, b) => !!b.d - !!a.d || (K(a.n) < K(b.n) ? -1 : 1)); };
export function del(m, p) { const k = K(p); for (const x of Object.keys(m.fs)) if (x === k || x.startsWith(k + '\\')) delete m.fs[x]; }
export function copy(m, a, b) { const k = K(a); if (Object.keys(m.fs).length > MAXI.fichiers) return; for (const x of Object.keys(m.fs)) if (x === k || x.startsWith(k + '\\')) { const { n, ...o } = m.fs[x], to = b + (x === k ? '' : vrai(m, x).slice(a.length)); if (o.d) mkdir(m, to); else put(m, to, { ...o }); } }
export const taille = (e) => e.s ?? (e.t || '').length;
/** Variable d’environnement, telle que la voit le terminal ouvert */
export const ev = (m, k) => { const q = Object.keys(m.term.env).find((z) => K(z) === K(k)); return q && m.term.env[q]; };
