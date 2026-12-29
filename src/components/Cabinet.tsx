import type { Layout } from "@/lib/cellar"
import { bottlesLabel, themeLabel, type Cellar } from "@/lib/wine"
import { BottleEnd, EmptySlot } from "./Bottle"

type Props = { cellar: Cellar; layout: Layout; onOpen?: (shelfId: string, rect: DOMRect) => void }

/** La cave vitrée. Sans `onOpen`, c'est un simple aperçu. */
export function Cabinet({ cellar, layout, onOpen }: Props) {
  return (
    <div
      className="mx-auto w-full rounded-[18px] bg-gradient-to-b from-[#3a3735] to-[#1b1918] p-2 shadow-[0_24px_48px_-20px_rgb(40_20_20/.55)] sm:p-2.5"
      style={{ maxWidth: cellar.cols * 76 + 56 }}
    >
      <div className="cave-interior relative overflow-hidden rounded-xl px-2.5 pt-3 pb-3 shadow-[inset_0_0_0_1px_rgb(255_255_255/.07),inset_0_0_40px_#000] sm:px-4">
        <div className="absolute inset-x-6 top-0 h-[3px] rounded-full bg-[#ffe3b8] opacity-80 blur-[2px]" />
        {cellar.shelves.map((shelf) => {
          const slots = layout.shelves.get(shelf.id) ?? []
          const label = themeLabel(shelf.theme)
          const content = (
            <>
              <span
                className="grid items-end px-1 transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-active:scale-[1.02]"
                style={{ gridTemplateColumns: `repeat(${cellar.cols}, minmax(0, 1fr))`, columnGap: "4%" }}
              >
                {Array.from({ length: cellar.cols }, (_, i) =>
                  slots[i] ? <BottleEnd key={slots[i].key} color={slots[i].wine.color} /> : <EmptySlot key={i} />,
                )}
              </span>
              <span className="wood -mt-px flex h-7 items-center justify-between rounded-[3px] px-2.5 text-[13px] leading-none font-semibold text-[#1d120a]">
                <span className="truncate">{label}</span>
                <span className="tabular-nums">{slots.length || ""}</span>
              </span>
            </>
          )
          const box = "group mt-2 block w-full text-left"
          return onOpen ? (
            <button
              key={shelf.id}
              type="button"
              aria-label={`Ouvrir l'étagère ${label}, ${bottlesLabel(slots.length).toLowerCase()}`}
              onClick={(e) => onOpen(shelf.id, e.currentTarget.getBoundingClientRect())}
              className={`${box} rounded-md outline-offset-2 focus-visible:outline-2 focus-visible:outline-[#ffe3b8]`}
            >
              {content}
            </button>
          ) : (
            <div key={shelf.id} className={box}>
              {content}
            </div>
          )
        })}
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(112deg,transparent_18%,rgb(255_255_255/.055)_18.2%_34%,transparent_34.2%_40%,rgb(255_255_255/.035)_40.2%_45%,transparent_45.2%)]" />
      </div>
    </div>
  )
}
