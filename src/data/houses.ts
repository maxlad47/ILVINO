import { normalize } from "./appellations"

/** Grandes maisons de Champagne : leur nom suffit à reconnaître la bouteille, même mal lu. */
const CHAMPAGNE =
  "Ruinart, Moët & Chandon, Dom Pérignon, Veuve Clicquot, Krug, Bollinger, Pol Roger, Louis Roederer, Taittinger, Laurent-Perrier, Billecart-Salmon, Perrier-Jouët, Mumm, Pommery, Lanson, Piper-Heidsieck, Charles Heidsieck, Heidsieck Monopole, Deutz, Ayala, Gosset, Henriot, Salon, Delamotte, Jacquesson, Philipponnat, Nicolas Feuillatte, Mercier, Canard-Duchêne, Vranken, Demoiselle, Castellane, Joseph Perrier, Bruno Paillard, Drappier, Alfred Gratien, Duval-Leroy, Palmer, Mailly, Jacquart, Tsarine, Chanoine, Thiénot, Cattier, Armand de Brignac, Besserat de Bellefon, Barons de Rothschild, Jacques Selosse, Egly-Ouriet, Larmandier-Bernier, Pierre Gimonnet, Agrapart, De Venoge, Boizel, Collet, Abelé, Beaumont des Crayères, Pannier, De Saint-Gall, Lallier, Leclerc Briant, Fleury"

export type House = { name: string; key: string }
export const HOUSES: House[] = CHAMPAGNE.split(", ").map((name) => ({ name, key: normalize(name) }))
