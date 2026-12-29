import { checkReading, type Reading } from "./label"

/** La question envoyée à l'IA que l'utilisateur a déjà (ChatGPT, Claude, Gemini…). */
export const QUESTION = `Quelle est cette bouteille de vin ? Lis l'étiquette sur la photo jointe.
Réponds uniquement par un bloc de code JSON, sans rien autour, avec exactement ces clés :
{
"name": "nom du vin, sans année ni appellation",
"producer": "domaine, vide si identique au nom",
"vintage": 2019,
"color": "rouge, blanc, rose, bulles ou moelleux",
"country": "France",
"region": "Alsace, Beaujolais, Bordeaux, Bourgogne, Champagne, Corse, Jura, Languedoc, Loire, Provence, Rhône, Roussillon, Savoie ou Sud-Ouest",
"appellation": "nom seul, sans AOC",
"grapes": ["cépage"],
"drink_from": 2024,
"drink_to": 2032,
"serving_temperature": "16 à 18 °C",
"opening": "1 h avant, en carafe",
"aromas": ["trois arômes"],
"dishes": ["trois plats"],
"about": "une phrase simple sur le lieu ou le domaine"
}
Si l'année n'est pas lisible, mets null pour vintage, drink_from et drink_to. N'invente ni le nom ni l'année.`

/** Retrouve la réponse, même entourée de texte ou avec des guillemets de clavier. */
export function parseAnswer(text: string): Reading | null {
  const block = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)
  for (const attempt of [block, block.replace(/[“”«»]/g, '"').replace(/,\s*([}\]])/g, "$1")]) {
    try {
      return checkReading(JSON.parse(attempt))
    } catch {
      // Essai suivant.
    }
  }
  return null
}

const toFile = (url: string, i: number) => {
  const bytes = Uint8Array.from(atob(url.slice(url.indexOf(",") + 1)), (c) => c.charCodeAt(0))
  return new File([bytes], `vin-${i + 1}.jpg`, { type: "image/jpeg" })
}

/** À appeler directement dans un toucher : le partage et la copie l'exigent. */
export async function askOutside(photos: string[]): Promise<"shared" | "copied" | "cancelled"> {
  const copied = navigator.clipboard?.writeText(QUESTION).catch(() => undefined)
  const data = { files: photos.map(toFile), text: QUESTION }
  if (navigator.canShare?.(data)) {
    try {
      await navigator.share(data)
      return "shared"
    } catch (e) {
      if ((e as DOMException).name === "AbortError") return "cancelled"
    }
  }
  await copied
  return "copied"
}
