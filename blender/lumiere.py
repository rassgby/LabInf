"""Lumière précalculée du sol, des murs et du plafond d'une salle.
Lancer :  npm run blender:lumiere     (après avoir exporté la salle, voir README.md)
Produit : src/modeles/bigdata-lumiere.webp et .json (place de chaque surface dans l'image)
"""
import bpy, json, os, sys, time
import numpy as np
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
from commun import *
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
SALLE, ECH = (args + ['bigdata'])[0], int((args + [0, 256])[1] or 256)
SORTIE = os.path.join(ICI, '..', 'src', 'modeles', f'{SALLE}-lumiere')
SCENE = json.load(open(os.path.join(ICI, f'scene-{SALLE}.json')))
COTES = {k: SCENE['salle'][k] for k in ('x', 'z0', 'z1', 'h')}  # src/salles.js
X, Z0, Z1, HT = COTES.values()
PPM, BORD = 64, 4  # pixels par mètre ; marge
vider()
s = cycles(ECH)
s.cycles.max_bounces = s.cycles.diffuse_bounces = 6
s.cycles.sample_clamp_indirect = 4
s.world = bpy.data.worlds.new('noir')


def diffus(nom, couleur=None):
    m = bpy.data.materials.new(nom)
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    o, e = t.nodes.new('ShaderNodeOutputMaterial'), t.nodes.new('ShaderNodeBsdfDiffuse')
    if couleur:
        e.inputs[0].default_value = (*couleur, 1)
    else:
        a = t.nodes.new('ShaderNodeVertexColor')
        a.layer_name = 'c'
        t.links.new(a.outputs[0], e.inputs[0])
    t.links.new(e.outputs[0], o.inputs[0])
    return m


# la salle telle que le navigateur l'a construite
teinte = diffus('teinte')
for k in SCENE['volumes']:
    if k['mat'] in ('tech', 'wall', 'ceil', 'perf'):
        continue
    p, i = np.array(k['p'], np.float32).reshape(-1, 3)[:, [0, 2, 1]], np.array(k['i'], np.int32).reshape(-1, 3)
    if k['mat'] == 'led':  # un plafonnier par groupe de sommets : de vraies sources rectangulaires, bien moins bruitées
        for c in p.reshape(-1, 24, 3).mean(1).tolist():
            l = bpy.data.lights.new('plafonnier', 'AREA')
            l.shape, l.size, l.size_y, l.energy, l.color = 'RECTANGLE', 1.14, 0.26, 60, (1, 0.99, 0.97)
            o = bpy.data.objects.new('plafonnier', l)
            o.location = (c[0], c[1], c[2] - 0.006)
            s.collection.objects.link(o)
        continue
    me = bpy.data.meshes.new(k['nom'])
    me.from_pydata(p.tolist(), [], i.tolist())
    a = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT')
    c = np.ones((len(p), 4), np.float32)
    c[:, :3] = np.array(k['c'], np.float32).reshape(-1, 3)
    a.data.foreach_set('color', c.ravel())
    me.materials.append(teinte)
    s.collection.objects.link(bpy.data.objects.new(k['nom'], me))

L, M, SOL, MUR, PLA = Z1 - Z0, HT, (0.27, 0.31, 0.33), (0.77, 0.75, 0.71), (0.88, 0.87, 0.83)
# nom : largeur, hauteur, couleur, (u, v) -> point de la salle. Même calage que src/lumiere.js
S = {
    'sol': (2 * X, L, SOL, lambda u, v: (-X + u * 2 * X, 0, Z0 + v * L), (0, 1, 0)),
    'plafond': (2 * X, L, PLA, lambda u, v: (-X + u * 2 * X, HT, Z0 + v * L), (0, -1, 0)),
    'nord': (2 * X, M, MUR, lambda u, v: (-X + u * 2 * X, v * M, Z1), (0, 0, -1)),
    'sud': (2 * X, M, MUR, lambda u, v: (-X + u * 2 * X, v * M, Z0), (0, 0, 1)),
    'est': (L, M, MUR, lambda u, v: (X, v * M, Z0 + u * L), (-1, 0, 0)),
    'ouest': (L, M, MUR, lambda u, v: (-X, v * M, Z0 + u * L), (1, 0, 0)),
}
objets = {}
for nom, (w, h, c, f, n) in S.items():
    coins = [(0, 0), (1, 0), (1, 1), (0, 1)]
    me = bpy.data.meshes.new(nom)
    me.from_pydata([P(*f(u, v)) for u, v in coins], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new(name='uv')
    if me.polygons[0].normal.dot(P(*n)) < 0:
        me.flip_normals()
    for l in me.loops:
        uv.data[l.index].uv = coins[l.vertex_index]
    m = diffus(nom, c)
    im = bpy.data.images.new(nom, round(w * PPM), round(h * PPM), float_buffer=True, is_data=True)
    t = m.node_tree.nodes.new('ShaderNodeTexImage')
    t.image = im
    m.node_tree.nodes.active = t
    me.materials.append(m)
    o = objets[nom] = bpy.data.objects.new(nom, me)
    s.collection.objects.link(o)

t0 = time.time()
bpy.ops.object.select_all(action='DESELECT')
for o in objets.values():
    o.select_set(True)
bpy.context.view_layer.objects.active = objets['sol']


def image(nom):
    im = objets[nom].data.materials[0].node_tree.nodes.active.image
    a = np.empty(len(im.pixels), np.float32)
    im.pixels.foreach_get(a)
    return a.reshape(im.size[1], im.size[0], 4)[:, :, :3].copy()


def calculer(passe, ech):
    s.cycles.samples = ech
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={passe}, margin=0, use_clear=True)
    return {n: image(n) for n in S}


def lisser(a, r=1):
    """Léger flou : efface le grain du calcul sans gommer les ombres."""
    k = np.array([1, 2, 1], np.float32) / 4
    for _ in range(r):
        for ax in (0, 1):
            b = np.pad(a, [(1, 1) if x == ax else (0, 0) for x in range(3)], mode='edge')
            a = sum(k[i] * np.take(b, range(i, i + a.shape[ax]), axis=ax) for i in range(3))
    return a


# l'indirecte varie lentement : on peut la lisser fort. La directe garde le dessin des ombres.
D, I = calculer('DIRECT', ECH), calculer('INDIRECT', ECH // 2)
print(f'Calcul : {time.time() - t0:.0f} s, {len([o for o in s.objects if o.type == "LIGHT"])} plafonniers')
V = {n: lisser(D[n], 1) + lisser(I[n], 40) for n in S}
sol = V['sol'].mean((0, 1))
# balance des blancs, et un peu d'ambiance : l'œil s'adapte, l'écran non
V = {n: a / (sol / sol.mean()) ** 0.7 + 0.06 * sol.mean() for n, a in V.items()}
haut = float(np.percentile(np.concatenate([a.max(2).ravel() for a in V.values()]), 99.8))
rangs = [('sol', 'plafond'), ('nord', 'sud'), ('est', 'ouest')]
W = max(sum(V[n].shape[1] + 2 * BORD for n in r) for r in rangs)
H = sum(V[r[0]].shape[0] + 2 * BORD for r in rangs)
atlas, place, y = np.zeros((H, W, 4), np.float32), {}, 0
atlas[:, :, 3] = 1
for r in rangs:
    x = 0
    for n in r:
        a = np.pad(np.clip(V[n] / haut, 0, 1) ** (1 / 2.2), ((BORD, BORD), (BORD, BORD), (0, 0)), mode='edge')
        h, w = a.shape[:2]
        atlas[y:y + h, x:x + w, :3] = a
        place[n] = [round(v, 6) for v in ((x + BORD) / W, (y + BORD) / H, (w - 2 * BORD) / W, (h - 2 * BORD) / H)]
        x += w
    y += h
# tramage : évite les bandes dans les dégradés
atlas[:, :, :3] = np.clip(atlas[:, :, :3] + (np.random.default_rng(1).random((H, W, 1)) - 0.5) / 255, 0, 1)
im = bpy.data.images.new('atlas', W, H)
im.pixels.foreach_set(atlas.ravel())
im.filepath_raw, im.file_format = SORTIE + '.webp', 'WEBP'
im.save(quality=98)
sol = V['sol'].mean()
json.dump({'salle': COTES, 'haut': round(haut / float(sol), 4), 'place': place}, open(SORTIE + '.json', 'w'))
print('Moyennes :', {n: round(float(a.mean() / sol), 2) for n, a in V.items()}, '| max', round(haut / float(sol), 2), '|', W, 'x', H, '|', os.path.getsize(SORTIE + '.webp') // 1024, 'Ko')
