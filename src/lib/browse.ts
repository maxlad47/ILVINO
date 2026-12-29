import { normalize } from "@/data/appellations"
import { sheetOf, type Verdict } from "./sheet"
import { COLORS, type Wine } from "./wine"

/** Tous les mots tapés doivent se retrouver quelque part dans la fiche. */
export function matches(w: Wine, query: string) {
  const text = ` ${normalize([w.name, w.producer, w.appellation, w.region, w.country, w.vintage, w.location, COLORS.find((c) => c.id === w.color)?.many, sheetOf(w).grapes.join(" ")].filter(Boolean).join(" "))}`
  return normalize(query).split(" ").every((word) => text.includes(word ? ` ${word}` : ""))
}

/** Dernière ligne droite : l'apogée est passée, ou finit cette année ou la suivante. */
export function isUrgent(w: Wine, year = new Date().getFullYear()) {
  const { verdict, to } = sheetOf(w, year)
  return verdict === "vite" || (verdict === "boire" && to !== null && to - year <= 1)
}

/** Ce qui presse d'abord, puis par fin d'apogée ; sans repère, à la fin. */
export const byUrgency = (wines: Wine[], year = new Date().getFullYear()) => {
  const end = new Map(wines.map((w) => [w.id, sheetOf(w, year).to ?? Infinity]))
  return [...wines].sort((a, b) => (end.get(a.id)! === end.get(b.id)! ? a.name.localeCompare(b.name, "fr") : end.get(a.id)! - end.get(b.id)!))
}

export type Filter = "toutes" | "bientot" | Verdict
export const inFilter = (w: Wine, f: Filter) => f === "toutes" || (f === "bientot" ? isUrgent(w) : sheetOf(w).verdict === f)
