import { useState } from "react"
import { Page } from "@/components/Page"
import { TastingSheet } from "@/components/TastingSheet"
import { deleteTasting, saveTasting } from "@/lib/store"
import { longDate, type Tasting } from "@/lib/wine"

export function JournalPage({ tastings }: { tastings: Tasting[] }) {
  const [open, setOpen] = useState<Tasting | null>(null)
  return (
    <Page title="Journal de dégustation">
      {tastings.length === 0 ? (
        <p className="text-lg text-muted-foreground">Les bouteilles que tu marques comme bues apparaissent ici, avec ta note.</p>
      ) : (
        <ul className="overflow-hidden rounded-3xl bg-card">
          {tastings.map((t) => (
            <li key={t.id} className="border-b last:border-0">
              <button type="button" onClick={() => setOpen(t)} className="flex w-full items-start gap-4 px-5 py-4.5 text-left hover:bg-white/4 focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring">
                <span className="w-16 shrink-0 text-3xl leading-none font-semibold tracking-tight tabular-nums">
                  {t.score?.toLocaleString("fr-FR") ?? <span className="text-muted-foreground">–</span>}
                  {t.score !== null && <span className="sr-only"> sur 20</span>}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium [overflow-wrap:anywhere]">{t.name} {t.vintage}</span>
                  <span className="block text-muted-foreground">{longDate(t.date)}</span>
                  {t.note && <span className="mt-2 block [overflow-wrap:anywhere] whitespace-pre-line">{t.note}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && (
        <TastingSheet
          title={`${open.name} ${open.vintage ?? ""}`}
          description={[open.producer, open.region].filter(Boolean).join(", ") || "Dégustation"}
          initial={open}
          submitLabel="Enregistrer"
          onSubmit={(input) => (void saveTasting({ ...open, ...input }), setOpen(null))}
          onDelete={() => (void deleteTasting(open.id), setOpen(null))}
          onClose={() => setOpen(null)}
        />
      )}
    </Page>
  )
}
