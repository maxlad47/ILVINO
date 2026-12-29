import { APPELLATIONS, findAppellation, normalize, type Appellation } from "@/data/appellations"
import { CHATEAUX, HOUSES, MERCHANTS } from "@/data/houses"
import type { Color } from "./wine"

/** Une ligne lue sur la photo. `size` : hauteur des lettres. */
export type Line = { text: string; confidence: number; size: number }

/** Ce qui a été compris. Un champ vide n'a pas été trouvé. */
export type Reading = {
  name: string
  producer: string
  vintage: number | null
  color: Color | null
  country: string
  region: string
  appellation: string
}

function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }
  return row[b.length]
}

// Adresse, mentions légales : elles citent des villages qui ne sont pas l'appellation.
const LEGAL = /mis en|teille|au (chateau|domaine)\b|\b\d{5}\b|\d+ ?(cl|ml|vol)\b|contient|sulfite|produ[ci]t|proprietaire|viticulteur|negociant|recoltant|france$/
const NOT_A_NAME = /^(grand vin|vin |cru |premier|appellation|rouge|blanc|rose|brut|cuvee$|reserve$|millesime|cabernet|merlot|syrah|chardonnay|sauvignon|pinot|riesling|red wine|white wine|sud de)/
const HOUSE = /^(chateau|chateaux|domaine|domaines|clos|mas|maison|cave|caves|champagne|abbaye|prieure|vignobles?|villa|bastide|tour)\b/

function findIn(lines: string[]): Appellation | undefined {
  let best: { a: Appellation; rank: number } | undefined
  // Une appellation peut tenir sur deux lignes.
  const places = [...lines, ...lines.slice(1).map((l, i) => `${lines[i]} ${l}`)].map((l) => l.split(" "))
  const declared = lines.filter((l) => /appellation|controlee|protegee/.test(l)).join(" ")
  for (const a of APPELLATIONS) {
    const target = normalize(a.name)
    const size = target.split(" ").length
    // Un nom court n'admet aucune faute : trop de voisins.
    const tolerance = target.length < 8 ? 0 : Math.floor(target.length / 7)
    for (const words of places) {
      for (let i = 0; i + size <= words.length; i++) {
        const d = distance(words.slice(i, i + size).join(" "), target)
        if (d > tolerance) continue
        const rank = target.length - d * 3 + (a.name === a.region ? -20 : 0) + (declared.includes(target) ? 12 : 0)
        if (!best || rank > best.rank) best = { a, rank }
      }
    }
  }
  return best?.a
}

/** Cherche un nom connu dans les lignes. `tolerance` : fautes de lecture admises selon la longueur du nom. */
function findKnown<T extends { key: string }>(lines: string[], list: T[], tolerance: (length: number) => number): T | undefined {
  let best: { known: T; rank: number } | undefined
  // Un nom peut tenir sur deux lignes.
  const places = [...lines, ...lines.slice(1).map((l, i) => `${lines[i]} ${l}`)].map((l) => l.split(" "))
  for (const known of list) {
    const size = known.key.split(" ").length
    const allowed = tolerance(known.key.length)
    for (const words of places)
      for (let i = 0; i + size <= words.length; i++) {
        const d = distance(words.slice(i, i + size).join(" "), known.key)
        const rank = known.key.length - d * 3
        if (d <= allowed && (!best || rank > best.rank)) best = { known, rank }
      }
  }
  return best?.known
}

const SMALL = new Set(["de", "du", "des", "la", "le", "les", "et", "en", "au", "aux", "sur"])

/** « CHÂTEAU DES KARANTES » devient « Château des Karantes ». */
export const titled = (s: string) =>
  s
    .toLowerCase()
    .replace(/\bchateau(x?)(?!\p{L})/gu, "château$1")
    .split(/\s+/)
    .map((w, i) => (i && SMALL.has(w) ? w : w.replace(/(^|[-'’])(\p{L})/gu, (m, sep: string, c: string, at: number) => (at === 0 && /^[dl]['’]/.test(w) ? m : sep + c.toUpperCase()))))
    .join(" ")

const clean = (s: string) => s.replace(/[^\p{L}\p{N}'’&.\- ]+/gu, " ").replace(/\s+/g, " ").trim()

export function understand(lines: Line[], year = new Date().getFullYear()): Reading {
  const sure = lines.map((l) => ({ ...l, text: clean(l.text) })).filter((l) => l.confidence >= 35 && l.text.replace(/[^\p{L}\p{N}]/gu, "").length >= 3)
  const plain = sure.map((l) => normalize(l.text))
  const main = plain.filter((l) => !LEGAL.test(l))
  const all = ` ${plain.join(" ")} `

  const years = sure
    .filter((_, i) => !/depuis|since|fonde|\best\b|etabli/.test(plain[i]))
    .flatMap((l) => [...l.text.matchAll(/(?<!\d)(19[5-9]\d|20\d\d)(?!\d)/g)].map((m) => ({ y: Number(m[1]), size: l.size, confidence: l.confidence })))
    // Une fausse année fausserait l'apogée : lue nettement, ou deux fois.
    .filter((v, _, every) => v.y <= year && (v.confidence >= 80 || (v.confidence >= 55 && every.filter((o) => o.y === v.y).length > 1)))
    .sort((a, b) => b.size - a.size)

  let found = findIn(main)
  if (found?.region === "Alsace" || / alsace /.test(all)) {
    // Cépage et région sont écrits à part : « Alsace » puis « Riesling ».
    found = APPELLATIONS.find((a) => a.region === "Alsace" && a.name !== "Alsace" && normalize(a.name).split(" ").every((w) => all.includes(` ${w} `))) ?? found
  }

  // Un vin qui porte déjà un autre nom d'appellation n'est pas un champagne.
  // Un nom court ou mal lu n'est cru que si « Champagne » est écrit aussi.
  const champagne = found?.name === "Champagne"
  const house = !found || champagne ? findKnown(plain, HOUSES, (n) => (champagne ? (n >= 7 ? 1 : 0) : n >= 7 ? 0 : -1)) : undefined
  if (house) found = findAppellation("Champagne")

  // Un château célèbre doit s'accorder avec l'appellation lue, ou la compléter.
  const estates = CHATEAUX.filter((c) => {
    const a = findAppellation(c.appellation)!
    return !found || found.name === a.name || (found.name === found.region && found.region === a.region) || a.name.startsWith(`${found.name} `)
  })
  const estate = !house && / c?hateau |petrus/.test(all) ? findKnown(main, estates, (n) => (n >= 8 ? 1 : 0)) : undefined
  if (estate) found = findAppellation(estate.appellation)

  const said: Color | null = / rose /.test(all) ? "rose"
    : / (extra )?brut | cremant /.test(all) ? "bulles"
    : / moelleux | liquoreux | vendanges tardives /.test(all) ? "moelleux"
    : / blanc /.test(all) ? "blanc"
    : / rouge | red wine /.test(all) ? "rouge" : null
  // Bulles et moelleux s'annoncent sur l'étiquette. Entre rouge, blanc et rosé, on ne devine pas.
  const still = found?.colors.filter((c) => c === "rouge" || c === "blanc" || c === "rose") ?? []
  const usual = found && (found.colors[0] === "bulles" || found.colors[0] === "moelleux" || still.length === 1) ? found.colors[0] : null
  // Un champagne rosé reste une bulle : forme de bouteille et conseils en dépendent.
  const color = found?.colors[0] === "bulles" ? "bulles" : found ? (said && found.colors.includes(said) ? said : usual) : said

  // Les passages se contredisent parfois : on garde la version la plus proche de toutes les autres.
  const houses: { text: string; confidence: number }[] = []
  sure.forEach((l, i) => {
    if (!HOUSE.test(plain[i]) || LEGAL.test(plain[i]) || l.confidence < 50 || plain[i] === normalize(found?.name ?? "")) return
    // « CHÂTEAU » ou « CHÂTEAU DES » : la suite est sur la ligne d'après.
    if (plain[i].split(" ").slice(1).some((w) => !SMALL.has(w))) return houses.push(l)
    const next = sure[i + 1]
    if (next && next.confidence >= 45 && !LEGAL.test(plain[i + 1]) && !NOT_A_NAME.test(plain[i + 1]) && plain[i + 1] !== normalize(found?.name ?? ""))
      houses.push({ text: `${l.text} ${next.text}`, confidence: Math.min(l.confidence, next.confidence) })
  })
  const gap = (t: string) => houses.reduce((sum, h) => sum + distance(normalize(t), normalize(h.text)), 0)
  let name = houses.sort((a, b) => gap(a.text) - gap(b.text) || b.confidence - a.confidence)[0]?.text ?? ""
  const known = house ?? estate ?? (name ? undefined : findKnown(main, MERCHANTS, (n) => (n >= 8 ? 1 : 0)))
  if (known) name = known.name
  else if (!name) {
    // Un bout de mot isolé n'est pas un nom : lu très nettement, ou retrouvé par plusieurs passages.
    const twice = (t: string) => plain.filter((o) => distance(o, t) <= 1).length > 1
    const big = sure
      .filter((l, i) => l.confidence >= 65 && (l.confidence >= 85 || twice(plain[i])) && /\p{L}{4}/u.test(l.text) && !LEGAL.test(plain[i]) && !NOT_A_NAME.test(plain[i]) && !HOUSE.test(plain[i]) && (!found || distance(plain[i], normalize(found.name)) > 3))
      .sort((a, b) => b.size - a.size)[0]
    name = big?.text ?? ""
  }
  name = known ? name : titled(name.replace(/(?<!\d)(19|20)\d\d(?!\d)/g, "").trim())
  if (house && / blanc de blancs /.test(all)) name += " Blanc de Blancs"
  else if (house && / rose /.test(all)) name += " Rosé"

  return { name, producer: "", vintage: years[0]?.y ?? null, color, country: "", region: found?.region ?? "", appellation: found?.name ?? "" }
}
