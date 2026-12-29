import { prepareZXingModule, readBarcodes } from "zxing-wasm/reader"
import wasm from "zxing-wasm/reader/zxing_reader.wasm?url"

/** Safari n'a pas de lecteur de codes-barres : celui-ci tourne sur le téléphone, sans rien envoyer. */
let ready: Promise<unknown> | null = null

export async function readCode(image: Blob | ImageData): Promise<string | null> {
  await (ready ??= Promise.resolve(prepareZXingModule({ overrides: { locateFile: () => wasm }, fireImmediately: true })).catch((e) => {
    ready = null
    throw e
  }))
  const found = await readBarcodes(image, { formats: ["EAN13", "EAN8", "UPCA"], tryHarder: true, tryRotate: true, maxNumberOfSymbols: 2 })
  return found.find((f) => f.isValid && /^\d{8,13}$/.test(f.text))?.text ?? null
}
