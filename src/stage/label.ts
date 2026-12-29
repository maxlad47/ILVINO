import { signature, type Wine } from "@/lib/wine"

// Dessine les étiquettes de la bouteille en 3D, à l'identique de components/WineLabel.tsx.

type LabelWine = Pick<Wine, "name" | "vintage" | "appellation" | "region"> & { producer?: string }
/** « encre » : ce que l'on voit ; « dorure » : ce qui brille comme du métal. */
type Pass = "encre" | "dorure"

const FONT = '"EB Garamond", Garamond, Georgia, serif'
const SCALE = 120 // pixels par cm
const CQW = 35.2 / 344 // 1 % de la largeur de l'image, en cm

type Sheet = { ctx: CanvasRenderingContext2D; w: number; h: number; pass: Pass }

function paper(width: number, height: number, pass: Pass): Sheet {
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(width * SCALE)
  canvas.height = Math.round(height * SCALE)
  const ctx = canvas.getContext("2d")!
  ctx.scale(SCALE, SCALE)
  if (pass === "encre") {
    ctx.beginPath()
    ctx.roundRect(0, 0, width, height, 0.35)
    ctx.clip()
    ctx.fillStyle = "#e9e3d7"
    ctx.fillRect(0, 0, width, height)
    // Fibres du papier
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = i % 2 ? "rgb(120 96 60 / .05)" : "rgb(255 255 255 / .10)"
      ctx.fillRect(Math.random() * width, Math.random() * height, 0.02 + Math.random() * 0.14, 0.012)
    }
  } else {
    // Vert : rugosité ; bleu : métal.
    ctx.fillStyle = "rgb(0 196 0)"
    ctx.fillRect(0, 0, width, height)
  }
  return { ctx, w: width, h: height, pass }
}

const gilt = ({ ctx, pass, w }: Sheet) => {
  if (pass === "dorure") return "rgb(0 72 255)"
  const g = ctx.createLinearGradient(w * 0.3, 0, w * 0.7, 2)
  for (const [at, c] of [[0, "#b98a35"], [0.4, "#e5c273"], [0.6, "#cb9c48"], [1, "#a97b2c"]] as const) g.addColorStop(at, c)
  return g
}

/** Écrit lettre à lettre : Safari ne connaît pas partout l'interlettrage du canevas. */
function measure(ctx: CanvasRenderingContext2D, text: string, gap: number) {
  return [...text].reduce((n, c) => n + ctx.measureText(c).width + gap, -gap)
}
function write({ ctx, pass }: Sheet, text: string, x: number, y: number, size: number, gap: number, color: string, weight = 400, align: "center" | "left" = "center") {
  if (pass === "dorure") return
  ctx.font = `${weight} ${size}px ${FONT}`
  ctx.fillStyle = color
  ctx.textBaseline = "middle"
  let at = align === "center" ? x - measure(ctx, text, gap) / 2 : x
  for (const c of text) {
    ctx.fillText(c, at, y)
    at += ctx.measureText(c).width + gap
  }
}

function lines(ctx: CanvasRenderingContext2D, text: string, size: number, gap: number, width: number, weight: number, most: number) {
  ctx.font = `${weight} ${size}px ${FONT}`
  const out: string[] = []
  for (const word of text.split(/(?<=-)|\s+/)) {
    const last = out[out.length - 1]
    const joined = last === undefined ? word : last.endsWith("-") ? last + word : `${last} ${word}`
    if (last !== undefined && measure(ctx, joined, gap) <= width) out[out.length - 1] = joined
    else out.push(word)
  }
  return out.slice(0, most).map((l, i) => (i === most - 1 && out.length > most ? `${l}…` : l))
}

const cut = (ctx: CanvasRenderingContext2D, text: string, size: number, gap: number, width: number, weight = 400) => {
  ctx.font = `${weight} ${size}px ${FONT}`
  if (measure(ctx, text, gap) <= width) return text
  let short = text
  while (short.length > 3 && measure(ctx, `${short}…`, gap) > width) short = short.slice(0, -1)
  return `${short.trim()}…`
}

function emblem(sheet: Sheet, castle: boolean, y: number, width: number) {
  const { ctx, w } = sheet
  ctx.save()
  ctx.translate(w / 2 - width / 2, y)
  ctx.scale(width / 64, width / 64)
  ctx.fillStyle = ctx.strokeStyle = sheet.pass === "dorure" ? "rgb(0 72 255)" : "#c79a49"
  ctx.lineCap = ctx.lineJoin = "round"
  ctx.lineWidth = 1.2
  const fill = (d: string) => ctx.fill(new Path2D(d))
  const draw = (d: string) => ctx.stroke(new Path2D(d))
  if (castle) {
    fill("M12 18 17 6l5 12zM42 18l5-12 5 12zM22 21l3-6h14l3 6z")
    draw("M17 6V2.5M47 6V2.5M13 18v18M21 18v18M43 18v18M51 18v18M21 22h22M21 26h22M8 36h48M29 36v-5a3 3 0 0 1 6 0v5")
    draw("M17 22.5v3M17 29v3M47 22.5v3M47 29v3M26 28.5v2.500M38 28.5v2.500M32 15v-4M32 11h4l-1.2 1.3L36 13.600h-4")
    ctx.lineWidth = 0.8
    draw("M4 40q14-3.5 28 0t28 0M12 43q10-2.5 20 0t20 0")
  } else {
    for (const [x, at] of [[24, 16], [29.3, 16], [34.7, 16], [40, 16], [26.7, 21], [32, 21], [37.3, 21], [29.3, 26], [34.7, 26], [32, 31]]) {
      ctx.beginPath()
      ctx.arc(x, at + 3, 2.6, 0, 7)
      ctx.fill()
    }
    draw("M32 13V3M32 10C28 3 20 2 14 6c3 6 11 8 18 4ZM32 10c4-7 12-8 18-4-3 6-11 8-18 4ZM32 10 20 6.5M32 10l12-3.5M10 27h10M44 27h10")
  }
  ctx.restore()
}

function frame(sheet: Sheet, inset: number) {
  const { ctx, w, h } = sheet
  ctx.strokeStyle = gilt(sheet)
  ctx.lineWidth = 0.045
  ctx.beginPath()
  ctx.roundRect(inset, inset, w - inset * 2, h - inset * 2, 0.16)
  ctx.stroke()
}

/** L'étiquette de face. */
export function front(wine: LabelWine, width: number, height: number, pass: Pass) {
  const sheet = paper(width, height, pass)
  const { ctx } = sheet
  const name = wine.name.toLocaleUpperCase("fr")
  const [, house = "", rest = name] = /^((?:château|domaine|clos|mas|maison)(?: (?:des?|du|la|les?))*) (.+)$/i.exec(name) ?? []
  const word = Math.max(...rest.split(/[\s-]/).map((s) => s.length))
  const size = Math.max(4.6, Math.min(11, 76 / word, rest.length > 24 ? 6.6 : 11)) * CQW
  const place = wine.appellation === wine.region ? "" : wine.region.toLocaleUpperCase("fr")
  const foot = signature(wine)
  const room = 61 * CQW
  const title = lines(ctx, rest, size, size * 0.03, room, 600, 4)
  const u = (n: number) => n * CQW
  const big = title.length * size * 1.06
  const total = (place ? u(6.3) : 0) + u(20.6) + (house ? u(7.6 + 1) : u(3)) + big + u(2.8) + (wine.vintage ? u(7.4) : u(0.5)) + (foot ? u(2.8 + 5.4) : 0)
  const x = width / 2
  let y = (height - total) / 2
  frame(sheet, 0.26)
  if (place) {
    write(sheet, cut(ctx, place, u(3.7), u(0.81), room), x, y + u(1.85), u(3.7), u(0.81), "#5d4a3a")
    y += u(6.3)
  }
  emblem(sheet, /^CH(Â|A)TEAU/.test(name), y, u(30))
  y += u(20.6)
  if (house) {
    write(sheet, house, x, y + u(2.6 + 2.5), u(5), u(0.6), "#231a14")
    y += u(8.6)
  } else y += u(3)
  title.forEach((l, i) => write(sheet, l, x, y + size * 1.06 * (i + 0.5), size, size * 0.03, "#1d1510", 600))
  y += big + u(2.8)
  const tall = wine.vintage ? u(7.4) : u(0.5)
  let half = 0
  if (wine.vintage) {
    ctx.font = `400 ${u(7.4)}px ${FONT}`
    half = measure(ctx, String(wine.vintage), u(0.3)) / 2 + u(2.4)
    write(sheet, String(wine.vintage), x, y + tall / 2, u(7.4), u(0.3), "#8a1525")
  }
  ctx.fillStyle = gilt(sheet)
  ctx.fillRect(x - half - u(9), y + tall / 2 - u(0.2), u(9), u(0.45))
  ctx.fillRect(x + half, y + tall / 2 - u(0.2), u(9), u(0.45))
  y += tall + u(2.8)
  if (foot) write(sheet, cut(ctx, foot.toLocaleUpperCase("fr"), u(4.3), u(0.52), room, 500), x, y + u(2.7), u(4.3), u(0.52), "#231a14", 500)
  return ctx.canvas
}

/** Au dos : ce qu'il faut savoir pour l'ouvrir. */
export function back(title: string, facts: [string, string][], width: number, height: number, pass: Pass) {
  const sheet = paper(width, height, pass)
  const { ctx } = sheet
  const pad = 0.55
  frame(sheet, 0.2)
  let y = 0.85
  for (const l of lines(ctx, title, 0.52, 0.01, width - pad * 2, 600, 2)) {
    write(sheet, l, width / 2, y, 0.52, 0.01, "#231a14", 600)
    y += 0.56
  }
  ctx.fillStyle = gilt(sheet)
  ctx.fillRect(width / 2 - 0.9, y - 0.12, 1.8, 0.045)
  y += 0.4
  for (const [k, v] of facts) {
    const text = lines(ctx, v, 0.43, 0, width - pad * 2, 500, 2)
    if (y + 0.4 + text.length * 0.47 > height - 0.3) break
    write(sheet, k.toLocaleUpperCase("fr"), width / 2, y, 0.27, 0.05, "#8a1525")
    y += 0.42
    for (const l of text) {
      write(sheet, l, width / 2, y, 0.43, 0, "#231a14", 500)
      y += 0.47
    }
    y += 0.17
  }
  return ctx.canvas
}

/** L'écriture des étiquettes doit être arrivée avant de dessiner. */
export const fonts = () =>
  Promise.race([Promise.all([400, 500, 600].map((w) => document.fonts.load(`${w} 40px "EB Garamond"`, "AÉ2"))), new Promise((r) => setTimeout(r, 1500))])
