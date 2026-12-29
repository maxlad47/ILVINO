import { ChevronLeft } from "lucide-react"
import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { back } from "@/lib/router"

/** Écran secondaire : retour, titre, contenu. */
export function Page({ title, fallback, children }: { title: string; fallback?: string; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-xl px-5 pt-[calc(.5rem+env(safe-area-inset-top))] pb-[calc(3rem+env(safe-area-inset-bottom))] lg:pt-8">
      <Button variant="secondary" size="icon" className="-ml-1" aria-label="Retour" onClick={() => back(fallback)}>
        <ChevronLeft className="!size-6 -translate-x-px" />
      </Button>
      <h1 className="mt-2 mb-7 text-[2.125rem] leading-[1.1] lg:text-5xl">{title}</h1>
      {children}
    </main>
  )
}
