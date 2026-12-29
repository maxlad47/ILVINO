import type { Worker } from "tesseract.js"
import { aiReady, AiError, askAi } from "./ai"
import { understand, type Line, type Reading } from "./label"
import { shrink, type Zone } from "./photo"

/** Chargé à la première photo : le lecteur pèse 5 Mo. */
let reader: Promise<Worker> | null = null
const getReader = () =>
  (reader ??= (async () => {
    const [{ createWorker, OEM }, worker, core] = await Promise.all([
      import("tesseract.js"),
      import("tesseract.js/dist/worker.min.js?url"),
      import("tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url"),
    ])
    const at = (path: string) => new URL(path, location.href).href
    return createWorker("fra", OEM.LSTM_ONLY, {
      workerPath: at(worker.default),
      workerBlobURL: false,
      corePath: at(core.default),
      langPath: at(`${import.meta.env.BASE_URL}ocr`),
    })
  })().catch((e) => {
    reader = null
    throw e
  }))

const WHOLE: Zone = { x: 0, y: 0, w: 1, h: 1 }
/** Où se trouve presque toujours l'étiquette quand on photographie la bouteille entière. */
const CENTER: Zone = { x: 0.2, y: 0.2, w: 0.6, h: 0.6 }
const LOW: Zone = { x: 0.2, y: 0.45, w: 0.6, h: 0.4 }

async function readHere(files: File[]): Promise<Reading> {
  const worker = await getReader()
  const lines: Line[] = []
  for (const file of files) {
    // De près, la photo entière suffit ; de loin, seul un zoom contrasté rend l'étiquette lisible.
    const views = [
      { zone: WHOLE, url: () => shrink(file, 1200, 1, 0.95) },
      { zone: WHOLE, url: () => shrink(file, 2400, 2, 0.95) },
      { zone: CENTER, url: () => shrink(file, 1200, 2, 0.95, CENTER, true) },
      { zone: LOW, url: () => shrink(file, 1200, 2, 0.95, LOW, true) },
    ]
    for (const { zone, url } of views) {
      const photo = await url()
      // En texte épars puis en page classique : chaque passage voit ce que l'autre manque.
      for (const mode of ["11", "3"]) {
        await worker.setParameters({ tessedit_pageseg_mode: mode as never })
        const { data } = await worker.recognize(photo, {}, { blocks: true })
        const height = data.blocks?.length ? Math.max(...data.blocks.map((b) => b.bbox.y1)) : 1
        for (const block of data.blocks ?? [])
          for (const p of block.paragraphs)
            for (const l of p.lines) lines.push({ text: l.text.trim(), confidence: l.confidence, size: ((l.bbox.y1 - l.bbox.y0) / height) * zone.h })
      }
    }
  }
  return understand(lines)
}

/** Lit une bouteille sur une ou plusieurs photos : par l'IA reliée, sinon sur l'appareil. */
export async function scan(files: File[], onProblem: (why: string) => void): Promise<Reading> {
  if (aiReady())
    try {
      // La photo entière montre la bouteille, le zoom rend les petites lettres lisibles.
      const views = files.flatMap((f) => (files.length > 1 ? [shrink(f, 1600)] : [shrink(f, 1280), shrink(f, 1280, 1, 0.85, CENTER)]))
      return await askAi(await Promise.all(views))
    } catch (e) {
      console.warn("Lecture par IA impossible, lecture sur l'appareil", e)
      onProblem(e instanceof AiError ? e.message : "L'IA ne répond pas.")
    }
  return readHere(files)
}
