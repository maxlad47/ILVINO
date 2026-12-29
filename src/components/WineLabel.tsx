import { signature, type Wine } from "@/lib/wine"
import { cn } from "@/lib/utils"

type Props = { wine: Pick<Wine, "name" | "vintage" | "appellation" | "region" | "color"> & { producer?: string }; className?: string }

const GOLD = "url(#dorure)"

/** Imprimée sur le papier de la bouteille. Tout est en cqw : 1 % de la largeur de l'image. */
export function WineLabel({ wine, className }: Props) {
  // « Château », « Domaine »… en petit au-dessus, comme sur une vraie étiquette.
  const [, house = "", rest = wine.name] = /^((?:château|domaine|clos|mas|maison)(?: (?:des?|du|la|les?))*) (.+)$/i.exec(wine.name) ?? []
  const word = Math.max(...rest.split(/[\s-]/).map((w) => w.length))
  const size = Math.max(4.6, Math.min(11, 76 / word, rest.length > 24 ? 6.6 : 11))
  const place = wine.appellation === wine.region ? "" : wine.region
  const foot = signature(wine)
  return (
    <div className={cn("flex flex-col items-center justify-center overflow-hidden text-center font-label text-[#231a14] uppercase", className)}>
      {place && <span className="mb-[2.6cqw] max-w-full truncate text-[3.7cqw] leading-none tracking-[.22em] text-[#5d4a3a]">{place}</span>}
      <Emblem castle={/^ch(â|a)teau/i.test(wine.name)} />
      {house && <span className="mt-[2.6cqw] text-[5cqw] leading-none tracking-[.12em]">{house}</span>}
      <span className={cn("line-clamp-4 leading-[1.06] font-semibold tracking-[.03em] [overflow-wrap:anywhere]", house ? "mt-[1cqw]" : "mt-[3cqw]")} style={{ fontSize: `${size}cqw` }}>
        {rest}
      </span>
      <span className={cn("mt-[2.8cqw] flex items-center", wine.vintage && "gap-[2.4cqw]")}>
        <i className="h-[.5cqw] w-[9cqw] bg-[linear-gradient(90deg,transparent,#a67c33)]" />
        {wine.vintage && <span className="text-[7.4cqw] leading-none tracking-[.04em] text-[#8a1525]">{wine.vintage}</span>}
        <i className="h-[.5cqw] w-[9cqw] bg-[linear-gradient(90deg,#a67c33,transparent)]" />
      </span>
      {foot && <span className="mt-[2.8cqw] max-w-full truncate text-[4.3cqw] leading-tight font-medium tracking-[.12em]">{foot}</span>}
    </div>
  )
}

/** Gravure dorée : un château pour les châteaux, une grappe pour les autres. */
const Emblem = ({ castle }: { castle: boolean }) => (
  <svg viewBox="0 0 64 44" className="w-[30cqw] shrink-0" fill="none" stroke={GOLD} strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
    {castle ? (
      <>
        <path fill={GOLD} stroke="none" d="M12 18 17 6l5 12zM42 18l5-12 5 12zM22 21l3-6h14l3 6z" />
        <path d="M17 6V2.5M47 6V2.5M13 18v18M21 18v18M43 18v18M51 18v18M21 22h22M21 26h22M8 36h48M29 36v-5a3 3 0 0 1 6 0v5" />
        <path d="M17 22.5v3M17 29v3M47 22.5v3M47 29v3M26 28.5v2.5M38 28.5v2.5M32 15v-4M32 11h4l-1.2 1.3L36 13.600h-4" />
        <path strokeWidth=".8" d="M4 40q14-3.5 28 0t28 0M12 43q10-2.5 20 0t20 0" />
      </>
    ) : (
      <>
        <g fill={GOLD} stroke="none" transform="translate(0 3)">
          {[[24, 16], [29.3, 16], [34.7, 16], [40, 16], [26.7, 21], [32, 21], [37.3, 21], [29.3, 26], [34.7, 26], [32, 31]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" />
          ))}
        </g>
        <path d="M32 13V3M32 10C28 3 20 2 14 6c3 6 11 8 18 4ZM32 10c4-7 12-8 18-4-3 6-11 8-18 4ZM32 10 20 6.5M32 10l12-3.5M10 27h10M44 27h10" />
      </>
    )}
  </svg>
)

/** Dégradé partagé par toutes les étiquettes, posé une fois dans la page. */
export const Gilding = () => (
  <svg width="0" height="0" className="absolute" aria-hidden>
    <linearGradient id="dorure" gradientUnits="userSpaceOnUse" x1="4" y1="4" x2="60" y2="40">
      <stop stopColor="#8a6320" />
      <stop offset=".4" stopColor="#d9b45f" />
      <stop offset=".6" stopColor="#b88a3a" />
      <stop offset="1" stopColor="#7d5819" />
    </linearGradient>
  </svg>
)
