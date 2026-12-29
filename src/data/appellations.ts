import type { Color } from "@/lib/wine"
import { MORE_FRANCE, WORLD } from "./more"

export type Appellation = { name: string; region: string; colors: Color[] }

const CODES: Record<string, Color> = {
  r: "rouge",
  b: "blanc",
  s: "rose",
  e: "bulles",
  m: "moelleux",
}

// Format « Nom:codes ». Le premier code est la couleur proposée par défaut.
// r rouge, b blanc, s rosé, e bulles, m moelleux
const RAW: Record<string, string> = {
  Alsace:
    "Alsace:brs, Alsace Riesling:bm, Alsace Gewurztraminer:bm, Alsace Pinot Gris:bm, Alsace Pinot Blanc:b, Alsace Sylvaner:b, Alsace Muscat:bm, Alsace Pinot Noir:rs, Alsace Grand Cru:bmr, Crémant d'Alsace:es",
  Beaujolais:
    "Beaujolais:rbs, Beaujolais-Villages:rbs, Brouilly:r, Chénas:r, Chiroubles:r, Côte de Brouilly:r, Fleurie:r, Juliénas:r, Morgon:r, Moulin-à-Vent:r, Régnié:r, Saint-Amour:r",
  Bordeaux:
    "Bordeaux:rbs, Bordeaux Supérieur:rm, Crémant de Bordeaux:es, Médoc:r, Haut-Médoc:r, Saint-Estèphe:r, Pauillac:r, Saint-Julien:r, Margaux:r, Moulis-en-Médoc:r, Listrac-Médoc:r, Pessac-Léognan:rb, Graves:rb, Graves Supérieures:m, Saint-Émilion:r, Saint-Émilion Grand Cru:r, Montagne-Saint-Émilion:r, Lussac-Saint-Émilion:r, Puisseguin-Saint-Émilion:r, Saint-Georges-Saint-Émilion:r, Pomerol:r, Lalande-de-Pomerol:r, Fronsac:r, Canon-Fronsac:r, Côtes de Bordeaux:rb, Blaye Côtes de Bordeaux:rb, Cadillac Côtes de Bordeaux:r, Castillon Côtes de Bordeaux:r, Francs Côtes de Bordeaux:rbm, Sainte-Foy Côtes de Bordeaux:rbm, Côtes de Bourg:rb, Entre-deux-Mers:br, Sauternes:m, Barsac:m, Cérons:m, Loupiac:m, Cadillac:m, Sainte-Croix-du-Mont:m",
  Bourgogne:
    "Bourgogne:rbs, Bourgogne Aligoté:b, Bourgogne Passe-tout-grains:rs, Bourgogne Hautes-Côtes de Nuits:rb, Bourgogne Hautes-Côtes de Beaune:rb, Coteaux Bourguignons:rbs, Crémant de Bourgogne:es, Petit Chablis:b, Chablis:b, Chablis Premier Cru:b, Chablis Grand Cru:b, Irancy:r, Saint-Bris:b, Marsannay:rbs, Fixin:rb, Gevrey-Chambertin:r, Chambertin:r, Chambertin-Clos de Bèze:r, Charmes-Chambertin:r, Morey-Saint-Denis:rb, Clos de la Roche:r, Clos de Tart:r, Chambolle-Musigny:r, Musigny:rb, Bonnes-Mares:r, Vougeot:rb, Clos de Vougeot:r, Vosne-Romanée:r, Échezeaux:r, Grands Échezeaux:r, Richebourg:r, Romanée-Conti:r, Romanée-Saint-Vivant:r, La Tâche:r, Nuits-Saint-Georges:rb, Côte de Nuits-Villages:rb, Ladoix:rb, Aloxe-Corton:rb, Corton:rb, Corton-Charlemagne:b, Pernand-Vergelesses:rb, Savigny-lès-Beaune:rb, Chorey-lès-Beaune:rb, Beaune:rb, Côte de Beaune:rb, Côte de Beaune-Villages:r, Pommard:r, Volnay:r, Monthélie:rb, Auxey-Duresses:rb, Saint-Romain:br, Meursault:br, Puligny-Montrachet:br, Montrachet:b, Bâtard-Montrachet:b, Chevalier-Montrachet:b, Chassagne-Montrachet:br, Saint-Aubin:br, Santenay:rb, Maranges:rb, Bouzeron:b, Rully:br, Mercurey:rb, Givry:rb, Montagny:b, Mâcon:brs, Mâcon-Villages:b, Pouilly-Fuissé:b, Pouilly-Loché:b, Pouilly-Vinzelles:b, Saint-Véran:b, Viré-Clessé:b",
  Champagne: "Champagne:es, Coteaux Champenois:rbs, Rosé des Riceys:s",
  Corse:
    "Corse:rsb, Patrimonio:rbs, Ajaccio:rbs, Corse Calvi:rbs, Corse Figari:rbs, Corse Sartène:rbs, Corse Porto-Vecchio:rbs, Corse Coteaux du Cap Corse:brs, Muscat du Cap Corse:m",
  Jura: "Arbois:rbs, Arbois-Pupillin:rb, Côtes du Jura:brs, Château-Chalon:b, L'Étoile:b, Crémant du Jura:es, Macvin du Jura:m",
  Languedoc:
    "Languedoc:rbs, Pic Saint-Loup:rs, Terrasses du Larzac:r, La Clape:rb, Faugères:rbs, Saint-Chinian:rbs, Minervois:rbs, Minervois-La Livinière:r, Corbières:rbs, Corbières-Boutenac:r, Fitou:r, Cabardès:rs, Malepère:rs, Limoux:rb, Blanquette de Limoux:e, Crémant de Limoux:es, Picpoul de Pinet:b, Grès de Montpellier:r, Pézenas:r, Sommières:r, Clairette du Languedoc:bm, Muscat de Frontignan:m, Muscat de Lunel:m, Muscat de Mireval:m, Pays d'Oc:rbs, Pays d'Hérault:rbs",
  Loire:
    "Muscadet:b, Muscadet Sèvre et Maine:b, Muscadet Côtes de Grandlieu:b, Gros Plant du Pays Nantais:b, Fiefs Vendéens:rbs, Anjou:rb, Anjou-Villages:r, Anjou-Villages Brissac:r, Rosé d'Anjou:s, Cabernet d'Anjou:s, Rosé de Loire:s, Crémant de Loire:es, Savennières:b, Coteaux du Layon:m, Coteaux de l'Aubance:m, Bonnezeaux:m, Quarts de Chaume:m, Saumur:rbe, Saumur-Champigny:r, Touraine:brse, Chinon:rbs, Bourgueil:rs, Saint-Nicolas-de-Bourgueil:rs, Vouvray:bem, Montlouis-sur-Loire:bem, Jasnières:b, Coteaux du Loir:rbs, Cheverny:brs, Cour-Cheverny:b, Valençay:rbs, Sancerre:brs, Pouilly-Fumé:b, Pouilly-sur-Loire:b, Menetou-Salon:brs, Quincy:b, Reuilly:brs, Coteaux du Giennois:brs, Saint-Pourçain:rbs, Côte Roannaise:rs, Côtes du Forez:rs, Côtes d'Auvergne:rbs, Val de Loire:brs",
  Provence:
    "Côtes de Provence:srb, Coteaux d'Aix-en-Provence:srb, Coteaux Varois en Provence:srb, Bandol:rsb, Cassis:bsr, Palette:rbs, Bellet:rbs, Les Baux-de-Provence:rsb, Pierrevert:rsb, Alpilles:rbs, Méditerranée:srb",
  Rhône:
    "Côtes du Rhône:rbs, Côtes du Rhône Villages:rbs, Côte-Rôtie:r, Condrieu:b, Château-Grillet:b, Saint-Joseph:rb, Crozes-Hermitage:rb, Hermitage:rb, Cornas:r, Saint-Péray:be, Châteauneuf-du-Pape:rb, Gigondas:rbs, Vacqueyras:rbs, Rasteau:r, Cairanne:rb, Vinsobres:r, Beaumes-de-Venise:r, Muscat de Beaumes-de-Venise:m, Lirac:rbs, Tavel:s, Ventoux:rbs, Luberon:rbs, Costières de Nîmes:rbs, Grignan-les-Adhémar:rbs, Côtes du Vivarais:rbs, Duché d'Uzès:rbs, Clairette de Die:e, Crémant de Die:e, Collines Rhodaniennes:rbs, Ardèche:rbs",
  Roussillon:
    "Côtes du Roussillon:rbs, Côtes du Roussillon Villages:r, Collioure:rbs, Maury Sec:r, Maury:m, Banyuls:m, Banyuls Grand Cru:m, Rivesaltes:m, Muscat de Rivesaltes:m, Côtes Catalanes:rbs",
  Savoie:
    "Vin de Savoie:brs, Roussette de Savoie:b, Chignin-Bergeron:b, Apremont:b, Abymes:b, Arbin:r, Crémant de Savoie:e, Seyssel:be, Bugey:bres, Bugey-Cerdon:e",
  "Sud-Ouest":
    "Bergerac:rbs, Côtes de Bergerac:rm, Pécharmant:r, Monbazillac:m, Saussignac:m, Montravel:rb, Cahors:r, Madiran:r, Pacherenc du Vic-Bilh:mb, Jurançon:m, Jurançon Sec:b, Béarn:rsb, Irouléguy:rsb, Gaillac:rbsem, Fronton:rs, Buzet:rbs, Côtes de Duras:rbsm, Côtes du Marmandais:rbs, Marcillac:rs, Saint-Mont:rbs, Tursan:rbs, Brulhois:rs, Côtes de Gascogne:brs, Comté Tolosan:rbs",
}

const parse = (raw: Record<string, string>): Appellation[] =>
  Object.entries(raw).flatMap(([region, list]) =>
    list.split(", ").map((entry) => {
      const [name, codes] = entry.split(":")
      return { name, region, colors: [...codes].map((c) => CODES[c]) }
    }),
  )

/** Les appellations présentées dans Découvrir. */
export const APPELLATIONS = parse(RAW)
/** Toutes celles de France, IGP comprises. */
export const FRENCH = [...APPELLATIONS, ...parse(MORE_FRANCE)]
/** Celles du monde, avec leur pays. */
export const FOREIGN: (Appellation & { country: string })[] = Object.entries(WORLD).flatMap(([where, list]) => {
  const [country, region] = where.split("|")
  return parse({ [region]: list }).map((a) => ({ ...a, country }))
})

export const REGIONS = Object.keys(RAW)

export const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\bst\b/g, "saint")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()

export function findAppellation(name: string) {
  const n = normalize(name)
  return FRENCH.find((a) => normalize(a.name) === n)
}

export function searchAppellations(query: string, limit = 6): Appellation[] {
  const q = normalize(query)
  if (!q) return []
  return FRENCH.map((a) => {
    const n = normalize(a.name)
    const score = n === q ? 0 : n.startsWith(q) ? 1 : ` ${n}`.includes(` ${q}`) ? 2 : n.includes(q) ? 3 : 9
    return { a, score }
  })
    .filter((x) => x.score < 9)
    .sort((x, y) => x.score - y.score || x.a.name.length - y.a.name.length)
    .slice(0, limit)
    .map((x) => x.a)
}
