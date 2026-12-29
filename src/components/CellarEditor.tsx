import { Plus, X } from "lucide-react"
import { Stepper } from "@/components/Field"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { REGIONS } from "@/data/appellations"
import { MAX_COLS, MAX_SHELVES, MIN_COLS } from "@/lib/cellar"
import { COLORS, plural, SHOW, type Cellar, type Shelf } from "@/lib/wine"

export const newShelf = (theme: string): Shelf => ({ id: crypto.randomUUID(), theme })

export function CellarEditor({ value, onChange }: { value: Cellar; onChange: (c: Cellar) => void }) {
  // La vitrine est toujours là : on ne règle que les étagères.
  const show = value.shelves.filter((s) => s.id === SHOW)
  const shelves = value.shelves.filter((s) => s.id !== SHOW)
  const setShelves = (shelves: Shelf[]) => onChange({ ...value, shelves: [...show, ...shelves] })
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-6">
        <div>
          <p className="font-medium">Bouteilles par étagère</p>
          <p className="text-muted-foreground">{plural(value.cols * shelves.length, "place")} au total</p>
        </div>
        <div className="w-40 shrink-0">
          <Stepper label="Bouteilles par étagère" value={value.cols} min={MIN_COLS} max={MAX_COLS} onChange={(cols) => onChange({ ...value, cols })} />
        </div>
      </div>
      <div>
        <p className="font-medium">Étagères, de haut en bas</p>
        <p className="text-muted-foreground">Au-dessus, la vitrine montre tes préférées de face.</p>
        <ul className="mt-3 space-y-2">
          {shelves.map((shelf, i) => (
            <li key={shelf.id} className="flex items-center gap-1">
              <Select value={shelf.theme} onValueChange={(theme) => setShelves(shelves.map((s) => (s.id === shelf.id ? { ...s, theme } : s)))}>
                <SelectTrigger aria-label={`Thème de l'étagère ${i + 1}`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="free">Libre</SelectItem>
                  <SelectGroup>
                    <SelectLabel>Par couleur</SelectLabel>
                    {COLORS.map((c) => (
                      <SelectItem key={c.id} value={`color:${c.id}`}>{c.many}</SelectItem>
                    ))}
                  </SelectGroup>
                  <SelectGroup>
                    <SelectLabel>Par région</SelectLabel>
                    {REGIONS.map((r) => (
                      <SelectItem key={r} value={`region:${r}`}>{r}</SelectItem>
                    ))}
                    <SelectItem value="foreign">Vins du monde</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
              <Button type="button" variant="ghost" size="icon" className="shrink-0" aria-label={`Retirer l'étagère ${i + 1}`} disabled={shelves.length === 1} onClick={() => setShelves(shelves.filter((s) => s.id !== shelf.id))}>
                <X />
              </Button>
            </li>
          ))}
        </ul>
        {shelves.length < MAX_SHELVES && (
          <Button type="button" variant="ghost" className="mt-2 -ml-4 px-4" onClick={() => setShelves([...shelves, newShelf("free")])}>
            <Plus /> Ajouter une étagère
          </Button>
        )}
      </div>
    </div>
  )
}
