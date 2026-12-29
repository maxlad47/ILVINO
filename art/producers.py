"""Construit src/data/producers.json depuis la base libre Open Food Facts (licence ODbL).

curl -s https://openfoodfacts-ds.s3.eu-west-3.amazonaws.com/en.openfoodfacts.org.products.csv.gz \
  | zcat | awk -F'\t' 'BEGIN{OFS="\t"} tolower($23) ~ /en:wines/ {print $11,$19}' > vins.tsv
python3 art/producers.py vins.tsv
"""
import collections, difflib, html, json, re, sys, unicodedata

def norm(s):
    s = re.sub("[\u0300-\u036f]", "", unicodedata.normalize("NFD", s)).lower()
    return re.sub("[^a-z0-9]+", " ", re.sub(r"\bst\b", "saint", s)).strip()

here = open("src/data/appellations.ts").read() + open("src/data/more.ts").read()
places = {norm(m) for m in re.findall(r"[\"\s,]([^\":,|]+):[rbsem]+", here)} | {norm(m) for m in re.findall(r"[\"|]([^\"|:]+)[\"|]", here)}
# Enseignes, mentions et mots courants : jamais un producteur.
SHOPS = """u|u bio|u saveurs|marque repere|expert club|carrefour|club des sommeliers|coop|sainsbury s|aldi|conad|delhaize|tesco|sans marque|reflets de france|auchan|lidl|selex|casino|belle france|cora|marks spencer|spar|intermarche|kirkland|kirkland signature|penny|despar|monoprix|eroski|leclerc|e leclerc|super u|systeme u|migros|denner|edeka|rewe|kaufland|netto|dia|mercadona|asda|morrisons|waitrose|trader joe s|albert heijn|jumbo|colruyt|boni|franprix|leader price|picard|biocoop|naturalia|alnatura|alnatura gmbh|dm|metro|costco|continente|pingo doce|esselunga|house by sainsbury s|no brand|unbranded|inconnu|divers|ab|agriculture biologique|nature bio|bio|vin|vins|vin rouge|vin blanc|vin rose|medoc|igp|aop|aoc|doc|docg|top budget|eco|la selection|selection|france|italia|italy|spain|germany|md|kafer|crf|consorzio|cantina|cantine|bodega|bodegas|weingut|winery|vinicola|pomona|transgourmet|grand vin|chateau|domaine|the wine society|m s|m s food|maxidi|taste the difference|tesco finest|finest|sainsburys|extra|simpl|cosne|migros bio|coop naturaplan|naturaplan|fair trade|max havelaar|demeter|nicolas|lavinia|vivino|picnic|zeeman|action|gall gall|hema|systembolaget|gifi""".split("|")
GENERIC = set("vin vins wine rouge blanc rose brut sec demi doux moelleux bio reserve cuvee prestige tradition grand grande vieilles vignes cru classe premier aop aoc igp merlot cabernet sauvignon franc syrah shiraz grenache cinsault carignan chardonnay pinot noir gris grigio nero riesling gewurztraminer sylvaner muscat malbec tempranillo sangiovese viognier chenin gamay mourvedre semillon colombard primitivo montepulciano trebbiano garnacha zinfandel verdejo albarino vermentino rosso bianco rosato tinto blanco rosado red white dry extra reserva crianza gran riserva spumante frizzante nouveau primeur medium sweet organic special selection millesime de du des la le les l d et en di del della a the of and s superieur villages cotes cote coteaux pays vino vinho cl bouteille magnum avola amarone barbera nebbiolo aglianico pecorino grillo passerina".split())

flat = collections.defaultdict(list)
for p in places:
    if len(p) > 5: flat[p.replace(" ", "")[:2]].append(p.replace(" ", ""))

def near_place(k):
    """Nom d'appellation mal orthographié : « Côte de Provence », « Bordeau »."""
    return any(abs(len(p) - len(k)) < 3 and difflib.SequenceMatcher(None, p, k).ratio() > 0.9 for p in flat[k[:2]])

seen = collections.defaultdict(collections.Counter)
HOUSE = r"(?:Ch[âaä]teau|Domaine|Clos|Mas|Cave|Caves|Vignobles?|Champagne|Maison|Abbaye|Prieur[ée]|Bastide|Cellier|Celliers|Vignerons|Tenuta|Cantina|Cantine|Bodegas?|Weingut|Quinta|Castello|Fattoria|Poderi?|Villa)"
STOP = r"(?=\s*(?:[-,;:(/|\"]|\d|$|\b(?:rouge|blanc|ros[ée]|brut|bio|aoc|aop|igp|doc|docg|appellation|vin|cuv[ée]e|cru|grand|sec|merlot|cabernet|syrah|chardonnay|sauvignon|bordeaux|c[ôo]tes?|coteaux|m[ée]doc|haut-m[ée]doc|saint-|corbi[èe]res|minervois|bourgogne|graves|rosso|bianco|75|millésime|r[ée]serve|bergerac|cahors|chinon|pinot)\b))"
for line in open(sys.argv[1], errors="replace"):
    name, _, brands = html.unescape(line.rstrip("\n")).partition("\t")
    found = [b.strip() for b in brands.split(",")]
    found += re.findall(rf"\b({HOUSE}\s+[^\W\d][\w'’ -]{{2,38}}?){STOP}", name + " ", re.I)
    for f in found:
        f = re.sub(r"\s+", " ", f.replace("’", "'").replace("\\", "")).strip(" .-'\"")
        f = re.sub(r"^(?:SARL|SCEA|EARL|SAS|SCA|GAEC|S\.?A\.?|SC)\s+|\s+(?:SARL|SCEA|EARL|SAS|S\.?A\.?|GmbH|S\.?p\.?A\.?|S\.?r\.?l\.?|Srl)$", "", f, flags=re.I)
        key = norm(f)
        words = key.split()
        if not 5 <= len(key) <= 40 or len(words) > 6 or re.search(r"\d", key) or "http" in key or "www" in key or key in SHOPS or key in places: continue
        core = [w for w in words if w not in GENERIC and w not in {"chateau", "domaine", "clos", "mas", "cave", "caves", "vignoble", "vignobles", "champagne", "maison", "abbaye", "prieure", "bastide", "cellier", "celliers", "vignerons", "tenuta", "cantina", "cantine", "bodega", "bodegas", "weingut", "quinta", "castello", "villa"}]
        if not core or max(map(len, core)) < 4 or " ".join(core) in places: continue
        if set(words) <= GENERIC | {"france", "produit", "italia", "espana", "appellation"} or near_place(key.replace(" ", "")): continue
        seen[key][f] += 1

def pretty(options):
    # L'écriture la plus fréquente, avec accents et sans tout-majuscules si possible.
    best = max(options, key=lambda o: (options[o] + (1.5 if o != o.upper() and o != o.lower() else 0) + 0.5 * sum(ord(c) > 127 for c in o)))
    if best in (best.upper(), best.lower()):
        small = {"de", "du", "des", "la", "le", "les", "et", "en", "di", "del", "della"}
        best = " ".join(w if i and w in small else re.sub(r"(^|[-'])(\w)", lambda m: m[1] + m[2].upper(), w) for i, w in enumerate(best.lower().split()))
    small = {"de", "du", "des", "la", "le", "les", "et", "en", "di", "del", "della", "da", "do", "y", "e", "am", "van", "von"}
    best = " ".join(w if (i and w in small) or not w.islower() else w[0].upper() + w[1:] for i, w in enumerate(best.split()))
    return re.sub(r"^Chateau\b", "Château", best)

out = sorted({pretty(v) for v in seen.values()}, key=norm)
json.dump(out, open("src/data/producers.json", "w"), ensure_ascii=False, separators=(",", ":"))
print(len(out), "producteurs")
