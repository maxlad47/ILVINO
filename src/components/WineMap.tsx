import { motion, useReducedMotion } from "motion/react"
import { useId, type CSSProperties } from "react"
import { MAP, TINT } from "@/data/discover"
import { cn } from "@/lib/utils"
import type { Color } from "@/lib/wine"

const box = (v: number[]) => v.join(" ")
const EASE = [0.22, 0.8, 0.2, 1] as const

/** Points de chaque vignoble, pour trouver le plus proche du doigt. */
const points = new Map<string, number[][]>()
const pointsOf = (d: string) => {
  if (!points.has(d)) points.set(d, d.split(/[MLZ]+/).filter(Boolean).map((p) => p.split(" ").map(Number)))
  return points.get(d)!
}

/** Cadre rapproché d'une région, laissée dans la moitié haute pour la fiche. */
function closeUp(name: string) {
  const [, , W, H] = MAP.view
  const [x, y, w, h] = MAP.regions[name].view
  const width = Math.min(W, Math.max(620, w * 1.9))
  const height = (width * H) / W
  return [x + w / 2 - width / 2, y + h / 2 - height * 0.42, width, height]
}

type Props = {
  color?: Color | null
  /** Région vue de près. */
  region?: string
  /** Région ou zone choisie : les autres s'effacent. */
  picked?: string | null
  onPick?: (name: string | null) => void
  /** Régions déjà explorées. */
  seen?: string[]
  /** Bouteilles en cave par région : n'éclaire que celles-ci. */
  owned?: Record<string, number>
  className?: string
}

/** Carte des vignobles : la France entière, ou une région de près. */
export function WineMap({ color, region, picked, onPick, seen, owned, className }: Props) {
  const id = useId()
  const calm = useReducedMotion()
  const near = region ? MAP.regions[region] : undefined
  const view = near?.view ?? (picked ? closeUp(picked) : MAP.view)
  const text = near ? near.size : (35 * view[2]) / MAP.view[2]
  const move = { duration: calm ? 0 : 0.75, ease: EASE }

  // On choisit ce qui est le plus près du doigt : pas besoin de viser juste.
  function onClick(e: React.MouseEvent<SVGSVGElement>) {
    if (!onPick) return
    const direct = (e.target as Element).closest("[data-name]")?.getAttribute("data-name")
    if (direct) return onPick(direct)
    const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(e.currentTarget.getScreenCTM()!.inverse())
    let best = { name: null as string | null, distance: view[2] * 0.075 }
    for (const [name, r] of near ? near.zones.map((z) => [z.name, { zones: [z] }] as const) : Object.entries(MAP.regions))
      for (const [x, y] of r.zones.flatMap((z) => pointsOf(z.d))) {
        const distance = Math.hypot(x - at.x, y - at.y)
        if (distance < best.distance) best = { name, distance }
      }
    onPick(best.name)
  }

  const button = (name: string) =>
    onPick && {
      role: "button",
      tabIndex: 0,
      "aria-label": name,
      "aria-pressed": picked === name,
      "data-name": name,
      onKeyDown: (e: React.KeyboardEvent) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onPick(name)),
    }

  return (
    <motion.svg
      role={onPick ? "group" : "img"}
      aria-label={region ? `Vignobles : ${near?.zones.map((z) => z.name).join(", ")}` : "Carte des vignobles de France"}
      className={cn("block w-full touch-manipulation", onPick && "cursor-pointer", className)}
      style={{ aspectRatio: `${view[2]} / ${view[3]}`, maskImage: !near && picked ? "radial-gradient(52% 58% at 50% 45%, #000 60%, transparent)" : undefined }}
      onClick={onClick}
      initial={near && !calm ? { viewBox: box(MAP.view), opacity: 0.4 } : false}
      animate={{ viewBox: box(view), opacity: 1 }}
      transition={move}
    >
      <defs>
        <linearGradient id={`${id}l`} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#343438" />
          <stop offset="1" stopColor="#1b1b1e" />
        </linearGradient>
        <clipPath id={`${id}c`}><path d={MAP.land} /></clipPath>
        {near?.zones.map((z, i) => z.also && (
          <pattern key={z.name} id={`${id}z${i}`} width={text * 1.3} height={text * 1.3} patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
            <rect width={text * 1.3} height={text * 1.3} fill={TINT[z.colors[0]]} />
            <rect width={text * 0.5} height={text * 1.3} fill={TINT[z.also]} />
          </pattern>
        ))}
      </defs>
      <path d={MAP.land} fill={`url(#${id}l)`} stroke="#5b5b62" strokeWidth={1} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      <g clipPath={`url(#${id}c)`} fill="none" stroke="#5f8aa6" strokeOpacity={0.5} strokeWidth={near ? 2 : 1.2} strokeLinecap="round">
        {MAP.rivers.map((d) => <path key={d} d={d} vectorEffect="non-scaling-stroke" />)}
      </g>

      {Object.entries(MAP.regions).map(([name, r]) => {
        const here = name === region
        const away = near ? !here : Boolean((picked && picked !== name) || (owned && !owned[name]))
        return (
          <g key={name} {...(!near && button(name))} className="group outline-none">
            {r.zones.map((z, i) => {
              const lit = !color || z.colors.includes(color)
              const dim = away || (here && picked && picked !== z.name)
              const chosen = here && picked === z.name
              return (
                <path
                  key={z.name}
                  {...(here && button(z.name))}
                  d={z.d}
                  fill={!lit ? "#6e6e75" : color ? TINT[color] : here && z.also ? `url(#${id}z${i})` : TINT[z.colors[0]]}
                  fillOpacity={dim ? 0.22 : lit ? 0.92 : 0.28}
                  stroke={chosen ? "#fff" : "#000"}
                  strokeOpacity={chosen ? 1 : 0.55}
                  strokeWidth={chosen ? 2 : near ? 1.5 : 0.6}
                  vectorEffect="non-scaling-stroke"
                  className="outline-none transition-[fill,fill-opacity,stroke] duration-300 focus-visible:stroke-white group-focus-visible:stroke-white"
                />
              )
            })}
          </g>
        )
      })}
      {/* Les noms passent au-dessus de tous les vignobles. */}
      <g aria-hidden>
        {near?.cities.map((c) => (
          <g key={c.name} className="pointer-events-none">
            <circle cx={c.at[0]} cy={c.at[1]} r={text * 0.16} fill="#c7c7cc" stroke="#000" strokeWidth={text * 0.08} />
            {c.label && <Name at={c.label} size={text * 0.82} fill="#b4b4ba" weight={400}>{c.name}</Name>}
          </g>
        ))}
        {near?.zones.map((z) => (
          <g key={z.name} className={cn("transition-opacity duration-300", ((color && !z.colors.includes(color)) || (picked && picked !== z.name)) && "opacity-35")}>
            {z.link && <path d={`M${z.link[0]} ${z.link[1]}L${z.link[2]} ${z.link[3]}`} stroke="#f5f5f7" strokeOpacity={0.6} vectorEffect="non-scaling-stroke" />}
            {z.label && <Name at={z.label} size={text} name={z.name}>{z.name}</Name>}
          </g>
        ))}
        {!near &&
          Object.entries(MAP.regions).map(([name, r]) => {
            const faded = (color && !r.zones.some((z) => z.colors.includes(color))) || (picked && picked !== name) || (owned && !owned[name])
            const mark = owned ? owned[name] : seen?.includes(name) && "✓"
            return (
              <Name key={name} at={r.label} size={text} name={name} className={cn(faded && "opacity-35")}>
                {name}
                {mark && <tspan dx=".3em" fill="#a1a1a6" fontSize=".85em">{mark}</tspan>}
              </Name>
            )
          })}
      </g>
    </motion.svg>
  )
}

type NameProps = { at: [number, number, "start" | "middle" | "end"]; size: number; fill?: string; weight?: number; className?: string; name?: string; children: React.ReactNode }

const Name = ({ at: [x, y, anchor], size, fill = "#f5f5f7", weight = 600, name, className, children }: NameProps) => (
  <text
    x={x} y={y} dy=".34em" textAnchor={anchor} fontWeight={weight} fill={fill} stroke="#000" strokeOpacity={0.7} strokeLinejoin="round" paintOrder="stroke"
    data-name={name}
    className={cn("transition-[font-size,opacity] duration-700 ease-out", className)}
    style={{ fontSize: `${size}px`, strokeWidth: ".2em" } as CSSProperties}
  >
    {children}
  </text>
)
