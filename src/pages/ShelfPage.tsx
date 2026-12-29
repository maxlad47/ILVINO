import { X } from "lucide-react"
import { motion, useReducedMotion } from "motion/react"
import { useEffect, useRef, useState } from "react"
import { Bottle } from "@/components/Bottle"
import { BottlePicker } from "@/components/BottlePicker"
import { shelfClip } from "@/components/shelfRect"
import { Button } from "@/components/ui/button"
import { layout } from "@/lib/cellar"
import { sheetOf, VERDICTS } from "@/lib/sheet"
import { back, go } from "@/lib/router"
import { bottlesLabel, SHOW, themeLabel, type Cellar, type Wine } from "@/lib/wine"

export const TRAY = "a-ranger"

/** L'étagère tirée vers soi : chaque vin debout, une fois, avec son nombre de bouteilles. */
export function ShelfPage({ id, cellar, wines, covered }: { id: string; cellar: Cellar; wines: Wine[]; covered: boolean }) {
  const reduced = useReducedMotion()
  const closed = { clipPath: shelfClip() }
  const open = { clipPath: "inset(0px 0px 0px 0px round 0px)" }
  const title = useRef<HTMLHeadingElement>(null)

  const l = layout(cellar, wines)
  const show = id === SHOW
  // Vitrine vide : on choisit tout de suite.
  const [picking, setPicking] = useState(show && !l.shelves.get(SHOW)?.length)
  const slots = id === TRAY ? l.tray : (l.shelves.get(id) ?? [])
  const shelf = cellar.shelves.find((s) => s.id === id)
  const label = shelf ? themeLabel(shelf.theme) : "À ranger"
  const groups = new Map<string, { wine: Wine; count: number }>()
  for (const { wine } of slots) groups.set(wine.id, { wine, count: (groups.get(wine.id)?.count ?? 0) + 1 })

  useEffect(() => title.current?.focus(), [])
  useEffect(() => {
    if (covered || picking) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && back()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [covered, picking])

  return (
    <motion.main
      className="studio fixed inset-0 z-30 flex flex-col text-foreground"
      inert={covered}
      initial={reduced ? { opacity: 0 } : closed}
      animate={reduced ? { opacity: 1 } : open}
      exit={reduced ? { opacity: 0 } : closed}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
    >
      <header className="mx-auto flex w-full max-w-6xl items-start justify-between px-6 pt-[calc(1.25rem+env(safe-area-inset-top))] lg:px-8 lg:pt-10">
        <div>
          <h1 ref={title} tabIndex={-1} className="text-[2.125rem] leading-[1.1] outline-none lg:text-6xl">{label}</h1>
          <p className="mt-1.5 text-lg text-muted-foreground">{bottlesLabel(slots.length)}</p>
        </div>
        <div className="-mr-1 flex shrink-0 gap-2.5">
          {groups.size > 0 && id !== TRAY && (
            <Button variant="ghost" size="sm" className="glass text-base" aria-label={show ? "Changer la vitrine" : "Poser d'autres bouteilles ici"} onClick={() => setPicking(true)}>{show ? "Changer" : "Remplir"}</Button>
          )}
          <Button variant="ghost" size="icon" className="glass" aria-label="Fermer l'étagère" onClick={() => back()}>
            <X className="!size-6" />
          </Button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col justify-center">
        {groups.size === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
            <p className="text-lg text-muted-foreground">{show ? "Ta vitrine est vide. Choisis tes plus belles bouteilles." : "Cette étagère est vide."}</p>
            {id !== TRAY && (
              <div className="flex flex-col items-center gap-3">
                <Button onClick={() => setPicking(true)}>Choisir dans ma cave</Button>
                {!show && <Button variant="ghost" onClick={() => go("/ajouter")}>Ajouter une nouvelle bouteille</Button>}
              </div>
            )}
          </div>
        ) : (
          <motion.ul
            layoutScroll
            className="flex snap-x snap-mandatory scroll-px-6 items-start gap-7 overflow-x-auto px-6 pt-6 [scrollbar-width:none] sm:gap-10 lg:px-8 [&>:first-child]:ml-auto [&>:last-child]:mr-auto"
          >
            {[...groups.values()].map(({ wine, count }, i) => (
              <motion.li
                key={wine.id}
                className="shrink-0 snap-start"
                initial={{ y: 40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.12 + Math.min(i, 6) * 0.04, type: "spring", stiffness: 260, damping: 26 }}
              >
                <button
                  type="button"
                  aria-label={`${wine.name}${wine.vintage ? ` ${wine.vintage}` : ""}, ${bottlesLabel(count).toLowerCase()}`}
                  onClick={() => go(`/etagere/${id}/${wine.id}`)}
                  className="block rounded-lg outline-offset-4 transition-transform duration-300 hover:-translate-y-2 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <motion.div layoutId={`bottle-${wine.id}`}>
                    <Bottle wine={wine} className="reflet w-[clamp(6.75rem,min(35vw,15.5dvh),11rem)]" />
                  </motion.div>
                  <span className="mt-[max(4.5rem,9dvh)] block max-w-[clamp(6.75rem,min(35vw,15.5dvh),11rem)] text-center text-[15px] leading-snug">
                    <span className="line-clamp-3 font-medium [overflow-wrap:anywhere]">{wine.name}</span>
                    <span className="block text-muted-foreground tabular-nums">{[wine.vintage, count > 1 && `× ${count}`].filter(Boolean).join("  ")}</span>
                    <Status wine={wine} />
                  </span>
                </button>
              </motion.li>
            ))}
          </motion.ul>
        )}
        <div className="h-[calc(3dvh+env(safe-area-inset-bottom))] shrink-0" />
      </div>
      {id !== TRAY && <BottlePicker shelfId={id} cellar={cellar} wines={wines} open={picking} onClose={() => setPicking(false)} />}
    </motion.main>
  )
}

function Status({ wine }: { wine: Wine }) {
  const { verdict } = sheetOf(wine)
  return verdict && <span className={verdict === "vite" ? "block text-[#ff9f0a]" : "block text-muted-foreground"}>{VERDICTS[verdict]}</span>
}
