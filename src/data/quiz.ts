import type { Color } from "@/lib/wine"

/** 1 : on débute ; 2 : on s'y connaît un peu ; 3 : pour briller à table. */
export type Level = 1 | 2 | 3
export const LEVELS: { id: Level; name: string; line: string }[] = [
  { id: 1, name: "Découverte", line: "Les bases, sans piège" },
  { id: 2, name: "Amateur", line: "Régions, raisins et accords" },
  { id: 3, name: "Connaisseur", line: "Pour briller à table" },
]

// « niveau | question | bonne réponse | autres réponses, séparées par ; | l'explication ».
const RAW = `
1 | D'où vient la couleur d'un vin rouge ? | De la peau du raisin | Du jus du raisin; D'un colorant; Du tonneau | Le jus est presque toujours clair. Il prend sa couleur en restant avec les peaux noires.
1 | Que sont les tanins ? | Ce qui assèche un peu la bouche | Le sucre du vin; Les bulles; Le dépôt au fond | Comme dans un thé trop infusé. Ils viennent surtout de la peau et aident le vin à vieillir.
1 | Un vin « sec », c'est un vin… | Presque sans sucre | Très tannique; Très vieux; Sans alcool | Presque tout le sucre du raisin est devenu de l'alcool.
1 | Que veut dire « millésime » ? | L'année de la récolte | L'année d'achat; Le nom du domaine; Le degré d'alcool | 2020 sur l'étiquette : les raisins ont été cueillis en 2020.
1 | Un cépage, c'est… | Une variété de raisin | Un type de verre; Une région; Un tonneau | Merlot, chardonnay, syrah : autant de raisins différents.
1 | À quelle température servir un champagne ? | 8 à 10 °C | 2 à 4 °C; 14 à 16 °C; 18 à 20 °C | Trop froid, il perd ses parfums. Trop chaud, les bulles deviennent lourdes.
1 | À quelle température servir un grand bordeaux rouge ? | 16 à 18 °C | 8 à 10 °C; 22 à 24 °C; 5 à 7 °C | « Chambré » date d'avant le chauffage : une pièce d'aujourd'hui est souvent trop chaude.
1 | Comment garder une bouteille fermée par un bouchon de liège ? | Couchée | Debout; La tête en bas; Au congélateur | Le vin garde le bouchon humide : il reste gonflé et étanche.
1 | Que fait-on en « carafant » un vin jeune ? | On l'aère | On le refroidit; On le sucre; On enlève l'alcool | L'air ouvre les parfums et assouplit les tanins.
1 | Comment fait-on la plupart des rosés ? | Le jus reste peu de temps avec les peaux noires | On mélange du rouge et du blanc; On ajoute du sirop; Avec des raisins roses | En France, mélanger rouge et blanc n'est permis que pour le champagne.
1 | Sur une bouteille de champagne, « brut » veut dire… | Peu sucré | Très sucré; Sans bulles; Très vieux | Moins de 12 g de sucre par litre. « Demi-sec » est nettement plus doux.
1 | Combien contient une bouteille classique ? | 75 cl | 50 cl; 1 litre; 90 cl | Un magnum en contient le double : 1,5 litre.
1 | Jusqu'où remplir un verre à vin ? | Au tiers environ | À ras bord; Aux trois quarts; Un fond seulement | Il faut de la place pour faire tourner le vin et sentir ses parfums.
1 | Quel vin avec des huîtres ? | Un muscadet | Un madiran; Un banyuls; Un châteauneuf-du-pape rouge | Un blanc vif et sec joue le rôle du citron.
1 | Quel vin avec une côte de bœuf ? | Un pauillac | Un muscat doux; Un muscadet; Un crémant | Les tanins s'assouplissent avec une viande saignante.
1 | Que devient le sucre du raisin pendant la fermentation ? | De l'alcool | De l'acidité; Des tanins; De la couleur | Les levures mangent le sucre : il en sort de l'alcool et du gaz.
1 | Quel est le bon ordre pour une dégustation ? | On regarde, on sent, on goûte | On goûte, on regarde, on sent; On sent, on goûte, on regarde; Peu importe | L'œil et le nez préparent la bouche.
1 | Que veut dire un vin « bouchonné » ? | Il sent le carton mouillé | Un morceau de bouchon flotte; Il est trop jeune; Il pétille | C'est une molécule du liège. Un petit bout de bouchon dans le verre, lui, ne gâche rien.
1 | Quel vin sert-on en général d'abord ? | Le plus léger | Le plus cher; Le plus vieux; Le plus sucré | Du plus léger au plus puissant : aucun vin n'écrase le suivant.
2 | Sur quelle rive trouve-t-on Pauillac et Margaux ? | La rive gauche | La rive droite; Entre les deux fleuves; Au bord de la Loire | Rive gauche de la Gironde, dans le Médoc, où règne le cabernet sauvignon.
2 | Quel raisin domine à Saint-Émilion ? | Le merlot | La syrah; Le gamay; Le pinot noir | Il aime les sols d'argile de la rive droite et donne des vins ronds.
2 | Un « blanc de blancs », c'est un champagne… | Fait seulement de raisins blancs | Sans sucre; Très pâle; De deux récoltes | Presque toujours du chardonnay. Le « blanc de noirs » vient de raisins noirs.
2 | Combien y a-t-il de crus du Beaujolais ? | Dix | Quatre; Sept; Vingt | Morgon, Fleurie, Brouilly, Moulin-à-Vent, et six autres.
2 | Quel fromage est le mariage classique du sauternes ? | Le roquefort | Le camembert; Le chèvre frais; La mozzarella | Le sucre du vin et le sel du bleu s'équilibrent.
2 | Que faire si un rouge léger paraît lourd et chaud ? | Le rafraîchir un quart d'heure | Le carafer une heure; Ajouter un glaçon; Le jeter | Un beaujolais est à son meilleur vers 14 °C.
2 | Pourquoi laisse-t-on un vin en fût de chêne ? | Pour l'arrondir et lui donner des arômes | Pour le refroidir; Pour enlever l'alcool; Pour le rendre pétillant | Le bois laisse passer un peu d'air, et donne des notes de vanille ou de toast.
2 | Qu'est-ce qu'un crémant ? | Des bulles faites comme le champagne, dans une autre région | Un champagne au lait; Un vin doux; Un blanc de Bourgogne | Alsace, Loire, Bourgogne, Jura… souvent bien moins cher.
2 | Quel vin avec un fondant au chocolat ? | Un banyuls | Un chablis; Un champagne brut; Un muscadet | Il faut un vin au moins aussi doux que le dessert.
2 | De quel raisin est fait le chablis ? | Du chardonnay | Du sauvignon; Du riesling; Du chenin | Comme tous les grands blancs de Bourgogne, mais ici plus tendu.
2 | À Sancerre, le vin blanc est fait de… | Sauvignon | Chardonnay; Viognier; Chenin | Agrumes, buis et pierre à fusil : le sauvignon de Loire.
2 | Que sont les « larmes » qui coulent sur le verre ? | Un signe d'alcool et parfois de sucre | Une preuve de qualité; Un défaut; Des tanins | Jolies à regarder, mais elles ne disent pas si le vin est bon.
2 | Quel vin sert-on avec une fondue savoyarde ? | Un blanc vif de Savoie | Un pauillac; Un sauternes; Un porto | Sa fraîcheur allège le fromage. Les tanins d'un rouge s'y heurtent.
2 | Que fait un vin « de garde » ? | Il se bonifie avec les années | Il se boit dans le mois; Il se garde ouvert; Il vient d'un château | Tanins, acidité ou sucre l'aident à vieillir. La plupart des vins, eux, se boivent jeunes.
2 | Que veut dire « mis en bouteille au château » ? | Le domaine a mis lui-même son vin en bouteille | Le vin est vieux; Le vin vient d'un grand cru; Le château est ouvert aux visites | C'est une question d'origine, pas de niveau.
2 | Quel est le raisin des grands rouges de Bourgogne ? | Le pinot noir | Le merlot; Le gamay; Le grenache | Cerise, rose et sous-bois, avec peu de tanins.
2 | Le châteauneuf-du-pape vient du sud… | De la vallée du Rhône | De la Bourgogne; De Bordeaux; De la Loire | Le grenache y mûrit sur de gros galets qui gardent la chaleur.
2 | Quel raisin fait les rouges du nord du Rhône ? | La syrah | Le grenache; Le pinot noir; Le malbec | Poivre, violette et olive noire : Côte-Rôtie, Hermitage, Cornas.
2 | De quel raisin est fait le cahors ? | Le malbec | Le tannat; Le merlot; Le gamay | On l'appelle aussi « côt ». Il a fait le tour du monde jusqu'en Argentine.
3 | Quelle moisissure fait les grands sauternes ? | Le botrytis | Le mildiou; L'oïdium; Le phylloxéra | La « pourriture noble » dessèche le raisin et concentre son sucre.
3 | Quel insecte a ravagé les vignes d'Europe au XIXe siècle ? | Le phylloxéra | La cicadelle; Le doryphore; La pyrale | On a sauvé la vigne en la greffant sur des racines américaines, qui lui résistent.
3 | Le vin jaune vient… | Du Jura | De Savoie; D'Alsace; De Corse | Du savagnin, élevé plus de six ans sous un voile de levures.
3 | Comment s'appelle la bouteille du vin jaune ? | Le clavelin | Le magnum; La flûte; Le jéroboam | Elle contient 62 cl : ce qui reste d'un litre après des années de fût, dit-on.
3 | De quelle année date le classement des vins du Médoc ? | 1855 | 1789; 1936; 1973 | Demandé pour l'Exposition universelle de Paris. Il n'a presque pas bougé depuis.
3 | Quel château est passé premier cru classé en 1973 ? | Mouton Rothschild | Latour; Margaux; Haut-Brion | La seule promotion au premier rang depuis 1855.
3 | Lequel est un premier cru classé de 1855 situé hors du Médoc ? | Haut-Brion | Lafite Rothschild; Latour; Margaux | Il est à Pessac, aux portes de Bordeaux.
3 | Quel raisin donne sa force au madiran ? | Le tannat | Le malbec; La négrette; La syrah | Son nom vient de ses tanins, parmi les plus marqués de France.
3 | De quel raisin blanc est fait le condrieu ? | Le viognier | La marsanne; La roussanne; Le rolle | Abricot et violette, sur des terrasses très raides au-dessus du Rhône.
3 | Combien de bouteilles classiques dans un jéroboam de champagne ? | Quatre | Deux; Six; Huit | Trois litres. Le magnum en vaut deux, le mathusalem huit.
3 | Combien de raisins différents sont autorisés à Châteauneuf-du-Pape ? | Treize | Trois; Cinq; Un seul | Treize selon le compte classique. Le grenache y tient presque toujours le premier rôle.
3 | Que fait-on en « dégorgeant » un champagne ? | On retire le dépôt de levures | On ajoute les bulles; On presse le raisin; On colle l'étiquette | Le dépôt est gelé dans le col, puis chassé par la pression.
3 | Quel raisin donne le vouvray ? | Le chenin | Le sauvignon; Le chardonnay; Le melon de Bourgogne | Le même raisin y donne du sec, du moelleux et des bulles.
3 | Quel est l'autre nom du raisin du muscadet ? | Melon de Bourgogne | Folle blanche; Chasselas; Aligoté | Venu de Bourgogne, il s'est installé près de Nantes après le grand gel de 1709.
3 | « Vieilles vignes » sur une étiquette, c'est… | Une mention sans âge fixé par la loi | Au moins 100 ans; Au moins 50 ans; Un classement officiel | Chaque domaine décide. Une vieille vigne donne peu de raisin, souvent plus concentré.
3 | Quel cépage fait le bandol rouge ? | Le mourvèdre | Le merlot; Le cabernet franc; Le gamay | Il doit en compter au moins la moitié. Il aime le soleil et la mer.
3 | Un vin « perlant » a… | Une très légère pointe de gaz | Beaucoup de mousse; Un goût de noix; Du dépôt | Un picotement sur la langue, voulu dans certains gaillacs.
3 | Quel grand cru de Bourgogne n'a qu'un seul propriétaire ? | La Romanée-Conti | Le Clos de Vougeot; Le Montrachet; Le Corton | On dit « monopole ». Moins de deux hectares, pour l'un des vins les plus chers du monde.
`

export type Question = {
  id: string
  level: Level
  text: string
  right: string
  wrong: string[]
  why: string
  /** On répond en touchant la carte de France. */
  map?: boolean
  /** Bouteille montrée au-dessus de la question. */
  bottle?: { color: Color; region: string }
}

export const WRITTEN: Question[] = RAW.trim().split("\n").map((line) => {
  const [level, text, right, wrong, why] = line.split(" | ").map((s) => s.trim())
  return { id: text, level: Number(level) as Level, text, right, wrong: wrong.split(";").map((s) => s.trim()), why }
})

/** La forme de la bouteille trahit la région. */
export const SHAPES: Question[] = [
  { id: "forme:bordeaux", level: 2, text: "Des épaules bien marquées : cette bouteille est celle de…", right: "Bordeaux", wrong: ["Bourgogne", "Alsace", "Champagne"], why: "La bordelaise. Ses épaules retiennent le dépôt des vieux vins quand on verse.", bottle: { color: "rouge", region: "Bordeaux" } },
  { id: "forme:bourgogne", level: 2, text: "Des épaules qui tombent en douceur : cette bouteille est celle de…", right: "Bourgogne", wrong: ["Bordeaux", "Alsace", "Provence"], why: "La bourguignonne, que l'on retrouve aussi dans le Rhône et le Beaujolais.", bottle: { color: "rouge", region: "Bourgogne" } },
  { id: "forme:flute", level: 2, text: "Longue et fine : cette bouteille est celle de…", right: "Alsace", wrong: ["Bordeaux", "Bourgogne", "Languedoc"], why: "La flûte est la bouteille traditionnelle des vins d'Alsace.", bottle: { color: "blanc", region: "Alsace" } },
  { id: "forme:champagne", level: 1, text: "Lourde, avec un gros bouchon : pourquoi ce verre si épais ?", right: "Pour résister à la pression", wrong: ["Pour garder le froid", "Pour faire plus riche", "Pour protéger du soleil"], why: "Un champagne enferme environ 6 bars, plus de deux fois la pression d'un pneu de voiture.", bottle: { color: "bulles", region: "Champagne" } },
]
