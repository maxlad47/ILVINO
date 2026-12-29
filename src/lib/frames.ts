/** Netteté et lumière d'une image réduite, en niveaux de gris. */
export type Look = { sharp: number; light: number; glare: number }

export function judge({ data, width, height }: Pick<ImageData, "data" | "width" | "height">): Look {
  const grey = new Float32Array(width * height)
  let light = 0
  let glare = 0
  for (let i = 0; i < grey.length; i++) {
    const v = 0.3 * data[i * 4] + 0.59 * data[i * 4 + 1] + 0.11 * data[i * 4 + 2]
    grey[i] = v
    light += v
    if (v > 251) glare++
  }
  // Une image nette change vite d'un point à l'autre.
  let sharp = 0
  for (let y = 1; y < height - 1; y++)
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x
      sharp += (4 * grey[i] - grey[i - 1] - grey[i + 1] - grey[i - width] - grey[i + width]) ** 2
    }
  return { sharp: sharp / grey.length, light: light / grey.length, glare: glare / grey.length }
}

/** Conseil à afficher pendant la prise. */
export function advice({ sharp, light, glare }: Look): string | null {
  if (light < 45) return "Trop sombre, allume une lumière"
  if (glare > 0.12) return "Trop de reflet, penche un peu la bouteille"
  if (sharp < 25) return "Pas net, éloigne un peu le téléphone"
  return null
}

/** Les images les plus nettes, une par tiers de la prise : la main a bougé entre-temps, le reflet aussi. */
export function pickFrames<T extends { sharp: number }>(frames: T[], count = 3): T[] {
  const size = Math.max(1, Math.ceil(frames.length / count))
  const picks: T[] = []
  for (let i = 0; i < frames.length; i += size) picks.push(frames.slice(i, i + size).reduce((a, b) => (b.sharp > a.sharp ? b : a)))
  return picks.sort((a, b) => b.sharp - a.sharp)
}
