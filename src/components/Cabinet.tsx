import type { Layout } from "@/lib/cellar"
import { bottlesLabel, themeLabel, type Cellar } from "@/lib/wine"
import { BottleEnd, EmptySlot } from "./Bottle"

type Props = { cellar: Cellar; layout: Layout; onOpen?: (shelfId: string, rect: DOMRect) => void }

/** La cave : verre noir, cadre titane, une lumière blanche par clayette. Sans `onOpen`, c'est un simple aperçu. */
export function Cabinet({ cellar, layout, onOpen }: Props) {
  return (
    <div
      className="mx-auto w-full rounded-[34px] bg-[linear-gradient(150deg,#8e8e93,#48484a_18%,#2c2c2e_50%,#3a3a3c_82%,#7c7c80)] p-[1.5px] shadow-[0_50px_90px_-30px_rgb(255_255_255/.09)]"
      style={{ maxWidth: cellar.cols * 80 + 56 }}
    >
      <div className="rounded-[32.5px] bg-black p-2">
        <div className="relative overflow-hidden rounded-[25px] bg-[#101012]">
          {cellar.shelves.map((shelf) => {
            const slots = layout.shelves.get(shelf.id) ?? []
            const label = themeLabel(shelf.theme)
            const content = (
              <>
                {/* Rampe LED, puis le halo qu'elle projette sur le fond. */}
                <span className="absolute inset-x-[12%] top-0 h-px bg-[linear-gradient(90deg,transparent,rgb(255_255_255/.75)_25%_75%,transparent)]" />
                <span className="absolute inset-0 bg-[radial-gradient(62%_85%_at_50%_0%,rgb(255_255_255/.26),transparent)] transition-opacity duration-300 group-active:opacity-50" />
                <span
                  className="relative grid items-end px-4 pt-4 transition-transform duration-500 ease-out group-hover:-translate-y-0.5 sm:px-5"
                  style={{ gridTemplateColumns: `repeat(${cellar.cols}, minmax(0, 1fr))`, columnGap: "3.5%" }}
                >
                  {Array.from({ length: cellar.cols }, (_, i) =>
                    slots[i] ? <BottleEnd key={slots[i].key} color={slots[i].wine.color} /> : <EmptySlot key={i} />,
                  )}
                </span>
                {/* Chant en aluminium */}
                <span className="relative mx-3 mt-px block h-[5px] rounded-full bg-[linear-gradient(#d1d1d6,#8e8e93_35%,#48484a)] shadow-[0_6px_10px_rgb(0_0_0/.8)]" />
                <span className="relative flex items-baseline justify-between px-5 pt-1.5 pb-2.5 text-[13px] leading-5">
                  <span className="truncate font-medium">{label}</span>
                  <span className="text-muted-foreground tabular-nums">{slots.length || ""}</span>
                </span>
              </>
            )
            const box = "group relative block w-full text-left"
            return onOpen ? (
              <button
                key={shelf.id}
                type="button"
                aria-label={`Ouvrir l'étagère ${label}, ${bottlesLabel(slots.length).toLowerCase()}`}
                onClick={(e) => onOpen(shelf.id, e.currentTarget.getBoundingClientRect())}
                className={`${box} rounded-2xl -outline-offset-4 focus-visible:outline-2 focus-visible:outline-ring`}
              >
                {content}
              </button>
            ) : (
              <div key={shelf.id} className={box}>
                {content}
              </div>
            )
          })}
          <div className="pointer-events-none absolute inset-0 rounded-[25px] bg-[linear-gradient(118deg,rgb(255_255_255/.055),transparent_32%)] shadow-[inset_0_0_0_1px_rgb(255_255_255/.05)]" />
        </div>
      </div>
    </div>
  )
}
