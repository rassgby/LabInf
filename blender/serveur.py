"""Tiroir de disque et serveurs 2U de la salle Big Data.
Lancer :  npm run blender:serveur
Produit : src/modeles/*.glb (utilisés par la salle) et blender/serveur.blend (à ouvrir pour regarder ou retoucher)
"""
import bpy, os, sys
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
from commun import *
from commun import _pave, _cyl
SORTIE = os.path.join(ICI, '..', 'src', 'modeles')
vider()


def vis(mat, x, y, z, axe='z', d=0.0036, sens=-1):
    t = _cyl(d * .5, d * .3, (x, y, z + sens * d * .22) if axe == 'z' else (x + sens * d * .22, y, z) if axe == 'x' else (x, y + sens * d * .22, z), axe, 6)
    cyl(mat, d, d * .45, (x, y, z), axe, 14, creux=[t])


def tiroir():
    """Origine : centre de la façade. Le corps part vers l'arrière. Étiquette et voyant viennent du code."""
    N, A, G = 'plastic|#262c30', 'anod|#a3abb0', 'plastic|#0b0d0e'
    # façade, avec la fenêtre d'aération
    pave(N, (0.1, 0.0245, 0.0072), (0, 0, 0.0036), 0.0011, 2, [_pave((0.0385, 0.0172, 0.0062), (-0.0205, 0, 0.0021))])
    nid('plastic|#4d575e', -0.0362, -0.0032, -0.0066, 0.0066, 0.0011, 0.0016, 0.0046)  # seulement ce que la poignée laisse voir
    # cadre de l'étiquette et du voyant
    pave('plastic|#343b40', (0.0475, 0.0186, 0.0014), (0.0252, -0.0002, -0.0005), 0.0004, 2, [_pave((0.0366, 0.013, 0.004), (0.021, -0.0005, 0)), _pave((0.0046, 0.0076, 0.004), (0.0445, 0, 0))])
    # poignée rabattable : cadre arrondi, articulé à droite, tenu par le loquet rouge
    pave(A, (0.0425, 0.0205, 0.003), (-0.0202, 0, -0.0042), 0.0011, 2, [_pave((0.0335, 0.0132, 0.02), (-0.0195, 0, -0.004))])
    for y in (-0.0078, 0.0078):
        pave(A, (0.004, 0.0032, 0.0046), (-0.0012, y, -0.0012), 0.0005, 1)
    cyl('metal|#d5dadd', 0.0022, 0.0195, (-0.0012, 0, -0.0042), 'y', 6)
    pave('plastic|#b8322a', (0.0068, 0.0178, 0.0062), (-0.0452, 0, -0.0026), 0.0012, 2, [_pave((0.0092, 0.0011, 0.0016), (-0.0452, y, -0.0058)) for y in (-0.0036, 0, 0.0036)])
    # disque : carter, couvercle, vis
    pave(A, (0.0935, 0.0182, 0.1248), (0, -0.0003, 0.0708), 0.0012, 2)
    pave('anod|#b4bbc0', (0.0865, 0.0024, 0.1165), (0, 0.0098, 0.0715), 0.0009, 2)
    for x in (-0.0405, 0.0405):
        for z in (0.0165, 0.1265):
            vis('metal|#8c9399', x, 0.0109, z, 'y', 0.0036, 1)
    # rails du tiroir
    for s in (-1, 1):
        pave('metal|#8f979c', (0.0012, 0.0125, 0.118), (s * 0.0478, -0.0025, 0.066), 0.0003, 1)
        for z in (0.03, 0.1):
            cyl('metal|#c9ced2', 0.0046, 0.002, (s * 0.0486, -0.0025, z), 'x', 8)
    # circuit et connecteurs
    pave('plastic|#124a2e', (0.084, 0.0014, 0.096), (0, -0.0101, 0.072))
    for x, z, w, d in ((-0.018, 0.06, 0.016, 0.016), (0.016, 0.082, 0.012, 0.018), (0.02, 0.05, 0.008, 0.008)):
        pave(G, (w, 0.0012, d), (x, -0.0111, z), 0.0002, 1)
    for x, w in ((-0.012, 0.022), (0.013, 0.014)):
        pave(G, (w, 0.0055, 0.004), (x, -0.0045, 0.1335), 0.0004, 1, [_pave((w - 0.003, 0.0016, 0.004), (x, -0.0045, 0.1355))])


def serveur(ouvert):
    """Origine : centre de la façade. ouvert : la rangée du haut reçoit de vrais tiroirs."""
    T, N, H = 'paint|#22272b', 'paint|#1b2023', 0.0879
    prof, L = 0.717, 0.44
    creux = [_pave((0.4215, 0.0845, 0.02), (0, 0, 0.0))]
    if ouvert:
        creux.append(_pave((0.4215, 0.0268, 0.16), (0, 0.02755, 0.07)))
    pave(T, (L, H, prof), (0, 0, prof / 2), 0.0008, 1, creux)
    # grille des logements : montants et traverses
    fond = 0.13 if ouvert else 0.01
    for i in range(5):
        x = -0.208 + i * 0.104
        pave(N, (0.0022, 0.0845, 0.0095), (x, 0, 0.0043), 0.0005, 1)
        if ouvert and 0 < i < 4:
            pave(N, (0.0016, 0.0265, 0.135), (x, 0.0275, 0.0755))
    for y in (-0.0414, -0.0138, 0.0138, 0.0414):
        pave(N, (0.418, 0.0018, 0.0095), (0, y, 0.0043), 0.0005, 1)
    if ouvert:
        # fond de panier : circuit et connecteurs, visibles quand un disque est retiré
        pave('plastic|#124a2e', (0.42, 0.026, 0.0016), (0, 0.0275, 0.1465))
        for i in range(4):
            for dx, w in ((-0.012, 0.022), (0.013, 0.014)):
                pave('plastic|#15181a', (w, 0.006, 0.006), (-0.156 + i * 0.104 + dx, 0.023, 0.143), 0.0004, 1)
            for s in (-1, 1):  # glissières
                pave('metal|#8f979c', (0.0008, 0.003, 0.12), (-0.156 + i * 0.104 + s * 0.0502, 0.0195, 0.066))
    # obturateurs
    for r in range(1 if ouvert else 0, 3):
        for i in range(4):
            x, y = -0.156 + i * 0.104, 0.0275 - r * 0.0275
            pave('plastic|#3a4248', (0.1, 0.0245, 0.0058), (x, y, -0.0031), 0.001, 2, [_pave((0.0855, 0.0145, 0.008), (x - 0.0025, y, -0.0055))])
            pave('grille|#59636a', (0.0855, 0.0145, 0.0002), (x - 0.0025, y, -0.0042))
            pave('plastic|#4b555c', (0.0022, 0.0125, 0.0012), (x + 0.0452, y, -0.0063), 0.0004, 1)
    # oreilles de fixation : tôle, capot, vis à main
    for s in (-1, 1):
        pave('paint|#343b40', (0.0215, H - 0.001, 0.003), (s * 0.23025, 0, 0), 0.0006, 1)
        trous = [_cyl(0.0146, 0.004, (0.2315, 0.012, -0.0035), 'z', 28)] if s > 0 else [_pave((0.0052, 0.0128, 0.006), (-0.2315, 0.006, -0.003))]
        pave('plastic|#2b3135', (0.0185, 0.0505, 0.0022), (s * 0.2308, 0, -0.0021), 0.0009, 3, trous)
        for k in (-1, 1):
            y = k * 0.0334
            cyl('metal|#aab1b6', 0.0104, 0.0052, (s * 0.2325, y, -0.0038), 'z', 18, 0.0006, creux=[_pave((0.0066, 0.0011, 0.0022), (s * 0.2325, y, -0.0062)), _pave((0.0011, 0.0066, 0.0022), (s * 0.2325, y, -0.0062))])
    # bouton marche : anneau et poussoir ; prise USB de l'autre côté
    cyl('chrome|#ffffff', 0.0136, 0.0036, (0.2315, 0.012, -0.0036), 'z', 28, 0.0005, creux=[_cyl(0.0104, 0.01, (0.2315, 0.012, -0.0036), 'z', 28)])
    cyl('plastic|#33393d', 0.0098, 0.0044, (0.2315, 0.012, -0.0040), 'z', 28, 0.0007)
    pave('metal|#c9ced2', (0.0050, 0.0126, 0.004), (-0.2315, 0.006, -0.0012), 0, 1, [_pave((0.0040, 0.0114, 0.006), (-0.2315, 0.006, -0.0032))])
    pave('plastic|#1f6fb5', (0.0014, 0.0104, 0.003), (-0.2322, 0.006, -0.0012))
    # capot : deux tôles, loquet, vis
    pave('paint|#2b3135', (0.434, 0.0012, 0.17), (0, H / 2 + 0.0002, 0.095), 0.0004, 1)
    pave('paint|#2f363b', (0.434, 0.0016, 0.52), (0, H / 2 + 0.0002, 0.445), 0.0005, 1, [_pave((0.066, 0.01, 0.03), (0, H / 2, 0.235))])
    pave('plastic|#1f6fb5', (0.052, 0.0016, 0.016), (0, H / 2 + 0.0002, 0.234), 0.0005, 1)
    for x in (-0.205, 0.205):
        for z in (0.03, 0.2, 0.42, 0.68):
            vis('metal|#8c9399', x, H / 2 + 0.0012, z, 'y', 0.005, 1)


FAITS = []
for nom, f in (('tiroir', tiroir), ('serveur-disques', lambda: serveur(True)), ('serveur', lambda: serveur(False))):
    f()
    o = assembler(nom)
    exporter(o, os.path.join(SORTIE, nom + '.glb'))
    PIECES.clear()
    o.hide_render = True
    o.hide_set(True)
    FAITS.append(o)
for i, o in enumerate(FAITS):
    o.hide_render = False
    o.hide_set(False)
    o.location = (0, 0, -i * 0.15)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ICI, 'serveur.blend'), compress=True)
