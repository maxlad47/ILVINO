import { normalize } from "@/data/appellations"
import { distance, placeNamed, squash, type Reading } from "./label"

/** Ressemblance de deux noms, de 0 à 1. */
export function likeness(a: string, b: string) {
  const [x, y] = [squash(a), squash(b)]
  return x && y ? 1 - distance(x, y) / Math.max(x.length, y.length) : 0
}

function most<T>(values: T[]): T | undefined {
  const count = new Map<T, number>()
  for (const v of values) count.set(v, (count.get(v) ?? 0) + 1)
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0]
}

/** Plusieurs images de la même étiquette : garde ce qui revient le plus souvent. */
export function vote(all: Reading[]): Reading {
  if (all.length < 2) return all[0]
  const named = all.filter((r) => r.name)
  // Le nom le plus proche de tous les autres : une lettre mal lue sur une image est corrigée par les suivantes.
  const support = (r: Reading) => named.reduce((sum, o) => sum + (o === r ? 0 : likeness(r.name, o.name) ** 2 + (squash(o.name) === squash(r.name) ? 1 : 0)), r.sure ? 0.8 : 0)
  const best = named.map((r) => ({ r, s: support(r) })).sort((a, b) => b.s - a.s)[0]?.r ?? all[0]
  const same = named.filter((r) => squash(r.name) === squash(best.name))
  const appellation = most(all.map((r) => r.appellation).filter(Boolean)) ?? ""
  const from = (best.appellation === appellation && best) || all.find((r) => r.appellation === appellation) || best
  const rival = named.some((r) => r.sure && likeness(r.name, best.name) < 0.8)
  return {
    name: best.name,
    producer: most(same.map((r) => r.producer).filter(Boolean)) ?? best.producer,
    vintage: most(all.map((r) => r.vintage).filter((v) => v !== null)) ?? null,
    color: from.color ?? most(all.map((r) => r.color).filter((c) => c !== null)) ?? null,
    country: from.country, region: from.region, appellation,
    sure: !rival && same.length > 1 && same.some((r) => r.sure),
  }
}

/** Inutile de lire l'image suivante : tout est net, ou deux images disent la même chose. Chaque image coûte plusieurs secondes. */
export function enough(all: Reading[]): boolean {
  const last = all[all.length - 1]
  if (all.length === 1) return last.sure && !!last.name && !!last.vintage && !!last.appellation
  return !!last.name && all.slice(0, -1).some((r) => r.name === last.name && r.vintage === last.vintage && r.appellation === last.appellation)
}

/** Bouteille connue par son code-barres : « code|appellation|nom|autre nom ». */
export type Known = { appellation: string; names: string[] }

export function findCode(list: string[], code: string): Known | undefined {
  const key = `${code.replace(/^0+/, "")}|`
  const [, appellation, ...names] = list.find((l) => l.startsWith(key))?.split("|") ?? []
  return appellation === undefined ? undefined : { appellation, names }
}

/** Le code-barres corrige les lettres et complète ce qui manque. La base est écrite par des bénévoles : elle ne contredit pas une lecture nette. */
export function complete(r: Reading, known: Known): Reading {
  const out = { ...r }
  // « Don Luciano » est dans « Vino Don Luciano Espumoso » : la lecture est confirmée, sous sa forme courte.
  const read = squash(r.name)
  if (read.length > 4 && known.names.some((n) => squash(n).includes(read))) out.sure = true
  const twin = known.names.map((n) => ({ n, l: likeness(n, r.name) })).sort((a, b) => b.l - a.l)[0]
  if (out.sure) {
    // Nom déjà net ou confirmé : on n'y touche pas.
  } else if (r.name && twin && twin.l >= 0.65) {
    // Même nom à quelques lettres près : la base a la bonne orthographe, sauf si seuls les accents changent.
    if (twin.l < 1) out.name = twin.n
    out.sure = true
  } else if (known.names[0] && (!r.name || normalize(r.name) !== normalize(r.appellation)) && !/^(ch[âa]teau|domaine|clos|mas) /i.test(r.name)) out.name = known.names[0]
  if (out.name !== r.name && (!r.producer || squash(r.producer) === squash(r.name))) out.producer = /^(ch[âa]teau|domaine) /i.test(out.name) ? out.name : ""
  const place = !r.appellation && placeNamed(known.appellation)
  if (place) Object.assign(out, { appellation: place.name, region: place.region, country: place.country, color: r.color ?? (place.colors.length === 1 ? place.colors[0] : null) })
  if (!out.name) out.name = out.appellation
  return out
}
