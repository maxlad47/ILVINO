import { Camera, ChevronDown } from "lucide-react"
import { useRef, useState } from "react"
import { toast } from "sonner"
import { AppellationField } from "@/components/AppellationField"
import { Field, Stepper } from "@/components/Field"
import { Page } from "@/components/Page"
import { LabelCamera } from "@/components/LabelCamera"
import { ScanCard } from "@/components/ScanCard"
import { Button, buttonVariants } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { findAppellation, normalize, REGIONS } from "@/data/appellations"
import { freeSlots, place, resize } from "@/lib/cellar"
import { shrink } from "@/lib/photo"
import { back, go } from "@/lib/router"
import { scan, type Scan, type Shot } from "@/lib/scan"
import { deleteWine, saveWine, saveWishes } from "@/lib/store"
import { usePhoto } from "@/lib/usePhoto"
import { cn } from "@/lib/utils"
import { bottlesLabel, COLORS, FORMATS, FRANCE, themeLabel, today, type Cellar, type Color, type Wine } from "@/lib/wine"

const blank = (): Wine => ({
  id: crypto.randomUUID(), name: "", vintage: null, producer: "", color: "rouge", country: FRANCE, region: "",
  appellation: "", bottles: [], price: null, format: "Bouteille", location: "", boughtAt: "", boughtFrom: "",
  photoId: "", createdAt: Date.now(),
})

export function WineFormPage({ wine, start = "", cellar, wines }: { wine?: Wine; /** Appellation venue de la liste d'achats. */ start?: string; cellar: Cellar; wines: Wine[] }) {
  const wanted = start ? findAppellation(start) : undefined
  const [w, setW] = useState<Wine>(() => wine ?? { ...blank(), ...(wanted && { appellation: wanted.name, region: wanted.region, color: wanted.colors[0] }) })
  const [foreign, setForeign] = useState(w.country !== FRANCE)
  const [vintage, setVintage] = useState(w.vintage?.toString() ?? "")
  const [price, setPrice] = useState(w.price?.toString().replace(".", ",") ?? "")
  const [count, setCount] = useState(wine?.bottles.length || 1)
  const [newPhoto, setNewPhoto] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [reading, setReading] = useState<Scan | "busy" | "failed" | null>(null)
  const [round, setRound] = useState(0)
  const [film, setFilm] = useState<"label" | "code" | null>(null)

  // Une nouvelle photo rend caduque la lecture précédente.
  const turn = useRef(0)
  const storedPhoto = usePhoto(w.photoId)
  const photo = newPhoto ?? storedPhoto

  const set = (patch: Partial<Wine>) => setW((old) => ({ ...old, ...patch }))
  const known = !foreign && findAppellation(w.appellation)
  const draft = { ...w, country: foreign ? w.country : FRANCE }

  const target = wine ? undefined : place(draft, 1, cellar, freeSlots(cellar, wines))[0]
  const shelf = cellar.shelves.find((s) => s.id === target)

  // Même vin, même année : autant l'ajouter à celles qui sont déjà là.
  const sameMaker = (a: string, b: string) => !a.trim() || !b.trim() || normalize(a) === normalize(b)
  const twin = wine || !w.name.trim() ? undefined : wines.find((x) => x.bottles.length && normalize(x.name) === normalize(w.name) && String(x.vintage ?? "") === vintage && x.color === w.color && sameMaker(x.producer, w.producer))
  async function addToTwin() {
    if (!twin || busy) return
    setBusy(true)
    await saveWine(resize(twin, twin.bottles.length + count, cellar, wines))
    back()
    toast(`${twin.name} : ${bottlesLabel(twin.bottles.length + count)} en cave`)
  }

  // Une photo de plus (dos, col) complète la première sans effacer ce qui a été corrigé à la main.
  const colorGuess = useRef<Color>("rouge")
  const shots = useRef<Shot[]>([])
  const code = useRef<string | null>(null)
  async function scanLabel(shot: Shot, more = false) {
    if (!more) code.current = null
    await readAll(more ? [...shots.current, shot].slice(-3) : [shot], more, more && typeof reading === "object" ? reading : null)
  }
  async function scanCode(found: string) {
    code.current = found
    await readAll(shots.current, true, typeof reading === "object" ? reading : null)
  }

  async function readAll(all: Shot[], more = false, before: Scan | null = null) {
    shots.current = all
    const mine = ++turn.current
    setRound(0)
    setReading("busy")
    const [picture, read] = await Promise.allSettled([shrink(all[0][0]), scan(all, code.current, (k) => mine === turn.current && setRound(k))])
    if (mine !== turn.current) return
    if (picture.status === "rejected") {
      setReading(null)
      return void toast("Cette image ne peut pas être lue.")
    }
    setNewPhoto(picture.value)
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

  function fill(r: Scan) {
    const abroad = Boolean(r.country) && r.country !== FRANCE
    setReading(r.name || r.appellation || r.vintage ? r : "failed")
    setErrors({})
    setForeign(abroad)
    setVintage(r.vintage?.toString() ?? "")
    colorGuess.current = r.color ?? findAppellation(r.appellation)?.colors[0] ?? "rouge"
    set({
      name: r.name, producer: r.producer, appellation: r.appellation, region: r.region,
      country: abroad ? r.country : FRANCE, color: colorGuess.current,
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
    const source = wine
    const same = source && (["name", "vintage", "appellation", "color"] as const).every((k) => source[k] === clean[k])
    if (!same) delete clean.sheet
    try {
      const saved = resize(clean, count, cellar, wines)
      if (wanted && cellar.wishes?.includes(wanted.name)) await saveWishes(cellar.wishes.filter((x) => x !== wanted.name))
      await saveWine(saved, newPhoto ? { id: photoId, url: newPhoto } : undefined)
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

  return (
    <Page title={wine ? "Modifier le vin" : "Nouvelle bouteille"}>
      {!wine && <ScanCard state={reading} again={round > 0} photo={newPhoto} onFilm={setFilm} onPhoto={(f) => void scanLabel([f])} onMore={(f) => void scanLabel([f], true)} />}
      {film && <LabelCamera what={film} onClose={() => setFilm(null)} onShot={(s) => void scanLabel(s)} onCode={(c) => void scanCode(c)} />}
      <form onSubmit={submit} noValidate className="space-y-6" inert={reading === "busy"}>
        <Field label="Nom du vin" htmlFor="name" error={errors.name}>
          <Input id="name" autoComplete="off" value={w.name} onChange={(e) => set({ name: e.target.value })} {...err("name")} />
        </Field>

        {twin && (
          <div role="status" className="rounded-3xl bg-card p-5">
            <p>Tu l'as déjà : {bottlesLabel(twin.bottles.length)} en cave.</p>
            <Button type="button" variant="outline" className="mt-3 h-auto min-h-12 w-full whitespace-normal py-2" onClick={() => void addToTwin()}>{count > 1 ? `Ajouter ces ${count} aux autres` : "L'ajouter à celles-ci"}</Button>
          </div>
        )}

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
