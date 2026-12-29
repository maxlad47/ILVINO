import type { Sheet } from "./sheet"

export type Color = "rouge" | "blanc" | "rose" | "bulles" | "moelleux"

export const COLORS: { id: Color; one: string; many: string }[] = [
  { id: "rouge", one: "Rouge", many: "Rouges" },
  { id: "blanc", one: "Blanc", many: "Blancs" },
  { id: "rose", one: "Rosé", many: "Rosés" },
  { id: "bulles", one: "Bulles", many: "Bulles" },
  { id: "moelleux", one: "Moelleux", many: "Moelleux" },
]

export const FORMATS = ["Demi-bouteille", "Bouteille", "Magnum", "Jéroboam"]

export const FRANCE = "France"

export type Wine = {
  id: string
  name: string
  vintage: number | null
  producer: string
  color: Color
  country: string
  region: string
  appellation: string
  /** Une entrée par bouteille : l'identifiant de son étagère, "" si elle est à ranger. */
  bottles: string[]
  price: number | null
  format: string
  location: string
  boughtAt: string
  boughtFrom: string
  photoId: string
  createdAt: number
  sheet?: Sheet
}

export type Tasting = {
  id: string
  wineId: string
  name: string
  vintage: number | null
  producer: string
  color: Color
  region: string
  /** AAAA-MM-JJ */
  date: string
  score: number | null
  note: string
}

/** "region:Bordeaux", "color:rouge", "foreign", "free", ou "show" pour la vitrine */
export type Theme = string
export type Shelf = { id: string; theme: Theme }
export type Cellar = {
  cols: number
  shelves: Shelf[]
  /** Appellations que l'on aimerait acheter. */
  wishes?: string[]
}

/** Tout en haut : les bouteilles choisies pour être montrées de face. */
export const SHOW = "vitrine"

export const themeLabel = (theme: Theme) => {
  if (theme.startsWith("region:")) return theme.slice(7)
  if (theme.startsWith("color:")) return COLORS.find((c) => c.id === theme.slice(6))?.many ?? "Libre"
  if (theme === "show") return "Vitrine"
  return theme === "foreign" ? "Vins du monde" : "Libre"
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n > 1 ? many : one}`

export const bottlesLabel = (n: number) => (n === 0 ? "Aucune bouteille" : plural(n, "bouteille"))

export const today = () => {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

export const longDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })

/** Bas de l'étiquette dessinée : le producteur, quand le vin porte déjà le nom de son appellation. */
export const signature = (wine: Pick<Wine, "name" | "appellation"> & { producer?: string }) =>
  wine.producer && wine.appellation && wine.name.toLowerCase().startsWith(wine.appellation.toLowerCase()) ? wine.producer : wine.appellation
