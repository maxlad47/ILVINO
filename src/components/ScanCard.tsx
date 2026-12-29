import { Camera, Images, LoaderCircle, Sparkles } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import type { Reading } from "@/lib/label"
import { cn } from "@/lib/utils"

type Props = { state: Reading | "busy" | "failed" | null; photo: string | null; onPhoto: (file: File) => void; onMore: (file: File) => void; problem: string | null; onRetry: () => void }

/** Photographier l'étiquette remplit la fiche. */
export function ScanCard({ state, photo, onPhoto, onMore, problem, onRetry }: Props) {
  const pick = (send = onPhoto) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (file) send(file)
  }
  const focus = "cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-ring"
  const found = typeof state === "object" && state
  const missing = found ? [!found.name && "le nom", !found.appellation && "l'appellation", !found.vintage && found.color !== "bulles" && "le millésime", !found.color && "la couleur"].filter(Boolean) : []

  if (state === "busy")
    return (
      <div role="status" className="mb-8 flex items-center gap-4 rounded-3xl bg-card p-5">
        <LoaderCircle className="size-6 animate-spin motion-reduce:animate-none" />
        Je lis l'étiquette…
      </div>
    )

  if (state)
    return (
      <div className="mb-8 flex items-center gap-4 rounded-3xl bg-card p-4">
        {photo && <img src={photo} alt="Photo de l'étiquette" className="h-24 w-18 shrink-0 rounded-xl object-cover" />}
        <div className="min-w-0 space-y-2">
          <p role="status">
            {!found
              ? "Je n'ai pas réussi à lire. Rapproche-toi de l'étiquette, bien éclairée."
              : missing.length
                ? `Il me manque ${new Intl.ListFormat("fr").format(missing as string[])}. Vérifie le reste.`
                : "Tout est rempli, vérifie et range."}
          </p>
          {problem && (
            <>
              <p className="text-sm text-muted-foreground">{problem} J'ai lu sans IA, c'est moins fiable.</p>
              <Button type="button" variant="outline" size="sm" className="min-h-11" onClick={onRetry}>
                <Sparkles /> Réessayer avec l'IA
              </Button>
            </>
          )}
          {missing.length > 0 && (
            <label className={buttonVariants({ variant: "outline", size: "sm", className: cn("min-h-11", focus) })}>
              <Camera /> Ajouter le dos ou le col
              <input type="file" accept="image/*" className="sr-only" onChange={pick(onMore)} />
            </label>
          )}
          <label className={cn("flex w-fit min-h-11 items-center gap-2 rounded-full text-muted-foreground hover:text-foreground", focus)}>
            <Camera className="size-5" /> Reprendre la photo
            <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={pick()} />
          </label>
        </div>
      </div>
    )

  return (
    <div className="mb-10">
      <label className={buttonVariants({ size: "lg", className: cn("h-16 w-full text-lg", focus) })}>
        <Camera className="!size-6" /> Photographier l'étiquette
        <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={pick()} />
      </label>
      <label className={buttonVariants({ variant: "ghost", className: cn("mt-2 w-full", focus) })}>
        <Images /> Choisir une photo
        <input type="file" accept="image/*" className="sr-only" onChange={pick()} />
      </label>
      <p className="mt-6 border-t pt-6 text-muted-foreground">Ou remplis à la main. Seul le nom est obligatoire.</p>
    </div>
  )
}
