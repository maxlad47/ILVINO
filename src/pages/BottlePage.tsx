import { X } from "lucide-react"
import { motion } from "motion/react"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Bottle } from "@/components/Bottle"
import { SheetPanel, VerdictCard } from "@/components/SheetPanel"
import { TastingSheet, type TastingInput } from "@/components/TastingSheet"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { freeSlots, layout, move, removeOne } from "@/lib/cellar"
import { usePhoto } from "@/lib/usePhoto"
import { back, go } from "@/lib/router"
import { drink, saveWine, undoDrink } from "@/lib/store"
import { bottlesLabel, COLORS, FRANCE, longDate, plural, themeLabel, type Cellar, type Wine } from "@/lib/wine"
import { TRAY } from "./ShelfPage"

const euros = (n: number) => n.toLocaleString("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: n % 1 ? 2 : 0 })

/** La bouteille venue devant soi. */
export function BottlePage({ shelfId, wine, cellar, wines }: { shelfId: string; wine: Wine; cellar: Cellar; wines: Wine[] }) {
  const [drinking, setDrinking] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)
  const photo = usePhoto(wine.photoId)

  useEffect(() => title.current?.focus(), [])
  useEffect(() => {
    // Une feuille ou un menu ouvert traite Échap lui-même.
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !e.defaultPrevented && back(`/etagere/${shelfId}`)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [shelfId])

  // Les bouteilles à ranger peuvent encore porter l'étagère qui débordait.
  const l = layout(cellar, wines)
  const here = (shelfId === TRAY ? l.tray : (l.shelves.get(shelfId) ?? [])).filter((s) => s.wine.id === wine.id)
  const slotIndex = here.length ? Number(here[here.length - 1].key.slice(wine.id.length + 1)) : wine.bottles.length - 1
  const storedShelf = wine.bottles[slotIndex] ?? ""
  const free = freeSlots(cellar, wines)

  const color = COLORS.find((c) => c.id === wine.color)!
  const facts: [string, string][] = [
    ["Producteur", wine.producer],
    ["Appellation", wine.appellation],
    ["Région", [wine.region, wine.country !== FRANCE && wine.country].filter(Boolean).join(", ")],
    ["Type", color.one],
    ["Format", wine.format === "Bouteille" ? "" : wine.format],
    ["Emplacement", wine.location],
    ["Prix", wine.price === null ? "" : euros(wine.price)],
    ["Achat", [wine.boughtFrom, wine.boughtAt && longDate(wine.boughtAt)].filter(Boolean).join(", ")],
    ["En cave", bottlesLabel(wine.bottles.length)],
  ]

  async function confirmDrink(input: TastingInput) {
    const id = crypto.randomUUID()
    const { name, vintage, producer, region } = wine
    const wasLastHere = here.length <= 1
    setDrinking(false)
    await drink(removeOne(wine, storedShelf), { id, wineId: wine.id, name, vintage, producer, region, color: wine.color, ...input })
    if (wasLastHere) back(`/etagere/${shelfId}`)
    toast("Dégustation ajoutée au journal", { action: { label: "Annuler", onClick: () => void undoDrink(wine, id) } })
  }

  async function moveTo(target: string) {
    const amount = Math.min(here.length, free.get(target) ?? 0)
    await saveWine(move(wine, storedShelf, target, amount))
    toast(`${bottlesLabel(amount)} sur l'étagère ${themeLabel(cellar.shelves.find((s) => s.id === target)!.theme)}`)
    back(`/etagere/${shelfId}`)
  }

  return (
    <motion.main
      className="fixed inset-0 z-40 overflow-y-auto overscroll-contain"
      exit={{ pointerEvents: "none" }}
    >
      <motion.div className="studio fixed inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.28 }} />
      <Button variant="ghost" size="icon" className="fixed top-[calc(1rem+env(safe-area-inset-top))] right-4 z-10 glass lg:top-8 lg:right-8" aria-label="Reposer la bouteille" onClick={() => back(`/etagere/${shelfId}`)}>
        <X className="!size-6" />
      </Button>
      <div className="relative mx-auto grid max-w-5xl px-6 pt-[calc(1.75rem+env(safe-area-inset-top))] pb-[calc(2.5rem+env(safe-area-inset-bottom))] lg:min-h-dvh lg:grid-cols-[2fr_3fr] lg:items-start lg:gap-16 lg:py-16">
        <motion.div layoutId={`bottle-${wine.id}`} className="mx-auto w-[min(44vw,15.5dvh)] lg:sticky lg:top-16 lg:w-[min(17rem,21dvh)]" transition={{ type: "spring", stiffness: 210, damping: 27 }}>
          <Bottle wine={wine} className="reflet" />
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.14 } }} exit={{ opacity: 0, transition: { duration: 0.12 } }}>
          <h1 ref={title} tabIndex={-1} className="mt-14 text-center text-[2.125rem] leading-[1.08] outline-none [overflow-wrap:anywhere] lg:mt-0 lg:text-left lg:text-6xl">
            {wine.name} {wine.vintage && <span className="font-normal text-muted-foreground">{wine.vintage}</span>}
          </h1>
          <VerdictCard wine={wine} />
          <div className="mt-6 flex flex-wrap justify-center gap-3 lg:justify-start">
            <Button onClick={() => setDrinking(true)}>Marquer comme bue</Button>
            <Button variant="outline" onClick={() => go(`/modifier/${wine.id}`)}>Modifier</Button>
          </div>
          <SheetPanel wine={wine} />
          <h2 className="mt-10 mb-3 text-xl">Ta bouteille</h2>
          <dl className="rounded-3xl bg-[#1c1c1e]/80 px-5">
            {facts.filter(([, v]) => v).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-6 border-b py-3.5">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="text-right">{v}</dd>
              </div>
            ))}
            <div className="flex items-center justify-between gap-6 py-1.5">
              <dt className="text-muted-foreground">Étagère</dt>
              <dd>
                <Select value={shelfId === TRAY ? "" : shelfId} onValueChange={(v) => void moveTo(v)}>
                  <SelectTrigger aria-label="Déplacer vers une autre étagère" className="h-11 w-auto border-0 bg-transparent px-0">
                    <SelectValue placeholder="Choisir" />
                  </SelectTrigger>
                  <SelectContent align="end">
                    {cellar.shelves.map((s) => (
                      <SelectItem key={s.id} value={s.id} disabled={s.id !== shelfId && !free.get(s.id)}>
                        {themeLabel(s.theme)}
                        {s.id !== shelfId && `, ${free.get(s.id) ? plural(free.get(s.id)!, "place") : "pleine"}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </dd>
            </div>
          </dl>
          {photo && <img src={photo} alt={`Photo de ${wine.name}`} className="mt-8 max-h-[70dvh] rounded-3xl" />}
        </motion.div>
      </div>
      {drinking && (
        <TastingSheet
          title="Alors, ce vin ?"
          description="Tout est facultatif."
          submitLabel="Ajouter au journal"
          onSubmit={(t) => void confirmDrink(t)}
          onClose={() => setDrinking(false)}
        />
      )}
    </motion.main>
  )
}
