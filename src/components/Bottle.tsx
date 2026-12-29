import type { Color, Wine } from "@/lib/wine"
import { cn } from "@/lib/utils"

// Images calculées par art/render.py.
const files = import.meta.glob<string>("../assets/*.webp", { eager: true, query: "?url", import: "default" })
const image = (name: string) => files[`../assets/${name}.webp`]

/** Bouteille couchée, goulot vers soi. */
export const BottleEnd = ({ color }: { color: Color }) => (
  <img src={image(`end-${color}`)} alt="" draggable={false} className="block aspect-square w-full drop-shadow-[0_4px_4px_rgb(0_0_0/.7)]" />
)

/** Berceau en laiton d'une place libre. */
export const EmptySlot = () => (
  <svg viewBox="0 0 40 40" className="block w-full" aria-hidden>
    <path d="M4 25A16.5 16.5 0 0 0 36 25" fill="none" stroke="#000" strokeOpacity=".6" strokeWidth="2.4" strokeLinecap="round" transform="translate(0 1)" />
    <path d="M4 25A16.5 16.5 0 0 0 36 25" fill="none" stroke="#c99c57" strokeOpacity=".6" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
)

type Shape = "bordeaux" | "bourgogne" | "flute" | "champagne"

function shapeOf(w: Pick<Wine, "color" | "region">): Shape {
  if (w.color === "bulles") return "champagne"
  if (w.region === "Alsace") return "flute"
  if (["Bourgogne", "Beaujolais", "Rhône", "Loire", "Jura", "Savoie", "Champagne"].includes(w.region)) return "bourgogne"
  return "bordeaux"
}

// Place du papier sur l'image, reprise des hauteurs de art/render.py.
const LABEL: Record<Shape, string> = {
  bordeaux: "top-[57.4%] h-[26%]",
  bourgogne: "top-[64%] h-[21.6%]",
  flute: "top-[65%] h-[20.6%]",
  champagne: "top-[65%] h-[20.6%]",
}

/** Bouteille debout, avec son étiquette. La taille vient de la largeur donnée. */
export function Bottle({
  wine,
  className,
}: {
  wine: Pick<Wine, "color" | "region" | "name" | "vintage" | "appellation">
  className?: string
}) {
  const shape = shapeOf(wine)
  const long = wine.name.length > 26
  return (
    <div className={cn("@container relative aspect-[400/1376]", className)} aria-hidden>
      <img src={image(`stand-${shape}-${wine.color}`)} alt="" draggable={false} className="absolute inset-0 h-full w-full" />
      <div className={cn("absolute inset-x-[17%] flex flex-col items-center justify-center gap-[2.6cqw] overflow-hidden text-center text-[#24140f]", LABEL[shape])}>
        <span className={cn("line-clamp-3 pb-[1cqw] font-display font-semibold [overflow-wrap:anywhere]", long ? "text-[8cqw] leading-[1.2]" : "text-[10.5cqw] leading-[1.2]")}>{wine.name}</span>
        {wine.vintage && <span className="font-display text-[13cqw] leading-none font-medium text-[#6b1022]">{wine.vintage}</span>}
        {wine.appellation && <span className="line-clamp-1 text-[5.6cqw] leading-tight">{wine.appellation}</span>}
      </div>
    </div>
  )
}
