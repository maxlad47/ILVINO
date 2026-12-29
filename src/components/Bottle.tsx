import { WineLabel } from "@/components/WineLabel"
import type { Color, Wine } from "@/lib/wine"
import { cn } from "@/lib/utils"

// Images calculées par art/render.py.
const files = import.meta.glob<string>("../assets/*.webp", { eager: true, query: "?url", import: "default" })
export const image = (name: string) => files[`../assets/${name}.webp`]

/** Bouteille couchée sur sa clayette, goulot vers soi. Même cadrage que l'image de la clayette. */
export const LyingBottle = ({ color }: { color: Color }) => (
  <img src={image(`lying-${color}`)} alt="" draggable={false} className="absolute inset-0 h-full w-full" />
)

type Shape = "bordeaux" | "bourgogne" | "flute" | "champagne"

function shapeOf(w: Pick<Wine, "color" | "region">): Shape {
  if (w.color === "bulles") return "champagne"
  if (w.region === "Alsace") return "flute"
  if (["Bourgogne", "Beaujolais", "Rhône", "Loire", "Jura", "Savoie", "Champagne"].includes(w.region)) return "bourgogne"
  return "bordeaux"
}

// Place du papier sur l'image : hauteurs de LABELS dans art/render.py, vues par la caméra.
const LABEL: Record<Shape, string> = {
  bordeaux: "top-[54.5%] h-[29.2%]",
  bourgogne: "top-[62.3%] h-[25.4%]",
  flute: "top-[63.2%] h-[24.5%]",
  champagne: "top-[62.6%] h-[24.6%]",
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
  return (
    <div className={cn("@container relative aspect-[400/1376]", className)} aria-hidden>
      <img src={image(`stand-${shape}-${wine.color}`)} alt="" draggable={false} className="absolute inset-0 h-full w-full" />
      <WineLabel wine={wine} className={cn("absolute inset-x-[19.5%]", LABEL[shape])} />
    </div>
  )
}
