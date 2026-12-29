import { APPELLATIONS, normalize, REGIONS } from "@/data/appellations"
import { DISCOVER } from "@/data/discover"
import { guideFor } from "@/data/guide"
import { SHAPES, WRITTEN, type Level, type Question } from "@/data/quiz"
import { WORDS } from "@/data/words"
import { PEEK } from "@/data/zones"
import { COLORS } from "./wine"

export const ROUND = 10

const one = (c: string) => COLORS.find((x) => x.id === c)!.one

/** « de la Loire », « du Jura », « d'Alsace »… */
const FROM: Record<string, string> = {
  Alsace: "l'Alsace", Beaujolais: "le Beaujolais", Bordeaux: "le Bordelais", Bourgogne: "la Bourgogne", Champagne: "la Champagne", Corse: "la Corse", Jura: "le Jura",
  Languedoc: "le Languedoc", Loire: "la Loire", Provence: "la Provence", Rhône: "la vallée du Rhône", Roussillon: "le Roussillon", Savoie: "la Savoie", "Sud-Ouest": "le Sud-Ouest",
}
const EASY = ["Bordeaux", "Bourgogne", "Champagne", "Alsace", "Provence", "Corse", "Loire"]

/** Vins assez connus pour être demandés, sans leur région dans le nom. */
const STARS = Object.entries(DISCOVER).flatMap(([region, { stars }]) =>
  stars.filter((s) => !normalize(s.name).includes(normalize(region)) && !/coteaux|cotes d|cremant/.test(normalize(s.name))).map((s) => ({ ...s, region })),
)

const GRAPES = {
  rouge: ["Gamay", "Pinot noir", "Syrah", "Malbec", "Merlot", "Grenache", "Cabernet franc"],
  blanc: ["Chardonnay", "Sauvignon", "Chenin", "Riesling", "Viognier", "Jacquère", "Savagnin"],
}

/** Toutes les questions : celles écrites à la main, et celles tirées des données de Découvrir. */
export const QUESTIONS: Question[] = [
  ...WRITTEN,
  ...SHAPES,
  ...REGIONS.map((r): Question => ({
    id: `carte:${r}`, level: EASY.includes(r) ? 1 : 2, text: `Touche ${FROM[r]} sur la carte`, right: r, wrong: REGIONS.filter((x) => x !== r), why: PEEK[r].say, map: true,
  })),
  ...unique(STARS.map((s): Question => ({
    id: `origine:${s.name}`, level: 3, text: `D'où vient l'appellation ${s.name} ? Touche la carte.`, right: s.region, wrong: REGIONS.filter((x) => x !== s.region), why: s.line, map: true,
  }))),
  ...unique(STARS.flatMap((s): Question[] => {
    const a = APPELLATIONS.find((x) => x.name === s.name && x.region === s.region)
    // Un doux peut être rouge, une bulle rosée : ces noms-là prêteraient à discussion.
    if (!a || a.colors.length > 1 || ["Banyuls", "Maury", "Bugey-Cerdon", "Rosé des Riceys"].includes(s.name)) return []
    return [{ id: `couleur:${s.name}`, level: 2, text: `${s.name}, c'est un vin…`, right: one(s.color), wrong: COLORS.filter((c) => c.id !== s.color).map((c) => c.one), why: s.line }]
  })),
  ...unique(STARS.flatMap((s): Question[] => {
    const { grapes } = guideFor({ appellation: s.name, region: s.region, color: s.color })
    if (grapes.length !== 1 || !["rouge", "blanc"].includes(s.color) || normalize(s.name).includes(normalize(grapes[0]))) return []
    const others = GRAPES[s.color === "rouge" ? "rouge" : "blanc"].filter((g) => g !== grapes[0])
    return [{ id: `cepage:${s.name}`, level: 3, text: `Quel est le raisin principal d'un ${s.name} ${one(s.color).toLowerCase()} ?`, right: grapes[0], wrong: others, why: s.line }]
  })),
  // Assez de mots pour que trois autres réponses aient l'air possibles.
  ...WORDS.map((w): Question => ({
    id: `mot:${w.word}`, level: ["Cépage", "Tanins", "Acidité", "Fermentation", "Brut", "Crémant", "Appellation"].includes(w.word) ? 1 : 2,
    text: `Quel mot se cache ici ? « ${hide(w.say, w.word)} »`, right: w.word, wrong: WORDS.filter((x) => x !== w && !related(x.say, w.word)).map((x) => x.word), why: w.say,
  })),
]

function unique(list: Question[]) {
  return [...new Map(list.map((q) => [q.id, q])).values()]
}
function related(say: string, word: string) {
  return normalize(say).includes(normalize(word))
}
/** Le mot cherché ne doit pas se lire dans sa définition. */
function hide(say: string, word: string) {
  return say.replace(new RegExp(word.slice(0, Math.max(4, word.length - 1)) + "\\p{L}*", "giu"), "…").replace("….", "…")
}

type Dice = () => number
export function shuffle<T>(list: T[], dice: Dice = Math.random) {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(dice() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

const kind = (q: Question) => (q.id.includes(":") ? q.id.split(":")[0] : "écrite")

/**
 * Une partie : d'abord quelques questions ratées, puis du neuf, puis le reste.
 * Pas plus de deux questions fabriquées du même genre, pour varier.
 */
export function draw(level: Level, missed: string[], known: string[], dice: Dice = Math.random): Question[] {
  const pool = shuffle(QUESTIONS.filter((q) => q.level === level), dice)
  const again = pool.filter((q) => missed.includes(q.id)).slice(0, 3)
  const rest = pool.filter((q) => !again.includes(q))
  const ordered = [...again, ...rest.filter((q) => !known.includes(q.id)), ...rest.filter((q) => known.includes(q.id))]
  const seen: Record<string, number> = {}
  const picked: Question[] = []
  for (const q of ordered) {
    if (picked.length === ROUND) break
    const k = kind(q)
    if (k !== "écrite" && !again.includes(q) && (seen[k] ?? 0) >= 2) continue
    seen[k] = (seen[k] ?? 0) + 1
    picked.push(q)
  }
  for (const q of ordered) if (picked.length < ROUND && !picked.includes(q)) picked.push(q)
  return shuffle(picked, dice)
}

/** Quatre réponses mélangées, dont la bonne. */
export const answers = (q: Question, dice: Dice = Math.random) => shuffle([q.right, ...shuffle(q.wrong, dice).slice(0, 3)], dice)
