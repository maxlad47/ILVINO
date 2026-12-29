import { Barcode, Camera, Images, LoaderCircle } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import type { Scan } from "@/lib/scan"
import { cn } from "@/lib/utils"

type Props = {
  state: Scan | "busy" | "failed" | null
  /** Une autre image est lue, parce que la première laisse un doute. */
  again: boolean
  photo: string | null
  /** Ouvre la caméra, pour l'étiquette ou pour le code-barres. */
  onFilm: (what: "label" | "code") => void
  onPhoto: (file: File) => void
  onMore: (file: File) => void
}

/** Photographier l'étiquette remplit la fiche. */
export function ScanCard({ state, again, photo, onFilm, onPhoto, onMore }: Props) {
  const pick = (send = onPhoto) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (file) send(file)
  }
  const focus = "cursor-pointer focus-visible:outline-2 has-focus-visible:outline-2 has-focus-visible:outline-ring"
  const found = typeof state === "object" && state
  const missing = found ? [!found.name && "le nom", !found.appellation && "l'appellation", !found.vintage && found.color !== "bulles" && "le millésime", !found.color && "la couleur"].filter(Boolean) : []

  if (state === "busy")
    return (
      <div role="status" className="mb-8 flex items-center gap-4 rounded-3xl bg-card p-5">
        <LoaderCircle className="size-6 animate-spin motion-reduce:animate-none" />
        {again ? "Un doute : je relis sur une autre image…" : "Je lis l'étiquette…"}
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
                ? `Il me manque ${new Intl.ListFormat("fr").format(missing as string[])}. ${found.sure || !found.name ? "Vérifie le reste." : "Je ne suis pas sûr du nom : vérifie-le."}`
                : found.sure
                  ? "Tout est rempli, vérifie et range."
                  : "Je ne suis pas sûr du nom : compare-le à l'étiquette."}
            {found && found.code === "unknown" && " Son code-barres n'est pas dans ma liste."}
          </p>
          {found && !found.code && (missing.length > 0 || !found.sure) && (
            <Button type="button" variant="outline" size="sm" className="min-h-11" onClick={() => onFilm("code")}>
              <Barcode /> Scanner le code-barres
            </Button>
          )}
          {missing.length > 0 && (
            <label className={buttonVariants({ variant: "outline", size: "sm", className: cn("min-h-11", focus) })}>
              <Camera /> Ajouter le dos ou le col
              <input type="file" accept="image/*" className="sr-only" onChange={pick(onMore)} />
            </label>
          )}
          <button type="button" className={cn("flex w-fit min-h-11 items-center gap-2 rounded-full text-muted-foreground hover:text-foreground", focus)} onClick={() => onFilm("label")}>
            <Camera className="size-5" /> Recommencer
          </button>
        </div>
      </div>
    )

  return (
    <div className="mb-10">
      <Button type="button" size="lg" className="h-16 w-full text-lg" onClick={() => onFilm("label")}>
        <Camera className="!size-6" /> Scanner l'étiquette
      </Button>
      <label className={buttonVariants({ variant: "ghost", className: cn("mt-2 w-full", focus) })}>
        <Images /> Choisir une photo
        <input type="file" accept="image/*" className="sr-only" onChange={pick()} />
      </label>
      {state === "failed" && (
        <Button type="button" variant="ghost" className="mt-2 w-full" onClick={() => onFilm("code")}>
          <Barcode /> Scanner le code-barres
        </Button>
      )}
      <p className="mt-6 border-t pt-6 text-muted-foreground">Ou remplis à la main. Seul le nom est obligatoire.</p>
    </div>
  )
}
