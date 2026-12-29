/** Les mots du vin, en une phrase. `find` : les formes à reconnaître dans un texte. */
export const WORDS: { word: string; find: string; say: string }[] = [
  { word: "Cépage", find: "cépages?", say: "Une variété de raisin, comme il y a des variétés de pommes. Le merlot et le chardonnay sont des cépages." },
  { word: "Tanins", find: "tanins?", say: "Ce qui assèche un peu la bouche, comme un thé trop infusé. Ils viennent surtout de la peau du raisin et aident le vin à vieillir." },
  { word: "Assemblage", find: "assemblages?", say: "Un vin fait de plusieurs cépages ou parcelles mélangés, pour un résultat plus équilibré." },
  { word: "Appellation", find: "appellations?", say: "Un nom protégé : il garantit d'où vient le vin, et des règles pour le faire." },
  { word: "Acidité", find: "acidité", say: "La fraîcheur du vin, celle qui fait saliver comme un citron." },
  { word: "Terroir", find: "terroirs?", say: "Le sol, le climat et le savoir-faire d'un lieu, qui donnent son caractère au vin." },
  { word: "Cru", find: "crus?", say: "Un lieu reconnu pour ses vins : un village, une colline ou un domaine, selon la région." },
  { word: "Fût de chêne", find: "fûts?(?: de chêne)?", say: "Un tonneau où le vin repose. Il arrondit le vin, et peut lui donner un goût de vanille ou de toast." },
  { word: "Macération", find: "macèrent|macération", say: "Le jus reste avec les peaux du raisin, comme un thé qui infuse. Il y prend sa couleur et ses tanins." },
  { word: "Fermentation", find: "fermentation|fermente", say: "Les levures transforment le sucre du raisin en alcool. C'est là que le jus devient du vin." },
  { word: "Brut", find: "brut", say: "Un vin à bulles peu sucré. « Extra-brut » l'est encore moins, « demi-sec » est plus doux." },
  { word: "Crémant", find: "crémants?", say: "Un vin à bulles fait comme le champagne, mais dans une autre région." },
  { word: "Champignon noble", find: "champignon noble", say: "Une moisissure bienvenue, le botrytis : elle dessèche le raisin et concentre son sucre." },
  { word: "Vin doux naturel", find: "vins? doux naturels?", say: "On ajoute un peu d'alcool pendant la fermentation : elle s'arrête, et le vin garde du sucre." },
  { word: "Liquoreux", find: "liquoreux", say: "Un vin très doux et très riche, presque comme un sirop léger." },
  { word: "Carafe", find: "carafe", say: "On y verse le vin pour l'aérer. Un vin jeune et puissant s'y assouplit." },
  { word: "De garde", find: "de (?:longue )?garde", say: "Un vin qui devient meilleur avec quelques années de cave." },
  { word: "Apogée", find: "apogée", say: "Les années où le vin est à son meilleur." },
  { word: "Minéral", find: "minéral", say: "Une sensation de pierre mouillée ou de craie, plutôt que de fruit." },
  { word: "Garrigue", find: "garrigue", say: "Les herbes du Sud chauffées par le soleil : thym, romarin, laurier." },
  { word: "Parcelle", find: "parcelle", say: "Un morceau de vigne précis. En Bourgogne, il a souvent son propre nom." },
  { word: "Charpenté", find: "charpentée?", say: "Un vin solide, avec du corps et des tanins." },
]

const finder = new RegExp(`(^|[^\\p{L}-])(?:${WORDS.map((w) => `(${w.find})`).join("|")})(?![\\p{L}-])`, "giu")

export type Piece = string | { text: string; index: number }

/** Découpe un texte autour des mots expliqués, chacun une seule fois. */
export function explain(text: string): Piece[] {
  const out: Piece[] = []
  const seen = new Set<number>()
  let from = 0
  for (const m of text.matchAll(finder)) {
    const index = m.slice(2).findIndex((g) => g !== undefined)
    if (seen.has(index)) continue
    seen.add(index)
    const start = m.index + m[1].length
    if (start > from) out.push(text.slice(from, start))
    out.push({ text: m[0].slice(m[1].length), index })
    from = m.index + m[0].length
  }
  if (from < text.length) out.push(text.slice(from))
  return out
}
