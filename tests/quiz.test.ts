import { expect, test } from "vitest"
import { APPELLATIONS, findAppellation, normalize, REGIONS } from "@/data/appellations"
import { BUDGETS, IDEAS } from "@/data/buy"
import { MAP } from "@/data/discover"
import { HEARTS } from "@/data/zones"
import { cellarFor, MEALS, search, winesFor } from "@/lib/pairing"
import { answers, draw, QUESTIONS, ROUND } from "@/lib/quiz"
import { COLORS } from "@/lib/wine"

test("chaque question a une bonne réponse, d'autres possibles et une explication", () => {
  expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length)
  for (const q of QUESTIONS) {
    expect(q.wrong.length, q.id).toBeGreaterThanOrEqual(3)
    expect(q.wrong, q.id).not.toContain(q.right)
    expect(q.why, q.id).toBeTruthy()
    if (q.map) expect(REGIONS).toContain(q.right)
    const four = answers(q)
    expect(new Set(four).size, q.id).toBe(4)
    expect(four).toContain(q.right)
  }
})

test("une partie compte dix questions, et ramène celles qui ont été ratées", () => {
  for (const level of [1, 2, 3] as const) {
    const all = QUESTIONS.filter((q) => q.level === level)
    const missed = all.slice(0, 2).map((q) => q.id)
    const round = draw(level, missed, all.slice(2).map((q) => q.id))
    expect(new Set(round).size).toBe(ROUND)
    expect(round.every((q) => q.level === level)).toBe(true)
    expect(round.map((q) => q.id)).toEqual(expect.arrayContaining(missed))
  }
})

test("les terres de chaque couleur existent et en produisent vraiment", () => {
  for (const c of COLORS)
    for (const { region } of HEARTS[c.id]) expect(MAP.regions[region]?.zones.some((z) => z.colors.includes(c.id)), `${region} ${c.id}`).toBe(true)
})

test("chaque idée d'achat existe dans la bonne couleur, à chaque budget", () => {
  for (const i of IDEAS) expect(findAppellation(i.name)?.colors, i.name).toContain(i.color)
  for (const c of COLORS) for (const b of BUDGETS) expect(IDEAS.some((i) => i.color === c.id && i.budget === b.id), `${c.id} ${b.id}`).toBe(true)
})

test("chaque plat trouve ses vins", () => {
  for (const m of MEALS) expect(winesFor(m).length, m.name).toBeGreaterThanOrEqual(4)
  expect(cellarFor(MEALS[0], []).length).toBe(0)
})

test("la recherche trouve un vin, un cépage, un plat, une région", () => {
  expect(search("sancer")[0]).toMatchObject({ kind: "vin", title: "Sancerre" })
  expect(search("huitres")[0]).toMatchObject({ kind: "plat", id: "fruits-de-mer" })
  expect(search("bourgogne")[0]).toMatchObject({ kind: "region" })
  expect(search("tanins")[0]).toMatchObject({ kind: "mot" })
  const gamay = search("gamay").filter((h) => h.kind === "vin").map((h) => h.title)
  expect(gamay.some((n) => APPELLATIONS.find((a) => normalize(a.name) === normalize(n))?.region === "Beaujolais")).toBe(true)
  expect(search("x")).toEqual([])
})
