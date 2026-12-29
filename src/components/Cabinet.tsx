import { useReducedMotion } from "motion/react"
import { useEffect, useState } from "react"
import type { Layout } from "@/lib/cellar"
import { bottlesLabel, themeLabel, type Cellar } from "@/lib/wine"
import { cn } from "@/lib/utils"
import { Bottle, image, LyingBottle } from "./Bottle"

type Props = {
  cellar: Cellar
  layout: Layout
  /** Vrai tant qu'une étagère est tirée : la porte reste ouverte derrière. */
  open?: boolean
  onOpen?: (shelfId: string, rect: DOMRect) => void
}

// Cotes en cm, reprises de art/render.py : largeur d'une bouteille, hauteurs de clayette et de présentoir, chant.
const CELL = 9.5
const PITCH = 14
const TALL = 39
const RAIL = 3.95

/**
 * L'armoire à vin : châssis noir, bandeau inox, clayettes en hêtre. La première présente
 * ses bouteilles debout, les autres les gardent couchées. Sans `onOpen`, c'est un simple aperçu.
 */
export function Cabinet({ cellar, layout, open = false, onOpen }: Props) {
  const reduced = useReducedMotion()
  const [opening, setOpening] = useState(false)
  useEffect(() => {
    if (open) setOpening(false)
  }, [open])

  // Sur téléphone, le chant d'une cave très large est trop fin pour le texte : on y visse une plaquette.
  const plate = cellar.cols > 8 && "max-sm:mb-px max-sm:self-end max-sm:rounded-[3px] max-sm:bg-[#ecd3a4] max-sm:px-1.5 max-sm:py-[3px] max-sm:shadow-[0_1px_3px_#000]"

  function pull(id: string, el: HTMLElement) {
    if (opening) return
    const go = () => onOpen?.(id, el.getBoundingClientRect())
    if (reduced) return go()
    // La porte pivote, puis l'étagère vient.
    setOpening(true)
    setTimeout(go, 480)
  }

  return (
    <div className="mx-auto w-full" style={{ maxWidth: cellar.cols * 76 + 44 }}>
      <div className="relative" style={{ perspective: 1300, perspectiveOrigin: "40% 30%" }}>
        {/* Châssis */}
        <div className="rounded-[7px] bg-[linear-gradient(90deg,#2b2b2d,#0d0d0e_3%,#141415_50%,#0b0b0c_97%,#232325)] px-3.5 pt-3.5 pb-7 shadow-[inset_0_1px_0_rgb(255_255_255/.22),0_0_0_1px_#000,0_0_0_1.5px_rgb(255_255_255/.16),0_0_90px_rgb(255_255_255/.08)]">
          <div className="@container relative overflow-hidden rounded-[2px] bg-black shadow-[0_0_0_1px_#000,0_0_0_2px_rgb(255_255_255/.07)]">
            <div className="relative h-9 bg-cover bg-center shadow-[0_3px_8px_#000]" style={{ backgroundImage: `url(${image("steel")})` }}>
              {/* L'afficheur compte les bouteilles */}
              <span className="absolute top-1/2 left-1/2 grid h-[22px] min-w-13 -translate-1/2 place-items-center rounded-[3px] bg-[#050506] px-2.5 font-mono text-sm leading-none font-medium tracking-[.12em] text-[#dff1ff] tabular-nums shadow-[inset_0_0_0_1px_rgb(255_255_255/.12),inset_0_2px_4px_#000] [text-shadow:0_0_7px_rgb(150_210_255/.9)]" aria-hidden>
                {String(layout.total).padStart(2, "0")}
              </span>
            </div>
            {cellar.shelves.map((shelf, row) => {
              const slots = layout.shelves.get(shelf.id) ?? []
              const label = themeLabel(shelf.theme)
              const upright = row === 0
              const height = upright ? TALL : PITCH
              const content = (
                <>
                  <span className="flex h-full">
                    {Array.from({ length: cellar.cols }, (_, i) => (
                      <span key={slots[i]?.key ?? i} className="relative h-full flex-1">
                        {slots[i] &&
                          (upright ? (
                            <>
                              <span className="absolute bottom-[9.8%] left-[4%] h-[4.5%] w-[104%] rounded-[50%] bg-black/80 blur-[3px]" />
                              <Bottle wine={slots[i].wine} className="absolute bottom-[11.4%] -left-[3.8%] w-[107.6%]" />
                            </>
                          ) : (
                            <LyingBottle color={slots[i].wine.color} />
                          ))}
                      </span>
                    ))}
                  </span>
                  {/* Ombre portée par la clayette du dessus */}
                  <span className="absolute inset-x-0 top-0 h-[3.2cqw] bg-[linear-gradient(#000_12%,transparent)]" />
                  {/* Gravé dans le chant de la clayette */}
                  <span className="absolute inset-x-0 bottom-0 flex items-center justify-between px-2.5 text-[12px] leading-none font-semibold text-[#2e1804] [text-shadow:0_.5px_0_rgb(255_232_190/.55)] sm:text-[13px]" style={{ height: `${(RAIL / height) * 100}%` }}>
                    <span className={cn("truncate py-1", plate)}>{label}</span>
                    <span className={cn("tabular-nums", slots.length > 0 && plate)}>{slots.length || ""}</span>
                  </span>
                  <span className="pointer-events-none absolute inset-0 shadow-[inset_12px_0_14px_-8px_#000,inset_-12px_0_14px_-8px_#000] transition-colors duration-200 group-hover:bg-[#ffe9c4]/6" />
                </>
              )
              const box = "group relative block w-full overflow-hidden text-left"
              const style = {
                aspectRatio: `${cellar.cols * CELL} / ${height}`,
                background: `url(${image(upright ? "shelf-haut" : "shelf-bas")}) center / 100% 100%`,
              }
              return onOpen ? (
                <button
                  key={shelf.id}
                  type="button"
                  aria-label={`Ouvrir l'étagère ${label}, ${bottlesLabel(slots.length).toLowerCase()}`}
                  onClick={(e) => pull(shelf.id, e.currentTarget)}
                  className={cn(box, "-outline-offset-3 focus-visible:z-10 focus-visible:outline-3 focus-visible:outline-ring")}
                  style={style}
                >
                  {content}
                </button>
              ) : (
                <div key={shelf.id} className={box} style={style}>
                  {content}
                </div>
              )
            })}
          </div>
          {/* Grille d'aération */}
          <div className="absolute inset-x-[18%] bottom-2.5 h-2 rounded-[2px] bg-[repeating-linear-gradient(90deg,#000_0_3px,#29292b_3px_5px)]" />
        </div>
        <Door open={open || opening} />
        <div className="flex justify-between px-7" aria-hidden>
          {[0, 1].map((i) => (
            <span key={i} className="h-2 w-7 rounded-b-[3px] bg-[linear-gradient(#050505,#4a4a4d)]" />
          ))}
        </div>
      </div>
    </div>
  )
}

/** Porte vitrée, charnières à droite, poignée profilée à gauche. */
const Door = ({ open }: { open: boolean }) => (
  <div
    className="pointer-events-none absolute inset-x-0 top-0 bottom-2 origin-right transition-transform duration-[560ms] ease-[cubic-bezier(.45,.05,.25,1)]"
    style={{ transform: open ? "rotateY(82deg)" : "none" }}
    aria-hidden
  >
    <div className="absolute inset-0 rounded-[7px] border-[11px] border-b-[22px] border-[#111112] bg-[linear-gradient(115deg,rgb(255_255_255/.10),rgb(255_255_255/.035)_24%,transparent_24.3%_46%,rgb(255_255_255/.05)_46.3%_57%,transparent_57.3%)] shadow-[inset_0_0_0_1px_rgb(255_255_255/.12),0_0_0_1px_#000]" />
    <div className="absolute inset-0 rounded-[7px] shadow-[inset_0_1px_0_rgb(255_255_255/.28),inset_1px_0_0_rgb(255_255_255/.14),inset_-1px_0_0_rgb(255_255_255/.10)]" />
    <div className="absolute inset-y-0 left-0 w-[11px] rounded-l-[7px] bg-[repeating-linear-gradient(90deg,#050506_0_1px,#3f3f42_1px_2px,#1a1a1c_2px_3.5px)]" />
  </div>
)
