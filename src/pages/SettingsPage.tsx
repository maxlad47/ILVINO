import { useState } from "react"
import { toast } from "sonner"
import { CellarEditor } from "@/components/CellarEditor"
import { Page } from "@/components/Page"
import { SyncPanel } from "@/components/SyncPanel"
import { Button } from "@/components/ui/button"
import { back } from "@/lib/router"
import { saveCellar } from "@/lib/store"
import type { Cellar } from "@/lib/wine"

export function SettingsPage({ cellar }: { cellar: Cellar }) {
  const [draft, setDraft] = useState(cellar)
  const changed = JSON.stringify(draft) !== JSON.stringify(cellar)
  async function save() {
    await saveCellar(draft)
    back()
    toast("Cave réorganisée")
  }
  return (
    <Page title="Régler ma cave">
      <CellarEditor value={draft} onChange={setDraft} />
      <Button size="lg" className="mt-6 w-full" disabled={!changed} onClick={() => void save()}>
        Enregistrer
      </Button>
      <section className="mt-14 border-t pt-8">
        <h2 className="mb-3 text-2xl">Synchronisation</h2>
        <SyncPanel />
      </section>
      <p className="mt-14 text-sm text-muted-foreground">
        Noms de producteurs tirés d'<a className="underline" href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer">Open Food Facts</a>, sous licence ODbL.
      </p>
    </Page>
  )
}
