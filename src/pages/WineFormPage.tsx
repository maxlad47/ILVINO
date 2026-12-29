import { Camera, ChevronDown } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { AppellationField } from "@/components/AppellationField"
import { Field, Stepper } from "@/components/Field"
import { Page } from "@/components/Page"
import { AskCard } from "@/components/AskCard"
import { ScanCard } from "@/components/ScanCard"
import { Button, buttonVariants } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { findAppellation, REGIONS } from "@/data/appellations"
import { freeSlots, place, resize } from "@/lib/cellar"
import { local } from "@/lib/db"
import type { Reading } from "@/lib/label"
import { shrink } from "@/lib/photo"
import { back, go } from "@/lib/router"
import { scan } from "@/lib/scan"
import { deleteWine, saveWine } from "@/lib/store"
import { usePhoto } from "@/lib/usePhoto"
import { cn } from "@/lib/utils"
import { COLORS, FORMATS, FRANCE, themeLabel, today, type Cellar, type Color, type Wine } from "@/lib/wine"

const blank = (): Wine => ({
  id: crypto.randomUUID(), name: "", vintage: null, producer: "", color: "rouge", country: FRANCE, region: "",
  appellation: "", bottles: [], price: null, format: "Bouteille", location: "", boughtAt: "", boughtFrom: "",
  photoId: "", createdAt: Date.now(),
})

/** Photos gardées pendant qu'on interroge une autre app. */
type Draft = { picture: string; photos: string[]; at: number }

export function WineFormPage({ wine, cellar, wines }: { wine?: Wine; cellar: Cellar; wines: Wine[] }) {
  const [w, setW] = useState<Wine>(() => wine ?? blank())
  const [foreign, setForeign] = useState(w.country !== FRANCE)
  const [vintage, setVintage] = useState(w.vintage?.toString() ?? "")
  const [price, setPrice] = useState(w.price?.toString().replace(".", ",") ?? "")
  const [count, setCount] = useState(wine?.bottles.length || 1)
  const [newPhoto, setNewPhoto] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [reading, setReading] = useState<Reading | "busy" | "failed" | null>(null)
  const [asked, setAsked] = useState<string[]>([])
  const [waiting, setWaiting] = useState(false)

  // Retrouve la photo si l'iPhone a fermé l'app pendant la question à l'IA.
  const isNew = !wine
  useEffect(() => {
    if (!isNew) return
    let gone = false
    void local.meta<Draft | null>("draft").then((d) => {
      if (gone || !d || Date.now() - d.at > 3_600_000) return
      setNewPhoto(d.picture)
      setAsked(d.photos)
      setWaiting(true)
    })
    return () => {
      gone = true
    }
  }, [isNew])
  const forget = () => {
    setWaiting(false)
    void local.setMeta("draft", null)
  }

  // Une nouvelle photo rend caduque la lecture précédente.
  const turn = useRef(0)
  const storedPhoto = usePhoto(w.photoId)
  const photo = newPhoto ?? storedPhoto

  const set = (patch: Partial<Wine>) => setW((old) => ({ ...old, ...patch }))
  const known = !foreign && findAppellation(w.appellation)
  const draft = { ...w, country: foreign ? w.country : FRANCE }

  const target = wine ? undefined : place(draft, 1, cellar, freeSlots(cellar, wines))[0]
  const shelf = cellar.shelves.find((s) => s.id === target)

  // Une photo de plus (dos, col) complète la première sans effacer ce qui a été corrigé à la main.
  const colorGuess = useRef<Color>("rouge")
  const files = useRef<File[]>([])
  async function scanLabel(file: File, more = false) {
    const before = more && typeof reading === "object" ? reading : null
    files.current = more ? [...files.current, file].slice(-3) : [file]
    const mine = ++turn.current
    setReading("busy")
    forget()
    const [picture, read, big] = await Promise.allSettled([
      shrink(files.current[0]),
      scan(files.current),
      Promise.all(files.current.map((f) => shrink(f, 1600))),
    ])
    if (mine !== turn.current) return
    if (picture.status === "rejected") {
      setReading(null)
      return void toast("Cette image ne peut pas être lue.")
    }
    setNewPhoto(picture.value)
    setAsked(big.status === "fulfilled" ? big.value : [picture.value])
    if (read.status === "rejected") return setReading("failed")
    const r = read.value
    if (more) {
      const kept = (now: string, old: string | undefined) => now !== "" && now !== (old ?? "")
      if (kept(w.name, before?.name) || !r.name) r.name = w.name
      if (kept(w.producer, before?.producer) || !r.producer) r.producer = w.producer
      if (kept(vintage, before?.vintage?.toString()) || !r.vintage) r.vintage = Number(vintage) || null
      if (kept(w.appellation, before?.appellation) || !r.appellation) Object.assign(r, { appellation: w.appellation, region: w.region, country: w.country })
      if (before?.color && !r.color) r.color = before.color
      if (w.color !== colorGuess.current) r.color = w.color
    }
    fill(r)
  }

  function fill(r: Reading) {
    const abroad = Boolean(r.country) && r.country !== FRANCE
    setReading(r.name || r.appellation || r.vintage ? r : "failed")
    setErrors({})
    setForeign(abroad)
    setVintage(r.vintage?.toString() ?? "")
    colorGuess.current = r.color ?? findAppellation(r.appellation)?.colors[0] ?? "rouge"
    set({
      name: r.name, producer: r.producer, appellation: r.appellation, region: r.region,
      country: abroad ? r.country : FRANCE, color: colorGuess.current, sheet: r.sheet,
    })
  }

  /** L'IA complète, sans vider ce qu'elle n'a pas trouvé. */
  function useAnswer(r: Reading) {
    forget()
    fill({
      ...r,
      producer: r.producer || w.producer,
      vintage: r.vintage ?? (Number(vintage) || null),
      color: r.color ?? w.color,
      ...(r.appellation || r.region ? {} : { appellation: w.appellation, region: w.region, country: w.country }),
    })
  }

  function validate() {
    const e: Record<string, string> = {}
    const year = Number(vintage)
    if (!w.name.trim()) e.name = "Indique au moins le nom du vin."
    if (vintage && !(/^\d{4}$/.test(vintage) && year >= 1800 && year <= new Date().getFullYear())) e.vintage = "Année sur 4 chiffres."
    if (price && !(Number(price.replace(",", ".")) >= 0)) e.price = "Prix non reconnu."
    setErrors(e)
    const first = Object.keys(e)[0]
    if (first) document.getElementById(first)?.focus()
    return !first
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault()
    if (busy || !validate()) return
    setBusy(true)
    const photoId = newPhoto ? w.photoId || crypto.randomUUID() : w.photoId
    const clean: Wine = {
      ...draft,
      name: w.name.trim(),
      producer: w.producer.trim(),
      appellation: w.appellation.trim(),
      region: w.region.trim(),
      country: foreign ? w.country.trim() || "Étranger" : FRANCE,
      location: w.location.trim(),
      boughtFrom: w.boughtFrom.trim(),
      vintage: vintage ? Number(vintage) : null,
      price: price ? Number(price.replace(",", ".")) : null,
      photoId,
    }
    // Des conseils écrits pour un autre vin ne valent plus rien.
    const source = typeof reading === "object" && reading ? reading : wine
    const same = source && (["name", "vintage", "appellation", "color"] as const).every((k) => source[k] === clean[k])
    if (!same) delete clean.sheet
    try {
      const saved = resize(clean, count, cellar, wines)
      await saveWine(saved, newPhoto ? { id: photoId, url: newPhoto } : undefined)
      forget()
      back()
      if (!wine) {
        const s = cellar.shelves.find((x) => x.id === saved.bottles[0])
        toast(s ? `Rangé sur l'étagère ${themeLabel(s.theme)}` : "Ajouté, à ranger dans la cave")
      }
    } catch {
      setBusy(false)
      toast("Enregistrement impossible. Vérifie l'espace libre de l'appareil.")
    }
  }

  async function remove() {
    if (!wine) return
    const photoCopy = storedPhoto
    await deleteWine(wine)
    go("/")
    toast(`${wine.name} supprimé`, {
      action: { label: "Annuler", onClick: () => void saveWine(wine, photoCopy ? { id: wine.photoId, url: photoCopy } : undefined) },
    })
  }

  const scanned = typeof reading === "object" && reading !== null

  const err = (id: string) => ({ "aria-invalid": !!errors[id], "aria-describedby": errors[id] ? `${id}-error` : undefined })

  const askCard = isNew && asked.length > 0 && reading !== "busy" && (waiting || !(typeof reading === "object" && reading?.sheet)) && (
        <AskCard
          photos={asked}
          waiting={waiting}
          onAsk={async () => {
            setWaiting(true)
            if (newPhoto) await local.setMeta("draft", { picture: newPhoto, photos: asked, at: Date.now() } satisfies Draft)
          }}
          onAnswer={useAnswer}
        />
      )

  return (
    <Page title={wine ? "Modifier le vin" : "Nouvelle bouteille"}>
      {waiting && askCard}
      {!wine && <ScanCard state={reading} photo={newPhoto} onPhoto={(f) => void scanLabel(f)} onMore={(f) => void scanLabel(f, true)} />}
      {!waiting && askCard}
      <form onSubmit={submit} noValidate className="space-y-6" inert={reading === "busy"}>
        <Field label="Nom du vin" htmlFor="name" error={errors.name}>
          <Input id="name" autoComplete="off" value={w.name} onChange={(e) => set({ name: e.target.value })} {...err("name")} />
        </Field>

        <div className="grid grid-cols-2 gap-6">
          <Field label="Millésime" htmlFor="vintage" error={errors.vintage}>
            <Input id="vintage" inputMode="numeric" maxLength={4} autoComplete="off" value={vintage} onChange={(e) => setVintage(e.target.value.replace(/\D/g, ""))} {...err("vintage")} />
          </Field>
          <Field label="Quantité">
            <Stepper label="Quantité" value={count} min={1} max={144} onChange={setCount} />
          </Field>
        </div>

        {foreign ? (
          <>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Pays" htmlFor="country">
                <Input id="country" autoComplete="off" placeholder="Italie" value={w.country === FRANCE ? "" : w.country} onChange={(e) => set({ country: e.target.value })} />
              </Field>
              <Field label="Région" htmlFor="region">
                <Input id="region" autoComplete="off" placeholder="Toscane" value={w.region} onChange={(e) => set({ region: e.target.value })} />
              </Field>
            </div>
            <Field label="Appellation" htmlFor="appellation">
              <Input id="appellation" autoComplete="off" value={w.appellation} onChange={(e) => set({ appellation: e.target.value })} />
            </Field>
          </>
        ) : (
          <Field label="Appellation" htmlFor="appellation">
            <AppellationField
              id="appellation"
              value={w.appellation}
              onChange={(appellation) => {
                const a = findAppellation(appellation)
                set(a ? { appellation, region: a.region } : { appellation })
              }}
              onPick={(a) => set({ appellation: a.name, region: a.region, color: a.colors.includes(w.color) && w.color !== "rouge" ? w.color : a.colors[0] })}
            />
            {known ? (
              <p className="text-muted-foreground">{known.region}</p>
            ) : (
              w.appellation.trim() && (
                <Select value={w.region} onValueChange={(region) => set({ region })}>
                  <SelectTrigger aria-label="Région"><SelectValue placeholder="Région" /></SelectTrigger>
                  <SelectContent>
                    {REGIONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                  </SelectContent>
                </Select>
              )
            )}
          </Field>
        )}
        <button
          type="button"
          className="-mt-3 block min-h-11 text-left text-muted-foreground hover:text-foreground"
          onClick={() => {
            setForeign(!foreign)
            set({ country: foreign ? FRANCE : "", region: "", appellation: "" })
          }}
        >
          {foreign ? "C'est un vin français" : "C'est un vin étranger"}
        </button>

        <Field label="Type">
          <ToggleGroup type="single" variant="outline" aria-label="Type de vin" value={w.color} onValueChange={(c) => c && set({ color: c as Color })}>
            {COLORS.map((c) => <ToggleGroupItem key={c.id} value={c.id}>{c.one}</ToggleGroupItem>)}
          </ToggleGroup>
        </Field>

        <Field label="Producteur" htmlFor="producer">
          <Input id="producer" autoComplete="off" value={w.producer} onChange={(e) => set({ producer: e.target.value })} />
        </Field>

        <Collapsible defaultOpen={Boolean(errors.price)}>
          <CollapsibleTrigger className="group flex min-h-12 w-full items-center justify-between border-y font-medium focus-visible:outline-2 focus-visible:outline-ring">
            Prix, achat, photo
            <ChevronDown className="size-5 transition-transform group-data-[state=open]:rotate-180" />
          </CollapsibleTrigger>
          <CollapsibleContent className="space-y-6 pt-6">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Prix par bouteille (€)" htmlFor="price" error={errors.price}>
                <Input id="price" inputMode="decimal" autoComplete="off" value={price} onChange={(e) => setPrice(e.target.value)} {...err("price")} />
              </Field>
              <Field label="Format" htmlFor="format">
                <Select value={w.format} onValueChange={(format) => set({ format })}>
                  <SelectTrigger id="format"><SelectValue /></SelectTrigger>
                  <SelectContent>{FORMATS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label="Acheté chez" htmlFor="boughtFrom">
                <Input id="boughtFrom" autoComplete="off" value={w.boughtFrom} onChange={(e) => set({ boughtFrom: e.target.value })} />
              </Field>
              <Field label="Date d'achat" htmlFor="boughtAt">
                <Input id="boughtAt" type="date" max={today()} value={w.boughtAt} onChange={(e) => set({ boughtAt: e.target.value })} />
              </Field>
            </div>
            <Field label="Emplacement précis" htmlFor="location">
              <Input id="location" autoComplete="off" value={w.location} onChange={(e) => set({ location: e.target.value })} />
            </Field>
            <div className="flex items-center gap-4">
              {photo && <img src={photo} alt="Photo de la bouteille" className="size-20 rounded-xl object-cover" />}
              <label className={buttonVariants({ variant: "outline", className: "cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-ring" })}>
                <Camera /> {photo ? "Changer la photo" : "Ajouter une photo"}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) shrink(file).then(setNewPhoto, () => toast("Cette image ne peut pas être lue."))
                  }}
                />
              </label>
            </div>
          </CollapsibleContent>
        </Collapsible>

        <div className={cn("space-y-3 pt-2", scanned && "sticky bottom-0 z-20 -mx-1 bg-linear-to-t from-background from-75% px-1 pt-6 pb-[calc(1rem+env(safe-area-inset-bottom))]")}>
          <Button type="submit" size="lg" className="w-full" disabled={busy || reading === "busy"}>
            {wine ? "Enregistrer" : shelf ? `Ranger sur l'étagère ${themeLabel(shelf.theme)}` : "Ajouter à la cave"}
          </Button>
          {wine && (
            <Button type="button" variant="ghost" className="w-full text-destructive" onClick={() => void remove()}>
              Supprimer ce vin
            </Button>
          )}
        </div>
      </form>
    </Page>
  )
}
