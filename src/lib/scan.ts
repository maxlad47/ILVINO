import { understand, type Reading } from "./label"
import type { Line, Photo, Pixels } from "./ocr"
import { complete, enough, findCode, vote } from "./vote"

/** Le lecteur tourne à part, pour que l'écran reste fluide. Chargé à la première photo. */
let reader: Worker | null = null

/** Photo ouverte, dont le lecteur demande des morceaux. */
async function open(file: File): Promise<Photo & { close: () => void }> {
  const url = URL.createObjectURL(file)
  const img = new Image()
  img.src = url
  try {
    await img.decode()
  } catch (e) {
    URL.revokeObjectURL(url)
    throw e
  }
  const [width, height] = [img.naturalWidth, img.naturalHeight]
  return {
    width,
    height,
    close: () => URL.revokeObjectURL(url),
    async view(zone, side, turn) {
      const w = zone.w * width
      const h = zone.h * height
      const k = Math.min(1, side / Math.max(w, h))
      const [cw, ch] = [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))]
      const canvas = document.createElement("canvas")
      ;[canvas.width, canvas.height] = turn % 180 ? [ch, cw] : [cw, ch]
      const pen = canvas.getContext("2d", { willReadFrequently: true })!
      pen.imageSmoothingQuality = "high"
      pen.translate(canvas.width / 2, canvas.height / 2)
      pen.rotate((turn * Math.PI) / 180)
      pen.drawImage(img, zone.x * width, zone.y * height, w, h, -cw / 2, -ch / 2, cw, ch)
      const { data } = pen.getImageData(0, 0, canvas.width, canvas.height)
      return { width: canvas.width, height: canvas.height, data: new Uint8Array(data.buffer) }
    },
  }
}

/** Fait lire une photo au lecteur, en lui donnant chaque morceau qu'il demande. */
function read(photo: Photo, pass: number): Promise<Line[]> {
  const worker = (reader ??= new Worker(new URL("./reader.ts", import.meta.url), { type: "module" }))
  return new Promise((resolve, reject) => {
    const fail = (e: unknown) => {
      // Un lecteur en panne est remplacé à la photo suivante.
      worker.terminate()
      reader = null
      reject(e)
    }
    worker.onerror = fail
    worker.onmessage = async ({ data }: MessageEvent<FromReader>) => {
      if ("lines" in data) resolve(data.lines)
      else if ("error" in data) fail(new Error(data.error))
      else
        try {
          const pixels = await photo.view(...data.view)
          worker.postMessage({ pixels } satisfies ToReader, [pixels.data.buffer as ArrayBuffer])
        } catch (e) {
          fail(e)
        }
    }
    worker.postMessage({ width: photo.width, height: photo.height, pass, models: new URL(`${import.meta.env.BASE_URL}ocr/`, location.href).href } satisfies ToReader)
  })
}

export type ToReader = { width: number; height: number; pass: number; models: string } | { pixels: Pixels }
export type FromReader = { view: Parameters<Photo["view"]> } | { lines: Line[] } | { error: string }

/** Une vue de la bouteille : une photo, ou plusieurs images prises à la suite. */
export type Shot = File[]

/** Une image déjà lue n'est pas relue quand on ajoute le dos ou le code-barres. */
const done = new WeakMap<File, Line[]>()

async function linesOf(file: File): Promise<Line[]> {
  const known = done.get(file)
  if (known) return known
  const photo = await open(file)
  try {
    const lines = await read(photo, 0)
    done.set(file, lines)
    return lines
  } finally {
    photo.close()
  }
}

/** Code-barres d'une photo, s'il y en a un. Une panne du lecteur ne bloque pas la lecture de l'étiquette. */
async function codeOf(shots: Shot[]): Promise<string | null> {
  for (const file of shots.map((s) => s[0]).reverse()) {
    const code = await import("./barcode").then((m) => m.readCode(file)).catch(() => null)
    if (code) return code
  }
  return null
}

export type Scan = Reading & { /** Bouteille retrouvée par son code-barres, ou code absent de la base. */ code?: "known" | "unknown" }

/** Lit une bouteille, sans rien envoyer. Plusieurs images de la même vue sont lues chacune, puis mises d'accord. */
export async function scan(shots: Shot[], code: string | null = null, onRound?: (round: number) => void): Promise<Scan> {
  const { default: producers } = await import("@/data/producers.json")
  const readings: Reading[] = []
  const seen: Line[] = []
  const rounds = Math.max(...shots.map((s) => s.length))
  for (let k = 0; k < rounds; k++) {
    onRound?.(k)
    const lines: Line[] = []
    for (const [i, shot] of shots.entries()) lines.push(...(await linesOf(shot[Math.min(k, shot.length - 1)])).map((l) => ({ ...l, pass: l.pass + (k * shots.length + i) * 2 })))
    readings.push(understand(lines, producers))
    seen.push(...lines)
    if (enough(readings)) break
  }
  // Toutes les images lues ensemble ont aussi leur voix.
  if (readings.length > 1) readings.push(understand(seen, producers))
  const reading = vote(readings)
  const found = code ?? (await codeOf(shots))
  if (!found) return reading
  const known = await import("@/data/barcodes.json").then((m) => findCode(m.default, found)).catch(() => undefined)
  return known ? { ...complete(reading, known), code: "known" } : { ...reading, code: "unknown" }
}
