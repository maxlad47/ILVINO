import { useState } from "react"
import { Bottle } from "@/components/Bottle"
import { Page } from "@/components/Page"
import { Input } from "@/components/ui/input"
import { byUrgency, inFilter, matches, type Filter } from "@/lib/browse"
import { go, swap } from "@/lib/router"
import { sheetOf, VERDICTS } from "@/lib/sheet"
import { bottlesLabel, plural, themeLabel, type Cellar, type Wine } from "@/lib/wine"
import { TRAY } from "./ShelfPage"

const FILTERS: { id: Filter; label: string }[] = [
  { id: "toutes", label: "Toutes" },
  { id: "bientot", label: "À ouvrir bientôt" },
  { id: "boire", label: "À boire" },
  { id: "garder", label: "À garder" },
]
// Gardé quand on revient d'une bouteille.
let lastQuery = ""

/** Toutes les bouteilles, en liste : chercher, et savoir quoi ouvrir. */
export function BottlesPage({ start, cellar, wines }: { start?: string; cellar: Cellar; wines: Wine[] }) {
  const filter = FILTERS.find((f) => f.id === start)?.id ?? "toutes"
  const [query, setQuery] = useState(() => (filter === "toutes" ? lastQuery : ""))
  lastQuery = query
  const mine = wines.filter((w) => w.bottles.length)
  const found = byUrgency(mine.filter((w) => inFilter(w, filter) && matches(w, query)))
  const count = found.reduce((n, w) => n + w.bottles.length, 0)
  const worth = found.reduce((n, w) => n + (w.price ?? 0) * w.bottles.length, 0)
  const shelfOf = (id: string) => {
    const s = cellar.shelves.find((x) => x.id === id)
    return s ? themeLabel(s.theme) : "À ranger"
  }
  return (
    <Page title="Mes bouteilles">
      <Input type="search" aria-label="Chercher dans ma cave" placeholder="Nom, région, cépage, année…" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div role="group" aria-label="Filtrer" className="-mx-5 mt-4 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none]">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filter === f.id}
            onClick={() => swap(`/bouteilles/${f.id}`)}
            className="min-h-11 shrink-0 rounded-full bg-white/10 px-4 text-[15px] font-medium transition-colors hover:bg-white/16 focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring aria-pressed:bg-foreground aria-pressed:text-black"
          >
            {f.label}
          </button>
        ))}
      </div>
      <p role="status" className="mt-5 px-1 text-muted-foreground">
        {found.length ? [bottlesLabel(count), worth > 0 && `${Math.round(worth).toLocaleString("fr-FR")} € d'après tes prix`].filter(Boolean).join(", ") : filter === "bientot" && !query ? "Rien ne presse : profite tranquillement." : mine.length ? "Aucune bouteille ne correspond." : "Ta cave est encore vide."}
      </p>
      {found.length > 0 && (
        <ul className="mt-3 overflow-hidden rounded-3xl bg-card">
          {found.map((w) => {
            const s = sheetOf(w)
            const where = [...new Set(w.bottles.map(shelfOf))]
            return (
              <li key={w.id} className="border-b last:border-0">
                <button type="button" onClick={() => go(`/etagere/${cellar.shelves.some((x) => x.id === w.bottles[0]) ? w.bottles[0] : TRAY}/${w.id}`)} className="flex w-full items-center gap-4 px-5 py-3 text-left hover:bg-white/4 focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring">
                  <Bottle wine={w} className="w-6 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium [overflow-wrap:anywhere]">{w.name} <span className="font-normal text-muted-foreground tabular-nums">{w.vintage}</span></span>
                    <span className="block text-[15px] text-muted-foreground">{[w.bottles.length > 1 && plural(w.bottles.length, "bouteille"), where.join(", ")].filter(Boolean).join(" · ")}</span>
                    {s.verdict && (
                      <span className={s.verdict === "vite" || inFilter(w, "bientot") ? "block text-[15px] text-[#ff9f0a]" : "block text-[15px] text-muted-foreground"}>
                        {VERDICTS[s.verdict]}{s.to !== null && (s.verdict === "garder" ? `, dès ${s.from}` : s.verdict === "boire" ? `, jusqu'en ${s.to}` : "")}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </Page>
  )
}
