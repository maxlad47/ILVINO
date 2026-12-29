import { Check, ChevronDown, ChevronRight, X } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useEffect, useRef, useState } from "react"
import { Bottle, image } from "@/components/Bottle"
import { Explain } from "@/components/Explain"
import { Page } from "@/components/Page"
import { SheetPanel } from "@/components/SheetPanel"
import { TasteBars } from "@/components/Taste"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { WineMap } from "@/components/WineMap"
import { APPELLATIONS, findAppellation, REGIONS } from "@/data/appellations"
import { DISCOVER, FAMILIES, MAP, TINT } from "@/data/discover"
import { guideFor, regionGrapes } from "@/data/guide"
import { LESSONS } from "@/data/lessons"
import { COLOR_SAY, PEEK, ZONES } from "@/data/zones"
import { seeRegion, useProgress } from "@/lib/progress"
import { go } from "@/lib/router"
import { cn } from "@/lib/utils"
import { bottlesLabel, COLORS, FRANCE, plural, type Color, type Wine } from "@/lib/wine"

const openRegion = (name: string) => go(`/decouvrir/region/${name}`)
const openWine = (name: string, color: Color) => go(`/decouvrir/vin/${name}/${color}`)
const many = (c: Color) => COLORS.find((x) => x.id === c)!.many

export function DiscoverPage({ route, wines }: { route: string; wines: Wine[] }) {
  const [, , kind, name, color] = route.split("/")
  if (kind === "region" && DISCOVER[name]) return <RegionPage key={name} name={name} wines={wines} />
  if (kind === "famille" && name in FAMILIES) return <FamilyPage key={name} color={name as Color} />
  const found = kind === "vin" ? findAppellation(name) : undefined
  if (found) return <WinePage key={found.name} name={found.name} region={found.region} colors={found.colors} start={color as Color} wines={wines} />
  return <Home wines={wines} />
}

// Gardé quand on revient d'une région.
let lastColor: Color | null = null

function Home({ wines }: { wines: Wine[] }) {
  const [color, setColor] = useState(lastColor)
  const [picked, setPicked] = useState<string | null>(null)
  const [mine, setMine] = useState(false)
  const { regions: seen, lessons } = useProgress()
  const learnt = lessons.length >= LESSONS.length

  const owned: Record<string, number> = {}
  for (const w of wines) if (w.region in MAP.regions && w.bottles.length) owned[w.region] = (owned[w.region] ?? 0) + w.bottles.length
  const hasOwned = Object.keys(owned).length > 0

  const choose = (c: Color | null) => (setColor((lastColor = c)), setPicked(null), setMine(false))

  return (
    <main className="mx-auto max-w-6xl px-4 pt-[calc(.75rem+env(safe-area-inset-top))] pb-[calc(7.5rem+env(safe-area-inset-bottom))] lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-x-14 lg:px-8 lg:pt-24">
      <section className="relative">
        <h1 className="mt-3 pl-1 text-[2.125rem] leading-[1.1] lg:mt-0 lg:text-5xl">Découvrir</h1>
        {!learnt && <LessonsRow done={lessons} className="mt-4" />}
        <ColorPicker value={color} onChange={choose} className="mt-3" />
        <div id="carte">
          <WineMap color={color} picked={picked} onPick={setPicked} seen={seen} owned={mine ? owned : undefined} className="mt-3 lg:max-h-[calc(100dvh-19rem)]" />
        </div>
        <p role="status" className="mx-auto mt-2 max-w-sm text-center text-[15px] text-balance text-muted-foreground">
          {mine ? "Les régions de ta cave, avec leur nombre de bouteilles." : color ? COLOR_SAY[color] : "Touche une région pour la découvrir."}
        </p>
        <div className="mt-5 flex min-h-11 items-center gap-4 px-1">
          <div className="flex-1">
            <p className="text-[15px]">{seen.length ? `${plural(seen.length, "région explorée", "régions explorées")} sur ${REGIONS.length}` : `${REGIONS.length} régions à explorer`}</p>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/14">
              <span className="block h-full rounded-full bg-foreground transition-[width] duration-700" style={{ width: `${(seen.length / REGIONS.length) * 100}%` }} />
            </div>
          </div>
          {hasOwned && (
            <button
              type="button"
              aria-pressed={mine}
              onClick={() => (setMine(!mine), setPicked(null), setColor((lastColor = null)))}
              className="min-h-11 rounded-full bg-white/10 px-4 text-[15px] font-medium transition-colors hover:bg-white/16 focus-visible:outline-2 focus-visible:outline-ring aria-pressed:bg-foreground aria-pressed:text-black"
            >
              Ma cave
            </button>
          )}
        </div>
        <AnimatePresence>{picked && <Peek key={picked} name={picked} onClose={() => setPicked(null)} />}</AnimatePresence>
      </section>

      <section className="mt-10 lg:mt-0">
        <h2 className="pl-1 text-2xl">Les grandes familles</h2>
        <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-1">
          {COLORS.map((c) => (
            <li key={c.id} className="last:col-span-2 lg:last:col-span-1">
              <button
                type="button"
                onClick={() => go(`/decouvrir/famille/${c.id}`)}
                className="flex h-36 w-full items-center gap-4 rounded-3xl bg-card pr-6 pl-5 text-left hover:bg-white/14 focus-visible:outline-2 focus-visible:outline-ring lg:h-28"
              >
                <span className="flex-1 text-lg font-semibold">{c.many}</span>
                <img src={image(`stand-${FAMILY_BOTTLE[c.id]}`)} alt="" className="h-32 lg:h-24" />
              </button>
            </li>
          ))}
        </ul>
        {learnt && <LessonsRow done={lessons} className="mt-3" />}
      </section>
    </main>
  )
}

/** Entrée des leçons : reprend là où l'on s'est arrêté. */
function LessonsRow({ done, className }: { done: number[]; className?: string }) {
  const [open, setOpen] = useState(false)
  const next = LESSONS.findIndex((_, i) => !done.includes(i))
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={cn("flex min-h-16 w-full items-center gap-4 rounded-3xl bg-card px-5 text-left hover:bg-white/14 focus-visible:outline-2 focus-visible:outline-ring", className)}>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Les bases en 5 minutes</span>
          <span className="block text-[15px] text-muted-foreground">{next < 0 ? "Terminé. À revoir quand tu veux." : done.length ? `Suite : ${LESSONS[next].title}` : "Commence ici si tu débutes"}</span>
        </span>
        <span aria-hidden className="flex gap-1">{LESSONS.map((l, i) => <i key={l.title} className={cn("size-2 rounded-full", done.includes(i) ? "bg-foreground" : "bg-white/20")} />)}</span>
        <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="px-4">
          <SheetHeader className="px-2 pr-10 text-left">
            <SheetTitle>Les bases en 5 minutes</SheetTitle>
            <SheetDescription>Cinq petites leçons, une minute chacune.</SheetDescription>
          </SheetHeader>
          <ol className="mt-4">
            {LESSONS.map((l, i) => (
              <li key={l.title}>
                <button type="button" onClick={() => go(`/decouvrir/bases/${i + 1}`)} className="flex min-h-16 w-full items-center gap-4 rounded-2xl px-2 py-2.5 text-left hover:bg-white/8 focus-visible:outline-2 focus-visible:outline-ring">
                  <span className={cn("grid size-9 shrink-0 place-items-center rounded-full font-semibold tabular-nums", done.includes(i) ? "bg-white/12 text-muted-foreground" : i === next ? "bg-foreground text-black" : "bg-white/12")}>
                    {done.includes(i) ? <Check className="size-4.5" aria-label="Terminée" /> : i + 1}
                  </span>
                  <span className="min-w-0 flex-1"><span className="block font-medium">{l.title}</span><span className="block text-[15px] text-muted-foreground">{l.line}</span></span>
                  <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
                </button>
              </li>
            ))}
          </ol>
        </SheetContent>
      </Sheet>
    </>
  )
}

/** La fiche qui monte quand on touche une région : l'essentiel, puis « Explorer ». */
function Peek({ name, onClose }: { name: string; onClose: () => void }) {
  const { say, wine: [wine, color] } = PEEK[name]
  const { taste } = guideFor({ appellation: wine, region: name, color })
  const card = useRef<HTMLElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close.current()
    // La fiche suit la carte : elle se range quand on descend dans la page.
    let from = window.scrollY
    let settled = true
    // Petit écran : remonte la carte pour qu'elle reste visible au-dessus de la fiche.
    const map = document.getElementById("carte")!.getBoundingClientRect()
    if (matchMedia("(max-width: 1023px)").matches && map.top + map.height * 0.62 > window.innerHeight - card.current!.offsetHeight - 90) {
      from += map.top - 8
      settled = Math.abs(from - window.scrollY) < 4
      window.scrollTo({ top: from, behavior: "smooth" })
    }
    const onScroll = () => {
      const gap = Math.abs(window.scrollY - from)
      if (gap < 4) settled = true
      if (settled && gap > 160) close.current()
    }
    window.addEventListener("keydown", onKey)
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => (window.removeEventListener("keydown", onKey), window.removeEventListener("scroll", onScroll))
  }, [])
  return (
    <motion.section
      ref={card}
      aria-label={name}
      initial={{ opacity: 0, y: 60 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 40, transition: { duration: 0.18 } }}
      transition={{ type: "spring", stiffness: 260, damping: 28 }}
      className="fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom)*.6)] z-20 mx-auto max-w-md rounded-[28px] bg-[#232326] p-5 shadow-[inset_0_0_0_.5px_rgb(255_255_255/.18),0_12px_40px_rgb(0_0_0/.7)] lg:right-[max(2rem,calc(50%-34rem))] lg:bottom-8 lg:left-auto lg:w-88"
    >
      <button type="button" aria-label="Fermer" onClick={onClose} className="absolute top-2.5 right-2.5 grid size-11 place-items-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"><X className="size-5" /></button>
      <div aria-live="polite">
        <h2 className="pr-10 text-2xl">{name}</h2>
        <p className="mt-1 pr-4 leading-snug text-[#d1d1d6]">{say}</p>
      </div>
      <button type="button" onClick={() => openWine(wine, color)} className="mt-4 flex w-full items-center gap-5 rounded-2xl text-left focus-visible:outline-2 focus-visible:outline-ring">
        <Bottle wine={{ color, region: name, name: wine, vintage: null, appellation: "" }} className="w-8 shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm text-muted-foreground">À goûter en premier</span>
          <span className="mb-2 block font-semibold">{wine}</span>
          {taste && <TasteBars taste={taste} only={["body"]} />}
        </span>
      </button>
      <Button className="mt-4 w-full" onClick={() => openRegion(name)}>Explorer</Button>
    </motion.section>
  )
}

const FAMILY_BOTTLE: Record<Color, string> = { rouge: "bordeaux-rouge", blanc: "bourgogne-blanc", rose: "bordeaux-rose", bulles: "champagne-bulles", moelleux: "bordeaux-moelleux" }

/** Légende de la carte, et filtre au toucher. */
function ColorPicker({ value, onChange, only, className }: { value: Color | null; onChange: (c: Color | null) => void; only?: Color[]; className?: string }) {
  return (
    <div role="group" aria-label="Couleur à montrer sur la carte" className={cn("flex rounded-3xl bg-card p-1", className)}>
      {COLORS.filter((c) => !only || only.includes(c.id)).map((c) => (
        <button
          key={c.id}
          type="button"
          aria-pressed={value === c.id}
          onClick={() => onChange(value === c.id ? null : c.id)}
          className="flex h-15 min-w-0 flex-1 flex-col items-center justify-center gap-1.5 rounded-[1.25rem] text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring aria-pressed:bg-white/14"
        >
          <Dot color={c.id} />
          {c.many}
        </button>
      ))}
    </div>
  )
}

function RegionPage({ name, wines }: { name: string; wines: Wine[] }) {
  const [color, setColor] = useState<Color | null>(null)
  const [zone, setZone] = useState<string | null>(null)
  useEffect(() => seeRegion(name), [name])
  const zones = MAP.regions[name].zones
  const striped = !color && zones.some((z) => z.also && z.label)
  const { about, stars } = DISCOVER[name]
  const all = APPELLATIONS.filter((a) => a.region === name)
  const mine = wines.filter((w) => w.region === name && w.bottles.length)
  return (
    <Page title={name} fallback="/decouvrir">
      <WineMap region={name} color={color} picked={zone} onPick={(z) => setZone(z === zone ? null : z)} className="-mt-2 rounded-3xl bg-[#08080a]" />
      <div aria-live="polite">
        {zone ? (
          <motion.section key={zone} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-3 rounded-3xl bg-card p-5">
            <div className="flex items-center gap-3">
              <h2 className="flex-1 text-xl">{zone}</h2>
              <span className="flex gap-1.5" role="img" aria-label={zones.find((z) => z.name === zone)!.colors.map(many).join(", ")}>
                {zones.find((z) => z.name === zone)!.colors.map((c) => <Dot key={c} color={c} />)}
              </span>
            </div>
            <p className="mt-1.5 text-[#d1d1d6]"><Explain>{ZONES[name][zone].say}</Explain></p>
            <div className="mt-4 flex flex-wrap gap-2">
              {ZONES[name][zone].wines.map((w) => <Chip key={w} onClick={() => openWine(w, findAppellation(w)!.colors[0])}>{w}</Chip>)}
            </div>
          </motion.section>
        ) : (
          <p className="mt-3 text-center text-[15px] text-muted-foreground">Touche une zone pour voir ses vins.{striped && " Rayée : deux couleurs y comptent."}</p>
        )}
      </div>
      <ColorPicker value={color} onChange={(c) => (setColor(c), setZone(null))} only={zones.flatMap((z) => z.colors)} className="mt-3" />
      <p className="mt-6 px-1 text-lg"><Explain>{about}</Explain></p>
      <Owned wines={mine} />

      <h2 className="mt-10 mb-3 px-1 text-2xl">Vins emblématiques</h2>
      <ul className="overflow-hidden rounded-3xl bg-card">
        {stars.map((s) => (
          <Row key={s.name + s.color} onClick={() => openWine(s.name, s.color)} color={s.color} title={s.name} line={s.line} />
        ))}
      </ul>

      <h2 className="mt-10 mb-3 px-1 text-2xl"><Explain>Cépages</Explain></h2>
      <dl className="rounded-3xl bg-card px-5">
        {regionGrapes(name).map(([c, grapes]) => (
          <div key={c} className="flex gap-4 border-b py-4 last:border-0">
            <dt className="flex w-26 shrink-0 items-center gap-2.5 self-start text-muted-foreground"><Dot color={c} />{many(c)}</dt>
            <dd>{grapes.join(", ")}</dd>
          </div>
        ))}
      </dl>

      <Collapsible className="mt-8">
        <CollapsibleTrigger className="group flex min-h-11 w-full items-center justify-between rounded-xl px-1 text-lg font-medium focus-visible:outline-2 focus-visible:outline-ring">
          Toutes les appellations
          <ChevronDown className="size-5 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <ul className="mt-2 overflow-hidden rounded-3xl bg-card">
            {all.map((a) => <Row key={a.name} onClick={() => openWine(a.name, a.colors[0])} color={a.colors} title={a.name} />)}
          </ul>
        </CollapsibleContent>
      </Collapsible>
      <p className="mt-6 px-1 text-sm text-muted-foreground">Zones simplifiées, pour se repérer.</p>
    </Page>
  )
}

function WinePage({ name, region, colors, start, wines }: { name: string; region: string; colors: Color[]; start?: Color; wines: Wine[] }) {
  const [color, setColor] = useState(start && colors.includes(start) ? start : colors[0])
  const wine: Wine = {
    id: "", name, vintage: null, producer: "", color, country: FRANCE, region, appellation: name, bottles: [], price: null,
    format: "", location: "", boughtAt: "", boughtFrom: "", photoId: "", createdAt: 0,
  }
  const { drink } = guideFor(wine)
  const line = DISCOVER[region].stars.find((s) => s.name === name && s.color === color)?.line
  return (
    <Page title={name} fallback={`/decouvrir/region/${region}`}>
      <div className="-mt-8 flex items-center gap-6">
        <Bottle wine={{ color, region, name, vintage: null, appellation: "" }} className="w-22 shrink-0" />
        <div className="min-w-0">
          {line && <p className="text-lg"><Explain>{line}</Explain></p>}
          <button type="button" onClick={() => openRegion(region)} className="mt-2 inline-flex min-h-11 items-center gap-1 rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
            {region} <ChevronRight className="size-4.5" />
          </button>
        </div>
      </div>
      {colors.length > 1 && (
        <ToggleGroup type="single" value={color} onValueChange={(v) => v && setColor(v as Color)} aria-label="Couleur" className="mt-6 flex-wrap justify-start gap-2">
          {colors.map((c) => <ToggleGroupItem key={c} value={c}>{COLORS.find((x) => x.id === c)!.one}</ToggleGroupItem>)}
        </ToggleGroup>
      )}
      {drink && (
        <section className="mt-6 rounded-3xl bg-card p-5">
          <p className="text-sm text-muted-foreground">Quand l'ouvrir</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight">
            {drink[0] === 0 ? `Dans les ${drink[1]} ans` : `Entre ${drink[0]} et ${drink[1]} ans`}
          </p>
          <p className="text-muted-foreground">après la récolte</p>
        </section>
      )}
      <SheetPanel wine={wine} general />
      <Owned wines={wines.filter((w) => w.appellation === name && w.bottles.length)} />
    </Page>
  )
}

function FamilyPage({ color }: { color: Color }) {
  const f = FAMILIES[color]
  return (
    <Page title={many(color)} fallback="/decouvrir">
      <div className="flex items-center gap-6">
        <img src={image(`stand-${FAMILY_BOTTLE[color]}`)} alt="" className="-mt-3 w-22 shrink-0" />
        <p className="text-lg"><Explain>{f.about}</Explain></p>
      </div>
      <dl className="mt-7 rounded-3xl bg-card px-5">
        {[["Comment on le fait", f.how], ["Servir", f.temp], ["À table", f.dishes.join(", ")]].map(([k, v]) => (
          <div key={k} className="border-b py-4 last:border-0">
            <dt className="text-sm text-muted-foreground">{k}</dt>
            <dd className="mt-1"><Explain>{v}</Explain></dd>
          </div>
        ))}
      </dl>

      <h2 className="mt-10 mb-3 px-1 text-2xl">Les styles</h2>
      <ul className="space-y-3">
        {f.styles.map((s) => (
          <li key={s.name} className="rounded-3xl bg-card p-5">
            <p className="text-lg font-semibold">{s.name}</p>
            <p className="mt-0.5 text-muted-foreground"><Explain>{s.line}</Explain></p>
            <div className="mt-3 flex flex-wrap gap-2">
              {s.wines.map((w) => <Chip key={w} onClick={() => openWine(w, color)}>{w}</Chip>)}
            </div>
          </li>
        ))}
      </ul>

      <h2 className="mt-10 mb-4 px-1 text-2xl">Où le trouver</h2>
      <WineMap color={color} onPick={(r) => r && openRegion(r)} />
      <div className="mt-4 flex flex-wrap gap-2">
        {f.regions.map((r) => <Chip key={r} onClick={() => openRegion(r)}>{r}</Chip>)}
      </div>
    </Page>
  )
}

const Dot = ({ color }: { color: Color }) => <i className="size-3 shrink-0 rounded-full" style={{ background: TINT[color] }} />

const Chip = ({ onClick, children }: { onClick: () => void; children: string }) => (
  <button type="button" onClick={onClick} className="min-h-11 rounded-full bg-white/10 px-4 text-[15px] font-medium hover:bg-white/16 focus-visible:outline-2 focus-visible:outline-ring">
    {children}
  </button>
)

function Row({ onClick, color, title, line }: { onClick: () => void; color: Color | Color[]; title: string; line?: string }) {
  return (
    <li className="border-b last:border-0">
      <button type="button" onClick={onClick} className="flex min-h-13 w-full items-center gap-4 px-5 py-3.5 text-left hover:bg-white/4 focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring">
        {!Array.isArray(color) && <Dot color={color} />}
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{title}</span>
          {line && <span className="mt-0.5 block text-muted-foreground">{line}</span>}
        </span>
        {Array.isArray(color) && <span className="flex gap-1.5">{color.map((c) => <Dot key={c} color={c} />)}</span>}
        <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
      </button>
    </li>
  )
}

/** Rappelle ce que l'on a déjà en cave. */
function Owned({ wines }: { wines: Wine[] }) {
  if (!wines.length) return null
  return (
    <section className="mt-8">
      <h2 className="mb-3 px-1 text-2xl">Dans ta cave</h2>
      <ul className="overflow-hidden rounded-3xl bg-card">
        {wines.map((w) => (
          <Row
            key={w.id}
            onClick={() => go(`/etagere/${w.bottles[0] || "a-ranger"}/${w.id}`)}
            color={w.color}
            title={`${w.name} ${w.vintage ?? ""}`.trim()}
            line={bottlesLabel(w.bottles.length)}
          />
        ))}
      </ul>
    </section>
  )
}
