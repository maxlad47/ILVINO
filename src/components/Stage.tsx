import { motion, useIsPresent, useReducedMotion } from "motion/react"
import { Rotate3d } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Bottle } from "@/components/Bottle"
import { sheetOf } from "@/lib/sheet"
import { cn } from "@/lib/utils"
import type { Wine } from "@/lib/wine"
import type { StageView } from "@/stage/scene"

let discovered = false

/** Au dos de la bouteille : quand l'ouvrir et avec quoi. */
function backOf(wine: Wine) {
  const s = sheetOf(wine)
  const facts: [string, string][] = [
    ["À boire", s.from !== null && s.to !== null ? `De ${s.from} à ${s.to}` : ""],
    ["Servir", s.temp],
    ["Ouvrir", s.open],
    ["À table", s.dishes.slice(0, 3).join(", ")],
    ["Cépages", s.grapes.slice(0, 3).join(", ")],
    ["Arômes", s.aromas.slice(0, 3).join(", ")],
  ]
  return { title: `${wine.name} ${wine.vintage ?? ""}`.trim(), facts: facts.filter(([, v]) => v) }
}

/**
 * La bouteille dans la lumière, à tourner du doigt. L'image habituelle tient la place le temps que la 3D
 * arrive, et reste là si l'appareil ne sait pas l'afficher.
 */
export function Stage({ wine, back = wine, shared, className }: { wine: Wine; /** Vin dont le dos donne les conseils, s'il est plus précis. */ back?: Wine; shared?: string; className?: string }) {
  const calm = useReducedMotion() ?? false
  const present = useIsPresent()
  const host = useRef<HTMLDivElement>(null)
  const place = useRef<HTMLDivElement>(null)
  const view = useRef<StageView | null>(null)
  const [live, setLive] = useState(false)
  const [hint, setHint] = useState(!discovered)
  const key = [wine.name, wine.vintage, wine.appellation, wine.region, wine.color, wine.producer].join("|")

  useEffect(() => {
    let gone = false
    let watch: ResizeObserver | undefined
    // Un canevas neuf par scène : une fois sa mémoire rendue, il ne resservirait pas.
    const canvas = document.createElement("canvas")
    canvas.className = "h-full w-full"
    host.current!.append(canvas)
    setLive(false)
    const begin = performance.now()
    void (async () => {
      try {
        const { createStage } = await import("@/stage/scene")
        // La bouteille finit d'abord son trajet depuis l'étagère.
        await new Promise((r) => setTimeout(r, Math.max(0, (shared && !calm ? 520 : 60) - (performance.now() - begin))))
        if (gone) return
        const v = await createStage({ canvas, wine, back: backOf(back), calm })
        if (gone) return v.dispose()
        view.current = v
        const fit = () => {
          const b = place.current
          if (b) v.resize(canvas.clientWidth, canvas.clientHeight, b.offsetHeight, canvas.clientHeight - b.offsetTop - b.offsetHeight)
        }
        fit()
        watch = new ResizeObserver(fit)
        watch.observe(canvas)
        setLive(true)
      } catch (e) {
        console.warn("Scène 3D indisponible", e)
      }
    })()
    return () => {
      gone = true
      watch?.disconnect()
      view.current?.dispose()
      view.current = null
      canvas.remove()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, calm])

  const drag = useRef<{ x: number; at: number; speed: number } | null>(null)
  const RATE = 0.0115
  const turn = (by: number) => {
    view.current?.turn(by)
    if (!discovered) (discovered = true), setHint(false)
  }
  const show = live && present

  return (
    <div
      className={cn("relative h-[calc(var(--tall)*1.4+1.75rem)] touch-pan-y select-none [--tall:min(50dvh,150vw)] [-webkit-touch-callout:none]", live && "cursor-grab active:cursor-grabbing", "rounded-lg outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring", className)}
      role={live ? "slider" : undefined}
      tabIndex={live ? 0 : undefined}
      aria-label={live ? "Tourner la bouteille" : undefined}
      aria-valuenow={live ? 0 : undefined}
      aria-valuetext={live ? "Flèches gauche et droite pour tourner" : undefined}
      onKeyDown={(e) => {
        const way = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
        if (way) e.preventDefault(), turn(way * 0.35)
      }}
      onPointerDown={(e) => {
        if (!live || e.button) return
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = { x: e.clientX, at: e.timeStamp, speed: 0 }
      }}
      onPointerMove={(e) => {
        const d = drag.current
        if (!d) return
        const by = (e.clientX - d.x) * RATE
        const dt = Math.max(1, e.timeStamp - d.at) / 1000
        drag.current = { x: e.clientX, at: e.timeStamp, speed: d.speed * 0.6 + (by / dt) * 0.4 }
        if (by) turn(by)
      }}
      onPointerUp={(e) => {
        const d = drag.current
        drag.current = null
        if (d && !calm && e.timeStamp - d.at < 60) view.current?.fling(d.speed)
      }}
      onPointerCancel={() => (drag.current = null)}
    >
      <div
        ref={host}
        aria-hidden
        className={cn("absolute inset-0 h-full w-full transition-opacity duration-500", show ? "opacity-100" : "opacity-0")}
      />
      <div ref={place} className="absolute bottom-[calc(var(--tall)*.2+1.75rem)] left-1/2 h-(--tall) w-[calc(var(--tall)*400/1376)] -translate-x-1/2">
        <motion.div layoutId={shared} transition={{ type: "spring", stiffness: 210, damping: 27 }}>
          <Bottle wine={wine} className={cn("reflet transition-opacity", show ? "opacity-0 delay-200 duration-300" : "opacity-100 duration-75")} />
        </motion.div>
      </div>
      <p
        className={cn("pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 text-[15px] text-muted-foreground transition-opacity duration-500", show && hint ? "opacity-100 delay-[1.6s]" : "opacity-0")}
        aria-hidden
      >
        <Rotate3d className="size-4.5" /> Fais-la tourner
      </p>
    </div>
  )
}
