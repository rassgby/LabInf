// Durée de vie d'un lieu : dans le bâtiment, on ouvre une salle puis on la referme sans recharger la page.
// Les modules 3D importent d'ici addEventListener, setInterval et setTimeout : tout s'arrête quand on sort.
let ac = new AbortController(), fins = [];
export const addEventListener = (t, f, o) => globalThis.addEventListener(t, f, { ...(typeof o === 'object' ? o : { capture: !!o }), signal: ac.signal });
export const setInterval = (f, d) => { const i = globalThis.setInterval(f, d); fins.push(() => clearInterval(i)); return i; };
export const setTimeout = (f, d, ...a) => { const s = ac.signal; return globalThis.setTimeout(() => { if (!s.aborted) f(...a); }, d); };
/** À faire en sortant du lieu */
export const enPartant = (f) => { fins.push(f); };
/** Referme le lieu : écouteurs, minuteries, moteur 3D, son. La toile et l'interface repartent à neuf. */
export function quitter() {
  ac.abort(); ac = new AbortController(); const L = fins.reverse(); fins = []; for (const f of L) try { f(); } catch (e) { console.warn('Fermeture du lieu', e); }
  for (const k of ['__st', '__lab', '__ui', '__scene', '__cam', '__walk', '__engine', '__light', '__trace', '__pr', '__xr', '__ao', '__V', '__go', '__at']) delete window[k]; // repères de mise au point : ils garderaient la salle en mémoire
  for (const id of ['c', 'ui']) { const e = document.getElementById(id), n = e.cloneNode(false); n.removeAttribute('style'); n.removeAttribute('class'); e.replaceWith(n); }
}
