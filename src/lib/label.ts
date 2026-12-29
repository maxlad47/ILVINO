import { findAppellation, FOREIGN, FRENCH, normalize, type Appellation } from "@/data/appellations"
import { CHATEAUX, HOUSES, MERCHANTS } from "@/data/houses"
import type { Line } from "./ocr"
import { FRANCE, type Color } from "./wine"

/** Ce qui a été compris. Un champ vide n'a pas été trouvé. */
export type Reading = {
  name: string
  producer: string
  vintage: number | null
  color: Color | null
  country: string
  region: string
  appellation: string
  /** Faux si le nom lu mérite un coup d'œil : lettres hésitantes, ou les deux lectures ne sont pas d'accord. */
  sure: boolean
}

export function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }
  return row[b.length]
}

const HOUSE_WORD = "chateau|chateaux|domaine|domaines|clos|mas|maison|cave|caves|cellier|celliers|champagne|abbaye|prieure|vignobles?|vignerons|villa|bastide|tenuta|cantina|cantine|bodegas?|weingut|quinta|castello|fattoria|podere|poderi|finca|vina|adega|herdade|casa"
const HOUSE = new RegExp(`^(la |les |le )?(${HOUSE_WORD})\\b`)
// Adresse, mentions légales, dos de bouteille : elles citent des villages qui ne sont pas l'appellation.
const LEGAL = /mis en|\bmise en\b|bouteille|bottled|imbottigliat|embotellad|\b\d{5}\b|\bf ?\d{4}|\d+ ?(cl|ml|vol|l)\b|\bvol\b|alc\b|sulfit|sulphit|solfit|produ[ci]t|proprietaire|viticulteur|negociant|recoltant|eleveur|\b(tel|www|http|com|fr)\b|agriculture|certifi|contient|contains|enthalt|grossesse|alcool|consommation|consommer|servir|accompagne|\blot\b|recycl|\btri\b/
const COMPANY = /\b(scea|earl|sarl|gaec|sca|sas|sa|scev|ets|gfa|sc)\b/g
const MEDAL = /concours|saveur|elu produit|medaille|medal|\bgold\b|\bsilver\b|decanter|gilbert|gaillard|hachette|\bguide\b|challenge|mundus|citadelles|\bor\b|\bargent\b|bronze|feminalise|vignerons independants|trophy|award|\bprix\b|foire|\b(lyon|macon|paris|bruxelles) (19|20)\d\d/
const SINCE = /depuis|since|fonde|founded|\best(d|ablished)?\b|etabli|\banno\b|dal\b|fondata|desde|seit|gegrundet|maison de|generation|classe|classement|1855/
/** Enseignes, slogans, collerettes : jamais le nom du vin. */
const CHATTER = /recommande|selectionne|decouverte|notre selection|expert club|issu d|environnement|haute valeur|exploitation|biodynami|demeter|biologique|sans (alcool|sulfite|soufre)|alcohol|vendange a la main|\bans de\b|numerotee|signature|depuis|familiale?\b|^vin de |product of|produit d|wine of|limited|edition limitee|saveur de l annee|elu produit|fut de chene|futs de chene|^(aux|avec|cette|ce|ces|un|une|son|sa|ses|il|elle|nos|notre|votre|servir|ideal|accord)\b/
const YEAR_WORD = /millesime|recolte|vintage|vendange|cosecha|annata|harvest|jahrgang|colheita|cuvee/

const RED = /\b(merlot|cabernet|syrah|shiraz|grenache|garnacha|carignan|pinot (noir|nero)|gamay|malbec|cot|mourvedre|tempranillo|sangiovese|nebbiolo|barbera|dolcetto|zinfandel|primitivo|negroamaro|nero d avola|montepulciano|tannat|mondeuse|pinotage|carmenere|cinsault|aglianico|corvina|monastrell|niellucciu|sciaccarellu|braucol|fer servadou|negrette|lagrein|teroldego)\b/
const WHITE = /\b(chardonnay|sauvignon blanc|riesling|gewurztraminer|sylvaner|silvaner|viognier|chenin|semillon|pinot (gris|blanc|grigio|bianco)|vermentino|vermentinu|rolle|marsanne|roussanne|aligote|colombard|melon|savagnin|picpoul|muscat|verdejo|albarino|alvarinho|trebbiano|garganega|gruner|edelzwicker|auxerrois|grillo|fiano|falanghina|greco|pecorino|catarratto|macabeu|petit manseng|gros manseng|jacquere|altesse|ugni blanc)\b/
// Mots qui ne sont jamais, à eux seuls, le nom d'un vin.
const PLAIN = new Set(
  "vin vins wine wein vino vinho de du des la le les l d et en au aux a the of di del della grand grande grands vieilles vignes cru crus classe classes premier 1er bourgeois appellation origine controlee controle protegee protege aoc aop igp indication geographique doc docg do denominazione denominacion origen origine controllata garantita qualificada protetta protegida rouge blanc blancs rose brut sec demi doux extra dry red white rosso bianco rosato tinto blanco rosado reserve reserva riserva crianza cuvee prestige premium excellence zero tradition selection speciale special superieur millesime recolte vendange vendanges tardives bio biologique organic vegan nouveau primeur france italia italy spain espana germany produit product francais french fut futs chene eleve elevage vieilli merlot cabernet sauvignon franc syrah shiraz grenache cinsault carignan chardonnay pinot noir gris riesling gewurztraminer sylvaner muscat gamay malbec mourvedre semillon viognier chenin tempranillo garnacha sangiovese nero sur lie methode traditionnelle ancestrale pays medaille or argent bronze sans sulfites ajoutes bordeaux bourgogne alsace loire rhone provence languedoc sud ouest est nord bouteille mis fondee maison depuis since ab eco cert ecocert ce contient propriete chateau domaine recoltant independant vigneron vignerons independants par by from vol alc cl ml gastronomie paris macon lyon concours general agricole medal gold silver membre fruite gourmand leger puissant sud privada privee ecologico vegan friendly wine selected maitre vigneron superiore classico annata anno de d l un une notre nos votre vous ab bouteilles contents bottles up haut bas fragile manuelle manuelles vallee val".split(" "),
)
// « Domaine Bertrand » s'arrête sur un prénom : le nom de famille est sans doute écrit juste dessous.
const FIRST = new Set(
  "alain albert alexandre andre anne antoine arnaud aurelien benjamin benoit bernard bertrand brice bruno catherine charles christian christophe claude clement cyril damien daniel david denis didier dominique edmond emile emmanuel eric etienne fabien fabrice florent franck francois frederic gabriel georges gerard gilbert gilles guillaume guy henri herve hubert jacques jean jerome joel joseph julien laurent louis luc lucien marc marcel marie martin mathieu matthieu maurice maxime michel nicolas olivier pascal patrice patrick paul philippe pierre raymond remi remy rene robert roger romain sebastien serge simon stephane sylvain thibault thierry thomas vincent xavier yann yves".split(" "),
)
const OPENING = /^(tour|tours|haut|haute|grand|grande|petit|petite|vieux|vieille|saint|sainte|st|ste|belle|beau|bel|croix|puech|roc|rocher|moulin|clos|mont|val|fleur|rose|trois|deux|quatre|font|fontaine|bois|cap|puy|cru|pont|porte|plan|mas|fort)$/
const SMALL = new Set(["de", "du", "des", "la", "le", "les", "et", "en", "au", "aux", "sur", "di", "del", "della", "y", "à"])

/** « CHÂTEAU DES KARANTES » devient « Château des Karantes ». */
export const titled = (s: string) =>
  s
    .toLowerCase()
    .replace(/\bch[aâàäãá]teau(x?)(?!\p{L})/gu, "château$1")
    .split(/\s+/)
    .map((w, i) => (i && SMALL.has(w) ? w : w.replace(/(^|[-'’.])(\p{L})/gu, (m, sep: string, c: string, at: number) => (at === 0 && i > 0 && /^[dl]['’]/.test(w) ? m : sep + c.toUpperCase()))))
    .join(" ")

/** « Phateau », « Chatealy », « Chatearu » : le mot le plus courant d'une étiquette, souvent écrit à la plume. */
const NOT_CASTLE = /^(plateau|chapeau|gateau|chaten|chatelain|chatelet|chatain|bateau|rateau|chanteau|chatenay|chateaux|theatre|chalet)$/
const castle = (s: string) =>
  s.replace(/^\p{L}{5,9}(?=\s|$)/u, (w) => {
    const k = normalize(w)
    return !NOT_CASTLE.test(k) && k !== "chateau" && /[hc].?.?t/.test(k) && distance(k, "chateau") <= 2 ? "Château" : w
  })

const clean = (s: string) =>
  castle(s)
    .replace(/(\p{Ll})(\p{Lu}\p{Ll})/gu, "$1 $2")
    // « Chateaw », « hateau », « Chatear » : le mot le plus courant, souvent mal lu.
    .replace(/^c?h[aâàäãá]t[eé]a[uwrnl]?(?=\s|$)/iu, "Château")
    .replace(/^(vin|red|white)(rouge|blanc|ros[ée]|wine)$/iu, "$1 $2")
    .replace(/[~·•_]/g, "-")
    .replace(/\b(club|cave|cuv[ée]e|r[ée]serve)(des|du)\b/giu, "$1 $2")
    .replace(/^omaine\b/iu, "Domaine")
    // Le lecteur colle parfois les mots : « CHÂTEAUGRIOTTE », « AppellationCollioure ».
    .replace(/^(ch[aâàäã]teau(?!neuf|meillant|roux|briant|thierry|vieux)|domaine|appellation|champagne)(?=\p{L}{3})/iu, "$1 ")
    .replace(/(\p{L})(contr[ôo]l[ée]e|prot[ée]g[ée]e)$/iu, "$1 $2")
    .replace(/\bsaint[ée]milion/iu, "Saint-Émilion")
    .replace(/[^\p{L}\p{N}'’&.\-/ ]+/gu, " ")
    .replace(/\s+/g, " ")
    .replace(/^[-'’. ]+|[-'’ ]+$/g, "")

type Read = Line & { plain: string; words: string[]; legal: boolean; /** Texte entre guillemets, avec eux : souvent la cuvée. */ quoted: string }

/** Hauteur des lettres déduite aussi de la largeur : une ligne courbe ou penchée paraît plus haute qu'elle n'est. */
const weight = (l: Line) => Math.min(l.size, (2.2 * l.w) / Math.max(3, l.text.replace(/ /g, "").length))
const middle = (l: Line) => l.y + l.size / 2
/** Vrai si `b` est écrit juste sous `a`. */
const below = (a: Read, b: Read) =>
  a.pass === b.pass && a !== b && middle(b) > middle(a) + Math.min(a.size, b.size) * 0.4 && b.y - a.y < Math.max(a.size, b.size) * 2.6 && b.x < a.x + a.w && b.x + b.w > a.x

/** Suites de mots d'une ligne, ou à cheval sur la ligne du dessous, sans espaces. */
function* runs(lines: Read[], max: number): Generator<{ text: string; at: number; whole: boolean; plain: boolean }> {
  for (let at = 0; at < lines.length; at++) {
    const { words } = lines[at]
    const under = lines.slice(at + 1, at + 5).find((l) => below(lines[at], l))
    // « Côtes », « du », « Rhône » : un mot par ligne.
    const third = under?.words.length === 1 && lines.find((l) => l !== under && l !== lines[at] && below(under, l))
    const all = [...words, ...(under?.words ?? []), ...(third ? third.words : [])]
    const trivial = all.map((w) => PLAIN.has(w) || /^\d+$/.test(w))
    for (let i = 0; i < words.length; i++) {
      let text = ""
      let plain = true
      for (let j = i; j < Math.min(all.length, i + max); j++) {
        text += all[j]
        plain &&= trivial[j]
        const end = j < words.length ? words.length : all.length
        // Seul sur sa ligne, aux mots courants près : « RULLY 1ER CRU ».
        yield { text, at, plain, whole: trivial.slice(0, i).every(Boolean) && trivial.slice(j + 1, end).every(Boolean) }
      }
    }
  }
}

/** Réunit les morceaux d'une même ligne : « Les » et « Charmes-Godard ». */
function joinRows(lines: Read[], rebuild: (l: Line) => Read): Read[] {
  const left = [...lines].sort((a, b) => a.x - b.x)
  const rows: Read[] = []
  while (left.length) {
    let row = left.shift()!
    for (;;) {
      const i = left.findIndex((o) => {
        const ratio = SMALL.has(row.plain) ? Math.min(2, o.size / row.size) : o.size / row.size
        const gap = o.x - row.x - row.w
        return o.pass === row.pass && ratio > 0.45 && ratio < 2.2 && gap > (SMALL.has(row.plain) ? -2 : -0.7) * Math.min(o.size, row.size) && gap < (SMALL.has(row.words.at(-1) ?? "") ? 2.5 : 0.9) * Math.min(o.size, row.size) && Math.abs(o.y + o.size / 2 - row.y - row.size / 2) < 0.7 * Math.min(o.size, row.size) + 0.1 * Math.max(o.size, row.size) && !/^\d+$/.test(o.plain) && !/^\d+$/.test(row.plain)
      })
      if (i < 0) break
      const [o] = left.splice(i, 1)
      row = rebuild({ ...row, text: `${row.text}${o.x - row.x - row.w < 0.1 * row.size && row.text.length < 4 && !SMALL.has(row.plain) ? "" : " "}${o.text}`, w: o.x + o.w - row.x, y: Math.min(row.y, o.y), size: Math.max(row.size, o.size), confidence: Math.min(row.confidence, o.confidence) })
    }
    rows.push(row)
  }
  return rows.sort((a, b) => a.pass - b.pass || a.y - b.y)
}

export const squash = (s: string) => normalize(s).replace(/ (et|and) /g, " ").replace(/ /g, "")
const slips = (length: number) => (length < 6 ? 0 : length < 9 ? 1 : length < 16 ? 2 : 3)
const letterGap = (a: string, b: string, limit: number) => (Math.abs(a.length - b.length) > limit ? limit + 1 : distance(a, b))

type Place = Appellation & { country: string }
const PLACES = [...FRENCH.map((a) => ({ ...a, country: FRANCE })), ...FOREIGN].map((a) => ({ a: a as Place, key: squash(a.name) }))
/** Départements : souvent dans une adresse, rarement le nom du vin. */
const COUNTY = /^(vaucluse|gard|aude|herault|var|drome|isere|landes|gers|ariege|aveyron|correze|urfe|puydedome|hautemarne|atlantique|bouchesdurhone|alpesmaritimes|alpesdehauteprovence|hautesalpes|agenais|perigord|orleans|estaing)$/
const REGIONAL = /^(bordeaux|bourgogne|alsace|languedoc|corse|savoie|valdeloire|beaujolais|vindalsace|vindecorse|vindesavoie|vindefrance)$/

function findPlace(lines: Read[]): { place: Place; declared: boolean } | undefined {
  let best: { place: Place; rank: number; declared: boolean } | undefined
  const usable = lines.filter((l) => !l.legal)
  const others: { place: Place; key: string; declared: boolean }[] = []
  for (const { text: raw, at, whole, plain } of runs(usable, 7)) {
    // « Vin de Pays duVal de Loire ».
    const text = raw.replace(/^du(?=val|comte|gard)/, "")
    // « Héritage » n'est pas « Hermitage ».
    if (text.length < 4 || text === "heritage") continue
    const line = usable[at]
    const declared = /appellation|controlee|protegee|denomina|indication|\b(aoc|aop|igp|doc|docg|do)\b/.test(line.plain)
    const said = declared || whole
    // Coupé par la courbure de la bouteille : « UTES CÔTES DE BEA ».
    if (whole && !plain && text.length >= 10 && line.words.length < 6 && !PLACES.some((p) => p.key === text) && !/bordeaux|bourgogne|beaujolais|provence|alsace|languedoc|rhone/.test(text)) {
      const cut = PLACES.filter((p) => p.key.length > text.length && p.key.includes(text)).sort((x, y) => x.key.length - y.key.length)[0]
      const rank = text.length + line.size * 20
      if (cut && (!best || rank > best.rank)) best = { place: cut.a, rank, declared: true }
    }
    // Une phrase du dos de la bouteille parle d'arômes et d'accords, pas de l'appellation : « de cassis, myrtilles ».
    const story = line.words.length > 7 || (!said && line.words.length > 2 && /\p{Ll}{3}/u.test(line.text) && !/^\p{Lu}/u.test(line.text))
    for (const { a, key } of PLACES) {
      const foreign = a.country !== FRANCE
      // Un nom court doit être exact, et seul sur sa ligne : « Aude », « Toro », « Asti ».
      if (key.length < 6 && !(said && text === key)) continue
      if (COUNTY.test(key) && !declared && !/\bpays\b/.test(line.plain)) continue
      if (story && key.length < 9) continue
      // « Saint-Émilion » suivi de « Grand Vin » n'est pas un « Grand Cru » ; « Château Chalon » ne se devine pas.
      if (key.endsWith("grandcru") && !/cru$/.test(text)) continue
      const allowed = key === "chateauchalon" ? 0 : !said && (foreign || key.length < 9) ? 0 : key.length < 12 ? 1 : slips(key.length)
      if (Math.abs(text.length - key.length) > allowed) continue
      const d = letterGap(text, key, allowed)
      if (d > allowed) continue
      const rank = key.length - d * 3 + (declared ? 12 : whole ? 4 : 0) - (story ? 8 : 0) - (REGIONAL.test(key) ? 10 : 0) - (foreign && !said ? 4 : 0) + line.size * 20
      if (d <= 1) others.push({ place: a, key, declared: said })
      if (!best || rank > best.rank) best = { place: a, rank, declared: said }
    }
  }
  // « Francs » au-dessus de « Côtes de Bordeaux » : le nom le plus précis l'emporte.
  const base = best && squash(best.place.name)
  const finer = base && others.filter((o) => o.key !== base && o.key.endsWith(base) && o.place.country === best!.place.country).sort((x, y) => y.key.length - x.key.length)[0]
  return finer ? { place: finer.place, declared: finer.declared } : best
}

const YEAR = /(?<![\d.,/-])(19[5-9]\d|20[0-4]\d)(?![\d/]|[.,]\d)/g

function findVintage(lines: Read[], now: number): number | null {
  type Seen = { year: number; rank: number }
  const seen: Seen[] = []
  const add = (year: number, l: Read, bonus: number) => {
    if (year > now || year < 1950) return
    const column = lines.filter((o) => o.pass === l.pass && o !== l && Math.abs(o.x + o.w / 2 - l.x - l.w / 2) < 0.12)
    const context = column.filter((o) => Math.abs(o.y - l.y) < 0.07)
    const near = context.map((o) => o.plain).join(" ")
    // Sur une médaille, l'année touche presque le mot « médaille ».
    const medal = column.some((o) => MEDAL.test(o.plain) && Math.abs(o.y - l.y) < 2.2 * Math.max(o.size, l.size))
      || lines.some((o) => o !== l && /^(or|gol?d?|argent|silver|bronze)$/.test(o.plain) && Math.abs(o.x - l.x) < 0.12 && Math.abs(o.y - l.y) < 0.1)
    if (SINCE.test(l.plain) || (year < 1990 && SINCE.test(near))) return
    if (MEDAL.test(l.plain) && !YEAR_WORD.test(l.plain)) return
    seen.push({
      year,
      rank: bonus + l.confidence / 10 + Math.min(l.size, 0.08) * 60 + (YEAR_WORD.test(l.plain) || YEAR_WORD.test(near) ? 4 : 0) - (medal ? 12 : 0) - (year < 1990 ? 5 : 0) - (l.words.length > 5 ? 4 : 0) - (l.legal ? 3 : 0),
    })
  }
  for (const l of lines) {
    // « 2O15 », « 20l5 » : lettres prises pour des chiffres, seulement si la ligne n'est que ça.
    const alone = l.text.replace(/[\s.\-'’]/g, "")
    const fixed = alone.length === 4 && /\d.*\d/.test(alone) ? alone.replace(/[oOQD]/g, "0").replace(/[lIi|]/g, "1").replace(/[sS]/g, "5").replace(/B/g, "8") : ""
    if (/^(19[5-9]\d|20[0-4]\d)$/.test(fixed)) add(Number(fixed), l, 6)
    else for (const m of l.text.matchAll(YEAR)) add(Number(m[1]), l, 2)
    // Année coupée par un dessin : « 20 » à gauche, « 15 » à droite.
    if (/^(19|20)$/.test(alone))
      for (const r of lines)
        if (r.pass === l.pass && /^\d\d$/.test(r.text.trim()) && r.x > l.x && Math.abs(r.y - l.y) < l.size * 0.8 && r.size / l.size > 0.6 && r.size / l.size < 1.6) add(Number(alone + r.text.trim()), l, 3)
  }
  const total = new Map<number, number>()
  for (const s of seen) total.set(s.year, Math.max(total.get(s.year) ?? -9, s.rank) + (total.has(s.year) ? 1.5 : 0))
  const [first] = [...total].sort((a, b) => b[1] - a[1] || b[0] - a[0])
  // Une fausse année fausserait l'apogée : mieux vaut rien.
  return first && first[1] >= 7 ? first[0] : null
}

type Known = { name: string; key: string; core: string }
const known = (names: string[]): Known[] => names.filter((n) => normalize(n).split(" ").some((w) => !PLAIN.has(w) && w.length > 1)).map((name) => ({ name, key: squash(name), core: squash(normalize(name).replace(new RegExp(`^(${HOUSE_WORD}) (de |du |des |d )?`), "")) }))
let ready: { from: string[]; list: Known[] } | undefined
const knownProducers = (names: string[]) => (ready?.from === names ? ready : (ready = { from: names, list: known(names) })).list
const CHAMPAGNES = known(HOUSES.map((h) => h.name))
const TRADERS = known(MERCHANTS.map((h) => h.name))
const ESTATES = CHATEAUX.map((c) => ({ ...c, key: squash(c.name), short: squash(c.key) }))

/** Nom connu écrit sur l'étiquette. Le plus long l'emporte, puis le mieux lu. */
function findKnown<T extends { key: string }>(lines: Read[], list: T[], allowed: (key: string, whole: boolean, confidence: number) => number, max = 2): { item: T; line: Read; rank: number } | undefined {
  let best: { item: T; line: Read; rank: number } | undefined
  const byLength = new Map<number, T[]>()
  for (const item of list) byLength.set(item.key.length, [...(byLength.get(item.key.length) ?? []), item])
  for (const { text, at, whole, plain } of runs(lines, 6)) {
    if (plain) continue
    for (let n = text.length - max; n <= text.length + max; n++)
      for (const item of byLength.get(n) ?? []) {
        const limit = allowed(item.key, whole, lines[at].confidence)
        if (limit < Math.abs(n - text.length)) continue
        const d = letterGap(text, item.key, limit)
        if (d > limit) continue
        const rank = Math.min(item.key.length, 14) - d * 3 + Math.min(lines[at].size, 0.1) * 80 + (whole ? 3 : 0) - (lines[at].legal ? 3 : 0)
        if (!best || rank > best.rank) best = { item, line: lines[at], rank }
      }
  }
  return best
}

const blockedName = (l: Read) => l.legal || HOUSE.test(l.plain) || CHATTER.test(l.plain) || l.words.every((w) => PLAIN.has(w) || /^\d+$/.test(w))

type House = { text: string; rank: number; size: number; confidence: number; weak: boolean }

/** Une ligne et celles qui la prolongent juste dessous : « CHÂTEAU » puis « PECH-LATT ». */
function houseNames(lines: Read[], place?: Place): House[] {
  const found: House[] = []
  const placeKey = place ? squash(place.name) : ""
  const isPlace = (t: string) => placeKey !== "" && letterGap(squash(t), placeKey, 2) <= Math.min(2, slips(placeKey.length))
  const blocked = (l: Read) => l.legal || isPlace(l.plain) || /^(appellation|grand vin|cru |a |\d)/.test(l.plain) || MEDAL.test(l.plain) || SINCE.test(l.plain) || CHATTER.test(l.plain) || /\b(1[5-9]|20)\d\d\b/.test(l.plain) || l.words.every((w) => PLAIN.has(w) || /^\d+$/.test(w))
  lines.forEach((l, i) => {
    // « Château Chalon » est ici l'appellation.
    if (isPlace(l.plain)) return
    // « SCEA Château Cajus Propriétaire-Récoltant », « mis en bouteille au Château Cajus ».
    const inside = l.text.match(new RegExp(`(?:^|\\s)((?:ch[âaà]teau|domaine|cave|maison|vignobles|weingut|tenuta|bodegas?)\\s+(?!et\\b|par\\b).{3,40})$`, "iu"))
    const start = HOUSE.test(l.plain) && !l.legal
    if (!start && !inside) return
    if (l.confidence < 60) return
    let text = start ? l.text : inside![1]
    text = text.replace(/\s*[-,]?\s*(propri[ée]taire|viticulteur|r[ée]coltant|n[ée]gociant|vigneron|\d{4,5}|france\b|\().*$/iu, "")
    text = text.replace(/\s[àa]\s+\p{L}.*$/iu, "")
    const meaning = () => normalize(text).replace(/^(la|les|le) /, "").split(" ").slice(1).filter((w) => !SMALL.has(w) && w.length > 1)
    // Le nom continue si la ligne s'arrête sur un petit mot, ou sur un mot qui en appelle un autre : « Tour », « Haut ».
    const open = () => !meaning().length || SMALL.has(normalize(text).split(" ").at(-1)!) || (meaning().length === 1 && OPENING.test(meaning()[0]))
    let last = l
    // « La Croix » puis « du Château Lamothe » : c'est un seul nom.
    const upper = /^(de|du|d) (chateau|domaine|clos|mas)\b/.test(l.plain) && lines.filter((o) => below(o, l) && middle(l) - middle(o) < Math.max(o.size, l.size) * 2 && !blocked(o)).sort((a, b) => b.y - a.y)[0]
    if (upper) {
      const text = `${upper.text} ${l.text}`
      return void found.push({ text, weak: false, size: Math.max(weight(upper), weight(l)), confidence: l.confidence, rank: 30 + (l.pass % 2 ? 1.5 : 0) })
    }
    if (start)
      for (let step = 0; step < 3 && open(); step++) {
        const from = last
        const fits = (o: Read) => o.pass === l.pass && o !== from && o.size / from.size > 0.35 && o.size / from.size < 3.5 && (/\p{L}{3}/u.test(o.text) || SMALL.has(o.plain))
        const next =
          lines.find((o) => fits(o) && Math.abs(o.y - from.y) < Math.max(from.size, o.size) && o.x > from.x + from.w * 0.8 && o.x < from.x + from.w + from.size * 2.5)
          ?? lines.filter((o) => fits(o) && o.y + o.size / 2 > from.y + from.size * 0.65 && o.y - from.y < Math.max(from.size, o.size) * 3.2 && o.x < from.x + from.w && o.x + o.w > from.x).sort((a, b) => a.y - b.y)[0]
        if (!next || (blocked(next) && !SMALL.has(next.plain)) || next.confidence < 60) break
        text += ` ${next.text}`
        last = next
      }
    if (start && /^(domaines?|maison|champagne|vignobles?) /.test(normalize(text)) && meaning().length && meaning().every((w) => FIRST.has(w))) {
      const under = lines.filter((o) => below(last, o)).sort((a, b) => a.y - b.y)[0]
      const ratio = under ? under.size / last.size : 0
      const family = under?.words.filter((w) => !SMALL.has(w)) ?? []
      if (under && ratio > 0.5 && ratio < 2 && under.y - last.y < Math.max(under.size, last.size) * 1.8 && family.length === 1 && family[0].length > 2 && !/^(les?|la) |["“”«»]/.test(`${under.plain} ${under.quoted}`) && under.confidence >= 75 && !blocked(under) && !PLACES.some((p) => p.key === squash(under.text))) {
        text += ` ${under.text}`
        last = under
      }
    }
    if (!meaning().length || meaning().every((w) => PLAIN.has(w)) || isPlace(meaning().join(" "))) return
    const legal = l.legal || !start
    const weak = /^(la |les |le )?(cave|caves|cellier|celliers|maison|casa|villa|vignobles?|vignerons)\b/.test(normalize(text))
    found.push({ text, weak, size: Math.max(weight(l), weight(last)), confidence: last.confidence, rank: l.confidence / 10 + Math.min(Math.max(l.size, last.size), 0.1) * 80 - (legal ? 6 : 0) - (weak ? 2 : 0) - i * 0.05 + (l.pass % 2 ? 1.5 : 0) })
  })
  return found.sort((a, b) => b.rank - a.rank)
}

const bare = (plain: string) => plain.replace(new RegExp(RED, "g"), " ").replace(new RegExp(WHITE, "g"), " ").split(" ").filter(Boolean)

/** Lignes écrites en grand qui peuvent être le nom du vin. */
function bigNames(lines: Read[], place?: Place) {
  const placeKey = place ? squash(place.name) : ""
  const tallest = Math.max(...lines.map(weight))
  return lines
    .filter((l) => {
      // Texte courant : une phrase, ou des lettres minuscules à côté du reste.
      if (weight(l) < tallest * 0.28 || (/^\p{Ll}/u.test(l.text) && /[.,;]$/.test(l.text)) || l.text.split(" ").filter((w) => /^\p{Ll}{3}/u.test(w) && !SMALL.has(w)).length > 2) return false
      if (l.legal || l.confidence < 75 || l.words.length > 6 || !/\p{L}{3}/u.test(l.text)) return false
      if (MEDAL.test(l.plain) || SINCE.test(l.plain) || /appellation|controlee|protegee|denomina|indication|grand vin|vin de |vin d /.test(l.plain)) return false
      if (/ontrol|roteg|^vin ?de$|bio ?logi|pel+ation|appel+at|\d{4}|^\d/.test(l.plain) || (l.confidence < 98 && letterGap(squash(l.text), "produitdefrance", 5) <= 5)) return false
      if (CHATTER.test(l.plain) || /^a /.test(l.plain) || bare(l.plain).every((w) => PLAIN.has(w) || w.length < 3 || /\d/.test(w))) return false
      const key = squash(l.text)
      // « Muscat de » et « Rivesaltes » : les deux moitiés de l'appellation.
      if (key.length > 2 && placeKey.length > key.length && (placeKey.startsWith(key) || placeKey.endsWith(key))) return false
      if (place?.region && letterGap(key, squash(place.region), 1) <= 1) return false
      return !placeKey || (letterGap(key, placeKey, 3) > Math.min(3, placeKey.length > 6 ? Math.max(2, slips(placeKey.length)) : 0) && !(key.length > 4 && placeKey.includes(key)))
    })
    .map((l) => ({ line: l, rank: weight(l) * 100 + l.confidence / 25 + Math.min(l.words.join("").length, 12) / 6 + (l.pass % 2 ? 0.5 : 0) - (l.y < 0.01 ? 8 : 0) }))
    .sort((a, b) => b.rank - a.rank)
}

/** Le nom peut tenir sur plusieurs lignes : « Promesse », « de », « Rabaud-Promis ». */
function fullName(line: Read, big: Read[], lines: Read[]): string {
  const near = (a: Read, b: Read) => middle(b) - middle(a) < Math.max(a.size, b.size) * 1.75 && middle(b) - middle(a) < (a.size + b.size) * 1.1
  const joins = (o: Read, l: Read) => {
    const ratio = weight(o) / weight(l)
    if (o.legal || /\d/.test(o.plain)) return false
    if (/^(les?|la|l|mon|ma|mes|de|des|du|de la|d|en)$/.test(o.plain)) return true
    return big.includes(o) && ratio > 0.55 && ratio < 1.8
  }
  let [first, last] = [line, line]
  const parts = [line]
  for (let step = 0; step < 3; step++) {
    const over = lines.filter((o) => !parts.includes(o) && below(o, first) && near(o, first) && (joins(o, line) || (/ (de|du|des|d)$/.test(o.plain) && !o.legal && !CHATTER.test(o.plain)) || (/^(cote|cuvee|clos|la|le|les) ?/.test(o.plain) && !PLACES.some((p) => p.key === squash(o.text)) && !o.words.some((w) => /^(cepage|vin|vins)$/.test(w)) && big.includes(line) && o.words.length < 4))).sort((a, b) => b.y - a.y)[0]
    if (!over) break
    parts.unshift((first = over))
  }
  for (let step = 0; step < 3; step++) {
    const under = lines.filter((o) => !parts.includes(o) && below(last, o) && near(last, o) && (joins(o, line) || (/^(en|de|du|des|d) /.test(o.plain) && !o.legal && !CHATTER.test(o.plain) && !PLACES.some((p) => p.key === squash(o.text))))).sort((a, b) => a.y - b.y)[0]
    if (!under) break
    parts.push((last = under))
  }
  while (parts.length > 1 && SMALL.has(parts.at(-1)!.plain)) parts.pop()
  const full = parts.map((p) => p.text).join(" ")
  return full.split(" ").length > 7 ? line.text : full
}

/** Comprend les lignes lues sur une ou plusieurs photos. `producers` : noms de producteurs connus. */
export function understand(raw: Line[], producers: string[] = [], now = new Date().getFullYear()): Reading {
  const rebuild = (l: Line): Read => {
    const text = clean(l.text)
    const plain = normalize(text).replace(COMPANY, " ").replace(/\s+/g, " ").trim()
    return { ...l, text, plain, quoted: /^\s*(["“”„«]).*[\p{L}]{3}.*["“”»]\s*$/u.test(l.text) ? l.text.trim() : "", words: plain.split(" ").filter((w) => w && w !== "et" && w !== "and"), legal: LEGAL.test(plain) || /\b(s\.? ?c\.? ?e\.? ?a|e\.? ?a\.? ?r\.? ?l|g\.? ?f\.? ?a|s\.? ?a\.? ?r\.? ?l)\b/i.test(l.text) }
  }
  const pieces = raw
    .filter((l) => l.confidence >= 55)
    .map(rebuild)
    .filter((l) => /[\p{L}\p{N}]{2}/u.test(l.text.replace(/ /g, "")))
  const lines = joinRows(pieces, rebuild)
  const all = ` ${lines.map((l) => l.plain).join(" ")} `
  const front = ` ${lines.filter((l) => !l.legal && l.words.length < 7).map((l) => l.plain).join(" ")} `

  const vintage = findVintage(pieces, now)
  let where = findPlace(lines)
  let place = where?.place

  // « Blaye » et « Côtes de Bordeaux » se mélangent quand l'étiquette est courbe.
  if (place && /ctesdebordeaux|cotesdebordeaux$/.test(squash(place.name))) {
    const slope = ["Blaye", "Cadillac", "Castillon", "Francs", "Sainte-Foy"].find((n) => lines.some((l) => !l.legal && l.words.length < 6 && ` ${l.plain} `.includes(` ${normalize(n)} `)))
    const a = slope && findAppellation(`${slope} Côtes de Bordeaux`)
    if (a) place = { ...a, country: FRANCE }
  }
  if (!place && lines.some((l) => /(^| )d ?oc$/.test(l.plain))) {
    const a = findAppellation("Pays d'Oc")
    if (a) place = { ...a, country: FRANCE }
  }
  const pays = / pays | indication geographique | igp /.test(all)

  // Cépage et région sont écrits à part : « Alsace » puis « Riesling ».
  if (!/^Cr[ée]mant/.test(place?.name ?? "") && (place?.region === "Alsace" || / alsace /.test(all))) {
    const grape = FRENCH.find((a) => a.region === "Alsace" && /^Alsace [EGMPRSAK]/.test(a.name) && !/Grand Cru/.test(a.name) && normalize(a.name).split(" ").slice(1).every((w) => front.includes(` ${w} `) || (w.length > 7 && front.split(" ").some((o) => letterGap(o, w, 3) <= (w.length > 12 ? 3 : 1)))))
    place = { ...(grape ?? findAppellation("Alsace")!), country: FRANCE }
  }

  // « Bourgogne » puis « Pinot Noir ».
  const varietal = place?.name === "Bourgogne" && ["Pinot Noir", "Aligoté", "Chardonnay"].find((g) => front.includes(` ${normalize(g)} `))
  if (varietal) {
    const a = FRENCH.find((f) => normalize(f.name) === normalize(`Bourgogne ${varietal}`))
    if (a) place = { ...a, country: FRANCE }
  }

  // Maison de Champagne : un nom court ou mal lu n'est cru que si « Champagne » est écrit aussi.
  const sparkling = place?.name === "Champagne" || / champagne /.test(front)
  const house = !place || sparkling ? findKnown(lines, CHAMPAGNES, (k, whole) => (sparkling ? Math.min(1, slips(k.length + 2)) : k.length >= 7 && whole ? 0 : -1))?.item : undefined
  if (house) place = { ...findAppellation("Champagne")!, country: FRANCE }

  // Un château célèbre doit s'accorder avec l'appellation lue, ou la compléter.
  const estates = ESTATES.filter((c) => {
    const a = findAppellation(c.appellation)!
    return !place || place.name === a.name || (place.region === a.region && REGIONAL.test(squash(place.name))) || a.name.startsWith(`${place.name} `)
  })
  // « S.C.E.A. Château Carbonnieux » en petit : le propriétaire, pas le vin, si un autre château est écrit en grand.
  const named = lines.some((l) => !l.legal && /^(chateau|domaine)\b/.test(l.plain))
  // « Promesse », « de », « Rabaud-Promis » : le second vin porte son propre nom.
  const second = lines.some((l) => /^(de|du)$/.test(l.plain) && !l.legal && lines.some((o) => below(o, l) && !blockedName(o)) && lines.some((o) => below(l, o) && middle(o) - middle(l) < o.size * 1.5))
  const estate = house || second ? undefined
    : findKnown(named ? lines.filter((l) => !l.legal) : lines, estates, (k) => (k.length > 16 ? 2 : k.length > 14 ? 1 : 0))?.item
      ?? (/ ch\w{0,3}teau /.test(all) ? findKnown(lines.filter((l) => !l.legal), estates.map((e) => ({ ...e, key: e.short })), (k, whole) => (whole && k.length >= 5 ? (k.length < 9 ? 0 : 1) : k.length >= 8 ? 0 : -1))?.item : undefined)
  if (estate) place = { ...findAppellation(estate.appellation)!, country: FRANCE }

  // « Grand vin de Bordeaux » donne la région, pas l'appellation.
  const vague = !house && !estate && place && !(pays && /^valdeloire$/.test(squash(place.name))) && REGIONAL.test(squash(place.name)) && place.region !== "Alsace"
    && !lines.some((l) => letterGap(squash(l.text), squash(place!.name), 1) <= 1 || (/appellation|controlee|protegee|\b(aoc|aop)\b/.test(l.plain) && l.plain.includes(normalize(place!.name))) || new RegExp(`${normalize(place!.name)} (rouge|blanc|rose|nouveau|villages|clairet)`).test(l.plain))

  // Le nom et le producteur.
  const placeEnd = place ? squash(place.name) : ""
  const base = knownProducers(producers)
  const written = lines.map((l) => squash(l.text))
  const spell = (text: string, confidence = 90) => {
    const key = squash(text)
    const exact = base.find((p) => p.key === key) ?? (key.length > 6 ? base.find((p) => p.core === key) : undefined)
    if (exact) return exact.name
    // La fin du nom est écrite plus loin : « La Cave d'Augustin » puis « Florent ».
    const longer = key.length > 7 ? base.find((p) => p.key.startsWith(key) && p.key.length - key.length > 3 && p.key.slice(key.length) !== placeEnd && written.includes(p.key.slice(key.length))) : undefined
    if (longer) return longer.name
    // La base ne corrige que des fautes de lecture : un mot lu nettement reste tel quel.
    if (confidence >= 98) return titled(text)
    const core = known([text])[0].core
    const limit = core.length < 7 ? 0 : core.length < 12 ? 1 : 2
    let best: Known | undefined
    let gap = limit + 1
    for (const p of base) {
      const d = letterGap(key, p.key, limit)
      if (d < gap) [best, gap] = [p, d]
    }
    return best && best.core[0] === core[0] ? best.name : titled(text)
  }
  const houses = houseNames(lines, place)
  const ranked = bigNames(lines, place)
  const big = ranked.map((b) => b.line)
  const trader = findKnown(lines, TRADERS, (k) => (k.length > 9 ? 2 : k.length > 6 ? 1 : 0))
  const maker = findKnown(lines.filter((l) => !l.legal || /\b(par|by)\b/.test(l.plain)), base.filter((p) => !place || (!p.key.includes(placeEnd.slice(0, 9)) && !placeEnd.includes(p.key))), (k, whole, sure) => (whole ? (k.length < 9 || sure >= 97 ? 0 : 1) : k.length >= 10 ? 0 : -1), 1)

  let producer = ""
  let name = ""
  if (house) {
    producer = house.name
    name = producer + (/ blanc de blancs /.test(all) ? " Blanc de Blancs" : / rose /.test(front) ? " Rosé" : "")
  } else if (estate) name = producer = estate.name
  else {
    producer = houses[0] ? spell(houses[0].text, houses[0].confidence) : (trader?.item.name ?? maker?.item.name ?? "")
    const same = (a: string, b: string) => squash(a).includes(squash(b)) || squash(b).includes(squash(a)) || letterGap(squash(a), squash(b), 3) <= 2
    const top = big.find((b) => !producer || !same(b.text, producer))
    const estateName = houses[0] && !(houses[0].weak && top && top.size > houses[0].size * 1.3)
    // Un château donne son nom au vin ; ailleurs, le mot le plus grand est la cuvée.
    // L'appellation écrite bien plus grand que le domaine est le nom du vin : « Côte-Rôtie "Tradition" ». Un château garde le sien.
    const titles = place && !vague && !pays ? lines.filter((l) => !l.legal && (letterGap(squash(l.text), squash(place!.name), 2) <= (squash(place!.name).length > 6 ? 2 : 0) || (l.words.length > 1 && squash(place!.name).endsWith(squash(l.text))))) : []
    const title = /^(Champagne|Vin de France)$/.test(place?.name ?? "") ? undefined : titles.sort((a, b) => weight(b) - weight(a))[0]
    const bulk = (l?: Read) => (l ? Math.max(weight(l), l.size * 0.7) : 0)
    const rival = Math.max(houses[0]?.size ?? 0, bulk(trader?.line), bulk(maker?.line), bulk(top))
    if (place && title && weight(title) > rival * 1.3 && !/ch[âa]teau/i.test(producer)) {
      const quoted = lines.find((l) => l.quoted && !l.legal && l.confidence >= 75 && l.words.length < 6 && !same(l.text, producer) && !same(l.text, place!.name))
      const next = lines.filter((l) => below(title, l) && middle(l) - middle(title) < weight(title) * 2.2 && l.confidence >= 85 && (l.plain === "vieilles vignes" || (big.includes(l) && (!producer || !same(l.text, producer))))).sort((a, b) => a.y - b.y)[0]
      // « L'Attire-Bouchon » : un article annonce une cuvée ; un nom propre, plutôt le producteur.
      const cuvee = quoted ?? next ?? (!houses[0] && !trader ? big.find((l) => /^(l|la|le|les) /.test(l.plain) && weight(l) > weight(title) * 0.3) : undefined)
      name = cuvee ? `${place.name} ${titled(cuvee.text)}` : place.name
      if (!producer && top) {
        const other = big.find((b) => !cuvee || !same(b.text, cuvee.text))
        if (other && weight(other) > weight(title) * 0.4) producer = spell(other.text, other.confidence)
      }
    } else if (estateName) name = producer
    else {
      const producerLine = maker && !trader ? maker.line : trader ? trader.line : undefined
      // « tHarleville » est un morceau mal lu de « Charles d'Harleville ».
      const echo = top && producerLine && squash(top.text).length > 5 && squash(producer).endsWith(squash(top.text).slice(2))
      name = top && !echo && (!producerLine || weight(top) > weight(producerLine) * 0.9) ? spell(fullName(top, big, lines), top.confidence) : producer || (top ? spell(fullName(top, big, lines), top.confidence) : "")
    }
    if (!name && place && !vague) name = place.name
    // Un cépage écrit deux fois plus grand que le reste est le nom : « Sauvignon ».
    const grapes = lines.filter((l) => !l.legal && l.confidence > 85 && l.words.length < 3 && (RED.test(l.plain) || WHITE.test(l.plain) || /\bsauvignon\b/.test(l.plain))).sort((a, b) => weight(b) - weight(a))[0]
    if (grapes && top && !houses[0] && name !== place?.name && weight(grapes) > weight(top) * 2) {
      if (!producer) producer = name
      name = titled(grapes.text)
    }
    // Un vin de cépage sans autre nom : « Gamay Nouveau ».
    if (!name) name = titled(lines.filter((l) => !l.legal && l.confidence > 85 && l.words.length < 5 && (RED.test(l.plain) || WHITE.test(l.plain) || /\bsauvignon\b/.test(l.plain))).sort((a, b) => b.size - a.size)[0]?.text ?? "")
  }
  if (place?.name === "Champagne") [name, producer] = [name, producer].map((n) => n.replace(/^champagne (?=\S)/i, ""))
  name = name.replace(/(?<!\d)(19|20)\d\d(?!\d)/g, "").replace(/\s+/g, " ").replace(/[.,;:\s]+$/, "").trim()

  const said: Color | null = / rose |\brosato\b|\brosado\b|\bclairet\b/.test(front) ? "rose"
    : / (extra )?brut | cremant | champagne | prosecco | cava | mousseux | spumante | petillant | methode traditionnelle /.test(front) ? "bulles"
    : / moelleux | liquoreux | vendanges tardives | grains nobles | doux /.test(front) ? "moelleux"
    : / blanc | white wine | bianco | blanco | branco | vin blanc /.test(front.replace(/ (sauvignon|grenache|pinot|ugni|cheval) blanc /g, " $1 ")) ? "blanc"
    : / rouge | red wine | rosso | tinto | vin rouge /.test(front) ? "rouge" : null
  const grape: Color | null = RED.test(front) && !WHITE.test(front) ? "rouge" : WHITE.test(front) && !RED.test(front) ? "blanc" : null
  const colors = place?.colors ?? []
  const still = colors.filter((c) => c === "rouge" || c === "blanc" || c === "rose")
  // Bulles et moelleux s'annoncent sur l'étiquette. Entre rouge, blanc et rosé, on ne devine pas.
  const usual = colors[0] === "bulles" || colors[0] === "moelleux" || still.length === 1 ? colors[0] : null
  const fits = (c: Color | null) => (c && (!place || colors.includes(c)) ? c : null)
  // Un champagne rosé reste une bulle : forme de bouteille et conseils en dépendent.
  const color = colors[0] === "bulles" ? "bulles" : (fits(said) ?? fits(grape) ?? usual ?? (place ? null : said ?? grape))

  // Chaque mot du nom doit être lu nettement, deux fois de la même façon.
  const passes = new Set(pieces.map((l) => l.pass))
  const clear = (word: string) => {
    const seen = pieces.filter((l) => l.confidence >= 95 && normalize(l.text).split(" ").includes(word))
    return passes.size > 1 ? new Set(seen.map((l) => l.pass)).size > 1 : seen.length > 0
  }
  const doubtful = normalize(name).split(" ").filter((w) => w.length > 2 && !clear(w))
  const isPlaceName = Boolean(place && !vague && normalize(name) === normalize(place.name))
  const sure = name !== "" && (isPlaceName || Boolean(house) || Boolean(estate) || !doubtful.length)

  return {
    name, producer, vintage, color, sure,
    country: place?.country ?? "",
    region: place?.region ?? "",
    appellation: vague ? "" : (place?.name ?? ""),
  }
}

/** Appellation, région et pays d'un nom exact, en France ou ailleurs. */
export const placeNamed = (name: string) => PLACES.find((p) => p.key === squash(name))?.a
