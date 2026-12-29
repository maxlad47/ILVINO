import { Thermometer, Wine as Glass } from "lucide-react"
import { Explain } from "@/components/Explain"
import { TastePanel } from "@/components/Taste"
import { guideFor } from "@/data/guide"
import { sheetOf, VERDICTS } from "@/lib/sheet"
import { cn } from "@/lib/utils"
import type { Wine } from "@/lib/wine"

export function VerdictCard({ wine }: { wine: Wine }) {
  const s = sheetOf(wine)
  const year = new Date().getFullYear()
  return (
    <section aria-label="Quand l'ouvrir" className="mt-6 rounded-3xl bg-card p-5">
      {s.verdict && <p className="text-3xl font-semibold tracking-tight">{VERDICTS[s.verdict]}</p>}
      <p className={cn("text-muted-foreground", s.verdict && "mt-1")}>{s.advice || "Pas de repère de garde pour ce vin"}</p>
      {s.from !== null && s.to !== null && <Timeline start={Math.min(wine.vintage ?? s.from, s.from)} from={s.from} to={s.to} year={year} />}
    </section>
  )
}

/** Comment le servir, avec quoi, d'où il vient. */
export function SheetPanel({ wine, general }: { wine: Wine; general?: boolean }) {
  const s = sheetOf(wine)
  const { taste } = guideFor(wine)
  const rows: [string, string[]][] = [["Arômes", s.aromas], ["À table", s.dishes], ["Cépages", s.grapes]]
  return (
    <>
      {taste && <TastePanel taste={taste} className="mt-6" />}
      <div className={cn("grid grid-cols-2 gap-3", taste ? "mt-3" : "mt-6")}>
        <Tile icon={<Thermometer />} label="Servir" value={s.temp} />
        <Tile icon={<Glass />} label="Ouvrir" value={<Explain>{s.open}</Explain>} />
      </div>

      <dl className="mt-3 rounded-3xl bg-card px-5">
        {rows.filter(([, v]) => v.length).map(([k, v]) => (
          <div key={k} className="border-b py-4 last:border-0">
            <dt className="text-sm text-muted-foreground"><Explain>{k}</Explain></dt>
            <dd className="mt-1">{v.join(", ")}</dd>
          </div>
        ))}
      </dl>
      {s.about && <p className="mt-5 px-1"><Explain>{s.about}</Explain></p>}
      <p className="mt-3 px-1 text-sm text-muted-foreground">
        {general ? "Repères habituels. Chaque domaine a son style." : s.precise ? "Conseils estimés par IA pour ce vin." : s.grapes.length ? "Repères habituels de l'appellation, pas de ce domaine précis." : "Repères généraux pour ce type de vin."}
      </p>
    </>
  )
}

const Tile = ({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) => (
  <div className="rounded-3xl bg-card p-5 [&_svg]:size-6 [&_svg]:text-muted-foreground">
    {icon}
    <p className="mt-3 text-sm text-muted-foreground">{label}</p>
    <p className="mt-0.5 font-medium">{value}</p>
  </div>
)

/** Du millésime à la fin de l'apogée, avec un repère sur aujourd'hui. */
function Timeline({ start, from, to, year }: { start: number; from: number; to: number; year: number }) {
  const end = Math.max(to, year) + Math.max(1, Math.round((to - start) * 0.12))
  const at = (y: number) => `${Math.min(100, Math.max(0, ((y - start) / (end - start)) * 100))}%`
  return (
    <div className="mt-6 mb-1" role="img" aria-label={`Apogée de ${from} à ${to}, nous sommes en ${year}`}>
      <div className="relative h-2 rounded-full bg-white/14">
        <span className="absolute inset-y-0 rounded-full bg-foreground/80" style={{ left: at(from), right: `calc(100% - ${at(to)})` }} />
        <span className="absolute top-1/2 size-5 -translate-1/2 rounded-full border-4 border-card bg-[#ff9f0a]" style={{ left: at(year) }} />
      </div>
      <div className="mt-3 flex justify-between text-sm text-muted-foreground tabular-nums">
        <span>Apogée {from} à {to}</span>
        <span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-[#ff9f0a]" />{year}</span>
      </div>
    </div>
  )
}
