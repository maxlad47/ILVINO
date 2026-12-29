import { expect, test } from "vitest"
import { APPELLATIONS, findAppellation, REGIONS } from "@/data/appellations"
import { DISCOVER, FAMILIES, MAP } from "@/data/discover"
import { regionGrapes } from "@/data/guide"

test("chaque région a sa carte, ses vins et ses cépages", () => {
  expect(Object.keys(DISCOVER).sort()).toEqual([...REGIONS].sort())
  expect(Object.keys(MAP.regions).sort()).toEqual([...REGIONS].sort())
  for (const r of REGIONS) {
    expect(regionGrapes(r).length).toBeGreaterThan(1)
    expect(MAP.regions[r].zones.every((z) => z.d.startsWith("M") && z.colors.length)).toBe(true)
  }
})

test("les vins cités existent, dans la bonne région et la bonne couleur", () => {
  for (const [region, { stars }] of Object.entries(DISCOVER))
    for (const s of stars) {
      const a = findAppellation(s.name)
      expect(a, s.name).toMatchObject({ name: s.name, region })
      expect(a!.colors, s.name).toContain(s.color)
    }
  for (const [color, f] of Object.entries(FAMILIES)) {
    for (const w of f.styles.flatMap((s) => s.wines)) expect(findAppellation(w)?.colors, w).toContain(color)
    for (const r of f.regions) expect(APPELLATIONS.some((a) => a.region === r && a.colors.includes(color as never)), `${r} ${color}`).toBe(true)
  }
})
