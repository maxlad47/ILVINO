import * as ort from "onnxruntime-web/wasm"
import wasm from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url"
import { PaddleOcrService } from "paddleocr"
import { readPhoto, type Pixels } from "./ocr"
import type { FromReader, ToReader } from "./scan"

/** Le lecteur d'étiquettes, dans son propre fil. Rien ne sort du téléphone. */
const say = (message: FromReader) => postMessage(message)

let ready: Promise<PaddleOcrService> | null = null
let give: ((pixels: Pixels) => void) | null = null

async function load(models: string) {
  // GitHub Pages n'autorise pas plusieurs fils à la fois.
  ort.env.wasm.numThreads = 1
  ort.env.wasm.wasmPaths = { wasm }
  const get = async (name: string) => {
    const answer = await fetch(models + name)
    if (!answer.ok) throw new Error(`${name} introuvable`)
    return answer
  }
  const [find, read, letters] = await Promise.all([get("trouver.onnx").then((r) => r.arrayBuffer()), get("lire.onnx").then((r) => r.arrayBuffer()), get("lettres.txt").then((r) => r.text())])
  return PaddleOcrService.createInstance({
    ort,
    modelPreset: "PP-OCRv6_small",
    detection: { modelBuffer: find },
    recognition: { modelBuffer: read, charactersDictionary: [...letters.split("\n"), " "] },
  } as Parameters<typeof PaddleOcrService.createInstance>[0])
}

onmessage = async ({ data }: MessageEvent<ToReader>) => {
  if ("pixels" in data) return give?.(data.pixels)
  try {
    const ocr = await (ready ??= load(data.models))
    const view = (...args: Extract<FromReader, { view: unknown }>["view"]) =>
      new Promise<Pixels>((resolve) => {
        give = resolve
        say({ view: args })
      })
    say({ lines: await readPhoto(ocr, { width: data.width, height: data.height, view }, data.pass) })
  } catch (e) {
    say({ error: String(e) })
  }
}
