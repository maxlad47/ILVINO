import type { Color } from "@/lib/wine"
import { findAppellation } from "./appellations"

/** Le goût en quatre repères, de 1 à 5. */
export const TASTE = [
  { key: "body", from: "Léger", to: "Puissant" },
  { key: "sweet", from: "Sec", to: "Doux" },
  { key: "fresh", from: "Souple", to: "Vif" },
  { key: "tannin", from: "Lisse", to: "Tannique" },
] as const
export type TasteKey = (typeof TASTE)[number]["key"]
/** Les tanins ne sont notés que pour les rouges. */
export type Taste = Record<TasteKey, number | null>

/** Conseils pour un vin. `drink` : années de début et de fin d'apogée, comptées depuis le millésime. */
export type Guide = {
  drink: [number, number] | null
  /** Goût habituel ; inconnu sans appellation. */
  taste: Taste | null
  temp: string
  open: string
  aromas: string[]
  dishes: string[]
  grapes: string[]
  origin: string
}

type Style = Pick<Guide, "drink" | "temp" | "open"> & { aromas: string; dishes: string; taste: string }

// Repères généraux par style, pour un millésime moyen. `taste` : corps, sucre, fraîcheur, tanins (0 : sans objet).
// Un domaine précis peut s'en écarter.
const STYLES = {
  // Rouges
  fruit: { drink: [1, 4], taste: "2142", temp: "14 à 16 °C", open: "Au moment de servir", aromas: "Cerise, Framboise, Violette", dishes: "Charcuterie, Volaille rôtie, Pizza" },
  cru: { drink: [2, 8], taste: "3143", temp: "14 à 16 °C", open: "30 min avant", aromas: "Cerise noire, Pivoine, Épices douces", dishes: "Volaille rôtie, Coq au vin, Charcuterie fine" },
  loire: { drink: [2, 8], taste: "3143", temp: "15 à 17 °C", open: "30 min avant", aromas: "Framboise, Poivron rouge, Violette", dishes: "Porc rôti, Rillettes, Chèvre" },
  pinot: { drink: [2, 7], taste: "2142", temp: "14 à 16 °C", open: "Au moment de servir", aromas: "Cerise, Framboise, Sous-bois", dishes: "Volaille, Œufs en meurette, Champignons" },
  bourgogne: { drink: [4, 12], taste: "3143", temp: "15 à 17 °C", open: "30 min avant, sans carafe", aromas: "Cerise, Rose, Sous-bois", dishes: "Bœuf bourguignon, Canard, Époisses" },
  grandBourgogne: { drink: [8, 25], taste: "4143", temp: "16 à 17 °C", open: "1 h avant, sans carafe", aromas: "Griotte, Rose, Truffe", dishes: "Gibier à plumes, Filet de bœuf, Volaille truffée" },
  bordeaux: { drink: [2, 7], taste: "3133", temp: "16 à 18 °C", open: "30 min avant", aromas: "Cassis, Prune, Réglisse", dishes: "Entrecôte, Burger maison, Comté" },
  medoc: { drink: [5, 14], taste: "4134", temp: "16 à 18 °C", open: "1 h avant, en carafe", aromas: "Cassis, Cèdre, Tabac", dishes: "Agneau rôti, Entrecôte, Saint-nectaire" },
  grandMedoc: { drink: [8, 25], taste: "5134", temp: "17 à 18 °C", open: "2 h avant, en carafe", aromas: "Cassis, Cèdre, Graphite", dishes: "Gigot d'agneau, Côte de bœuf, Pigeon" },
  riveDroite: { drink: [4, 12], taste: "4133", temp: "16 à 18 °C", open: "1 h avant, en carafe", aromas: "Prune, Violette, Cacao", dishes: "Magret de canard, Bœuf braisé, Champignons" },
  grandRiveDroite: { drink: [6, 20], taste: "4134", temp: "17 à 18 °C", open: "1 h 30 avant, en carafe", aromas: "Prune, Truffe, Cacao", dishes: "Filet de bœuf, Canard, Truffe" },
  sud: { drink: [2, 6], taste: "4123", temp: "15 à 17 °C", open: "30 min avant", aromas: "Mûre, Garrigue, Poivre", dishes: "Grillades, Ratatouille, Merguez" },
  grandSud: { drink: [3, 10], taste: "4123", temp: "16 à 18 °C", open: "1 h avant, en carafe", aromas: "Mûre, Garrigue, Olive noire", dishes: "Agneau grillé, Daube, Tajine" },
  syrah: { drink: [3, 9], taste: "4133", temp: "15 à 17 °C", open: "1 h avant, en carafe", aromas: "Violette, Poivre, Olive noire", dishes: "Agneau, Canard, Saucisson" },
  grandeSyrah: { drink: [8, 22], taste: "5134", temp: "16 à 18 °C", open: "2 h avant, en carafe", aromas: "Violette, Poivre, Fumé", dishes: "Gibier, Côte de bœuf, Agneau" },
  chateauneuf: { drink: [5, 16], taste: "5123", temp: "16 à 17 °C", open: "1 h avant, en carafe", aromas: "Fruits confits, Garrigue, Réglisse", dishes: "Daube, Gibier, Agneau de sept heures" },
  tannique: { drink: [5, 15], taste: "5135", temp: "16 à 18 °C", open: "2 h avant, en carafe", aromas: "Mûre, Réglisse, Cacao", dishes: "Cassoulet, Confit de canard, Côte de bœuf" },
  jura: { drink: [2, 8], taste: "2142", temp: "13 à 15 °C", open: "30 min avant", aromas: "Fraise, Griotte, Épices", dishes: "Charcuterie, Volaille, Morbier" },
  // Blancs
  vif: { drink: [1, 3], taste: "1150", temp: "8 à 10 °C", open: "Au moment de servir", aromas: "Citron, Pomme verte, Fleurs blanches", dishes: "Huîtres, Poisson grillé, Chèvre frais" },
  sauvignon: { drink: [1, 5], taste: "2150", temp: "9 à 11 °C", open: "Au moment de servir", aromas: "Agrumes, Buis, Pierre à fusil", dishes: "Crottin de chèvre, Poisson, Asperges" },
  chenin: { drink: [3, 12], taste: "3150", temp: "10 à 12 °C", open: "30 min avant", aromas: "Coing, Tilleul, Miel", dishes: "Poisson en sauce, Volaille à la crème, Chèvre" },
  chablis: { drink: [2, 7], taste: "2150", temp: "10 à 12 °C", open: "Au moment de servir", aromas: "Citron, Craie, Fleurs blanches", dishes: "Huîtres, Fruits de mer, Poisson poché" },
  grandChablis: { drink: [5, 15], taste: "3150", temp: "11 à 13 °C", open: "30 min avant", aromas: "Citron confit, Iode, Miel", dishes: "Homard, Turbot, Ris de veau" },
  chardonnay: { drink: [1, 5], taste: "3130", temp: "10 à 12 °C", open: "Au moment de servir", aromas: "Pomme, Amande, Beurre frais", dishes: "Poisson, Volaille à la crème, Comté jeune" },
  meursault: { drink: [3, 10], taste: "4130", temp: "12 à 13 °C", open: "30 min avant", aromas: "Noisette, Beurre, Agrumes mûrs", dishes: "Homard, Volaille à la crème, Comté" },
  montrachet: { drink: [7, 20], taste: "5140", temp: "12 à 14 °C", open: "1 h avant", aromas: "Miel, Noisette, Fleurs blanches", dishes: "Homard, Turbot, Poularde aux morilles" },
  graves: { drink: [3, 12], taste: "3130", temp: "11 à 13 °C", open: "30 min avant", aromas: "Pamplemousse, Acacia, Fumé", dishes: "Bar, Saint-jacques, Volaille" },
  riesling: { drink: [2, 9], taste: "2150", temp: "9 à 11 °C", open: "Au moment de servir", aromas: "Citron, Pêche blanche, Minéral", dishes: "Choucroute, Truite, Sushis" },
  aromatique: { drink: [2, 8], taste: "4220", temp: "9 à 11 °C", open: "Au moment de servir", aromas: "Litchi, Rose, Épices", dishes: "Cuisine thaïe, Munster, Foie gras" },
  grandAlsace: { drink: [5, 15], taste: "4140", temp: "10 à 12 °C", open: "30 min avant", aromas: "Agrumes mûrs, Miel, Minéral", dishes: "Homard, Poisson noble, Volaille" },
  rhoneBlanc: { drink: [1, 6], taste: "3120", temp: "11 à 13 °C", open: "Au moment de servir", aromas: "Pêche, Fleurs blanches, Amande", dishes: "Poisson, Volaille, Picodon" },
  viognier: { drink: [1, 5], taste: "4120", temp: "11 à 13 °C", open: "Au moment de servir", aromas: "Abricot, Violette, Pêche", dishes: "Saint-jacques, Curry doux, Picodon" },
  sudBlanc: { drink: [1, 4], taste: "3130", temp: "10 à 12 °C", open: "Au moment de servir", aromas: "Pêche, Fenouil, Fleurs blanches", dishes: "Poisson grillé, Bouillabaisse, Chèvre" },
  juraBlanc: { drink: [3, 12], taste: "4140", temp: "12 à 14 °C", open: "30 min avant", aromas: "Noix, Pomme mûre, Épices", dishes: "Comté, Volaille aux morilles, Fondue" },
  jaune: { drink: [10, 50], taste: "5140", temp: "14 à 16 °C", open: "2 h avant", aromas: "Noix, Curry, Fruits secs", dishes: "Volaille au vin jaune, Vieux comté, Curry" },
  // Rosés, bulles, moelleux
  rose: { drink: [0, 2], taste: "2130", temp: "8 à 10 °C", open: "Au moment de servir", aromas: "Pêche, Fraise, Agrumes", dishes: "Salade niçoise, Grillades, Tapas" },
  roseTable: { drink: [1, 5], taste: "3130", temp: "10 à 12 °C", open: "Au moment de servir", aromas: "Fruits rouges, Épices, Orange", dishes: "Bouillabaisse, Agneau grillé, Paella" },
  cremant: { drink: [1, 4], taste: "2140", temp: "7 à 9 °C", open: "Au moment de servir", aromas: "Pomme, Brioche, Fleurs blanches", dishes: "Apéritif, Fruits de mer, Gougères" },
  champagne: { drink: [5, 15], taste: "3150", temp: "8 à 10 °C", open: "Au moment de servir", aromas: "Brioche, Agrumes, Amande", dishes: "Apéritif, Huîtres, Volaille" },
  bullesDouces: { drink: [0, 2], taste: "1340", temp: "6 à 8 °C", open: "Au moment de servir", aromas: "Raisin frais, Rose, Pêche", dishes: "Tarte aux fruits, Fraises, Brioche" },
  liquoreux: { drink: [5, 20], taste: "4430", temp: "8 à 10 °C", open: "30 min avant", aromas: "Abricot confit, Miel, Safran", dishes: "Foie gras, Roquefort, Tarte aux abricots" },
  sauternes: { drink: [8, 35], taste: "5530", temp: "9 à 11 °C", open: "1 h avant", aromas: "Abricot confit, Miel, Safran", dishes: "Foie gras, Roquefort, Poulet rôti" },
  moelleuxLoire: { drink: [5, 25], taste: "4450", temp: "8 à 10 °C", open: "30 min avant", aromas: "Coing, Miel, Tilleul", dishes: "Foie gras, Fourme d'Ambert, Tarte tatin" },
  muscat: { drink: [0, 3], taste: "3430", temp: "8 à 10 °C", open: "Au moment de servir", aromas: "Raisin frais, Citron, Menthe", dishes: "Melon, Tarte au citron, Roquefort" },
  vdn: { drink: [3, 25], taste: "5420", temp: "14 à 16 °C", open: "30 min avant", aromas: "Cacao, Figue, Fruits secs", dishes: "Fondant au chocolat, Bleu, Figues" },
} satisfies Record<string, Style>

type StyleId = keyof typeof STYLES

/** Style et cépages d'une région par couleur, puis exceptions « Nom, Nom: style | cépages ». */
type RegionGuide = { origin: string; base: Partial<Record<Color, string>>; except?: Partial<Record<Color, string[]>> }

const REGION: Record<string, RegionGuide> = {
  Alsace: {
    origin: "Au pied des Vosges, un climat sec et ensoleillé, avec des vins souvent nommés d'après leur cépage.",
    base: { rouge: "pinot | Pinot noir", blanc: "vif | Riesling, Pinot blanc, Sylvaner", rose: "rose | Pinot noir", bulles: "cremant | Pinot blanc, Pinot noir", moelleux: "liquoreux | Gewurztraminer, Pinot gris, Riesling" },
    except: {
      blanc: ["Alsace Riesling: riesling | Riesling", "Alsace Gewurztraminer: aromatique | Gewurztraminer", "Alsace Pinot Gris: aromatique | Pinot gris", "Alsace Muscat: vif | Muscat", "Alsace Pinot Blanc: vif | Pinot blanc, Auxerrois", "Alsace Sylvaner: vif | Sylvaner", "Alsace Grand Cru: grandAlsace | Riesling, Gewurztraminer, Pinot gris, Muscat"],
      moelleux: ["Alsace Riesling: liquoreux | Riesling", "Alsace Gewurztraminer: liquoreux | Gewurztraminer", "Alsace Pinot Gris: liquoreux | Pinot gris", "Alsace Muscat: liquoreux | Muscat"],
    },
  },
  Beaujolais: {
    origin: "Au nord de Lyon, des coteaux de granite où le gamay donne des rouges juteux.",
    base: { rouge: "fruit | Gamay", blanc: "chardonnay | Chardonnay", rose: "rose | Gamay" },
    except: { rouge: ["Brouilly, Chénas, Chiroubles, Côte de Brouilly, Fleurie, Juliénas, Morgon, Moulin-à-Vent, Régnié, Saint-Amour: cru | Gamay"] },
  },
  Bordeaux: {
    origin: "Autour de la Garonne et de la Dordogne, l'art de l'assemblage face à l'Atlantique.",
    base: { rouge: "bordeaux | Merlot, Cabernet sauvignon, Cabernet franc", blanc: "sauvignon | Sauvignon, Sémillon", rose: "rose | Merlot, Cabernet franc", bulles: "cremant | Sémillon, Cabernet franc", moelleux: "liquoreux | Sémillon, Sauvignon" },
    except: {
      rouge: [
        "Médoc, Haut-Médoc, Moulis-en-Médoc, Listrac-Médoc, Graves: medoc | Cabernet sauvignon, Merlot",
        "Saint-Estèphe, Pauillac, Saint-Julien, Margaux, Pessac-Léognan: grandMedoc | Cabernet sauvignon, Merlot",
        "Saint-Émilion, Montagne-Saint-Émilion, Lussac-Saint-Émilion, Puisseguin-Saint-Émilion, Saint-Georges-Saint-Émilion, Lalande-de-Pomerol, Fronsac, Canon-Fronsac: riveDroite | Merlot, Cabernet franc",
        "Saint-Émilion Grand Cru, Pomerol: grandRiveDroite | Merlot, Cabernet franc",
      ],
      blanc: ["Pessac-Léognan, Graves: graves | Sauvignon, Sémillon"],
      moelleux: ["Sauternes, Barsac: sauternes | Sémillon, Sauvignon, Muscadelle"],
    },
  },
  Bourgogne: {
    origin: "De Chablis à Mâcon, une mosaïque de parcelles, les climats, où un seul cépage change de visage à chaque colline.",
    base: { rouge: "bourgogne | Pinot noir", blanc: "chardonnay | Chardonnay", rose: "rose | Pinot noir", bulles: "cremant | Chardonnay, Pinot noir" },
    except: {
      rouge: [
        "Bourgogne, Bourgogne Hautes-Côtes de Nuits, Bourgogne Hautes-Côtes de Beaune, Irancy: pinot | Pinot noir",
        "Bourgogne Passe-tout-grains, Coteaux Bourguignons: fruit | Gamay, Pinot noir",
        "Mâcon: fruit | Gamay",
        "Chambertin, Chambertin-Clos de Bèze, Charmes-Chambertin, Clos de la Roche, Clos de Tart, Musigny, Bonnes-Mares, Clos de Vougeot, Échezeaux, Grands Échezeaux, Richebourg, Romanée-Conti, Romanée-Saint-Vivant, La Tâche, Corton: grandBourgogne | Pinot noir",
      ],
      blanc: [
        "Bourgogne Aligoté, Bouzeron: vif | Aligoté",
        "Saint-Bris: sauvignon | Sauvignon",
        "Petit Chablis: vif | Chardonnay",
        "Chablis: chablis | Chardonnay",
        "Chablis Premier Cru, Chablis Grand Cru: grandChablis | Chardonnay",
        "Meursault, Puligny-Montrachet, Chassagne-Montrachet, Saint-Aubin, Pouilly-Fuissé, Beaune, Savigny-lès-Beaune, Pernand-Vergelesses, Aloxe-Corton, Nuits-Saint-Georges, Vougeot, Morey-Saint-Denis: meursault | Chardonnay",
        "Montrachet, Bâtard-Montrachet, Chevalier-Montrachet, Corton-Charlemagne, Corton, Musigny: montrachet | Chardonnay",
      ],
    },
  },
  Champagne: {
    origin: "Le vignoble de craie le plus connu du monde, où les bulles naissent dans la bouteille.",
    base: { rouge: "pinot | Pinot noir", blanc: "chardonnay | Chardonnay", rose: "rose | Pinot noir", bulles: "champagne | Chardonnay, Pinot noir, Meunier" },
    except: { rose: ["Champagne: champagne | Pinot noir, Chardonnay, Meunier", "Rosé des Riceys: roseTable | Pinot noir"] },
  },
  Corse: {
    origin: "Une montagne dans la mer, avec des cépages que l'on ne trouve presque nulle part ailleurs.",
    base: { rouge: "grandSud | Niellucciu, Sciaccarellu", blanc: "sudBlanc | Vermentinu", rose: "rose | Sciaccarellu, Niellucciu", moelleux: "muscat | Muscat" },
  },
  Jura: {
    origin: "De petits coteaux entre Bourgogne et Suisse, patrie du vin jaune.",
    base: { rouge: "jura | Poulsard, Trousseau, Pinot noir", blanc: "juraBlanc | Chardonnay, Savagnin", rose: "roseTable | Poulsard", bulles: "cremant | Chardonnay", moelleux: "vdn | Savagnin, Chardonnay" },
    except: { blanc: ["Château-Chalon: jaune | Savagnin"] },
  },
  Languedoc: {
    origin: "De Nîmes à Carcassonne, des vignes entre garrigue et Méditerranée.",
    base: { rouge: "sud | Syrah, Grenache, Carignan", blanc: "sudBlanc | Grenache blanc, Roussanne, Bourboulenc", rose: "rose | Grenache, Cinsault, Syrah", bulles: "cremant | Mauzac, Chardonnay, Chenin", moelleux: "muscat | Muscat" },
    except: {
      rouge: ["Pic Saint-Loup, Terrasses du Larzac, La Clape, Faugères, Saint-Chinian, Minervois-La Livinière, Fitou, Corbières-Boutenac: grandSud | Syrah, Grenache, Mourvèdre, Carignan"],
      blanc: ["Picpoul de Pinet: vif | Piquepoul", "La Clape: sudBlanc | Bourboulenc", "Limoux: chardonnay | Chardonnay, Chenin, Mauzac"],
    },
  },
  Loire: {
    origin: "Le long du fleuve, de Nantes à Sancerre, des vins frais aux visages très différents.",
    base: { rouge: "loire | Cabernet franc", blanc: "chenin | Chenin", rose: "rose | Cabernet franc, Grolleau, Gamay", bulles: "cremant | Chenin, Chardonnay", moelleux: "moelleuxLoire | Chenin" },
    except: {
      rouge: ["Sancerre, Menetou-Salon, Reuilly, Coteaux du Giennois: pinot | Pinot noir", "Touraine, Cheverny, Saint-Pourçain, Côtes d'Auvergne, Côte Roannaise, Côtes du Forez, Valençay: fruit | Gamay, Pinot noir"],
      blanc: [
        "Muscadet, Muscadet Sèvre et Maine, Muscadet Côtes de Grandlieu: vif | Melon de Bourgogne",
        "Gros Plant du Pays Nantais: vif | Folle blanche",
        "Sancerre, Pouilly-Fumé, Menetou-Salon, Quincy, Reuilly, Touraine, Cheverny, Coteaux du Giennois, Valençay: sauvignon | Sauvignon",
        "Pouilly-sur-Loire: vif | Chasselas",
        "Cour-Cheverny: chenin | Romorantin",
        "Saint-Pourçain, Côtes d'Auvergne: chardonnay | Chardonnay",
      ],
    },
  },
  Provence: {
    origin: "Du mistral, du soleil et la mer : le pays du rosé, avec de grands rouges à Bandol.",
    base: { rouge: "grandSud | Grenache, Syrah, Mourvèdre", blanc: "sudBlanc | Rolle, Clairette, Ugni blanc", rose: "rose | Grenache, Cinsault, Syrah" },
    except: { rouge: ["Bandol: tannique | Mourvèdre, Grenache"], rose: ["Bandol: roseTable | Mourvèdre, Cinsault"] },
  },
  Rhône: {
    origin: "Au nord, la syrah sur des pentes raides ; au sud, le grenache sur les galets chauds.",
    base: { rouge: "sud | Grenache, Syrah, Mourvèdre", blanc: "rhoneBlanc | Grenache blanc, Roussanne, Viognier", rose: "rose | Grenache, Cinsault", bulles: "bullesDouces | Muscat, Clairette", moelleux: "muscat | Muscat" },
    except: {
      rouge: ["Saint-Joseph, Crozes-Hermitage: syrah | Syrah", "Côte-Rôtie, Hermitage, Cornas: grandeSyrah | Syrah", "Collines Rhodaniennes: fruit | Syrah", "Châteauneuf-du-Pape: chateauneuf | Grenache, Syrah, Mourvèdre", "Gigondas, Vacqueyras, Rasteau, Cairanne, Vinsobres, Beaumes-de-Venise, Lirac: grandSud | Grenache, Syrah, Mourvèdre"],
      blanc: ["Condrieu, Château-Grillet: viognier | Viognier", "Hermitage: montrachet | Marsanne, Roussanne", "Saint-Joseph, Crozes-Hermitage, Saint-Péray: rhoneBlanc | Marsanne, Roussanne", "Châteauneuf-du-Pape: graves | Grenache blanc, Clairette, Roussanne"],
      rose: ["Tavel: roseTable | Grenache, Cinsault"],
      bulles: ["Crémant de Die: cremant | Clairette", "Saint-Péray: cremant | Marsanne, Roussanne"],
    },
  },
  Roussillon: {
    origin: "Au pied des Pyrénées, de vieilles vignes de grenache et des vins doux naturels.",
    base: { rouge: "grandSud | Grenache, Carignan, Syrah", blanc: "sudBlanc | Grenache blanc, Grenache gris, Macabeu", rose: "rose | Grenache, Syrah", moelleux: "vdn | Grenache" },
    except: { moelleux: ["Muscat de Rivesaltes: muscat | Muscat"] },
  },
  Savoie: {
    origin: "Des vignes de montagne aux blancs légers et cristallins.",
    base: { rouge: "jura | Mondeuse, Gamay, Pinot noir", blanc: "vif | Jacquère, Altesse", rose: "rose | Gamay, Mondeuse", bulles: "cremant | Jacquère, Altesse" },
    except: { rouge: ["Arbin: syrah | Mondeuse"], blanc: ["Roussette de Savoie, Seyssel: sauvignon | Altesse", "Chignin-Bergeron: rhoneBlanc | Roussanne", "Apremont, Abymes: vif | Jacquère"], bulles: ["Bugey-Cerdon: bullesDouces | Gamay, Poulsard"] },
  },
  "Sud-Ouest": {
    origin: "De Bergerac au Pays basque, une foule de cépages locaux et de caractère.",
    base: { rouge: "sud | Merlot, Cabernet franc, Malbec", blanc: "vif | Sauvignon, Sémillon", rose: "rose | Cabernet franc, Merlot", bulles: "cremant | Mauzac", moelleux: "liquoreux | Sémillon, Sauvignon, Muscadelle" },
    except: {
      rouge: ["Cahors: tannique | Malbec", "Madiran: tannique | Tannat, Cabernet franc", "Saint-Mont, Tursan, Béarn, Irouléguy: grandSud | Tannat, Cabernet franc", "Pécharmant: medoc | Merlot, Cabernet franc, Malbec", "Fronton: sud | Négrette", "Marcillac: loire | Fer servadou", "Gaillac: sud | Duras, Fer servadou, Syrah"],
      blanc: ["Jurançon Sec, Béarn, Irouléguy, Pacherenc du Vic-Bilh, Saint-Mont: rhoneBlanc | Gros manseng, Petit manseng", "Côtes de Gascogne: vif | Colombard, Ugni blanc, Gros manseng", "Gaillac: vif | Mauzac, Len de l'el"],
      rose: ["Fronton: rose | Négrette"],
      moelleux: ["Jurançon, Pacherenc du Vic-Bilh: liquoreux | Petit manseng, Gros manseng", "Gaillac: liquoreux | Mauzac, Len de l'el"],
    },
  },
}

/** Principaux cépages d'une région, par couleur. */
export const regionGrapes = (region: string) =>
  Object.entries(REGION[region].base).map(([color, entry]) => [color as Color, list(entry.split(" | ")[1])] as const)

/** Sans appellation connue : le service seulement, l'apogée serait une invention. */
const PLAIN: Record<Color, StyleId> = { rouge: "sud", blanc: "chardonnay", rose: "rose", bulles: "cremant", moelleux: "liquoreux" }

const list = (s: string) => s.split(", ")

/** Noms cités dans les exceptions, pour vérifier qu'ils existent. */
export const exceptionNames = () =>
  Object.entries(REGION).flatMap(([region, r]) =>
    Object.entries(r.except ?? {}).flatMap(([color, lines]) =>
      lines.flatMap((l) => list(l.split(": ")[0]).map((name) => ({ name, region, color: color as Color }))),
    ),
  )

export function guideFor(wine: { appellation: string; region: string; color: Color }): Guide {
  const known = findAppellation(wine.appellation)
  const region = REGION[known?.region ?? wine.region]
  const line = known && region?.except?.[wine.color]?.find((l) => list(l.split(": ")[0]).includes(known.name))
  const entry = line ? line.split(": ")[1] : region?.base[wine.color]
  const [id, grapes] = entry ? entry.split(" | ") : [PLAIN[wine.color], ""]
  const style: Style = STYLES[id as StyleId]
  return {
    drink: entry && known ? style.drink : null,
    taste: entry && known ? (Object.fromEntries(TASTE.map((t, i) => [t.key, Number(style.taste[i]) || null])) as Taste) : null,
    temp: style.temp,
    open: style.open,
    aromas: list(style.aromas),
    dishes: list(style.dishes),
    grapes: grapes && known ? list(grapes) : [],
    origin: region?.origin ?? "",
  }
}
