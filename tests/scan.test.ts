import { expect, test } from "vitest"
import codes from "@/data/barcodes.json"
import { advice, judge, pickFrames } from "@/lib/frames"
import type { Reading } from "@/lib/label"
import { complete, enough, findCode, vote } from "@/lib/vote"

const read = (name: string, p: Partial<Reading> = {}): Reading => ({ name, producer: "", vintage: null, color: null, country: "", region: "", appellation: "", sure: false, ...p })

test("plusieurs images : une erreur isolée est écartée", () => {
  const wine = vote([read("Château Bellevur", { vintage: 2016 }), read("Château Bellevue", { vintage: 2018, sure: true }), read("Château Bellevue", { vintage: 2018, appellation: "Médoc", region: "Bordeaux", country: "France" })])
  expect(wine).toMatchObject({ name: "Château Bellevue", vintage: 2018, appellation: "Médoc", region: "Bordeaux", sure: true })
})

test("trois images en désaccord ne sont pas sûres", () => {
  expect(vote([read("Marouette", { sure: true }), read("Fleury", { sure: true }), read("Lavigne")]).sure).toBe(false)
  expect(vote([read(""), read("")])).toMatchObject({ name: "", sure: false })
})

test("le code-barres corrige les lettres et complète l'appellation", () => {
  const known = findCode(["376001|Médoc|Château Bellevue|Autre", "3760012|Graves|Non"], "0376001")!
  expect(known).toEqual({ appellation: "Médoc", names: ["Château Bellevue", "Autre"] })
  expect(complete(read("Château Bellevur", { vintage: 2018 }), known)).toMatchObject({ name: "Château Bellevue", producer: "Château Bellevue", appellation: "Médoc", region: "Bordeaux", vintage: 2018, sure: true })
  // Rien de lu : la base sert, mais l'app demande de vérifier.
  expect(complete(read(""), known)).toMatchObject({ name: "Château Bellevue", sure: false })
  // Une lecture nette n'est jamais remplacée.
  expect(complete(read("Les Agasses", { sure: true, appellation: "Pays d'Oc" }), known)).toMatchObject({ name: "Les Agasses", appellation: "Pays d'Oc" })
  expect(findCode(["376001|Médoc|X"], "37600")).toBeUndefined()
})

test("la base des codes-barres est bien formée", () => {
  expect(codes.length).toBeGreaterThan(15000)
  expect(codes.every((c) => /^\d{8,13}\|[^|]*(\|[^|]+){0,3}$/.test(c))).toBe(true)
  // Codes internes des magasins : le même numéro désigne plusieurs produits.
  expect(codes.some((c) => /^2\d{12}\|/.test(c))).toBe(false)
})

test("choisit les images nettes et conseille", () => {
  const image = (value: (i: number) => number) => {
    const data = new Uint8ClampedArray(20 * 20 * 4)
    for (let i = 0; i < 400; i++) data.fill(value(i), i * 4, i * 4 + 3)
    return judge({ data, width: 20, height: 20 })
  }
  expect(advice(image(() => 10))).toMatch(/sombre/)
  expect(advice(image(() => 255))).toMatch(/reflet/)
  expect(advice(image(() => 128))).toMatch(/net/)
  expect(advice(image((i) => (i % 2 ? 60 : 200)))).toBeNull()
  expect(pickFrames([1, 5, 2, 9, 3, 4, 7, 6, 8].map((sharp) => ({ sharp }))).map((f) => f.sharp)).toEqual([9, 8, 5])
})

test("ne lit les images suivantes qu'en cas de doute", () => {
  const full = read("Château Bellevue", { vintage: 2018, appellation: "Médoc", sure: true })
  expect(enough([full])).toBe(true)
  expect(enough([{ ...full, sure: false }])).toBe(false)
  expect(enough([{ ...full, vintage: null }])).toBe(false)
  expect(enough([read("Bellevue"), read("Bellevue")])).toBe(true)
  expect(enough([read("Bellevue"), read("Bellevur")])).toBe(false)
  expect(enough([read(""), read("")])).toBe(false)
})
