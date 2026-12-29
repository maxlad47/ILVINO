import { motion, useReducedMotion } from "motion/react"
import { useId } from "react"
import { MAP, TINT } from "@/data/discover"
import { cn } from "@/lib/utils"
import type { Color } from "@/lib/wine"

const box = (v: number[]) => v.join(" ")

/** Carte des vignobles : la France entière, ou une région de près. */
export function WineMap({ color, region, onRegion, className }: { color?: Color | null; region?: string; onRegion?: (name: string) => void; className?: string }) {
  const id = useId()
  const calm = useReducedMotion()
  const near = region ? MAP.regions[region] : undefined
  const view = near?.view ?? MAP.view
  const text = near ? near.size : 35

  return (
    <motion.svg
      role={onRegion ? "group" : "img"}
      aria-label={region ? `Vignobles : ${near?.zones.map((z) => z.name).join(", ")}` : "Carte des vignobles de France"}
      className={cn("block w-full", className)}
      style={{ aspectRatio: `${view[2]} / ${view[3]}` }}
      initial={near && !calm ? { viewBox: box(MAP.view), opacity: 0.4 } : false}
      animate={{ viewBox: box(view), opacity: 1 }}
      transition={{ duration: 0.75, ease: [0.22, 0.8, 0.2, 1] }}
    >
      <defs>
        <linearGradient id={`${id}l`} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#343438" />
          <stop offset="1" stopColor="#1b1b1e" />
        </linearGradient>
        <clipPath id={`${id}c`}><path d={MAP.land} /></clipPath>
      </defs>
      <path d={MAP.land} fill={`url(#${id}l)`} stroke="#5b5b62" strokeWidth={1} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      <g clipPath={`url(#${id}c)`} fill="none" stroke="#5f8aa6" strokeOpacity={0.5} strokeWidth={near ? 2 : 1.2} strokeLinecap="round">
        {MAP.rivers.map((d) => <path key={d} d={d} vectorEffect="non-scaling-stroke" />)}
      </g>

      {Object.entries(MAP.regions).map(([name, r]) => {
        const pick = onRegion && (() => onRegion(name))
        return (
          <g
            key={name}
            {...(pick && {
              role: "button",
              tabIndex: 0,
              "aria-label": name,
              onClick: pick,
              onKeyDown: (e: React.KeyboardEvent) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), pick()),
            })}
            className={cn("group outline-none", pick && "cursor-pointer")}
          >
            {/* Zone de toucher plus large que le vignoble. */}
            {pick && r.zones.map((z) => <path key={z.name} d={z.d} fill="transparent" stroke="transparent" strokeWidth={26} strokeLinejoin="round" />)}
            {r.zones.map((z) => {
              const lit = !color || z.colors.includes(color)
              return (
                <path
                  key={z.name}
                  d={z.d}
                  fill={lit ? TINT[color ?? z.colors[0]] : "#6e6e75"}
                  fillOpacity={near && name !== region ? 0.22 : lit ? 0.92 : 0.28}
                  stroke="#000"
                  strokeOpacity={0.55}
                  strokeWidth={near ? 1.5 : 0.6}
                  vectorEffect="non-scaling-stroke"
                  className="transition-[fill,fill-opacity] duration-300 group-hover:brightness-125 group-focus-visible:stroke-white"
                />
              )
            })}
          </g>
        )
      })}
      {/* Les noms passent au-dessus de tous les vignobles. */}
      <g aria-hidden>
        {near?.cities.map((c) => (
          <g key={c.name}>
            <circle cx={c.at[0]} cy={c.at[1]} r={text * 0.16} fill="#c7c7cc" stroke="#000" strokeWidth={text * 0.08} />
            {c.label && <Name at={c.label} size={text * 0.82} fill="#b4b4ba" weight={400}>{c.name}</Name>}
          </g>
        ))}
        {near?.zones.map((z) => {
          const fade = color && !z.colors.includes(color) ? "opacity-35" : ""
          return (
            <g key={z.name} className={cn("transition-opacity duration-300", fade)}>
              {z.link && <path d={`M${z.link[0]} ${z.link[1]}L${z.link[2]} ${z.link[3]}`} stroke="#f5f5f7" strokeOpacity={0.6} vectorEffect="non-scaling-stroke" />}
              {z.label && <Name at={z.label} size={text}>{z.name}</Name>}
            </g>
          )
        })}
        {!near &&
          Object.entries(MAP.regions).map(([name, r]) => (
            <Name
              key={name}
              at={r.label}
              size={text}
              onClick={onRegion && (() => onRegion(name))}
              className={cn("transition-opacity duration-300", onRegion && "cursor-pointer", color && !r.zones.some((z) => z.colors.includes(color)) && "opacity-35")}
            >
              {name}
            </Name>
          ))}
      </g>
    </motion.svg>
  )
}

type NameProps = { at: [number, number, "start" | "middle" | "end"]; size: number; fill?: string; weight?: number; className?: string; onClick?: () => void; children: string }

const Name = ({ at: [x, y, anchor], size, fill = "#f5f5f7", weight = 600, children, ...rest }: NameProps) => (
  <text x={x} y={y} dy=".34em" textAnchor={anchor} fontSize={size} fontWeight={weight} fill={fill} stroke="#000" strokeOpacity={0.7} strokeWidth={size * 0.2} strokeLinejoin="round" paintOrder="stroke" {...rest}>
    {children}
  </text>
)
