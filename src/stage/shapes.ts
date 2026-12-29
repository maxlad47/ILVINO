import type { Color, Wine } from "@/lib/wine"

export type Shape = "bordeaux" | "bourgogne" | "flute" | "champagne"

export function shapeOf(w: Pick<Wine, "color" | "region">): Shape {
  if (w.color === "bulles") return "champagne"
  if (w.region === "Alsace") return "flute"
  if (["Bourgogne", "Beaujolais", "Rhône", "Loire", "Jura", "Savoie", "Champagne"].includes(w.region)) return "bourgogne"
  return "bordeaux"
}

/** Teinte de la bouteille : les bulles rosées ont la leur, reconnue au nom. */
export type Look = Color | "bullesrose"
export const lookOf = (w: { color: Color; name?: string }): Look => (w.color === "bulles" && /ros[ée](?![\p{L}])/iu.test(w.name ?? "") ? "bullesrose" : w.color)

type Point = [radius: number, height: number]
type RGB = [number, number, number]

// Mêmes cotes que art/render.py, en cm : la bouteille en 3D recouvre exactement son image.
export const PROFILE: Record<Shape, Point[]> = {
  bordeaux: [[3.3, 0], [3.72, 0.25], [3.78, 0.8], [3.78, 18.9], [3.68, 19.9], [3.36, 20.9], [2.72, 21.8], [2.0, 22.55], [1.6, 23.3], [1.46, 24.3], [1.42, 25.5], [1.4, 29.2]],
  bourgogne: [[3.6, 0], [4.05, 0.25], [4.12, 0.8], [4.12, 14.6], [3.98, 16.4], [3.5, 18.6], [2.75, 20.8], [2.05, 22.8], [1.62, 24.6], [1.45, 26.2], [1.42, 29.0]],
  flute: [[3.2, 0], [3.6, 0.25], [3.66, 0.8], [3.66, 13.8], [3.5, 16.2], [3.0, 19.4], [2.35, 22.8], [1.8, 26], [1.5, 28.6], [1.4, 30.4], [1.38, 32.6]],
  champagne: [[3.8, 0], [4.3, 0.3], [4.4, 0.9], [4.4, 14.2], [4.22, 16.2], [3.7, 18.6], [2.95, 21], [2.3, 23.2], [1.85, 25.2], [1.68, 26.8], [1.66, 29.0]],
}
/** Bas de la capsule, et hauteurs du papier. */
export const FOIL: Record<Shape, number> = { bordeaux: 24.4, bourgogne: 23.9, flute: 26.6, champagne: 20.4 }
export const PAPER: Record<Shape, [number, number]> = { bordeaux: [5.6, 15.6], bourgogne: [4.2, 12.9], flute: [4.2, 12.6], champagne: [4.4, 12.8] }
/** Demi-angle couvert par l'étiquette, et par celle du dos. */
export const HALF = 1.08
export const HALF_BACK = 0.8

/** Absorption de la lumière par cm. Un rouge en bouteille est noir : pas de valeur. */
export const WINE: Record<Exclude<Look, "rouge">, RGB> = {
  blanc: [0.014, 0.036, 0.3],
  rose: [0.008, 0.098, 0.14],
  bulles: [0.01, 0.03, 0.22],
  moelleux: [0.016, 0.098, 0.75],
  bullesrose: [0.008, 0.075, 0.085],
}
export const glassOf = (shape: Shape, color: Look): RGB =>
  color === "bullesrose" ? [0.05, 0.03, 0.05] : shape === "champagne" ? [5.6, 4.3, 7.8] : color === "rose" || color === "moelleux" ? [0.05, 0.03, 0.05] : shape === "flute" ? [1.5, 1.0, 3.0] : [0.68, 0.84, 2.9]

export const CAPSULE: Record<Look, { color: RGB; metal: number; rough: number }> = {
  rouge: { color: [0.3, 0.008, 0.018], metal: 0.25, rough: 0.36 },
  blanc: { color: [0.8, 0.74, 0.62], metal: 0, rough: 0.38 },
  rose: { color: [0.8, 0.52, 0.45], metal: 0.35, rough: 0.36 },
  bulles: { color: [0.8, 0.56, 0.22], metal: 1, rough: 0.3 },
  moelleux: { color: [0.72, 0.42, 0.08], metal: 1, rough: 0.28 },
  bullesrose: { color: [0.8, 0.42, 0.3], metal: 1, rough: 0.3 },
}

/** Interpolation monotone du rayon selon la hauteur : ni facettes ni débordement. */
export function smooth(points: Point[], n = 14): Point[] {
  const d = points.slice(1).map(([r, z], i) => (r - points[i][0]) / (z - points[i][1]))
  const m = [d[0], ...d.slice(1).map((b, i) => (d[i] * b <= 0 ? 0 : (2 * d[i] * b) / (d[i] + b))), d[d.length - 1]]
  const out: Point[] = []
  for (let i = 0; i < d.length; i++) {
    const [r0, z0] = points[i]
    const [r1, z1] = points[i + 1]
    const h = z1 - z0
    for (let k = 0; k < n; k++) {
      const t = k / n
      out.push([(2 * t ** 3 - 3 * t ** 2 + 1) * r0 + (t ** 3 - 2 * t ** 2 + t) * h * m[i] + (3 * t ** 2 - 2 * t ** 3) * r1 + (t ** 3 - t ** 2) * h * m[i + 1], z0 + t * h])
    }
  }
  return [...out, points[points.length - 1]]
}

/** Tranche d'un profil, à peine plus large. */
export function slice(profile: Point[], lo: number, hi: number, grow: number): Point[] {
  const at = (z: number) => {
    for (let i = 1; i < profile.length; i++) {
      const [r1, a] = profile[i - 1]
      const [r2, b] = profile[i]
      if (a <= z && z <= b && b > a) return r1 + ((r2 - r1) * (z - a)) / (b - a)
    }
    return profile[profile.length - 1][0]
  }
  return [[at(lo) + grow, lo], ...profile.filter(([, z]) => lo < z && z < hi).map(([r, z]): Point => [r + grow, z]), [at(hi) + grow, hi]]
}
