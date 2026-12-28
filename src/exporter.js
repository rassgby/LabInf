// Développement seulement : envoie les volumes de la salle à blender/scene.mjs, pour y calculer la lumière. Voir blender/README.md.
const ALBEDO = { tech: [0.27, 0.31, 0.33], wood: [0.48, 0.27, 0.12] };
export async function exporter(st) {
  const out = []; for (const m of st.scene.meshes) {
    const k = m.material?.name; if (!m.isVisible || !m.isEnabled() || !m.isDescendantOf?.(st.world) || !m.getTotalVertices() || k === 'hit' || /^(cordon|voyant|fiche|disque)/.test(m.name)) continue; /* trop petits pour compter dans la lumière */ const W = m.computeWorldMatrix(true).m, P = m.getVerticesData('position'), C = m.getVerticesData('color'), a = ALBEDO[k] || m.material.albedoColor.asArray(), p = [], c = [];
    for (let i = 0; i < P.length; i += 3) for (const j of [0, 1, 2]) p.push(+(P[i] * W[j] + P[i + 1] * W[4 + j] + P[i + 2] * W[8 + j] + W[12 + j]).toFixed(4));
    for (let i = 0; i < P.length / 3; i++) for (const j of [0, 1, 2]) c.push(+((C ? C[i * 4 + j] : 1) * a[j]).toFixed(3)); out.push({ nom: m.name, mat: k, p, c, i: [...m.getIndices()] });
  }
  await fetch('http://127.0.0.1:5199/' + st.ses.room.subject, { method: 'POST', body: JSON.stringify({ salle: st.salle, volumes: out }) }); console.log('Salle envoyée à Blender :', out.length, 'maillages');
}
