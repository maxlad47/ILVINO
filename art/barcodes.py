"""Construit src/data/barcodes.json depuis la base libre Open Food Facts (licence ODbL).

curl -s https://openfoodfacts-ds.s3.eu-west-3.amazonaws.com/en.openfoodfacts.org.products.csv.gz \
  | zcat | awk -F'\t' 'tolower($23) ~ /en:wines/' > vins.tsv
python3 art/barcodes.py vins.tsv

Une ligne par bouteille : « code|appellation|nom|autre nom ». Le millésime n'y est pas : un même code sert plusieurs années.
"""
import difflib, html, json, re, sys, unicodedata

def norm(s):
    s = re.sub("[\u0300-\u036f]", "", unicodedata.normalize("NFD", s)).lower()
    return re.sub("[^a-z0-9]+", " ", re.sub(r"\bst\b", "saint", s)).strip()

source = open("art/producers.py").read()
SHOPS = set(re.search(r'SHOPS = """(.*?)"""', source, re.S)[1].split("|"))
GENERIC = set(re.search(r'GENERIC = set\("(.*?)"', source, re.S)[1].split())
GENERIC |= set("chateau domaine clos cave appellation origine protegee controlee protege controle produit france italie italia espagne aromatise alcool sans boisson petillant mousseux effervescent".split())
here = open("src/data/appellations.ts").read() + open("src/data/more.ts").read()
places = {norm(m): m.strip() for m in re.findall(r"[\"\s,]([^\":,|]+):[rbsem]+", here)}
longest = sorted(places, key=len, reverse=True)
NOISE = re.compile(r"\(.*?\)|\b(19|20)\d\d\b|\b\d+([.,]\d+)?\s*(cl|ml|l|litres?|%|°|vol|d)\b|\b\d+([.,]\d+)?\s*[%°]|\b(a\.?o\.?[cp]|i\.?g\.?p|d\.?o\.?c\.?g?)\b\.?|\bvin (rouge|blanc|ros[ée])( de| d')?|\b(rouge|blanc|ros[ée])$|^vin de (?=ch[âa]teau)", re.I)
SMALL = {"de", "du", "des", "la", "le", "les", "et", "en", "di", "del", "della", "d'", "l'"}

def valid(code):
    c = code.zfill(13)
    return c.isdigit() and len(c) == 13 and (10 - sum(int(d) * (3 if i % 2 else 1) for i, d in enumerate(c[:12])) % 10) % 10 == int(c[12])

def appellation(tags, name):
    slugs = [norm(t.split(":", 1)[-1]) for t in tags.split(",")]
    found = [s for s in slugs if s in places]
    text = f" {norm(name)} "
    found += [p for p in longest if len(p) > 4 and f" {p} " in text]
    return places[max(found, key=len)] if found else ""

def near_place(key):
    """« Bordeau supérieur », « château neuf du pape » : une appellation mal écrite, pas un nom."""
    k = key.replace(" ", "")
    return any(abs(len(p) - len(k)) < 3 and difflib.SequenceMatcher(None, p, k).ratio() > 0.9 for p in FLAT.get(k[:2], []))

FLAT = {}
for p in places: FLAT.setdefault(p.replace(" ", "")[:2], []).append(p.replace(" ", ""))

def tidy(s, place):
    s = re.sub(r"\s+", " ", NOISE.sub(" ", html.unescape(s).replace("’", "'").replace("|", " "))).strip(" .,;:-'\"/")
    s = re.sub(r"^(vin|vino|champagne)\s+(?=\S)", "", s, flags=re.I)
    key = norm(s)
    if len(key.split()) > 6 or re.search(r"\b(ans|age|vieilli|bouteille|bib|medaille|cepages?)\b", key) or near_place(key): return ""
    if place and norm(place) != key: key = " ".join(f" {key} ".replace(f" {norm(place)} ", " ").split())
    if key in SHOPS or not [w for w in key.split() if len(w) > 2 and w not in GENERIC and not w.isdigit()] or key in places or not 4 <= len(s) <= 60: return ""
    if s in (s.upper(), s.lower()):
        s = " ".join(w if i and w in SMALL else re.sub(r"(^|[-'])(\w)", lambda m: m[1] + m[2].upper(), w) for i, w in enumerate(s.lower().split()))
    return re.sub(r"\bchateau\b", "Château", s, flags=re.I)

out = []
for line in open(sys.argv[1], errors="replace"):
    c = line.rstrip("\n").split("\t")
    if len(c) < 23 or not valid(c[0]): continue
    code = c[0].lstrip("0")
    # 2x : codes internes des magasins, réutilisés d'une enseigne à l'autre.
    if len(code) < 8 or (len(code) == 13 and code[0] == "2"): continue
    place = appellation(c[22], html.unescape(c[10]))
    names = []
    for s in [c[10], *c[18].split(",")]:
        t = tidy(s, place)
        if t and norm(t) not in map(norm, names): names.append(t)
    if place or names: out.append("|".join([code, place, *names[:3]]))
json.dump(sorted(out), open("src/data/barcodes.json", "w"), ensure_ascii=False, separators=(",", ":"))
print(len(out), "bouteilles")
