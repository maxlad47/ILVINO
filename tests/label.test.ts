import { expect, test } from "vitest"
import { APPELLATIONS, findAppellation } from "@/data/appellations"
import { exceptionNames, guideFor } from "@/data/guide"
import { parseAnswer, pickModels, QUESTION } from "@/lib/ask"
import { checkReading, understand } from "@/lib/label"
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

test("la réponse en ligne est contrôlée", () => {
  expect(checkReading({}, 2026)).toBeNull()
  expect(checkReading({ name: "", producer: "Ruinart", appellation: "Champagne", color: "rose" }, 2026)).toMatchObject({ name: "Ruinart", color: "bulles" })
  const r = checkReading({ name: "Lagrange", appellation: "saint julien", vintage: 3000, color: "vert", drink_from: 2040, drink_to: 2030, aromas: "x" }, 2026)!
  expect(r).toMatchObject({ appellation: "Saint-Julien", region: "Bordeaux", vintage: null, color: null })
  expect(r.sheet).toMatchObject({ from: null, to: null, aromas: [] })
})

test("relit la réponse d'une IA, même mal présentée", () => {
  const json = '{"name":"Château Roumieu","vintage":2019,"color":"moelleux","country":"France","appellation":"Sauternes","drink_from":2025,"drink_to":2044,"aromas":["Miel"]}'
  const want = { name: "Château Roumieu", vintage: 2019, appellation: "Sauternes", region: "Bordeaux", color: "moelleux" }
  expect(parseAnswer(json)).toMatchObject(want)
  expect(parseAnswer(`Voici :\n\`\`\`json\n${json}\n\`\`\`\nSanté !`)).toMatchObject(want)
  expect(parseAnswer(json.replace(/"/g, "”").replace("}", ",}"))).toMatchObject(want)
  expect(parseAnswer("Je ne vois pas de vin.")).toBeNull()
  expect(parseAnswer("")).toBeNull()
  expect(QUESTION).toContain('"name"')
})

test("choisit des modèles gratuits qui lisent les images", () => {
  const m = (id: string, ...input_modalities: string[]) => ({ id, architecture: { input_modalities } })
  const all = [m("x/texte:free", "text"), m("a/autre:free", "text", "image"), m("nvidia/nemotron-3.5-super-vl:free", "text", "image"), m("google/gemma-26b:free", "text", "image"), m("google/gemma-31b:free", "text", "image"), m("openai/payant", "text", "image")]
  expect(pickModels(all)).toEqual(["google/gemma-31b:free", "nvidia/nemotron-3.5-super-vl:free", "google/gemma-26b:free", "openrouter/free"])
  expect(pickModels([])).toEqual(["openrouter/free"])
})
