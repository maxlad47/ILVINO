import { expect, test } from "vitest"
import { APPELLATIONS, findAppellation } from "@/data/appellations"
import { exceptionNames, guideFor } from "@/data/guide"
import { CHATEAUX } from "@/data/houses"
import { understand } from "@/lib/label"
import { readPhoto, type Line } from "@/lib/ocr"
import { sheetOf } from "@/lib/sheet"
import type { Wine } from "@/lib/wine"

/** Une ligne posée au milieu de l'étiquette. `row` : son rang, de haut en bas. */
const line = (text: string, row = 0, p: Partial<Line> = {}): Line => ({ text, confidence: 90, size: 0.06 - row * 0.001, x: 0.2, y: 0.1 + row * 0.08, w: 0.4, pass: 0, ...p })
const read = (...t: string[]) => understand(t.map((text, i) => line(text, i)), [], 2026)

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

test("l'année : ni médaille, ni fondation, ni année douteuse", () => {
  const year = (...l: Line[]) => understand(l, [], 2026).vintage
  expect(year(line("Médaille d'Or"), line("2017", 0, { y: 0.17 }), line("2012", 5))).toBe(2012)
  expect(year(line("LYON 2018"))).toBeNull()
  expect(year(line("Maison fondée en 1961"))).toBeNull()
  expect(year(line("2008", 0, { confidence: 50 }))).toBeNull()
  expect(year(line("2035"))).toBeNull()
  // Coupée par un dessin, espacée, ou une lettre prise pour un chiffre.
  expect(year(line("20", 0, { w: 0.05 }), line("15", 0, { x: 0.5, w: 0.05 }))).toBe(2015)
  expect(year(line("2 0 2 1"))).toBe(2021)
  expect(year(line("2O19"))).toBe(2019)
})

test("réunit les morceaux d'une ligne et les mots collés", () => {
  expect(understand([line("CHATEAU", 0, { w: 0.15 }), line("MARGEROTS", 0, { x: 0.38, w: 0.2 })], [], 2026).name).toBe("Château Margerots")
  expect(read("CHATEAUGRIOTTE", "AppellationCollioure")).toMatchObject({ name: "Château Griotte", appellation: "Collioure" })
})

test("les producteurs connus corrigent une faute, sans déformer un nom bien lu", () => {
  const see = (text: string, confidence: number) => understand([line(text, 0, { confidence })], ["Château Ramafort", "Château Gazinet"], 2026).producer
  expect(see("CHATEAU RAMAPORT", 88)).toBe("Château Ramafort")
  expect(see("CHATEAU LEZINET", 100)).toBe("Château Lezinet")
})

test("le nom le plus précis l'emporte, et les vins du monde ont leur pays", () => {
  expect(read("Château Test", "FRANCS", "COTES DE BORDEAUX").appellation).toBe("Francs Côtes de Bordeaux")
  expect(read("CASALVENTO", "CHIANTI", "2021")).toMatchObject({ appellation: "Chianti", country: "Italie", region: "Toscane", color: "rouge" })
  expect(read("UTES CÔTES DE BEA").appellation).toBe("Bourgogne Hautes-Côtes de Beaune")
  expect(read("HÉRITAGE").appellation).toBe("")
})

test("redresse une bouteille couchée", async () => {
  const turns: number[] = []
  const photo = { width: 100, height: 100, view: async (_z: unknown, _s: number, turn: number) => (turns.push(turn), { width: 100, height: 100, data: new Uint8Array([turn / 90]) }) }
  const ocr = { recognize: async ({ data }: { data: Uint8Array }) => (data[0] === 3 ? [{ text: "SANCERRE", confidence: 0.99, box: { x: 10, y: 10, width: 60, height: 10 } }] : []) }
  expect((await readPhoto(ocr as never, photo as never)).map((l) => l.text)).toEqual(["SANCERRE"])
  expect(turns).toEqual([0, 90, 270, 180])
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

test("l'appellation en grand donne le nom, le domaine reste le producteur", () => {
  const label = (cuvee: string, under: string) => understand([
    line("2024", 0, { y: 0.354, size: 0.023 }), line("COTE ROTIE", 0, { y: 0.481, size: 0.058 }), line("APPELLATION COTE ROTIE PROTEGEE", 0, { y: 0.536, size: 0.017 }),
    line(cuvee, 0, { y: 0.563, size: 0.024 }), line("DomaineBertrand", 0, { y: 0.601, size: 0.024 }), line(under, 0, { y: 0.622, size: 0.022 }), line("VIGNERON À AMPUIS - FRANCE", 0, { y: 0.64, size: 0.015 }),
  ], ["Domaine Bertrand Berge"], 2026)
  expect(label('"TRADITION"', "DAVID")).toMatchObject({ name: "Côte-Rôtie Tradition", producer: "Domaine Bertrand David", appellation: "Côte-Rôtie", vintage: 2024, color: "rouge" })
  // Une cuvée ou une mention sous le prénom n'est pas un nom de famille.
  expect(label("ROUGE", '"Émotion"').producer).toBe("Domaine Bertrand")
  expect(label("ROUGE", "TRADITION")).toMatchObject({ name: "Côte-Rôtie", producer: "Domaine Bertrand" })
})

test("un nom sur plusieurs lignes, une appellation un mot par ligne", () => {
  expect(read("Côtes", "du", "Rhône", "2021")).toMatchObject({ name: "Côtes du Rhône", appellation: "Côtes du Rhône", vintage: 2021 })
  expect(read("Phateau", "Lagrange", "BORDEAUX").name).toBe("Château Lagrange")
  expect(read("Arthur Metz", "CRÉMANT D'ALSACE", "2016").appellation).toBe("Crémant d'Alsace")
  // Les arômes racontés au dos ne donnent pas l'appellation.
  expect(read("COTES DU RHONE", "2018", "de cassis, myrtilles").appellation).toBe("Côtes du Rhône")
})

test("dit quand le nom n'est pas sûr", () => {
  const twice = (a: string, b: string) => understand([line(a, 0, { confidence: 99 }), line(b, 0, { confidence: 99, pass: 1 })], [], 2026)
  expect(twice("Marouette", "Marouette").sure).toBe(true)
  expect(twice("Marouette", "Marovette").sure).toBe(false)
  expect(read("Marouette").sure).toBe(false)
  expect(read().sure).toBe(false)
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
  expect(understand([line("uart", 0, { confidence: 50 })], [], 2026).name).toBe("")
})

test("une photo illisible ne donne rien d'inventé", () => {
  expect(understand([line("|| x3 ~", 0, { confidence: 20 })], [], 2026)).toMatchObject({ name: "", appellation: "", vintage: null, color: null })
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
