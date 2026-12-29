import type { Color, Wine } from "@/lib/wine"
import { cn } from "@/lib/utils"

const CAPSULE: Record<Color, [string, string]> = {
  rouge: ["#b3324c", "#5c1022"],
  blanc: ["#f3ecc9", "#b5a566"],
  rose: ["#f7b9b4", "#c26f70"],
  bulles: ["#f0cf82", "#96702a"],
  moelleux: ["#ec9a3c", "#9a5312"],
}

/** Dégradés partagés par toutes les bouteilles, montés une seule fois. */
export const BottleDefs = () => (
  <svg width="0" height="0" className="absolute" aria-hidden>
    <defs>
      <radialGradient id="glass-end" cx=".38" cy=".3" r=".8">
        <stop offset="0" stopColor="#4c5a45" />
        <stop offset=".5" stopColor="#1f2a20" />
        <stop offset="1" stopColor="#080b08" />
      </radialGradient>
      {Object.entries(CAPSULE).map(([id, [light, dark]]) => (
        <g key={id}>
          <radialGradient id={`cap-${id}`} cx=".36" cy=".3" r=".85">
            <stop offset="0" stopColor={light} />
            <stop offset="1" stopColor={dark} />
          </radialGradient>
          <linearGradient id={`foil-${id}`}>
            <stop offset="0" stopColor={dark} />
            <stop offset=".3" stopColor={light} />
            <stop offset="1" stopColor={dark} />
          </linearGradient>
        </g>
      ))}
      {Object.entries(GLASS).map(([id, [edge, mid]]) => (
        <linearGradient key={id} id={`glass-${id}`}>
          <stop offset="0" stopColor={edge} />
          <stop offset=".22" stopColor={mid} />
          <stop offset=".6" stopColor={edge} />
          <stop offset="1" stopColor={edge} />
        </linearGradient>
      ))}
    </defs>
  </svg>
)

const GLASS: Record<Color, [string, string]> = {
  rouge: ["#131a14", "#3c4a3a"],
  blanc: ["#8d8d4c", "#d3d08d"],
  rose: ["#d98a80", "#f7c9bf"],
  bulles: ["#17301f", "#47684c"],
  moelleux: ["#b97a22", "#efbd62"],
}

/** Bouteille couchée, goulot vers soi. */
export function BottleEnd({ color }: { color: Color }) {
  return (
    <svg viewBox="0 0 40 40" className="block w-full" aria-hidden>
      <circle cx="20" cy="20" r="18.5" fill="url(#glass-end)" />
      <path d="M7 15A14.5 14.5 0 0 1 17 6" fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="20" cy="20" r="10.8" fill="#000" fillOpacity=".45" />
      <circle cx="20" cy="20" r={color === "bulles" ? 9.8 : 8.6} fill={`url(#cap-${color})`} />
      {color === "bulles" ? (
        <path d="M20 10.6v18.8M10.6 20h18.8" stroke="#5e4312" strokeOpacity=".75" strokeWidth="1" />
      ) : (
        <circle cx="20" cy="20" r="5.6" fill="none" stroke="#000" strokeOpacity=".18" strokeWidth=".8" />
      )}
    </svg>
  )
}

export function EmptySlot() {
  return (
    <svg viewBox="0 0 40 40" className="block w-full" aria-hidden>
      <path d="M3.5 24A17 17 0 0 0 36.5 24" fill="none" stroke="#e7cba9" strokeOpacity=".2" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}

type Shape = { body: string; neck: number }

// Silhouettes sur une boîte 100 x 360.
const SHAPES: Record<"bordeaux" | "bourgogne" | "flute" | "champagne", Shape> = {
  bordeaux: { neck: 13, body: "M37 10h26v82c0 20 25 20 25 46v208q0 10-10 10H22q-10 0-10-10V138c0-26 25-26 25-46Z" },
  bourgogne: { neck: 13, body: "M37 10h26v66c0 38 29 50 29 90v180q0 10-10 10H18q-10 0-10-10V166c0-40 29-52 29-90Z" },
  flute: { neck: 12, body: "M38 6h24v62c0 46 23 66 23 112v166q0 10-10 10H25q-10 0-10-10V180c0-46 23-66 23-112Z" },
  champagne: { neck: 15, body: "M35 14h30v58c0 42 30 54 30 96v176q0 12-12 12H17q-12 0-12-12V168c0-42 30-54 30-96Z" },
}

function shapeOf(w: Pick<Wine, "color" | "region">): keyof typeof SHAPES {
  if (w.color === "bulles") return "champagne"
  if (w.region === "Alsace") return "flute"
  if (["Bourgogne", "Beaujolais", "Rhône", "Loire", "Jura", "Savoie", "Champagne"].includes(w.region)) return "bourgogne"
  return "bordeaux"
}

/** Bouteille debout, avec son étiquette. La taille vient de la largeur donnée. */
export function Bottle({
  wine,
  className,
}: {
  wine: Pick<Wine, "color" | "region" | "name" | "producer" | "vintage" | "appellation">
  className?: string
}) {
  const kind = shapeOf(wine)
  const { body, neck } = SHAPES[kind]
  const foil = kind === "champagne" ? 88 : 62
  return (
    <div className={cn("@container relative aspect-[100/360]", className)} aria-hidden>
      <svg viewBox="0 0 100 360" className="absolute inset-0 h-full w-full overflow-visible">
        <path d={body} fill={`url(#glass-${wine.color})`} />
        <clipPath id={`clip-${kind}`}>
          <path d={body} />
        </clipPath>
        <g clipPath={`url(#clip-${kind})`}>
          <rect x="0" y="0" width="100" height={foil} fill={`url(#foil-${wine.color})`} />
          {kind === "champagne" && <rect x="0" y="34" width="100" height="2.5" fill="#000" fillOpacity=".25" />}
          <rect x="17" y="150" width="4" height="196" rx="2" fill="#fff" fillOpacity=".2" />
        </g>
        <rect x={50 - neck - 1.5} y={kind === "flute" ? 4 : kind === "champagne" ? 12 : 8} width={neck * 2 + 3} height="9" rx="2.5" fill={`url(#foil-${wine.color})`} />
      </svg>
      <div className="absolute inset-x-[13%] top-[51%] flex h-[34%] flex-col items-center justify-center gap-[3cqw] overflow-hidden rounded-[1.5cqw] bg-[linear-gradient(90deg,#d9d2c4,#faf7f0_28%,#f4efe5_70%,#cfc7b8)] px-[4cqw] text-center text-[#2a2021]">
        <span className="line-clamp-4 font-display text-[11.5cqw] leading-[1.08] font-medium [overflow-wrap:anywhere]">{wine.name}</span>
        {wine.vintage && <span className="font-display text-[15cqw] leading-none text-primary">{wine.vintage}</span>}
      </div>
    </div>
  )
}
