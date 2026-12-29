"""Dessine la carte des vignobles : python3 art/map.py departements.geojson > src/data/map.json

Contours : Admin Express (IGN), Licence ouverte, version simplifiée de github.com/gregoiredavid/france-geojson.
Vignobles : tracés à la main autour de leurs villages (longitude, latitude, rayon en km). Simplifiés, sans valeur légale.
Demande shapely.
"""
import json
import math
import sys

from shapely.geometry import LineString, Point, Polygon, box, shape
from shapely import transform
from shapely.ops import unary_union

# Lambert 93, en kilomètres.
E, A = 0.0818191910428158, 6378.137
R = math.radians


def _iso(phi):
    return math.log(math.tan(math.pi / 4 + phi / 2) * ((1 - E * math.sin(phi)) / (1 + E * math.sin(phi))) ** (E / 2))


def _gn(phi):
    return A / math.sqrt(1 - (E * math.sin(phi)) ** 2)


_p1, _p2, _p0, _l0 = R(44), R(49), R(46.5), R(3)
_n = math.log(_gn(_p2) * math.cos(_p2) / (_gn(_p1) * math.cos(_p1))) / (_iso(_p1) - _iso(_p2))
_c = _gn(_p1) * math.cos(_p1) / _n * math.exp(_n * _iso(_p1))
_y0 = _c * math.exp(-_n * _iso(_p0))
X0, Y0 = 85, 7130


def xy(lon, lat):
    r = _c * math.exp(-_n * _iso(R(lat)))
    t = _n * (R(lon) - _l0)
    return 700 + r * math.sin(t) - X0, Y0 - (6600 + _y0 - r * math.cos(t))


def pts(text):
    out = []
    for p in text.split():
        v = [float(n) for n in p.split(",")]
        out.append((*xy(v[0], v[1]), v[2]))
    return out


# « nom | couleurs, la dominante d'abord | village village… ». r rouge, b blanc, s rosé, e bulles, m moelleux.
# Une majuscule signale une deuxième couleur qui compte vraiment : la zone est rayée.
ZONES = {
    "Alsace": ["Route des vins|besrm|7.49,48.62,4 7.47,48.46,4 7.41,48.32,5 7.31,48.18,5 7.28,48.06,5 7.21,47.90,4 7.12,47.81,3"],
    "Beaujolais": ["Les dix crus|r|4.72,46.24,4 4.69,46.17,5 4.66,46.09,6", "Beaujolais|rbs|4.63,45.98,7 4.60,45.85,9"],
    "Bordeaux": [
        "Médoc|r|-1.02,45.40,4 -0.82,45.27,6 -0.76,45.18,6 -0.70,45.04,6 -0.66,44.93,4",
        "Saint-Émilion et Pomerol|r|-0.28,44.92,5 -0.16,44.91,8 0.00,44.88,6",
        "Graves|rB|-0.61,44.77,6 -0.45,44.66,6 -0.30,44.56,4",
        "Sauternes|m|-0.36,44.55,5",
        "Entre-deux-Mers|bR|-0.35,44.80,7 -0.18,44.72,10 -0.02,44.70,8",
        "Blaye et Bourg|rb|-0.62,45.16,9 -0.50,45.06,8",
    ],
    "Bourgogne": [
        "Chablis|bres|3.80,47.82,9 3.68,47.72,6",
        "Côte de Nuits|r|5.00,47.29,4 4.95,47.20,4 4.93,47.12,4",
        "Côte de Beaune|bR|4.86,47.06,5 4.79,46.98,5 4.69,46.91,5",
        "Côte chalonnaise|rBe|4.73,46.86,5 4.72,46.78,5 4.67,46.67,5",
        "Mâconnais|br|4.86,46.55,7 4.80,46.42,8 4.75,46.31,7",
    ],
    "Champagne": [
        "Montagne de Reims|es|3.88,49.22,6 4.06,49.15,8",
        "Côte des Blancs|e|4.00,49.00,5 3.98,48.88,5 3.72,48.72,5",
        "Vallée de la Marne|es|3.96,49.07,4 3.66,49.07,5 3.38,49.04,5",
        "Côte des Bar|esr|4.36,48.05,11 4.66,48.21,10",
    ],
    "Corse": [
        "Patrimonio|rBs|9.35,42.69,5",
        "Cap Corse|mb|9.41,42.93,6",
        "Calvi|sRb|8.83,42.54,6 8.98,42.56,6",
        "Ajaccio|rSb|8.78,41.99,9 8.84,41.90,6",
        "Sartène et Figari|rSb|8.93,41.66,6 9.10,41.50,6 9.26,41.60,6",
        "Côte orientale|sRb|9.46,42.42,5 9.47,42.14,8 9.38,41.95,5",
    ],
    "Jura": ["Côtes du Jura|bResm|5.77,46.90,5 5.64,46.75,6 5.53,46.66,5 5.38,46.47,4"],
    "Languedoc": [
        "Pic Saint-Loup|rs|3.85,43.80,8",
        "Terrasses du Larzac|r|3.52,43.72,8 3.40,43.70,6",
        "Picpoul de Pinet|b|3.56,43.42,6",
        "Faugères et Saint-Chinian|rsb|3.19,43.56,7 2.94,43.43,8",
        "Minervois|rbs|2.80,43.32,8 2.55,43.31,10",
        "Corbières et Fitou|rbs|2.60,43.13,11 2.80,43.05,13 2.93,42.90,7",
        "La Clape|rB|3.13,43.16,6",
        "Limoux|eBr|2.22,43.05,10",
        "Frontignan|m|3.75,43.46,4",
        "Cabardès|rs|2.29,43.29,7",
        "Languedoc|rbs|3.25,43.42,7 3.50,43.54,7 3.95,43.68,8 4.10,43.78,7",
    ],
    "Loire": [
        "Muscadet|b|-1.60,47.08,9 -1.35,47.12,15 -1.15,47.25,8",
        "Anjou|rSbm|-0.75,47.33,10 -0.50,47.33,13 -0.30,47.24,9",
        "Coteaux du Layon|m|-0.70,47.36,5 -0.52,47.25,5 -0.42,47.18,4",
        "Saumur|rBe|-0.10,47.24,9 -0.05,47.13,7",
        "Chinon et Bourgueil|rs|0.15,47.28,6 0.30,47.17,8",
        "Vouvray|bEm|0.80,47.41,6",
        "Touraine|bRse|1.00,47.36,7 1.30,47.28,10 1.48,47.48,8",
        "Sancerre et Pouilly|brs|2.84,47.34,7 2.97,47.28,5",
        "Quincy et Reuilly|brs|2.50,47.22,5 2.14,47.12,5 2.04,47.08,5",
        "Jasnières|br|0.58,47.74,6",
        "Fiefs vendéens|sRb|-1.62,46.55,5 -1.15,46.48,7",
        "Saint-Pourçain|rBs|3.28,46.31,7",
        "Auvergne|rsb|3.12,45.88,5 3.18,45.68,7",
        "Roanne et Forez|rs|3.92,46.03,5 4.00,45.66,5",
    ],
    "Provence": [
        "Côtes de Provence|srb|6.14,43.20,8 6.30,43.37,10 6.50,43.48,10 6.72,43.42,6",
        "Saint-Tropez|srb|6.52,43.22,6 6.63,43.23,5",
        "Bandol|rSb|5.77,43.17,6",
        "Cassis|bsr|5.54,43.22,4",
        "Coteaux d'Aix|sRb|5.15,43.56,9 5.45,43.60,12",
        "Coteaux varois|sRb|5.95,43.40,8 6.08,43.46,9",
        "Les Baux|rSb|4.80,43.74,8",
        "Bellet|rbs|7.22,43.75,4",
        "Pierrevert|srb|5.76,43.81,6",
    ],
    "Rhône": [
        "Côte-Rôtie et Condrieu|rB|4.82,45.50,4 4.76,45.44,4",
        "Hermitage et Saint-Joseph|rb|4.79,45.27,5 4.86,45.08,8 4.85,44.95,5",
        "Clairette de Die|e|5.18,44.70,5 5.38,44.74,6",
        "Châteauneuf-du-Pape|rb|4.83,44.06,7",
        "Tavel|sr|4.70,44.01,5",
        "Gigondas et Vacqueyras|rs|5.00,44.16,6",
        "Côtes du Rhône|rbs|4.88,44.40,9 4.98,44.28,11 4.72,44.20,11 4.60,44.05,7",
        "Ventoux|rSb|5.18,44.10,8 5.32,43.95,7",
        "Luberon|rSb|5.20,43.80,6 5.50,43.73,7",
        "Costières de Nîmes|rSb|4.32,43.72,8 4.48,43.80,8",
        "Ardèche|rbs|4.42,44.42,9",
    ],
    "Roussillon": [
        "Côtes du Roussillon|rbs|2.75,42.60,10 2.90,42.64,8",
        "Maury et Rivesaltes|mr|2.58,42.81,7 2.85,42.78,7",
        "Banyuls et Collioure|mR|3.09,42.50,6",
    ],
    "Savoie": [
        "Combe de Savoie|br|5.95,45.52,5 6.06,45.51,4 6.18,45.58,4",
        "Seyssel et Jongieux|be|5.81,45.73,5 5.83,45.95,4",
        "Rives du Léman|b|6.30,46.32,4 6.47,46.36,3",
        "Bugey|eBr|5.47,46.07,6 5.50,45.82,5 5.68,45.77,4",
    ],
    "Sud-Ouest": [
        "Bergerac|rBs|0.18,44.80,8 0.48,44.86,13",
        "Monbazillac|m|0.49,44.79,5",
        "Cahors|r|1.08,44.49,6 1.30,44.48,8 1.44,44.45,6",
        "Gaillac|rBsem|1.88,43.92,12 2.05,43.95,8",
        "Fronton|rs|1.38,43.84,8",
        "Buzet et Marmande|rsb|0.15,44.52,7 0.28,44.25,8",
        "Madiran|rm|-0.05,43.55,9",
        "Jurançon|mB|-0.45,43.27,8",
        "Irouléguy|rsb|-1.30,43.17,6",
        "Gascogne|brs|-0.05,43.84,9 0.25,43.85,13",
        "Marcillac|rs|2.45,44.47,6",
    ],
}

# Étiquettes de la carte de France : longitude, latitude, alignement.
LABELS = {
    "Alsace": (6.98, 48.22, "end"), "Beaujolais": (4.92, 46.28, "start"), "Bordeaux": (-1.25, 44.85, "end"),
    "Bourgogne": (4.45, 46.85, "end"), "Champagne": (3.95, 49.42, "middle"), "Corse": (8.50, 42.18, "end"),
    "Jura": (5.95, 46.74, "start"), "Languedoc": (3.35, 42.97, "start"), "Loire": (0.15, 47.97, "middle"),
    "Provence": (6.50, 44.08, "middle"), "Rhône": (4.55, 44.78, "end"), "Roussillon": (3.28, 42.54, "start"),
    "Savoie": (6.32, 45.60, "start"), "Sud-Ouest": (0.88, 43.22, "middle"),
}

RIVERS = [
    # Loire, Seine, Marne, Garonne et Gironde, Dordogne, Rhône, Saône, Rhin
    "4.03,45.0 4.1,45.6 4.07,46.04 3.75,46.5 3.16,46.99 2.86,47.33 2.63,47.69 1.9,47.9 1.33,47.59 0.69,47.4 -0.08,47.26 -0.55,47.4 -1.15,47.36 -1.55,47.21 -2.2,47.28",
    "4.7,47.5 4.37,48.11 4.07,48.3 3.5,48.5 2.95,48.38 2.6,48.55 2.35,48.86 1.9,48.95 1.5,49.1 1.1,49.44 0.5,49.48 0.1,49.43",
    "5.3,47.85 5.14,48.1 4.95,48.64 4.36,48.95 3.96,49.05 3.4,49.05 2.88,48.96 2.41,48.82",
    "0.7,42.85 0.72,43.11 1.44,43.6 1.1,44.02 0.62,44.2 0.16,44.5 -0.25,44.55 -0.55,44.84 -0.6,45.03 -0.75,45.25 -1.05,45.55",
    "2.6,45.5 1.95,44.92 1.2,44.85 0.48,44.85 -0.05,44.85 -0.24,44.91 -0.6,45.03",
    "6.15,46.2 5.83,45.95 5.7,45.68 5.3,45.8 4.84,45.75 4.77,45.46 4.84,45.07 4.89,44.93 4.75,44.55 4.65,44.25 4.81,43.95 4.63,43.67 4.8,43.35",
    "6.0,47.9 5.6,47.45 5.1,47.1 4.86,46.78 4.83,46.31 4.72,45.98 4.84,45.75",
    "7.59,47.57 7.55,47.9 7.58,48.1 7.8,48.55 8.15,48.95",
]


def wobble(x, y):
    """Ondulation régulière du terrain : casse la géométrie des tracés sans hasard."""
    a = math.sin(x * 0.55 + 1.3 * math.sin(y * 0.31)) + 0.6 * math.sin(y * 0.83 + x * 0.27 + 2)
    b = math.cos(y * 0.52 + 1.1 * math.sin(x * 0.37)) + 0.6 * math.sin(x * 0.91 - y * 0.23 + 5)
    return a, b


def zone(text):
    p = pts(text)
    circles = [Point(x, y).buffer(r) for x, y, r in p]
    parts = [unary_union([a, b]).convex_hull for a, b in zip(circles, circles[1:])] or circles
    g = unary_union(parts).buffer(3).buffer(-5).buffer(2)
    k = 0.17 * min(r for *_, r in p)
    out = []
    for poly in getattr(g, "geoms", [g]):
        ring = poly.exterior.segmentize(0.8)
        out.append(Polygon([(x + k * wobble(x, y)[0], y + k * wobble(x, y)[1]) for x, y in ring.coords]).buffer(0))
    return unary_union(out).buffer(0.5).buffer(-0.5)


def path(geom, tol, digits=1):
    polys = getattr(geom.simplify(tol), "geoms", [geom.simplify(tol)])
    f = lambda v: f"{v:.{digits}f}".rstrip("0").rstrip(".")
    ring = lambda r: "M" + "L".join(f"{f(x)} {f(y)}" for x, y in list(r.coords)[:-1]) + "Z"
    return "".join(ring(p.exterior) for p in polys if p.area > 1)


def curve(text):
    """Courbe douce entre les points."""
    p = [xy(*map(float, q.split(","))) for q in text.split()]
    d = f"M{p[0][0]:.1f} {p[0][1]:.1f}"
    for i in range(len(p) - 1):
        a, b, c, e = p[max(0, i - 1)], p[i], p[i + 1], p[min(len(p) - 1, i + 2)]
        d += "C" + " ".join(f"{v:.1f}" for v in (b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, *c))
    return d


def view(geom):
    """Cadre d'une région, un peu plus large que haut, avec de l'air pour les noms."""
    x0, y0, x1, y1 = geom.bounds
    w = max((x1 - x0) * 1.45, (y1 - y0) * 1.2 * 1.1, 105)
    h = w / 1.1
    return [round((x0 + x1 - w) / 2, 1), round((y0 + y1 - h) / 2, 1), round(w, 1), round(h, 1)]


# Noms posés à la main, dans les unités de la carte, là où le calcul hésite. Le reste s'organise autour.
FIXED = {
    "Saint-Émilion et Pomerol": (408, 685.8, "end"),
    "Entre-deux-Mers": (377, 737, "middle"),
    "Faugères et Saint-Chinian": (623.2, 851.2, "end"),
}


def place(zones, cities, v, scale):
    """Pose les noms sans chevauchement ; s'il faut s'éloigner, un trait relie le nom à sa zone."""
    size = v[2] * scale
    frame = box(v[0], v[1], v[0] + v[2], v[1] + v[3]).buffer(-size * 0.5)
    taken, lines = [Point(c["at"]).buffer(size * 0.3) for c in cities], []

    def fit(name, g, size, far):
        c, w = g.representative_point(), len(name) * size * 0.56
        best = None
        for step in range(far):
            for k in range(16):
                a = k * math.pi / 8
                dx, dy = math.cos(a), math.sin(a)
                ray = LineString([(c.x, c.y), (c.x + dx * 400, c.y + dy * 400)]).intersection(g)
                reach = max(math.hypot(x - c.x, y - c.y) for part in getattr(ray, "geoms", [ray]) for x, y in part.coords)
                d = reach + size * (0.4 + step * 1.1)
                anchor = "start" if dx > 0.35 else "end" if dx < -0.35 else "middle"
                x, y = c.x + dx * d, c.y + dy * (d + size * 0.45)
                left = x - (w if anchor == "end" else w / 2 if anchor == "middle" else 0)
                b = box(left, y - size * 0.62, left + w, y + size * 0.62)
                link = LineString([(c.x + dx * reach * 0.8, c.y + dy * reach * 0.8), (x - dx * size * 0.2, y - (dy * size * 0.6 if anchor == "middle" else 0))])
                if not frame.contains(b) or any(b.intersects(t) for t in taken) or any(b.intersects(o) for o in lines):
                    continue
                if step and any(link.intersects(t) for t in taken + lines):
                    continue
                hidden = sum(b.intersection(o).area for o in GEOMS)
                # Un nom doit rester plus près de sa zone que d'une voisine.
                rival = any(b.distance(o["geom"]) < b.distance(g) + size * 0.6 for o in zones if o["geom"] is not g)
                score = rival * 4 + hidden / b.area * 9 + step * 1.6 + abs(dy) * 0.5
                if best is None or score < best[0]:
                    best = (score, x, y, anchor, b, link if step else None)
        return best

    for z in zones:
        if z["name"] in FIXED:
            x, y, anchor = FIXED[z["name"]]
            w = len(z["name"]) * size * 0.56
            left = x - (w if anchor == "end" else w / 2)
            taken.append(box(left, y - size * 0.62, left + w, y + size * 0.62))
            z["label"] = [x, y, anchor]
    # Les plus petites zones d'abord : elles ont le plus besoin d'être près de leur nom.
    for z in sorted((z for z in zones if "label" not in z), key=lambda z: z["geom"].area):
        best = fit(z["name"], z["geom"], size, 9)
        if best:
            taken.append(best[4])
            z["label"] = [round(best[1], 1), round(best[2], 1), best[3]]
            if best[5]:
                lines.append(best[5])
                z["link"] = [round(n, 1) for p in best[5].coords for n in p]
    for c in cities:
        best = fit(c["name"], Point(c["at"]).buffer(size * 0.15), size * 0.85, 1)
        if best:
            taken.append(best[4])
            c["label"] = [round(best[1], 1), round(best[2], 1), best[3]]
    for z in zones:
        del z["geom"]


# Vignobles serrés le long du fleuve : noms posés à la main, avec un trait si besoin.
LOIRE = {
    "Muscadet": (-1.5, 47.40, "middle"), "Anjou": (-0.62, 47.56, "middle"), "Coteaux du Layon": (-0.75, 46.86, "middle", -0.52, 47.22, -0.66, 46.94),
    "Saumur": (-0.02, 47.62, "middle", -0.06, 47.27, -0.03, 47.55), "Chinon et Bourgueil": (0.72, 46.78, "middle", 0.28, 47.12, 0.42, 46.86),
    "Vouvray": (0.80, 47.53, "middle"), "Touraine": (1.32, 47.05, "middle"), "Quincy et Reuilly": (2.35, 46.90, "middle"),
    "Sancerre et Pouilly": (2.98, 47.56, "end"),
}

CITIES = {
    "Alsace": "Strasbourg 7.75,48.58;Colmar 7.36,48.08;Mulhouse 7.34,47.75", "Beaujolais": "Mâcon 4.83,46.31;Lyon 4.84,45.76;Villefranche 4.73,45.99",
    "Bordeaux": "Bordeaux 0.58,44.84;Libourne 0.24,44.92;Langon 0.25,44.55", "Bourgogne": "Dijon 5.04,47.32;Beaune 4.84,47.02;Mâcon 4.83,46.31;Auxerre 3.57,47.80",
    "Champagne": "Reims 4.03,49.26;Épernay 3.96,49.04;Troyes 4.07,48.30", "Corse": "Bastia 9.45,42.70;Bonifacio 9.16,41.39",
    "Jura": "Lons-le-Saunier 5.55,46.67;Arbois 5.77,46.90;Dole 5.49,47.09", "Languedoc": "Montpellier 3.88,43.61;Béziers 3.22,43.34;Carcassonne 2.35,43.21",
    "Loire": "Nantes 1.55,47.22;Angers 0.55,47.47;Tours 0.69,47.39;Orléans 1.91,47.90", "Provence": "Marseille 5.37,43.30;Nice 7.26,43.70;Toulon 5.93,43.12;Aix 5.45,43.53",
    "Rhône": "Lyon 4.84,45.76;Valence 4.89,44.93;Avignon 4.81,43.95", "Roussillon": "Perpignan 2.90,42.70", "Savoie": "Chambéry 5.92,45.57;Annecy 6.13,45.90;Genève 6.15,46.20",
    "Sud-Ouest": "Toulouse 1.44,43.60;Pau 0.37,43.30;Bayonne 1.47,43.49;Agen 0.62,44.20",
}
WEST = {"Bordeaux", "Libourne", "Langon", "Nantes", "Angers", "Pau", "Bayonne"}  # longitudes ouest


def cities(region):
    out = []
    for c in CITIES[region].split(";"):
        name, at = c.rsplit(" ", 1)
        lon, lat = map(float, at.split(","))
        out.append({"name": name, "at": [round(n, 1) for n in xy(-lon if name in WEST else lon, lat)]})
    return out


deps = [transform(shape(f["geometry"]), lambda c: [xy(*p) for p in c]).buffer(0)
        for f in json.load(open(sys.argv[1]))["features"]]
land = unary_union([d.buffer(0.4) for d in deps]).buffer(-0.4)

NAMES = {"r": "rouge", "b": "blanc", "s": "rose", "e": "bulles", "m": "moelleux"}
regions, GEOMS = {}, []
for region, rows in ZONES.items():
    zones = []
    for row in rows:
        name, colors, text = row.split("|")
        g = zone(text).intersection(land)
        GEOMS.append(g)
        zones.append({"name": name, "colors": [NAMES[c] for c in colors.lower()], **({"also": NAMES[k.lower()] for k in colors if k.isupper()}), "d": path(g, 0.12), "geom": g})
    regions[region] = zones
out = {"view": [0, 0, 1130, 1020], "land": path(land, 0.55), "rivers": [curve(r) for r in RIVERS], "regions": {}}
for region, zones in regions.items():
    # La Loire se regarde le long du fleuve ; ses vignobles d'Auvergne restent sur la carte de France.
    far = [z for z in zones if z["name"] in ("Saint-Pourçain", "Auvergne", "Roanne et Forez")]
    v = view(unary_union([z["geom"] for z in zones if z not in far]))
    size = 0.036
    if region == "Loire":
        x0, y0, x1, y1 = unary_union([z["geom"] for z in zones if z not in far]).bounds
        v, size = [round(x0 - 12, 1), round((y0 + y1) / 2 - 150, 1), round(x1 - x0 + 24, 1), 300], 0.032
    towns = cities(region)
    place([z for z in zones if z not in far], towns, v, size)
    for z in far:
        del z["geom"]
    if region == "Loire":
        for z in zones:
            z.pop("link", None)
            if z["name"] in LOIRE:
                lon, lat, anchor, *link = LOIRE[z["name"]]
                z["label"] = [*(round(n, 1) for n in xy(lon, lat)), anchor]
                if link:
                    z["link"] = [round(n, 1) for p in (link[:2], link[2:]) for n in xy(*p)]
        towns = [t for t in towns if t["name"] != "Angers"]
    lon, lat, anchor = LABELS[region]
    out["regions"][region] = {"view": v, "label": [*(round(n, 1) for n in xy(lon, lat)), anchor], "size": round(v[2] * size, 1), "zones": zones, "cities": towns}
x0, y0, x1, y1 = land.bounds
out["view"] = [round(x0 - 12), round(y0 - 8), round(x1 - x0 + 24), round(y1 - y0 + 16)]
json.dump(out, sys.stdout, ensure_ascii=False, separators=(",", ":"))
missing = [f"{r}: {z['name']}" for r, v in out["regions"].items() for z in v["zones"] if "label" not in z]
print("cadre", out["view"], "sans nom:", missing, file=sys.stderr)
