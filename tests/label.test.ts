import { expect, test } from "vitest"
import { APPELLATIONS, findAppellation } from "@/data/appellations"
import { exceptionNames, guideFor } from "@/data/guide"
import { CHATEAUX } from "@/data/houses"
import { understand } from "@/lib/label"
import { sheetOf } from "@/lib/sheet"
import type { Wine } from "@/lib/wine"

const lines = (...t: string[]) => t.map((text, i) => ({ text, confidence: 90, size: 30 - i }))
const read = (...t: string[]) => understand(lines(...t), 2026)

test("chaque appellation a un conseil complet dans chacune de ses couleurs", () => {
  for (const a of APPELLATIONS)
    for (const color of a.colors) {
      const g = guideFor({ appellation: a.name, region: a.region, color })
      const label = `${a.name} ${color}`
      expect(g.drink, label).not.toBeNull()
      expect(g.drink![0], label).toBeLessThan(g.drink![1])
      expect(g.grapes.length && g.aromas.length === 3 && g.dishes.length === 3 && g.origin, label).toBeTruthy()
    }
})

test("les exceptions du guide visent des appellations qui existent, dans la bonne région et la bonne couleur", () => {
  for (const e of exceptionNames()) {
    const a = findAppellation(e.name)
    expect(a?.region, e.name).toBe(e.region)
    expect(a?.colors, e.name).toContain(e.color)
  }
})

test("lit un bordeaux", () => {
  expect(read("CHÂTEAU LAGRANGE", "2016", "SAINT-JULIEN", "GRAND VIN DE BORDEAUX", "MIS EN BOUTEILLE AU CHÂTEAU")).toMatchObject({
    name: "Château Lagrange", vintage: 2016, appellation: "Saint-Julien", region: "Bordeaux", color: "rouge",
  })
})

test("recolle un nom sur deux lignes et tolère une faute de lecture", () => {
  expect(read("CHÂTEAU DES", "KARANTES", "LA CLAPE", "Grand Vin")).toMatchObject({ name: "Château des Karantes", appellation: "La Clape" })
  expect(read("Domaine Mestre", "CHATEAUNEUF DU PAPF")).toMatchObject({ appellation: "Châteauneuf-du-Pape", vintage: null })
})

test("départage plusieurs passages et ignore une année douteuse", () => {
  const pass = (name: string, confidence: number) => [{ text: "CHATEAU DES", confidence: 90, size: 2 }, { text: name, confidence, size: 4 }]
  const r = understand([...pass("RANTES", 91), ...pass("KARANTES", 87), ...pass("IKARANTES", 49), ...pass("IKARANTES", 72), { text: "2008", confidence: 60, size: 9 }], 2026)
  expect(r).toMatchObject({ name: "Château des Karantes", vintage: null })
})

test("ne confond pas adresse, fondation et appellation", () => {
  const r = read("LOUIS JADOT", "MORGON", "Depuis 1959", "Mis en bouteille à Beaune", "21200 Beaune France")
  expect(r).toMatchObject({ name: "Louis Jadot", appellation: "Morgon", vintage: null })
})

test("n'invente pas la couleur quand l'appellation en a plusieurs", () => {
  expect(read("Domaine Mestre", "CHATEAUNEUF DU PAPE").color).toBeNull()
  expect(read("Domaine Mestre", "CHATEAUNEUF DU PAPE", "Vin blanc").color).toBe("blanc")
  expect(read("CHATEAU DES", "KARANTES").name).toBe("Château des Karantes")
})

test("alsace et champagne", () => {
  expect(read("TRIMBACH", "RIESLING", "ALSACE", "2021")).toMatchObject({ appellation: "Alsace Riesling", color: "blanc", vintage: 2021 })
  expect(read("Champagne Bollinger", "BRUT")).toMatchObject({ name: "Bollinger", appellation: "Champagne", color: "bulles" })
})

test("reconnaît une grande maison, même mal lue", () => {
  const ruinart = { name: "Ruinart Rosé", appellation: "Champagne", region: "Champagne", color: "bulles", vintage: null }
  expect(read("Ruinart", "HAMPAGNE", "Rosé", "1729")).toMatchObject(ruinart)
  expect(read("Quinart", "CHAMPAGNE", "Rosé")).toMatchObject(ruinart)
  // Un nom court ou un prénom ne suffit pas sans « Champagne ».
  expect(read("DOMAINE KRUG", "MORGON")).toMatchObject({ name: "Domaine Krug", appellation: "Morgon" })
})

test("ne prend pas un bout de mot pour un nom", () => {
  expect(understand([{ text: "uart", confidence: 82, size: 9 }], 2026).name).toBe("")
})

test("une photo illisible ne donne rien d'inventé", () => {
  expect(understand([{ text: "|| x3 ~", confidence: 20, size: 9 }], 2026)).toMatchObject({ name: "", appellation: "", vintage: null, color: null })
})

const wine = (p: Partial<Wine>) => ({ appellation: "Saint-Julien", region: "Bordeaux", color: "rouge", vintage: 2016, ...p }) as Wine

test("verdict selon l'année", () => {
  expect(sheetOf(wine({}), 2020).verdict).toBe("garder")
  expect(sheetOf(wine({}), 2026).verdict).toBe("boire")
  expect(sheetOf(wine({}), 2060).verdict).toBe("vite")
  expect(sheetOf(wine({ vintage: null }), 2026).verdict).toBeNull()
  expect(sheetOf(wine({ appellation: "Barolo", region: "Piémont" }), 2026).verdict).toBeNull()
})

test("reconnaît un château célèbre, sans contredire l'étiquette", () => {
  for (const c of CHATEAUX) expect(findAppellation(c.appellation), c.name).toBeDefined()
  expect(read("CHATEAU", "PONTET CANFT", "2015", "Grand Vin de Bordeaux")).toMatchObject({ name: "Château Pontet-Canet", appellation: "Pauillac", vintage: 2015, color: "rouge" })
  expect(read("Château d'Yquem", "2009")).toMatchObject({ name: "Château d'Yquem", appellation: "Sauternes", color: "moelleux" })
  expect(read("CHATEAU LATOUR", "MORGON")).toMatchObject({ name: "Château Latour", appellation: "Morgon" })
})

test("une maison présente partout donne le nom, pas l'appellation", () => {
  expect(read("E. GUIGAL", "COTES DU RHONE", "2020")).toMatchObject({ name: "Guigal", appellation: "Côtes du Rhône", vintage: 2020 })
  expect(read("LOUIS LATOUR").appellation).toBe("")
})
