import { expect, test } from "vitest"
import { APPELLATIONS, searchAppellations } from "@/data/appellations"
import { freeSlots, layout, move, place, removeOne, resize, tidy } from "@/lib/cellar"
import type { Cellar, Wine } from "@/lib/wine"

let n = 0
const wine = (w: Partial<Wine>): Wine => ({
  id: `w${++n}`, name: "x", vintage: 2020, producer: "", color: "rouge", country: "France", region: "Bordeaux",
  appellation: "", bottles: [], price: null, format: "Bouteille", location: "", boughtAt: "", boughtFrom: "",
  photoId: "", createdAt: n, ...w,
})
const cellar: Cellar = {
  cols: 3,
  shelves: [
    { id: "rouge", theme: "color:rouge" },
    { id: "bdx", theme: "region:Bordeaux" },
    { id: "monde", theme: "foreign" },
    { id: "libre", theme: "free" },
  ],
}

test("la région passe avant la couleur, puis l'étagère libre, puis à ranger", () => {
  const got = place(wine({}), 10, cellar, freeSlots(cellar, []))
  expect(got).toEqual(["bdx", "bdx", "bdx", "rouge", "rouge", "rouge", "libre", "libre", "libre", ""])
})

test("un vin étranger ne va pas sur une région française", () => {
  expect(place(wine({ country: "Italie", region: "Bordeaux" }), 1, cellar, freeSlots(cellar, []))).toEqual(["monde"])
})

test("aucune bouteille ne disparaît si l'étagère manque ou déborde", () => {
  const l = layout(cellar, [wine({ bottles: ["bdx", "bdx", "bdx", "bdx", "supprimée", ""] })])
  expect(l.shelves.get("bdx")).toHaveLength(3)
  expect(l.tray).toHaveLength(3)
  expect(l.total).toBe(6)
})

test("changer un thème ne déplace que ce qui n'y correspond plus", () => {
  const manual = wine({ region: "Loire", color: "blanc", bottles: ["rouge"] })
  const bdx = wine({ bottles: ["bdx"] })
  const next = { ...cellar, shelves: cellar.shelves.map((s) => (s.id === "bdx" ? { ...s, theme: "color:blanc" } : s)) }
  const changed = tidy(next, [manual, bdx], cellar)
  expect(changed.map((w) => [w.id, w.bottles])).toEqual([[bdx.id, ["rouge"]]])
})

test("réduire la cave conserve toutes les bouteilles", () => {
  const w = wine({ bottles: ["bdx", "bdx", "bdx"] })
  const [got] = tidy({ cols: 1, shelves: cellar.shelves.slice(0, 2) }, [w], cellar)
  expect(got.bottles).toEqual(["bdx", "rouge", ""])
})

test("déplacer, changer la quantité, boire", () => {
  const w = wine({ bottles: ["bdx", "bdx", "rouge"] })
  expect(move(w, "bdx", "libre", 1).bottles).toEqual(["libre", "bdx", "rouge"])
  expect(resize(w, 4, cellar, [w]).bottles).toEqual(["bdx", "bdx", "rouge", "bdx"])
  expect(resize(w, 1, cellar, [w]).bottles).toEqual(["bdx"])
  expect(removeOne(w, "bdx").bottles).toEqual(["bdx", "rouge"])
})

test("les appellations sont uniques, complètes et faciles à trouver", () => {
  expect(new Set(APPELLATIONS.map((a) => a.name)).size).toBe(APPELLATIONS.length)
  expect(APPELLATIONS.every((a) => a.colors.length && a.colors.every(Boolean))).toBe(true)
  expect(searchAppellations("morg")[0]).toMatchObject({ name: "Morgon", region: "Beaujolais" })
  expect(searchAppellations("st emilion")[0].name).toBe("Saint-Émilion")
  expect(searchAppellations("vosne romanee")[0].name).toBe("Vosne-Romanée")
})
