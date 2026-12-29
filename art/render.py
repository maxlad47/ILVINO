"""Rend les bouteilles avec Blender (pip install bpy pillow).

    python art/render.py <dossier de sortie> <échantillons> [noms...]

Noms : stand-<forme>-<couleur>, end-<couleur>.
"""
import math
import os
import sys

import bpy
import bmesh  # fourni par bpy, donc après lui
from mathutils import Vector

OUT, SAMPLES, NAMES = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
SCALE = float(os.environ.get("SCALE", 1))  # 0.5 pour un essai rapide

# Absorption de la lumière par cm (rouge, vert, bleu) : c'est elle qui donne la couleur.
CLEAR = (0.05, 0.03, 0.05)
DEADLEAF = (0.68, 0.84, 2.9)
GREEN = (1.5, 1.0, 3.0)
WINE = {
    "blanc": (0.014, 0.036, 0.30),
    "rose": (0.008, 0.098, 0.140),
    "bulles": (0.010, 0.030, 0.22),
    "moelleux": (0.016, 0.098, 0.75),
}
# Capsule (couleur, métal, rugosité), et filets dorés à sa base
CAPSULE = {
    "rouge": ((0.30, 0.008, 0.018), 0.25, 0.36, False),
    "blanc": ((0.80, 0.74, 0.62), 0.0, 0.38, True),
    "rose": ((0.80, 0.52, 0.45), 0.35, 0.36, False),
    "bulles": ((0.80, 0.56, 0.22), 1.0, 0.30, False),
    "moelleux": ((0.72, 0.42, 0.08), 1.0, 0.28, False),
}
# Profils (rayon, hauteur) en cm, du fond au goulot
SHAPES = {
    "bordeaux": [(3.3, 0), (3.72, .25), (3.78, .8), (3.78, 18.9), (3.68, 19.9), (3.36, 20.9), (2.72, 21.8), (2.0, 22.55), (1.6, 23.3), (1.46, 24.3), (1.42, 25.5), (1.4, 29.2)],
    "bourgogne": [(3.6, 0), (4.05, .25), (4.12, .8), (4.12, 14.6), (3.98, 16.4), (3.5, 18.6), (2.75, 20.8), (2.05, 22.8), (1.62, 24.6), (1.45, 26.2), (1.42, 29.0)],
    "flute": [(3.2, 0), (3.6, .25), (3.66, .8), (3.66, 13.8), (3.5, 16.2), (3.0, 19.4), (2.35, 22.8), (1.8, 26), (1.5, 28.6), (1.4, 30.4), (1.38, 32.6)],
    "champagne": [(3.8, 0), (4.3, .3), (4.4, .9), (4.4, 14.2), (4.22, 16.2), (3.7, 18.6), (2.95, 21), (2.3, 23.2), (1.85, 25.2), (1.68, 26.8), (1.66, 29.0)],
}


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.samples = SAMPLES
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 24
    s.cycles.transmission_bounces = 20
    s.cycles.glossy_bounces = 6
    s.cycles.sample_clamp_indirect = 6
    s.cycles.transparent_max_bounces = 12
    s.view_settings.view_transform = "Standard"
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA"
    w = bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.08, 0.08, 0.085, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.25
    return s


def material(name, color, metal=0.0, rough=0.5, **extra):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    for k, v in extra.items():
        b.inputs[k.replace("_", " ")].default_value = v
    return m


def noise_bump(m, scale, strength, stretch=(1, 1, 1), detail=6):
    t = m.node_tree
    co = t.nodes.new("ShaderNodeTexCoord")
    mp = t.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = stretch
    n = t.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = scale
    n.inputs["Detail"].default_value = detail
    bp = t.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = strength
    bp.inputs["Distance"].default_value = 0.05
    t.links.new(co.outputs["Object"], mp.inputs[0])
    t.links.new(mp.outputs[0], n.inputs[0])
    t.links.new(n.outputs[0], bp.inputs["Height"])
    t.links.new(bp.outputs[0], t.nodes["Principled BSDF"].inputs["Normal"])


def smooth_profile(points, n=14):
    """Interpolation monotone du rayon selon la hauteur : ni facettes ni débordement."""
    r, z = zip(*points)
    d = [(r[i + 1] - r[i]) / (z[i + 1] - z[i]) for i in range(len(r) - 1)]
    m = [d[0]] + [0 if a * b <= 0 else 2 * a * b / (a + b) for a, b in zip(d, d[1:])] + [d[-1]]
    out = []
    for i in range(len(d)):
        h = z[i + 1] - z[i]
        for k in range(n):
            t = k / n
            out.append((
                (2 * t**3 - 3 * t**2 + 1) * r[i] + (t**3 - 2 * t**2 + t) * h * m[i]
                + (3 * t**2 - 2 * t**3) * r[i + 1] + (t**3 - t**2) * h * m[i + 1],
                z[i] + t * h,
            ))
    return [*out, points[-1]]


def lathe(name, profile, mat, seg=128, arc=None):
    """Révolution autour de Z. `arc` = (début, fin) en radians pour une étiquette."""
    a0, a1 = arc or (0, 2 * math.pi)
    n = seg if arc is None else seg // 2
    cols = n if arc is None else n + 1
    verts = [(r * math.cos(a0 + (a1 - a0) * i / n), r * math.sin(a0 + (a1 - a0) * i / n), z) for r, z in profile for i in range(cols)]
    faces = [(j * cols + i, j * cols + (i + 1) % cols, (j + 1) * cols + (i + 1) % cols, (j + 1) * cols + i) for j in range(len(profile) - 1) for i in range(n)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.polygons.foreach_set("use_smooth", [True] * len(faces))
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o


def cut(profile, z0, z1, grow):
    inside = [(r + grow, z) for r, z in profile if z0 < z < z1]
    def at(z):
        for (r1, a), (r2, b) in zip(profile, profile[1:]):
            if a <= z <= b and b > a:
                return r1 + (r2 - r1) * (z - a) / (b - a)
        return profile[-1][0]
    return [(at(z0) + grow, z0), *inside, (at(z1) + grow, z1)]


def closed(name, profile, mat):
    """Volume de révolution fermé, normales vers l'extérieur : indispensable pour le verre."""
    o = lathe(name, profile, mat, seg=192)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    return o


def clear(name, ior, absorb):
    """Matière transparente qui se teinte avec l'épaisseur traversée."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    g = t.nodes.new("ShaderNodeBsdfGlass")
    g.inputs["Roughness"].default_value = 0
    g.inputs["IOR"].default_value = ior
    v = t.nodes.new("ShaderNodeVolumeAbsorption")
    k = max(absorb)
    v.inputs["Color"].default_value = (*[1 - a / k for a in absorb], 1)
    v.inputs["Density"].default_value = k
    out = t.nodes.new("ShaderNodeOutputMaterial")
    t.links.new(g.outputs[0], out.inputs["Surface"])
    t.links.new(v.outputs[0], out.inputs["Volume"])
    return m


def label(radius, lo, hi, half, mat, corner=0.35):
    """Papier collé, aux coins arrondis."""
    n = 96
    zs = [lo + corner * (1 - math.cos(math.pi / 2 * i / 10)) for i in range(11)]
    zs += [hi - corner * (1 - math.cos(math.pi / 2 * i / 10)) for i in range(10, -1, -1)]
    verts, faces = [], []
    for z in zs:
        d = max(0, corner - min(z - lo, hi - z))
        h = half - (corner - math.sqrt(corner**2 - d**2)) / radius
        for i in range(n + 1):
            a = -math.pi / 2 - h + 2 * h * i / n
            verts.append((radius * math.cos(a), radius * math.sin(a), z))
    for j in range(len(zs) - 1):
        for i in range(n):
            k = j * (n + 1) + i
            faces.append((k, k + 1, k + n + 2, k + n + 1))
    me = bpy.data.meshes.new("etiquette")
    me.from_pydata(verts, [], faces)
    me.polygons.foreach_set("use_smooth", [True] * len(faces))
    me.materials.append(mat)
    o = bpy.data.objects.new("etiquette", me)
    bpy.context.collection.objects.link(o)
    return o


LABELS = {"bordeaux": (5.6, 15.6), "bourgogne": (4.2, 12.9), "flute": (4.2, 12.6), "champagne": (4.4, 12.8)}
HALF = 1.08  # demi-angle couvert par l'étiquette


def bottle(shape, color, tint=1.0):
    body = smooth_profile(SHAPES[shape])
    top = body[-1][1]
    wide = max(r for r, _ in body)
    low = {"bordeaux": 24.4, "bourgogne": 23.9, "flute": 26.6, "champagne": 20.4}[shape]
    parts = []
    if color == "rouge":
        # Verre sombre et plein : noir, tout se joue dans les reflets.
        g = material("verre", (0.004, 0.003, 0.003), 0, 0.03, IOR=1.5)
        parts.append(lathe("corps", [(0.001, 0.0), *body, (0.001, top)], g))
    else:
        foot = body[0][0]
        punt = 3.4 if shape == "champagne" else 2.5
        under = smooth_punt(foot, punt)
        wall = 0.34
        inner = [(r - wall, z) for r, z in body if z > 1.0]
        floor = [(r * (inner[0][0] - .25) / foot, z + .55) for r, z in under]
        glass = CLEAR if color in ("rose", "moelleux") else GREEN if shape in ("flute", "champagne") else DEADLEAF
        if shape == "champagne":
            glass = (4.0, 3.1, 5.6)
        parts.append(closed("verre", [*under, *body, *reversed(inner), *reversed(floor)], clear("verre", 1.5, glass)))
        # Le vin déborde un rien dans le verre pour que les deux surfaces ne laissent pas d'air.
        level = low - (1.5 if shape != "champagne" else -1)
        wine = [(r + .03, z) for r, z in inner if z < level]
        rim = wine[-1][0]
        parts.append(closed("vin", [*[(r, z - .03) for r, z in floor], *wine, (rim, level), (rim - .12, level - .10), (rim - .35, level - .14), (0.001, level - .15)], clear("vin", 1.345, [a * tint for a in WINE[color]])))

    ccol, metal, rough, lines = CAPSULE[color]
    foil = material("capsule", ccol, metal, rough)
    noise_bump(foil, 2.2 if shape != "champagne" else 1.1, 0.05 if shape != "champagne" else 0.5, (1, 1, 0.35))
    neck = body[-1][0]
    cap = cut(body, low, top - 2.4, 0.045)
    if shape == "champagne":
        # Muselet et bouchon sous la coiffe
        cap += smooth_profile([(neck + .16, top - 2.2), (neck + .32, top - 1.7), (neck + .3, top - .9), (neck + .1, top - .3), (neck + .16, top + .5), (neck + .3, top + 1.4), (neck + .12, top + 2.1), (neck - .5, top + 2.42)], 6) + [(0.001, top + 2.5)]
    else:
        cap += smooth_profile([(neck + .06, top - 2.1), (neck + .2, top - 1.95), (neck + .22, top - .9), (neck + .1, top - .75), (neck + .1, top - .15), (neck + .04, top + .04), (neck - .12, top + .12)], 5) + [(neck * .5, top + .13), (neck * .46, top + .09), (0.001, top + .09)]
    parts.append(lathe("coiffe", cap, foil))
    gold = material("or", (0.80, 0.52, 0.16), 1, 0.25)
    if lines:
        for z in (.35, .62, .89):
            parts.append(lathe("filet", cut(body, low + z, low + z + .12, 0.055), gold))

    paper = material("papier", (0.80, 0.765, 0.69), 0, 0.7, Sheen_Weight=0.15)
    noise_bump(paper, 7, 0.45)
    lo, hi = LABELS[shape]
    parts.append(label(wide + 0.03, lo, hi, HALF, paper))
    return parts, top + (2.5 if shape == "champagne" else 0.14)


def smooth_punt(foot, height):
    """Piqûre : le creux sous la bouteille, du centre vers le pied."""
    r = foot - .3
    dome = lambda x: height * (1 - x**2.2) ** 1.35
    return [(max(.001, r * i / 32), .06 + dome(min(1, i / 32))) for i in range(33)]


def area(loc, target, size, power, color=(1, 1, 1), sy=None, reflect=True):
    d = bpy.data.lights.new("l", "AREA")
    d.energy, d.color = power, color
    d.shape, d.size, d.size_y = "RECTANGLE", size, sy or size
    o = bpy.data.objects.new("l", d)
    o.visible_glossy = reflect
    o.visible_transmission = False
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(o)


def camera(loc, target, ortho=None, lens=50, fstop=None, focus=None):
    c = bpy.data.cameras.new("c")
    if ortho:
        c.type, c.ortho_scale = "ORTHO", ortho
    c.lens = lens
    c.clip_end = 5000
    if fstop:
        c.dof.use_dof, c.dof.aperture_fstop, c.dof.focus_distance = True, fstop, focus
    o = bpy.data.objects.new("c", c)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(o)
    bpy.context.scene.camera = o


def shoot(s, name, w, h, alpha=True):
    s.render.film_transparent = alpha
    s.render.resolution_x, s.render.resolution_y = round(w * SCALE), round(h * SCALE)
    s.render.filepath = f"{OUT}/{name}.png"
    bpy.ops.render.render(write_still=True)


def softbox(loc, target, w, h, power, tint=(1, 1, 1)):
    """Boîte à lumière de studio : son reflet s'éteint en douceur vers les bords."""
    x, y = w / 2, h / 2
    me = bpy.data.meshes.new("boite")
    me.from_pydata([(-x, -y, 0), (x, -y, 0), (x, y, 0), (-x, y, 0)], [], [(0, 1, 2, 3)])
    m = bpy.data.materials.new("boite")
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    co = t.nodes.new("ShaderNodeTexCoord")
    xyz = t.nodes.new("ShaderNodeSeparateXYZ")
    t.links.new(co.outputs["Generated"], xyz.inputs[0])
    prod = t.nodes.new("ShaderNodeMath")
    prod.operation = "MULTIPLY"
    for axis, edge in ((0, 0.5), (1, 0.22)):
        ramp = t.nodes.new("ShaderNodeValToRGB")
        e = ramp.color_ramp
        e.interpolation = "EASE"
        e.elements[0].color, e.elements[1].color = (0, 0, 0, 1), (0, 0, 0, 1)
        for p in {edge, 1 - edge}:
            e.elements.new(p).color = (1, 1, 1, 1)
        t.links.new(xyz.outputs[axis], ramp.inputs[0])
        t.links.new(ramp.outputs[0], prod.inputs[axis])
    gain = t.nodes.new("ShaderNodeMath")
    gain.operation = "MULTIPLY"
    gain.inputs[1].default_value = power
    em = t.nodes.new("ShaderNodeEmission")
    em.inputs[0].default_value = (*tint, 1)
    out = t.nodes.new("ShaderNodeOutputMaterial")
    t.links.new(prod.outputs[0], gain.inputs[0])
    t.links.new(gain.outputs[0], em.inputs[1])
    t.links.new(em.outputs[0], out.inputs[0])
    me.materials.append(m)
    o = bpy.data.objects.new("boite", me)
    o.visible_camera = False
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(o)
    return o


def stand(shape, color):
    s = reset()
    bottle(shape, color)
    dark = color == "rouge"
    # Grand reflet doux à gauche, filet discret à droite
    softbox((-44, -44, 20), (0, 0, 16), 58 if dark else 40, 64, 8 if dark else 6)
    softbox((60, -14, 18), (0, 0, 17), 12, 64, 5)
    # Liseré qui détache la silhouette du fond noir
    softbox((-34, 40, 17), (0, 0, 17), 16, 64, 0.8)
    softbox((34, 40, 17), (0, 0, 17), 16, 64, 0.8)
    # Panneau derrière, visible seulement à travers le verre : le vin s'éclaire, les bords restent sombres
    softbox((0, 34, 17), (0, 0, 17), 62, 70, 1.15).visible_glossy = False
    area((-30, -90, 40), (0, 0, 12), 40, 48000, (1, 0.97, 0.92), reflect=False)
    area((30, -90, 20), (0, 0, 14), 40, 9000, reflect=False)
    # Même cadrage pour toutes : 35,2 cm de haut au niveau de l'axe, vus d'un mètre quarante.
    camera((0, -140, 17.6), (0, 0, 17.6))
    c = s.camera.data
    c.sensor_fit = "VERTICAL"
    c.angle = 2 * math.atan(18.6 / 140)
    shoot(s, f"stand-{shape}-{color}", 600, 2181)


def end(color):
    """Bouteille couchée, goulot vers soi."""
    s = reset()
    shape = {"bulles": "champagne", "rouge": "bordeaux"}.get(color, "bourgogne")
    # La lumière traverse ici toute la longueur du vin : on l'allège pour garder sa teinte.
    parts, _ = bottle(shape, color, tint=0.3)
    r = max(p[0] for p in SHAPES[shape])
    pivot = bpy.data.objects.new("pivot", None)
    bpy.context.collection.objects.link(pivot)
    for o in parts:
        o.parent = pivot
    pivot.rotation_euler = (math.radians(90), 0, 0)
    softbox((-10, -34, 42), (0, -16, 0), 50, 30, 7)
    softbox((0, 26, 30), (0, -4, 0), 60, 24, 3)
    softbox((-46, -30, 0), (0, -14, 0), 16, 40, 2)
    softbox((46, -30, 0), (0, -14, 0), 16, 40, 2)
    softbox((-20, -150, 60), (0, -28, 0), 90, 70, 2.2)
    softbox((0, 26, 0), (0, 0, 0), 60, 60, 1.2).visible_glossy = False
    area((-10, -90, 40), (0, -28, 0), 24, 50000, reflect=False)
    camera((0, -160, 0), (0, 0, 0), ortho=r * 2.05)
    shoot(s, f"end-{color}", 360, 360)


for name in NAMES:
    kind, *rest = name.split("-")
    {"stand": stand, "end": end}[kind](*rest)
