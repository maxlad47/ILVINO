import { ChevronLeft } from "lucide-react"
import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { back } from "@/lib/router"

/** Écran secondaire : retour, titre, contenu. */
export function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-xl px-5 pt-[calc(.5rem+env(safe-area-inset-top))] pb-[calc(3rem+env(safe-area-inset-bottom))] lg:pt-8">
      <Button variant="ghost" size="icon" className="-ml-3" aria-label="Retour" onClick={() => back()}>
        <ChevronLeft className="!size-6" />
      </Button>
      <h1 className="mt-1 mb-7 font-display text-4xl leading-tight">{title}</h1>
      {children}
    </main>
  )
}
