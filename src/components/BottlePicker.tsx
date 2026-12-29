import { Check, Plus } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { normalize } from "@/data/appellations"
import { Bottle } from "@/components/Bottle"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { matches } from "@/lib/browse"
import { freeSlots, move, putBack, showOff } from "@/lib/cellar"
import { go } from "@/lib/router"
import { saveWine } from "@/lib/store"
import { bottlesLabel, plural, SHOW, themeLabel, type Cellar, type Wine } from "@/lib/wine"
import { cn } from "@/lib/utils"

type Props = { shelfId: string; cellar: Cellar; wines: Wine[]; open: boolean; onClose: () => void }

/** Choisir parmi ses bouteilles celles à poser sur l'étagère, ou à montrer en vitrine. */
export function BottlePicker({ shelfId, cellar, wines, open, onClose }: Props) {
  const [query, setQuery] = useState("")
  const show = shelfId === SHOW
  const room = freeSlots(cellar, wines).get(shelfId) ?? 0
  const label = themeLabel(cellar.shelves.find((s) => s.id === shelfId)?.theme ?? "free")
  const mine = wines.filter((w) => w.bottles.length)
  const found = mine.filter((w) => matches(w, query)).sort((a, b) => a.name.localeCompare(b.name, "fr"))

  async function pick(wine: Wine) {
    const here = wine.bottles.filter((id) => id === shelfId).length
    if (show && here) return saveWine(putBack(wine, cellar, wines))
    if (!room) return void toast(show ? "La vitrine est pleine. Retire une bouteille d'abord." : "Cette étagère est pleine.")
    if (show) return saveWine(showOff(wine, "", cellar, wines))
    // La vitrine ne se vide pas pour remplir une étagère.
    const from = wine.bottles.find((id) => id !== shelfId && id !== SHOW)
    if (from !== undefined) await saveWine(move(wine, from, shelfId, 1))
  }

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="bottom" className="flex h-[86dvh] flex-col px-4" onOpenAutoFocus={(e) => e.preventDefault()}>
        <SheetHeader className="px-2 pr-12 text-left">
          <SheetTitle>{show ? "Ta vitrine" : `Étagère ${label}`}</SheetTitle>
          <SheetDescription>{show ? "Touche les bouteilles à montrer tout en haut, de face." : "Touche une bouteille pour la poser ici."} {plural(room, "place libre", "places libres")}.</SheetDescription>
        </SheetHeader>
        {mine.length > 6 && <Input type="search" aria-label="Chercher une bouteille" placeholder="Chercher" value={query} onChange={(e) => setQuery(e.target.value)} className="mt-4 shrink-0" />}
        <ul className="mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {found.map((w) => {
            const here = w.bottles.filter((id) => id === shelfId).length
            const done = !show && !w.bottles.some((id) => id !== shelfId && id !== SHOW)
            return (
              <li key={w.id}>
                <button
                  type="button"
                  aria-pressed={here > 0}
                  disabled={done}
                  onClick={() => void pick(w)}
                  className="flex min-h-20 w-full items-center gap-4 rounded-2xl px-2 py-2 text-left hover:bg-white/6 focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <Bottle wine={w} className="w-5 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium [overflow-wrap:anywhere]">{w.name} <span className="font-normal text-muted-foreground">{w.vintage}</span></span>
                    <span className="block text-[15px] text-muted-foreground">{w.producer && normalize(w.producer) !== normalize(w.name) && `${w.producer}, `}{here ? `${bottlesLabel(here)} ${show ? "en vitrine" : "ici"}` : bottlesLabel(w.bottles.length)}</span>
                  </span>
                  <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", here && (show || done) ? "bg-foreground text-black" : "bg-white/12")}>
                    {here && (show || done) ? <Check className="size-5" /> : <Plus className="size-5" />}
                  </span>
                </button>
              </li>
            )
          })}
          {!found.length && <li className="px-2 py-8 text-center text-muted-foreground">{mine.length ? "Aucune bouteille à ce nom." : "Ta cave est encore vide."}</li>}
        </ul>
        {mine.length ? (
          <Button className="mt-3 w-full shrink-0" onClick={onClose}>Terminé</Button>
        ) : (
          <Button className="mt-3 w-full shrink-0" onClick={() => go("/ajouter")}>Ajouter une bouteille</Button>
        )}
      </SheetContent>
    </Sheet>
  )
}
