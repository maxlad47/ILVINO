import { guideFor } from "@/data/guide"
import type { Wine } from "./wine"

/** Fiche rédigée pour ce vin précis par la lecture d'étiquette. Années d'apogée réelles. */
export type Sheet = {
  from: number | null
  to: number | null
  temp: string
  open: string
  aromas: string[]
  dishes: string[]
  grapes: string[]
  about: string
}

export type Verdict = "garder" | "boire" | "vite"
export const VERDICTS: Record<Verdict, string> = { garder: "À garder", boire: "À boire", vite: "À boire vite" }

export type WineSheet = Sheet & { verdict: Verdict | null; advice: string; precise: boolean }

export function sheetOf(wine: Wine, year = new Date().getFullYear()): WineSheet {
  const guide = guideFor(wine)
  const own = wine.sheet
  let from = own?.from ?? null
  let to = own?.to ?? null
  if ((from === null || to === null) && guide.drink && wine.vintage) {
    from = wine.vintage + guide.drink[0]
    to = wine.vintage + guide.drink[1]
  }

  let verdict: Verdict | null = null
  let advice = ""
  if (from !== null && to !== null) {
    verdict = year < from ? "garder" : year <= to ? "boire" : "vite"
    advice =
      verdict === "garder" ? `Meilleur à partir de ${from}` : verdict === "boire" ? `À son meilleur jusqu'en ${to}` : `Son meilleur moment allait jusqu'en ${to}`
  } else if (!wine.vintage && wine.color === "bulles") {
    // Les bulles sans année sont vendues prêtes à boire.
    verdict = "boire"
    advice = "Sans année : à ouvrir dans les 3 ans après l'achat"
  } else if (!wine.vintage) {
    advice = "Ajoute le millésime pour savoir quand l'ouvrir"
  }

  const pick = (a: string[] | undefined, b: string[]) => (a?.length ? a : b)
  return {
    from, to, verdict, advice,
    precise: Boolean(own),
    temp: own?.temp || guide.temp,
    open: own?.open || guide.open,
    aromas: pick(own?.aromas, guide.aromas),
    dishes: pick(own?.dishes, guide.dishes),
    grapes: pick(own?.grapes, guide.grapes),
    about: own?.about || guide.origin,
  }
}
