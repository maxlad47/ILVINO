import type { Worker } from "tesseract.js"
import { aiReady, AiError, askAi } from "./ai"
import { understand, type Line, type Reading } from "./label"
import { shrink } from "./photo"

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

async function readHere(photos: string[]): Promise<Reading> {
  const worker = await getReader()
  const lines: Line[] = []
  // Deux tailles, en texte épars puis en page classique : chaque passage voit ce que l'autre manque.
  for (const photo of photos)
    for (const mode of ["11", "3"]) {
      await worker.setParameters({ tessedit_pageseg_mode: mode as never })
      const { data } = await worker.recognize(photo, {}, { blocks: true })
      const height = data.blocks?.length ? Math.max(...data.blocks.map((b) => b.bbox.y1)) : 1
      for (const block of data.blocks ?? [])
        for (const p of block.paragraphs)
          for (const l of p.lines) lines.push({ text: l.text.trim(), confidence: l.confidence, size: (l.bbox.y1 - l.bbox.y0) / height })
    }
  return understand(lines)
}

/** Lit une bouteille sur une ou plusieurs photos : par l'IA reliée, sinon sur l'appareil. */
export async function scan(files: File[], onProblem: (why: string) => void): Promise<Reading> {
  if (aiReady())
    try {
      return await askAi(await Promise.all(files.map((f) => shrink(f, 1600))))
    } catch (e) {
      console.warn("Lecture par IA impossible, lecture sur l'appareil", e)
      onProblem(e instanceof AiError ? e.message : "L'IA ne répond pas.")
    }
  return readHere(await Promise.all(files.flatMap((f) => [shrink(f, 1200, 1, 0.95), shrink(f, 2400, 2, 0.95)])))
}
