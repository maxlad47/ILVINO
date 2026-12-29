import { BookOpen, SlidersHorizontal } from "lucide-react"
import { Cabinet } from "@/components/Cabinet"
import { rememberShelf } from "@/components/shelfRect"
import { Button } from "@/components/ui/button"
import { layout } from "@/lib/cellar"
import { go } from "@/lib/router"
import { bottlesLabel, COLORS, plural, type Cellar, type Wine } from "@/lib/wine"

export function CellarPage({ cellar, wines }: { cellar: Cellar; wines: Wine[] }) {
  const l = layout(cellar, wines)
  const room = cellar.cols * cellar.shelves.length - (l.total - l.tray.length)
  const byColor = COLORS.map((c) => ({
    ...c,
    count: wines.filter((w) => w.color === c.id).reduce((n, w) => n + w.bottles.length, 0),
  })).filter((c) => c.count > 0)

  return (
    <main className="mx-auto grid max-w-6xl gap-x-16 px-4 pt-[calc(.75rem+env(safe-area-inset-top))] pb-[calc(6.5rem+env(safe-area-inset-bottom))] lg:min-h-dvh lg:grid-cols-[minmax(0,19rem)_1fr] lg:items-center lg:px-8 lg:pt-28 lg:pb-12">
      <header className="lg:self-start lg:pt-10">
        <div className="flex items-center justify-between lg:hidden">
          <span className="pl-1 font-display text-[1.7rem] leading-none">ILVINO</span>
          <Shortcuts />
        </div>
        <h1 className="mt-3 pl-1 text-base text-muted-foreground lg:mt-0 lg:pl-0 lg:font-display lg:text-5xl lg:leading-[1.08] lg:text-foreground">
          {bottlesLabel(l.total)}
          <span className="lg:mt-3 lg:block lg:font-sans lg:text-lg lg:text-muted-foreground">
            <span className="lg:hidden">, </span>
            {plural(room, "place libre", "places libres")}
          </span>
        </h1>
        <dl className="mt-8 hidden border-t lg:block">
          {byColor.map((c) => (
            <div key={c.id} className="flex justify-between border-b py-3">
              <dt>{c.many}</dt>
              <dd className="tabular-nums">{c.count}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 -ml-3 hidden lg:block">
          <Shortcuts labels />
        </div>
      </header>

      <div className="mt-4 lg:mt-0">
        {l.total === 0 && (
          <div className="mb-5 text-center">
            <Button onClick={() => go("/ajouter")}>Ajouter ma première bouteille</Button>
          </div>
        )}
        <Cabinet cellar={cellar} layout={l} onOpen={(id, rect) => (rememberShelf(rect), go(`/etagere/${id}`))} />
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
    { path: "/journal", label: "Journal de dégustation", icon: BookOpen },
    { path: "/reglages", label: "Régler ma cave", icon: SlidersHorizontal },
  ]
  return (
    <div className={labels ? "flex flex-col items-start" : "flex"}>
      {items.map(({ path, label, icon: Icon }) => (
        <Button key={path} variant="ghost" size={labels ? "sm" : "icon"} className={labels ? "px-3 text-base" : ""} aria-label={label} onClick={() => go(path)}>
          <Icon strokeWidth={1.7} />
          {labels && label}
        </Button>
      ))}
    </div>
  )
}
