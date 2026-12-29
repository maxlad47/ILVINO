import type { Layout } from "@/lib/cellar"
import { bottlesLabel, themeLabel, type Cellar } from "@/lib/wine"
import { BottleEnd, EmptySlot } from "./Bottle"

type Props = { cellar: Cellar; layout: Layout; onOpen?: (shelfId: string, rect: DOMRect) => void }

/** La cave vitrée. Sans `onOpen`, c'est un simple aperçu. */
export function Cabinet({ cellar, layout, onOpen }: Props) {
  return (
    <div
      className="mx-auto w-full rounded-[14px] bg-[linear-gradient(135deg,#34302d,#0e0c0b_30%,#191615_65%,#050404)] p-2.5 shadow-[0_0_0_1px_#000,inset_0_0_0_1px_rgb(255_235_200/.16),0_40px_60px_-12px_rgb(0_0_0/.9),0_10px_24px_rgb(0_0_0/.7)] sm:p-3"
      style={{ maxWidth: cellar.cols * 78 + 60 }}
    >
      <div className="cave-interior relative overflow-hidden rounded-[6px] px-2.5 pt-3 pb-3 shadow-[0_0_0_1.5px_#b88d4d,0_0_0_2.5px_#2a1a08] sm:px-4">
        <div className="absolute inset-0 shadow-[inset_0_0_36px_6px_rgb(0_0_0/.8)]" />
        <div className="absolute inset-x-3 top-0 h-[2px] bg-[#fff0d0] shadow-[0_0_14px_4px_rgb(255_196_110/.75)]" />
        {cellar.shelves.map((shelf) => {
          const slots = layout.shelves.get(shelf.id) ?? []
          const label = themeLabel(shelf.theme)
          const content = (
            <>
              <span
                className="grid items-end bg-[radial-gradient(65%_100%_at_50%_0%,rgb(255_178_92/.2),transparent)] px-1 pt-4 transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-active:scale-[1.02]"
                style={{ gridTemplateColumns: `repeat(${cellar.cols}, minmax(0, 1fr))`, columnGap: "4%" }}
              >
                {Array.from({ length: cellar.cols }, (_, i) =>
                  slots[i] ? <BottleEnd key={slots[i].key} color={slots[i].wine.color} /> : <EmptySlot key={i} />,
                )}
              </span>
              <span className="wood relative -mt-px flex h-8 items-center justify-between rounded-[2px] px-2">
                <span className="brass truncate rounded-[3px] px-2.5 text-[13px] leading-5 font-semibold">{label}</span>
                <span className="pr-1 text-sm font-medium text-[#f7e6c8] tabular-nums [text-shadow:0_1px_2px_#000]">{slots.length || ""}</span>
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
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(112deg,transparent_18%,rgb(255_244_225/.05)_18.2%_34%,transparent_34.2%_40%,rgb(255_255_255/.035)_40.2%_45%,transparent_45.2%)]" />
      </div>
    </div>
  )
}
