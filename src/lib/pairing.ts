import { APPELLATIONS, FRENCH, normalize } from "@/data/appellations"
import { DISCOVER } from "@/data/discover"
import { guideFor } from "@/data/guide"
import { WORDS } from "@/data/words"
import { COLORS, type Color, type Wine } from "./wine"

export type Meal = { id: string; name: string; /** Mots cherchés dans les accords du guide. */ find: RegExp; colors: Color[]; tip: string }

/** Ce que l'on mange ce soir. */
export const MEALS: Meal[] = [
  { id: "boeuf", name: "Bœuf", find: /boeuf|entrecote|burger/, colors: ["rouge"], tip: "La viande saignante adoucit les tanins : sors un rouge qui a du corps." },
  { id: "agneau", name: "Agneau", find: /agneau|gigot|tajine/, colors: ["rouge"], tip: "Son goût marqué aime les rouges mûrs, du Médoc au soleil du Sud." },
  { id: "volaille", name: "Volaille", find: /volaille|poulet|poularde|coq/, colors: ["rouge", "blanc"], tip: "Rôtie : un rouge léger. À la crème : un blanc rond." },
  { id: "canard", name: "Canard, gibier", find: /canard|gibier|pigeon|cassoulet/, colors: ["rouge"], tip: "Riche et parfumé : il lui faut un rouge de caractère." },
  { id: "charcuterie", name: "Charcuterie", find: /charcuterie|saucisson|rillettes|porc/, colors: ["rouge", "blanc", "rose"], tip: "Un rouge fruité, servi un peu frais, coupe le gras." },
  { id: "poisson", name: "Poisson", find: /poisson|truite|turbot|\bbar\b|sushi|bouillabaisse/, colors: ["blanc", "rose"], tip: "Du blanc, presque toujours : les tanins donnent au poisson un goût de métal." },
  { id: "fruits-de-mer", name: "Fruits de mer", find: /huitre|fruits de mer|homard|saint jacques/, colors: ["blanc", "bulles"], tip: "Un blanc vif joue le rôle du citron." },
  { id: "fromage", name: "Fromage", find: /comte|chevre|crottin|roquefort|munster|epoisses|bleu|fourme|morbier|picodon|fondue|nectaire/, colors: ["blanc", "moelleux", "rouge"], tip: "Le blanc va mieux que le rouge avec la plupart des fromages. Un bleu réclame un moelleux." },
  { id: "epice", name: "Cuisine épicée", find: /thaie|curry|epice|tajine|paella/, colors: ["blanc", "rose"], tip: "Le piment durcit les tanins : préfère un blanc parfumé, avec une pointe de douceur." },
  { id: "pizza", name: "Pizza, grillades", find: /pizza|grillade|merguez|ratatouille|salade|tapas/, colors: ["rouge", "rose"], tip: "Du simple et du fruité, sans se ruiner." },
  { id: "dessert", name: "Dessert", find: /tarte|chocolat|fraise|melon|brioche|abricot/, colors: ["moelleux", "bulles"], tip: "Le vin doit être au moins aussi doux que le dessert." },
  { id: "aperitif", name: "Apéritif", find: /aperitif|gougeres/, colors: ["bulles", "blanc", "rose"], tip: "Des bulles, ou un blanc léger qui ouvre l'appétit." },
]

const oe = (s: string) => s.replace(/œ/gi, "oe")
const plate = (dishes: string[]) => normalize(oe(dishes.join(" ")))
const fits = (meal: Meal, wine: { appellation: string; region: string; color: Color }, own?: string[]) =>
  meal.colors.includes(wine.color) && meal.find.test(plate(own?.length ? own : guideFor(wine).dishes))

export type Match = { name: string; color: Color; region: string; line?: string }

/** Des vins connus qui vont bien, en variant les régions. */
export function winesFor(meal: Meal, limit = 8): Match[] {
  const all = Object.entries(DISCOVER).flatMap(([region, { stars }]) => stars.map((s): Match => ({ ...s, region }))).filter((s) => fits(meal, { ...s, appellation: s.name }))
  const rank = new Map<string, number>()
  return all
    .map((s) => {
      const nth = rank.get(s.region) ?? 0
      rank.set(s.region, nth + 1)
      return { s, key: nth * 10 + meal.colors.indexOf(s.color) }
    })
    .sort((a, b) => a.key - b.key)
    .slice(0, limit)
    .map(({ s }) => s)
}

/** Ses propres bouteilles qui iraient avec ce plat. */
export const cellarFor = (meal: Meal, wines: Wine[]) => wines.filter((w) => w.bottles.length && fits(meal, w, w.sheet?.dishes))

export type Hit =
  | { kind: "vin"; title: string; line: string; color: Color }
  | { kind: "region"; title: string; line: string }
  | { kind: "plat"; title: string; line: string; id: string }
  | { kind: "mot"; title: string; line: string }

/** Cherche partout dans Découvrir : appellations, régions, cépages, plats et mots du vin. */
export function search(query: string, limit = 14): Hit[] {
  const q = normalize(oe(query))
  if (q.length < 2) return []
  // 0 : c'est le début du nom ; 1 : le début d'un mot ; 9 : rien.
  const at = (text: string) => {
    const n = normalize(oe(text))
    return n.startsWith(q) ? 0 : ` ${n}`.includes(` ${q}`) ? 1 : 9
  }
  const hits: { hit: Hit; score: number }[] = []
  const add = (score: number, hit: Hit) => score < 90 && hits.push({ hit, score })
  for (const [region, { about }] of Object.entries(DISCOVER)) add(at(region) < 9 ? at(region) : 99, { kind: "region", title: region, line: about })
  for (const m of MEALS) {
    const s = Math.min(at(m.name), q.length > 3 && m.find.test(q) ? 1 : 9)
    add(s < 9 ? s + 0.5 : 99, { kind: "plat", title: `Que boire avec : ${m.name.toLowerCase()}`, line: m.tip, id: m.id })
  }
  for (const w of WORDS) add(at(w.word) < 9 ? 1 + at(w.word) : 99, { kind: "mot", title: w.word, line: w.say })
  const listed = new Set(APPELLATIONS.map((a) => a.name))
  for (const a of FRENCH) {
    const s = at(a.name)
    const known = listed.has(a.name) ? 0 : 1
    if (s < 9) add(2 + s + known + a.name.length / 100, { kind: "vin", title: a.name, line: `${a.region}, ${a.colors.map((c) => COLORS.find((x) => x.id === c)!.one.toLowerCase()).join(", ")}`, color: a.colors[0] })
    else if (!known)
      // Pas dans le nom : peut-être dans les cépages.
      for (const color of a.colors) {
        const grape = guideFor({ appellation: a.name, region: a.region, color }).grapes.findIndex((g) => at(g) === 0)
        if (grape < 0) continue
        add(6 + grape + a.name.length / 100, { kind: "vin", title: a.name, line: `${a.region}, ${guideFor({ appellation: a.name, region: a.region, color }).grapes.join(", ").toLowerCase()}`, color })
        break
      }
  }
  return hits.sort((a, b) => a.score - b.score).slice(0, limit).map((h) => h.hit)
}
