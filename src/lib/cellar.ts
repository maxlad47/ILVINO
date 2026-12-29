import { FRANCE, SHOW, type Cellar, type Theme, type Wine } from "./wine"

export const MIN_COLS = 3
export const MAX_COLS = 12
export const MAX_SHELVES = 12

type Placeable = Pick<Wine, "color" | "country" | "region">

/** Plus le thème est précis, plus il l'emporte ; 0 = la bouteille n'a rien à y faire. */
export function themeScore(theme: Theme, wine: Placeable): number {
  // La vitrine se remplit à la main, jamais toute seule.
  if (theme === "show") return 0
  if (theme === "free") return 1
  if (theme === "foreign") return wine.country !== FRANCE ? 3 : 0
  if (theme.startsWith("region:")) return wine.country === FRANCE && theme.slice(7) === wine.region ? 3 : 0
  return theme.slice(6) === wine.color ? 2 : 0
}

/** Toute cave a sa vitrine, tout en haut ; celles d'avant la reçoivent à la lecture. */
export const withShow = (cellar: Cellar): Cellar =>
  cellar.shelves.some((s) => s.id === SHOW) ? cellar : { ...cellar, shelves: [{ id: SHOW, theme: "show" }, ...cellar.shelves] }

export type Slot = { wine: Wine; key: string }
export type Layout = { shelves: Map<string, Slot[]>; tray: Slot[]; total: number }

/** Répartit chaque bouteille ; ce qui dépasse ou vise une étagère disparue va « à ranger ». */
export function layout(cellar: Cellar, wines: Wine[]): Layout {
  const shelves = new Map<string, Slot[]>(cellar.shelves.map((s) => [s.id, []]))
  const tray: Slot[] = []
  let total = 0
  for (const wine of [...wines].sort((a, b) => a.createdAt - b.createdAt)) {
    wine.bottles.forEach((shelfId, i) => {
      total++
      const slot = { wine, key: `${wine.id}-${i}` }
      const row = shelves.get(shelfId)
      if (row && row.length < cellar.cols) row.push(slot)
      else tray.push(slot)
    })
  }
  return { shelves, tray, total }
}

export function freeSlots(cellar: Cellar, wines: Wine[]): Map<string, number> {
  const { shelves } = layout(cellar, wines)
  return new Map(cellar.shelves.map((s) => [s.id, cellar.cols - shelves.get(s.id)!.length]))
}

/** Choisit une étagère pour `count` bouteilles. `free` est mis à jour. */
export function place(wine: Placeable, count: number, cellar: Cellar, free: Map<string, number>): string[] {
  const candidates = cellar.shelves
    .map((s) => ({ id: s.id, score: themeScore(s.theme, wine) }))
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
  return Array.from({ length: count }, () => {
    const target = candidates.find((c) => free.get(c.id)! > 0)
    if (!target) return ""
    free.set(target.id, free.get(target.id)! - 1)
    return target.id
  })
}

/**
 * Range les bouteilles sans place. Avec `previous`, réexamine aussi celles des
 * étagères dont le thème vient de changer. Renvoie seulement les vins modifiés.
 */
export function tidy(cellar: Cellar, wines: Wine[], previous?: Cellar): Wine[] {
  const known = new Map(cellar.shelves.map((s) => [s.id, s.theme]))
  const before = new Map(previous?.shelves.map((s) => [s.id, s.theme]))
  const kept = new Map(cellar.shelves.map((s) => [s.id, 0]))
  const sorted = [...wines].sort((a, b) => a.createdAt - b.createdAt)

  const staying = sorted.map((wine) =>
    wine.bottles.map((id) => {
      const theme = known.get(id)
      if (theme === undefined) return ""
      const themeChanged = before.has(id) && before.get(id) !== theme
      if (themeChanged && themeScore(theme, wine) === 0) return ""
      if (kept.get(id)! >= cellar.cols) return ""
      kept.set(id, kept.get(id)! + 1)
      return id
    }),
  )

  const free = new Map(cellar.shelves.map((s) => [s.id, cellar.cols - kept.get(s.id)!]))
  return sorted.flatMap((wine, i) => {
    const homeless = staying[i].filter((id) => !id).length
    const bottles = [...staying[i].filter(Boolean), ...place(wine, homeless, cellar, free)]
    return bottles.join() === wine.bottles.join() ? [] : [{ ...wine, bottles }]
  })
}

/** Déplace les bouteilles de `from` vers `to`, dans la limite des places libres. */
export function move(wine: Wine, from: string, to: string, room: number): Wine {
  let left = room
  return {
    ...wine,
    bottles: wine.bottles.map((id) => (id === from && from !== to && left > 0 ? (left--, to) : id)),
  }
}

/** Met une bouteille en vitrine : celle de l'étagère ouverte d'abord. Vitrine pleine : rien ne change. */
export function showOff(wine: Wine, from: string, cellar: Cellar, wines: Wine[]): Wine {
  if (!freeSlots(cellar, wines).get(SHOW)) return wine
  const at = wine.bottles.indexOf(from)
  const i = at >= 0 && from !== SHOW ? at : wine.bottles.findIndex((id) => id !== SHOW)
  return { ...wine, bottles: wine.bottles.map((id, j) => (j === i ? SHOW : id)) }
}

/** Range une bouteille de la vitrine à sa place habituelle. */
export function putBack(wine: Wine, cellar: Cellar, wines: Wine[]): Wine {
  const i = wine.bottles.lastIndexOf(SHOW)
  if (i < 0) return wine
  const [target] = place(wine, 1, cellar, freeSlots(cellar, wines))
  return { ...wine, bottles: wine.bottles.map((id, j) => (j === i ? target : id)) }
}

/** Ajuste la quantité : range les nouvelles bouteilles, retire les dernières. */
export function resize(wine: Wine, count: number, cellar: Cellar, wines: Wine[]): Wine {
  const kept = wine.bottles.slice(0, count)
  if (count <= wine.bottles.length) return { ...wine, bottles: kept }
  return {
    ...wine,
    bottles: [...kept, ...place(wine, count - kept.length, cellar, freeSlots(cellar, wines))],
  }
}

export function removeOne(wine: Wine, shelfId: string): Wine {
  const at = wine.bottles.lastIndexOf(shelfId)
  const i = at >= 0 ? at : wine.bottles.length - 1
  return { ...wine, bottles: wine.bottles.filter((_, j) => j !== i) }
}

export const DEFAULT_THEMES: Theme[] = [
  "region:Bordeaux",
  "region:Bourgogne",
  "color:rouge",
  "color:blanc",
  "color:bulles",
  "free",
]
