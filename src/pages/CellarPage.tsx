import { BookOpen, ChevronRight, Search, SlidersHorizontal } from "lucide-react"
import { Cabinet } from "@/components/Cabinet"
import { rememberShelf } from "@/components/shelfRect"
import { Button } from "@/components/ui/button"
import { isUrgent } from "@/lib/browse"
import { layout } from "@/lib/cellar"
import { go } from "@/lib/router"
import { bottlesLabel, COLORS, plural, SHOW, type Cellar, type Wine } from "@/lib/wine"

export function CellarPage({ cellar, wines, open }: { cellar: Cellar; wines: Wine[]; open: boolean }) {
  const l = layout(cellar, wines)
  const room = cellar.shelves.reduce((n, s) => n + (s.id === SHOW ? 0 : cellar.cols - l.shelves.get(s.id)!.length), 0)
  const urgent = wines.filter((w) => w.bottles.length && isUrgent(w))
  const byColor = COLORS.map((c) => ({
    ...c,
    count: wines.filter((w) => w.color === c.id).reduce((n, w) => n + w.bottles.length, 0),
  })).filter((c) => c.count > 0)

  return (
    <main className="mx-auto grid max-w-6xl overflow-x-clip gap-x-16 px-4 pt-[calc(.75rem+env(safe-area-inset-top))] pb-[calc(7.5rem+env(safe-area-inset-bottom))] lg:min-h-dvh lg:grid-cols-[minmax(0,19rem)_1fr] lg:items-center lg:px-8 lg:pt-28 lg:pb-12">
      <header className="lg:self-start lg:pt-10">
        <div className="flex items-center justify-between lg:hidden">
          <span className="pl-1 text-lg font-semibold tracking-[.02em]">ILVINO</span>
          <Shortcuts />
        </div>
        <h1 className="mt-3 pl-1 text-[2.125rem] leading-[1.1] lg:mt-0 lg:pl-0 lg:text-5xl">
          {bottlesLabel(l.total)}
          <span className="mt-1 block text-lg font-normal tracking-normal text-muted-foreground lg:mt-3 lg:text-xl">
            {plural(room, "place libre", "places libres")}
          </span>
        </h1>
        {urgent.length > 0 && (
          <button type="button" onClick={() => go("/bouteilles/bientot")} className="mt-5 flex min-h-16 w-full items-center gap-4 rounded-3xl bg-card px-5 py-3 text-left hover:bg-white/14 focus-visible:outline-2 focus-visible:outline-ring lg:mt-8">
            <span aria-hidden className="size-2.5 shrink-0 rounded-full bg-[#ff9f0a]" />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{urgent.length === 1 ? "Un vin à ouvrir bientôt" : `${urgent.length} vins à ouvrir bientôt`}</span>
              <span className="block truncate text-[15px] text-muted-foreground">{urgent.map((w) => w.name).join(", ")}</span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
          </button>
        )}
        <dl className="mt-10 hidden rounded-3xl bg-card px-5 lg:block">
          {byColor.map((c) => (
            <div key={c.id} className="flex justify-between border-b py-3.5 last:border-0">
              <dt>{c.many}</dt>
              <dd className="tabular-nums">{c.count}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 -ml-3 hidden lg:block">
          <Shortcuts labels />
        </div>
      </header>

      <div className="mt-6 lg:mt-0">
        {l.total === 0 && (
          <div className="mb-5 text-center">
            <Button onClick={() => go("/ajouter")}>Ajouter ma première bouteille</Button>
          </div>
        )}
        <Cabinet cellar={cellar} layout={l} open={open} onOpen={(id, rect) => (rememberShelf(rect), go(`/etagere/${id}`))} />
        {l.tray.length > 0 && (
          <Button variant="outline" className="mx-auto mt-5 flex" onClick={() => go("/etagere/a-ranger")}>
            {bottlesLabel(l.tray.length)} à ranger
          </Button>
        )}
      </div>
    </main>
  )
}

function Shortcuts({ labels }: { labels?: boolean }) {
  const items = [
    { path: "/bouteilles/toutes", label: "Chercher une bouteille", icon: Search },
    { path: "/journal", label: "Journal de dégustation", icon: BookOpen },
    { path: "/reglages", label: "Régler ma cave", icon: SlidersHorizontal },
  ]
  return (
    <div className={labels ? "flex flex-col items-start" : "flex gap-2.5"}>
      {items.map(({ path, label, icon: Icon }) => (
        <Button key={path} variant={labels ? "ghost" : "secondary"} size={labels ? "sm" : "icon"} className={labels ? "px-3 text-base" : ""} aria-label={label} onClick={() => go(path)}>
          <Icon strokeWidth={1.7} />
          {labels && label}
        </Button>
      ))}
    </div>
  )
}
