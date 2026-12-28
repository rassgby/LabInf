"""Outils communs aux scripts Blender des salles.

Repère : on écrit les cotes comme dans le code des salles, en mètres : x vers la droite, y vers le haut,
z vers l'arrière de la baie. Blender range la hauteur dans z : la conversion se fait ici, une seule fois.
Matières : le nom porte la matière du code (src/materials.js) et la teinte, par exemple « plastic|#2c3236 ».
"""
import bpy, bmesh, math
from mathutils import Vector

PIECES = []


def P(x, y, z):
    return Vector((x, z, y))


def vider():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    PIECES.clear()


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c] + [1]


def matiere(nom):
    m = bpy.data.materials.get(nom)
    if m:
        return m
    m = bpy.data.materials.new(nom)
    k, c = nom.split('|')
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = lin(c)
    b.inputs['Metallic'].default_value = {'metal': 1, 'chrome': 1, 'anod': 0.85}.get(k, 0)
    b.inputs['Roughness'].default_value = {'metal': 0.34, 'chrome': 0.14, 'anod': 0.42}.get(k, 0.48)
    m.diffuse_color = lin(c)
    return m


def objet(nom, bm, mat):
    me = bpy.data.meshes.new(nom)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(nom, me)
    bpy.context.scene.collection.objects.link(o)
    if mat:
        me.materials.append(matiere(mat))
    return o


def _pave(s, c):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = P(*c) + Vector((v.co.x * s[0], v.co.y * s[2], v.co.z * s[1]))
    return bm


def _cyl(d, h, c, axe, n, d2=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=d / 2, radius2=(d2 or d) / 2, depth=h)
    for v in bm.verts:
        x, y, z = v.co
        v.co = P(*c) + (Vector((x, z, y)) if axe == 'z' else Vector((z, x, y)) if axe == 'x' else Vector((x, y, z)))
    return bm


def finir(o, creux=(), arete=0, seg=2, angle=35):
    """Creuse, adoucit les arêtes, puis fige la pièce avec des normales propres."""
    outils = []
    for bm in creux:
        t = objet('creux', bm, None)
        t.hide_render = True
        outils.append(t)
        k = o.modifiers.new('creux', 'BOOLEAN')
        k.operation, k.solver, k.object = 'DIFFERENCE', 'EXACT', t
    if arete:
        b = o.modifiers.new('arete', 'BEVEL')
        b.width, b.segments, b.limit_method, b.angle_limit = arete, seg, 'ANGLE', math.radians(angle)
        b.use_clamp_overlap = True
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    o.modifiers.clear()
    o.data = me
    for t in outils:
        bpy.data.objects.remove(t)
    me.shade_smooth()
    me.set_sharp_from_angle(angle=math.radians(38))
    w = o.modifiers.new('normales', 'WEIGHTED_NORMAL')
    w.keep_sharp = True
    o.data = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    o.modifiers.clear()
    PIECES.append(o)
    return o


def pave(mat, s, c, arete=0, seg=2, creux=()):
    return finir(objet('pave', _pave(s, c), mat), creux, arete, seg)


def cyl(mat, d, h, c, axe='z', n=20, arete=0, d2=None, creux=()):
    return finir(objet('cyl', _cyl(d, h, c, axe, n, d2), mat), creux, arete, 2)


def nid(mat, x0, x1, y0, y1, z, ep, pas, jeu=0.78):
    """Vraie tôle perforée en nid d'abeille : chaque alvéole est un trou, avec son épaisseur."""
    bm = bmesh.new()
    R = pas / math.sqrt(3)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    nx, ny = int((x1 - x0) / pas / 2) + 1, int((y1 - y0) / (R * 1.5) / 2) + 1
    for j in range(-ny, ny + 1):
        for i in range(-nx, nx + 1):
            x, y = cx + i * pas + (pas / 2 if j % 2 else 0), cy + j * R * 1.5
            if not (x0 - pas * .4 < x < x1 + pas * .4 and y0 - R * .6 < y < y1 + R * .6):
                continue
            A = [(math.cos(math.pi / 6 + k * math.pi / 3), math.sin(math.pi / 6 + k * math.pi / 3)) for k in range(6)]
            E = [bm.verts.new(P(x + a * R, y + b * R, z)) for a, b in A]
            I = [bm.verts.new(P(x + a * R * jeu, y + b * R * jeu, z)) for a, b in A]
            F = [bm.verts.new(P(x + a * R * jeu, y + b * R * jeu, z + ep)) for a, b in A]
            for k in range(6):
                l = (k + 1) % 6
                # sens choisi à la main : la face avant regarde vers -z, les parois vers l'intérieur du trou
                bm.faces.new((E[k], E[l], I[l], I[k]))
                bm.faces.new((I[k], I[l], F[l], F[k]))
    me = bpy.data.meshes.new('nid')
    bm.normal_update()
    f = next(f for f in bm.faces if abs(f.normal.y) > .9)
    if f.normal.y > 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(matiere(mat))
    o = bpy.data.objects.new('nid', me)
    bpy.context.scene.collection.objects.link(o)
    PIECES.append(o)
    return o


def cycles(ech):
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences
    try:
        p.compute_device_type = 'METAL'
        p.get_devices()
        for d in p.devices:
            d.use = True
        s.cycles.device = 'GPU'
    except Exception as e:  # autre machine : le processeur suffit, en plus lent
        print('Calcul sur le processeur :', e)
    s.cycles.samples = ech
    return s


def assembler(nom, rayon=0.018):
    """Une seule pièce, avec l'ombre des creux enregistrée dans la couleur des sommets."""
    bpy.ops.object.select_all(action='DESELECT')
    for o in PIECES:
        o.select_set(True)
    bpy.context.view_layer.objects.active = PIECES[0]
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = o.data.name = nom
    a = o.data.color_attributes.new('Ombre', 'BYTE_COLOR', 'CORNER')
    o.data.color_attributes.active_color = a
    s = cycles(96)
    w = bpy.data.worlds.new('monde')
    s.world = w
    w.light_settings.distance = rayon
    bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    return o


def exporter(o, chemin):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=chemin, export_format='GLB', use_selection=True, export_yup=True, export_apply=True,
                              export_texcoords=False, export_normals=True, export_vertex_color='ACTIVE', export_animations=False,
                              export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True)
    print(f'{o.name} : {sum(len(p.vertices) - 2 for p in o.data.polygons)} triangles')
