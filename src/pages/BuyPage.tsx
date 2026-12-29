import { Check, ChevronRight, X } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { WishButton } from "@/components/WishButton"
import { findAppellation } from "@/data/appellations"
import { BUDGETS, IDEAS, TIPS, type Budget } from "@/data/buy"
import { TINT } from "@/data/discover"
import { go } from "@/lib/router"
import { saveWishes } from "@/lib/store"
import { COLORS, type Cellar, type Color, type Wine } from "@/lib/wine"

// Gardés quand on revient d'un vin.
let last: { color: Color; budget: Budget } = { color: "rouge", budget: "moyen" }

/** Quoi acheter : une couleur, un budget, des appellations sûres, et sa liste. */
export function BuyPage({ cellar, wines }: { cellar: Cellar; wines: Wine[] }) {
  const mine = wines.filter((w) => w.bottles.length)
  const missing = mine.length ? COLORS.filter((c) => !mine.some((w) => w.color === c.id)) : []
  const [color, setColor] = useState(last.color)
  const [budget, setBudget] = useState(last.budget)
  last = { color, budget }
  const wishes = cellar.wishes ?? []
  const ideas = IDEAS.filter((i) => i.color === color && i.budget === budget)
  const chosen = BUDGETS.find((b) => b.id === budget)!
  const pill = "rounded-full text-[15px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring"

  return (
    <main className="mx-auto max-w-6xl px-4 pt-[calc(.75rem+env(safe-area-inset-top))] pb-[calc(7.5rem+env(safe-area-inset-bottom))] lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-x-14 lg:px-8 lg:pt-24">
      <section>
        <h1 className="mt-3 pl-1 text-[2.125rem] leading-[1.1] lg:mt-0 lg:text-5xl">Acheter</h1>
        {missing.length > 0 && missing.length < COLORS.length && (
          <button type="button" onClick={() => setColor(missing[0].id)} className="mt-4 flex min-h-16 w-full items-center gap-4 rounded-3xl bg-card px-5 py-3 text-left hover:bg-white/14 focus-visible:outline-2 focus-visible:outline-ring">
            <span aria-hidden className="flex -space-x-1">{missing.map((c) => <i key={c.id} className="size-4 rounded-full border-2 border-card" style={{ background: TINT[c.id] }} />)}</span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">Il manque à ta cave</span>
              <span className="block text-[15px] text-muted-foreground">{new Intl.ListFormat("fr").format(missing.map((c) => MISS[c.id]))}</span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
          </button>
        )}

        <div role="group" aria-label="Couleur" className="mt-4 flex rounded-3xl bg-card p-1">
          {COLORS.map((c) => (
            <button key={c.id} type="button" aria-pressed={color === c.id} onClick={() => setColor(c.id)} className="flex h-15 min-w-0 flex-1 flex-col items-center justify-center gap-1.5 rounded-[1.25rem] text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring aria-pressed:bg-white/14">
              <i className="size-3 rounded-full" style={{ background: TINT[c.id] }} />{c.many}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Budget par bouteille" className="mt-3 flex rounded-full bg-card p-1">
          {BUDGETS.map((b) => (
            <button key={b.id} type="button" aria-pressed={budget === b.id} onClick={() => setBudget(b.id)} className={`${pill} min-h-11 min-w-0 flex-1 px-1 aria-pressed:bg-foreground aria-pressed:text-black`}>{b.label}</button>
          ))}
        </div>

        <h2 className="mt-7 px-1 text-2xl">{chosen.line}</h2>
        <ul className="mt-3 overflow-hidden rounded-3xl bg-card">
          {ideas.map((i) => (
            <li key={i.name} className="flex items-center border-b pr-3 last:border-0">
              <button type="button" onClick={() => go(`/decouvrir/vin/${i.name}/${i.color}`)} className="min-w-0 flex-1 py-3.5 pr-2 pl-5 text-left focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring">
                <span className="block font-medium">{i.name} <span className="font-normal text-muted-foreground">{findAppellation(i.name)!.region !== i.name && findAppellation(i.name)!.region}</span></span>
                <span className="mt-0.5 block text-[15px] leading-snug text-muted-foreground">{i.why}</span>
              </button>
              <WishButton name={i.name} />
            </li>
          ))}
        </ul>
        <p className="mt-3 px-1 text-sm text-muted-foreground">Prix habituels d'une bouteille chez un caviste, à titre d'ordre de grandeur. Touche le cœur pour garder une idée.</p>
      </section>

      <section className="mt-10 lg:mt-0">
        <h2 className="px-1 text-2xl">Ma liste</h2>
        {wishes.length ? (
          <ul className="mt-3 overflow-hidden rounded-3xl bg-card">
            {wishes.map((name) => (
              <li key={name} className="flex min-h-16 items-center gap-1 border-b py-2 pr-2 pl-5 last:border-0">
                <span className="min-w-0 flex-1"><span className="block font-medium">{name}</span><span className="block text-[15px] text-muted-foreground">{findAppellation(name)?.region}</span></span>
                <Button variant="outline" size="sm" aria-label={`${name} : achetée, l'ajouter à ma cave`} onClick={() => go(`/ajouter/${name}`)}><Check /> Achetée</Button>
                <Button variant="ghost" size="icon" aria-label={`Retirer ${name} de ma liste`} onClick={() => void saveWishes(wishes.filter((w) => w !== name))}><X /></Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 px-1 text-muted-foreground">Vide pour l'instant. Elle te suivra chez le caviste, même sans réseau.</p>
        )}
        <h2 className="mt-10 px-1 text-2xl">Bien choisir</h2>
        <dl className="mt-3 rounded-3xl bg-card px-5">
          {TIPS.map(([title, text]) => (
            <div key={title} className="border-b py-4 last:border-0"><dt className="font-medium">{title}</dt><dd className="mt-0.5 text-[15px] text-muted-foreground">{text}</dd></div>
          ))}
        </dl>
      </section>
    </main>
  )
}

const MISS: Record<Color, string> = { rouge: "un rouge", blanc: "un blanc", rose: "un rosé", bulles: "des bulles", moelleux: "un moelleux" }
