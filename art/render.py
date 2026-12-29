"""Rend les images de la cave avec Blender (pip install bpy pillow).

    python art/render.py <dossier de sortie> <échantillons> [noms...]

Noms : stand-<forme>-<couleur>, end-<couleur>, wood, back, wall-large, wall-haut.
"""
import math
import sys

import bpy
from mathutils import Vector

OUT, SAMPLES, NAMES = sys.argv[1], int(sys.argv[2]), sys.argv[3:]

# Verre (couleur, densité) et capsule (couleur, métal, rugosité)
GLASS = {
    "rouge": ((0.012, 0.028, 0.012), 1.0),
    "blanc": ((0.17, 0.165, 0.035), 0.30),
    "rose": ((0.60, 0.17, 0.10), 0.25),
    "bulles": ((0.018, 0.045, 0.018), 1.0),
    "moelleux": ((0.40, 0.135, 0.010), 0.35),
}
CAPSULE = {
    "rouge": ((0.27, 0.010, 0.028), 0.35, 0.32),
    "blanc": ((0.80, 0.72, 0.50), 0.45, 0.36),
    "rose": ((0.66, 0.27, 0.22), 0.6, 0.34),
    "bulles": ((0.72, 0.43, 0.12), 1.0, 0.30),
    "moelleux": ((0.55, 0.22, 0.03), 0.85, 0.30),
}
# Profils (rayon, hauteur) en cm, du fond au goulot
SHAPES = {
    "bordeaux": [(3.3, 0), (3.72, .25), (3.78, .8), (3.78, 18.2), (3.7, 19.3), (3.3, 20.5), (2.5, 21.6), (1.8, 22.6), (1.5, 23.8), (1.42, 25.5), (1.4, 29.2)],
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
    s.cycles.max_bounces = 10
    s.cycles.transparent_max_bounces = 12
    s.view_settings.view_transform = "AgX"
    s.view_settings.look = "AgX - Medium High Contrast"
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA"
    w = bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.10, 0.065, 0.04, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.35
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


def walnut(dark=(0.022, 0.009, 0.004), light=(0.13, 0.058, 0.024), stretch=(0.05, 1, 1), rough=0.33):
    """Noyer verni : veines étirées dans le sens de la planche."""
    m = material("noyer", light, 0, rough, Coat_Weight=0.45, Coat_Roughness=0.16)
    t = m.node_tree
    co = t.nodes.new("ShaderNodeTexCoord")
    mp = t.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = stretch
    big = t.nodes.new("ShaderNodeTexNoise")
    big.inputs["Scale"].default_value = 0.9
    big.inputs["Detail"].default_value = 5
    big.inputs["Distortion"].default_value = 1.3
    fine = t.nodes.new("ShaderNodeTexNoise")
    fine.inputs["Scale"].default_value = 9
    fine.inputs["Detail"].default_value = 9
    mix = t.nodes.new("ShaderNodeMath")
    mix.operation = "MULTIPLY_ADD"
    mix.inputs[1].default_value = 0.42
    ramp = t.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[0].color = 0.52, (*dark, 1)
    ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = 0.92, (*light, 1)
    bp = t.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.12
    bp.inputs["Distance"].default_value = 0.03
    p = t.nodes["Principled BSDF"]
    L = t.links.new
    L(co.outputs["Object"], mp.inputs[0])
    L(mp.outputs[0], big.inputs[0])
    L(mp.outputs[0], fine.inputs[0])
    L(fine.outputs[0], mix.inputs[0])
    L(big.outputs[0], mix.inputs[2])
    L(mix.outputs[0], ramp.inputs[0])
    L(ramp.outputs[0], p.inputs["Base Color"])
    L(mix.outputs[0], bp.inputs["Height"])
    L(bp.outputs[0], p.inputs["Normal"])
    return m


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


def bottle(shape, color):
    body = smooth_profile(SHAPES[shape])
    top = body[-1][1]
    (tint, density) = GLASS[color]
    dark = density >= 1
    wide = max(r for r, _ in body)
    parts = []
    if dark:
        # Verre sombre et plein : presque opaque, tout se joue dans les reflets.
        g = material("verre", tint, 0, 0.06, IOR=1.5, Coat_Weight=1.0, Coat_Roughness=0.07)
        noise_bump(g, 0.35, 0.05, detail=2)
    else:
        g = material("verre", tint, 0, 0.05, IOR=1.45, Transmission_Weight=0.35, Coat_Weight=1.0, Coat_Roughness=0.07)
    parts.append(lathe("corps", [(0.001, 0.0), *body, (0.001, top)], g))

    ccol, metal, rough = CAPSULE[color]
    foil = material("capsule", ccol, metal, rough)
    noise_bump(foil, 2.2 if shape != "champagne" else 1.1, 0.10 if shape != "champagne" else 0.55, (1, 1, 0.35))
    low = {"bordeaux": 23.9, "bourgogne": 23.9, "flute": 26.6, "champagne": 20.4}[shape]
    neck = body[-1][0]
    cap = cut(body, low, top - 2.4, 0.045)
    if shape == "champagne":
        # Muselet et bouchon sous la coiffe
        cap += [(neck + .16, top - 2.2), (neck + .32, top - 1.7), (neck + .3, top - .9), (neck + .1, top - .3), (neck + .16, top + .5), (neck + .3, top + 1.4), (neck + .12, top + 2.1), (neck - .5, top + 2.42), (0.001, top + 2.5)]
    else:
        cap += [(neck + .06, top - 2.1), (neck + .2, top - 1.95), (neck + .22, top - .9), (neck + .1, top - .75), (neck + .1, top - .05), (neck + .04, top + .08), (neck - .12, top + .14), (neck * .5, top + .14), (neck * .46, top + .10), (0.001, top + .10)]
    parts.append(lathe("coiffe", cap, foil))
    # Filet doré à la base de la capsule
    gold = material("or", (0.72, 0.43, 0.14), 1, 0.25)
    parts.append(lathe("filet", cut(body, low + .25, low + .5, 0.06), gold))

    paper = material("papier", (0.86, 0.79, 0.66), 0, 0.72, Sheen_Weight=0.2)
    noise_bump(paper, 14, 0.10)
    lo, hi = {"bordeaux": (5.2, 15.2), "bourgogne": (4.4, 12.9), "flute": (4.4, 12.6), "champagne": (4.4, 12.6)}[shape]
    front, half = -math.pi / 2, 1.28
    parts.append(lathe("etiquette", [(wide + 0.03, lo), (wide + 0.03, hi)], paper, arc=(front - half, front + half)))
    for z in (lo + .28, hi - .34):
        parts.append(lathe("lisere", [(wide + 0.036, z), (wide + 0.036, z + .06)], gold, arc=(front - half + .05, front + half - .05)))
    return parts, top + (2.5 if shape == "champagne" else 0.14)


def area(loc, target, size, power, color=(1, 0.86, 0.68), sy=None, reflect=True):
    d = bpy.data.lights.new("l", "AREA")
    d.energy, d.color = power, color
    d.shape, d.size, d.size_y = "RECTANGLE", size, sy or size
    o = bpy.data.objects.new("l", d)
    o.visible_glossy = reflect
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


def box(size, loc, mat, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        b = o.modifiers.new("b", "BEVEL")
        b.width, b.segments = bevel, 3
    o.data.materials.append(mat)
    return o


def shoot(s, name, w, h, alpha=True):
    s.render.film_transparent = alpha
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.filepath = f"{OUT}/{name}.png"
    bpy.ops.render.render(write_still=True)


def stand(shape, color):
    s = reset()
    _, _ = bottle(shape, color)
    # Deux longues boîtes à lumière, deux contre-jours pour détacher la silhouette
    area((-34, -20, 20), (0, 0, 16), 8, 9000, (1, 0.93, 0.84), 40)
    area((36, -6, 18), (0, 0, 16), 5, 5000, (1, 0.72, 0.45), 40)
    area((-26, 30, 18), (0, 0, 16), 14, 8000, (1, 0.80, 0.58), 44)
    area((26, 30, 18), (0, 0, 16), 14, 9000, (1, 0.72, 0.45), 44)
    area((0, -10, 62), (0, 0, 14), 16, 7000)
    area((-14, -80, 34), (0, 0, 12), 30, 17000, (1, 0.90, 0.78), reflect=False)
    camera((0, -100, 16.8), (0, 0, 16.8), ortho=35.2)
    shoot(s, f"stand-{shape}-{color}", 400, 1408)


def end(color):
    """Bouteille couchée, goulot vers soi."""
    s = reset()
    side = 1200 if color in ("bulles", "blanc") else 3500
    shape = {"bulles": "champagne", "blanc": "bourgogne"}.get(color, "bordeaux")
    parts, top = bottle(shape, color)
    r = max(p[0] for p in SHAPES[shape])
    pivot = bpy.data.objects.new("pivot", None)
    bpy.context.collection.objects.link(pivot)
    for o in parts:
        o.parent = pivot
    pivot.rotation_euler = (math.radians(90), 0, 0)
    area((-16, -46, 26), (0, -20, 0), 14, 9000, (1, 0.90, 0.76))
    area((0, -14, 32), (0, -10, 0), 26, 6000, (1, 0.80, 0.55), 5)
    area((0, 24, 26), (0, -4, 0), 40, 9000, (1, 0.74, 0.46), 10)
    area((10, -70, 14), (0, -28, 0), 16, 12000, (1, 0.84, 0.66), reflect=color == "bulles")
    area((26, 12, 4), (0, -6, 0), 3, side, (1, 0.66, 0.4), 30, reflect=side > 2000)
    area((-26, 12, 4), (0, -6, 0), 3, side, (1, 0.72, 0.48), 30, reflect=side > 2000)
    # Le socle reste centré malgré la légère plongée.
    camera((0, -160, 0), (0, 0, 0), ortho=r * 2.05)
    shoot(s, f"end-{color}", 320, 320)


def wood():
    """Chant de clayette en noyer, éclairé par le dessus."""
    s = reset()
    box((90, 4, 4.0), (0, 0, 0), walnut((0.030, 0.012, 0.005), (0.24, 0.105, 0.042)), bevel=0.35)
    area((-6, -16, 26), (0, 0, 0), 80, 30000, sy=8)
    area((0, -60, -4), (0, 0, 0), 60, 16000, (1, 0.8, 0.6), 6, reflect=False)
    camera((0, -80, 0), (0, 0, 0), ortho=80)
    shoot(s, "wood", 1600, 80, alpha=False)


def back():
    """Fond de la cave : lames de noyer sombres et rampe de lumière en haut."""
    s = reset()
    s.world.node_tree.nodes["Background"].inputs[1].default_value = 0.10
    m = walnut((0.012, 0.005, 0.003), (0.055, 0.024, 0.011), (1, 1, 0.05), 0.4)
    for i in range(-5, 6):
        box((9.8, 2, 260), (i * 10, 0, (i * 37) % 50), m, bevel=0.3)
    area((0, -9, 58), (0, 2, 20), 90, 34000, (1, 0.74, 0.44), 2)
    area((0, -120, 0), (0, 0, 0), 90, 32000, (1, 0.78, 0.55), reflect=False)
    camera((0, -100, 0), (0, 0, 0), ortho=112)
    shoot(s, "back", 800, 1120, alpha=False)


def stone(light, dark):
    m = material("pierre", light, 0, 0.9)
    t = m.node_tree
    co = t.nodes.new("ShaderNodeTexCoord")
    n = t.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = 0.16
    n.inputs["Detail"].default_value = 12
    n.inputs["Roughness"].default_value = 0.68
    info = t.nodes.new("ShaderNodeObjectInfo")
    add = t.nodes.new("ShaderNodeMath")
    add.operation = "MULTIPLY_ADD"
    add.inputs[1].default_value = 0.22
    ramp = t.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[0].color = 0.40, (*dark, 1)
    ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = 0.85, (*light, 1)
    bp = t.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.9
    bp.inputs["Distance"].default_value = 1.1
    L = t.links.new
    L(co.outputs["Object"], n.inputs[0])
    L(info.outputs["Random"], add.inputs[0])
    L(n.outputs[0], add.inputs[2])
    L(add.outputs[0], ramp.inputs[0])
    L(ramp.outputs[0], t.nodes["Principled BSDF"].inputs["Base Color"])
    L(n.outputs[0], bp.inputs["Height"])
    L(bp.outputs[0], t.nodes["Principled BSDF"].inputs["Normal"])
    return m


def wall(kind):
    """Mur en pierre de taille d'une cave, avec une nappe de lumière chaude."""
    import random
    rnd = random.Random(4)
    s = reset()
    s.world.node_tree.nodes["Background"].inputs[1].default_value = 0.05
    m = stone((0.20, 0.135, 0.085), (0.06, 0.038, 0.024))
    w, h = (300, 190) if kind == "large" else (110, 190)
    z = -h / 2 - 10
    while z < h / 2 + 10:
        course = rnd.uniform(12, 17)
        x = -w / 2 - rnd.uniform(5, 30)
        while x < w / 2 + 20:
            length = rnd.uniform(20, 42)
            o = box((length - .7, 10, course - .7), (x + length / 2, rnd.uniform(-.7, .7), z + course / 2), m, bevel=1.1)
            o.rotation_euler = (rnd.uniform(-.02, .02), 0, rnd.uniform(-.015, .015))
            x += length
        z += course
    box((w * 1.5, 2, h * 1.5), (0, 4, 0), material("joint", (0.03, 0.02, 0.013), 0, 1))
    xs = (-95, 95) if kind == "large" else (0,)
    for x in xs:
        area((x, -26, h / 2 + 12), (x, 6, 0), 26, 90000, (1, 0.66, 0.34), 8)
    camera((0, -400, 0), (0, 0, 0), ortho=max(w, h))
    shoot(s, f"wall-{kind}", 1600 if kind == "large" else 900, 1013 if kind == "large" else 1555, alpha=False)


for name in NAMES:
    kind, *rest = name.split("-")
    {"stand": stand, "end": end, "wood": wood, "back": back, "wall": wall}[kind](*rest)
