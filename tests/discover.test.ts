import { expect, test } from "vitest"
import { APPELLATIONS, findAppellation, REGIONS } from "@/data/appellations"
import { DISCOVER, FAMILIES, MAP } from "@/data/discover"
import { guideFor, regionGrapes } from "@/data/guide"
import { LESSONS } from "@/data/lessons"
import { explain, WORDS } from "@/data/words"
import { PEEK, ZONES } from "@/data/zones"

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

test("chaque zone de la carte s'explique, avec des vins de la région", () => {
  expect(Object.keys(PEEK).sort()).toEqual([...REGIONS].sort())
  for (const r of REGIONS) {
    expect(Object.keys(ZONES[r]).sort()).toEqual(MAP.regions[r].zones.map((z) => z.name).sort())
    for (const w of Object.values(ZONES[r]).flatMap((z) => z.wines)) expect(findAppellation(w), w).toMatchObject({ name: w, region: r })
    const [name, color] = PEEK[r].wine
    expect(findAppellation(name), name).toMatchObject({ name, region: r })
    expect(findAppellation(name)!.colors).toContain(color)
  }
})

test("le goût est connu pour chaque appellation, avec des tanins pour les rouges seulement", () => {
  for (const a of APPELLATIONS)
    for (const color of a.colors) {
      const { taste } = guideFor({ appellation: a.name, region: a.region, color })
      expect(taste, `${a.name} ${color}`).not.toBeNull()
      expect(taste!.tannin !== null, `${a.name} ${color}`).toBe(color === "rouge")
    }
  expect(guideFor({ appellation: "Inconnue", region: "", color: "rouge" }).taste).toBeNull()
})

test("les jauges des leçons vont bien d'un extrême à l'autre", () => {
  for (const { art } of LESSONS.flatMap((l) => l.steps))
    if (art.kind === "taste") {
      const at = (w: typeof art.from) => guideFor({ appellation: w.name, region: w.region, color: w.color }).taste![art.axis]!
      expect(at(art.to) - at(art.from), art.axis).toBeGreaterThan(1)
    }
})

test("les mots du vin sont repérés une fois, sans couper les autres", () => {
  const words = (t: string) => explain(t).flatMap((p) => (typeof p === "string" ? [] : [WORDS[p.index].word]))
  expect(words("Peu de tanins, un seul cépage et encore des tanins.")).toEqual(["Tanins", "Cépage"])
  expect(words("Des vins doux naturels, en fût de chêne")).toEqual(["Vin doux naturel", "Fût de chêne"])
  expect(words("Une écrue, des brutes")).toEqual([])
  expect(explain("Un rouge de garde.").map((p) => (typeof p === "string" ? p : p.text)).join("")).toBe("Un rouge de garde.")
})
