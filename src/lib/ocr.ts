import type { Box, PaddleOcrService } from "paddleocr"

/** Une ligne lue. Position et hauteur des lettres en fractions de la hauteur de la photo redressée. */
export type Line = { text: string; confidence: number; size: number; x: number; y: number; w: number; pass: number }

export type Pixels = { width: number; height: number; data: Uint8Array }
/** Partie d'une photo, en fractions de sa taille. */
export type Zone = { x: number; y: number; w: number; h: number }
export type Turn = 0 | 90 | 180 | 270
/** Une photo dont on peut demander un morceau, réduit puis tourné vers la droite. */
export type Photo = { width: number; height: number; view(zone: Zone, side: number, turn: Turn): Promise<Pixels> }

const WHOLE: Zone = { x: 0, y: 0, w: 1, h: 1 }
/** Premier coup d'œil, puis lecture de près. */
const GLANCE = 960
const CLOSE = 1280

type Look = { lines: (Line & { h: number; tall: boolean })[]; score: number; ratio: number }

async function look(ocr: PaddleOcrService, photo: Photo, zone: Zone, side: number, turn: Turn, pass: number): Promise<Look> {
  const pixels = await photo.view(zone, side, turn)
  // Une bouteille est ronde : ses lignes sont courbes. « slow » note le contour réel du mot, pas un rectangle droit qui les ferait rejeter.
  const found = await ocr.recognize(pixels, { detection: { limitType: "max", maxSideLength: side, scoreMode: "slow", boxScoreThreshold: 0.45 } })
  const lines = found.map(({ text, box, confidence }) => ({
    text: text.trim(),
    confidence: confidence * 100,
    size: height(box) / pixels.height,
    x: box.x / pixels.height,
    y: box.y / pixels.height,
    w: box.width / pixels.height,
    h: box.height / pixels.height,
    tall: box.height > box.width * 1.5,
    pass,
  })).filter((l) => l.text)
  return { lines, score: weigh(lines), ratio: pixels.width / pixels.height }
}

/** Hauteur réelle des lettres, même si la ligne penche. */
function height(box: Box) {
  if (!box.points) return Math.min(box.width, box.height)
  const [a, b, c] = box.points
  return Math.min(Math.hypot(a.x - b.x, a.y - b.y), Math.hypot(b.x - c.x, b.y - c.y))
}

const letters = (text: string) => text.replace(/[^\p{L}\p{N}]/gu, "").length
const weigh = (lines: { text: string; confidence: number }[]) => lines.reduce((sum, l) => sum + (l.confidence > 70 && letters(l.text) > 2 ? letters(l.text) * (l.confidence / 100) ** 2 : 0), 0)

/** Sûreté moyenne, lettre par lettre. */
function clarity(lines: { text: string; confidence: number }[]) {
  const total = lines.reduce((sum, l) => sum + letters(l.text), 0)
  return total ? lines.reduce((sum, l) => sum + letters(l.text) * l.confidence, 0) / total : 0
}

/** Rectangle qui contient le texte sûr, ramené dans la photo d'origine. */
function textZone({ lines, ratio }: Look, turn: Turn): Zone | null {
  const sure = lines.filter((l) => l.confidence > 75 && letters(l.text) > 2)
  if (!sure.length) return null
  const pad = 0.05
  const x0 = Math.max(0, Math.min(...sure.map((l) => l.x)) - pad) / ratio
  const x1 = Math.min(1, (Math.max(...sure.map((l) => l.x + l.w)) + pad) / ratio)
  const y0 = Math.max(0, Math.min(...sure.map((l) => l.y)) - pad)
  const y1 = Math.min(1, Math.max(...sure.map((l) => l.y + l.h)) + pad)
  if (turn === 90) return { x: y0, y: 1 - x1, w: y1 - y0, h: x1 - x0 }
  if (turn === 270) return { x: 1 - y1, y: x0, w: y1 - y0, h: x1 - x0 }
  if (turn === 180) return { x: 1 - x1, y: 1 - y1, w: x1 - x0, h: y1 - y0 }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
}

/** Lit une photo : redresse la bouteille si elle est couchée, puis s'approche de l'étiquette. */
export async function readPhoto(ocr: PaddleOcrService, photo: Photo, pass = 0): Promise<Line[]> {
  let turn: Turn = 0
  let best = await look(ocr, photo, WHOLE, GLANCE, 0, pass)
  const tall = weigh(best.lines.filter((l) => l.tall))
  // Une bouteille tête en bas donne des mots, mais très mal lus.
  const others: Turn[] = best.score < 8 ? [90, 270, 180] : tall > best.score / 2 ? [90, 270] : clarity(best.lines) < 86 ? [180] : []
  for (const t of others) {
    const next = await look(ocr, photo, WHOLE, GLANCE, t, pass)
    if (next.score > best.score * 1.1) [best, turn] = [next, t]
  }
  // Presque rien de lu : on regarde toute la photo de plus près.
  const zone = best.score < 20 ? WHOLE : textZone(best, turn)
  if (!zone) return best.lines
  // S'approcher n'aide que si la photo contient plus de détails que le premier coup d'œil.
  const sharp = Math.max(photo.width * zone.w, photo.height * zone.h)
  const seen = (GLANCE / Math.max(photo.width, photo.height)) * sharp
  if (Math.min(sharp, CLOSE) < seen * 1.25) return best.lines
  const close = await look(ocr, photo, zone, CLOSE, turn, pass + 1)
  // Ramène ce qui est lu de près aux dimensions de la photo entière.
  const [left, top, k] =
    turn === 90 ? [1 - zone.y - zone.h, zone.x, zone.w] : turn === 270 ? [zone.y, 1 - zone.x - zone.w, zone.w] : turn === 180 ? [1 - zone.x - zone.w, 1 - zone.y - zone.h, zone.h] : [zone.x, zone.y, zone.h]
  const near = close.lines.map((l) => ({ ...l, x: left * best.ratio + l.x * k, y: top + l.y * k, w: l.w * k, h: l.h * k, size: l.size * k }))
  return [...near, ...best.lines]
}
