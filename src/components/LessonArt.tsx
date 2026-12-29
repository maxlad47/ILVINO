import { motion, useReducedMotion } from "motion/react"
import { useId } from "react"
import { Bottle } from "@/components/Bottle"
import { TasteBars } from "@/components/Taste"
import { TINT } from "@/data/discover"
import { guideFor, type Taste } from "@/data/guide"
import type { Art, LabelPart } from "@/data/lessons"
import { cn } from "@/lib/utils"
import type { Color } from "@/lib/wine"

/** L'image d'un écran de leçon. */
export function LessonArt({ art }: { art: Art }) {
  switch (art.kind) {
    case "grape":
      return <Grape />
    case "bunch":
      return <Bunch />
    case "glasses":
      return <div className="flex justify-center gap-6">{art.colors.map((c) => <Glass key={c} color={c} className={art.colors.length > 1 ? "h-[min(34dvh,17rem)]" : "h-[min(42dvh,21rem)]"} />)}</div>
    case "rows":
      return (
        <ul className="w-full overflow-hidden rounded-3xl bg-white/8 px-5">
          {art.rows.map(([title, line, color]) => (
            <li key={title} className="flex items-center gap-4 border-b py-3.5 last:border-0">
              <i className="size-3.5 shrink-0 rounded-full" style={{ background: TINT[color] }} />
              <span><span className="block text-lg font-semibold">{title}</span><span className="block text-muted-foreground">{line}</span></span>
            </li>
          ))}
        </ul>
      )
    case "blend":
      return (
        <div className="w-full">
          <div className="flex h-28 gap-1 overflow-hidden rounded-3xl">
            {art.parts.map(([name, share], i) => <span key={name} style={{ width: `${share}%`, background: ["#b3263f", "#7d1a33", "#4d1226"][i] }} />)}
          </div>
          <ul className="mt-5 space-y-2.5 text-lg">
            {art.parts.map(([name, share], i) => (
              <li key={name} className="flex items-center gap-3">
                <i className="size-3.5 rounded-full" style={{ background: ["#b3263f", "#7d1a33", "#4d1226"][i] }} />
                <span className="flex-1">{name}</span><span className="text-muted-foreground tabular-nums">{share} %</span>
              </li>
            ))}
          </ul>
        </div>
      )
    case "taste": {
      const at = (w: typeof art.from) => guideFor({ appellation: w.name, region: w.region, color: w.color }).taste as Taste
      return (
        <div className="grid w-full grid-cols-2 gap-8">
          {[art.from, art.to].map((w) => (
            <div key={w.name} className="flex flex-col items-center">
              <Bottle wine={{ ...w, vintage: null, appellation: "" }} className="w-[min(5rem,9.5dvh)]" />
              <p className="mt-3 mb-4 font-semibold">{w.name}</p>
              <TasteBars taste={at(w)} only={[art.axis]} className="w-full" />
            </div>
          ))}
        </div>
      )
    }
    case "label":
      return <BigLabel part={art.part} />
    case "temp":
      return <Temperatures />
    case "carafe":
      return <Carafe />
    case "lying":
      return (
        <div className="relative h-52 w-full">
          <div className="absolute top-1/2 left-1/2 -translate-1/2 rotate-90">
            <Bottle wine={{ name: "Pauillac", region: "Bordeaux", color: "rouge", vintage: null, appellation: "" }} className="w-22" />
          </div>
          <span className="absolute inset-x-4 bottom-10 h-2.5 rounded-full bg-linear-to-b from-[#c79a63] to-[#7a5630]" />
        </div>
      )
  }
}

const WINE: Record<Color, [string, string]> = {
  rouge: ["#a01c36", "#4a0a18"], blanc: ["#f0e6a0", "#c9b84e"], rose: ["#ffc4bd", "#ee8e8c"], bulles: ["#f7ecc0", "#dcc47a"], moelleux: ["#ffc648", "#d4800f"],
}

function Glass({ color, className }: { color: Color; className?: string }) {
  const id = useId()
  const calm = useReducedMotion()
  const flute = color === "bulles"
  const bowl = flute ? "M36 12 C32 70 34 118 60 132 C86 118 88 70 84 12 Z" : "M24 12 C10 66 18 116 60 126 C102 116 110 66 96 12 Z"
  const top = flute ? 38 : 66
  return (
    <motion.svg initial="empty" whileInView="full" viewport={{ once: true }} viewBox="0 0 120 220" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={WINE[color][0]} /><stop offset="1" stopColor={WINE[color][1]} /></linearGradient>
        <linearGradient id={`${id}g`} x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity=".28" /><stop offset=".3" stopColor="#fff" stopOpacity=".04" /><stop offset=".8" stopColor="#fff" stopOpacity=".03" /><stop offset="1" stopColor="#fff" stopOpacity=".2" /></linearGradient>
        <clipPath id={`${id}c`}><path d={bowl} /></clipPath>
      </defs>
      <g clipPath={`url(#${id}c)`}>
        <motion.g variants={{ empty: { y: 80 }, full: { y: 0 } }} transition={{ duration: 1.1, ease: [0.2, 0.8, 0.2, 1] }}>
          <rect x="0" y={top} width="120" height="100" fill={`url(#${id}w)`} />
          <ellipse cx="60" cy={top} rx={flute ? 26 : 45} ry={flute ? 3.5 : 6} fill={WINE[color][0]} stroke="#fff" strokeOpacity=".35" strokeWidth=".8" />
        </motion.g>
        {flute && !calm && [48, 56, 63, 71].map((x, i) => (
          <motion.circle key={x} cx={x} r={1.3} fill="#fff" initial={{ cy: 122, opacity: 0 }} animate={{ cy: 42, opacity: [0, 0.9, 0.9, 0] }} transition={{ duration: 2.4, delay: i * 0.55, repeat: Infinity, ease: "easeIn" }} />
        ))}
      </g>
      <path d={bowl} fill={`url(#${id}g)`} stroke="#fff" strokeOpacity=".5" strokeWidth="1.2" />
      <path d={`M58.5 ${flute ? 131 : 125.5} L58.5 200 Q58 206 34 209 Q60 214 86 209 Q62 206 61.5 200 L61.5 ${flute ? 131 : 125.5}`} fill="#fff" fillOpacity=".16" stroke="#fff" strokeOpacity=".45" strokeWidth="1" />
    </motion.svg>
  )
}

function Grape() {
  const id = useId()
  return (
    <svg viewBox="0 0 320 230" className="h-[min(38dvh,19rem)]" role="img" aria-label="Un raisin noir coupé : la peau est sombre, l'intérieur est clair">
      <defs>
        <radialGradient id={`${id}f`} cx=".42" cy=".36"><stop offset="0" stopColor="#f5f2c4" /><stop offset=".7" stopColor="#d3d68a" /><stop offset="1" stopColor="#a9ad5c" /></radialGradient>
        <radialGradient id={`${id}s`} cx=".35" cy=".3"><stop offset="0" stopColor="#8b5c9c" /><stop offset=".45" stopColor="#452250" /><stop offset="1" stopColor="#1a0b22" /></radialGradient>
      </defs>
      <circle cx="88" cy="112" r="64" fill={`url(#${id}s)`} />
      <ellipse cx="66" cy="82" rx="17" ry="10" fill="#fff" opacity=".28" transform="rotate(-35 66 82)" />
      <circle cx="198" cy="112" r="70" fill="#38183f" />
      <circle cx="198" cy="112" r="62" fill={`url(#${id}f)`} />
      {[[186, 104, -14], [212, 106, 14]].map(([x, y, a]) => <path key={x} d={`M${x} ${y - 14} q9 16 0 27 q-9 -11 0 -27`} fill="#8a6a35" transform={`rotate(${a} ${x} ${y})`} />)}
      <g stroke="#f5f5f7" strokeOpacity=".7"><path d="M262 96 L278 80" /><path d="M198 152 L198 196" /></g>
      <text x="284" y="70" textAnchor="middle" fontSize="15" fontWeight="600" fill="#f5f5f7">Peau</text>
      <text x="198" y="213" textAnchor="middle" fontSize="15" fontWeight="600" fill="#f5f5f7">Jus clair</text>
    </svg>
  )
}

function Bunch() {
  const id = useId()
  const rows = [5, 6, 5, 4, 3, 2, 1]
  const side = (x: number, hue: string) => (
    <g transform={`translate(${x} 0)`}>
      <path d="M70 34 C70 20 76 12 88 6" stroke="#8a6a45" strokeWidth="5" fill="none" strokeLinecap="round" />
      {rows.flatMap((n, r) => Array.from({ length: n }, (_, i) => <circle key={`${r}-${i}`} cx={70 + (i - (n - 1) / 2) * 20} cy={44 + r * 19} r="12.5" fill={`url(#${id}${hue})`} />))}
    </g>
  )
  return (
    <svg viewBox="0 0 300 190" className="h-[min(36dvh,18rem)]" aria-hidden>
      <defs>
        <radialGradient id={`${id}n`} cx=".35" cy=".3"><stop offset="0" stopColor="#9a6cab" /><stop offset=".5" stopColor="#4a2556" /><stop offset="1" stopColor="#1d0d26" /></radialGradient>
        <radialGradient id={`${id}b`} cx=".35" cy=".3"><stop offset="0" stopColor="#f6f5c0" /><stop offset=".5" stopColor="#c3c968" /><stop offset="1" stopColor="#7d8436" /></radialGradient>
      </defs>
      {side(5, "n")}
      {side(150, "b")}
    </svg>
  )
}

function BigLabel({ part }: { part: LabelPart }) {
  const row = (p: LabelPart, className: string, text: string) => (
    <p className={cn("rounded-xl px-3 py-1 transition-all duration-500", className, p === part ? "bg-[#7a1f33] text-[#fbf6ea]" : "opacity-40")}>{text}</p>
  )
  return (
    <div className="w-[min(20rem,82vw)] rounded-md bg-linear-to-br from-[#fbf7ec] to-[#e6dfcd] p-3 font-label text-[#231c16] shadow-[0_30px_60px_rgb(0_0_0/.6)]">
      <div className="flex flex-col items-center gap-2 border border-[#b2925a] px-1 py-7 text-center">
        {row("domaine", "text-[1.5rem] leading-tight font-semibold", "Domaine des Tilleuls")}
        <span className="h-px w-16 bg-[#b2925a]" />
        {row("appellation", "text-2xl leading-tight", "Saint-Joseph")}
        <p className="text-[13px] opacity-40">Appellation d'origine contrôlée</p>
        {row("annee", "text-3xl font-semibold", "2021")}
        {row("mise", "text-base", "Mis en bouteille au domaine")}
      </div>
    </div>
  )
}

const TEMPS: [string, number, number, Color][] = [["Bulles", 8, 10, "bulles"], ["Blanc", 8, 13, "blanc"], ["Rosé", 8, 12, "rose"], ["Rouge léger", 14, 16, "rouge"], ["Rouge puissant", 16, 18, "rouge"]]

function Temperatures() {
  const at = (t: number) => ((t - 4) / 16) * 100
  return (
    <ul className="w-full space-y-4">
      {TEMPS.map(([name, from, to, color], i) => (
        <li key={name}>
          <div className="flex justify-between"><span className="font-medium">{name}</span><span className="text-muted-foreground tabular-nums">{from} à {to} °C</span></div>
          <div className="relative mt-2 h-3 overflow-hidden rounded-full bg-white/12">
            <motion.span
              className="absolute inset-y-0 origin-left rounded-full"
              style={{ background: TINT[color], left: `${at(from)}%`, width: `${at(to) - at(from)}%` }}
              initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ delay: 0.1 + i * 0.07, duration: 0.5, ease: "easeOut" }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}

function Carafe() {
  const id = useId()
  const body = "M84 14 C90 60 88 84 60 112 C28 144 20 196 40 206 C70 216 130 216 160 206 C180 196 172 144 140 112 C112 84 110 60 116 14 Z"
  return (
    <motion.svg initial="empty" whileInView="full" viewport={{ once: true }} viewBox="0 0 200 224" className="h-[min(40dvh,20rem)]" aria-hidden>
      <defs>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a01c36" /><stop offset="1" stopColor="#3a0713" /></linearGradient>
        <linearGradient id={`${id}g`} x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity=".3" /><stop offset=".3" stopColor="#fff" stopOpacity=".03" /><stop offset="1" stopColor="#fff" stopOpacity=".18" /></linearGradient>
        <clipPath id={`${id}c`}><path d={body} /></clipPath>
      </defs>
      <g clipPath={`url(#${id}c)`}>
        <motion.g variants={{ empty: { y: 70 }, full: { y: 0 } }} transition={{ duration: 1.3, ease: [0.2, 0.8, 0.2, 1] }}>
          <rect y="156" width="200" height="80" fill={`url(#${id}w)`} />
          <ellipse cx="100" cy="156" rx="72" ry="7" fill="#b32a45" stroke="#fff" strokeOpacity=".3" strokeWidth=".8" />
        </motion.g>
      </g>
      <path d={body} fill={`url(#${id}g)`} stroke="#fff" strokeOpacity=".5" strokeWidth="1.4" strokeLinejoin="round" />
      <ellipse cx="100" cy="14" rx="16" ry="3" fill="none" stroke="#fff" strokeOpacity=".6" />
    </motion.svg>
  )
}
