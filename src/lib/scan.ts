import { understand, type Reading } from "./label"
import type { Line, Photo, Pixels } from "./ocr"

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

/** Lit une bouteille sur une ou plusieurs photos, sans rien envoyer. */
export async function scan(files: File[]): Promise<Reading> {
  const lines: Line[] = []
  for (const [i, file] of files.entries()) {
    const photo = await open(file)
    try {
      lines.push(...(await read(photo, i * 2)))
    } finally {
      photo.close()
    }
  }
  const { default: producers } = await import("@/data/producers.json")
  return understand(lines, producers)
}
