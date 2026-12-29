import type { Color } from "@/lib/wine"
import type { TasteKey } from "./guide"

type Pick = { name: string; region: string; color: Color }
export type LabelPart = "domaine" | "appellation" | "annee" | "mise"

/** L'image d'un écran de leçon. */
export type Art =
  | { kind: "grape" }
  | { kind: "glasses"; colors: Color[] }
  | { kind: "bunch" }
  | { kind: "rows"; rows: [title: string, line: string, color: Color][] }
  | { kind: "blend"; parts: [name: string, share: number][] }
  | { kind: "taste"; axis: TasteKey; from: Pick; to: Pick }
  | { kind: "label"; part: LabelPart }
  | { kind: "temp" }
  | { kind: "carafe" }
  | { kind: "lying" }

export type Lesson = { title: string; line: string; steps: { title: string; text: string; art: Art }[] }

export const LESSONS: Lesson[] = [
  {
    title: "Les couleurs",
    line: "Pourquoi un vin est rouge, blanc ou rosé",
    steps: [
      { title: "Le jus du raisin est clair", text: "Même dans un raisin noir, ou presque toujours. La couleur est dans la peau.", art: { kind: "grape" } },
      { title: "Rouge : le jus infuse", text: "Il reste avec les peaux noires pendant des jours, comme un thé. Il y prend sa couleur et ses tanins.", art: { kind: "glasses", colors: ["rouge"] } },
      { title: "Blanc et rosé : c'est rapide", text: "Pour le blanc, on presse et on retire les peaux tout de suite. Pour le rosé, elles restent quelques heures.", art: { kind: "glasses", colors: ["blanc", "rose"] } },
      { title: "Bulles et moelleux", text: "Les bulles sont le gaz de la fermentation, gardé dans la bouteille. Le moelleux garde une partie du sucre du raisin.", art: { kind: "glasses", colors: ["bulles", "moelleux"] } },
    ],
  },
  {
    title: "Le cépage",
    line: "La variété de raisin, le premier indice du goût",
    steps: [
      { title: "Une variété de raisin", text: "Il y a des pommes golden et des pommes granny. Pour le raisin, on parle de cépages.", art: { kind: "bunch" } },
      {
        title: "Quatre rouges à connaître", text: "Avec eux, tu comprends déjà beaucoup de bouteilles.",
        art: { kind: "rows", rows: [["Merlot", "Rond, sur la prune", "rouge"], ["Cabernet sauvignon", "Solide, sur le cassis", "rouge"], ["Pinot noir", "Fin, sur la cerise", "rouge"], ["Syrah", "Épicée, sur le poivre et la violette", "rouge"]] },
      },
      {
        title: "Quatre blancs à connaître", text: "Du plus rond au plus vif, il y en a pour chaque plat.",
        art: { kind: "rows", rows: [["Chardonnay", "Rond ou tendu, selon le lieu", "blanc"], ["Sauvignon", "Vif, sur les agrumes", "blanc"], ["Riesling", "Droit, sur le citron", "blanc"], ["Chenin", "Du sec au doux, sur le coing", "blanc"]] },
      },
      { title: "Seul, ou à plusieurs", text: "En Bourgogne, le pinot noir est presque toujours seul. À Bordeaux, on mélange : c'est un assemblage, comme ici.", art: { kind: "blend", parts: [["Merlot", 60], ["Cabernet sauvignon", 30], ["Cabernet franc", 10]] } },
    ],
  },
  {
    title: "Le goût",
    line: "Quatre repères pour décrire n'importe quel vin",
    steps: [
      { title: "Léger ou puissant", text: "C'est le poids du vin en bouche. Pense au lait écrémé et au lait entier.", art: { kind: "taste", axis: "body", from: { name: "Beaujolais", region: "Beaujolais", color: "rouge" }, to: { name: "Madiran", region: "Sud-Ouest", color: "rouge" } } },
      { title: "Sec ou doux", text: "Sec veut dire sans goût sucré. La plupart des vins le sont, même très fruités.", art: { kind: "taste", axis: "sweet", from: { name: "Muscadet", region: "Loire", color: "blanc" }, to: { name: "Sauternes", region: "Bordeaux", color: "moelleux" } } },
      { title: "Souple ou vif", text: "C'est l'acidité : un vin vif fait saliver, comme un citron. C'est elle qui rafraîchit.", art: { kind: "taste", axis: "fresh", from: { name: "Condrieu", region: "Rhône", color: "blanc" }, to: { name: "Muscadet", region: "Loire", color: "blanc" } } },
      { title: "Les tanins", text: "Surtout dans les rouges. Ils assèchent un peu la bouche, comme un thé trop infusé, et s'adoucissent avec l'âge.", art: { kind: "taste", axis: "tannin", from: { name: "Beaujolais", region: "Beaujolais", color: "rouge" }, to: { name: "Pauillac", region: "Bordeaux", color: "rouge" } } },
    ],
  },
  {
    title: "Lire une étiquette",
    line: "Quatre infos suffisent pour choisir",
    steps: [
      { title: "Qui l'a fait", text: "Le domaine, le château ou la maison. Un bon producteur est souvent le meilleur indice.", art: { kind: "label", part: "domaine" } },
      { title: "D'où il vient", text: "L'appellation est un nom de lieu protégé, avec ses règles. Elle annonce le style, et souvent les cépages.", art: { kind: "label", part: "appellation" } },
      { title: "L'année de la récolte", text: "C'est le millésime. Il dit si le vin est jeune, prêt, ou s'il faut se dépêcher.", art: { kind: "label", part: "annee" } },
      { title: "Qui l'a mis en bouteille", text: "« Au domaine » ou « au château » : celui qui a fait le vin l'a aussi mis en bouteille.", art: { kind: "label", part: "mise" } },
    ],
  },
  {
    title: "Servir",
    line: "Le bon geste, sans se compliquer la vie",
    steps: [
      { title: "La bonne température", text: "Trop chaud, un rouge paraît lourd. Vingt minutes au frigo lui font souvent du bien.", art: { kind: "temp" } },
      { title: "Laisser respirer", text: "Un rouge jeune et puissant s'assouplit en carafe. Un vieux vin est fragile : ouvre-le au dernier moment.", art: { kind: "carafe" } },
      {
        title: "Avec quel plat", text: "L'idée simple : un vin léger avec un plat léger, un vin puissant avec un plat riche.",
        art: { kind: "rows", rows: [["Viande rouge", "Un rouge puissant", "rouge"], ["Huîtres et poisson", "Un blanc vif", "blanc"], ["Grillades et salades", "Un rosé sec", "rose"], ["Fromage bleu", "Un moelleux", "moelleux"]] },
      },
      { title: "Bien le garder", text: "Couché, au frais, dans le noir. Le bouchon reste humide, et l'air n'entre pas.", art: { kind: "lying" } },
    ],
  },
]
