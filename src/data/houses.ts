import { normalize } from "./appellations"

/** Grandes maisons de Champagne : leur nom suffit à reconnaître la bouteille, même mal lu. */
const CHAMPAGNE =
  "Ruinart, Moët & Chandon, Dom Pérignon, Veuve Clicquot, Krug, Bollinger, Pol Roger, Louis Roederer, Taittinger, Laurent-Perrier, Billecart-Salmon, Perrier-Jouët, Mumm, Pommery, Lanson, Piper-Heidsieck, Charles Heidsieck, Heidsieck Monopole, Monopole Heidsieck & Co, Deutz, Ayala, Gosset, Henriot, Salon, Delamotte, Jacquesson, Philipponnat, Nicolas Feuillatte, Mercier, Canard-Duchêne, Vranken, Demoiselle, Castellane, Joseph Perrier, Bruno Paillard, Drappier, Alfred Gratien, Duval-Leroy, Palmer, Mailly, Jacquart, Tsarine, Chanoine, Thiénot, Cattier, Armand de Brignac, Besserat de Bellefon, Barons de Rothschild, Jacques Selosse, Egly-Ouriet, Larmandier-Bernier, Pierre Gimonnet, Agrapart, De Venoge, Boizel, Collet, Abelé, Beaumont des Crayères, Pannier, De Saint-Gall, Lallier, Leclerc Briant, Fleury"

export type House = { name: string; key: string }
export const HOUSES: House[] = CHAMPAGNE.split(", ").map((name) => ({ name, key: normalize(name) }))

/** Châteaux célèbres : « Appellation: noms ». Le nom complète l'appellation quand elle est illisible. */
const ESTATES: Record<string, string> = {
  "Pauillac": "Lafite Rothschild, Latour, Mouton Rothschild, Pichon Baron, Pichon Longueville Comtesse de Lalande, Duhart-Milon, Pontet-Canet, Batailley, Haut-Batailley, Grand-Puy-Lacoste, Grand-Puy Ducasse, Lynch-Bages, Lynch-Moussas, Clerc Milon, Croizet-Bages, Haut-Bages Libéral, Pédesclaux",
  "Saint-Estèphe": "Cos d'Estournel, Montrose, Calon-Ségur, Lafon-Rochet, Cos Labory, Phélan Ségur, Ormes de Pez, Haut-Marbuzet",
  "Saint-Julien": "Léoville Las Cases, Léoville Poyferré, Léoville Barton, Ducru-Beaucaillou, Gruaud Larose, Langoa Barton, Saint-Pierre, Talbot, Branaire-Ducru, Beychevelle, Gloria",
  "Margaux": "Rauzan-Ségla, Rauzan-Gassies, Durfort-Vivens, Lascombes, Brane-Cantenac, Giscours, Kirwan, Issan, Malescot Saint-Exupéry, Cantenac Brown, Palmer, Prieuré-Lichine, Marquis de Terme, Dauzac, Siran, Labégorce",
  "Haut-Médoc": "La Lagune, Belgrave, Camensac, Cantemerle, Sociando-Mallet",
  "Médoc": "Potensac, Loudenne",
  "Moulis-en-Médoc": "Chasse-Spleen, Poujeaux, Maucaillou",
  "Listrac-Médoc": "Fourcas Hosten, Fourcas Dupré",
  "Pessac-Léognan": "Haut-Brion, La Mission Haut-Brion, Pape Clément, Haut-Bailly, Smith Haut Lafitte, Malartic-Lagravière, Carbonnieux, Latour-Martillac, Olivier, Bouscaut, Fieuzal, Les Carmes Haut-Brion",
  "Saint-Émilion Grand Cru": "Cheval Blanc, Ausone, Angélus, Pavie, Figeac, Troplong Mondot, Beau-Séjour Bécot, Canon-la-Gaffelière, Larcis Ducasse, Valandraud, Trottevieille, Fombrauge",
  "Pomerol": "Pétrus, Lafleur, L'Évangile, La Conseillante, Trotanoy, Petit-Village, Gazin, Clinet, Nénin, L'Église-Clinet, Beauregard",
  "Sauternes": "Yquem, Guiraud, Rieussec, Suduiraut, La Tour Blanche, Rayne Vigneau, Lafaurie-Peyraguey, Rabaud-Promis, Sigalas Rabaud, Fargues, Filhot, Raymond-Lafon",
  "Barsac": "Climens, Coutet, Doisy-Daëne, Doisy-Védrines",
  "Châteauneuf-du-Pape": "Beaucastel, Rayas, La Nerthe, Fortia",
}
export type Estate = { name: string; key: string; appellation: string }
export const CHATEAUX: Estate[] = Object.entries(ESTATES).flatMap(([appellation, names]) =>
  names.split(", ").map((name) => ({ name: name === "Pétrus" ? name : `Château ${/^(Yquem|Issan)$/.test(name) ? "d'" : /^(Fargues|Beaucastel|Fieuzal)$/.test(name) ? "de " : ""}${name}`, key: normalize(name), appellation })),
)

/** Maisons présentes dans plusieurs appellations : elles donnent le nom, jamais l'appellation. */
export const MERCHANTS: House[] =
  "Louis Jadot, Louis Latour, Joseph Drouhin, Bouchard Père & Fils, Albert Bichot, Faiveley, Olivier Leflaive, Georges Duboeuf, Guigal, Chapoutier, Paul Jaboulet Aîné, Delas, Vidal-Fleury, Famille Perrin, Trimbach, Hugel, Wolfberger, Gustave Lorentz, Zind-Humbrecht, Marcel Deiss, Gérard Bertrand, Mouton Cadet, Baron de Lestac"
    .split(", ").map((name) => ({ name, key: normalize(name) }))
