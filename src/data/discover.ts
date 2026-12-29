import type { Color } from "@/lib/wine"
import raw from "./map.json"

type Label = [x: number, y: number, anchor: "start" | "middle" | "end"]
export type Zone = { name: string; colors: Color[]; also?: Color; d: string; label?: Label; link?: number[] }
export type MapRegion = { view: number[]; size: number; label: Label; zones: Zone[]; cities: { name: string; at: number[]; label?: Label }[] }
/** `also` : deuxième couleur importante d'une zone. Produite par art/map.py. */
export const MAP = raw as unknown as { view: number[]; land: string; rivers: string[]; regions: Record<string, MapRegion> }

/** Couleurs de la carte et de sa légende. */
export const TINT: Record<Color, string> = { rouge: "#d2304a", blanc: "#cfd46a", rose: "#ff9fb0", bulles: "#f6f1e0", moelleux: "#f0981c" }

export type Star = { name: string; color: Color; line: string }

// Vins emblématiques : « Appellation:couleur | en une phrase ».
const RAW: Record<string, { about: string; stars: string[] }> = {
  Alsace: {
    about: "Les Vosges arrêtent la pluie : c'est l'un des vignobles les plus secs de France. Ici, on choisit d'abord un cépage, écrit en grand sur l'étiquette.",
    stars: [
      "Alsace Riesling:blanc | Droit, sec et citronné, il gagne en profondeur avec les années.",
      "Alsace Gewurztraminer:blanc | Le plus parfumé : rose, litchi et épices.",
      "Alsace Pinot Gris:blanc | Rond et légèrement fumé, à l'aise avec une viande blanche.",
      "Alsace Grand Cru:blanc | 51 terroirs classés, pour les blancs les plus complexes de la région.",
      "Crémant d'Alsace:bulles | Des bulles fines, élaborées comme en Champagne.",
      "Alsace Pinot Noir:rouge | Le rouge de la région, léger et fruité, parfois plus ambitieux.",
    ],
  },
  Beaujolais: {
    about: "Un seul cépage rouge, le gamay, et dix crus au caractère bien à eux. Bien plus que le vin nouveau de novembre.",
    stars: [
      "Morgon:rouge | Charnu et solide, l'un des crus qui vieillissent le mieux.",
      "Moulin-à-Vent:rouge | Le plus puissant des dix crus, proche d'un bourgogne avec l'âge.",
      "Fleurie:rouge | Tout en finesse, sur les fleurs et les fruits rouges.",
      "Brouilly:rouge | Le plus vaste des crus, souple et gourmand.",
      "Saint-Amour:rouge | Le cru le plus au nord, tendre et épicé.",
      "Beaujolais-Villages:rouge | Le bon vin de tous les jours, à servir un peu frais.",
    ],
  },
  Bordeaux: {
    about: "Deux rives, deux styles : le cabernet sauvignon domine à gauche de la Gironde, le merlot à droite. Les vins sont presque toujours des assemblages.",
    stars: [
      "Pauillac:rouge | Puissant et droit, patrie de Latour, Lafite et Mouton Rothschild.",
      "Margaux:rouge | Le plus parfumé et le plus délicat du Médoc.",
      "Saint-Émilion Grand Cru:rouge | Merlot velouté autour d'un village médiéval.",
      "Pomerol:rouge | Tout petit vignoble, vins profonds et soyeux.",
      "Pessac-Léognan:rouge | Aux portes de Bordeaux, des rouges fumés et de grands blancs secs.",
      "Sauternes:moelleux | Un champignon noble concentre le raisin : miel et abricot confit.",
      "Entre-deux-Mers:blanc | Blanc sec et vif, parfait avec des huîtres.",
    ],
  },
  Bourgogne: {
    about: "Pinot noir pour les rouges, chardonnay pour les blancs. Tout se joue sur la parcelle : quelques mètres peuvent changer le vin, et son prix.",
    stars: [
      "Chablis:blanc | Chardonnay tendu et minéral, né sur un sol plein de fossiles marins.",
      "Gevrey-Chambertin:rouge | Rouge charpenté de la Côte de Nuits, fait pour attendre.",
      "Vosne-Romanée:rouge | Le village de la Romanée-Conti, tout en soie et en épices.",
      "Pommard:rouge | Le plus solide des rouges de Beaune.",
      "Meursault:blanc | Ample, sur la noisette et le beurre frais.",
      "Puligny-Montrachet:blanc | L'équilibre entre richesse et tension.",
      "Pouilly-Fuissé:blanc | Le grand blanc du Mâconnais, mûr et généreux.",
    ],
  },
  Champagne: {
    about: "Un vignoble de craie au climat frais. Le vin fermente une seconde fois en bouteille, et c'est là que naissent les bulles.",
    stars: [
      "Champagne:bulles | De brut nature, sans sucre ajouté, à demi-sec, plus doux.",
      "Champagne:rose | Souvent coloré par une touche de vin rouge, sur les fruits rouges.",
      "Coteaux Champenois:rouge | Le vin sans bulles de la région, rare et délicat.",
      "Rosé des Riceys:rose | Un rosé de pinot noir de caractère, produit autour d'un seul village.",
    ],
  },
  Corse: {
    about: "Entre mer et montagne, l'île cultive ses propres cépages. Les vins sentent le maquis et gardent une belle fraîcheur.",
    stars: [
      "Patrimonio:rouge | Le rouge de garde de l'île, à base de niellucciu.",
      "Ajaccio:rouge | Plus fin et poivré, grâce au sciaccarellu.",
      "Corse Figari:rouge | Un vignoble du grand sud, battu par le vent.",
      "Corse Calvi:rose | Un rosé sec et frais de Balagne.",
      "Muscat du Cap Corse:moelleux | Doux et parfumé, à servir bien frais.",
    ],
  },
  Jura: {
    about: "Un petit vignoble au goût unique. Certains blancs mûrissent sous un voile de levures et prennent des arômes de noix.",
    stars: [
      "Château-Chalon:blanc | Le plus célèbre des vins jaunes, plus de six ans d'élevage.",
      "Arbois:rouge | Rouges clairs de poulsard, plus corsés avec le trousseau.",
      "L'Étoile:blanc | Blancs fins et minéraux d'un tout petit village.",
      "Côtes du Jura:blanc | Chardonnay et savagnin, frais ou au goût de noix.",
      "Crémant du Jura:bulles | Des bulles vives, souvent d'un très bon rapport qualité-prix.",
      "Macvin du Jura:moelleux | Jus de raisin et marc du Jura, pour l'apéritif.",
    ],
  },
  Languedoc: {
    about: "Un vignoble immense, entre garrigue et Méditerranée. On y trouve beaucoup de bons vins à prix doux, et des crus de plus en plus ambitieux.",
    stars: [
      "Pic Saint-Loup:rouge | Syrah fraîche et épicée, au pied du pic.",
      "Terrasses du Larzac:rouge | Des nuits fraîches, des rouges profonds et équilibrés.",
      "La Clape:blanc | Un massif face à la mer, des blancs salins.",
      "Picpoul de Pinet:blanc | Le blanc vif des huîtres de l'étang de Thau.",
      "Faugères:rouge | Rouges de schiste, souples et parfumés.",
      "Corbières:rouge | Généreux et solide, sur les herbes de garrigue.",
      "Blanquette de Limoux:bulles | Des bulles de mauzac, au goût de pomme.",
    ],
  },
  Loire: {
    about: "Le fleuve relie des vignobles très différents, de l'océan au centre de la France. Leur point commun : la fraîcheur.",
    stars: [
      "Muscadet Sèvre et Maine:blanc | Sec et salin, le compagnon des fruits de mer.",
      "Savennières:blanc | Chenin sec et profond, fait pour attendre.",
      "Coteaux du Layon:moelleux | Chenin doux, sur le coing et le miel.",
      "Saumur-Champigny:rouge | Cabernet franc souple et fruité.",
      "Chinon:rouge | Framboise et violette, léger ou de garde selon le sol.",
      "Vouvray:blanc | Un seul cépage, le chenin, du sec au moelleux, et même en bulles.",
      "Sancerre:blanc | Le sauvignon le plus connu, vif et précis.",
    ],
  },
  Provence: {
    about: "Le premier vignoble de rosé de France. Mais le mistral et le soleil donnent aussi des rouges de garde et de jolis blancs.",
    stars: [
      "Côtes de Provence:rose | Pâle, sec et frais, le rosé de l'été.",
      "Bandol:rouge | Mourvèdre puissant, à oublier quelques années en cave.",
      "Bandol:rose | Un rosé de table, plus riche et épicé.",
      "Cassis:blanc | Le blanc des calanques, pour la bouillabaisse.",
      "Les Baux-de-Provence:rouge | Rouges ensoleillés, au pied des Alpilles.",
      "Palette:rouge | Un minuscule vignoble près d'Aix, aux vins de longue garde.",
    ],
  },
  Rhône: {
    about: "Au nord, des pentes raides et la syrah seule en rouge. Au sud, des plaines chaudes et des assemblages autour du grenache.",
    stars: [
      "Côte-Rôtie:rouge | Syrah raffinée, sur la violette et le poivre.",
      "Hermitage:rouge | Une colline mythique, des vins pour vingt ans.",
      "Condrieu:blanc | Le viognier à son sommet : abricot et fleurs.",
      "Saint-Joseph:rouge | Une belle entrée dans les syrahs du nord.",
      "Châteauneuf-du-Pape:rouge | Riche et chaleureux, né sur les galets.",
      "Gigondas:rouge | Rouge de caractère, au pied des Dentelles de Montmirail.",
      "Tavel:rose | Un rosé coloré et charpenté, pour la table.",
    ],
  },
  Roussillon: {
    about: "Le pays catalan, sec et venté, avec beaucoup de vieilles vignes. C'est la terre des vins doux naturels.",
    stars: [
      "Collioure:rouge | Des terrasses de schiste qui plongent dans la mer.",
      "Banyuls:moelleux | Rouge doux sur le cacao, l'ami du chocolat.",
      "Maury:moelleux | Grenache doux, entre fruits noirs et épices.",
      "Muscat de Rivesaltes:moelleux | Raisin frais et citron, à servir bien frais.",
      "Côtes du Roussillon Villages:rouge | Des rouges denses et ensoleillés.",
    ],
  },
  Savoie: {
    about: "Des vignes éparpillées au pied des Alpes. Des blancs légers, et des cépages que l'on croise rarement ailleurs.",
    stars: [
      "Apremont:blanc | Léger et cristallin, évident avec une fondue.",
      "Chignin-Bergeron:blanc | Roussanne mûre, sur l'abricot.",
      "Roussette de Savoie:blanc | Altesse élégante, qui sait vieillir.",
      "Arbin:rouge | Mondeuse poivrée, le rouge de caractère.",
      "Bugey-Cerdon:bulles | Bulles rosées, douces et peu alcoolisées.",
    ],
  },
  "Sud-Ouest": {
    about: "Une mosaïque de petits vignobles, du Périgord au Pays basque. Chacun a gardé ses cépages et son accent.",
    stars: [
      "Cahors:rouge | Le malbec d'origine, sombre et structuré.",
      "Madiran:rouge | Tannat puissant, pour le canard et la patience.",
      "Jurançon:moelleux | Doux mais vif, au pied des Pyrénées.",
      "Monbazillac:moelleux | Un liquoreux généreux, à prix raisonnable.",
      "Bergerac:rouge | Le voisin de Bordeaux, avec les mêmes cépages.",
      "Gaillac:rouge | L'un des plus vieux vignobles de France.",
      "Irouléguy:rouge | Des vignes en terrasses, au cœur du Pays basque.",
    ],
  },
}

export const DISCOVER: Record<string, { about: string; stars: Star[] }> = Object.fromEntries(
  Object.entries(RAW).map(([region, { about, stars }]) => [
    region,
    {
      about,
      stars: stars.map((s) => {
        const [id, line] = s.split(" | ")
        const [name, color] = id.split(":")
        return { name, color: color as Color, line }
      }),
    },
  ]),
)

export type Family = {
  about: string
  how: string
  temp: string
  dishes: string[]
  styles: { name: string; line: string; wines: string[] }[]
  regions: string[]
}

export const FAMILIES: Record<Color, Family> = {
  rouge: {
    about: "La peau des raisins noirs lui donne sa couleur et ses tanins, cette sensation qui accroche un peu la langue.",
    how: "Les raisins noirs macèrent avec leur peau, de quelques jours à plusieurs semaines.",
    temp: "14 à 18 °C",
    dishes: ["Viandes", "Gibier", "Plats mijotés", "Fromages affinés"],
    styles: [
      { name: "Léger et fruité", line: "Peu de tanins, à boire jeune et un peu frais.", wines: ["Beaujolais", "Touraine", "Alsace Pinot Noir"] },
      { name: "Élégant", line: "Fin et parfumé, il se bonifie quelques années.", wines: ["Volnay", "Chinon", "Fleurie"] },
      { name: "Puissant", line: "Des tanins marqués, souvent mieux après cinq ans et plus.", wines: ["Pauillac", "Madiran", "Bandol"] },
    ],
    regions: ["Bordeaux", "Bourgogne", "Rhône", "Beaujolais", "Languedoc"],
  },
  blanc: {
    about: "Pas de tanins : c'est l'acidité qui le porte. Il peut être vif comme un citron ou rond comme du beurre.",
    how: "Le raisin est pressé tout de suite, et seul le jus fermente.",
    temp: "8 à 13 °C",
    dishes: ["Poissons", "Fruits de mer", "Volaille", "Fromages de chèvre"],
    styles: [
      { name: "Vif et sec", line: "Frais, citronné, parfait à l'apéritif.", wines: ["Muscadet", "Picpoul de Pinet", "Entre-deux-Mers"] },
      { name: "Rond", line: "Ample, souvent passé en fût de chêne.", wines: ["Meursault", "Pouilly-Fuissé", "Pessac-Léognan"] },
      { name: "Aromatique", line: "Très parfumé : fleurs, litchi, abricot.", wines: ["Alsace Gewurztraminer", "Condrieu", "Alsace Muscat"] },
    ],
    regions: ["Bourgogne", "Loire", "Alsace", "Savoie", "Jura"],
  },
  rose: {
    about: "Un vin de raisins noirs, à peine coloré. La plupart se boivent dans les deux ans.",
    how: "La peau ne reste avec le jus que quelques heures. En France, on ne mélange pas rouge et blanc, sauf en Champagne.",
    temp: "8 à 12 °C",
    dishes: ["Grillades", "Salades", "Cuisine du soleil", "Tapas"],
    styles: [
      { name: "Pâle et léger", line: "Sec et frais, pour l'été.", wines: ["Côtes de Provence", "Coteaux d'Aix-en-Provence", "Corse Calvi"] },
      { name: "De table", line: "Plus coloré et plus riche, il tient tout un repas.", wines: ["Tavel", "Bandol", "Rosé des Riceys"] },
      { name: "Tendre", line: "Une pointe de sucre, sur la fraise.", wines: ["Cabernet d'Anjou", "Rosé d'Anjou"] },
    ],
    regions: ["Provence", "Corse", "Rhône", "Loire", "Languedoc"],
  },
  bulles: {
    about: "Le gaz de la fermentation reste prisonnier de la bouteille. Le mot « brut » indique un vin peu sucré.",
    how: "Le plus souvent, une seconde fermentation en bouteille crée les bulles, comme en Champagne.",
    temp: "6 à 10 °C",
    dishes: ["Apéritif", "Huîtres", "Gougères", "Volaille"],
    styles: [
      { name: "Champagne", line: "Fin et brioché, il peut vieillir.", wines: ["Champagne"] },
      { name: "Crémant", line: "La même méthode ailleurs en France, à prix plus doux.", wines: ["Crémant d'Alsace", "Crémant de Loire", "Crémant de Bourgogne"] },
      { name: "Doux et léger", line: "Peu d'alcool et du fruit, pour le dessert.", wines: ["Clairette de Die", "Bugey-Cerdon"] },
    ],
    regions: ["Champagne", "Alsace", "Loire", "Bourgogne", "Jura"],
  },
  moelleux: {
    about: "Il garde une partie du sucre naturel du raisin. Les meilleurs restent frais et vivent des dizaines d'années.",
    how: "On récolte tard des raisins très mûrs, ou l'on arrête la fermentation avec un peu d'alcool pour les vins doux naturels.",
    temp: "8 à 12 °C, jusqu'à 16 °C pour les vins doux rouges",
    dishes: ["Foie gras", "Fromages bleus", "Tartes aux fruits", "Chocolat, avec un vin doux rouge"],
    styles: [
      { name: "Moelleux", line: "Doux et vif à la fois.", wines: ["Coteaux du Layon", "Jurançon", "Vouvray"] },
      { name: "Liquoreux", line: "Très riche, sur l'abricot confit et le miel.", wines: ["Sauternes", "Monbazillac", "Quarts de Chaume"] },
      { name: "Vin doux naturel", line: "Enrichi d'un peu d'alcool, blanc ou rouge.", wines: ["Banyuls", "Maury", "Muscat de Rivesaltes"] },
    ],
    regions: ["Bordeaux", "Loire", "Roussillon", "Sud-Ouest", "Alsace"],
  },
}
