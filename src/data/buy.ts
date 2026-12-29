import type { Color } from "@/lib/wine"

export type Budget = "petit" | "moyen" | "grand"
export const BUDGETS: { id: Budget; label: string; line: string }[] = [
  { id: "petit", label: "Moins de 12 €", line: "Pour tous les jours" },
  { id: "moyen", label: "12 à 25 €", line: "Pour recevoir" },
  { id: "grand", label: "Plus de 25 €", line: "Pour une occasion, ou pour la cave" },
]

export type Idea = { name: string; color: Color; budget: Budget; why: string }

// « Appellation | conseil ». Budgets habituels en France, chez un caviste : un ordre de grandeur, pas une cote.
const RAW: Record<Color, Record<Budget, string>> = {
  rouge: {
    petit: `Côtes du Rhône | Rond et épicé, il va avec presque tout. Prends un domaine plutôt qu'une marque.
Beaujolais-Villages | Du fruit et peu de tanins. Sers-le un peu frais.
Corbières | Le soleil du Languedoc sans se ruiner.
Blaye Côtes de Bordeaux | Le goût du bordeaux au prix des petites appellations.
Bergerac | Voisin de Bordeaux, mêmes raisins, prix plus doux.`,
    moyen: `Morgon | Un beaujolais sérieux, capable d'attendre quelques années.
Chinon | Framboise et fraîcheur, parfait avec un porc rôti.
Crozes-Hermitage | La syrah du nord du Rhône sans payer l'Hermitage.
Pic Saint-Loup | Le Languedoc en finesse, entre garrigue et fruits noirs.
Cahors | Pour une viande qui a du goût.
Lalande-de-Pomerol | Le voisin de Pomerol, beaucoup plus abordable.`,
    grand: `Gigondas | Puissant et chaleureux, à garder cinq ans.
Pauillac | Vise un second vin ou un cru bourgeois : l'esprit des grands, sans leur prix.
Gevrey-Chambertin | La Bourgogne de garde. Demande au caviste un domaine de confiance.
Châteauneuf-du-Pape | Une valeur sûre pour un grand repas.
Bandol | Dix ans de cave ne lui font pas peur.
Côte-Rôtie | Violette et poivre, l'un des plus beaux rouges de France.`,
  },
  blanc: {
    petit: `Muscadet Sèvre et Maine | Cherche « sur lie » : plus de goût, même prix.
Picpoul de Pinet | Vif et salin, le compagnon des huîtres.
Côtes de Gascogne | Très fruité, pour l'apéritif.
Touraine | Le sauvignon de Loire sans payer Sancerre.
Entre-deux-Mers | Simple, frais et citronné.`,
    moyen: `Alsace Riesling | Droit et sec, un des meilleurs rapports qualité-prix en blanc.
Mâcon-Villages | Le chardonnay de Bourgogne qui reste abordable.
Vouvray | Regarde l'étiquette : « sec », « demi-sec » ou « moelleux ».
Chignin-Bergeron | La Savoie en version riche et parfumée.
Jurançon Sec | Ananas et agrumes, très original.
Côtes du Jura | Pour découvrir un goût à part, avec du comté.`,
    grand: `Chablis Premier Cru | Tendu et profond, magnifique après cinq ans.
Saint-Aubin | Le voisin de Puligny, à prix encore raisonnable.
Pessac-Léognan | Le grand blanc de Bordeaux, trop oublié.
Condrieu | Abricot et violette. À boire dans les cinq ans.
Meursault | Noisette et beurre frais, pour un homard.`,
  },
  rose: {
    petit: `Coteaux d'Aix-en-Provence | Pâle et sec. Prends toujours la dernière année.
Cabernet d'Anjou | Tendre, un peu sucré, sur la fraise.
Costières de Nîmes | Plus de fruit et de couleur, pour les grillades.`,
    moyen: `Côtes de Provence | Le classique de l'été.
Tavel | Un rosé de repas, qui tient tête à une paella.
Patrimonio | La Corse, sur les herbes du maquis.`,
    grand: `Bandol | Le seul rosé que l'on peut oublier trois ans en cave.
Rosé des Riceys | Rare et étonnant, né en Champagne.`,
  },
  bulles: {
    petit: `Crémant d'Alsace | Même méthode que le champagne, pour une fraction du prix.
Crémant de Loire | Souple et fruité, une valeur sûre.
Clairette de Die | Douce et peu alcoolisée, pour le dessert.
Blanquette de Limoux | Pomme verte et fraîcheur, à petit prix.`,
    moyen: `Crémant de Bourgogne | Chardonnay et pinot noir, comme en Champagne.
Crémant du Jura | Discret, fin, souvent excellent.
Vouvray | Des bulles de chenin, idéales à l'apéritif.`,
    grand: `Champagne | Cherche « RM » en tout petit sur l'étiquette : le vigneron fait son propre champagne.`,
  },
  moelleux: {
    petit: `Monbazillac | L'esprit du sauternes à petit prix.
Muscat de Rivesaltes | Raisin frais et menthe, avec une tarte au citron.`,
    moyen: `Jurançon | Doux et vif à la fois, jamais lourd.
Coteaux du Layon | Coing et miel. Se garde vingt ans.
Banyuls | Le vin du chocolat noir.
Maury | Figue et cacao, au coin du feu.`,
    grand: `Sauternes | Une demi-bouteille suffit pour quatre, et coûte moitié moins.
Quarts de Chaume | Le grand liquoreux de la Loire.`,
  },
}

export const IDEAS: Idea[] = Object.entries(RAW).flatMap(([color, by]) =>
  Object.entries(by).flatMap(([budget, text]) =>
    text.split("\n").map((l): Idea => {
      const [name, why] = l.split(" | ")
      return { name: name.trim(), color: color as Color, budget: budget as Budget, why }
    }),
  ),
)

export const TIPS: [title: string, text: string][] = [
  ["Achète au domaine ou chez un caviste", "Dis-lui ton plat et ton budget : c'est son métier, et c'est gratuit."],
  ["Regarde qui met en bouteille", "« Mis en bouteille au domaine » : celui qui cultive la vigne signe le vin."],
  ["Prends-en trois", "Une maintenant, une dans deux ans, une plus tard : tu goûtes le temps qui passe."],
  ["Une médaille ne dit pas tout", "Il existe beaucoup de concours. Une appellation et un bon domaine rassurent davantage."],
]
