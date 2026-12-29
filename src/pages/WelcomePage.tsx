import { useState } from "react"
import { Cabinet } from "@/components/Cabinet"
import { CellarEditor, newShelf } from "@/components/CellarEditor"
import { SyncPanel } from "@/components/SyncPanel"
import { Button } from "@/components/ui/button"
import { useAccount } from "@/lib/account"
import { DEFAULT_THEMES, layout, withShow } from "@/lib/cellar"
import { saveCellar } from "@/lib/store"
import type { Cellar } from "@/lib/wine"

export function WelcomePage() {
  const { available } = useAccount()
  const [draft, setDraft] = useState<Cellar>(() => withShow({ cols: 6, shelves: DEFAULT_THEMES.map(newShelf) }))
  const [signIn, setSignIn] = useState(false)
  return (
    <main className="mx-auto grid max-w-6xl gap-7 px-5 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-[calc(3rem+env(safe-area-inset-bottom))] lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-16 lg:gap-y-8 lg:px-8 lg:pt-12">
      <header>
        <p className="text-lg font-semibold tracking-[.02em]">ILVINO</p>
        <h1 className="mt-5 text-[2.75rem] leading-[1.04] lg:text-7xl">Compose ta cave</h1>
        <p className="mt-4 text-xl leading-snug text-muted-foreground">Donne-lui la taille de la vraie. Tu pourras tout changer plus tard.</p>
      </header>
      <div className="lg:sticky lg:top-12 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <Cabinet cellar={draft} layout={layout(draft, [])} />
      </div>
      <div>
        <CellarEditor value={draft} onChange={setDraft} />
        <Button size="lg" className="mt-8 w-full" onClick={() => void saveCellar(draft)}>
          Installer ma cave
        </Button>
        {available && (
          <div className="mt-8">
            {signIn ? <SyncPanel /> : <Button variant="ghost" className="w-full" onClick={() => setSignIn(true)}>J'ai déjà une cave en ligne</Button>}
          </div>
        )}
      </div>
    </main>
  )
}
