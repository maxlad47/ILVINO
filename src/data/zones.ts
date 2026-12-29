import type { Color } from "@/lib/wine"

/** À retenir d'une région, avec un premier vin à goûter. */
export const PEEK: Record<string, { say: string; wine: [name: string, color: Color] }> = {
  Alsace: { say: "Le pays des blancs parfumés, vendus sous le nom de leur cépage.", wine: ["Alsace Riesling", "blanc"] },
  Beaujolais: { say: "Un seul raisin rouge, le gamay, pour des vins fruités et faciles à aimer.", wine: ["Fleurie", "rouge"] },
  Bordeaux: { say: "Des rouges de garde, nés d'un mélange de plusieurs cépages.", wine: ["Saint-Émilion", "rouge"] },
  Bourgogne: { say: "Un cépage par couleur, et mille nuances selon la parcelle.", wine: ["Meursault", "blanc"] },
  Champagne: { say: "De la craie, de la fraîcheur, et les bulles les plus connues du monde.", wine: ["Champagne", "bulles"] },
  Corse: { say: "Des cépages d'île, le parfum du maquis et la fraîcheur de la mer.", wine: ["Patrimonio", "rouge"] },
  Jura: { say: "Petit et à part : ses blancs peuvent avoir un goût de noix.", wine: ["Côtes du Jura", "blanc"] },
  Languedoc: { say: "Du soleil, de la garrigue, et beaucoup de plaisir à petit prix.", wine: ["Pic Saint-Loup", "rouge"] },
  Loire: { say: "Un fleuve, toutes les couleurs, et toujours de la fraîcheur.", wine: ["Sancerre", "blanc"] },
  Provence: { say: "La capitale du rosé, avec aussi de grands rouges à Bandol.", wine: ["Côtes de Provence", "rose"] },
  Rhône: { say: "Au nord la syrah poivrée, au sud des rouges chaleureux.", wine: ["Saint-Joseph", "rouge"] },
  Roussillon: { say: "Au pied des Pyrénées, le royaume des vins doux.", wine: ["Banyuls", "moelleux"] },
  Savoie: { say: "Des blancs de montagne, légers et vifs, parfaits avec une fondue.", wine: ["Apremont", "blanc"] },
  "Sud-Ouest": { say: "Une foule de petits vignobles, des rouges costauds et de beaux vins doux.", wine: ["Cahors", "rouge"] },
}

/** Ce que montre la carte quand on choisit une couleur. */
export const COLOR_SAY: Record<Color, string> = {
  rouge: "Le rouge aime la chaleur : il domine au sud et autour de Bordeaux.",
  blanc: "Le blanc aime la fraîcheur : Loire, Alsace, Jura, Savoie.",
  rose: "Le rosé aime le soleil : la Provence est sa capitale.",
  bulles: "La Champagne est la plus connue, mais d'autres régions font des crémants.",
  moelleux: "Le doux est rare : de petites zones, où le raisin mûrit très longtemps.",
}

/** Où l'on fait surtout chaque couleur, de la plus grande terre à la plus petite, et pourquoi. */
export const HEARTS: Record<Color, { region: string; say: string }[]> = {
  rouge: [
    { region: "Bordeaux", say: "Plus de huit bouteilles sur dix y sont rouges" },
    { region: "Rhône", say: "Syrah au nord, grenache au sud" },
    { region: "Languedoc", say: "Le soleil, et des rouges à petit prix" },
    { region: "Beaujolais", say: "Presque uniquement du rouge, en gamay" },
    { region: "Bourgogne", say: "Le pinot noir, surtout en Côte de Nuits" },
    { region: "Sud-Ouest", say: "Cahors et Madiran, les costauds" },
  ],
  blanc: [
    { region: "Bourgogne", say: "Le chardonnay, de Chablis à Mâcon" },
    { region: "Loire", say: "Muscadet, Sancerre, Vouvray" },
    { region: "Alsace", say: "Riesling, gewurztraminer et compagnie" },
    { region: "Savoie", say: "Des blancs de montagne, vifs et légers" },
    { region: "Jura", say: "Des blancs au goût de noix" },
  ],
  rose: [
    { region: "Provence", say: "Près de neuf bouteilles sur dix y sont rosées" },
    { region: "Loire", say: "Les rosés d'Anjou, plus tendres" },
    { region: "Rhône", say: "Tavel ne fait que du rosé" },
    { region: "Corse", say: "Clair, sec et parfumé" },
    { region: "Languedoc", say: "Beaucoup de rosés simples et frais" },
  ],
  bulles: [
    { region: "Champagne", say: "La plus célèbre, sur la craie" },
    { region: "Alsace", say: "Le crémant le plus bu de France" },
    { region: "Loire", say: "Crémant de Loire, Vouvray et Saumur" },
    { region: "Bourgogne", say: "Le crémant des terres de chardonnay" },
    { region: "Languedoc", say: "Limoux, des bulles depuis des siècles" },
    { region: "Jura", say: "Un crémant discret et très fin" },
  ],
  moelleux: [
    { region: "Bordeaux", say: "Sauternes, le plus célèbre des liquoreux" },
    { region: "Loire", say: "Coteaux du Layon et Vouvray" },
    { region: "Sud-Ouest", say: "Monbazillac et Jurançon" },
    { region: "Roussillon", say: "Banyuls, Maury et Rivesaltes" },
    { region: "Alsace", say: "Les vendanges tardives" },
  ],
}

// Chaque zone de la carte : « ce qu'on y trouve | ses vins ».
const RAW: Record<string, Record<string, string>> = {
  Alsace: { "Route des vins": "Un long ruban de villages au pied des Vosges, à l'abri de la pluie. | Alsace Riesling, Alsace Gewurztraminer, Alsace Pinot Gris, Alsace Grand Cru, Crémant d'Alsace" },
  Beaujolais: {
    "Les dix crus": "Dix villages ou collines de granite, pour les gamays les plus sérieux. | Morgon, Moulin-à-Vent, Fleurie, Brouilly, Saint-Amour",
    Beaujolais: "Des rouges légers et gourmands, à servir un peu frais. | Beaujolais, Beaujolais-Villages",
  },
  Bordeaux: {
    Médoc: "La rive gauche : des graviers, du cabernet sauvignon et des vins de garde. | Pauillac, Margaux, Saint-Julien, Saint-Estèphe, Haut-Médoc",
    "Saint-Émilion et Pomerol": "La rive droite : le merlot y donne des rouges ronds et veloutés. | Saint-Émilion, Saint-Émilion Grand Cru, Pomerol, Fronsac",
    Graves: "Un sol de graviers, pour des rouges fumés et de beaux blancs secs. | Pessac-Léognan, Graves",
    Sauternes: "Les brumes d'automne y font naître de grands vins doux. | Sauternes, Barsac",
    "Entre-deux-Mers": "Entre Garonne et Dordogne : des blancs vifs, et des rouges simples. | Entre-deux-Mers, Bordeaux, Cadillac Côtes de Bordeaux",
    "Blaye et Bourg": "Face au Médoc, des rouges fruités à prix doux. | Blaye Côtes de Bordeaux, Côtes de Bourg",
  },
  Bourgogne: {
    Chablis: "Un chardonnay droit et frais, tout au nord de la région. | Chablis, Chablis Premier Cru, Chablis Grand Cru, Petit Chablis",
    "Côte de Nuits": "Le pays des grands pinots noirs. | Gevrey-Chambertin, Vosne-Romanée, Chambolle-Musigny, Nuits-Saint-Georges",
    "Côte de Beaune": "Les plus grands blancs de la région, et de beaux rouges. | Meursault, Puligny-Montrachet, Pommard, Volnay, Beaune",
    "Côte chalonnaise": "Le même style que ses voisines, à prix plus doux. | Mercurey, Givry, Rully, Montagny",
    Mâconnais: "Au sud, un chardonnay plus mûr et plus rond. | Pouilly-Fuissé, Saint-Véran, Mâcon-Villages",
  },
  Champagne: {
    "Montagne de Reims": "Surtout du pinot noir, qui donne du corps aux champagnes. | Champagne, Coteaux Champenois",
    "Côte des Blancs": "Du chardonnay sur la craie, pour des champagnes très fins. | Champagne",
    "Vallée de la Marne": "Le meunier y domine, tout en fruit et en rondeur. | Champagne",
    "Côte des Bar": "Plus au sud, un pinot noir généreux, et un rosé rare. | Champagne, Rosé des Riceys",
  },
  Corse: {
    Patrimonio: "De la craie et de l'argile, pour le rouge de garde de l'île. | Patrimonio",
    "Cap Corse": "Une pointe battue par les vents, connue pour son muscat doux. | Muscat du Cap Corse, Corse Coteaux du Cap Corse",
    Calvi: "Entre mer et montagne, des rosés frais. | Corse Calvi",
    Ajaccio: "Du granite et du sciaccarellu, pour des rouges fins et poivrés. | Ajaccio",
    "Sartène et Figari": "Le grand sud, sec et très venté. | Corse Figari, Corse Sartène, Corse Porto-Vecchio",
    "Côte orientale": "La plaine face à l'Italie, la plus plantée de l'île. | Corse",
  },
  Jura: { "Côtes du Jura": "Une étroite bande de coteaux, d'Arbois à Château-Chalon, le berceau du vin jaune. | Arbois, Château-Chalon, Côtes du Jura, Crémant du Jura" },
  Languedoc: {
    "Pic Saint-Loup": "Au pied du pic, des nuits fraîches et une syrah épicée. | Pic Saint-Loup",
    "Terrasses du Larzac": "Des vignes en hauteur, pour des rouges profonds et frais. | Terrasses du Larzac",
    "Picpoul de Pinet": "Au bord de l'étang de Thau, le blanc des huîtres. | Picpoul de Pinet",
    "Faugères et Saint-Chinian": "Des collines de schiste, des rouges souples et parfumés. | Faugères, Saint-Chinian",
    Minervois: "Un grand amphithéâtre au soleil, face aux Pyrénées. | Minervois, Minervois-La Livinière",
    "Corbières et Fitou": "Un pays de garrigue et de vent, aux rouges solides. | Corbières, Corbières-Boutenac, Fitou",
    "La Clape": "Une ancienne île près de Narbonne, aux blancs salins. | La Clape",
    Limoux: "Plus en altitude et au frais : le pays des bulles. | Blanquette de Limoux, Crémant de Limoux, Limoux",
    Frontignan: "Un vin doux et parfumé, au bord des étangs. | Muscat de Frontignan, Muscat de Mireval",
    Cabardès: "À la rencontre des cépages de Bordeaux et du Sud. | Cabardès",
    Languedoc: "Des vins de soleil, de Béziers à Nîmes. | Languedoc, Pézenas, Grès de Montpellier",
  },
  Loire: {
    Muscadet: "Près de l'océan, un blanc sec et léger pour les fruits de mer. | Muscadet, Muscadet Sèvre et Maine",
    Anjou: "Des rosés tendres, des rouges de cabernet franc et de grands blancs secs. | Anjou, Savennières, Cabernet d'Anjou",
    "Coteaux du Layon": "Une petite rivière et ses brumes, pour des chenins doux. | Coteaux du Layon, Quarts de Chaume, Bonnezeaux",
    Saumur: "Des caves creusées dans la pierre blanche, du rouge souple et des bulles. | Saumur, Saumur-Champigny, Crémant de Loire",
    "Chinon et Bourgueil": "Le cabernet franc, sur la framboise et la violette. | Chinon, Bourgueil, Saint-Nicolas-de-Bourgueil",
    Vouvray: "Un seul cépage, le chenin, du sec au doux et en bulles. | Vouvray",
    Touraine: "Des sauvignons vifs et des gamays légers, autour des châteaux. | Touraine, Cheverny, Montlouis-sur-Loire",
    "Sancerre et Pouilly": "Face à face sur le fleuve, le sauvignon le plus connu. | Sancerre, Pouilly-Fumé",
    "Quincy et Reuilly": "De petits voisins de Sancerre, dans le même esprit. | Quincy, Reuilly, Menetou-Salon",
    Jasnières: "Un minuscule vignoble de chenin, au nord de Tours. | Jasnières, Coteaux du Loir",
    "Fiefs vendéens": "Des vins frais, tout près de l'Atlantique. | Fiefs Vendéens",
    "Saint-Pourçain": "Un vieux vignoble du centre de la France. | Saint-Pourçain",
    Auvergne: "Des vignes sur d'anciens volcans. | Côtes d'Auvergne",
    "Roanne et Forez": "Des gamays légers, aux sources de la Loire. | Côte Roannaise, Côtes du Forez",
  },
  Provence: {
    "Côtes de Provence": "Le grand vignoble du rosé pâle et sec. | Côtes de Provence",
    "Saint-Tropez": "Les vignes de la presqu'île, face à la mer. | Côtes de Provence",
    Bandol: "Des terrasses au soleil, pour le mourvèdre et ses rouges de garde. | Bandol",
    Cassis: "Au pied des falaises, un blanc pour la bouillabaisse. | Cassis",
    "Coteaux d'Aix": "Des rosés fruités, autour d'Aix. | Coteaux d'Aix-en-Provence, Palette",
    "Coteaux varois": "Plus haut et plus frais, au centre du Var. | Coteaux Varois en Provence",
    "Les Baux": "Des rouges ensoleillés, au pied des Alpilles. | Les Baux-de-Provence",
    Bellet: "Quelques hectares sur les hauteurs de Nice. | Bellet",
    Pierrevert: "Un petit vignoble d'altitude, près de Manosque. | Pierrevert",
  },
  Rhône: {
    "Côte-Rôtie et Condrieu": "Des pentes vertigineuses : syrah en rouge, viognier en blanc. | Côte-Rôtie, Condrieu",
    "Hermitage et Saint-Joseph": "Le cœur de la syrah, de la colline mythique au vin de copains. | Hermitage, Saint-Joseph, Crozes-Hermitage, Cornas",
    "Clairette de Die": "Des bulles douces au muscat, au pied du Vercors. | Clairette de Die, Crémant de Die",
    "Châteauneuf-du-Pape": "Souvent des galets qui gardent la chaleur, des rouges riches. | Châteauneuf-du-Pape",
    Tavel: "Le village du rosé de table, coloré et charpenté. | Tavel, Lirac",
    "Gigondas et Vacqueyras": "Des rouges de caractère, sous les Dentelles de Montmirail. | Gigondas, Vacqueyras",
    "Côtes du Rhône": "Le grand vin du quotidien, chaleureux et fruité. | Côtes du Rhône, Côtes du Rhône Villages, Cairanne",
    Ventoux: "Rafraîchi par le mont, un rouge souple et fruité. | Ventoux",
    Luberon: "Des vins légers, entre Rhône et Provence. | Luberon",
    "Costières de Nîmes": "Des galets et du soleil, aux portes de la Camargue. | Costières de Nîmes",
    Ardèche: "Des vins simples et francs, sur les hauteurs. | Ardèche, Côtes du Vivarais",
  },
  Roussillon: {
    "Côtes du Roussillon": "Une plaine sèche et ventée, pour des rouges généreux. | Côtes du Roussillon, Côtes du Roussillon Villages",
    "Maury et Rivesaltes": "Du grenache et du muscat, pour des vins doux naturels. | Maury, Rivesaltes, Muscat de Rivesaltes",
    "Banyuls et Collioure": "Les mêmes terrasses face à la mer : Banyuls est doux, Collioure est sec. | Banyuls, Collioure",
  },
  Savoie: {
    "Combe de Savoie": "Le cœur de la région, entre deux massifs. | Apremont, Chignin-Bergeron, Arbin",
    "Seyssel et Jongieux": "Au bord du Rhône, des blancs d'altesse et des bulles. | Seyssel, Roussette de Savoie",
    "Rives du Léman": "Le chasselas y donne des blancs très légers. | Vin de Savoie",
    Bugey: "Un petit voisin, connu pour ses bulles roses et douces. | Bugey-Cerdon, Bugey",
  },
  "Sud-Ouest": {
    Bergerac: "Juste après Bordeaux, avec les mêmes cépages et des prix plus doux. | Bergerac, Pécharmant, Montravel",
    Monbazillac: "Un vin doux et doré, le cousin accessible du sauternes. | Monbazillac",
    Cahors: "Dans les boucles du Lot, le malbec sombre et solide. | Cahors",
    Gaillac: "Un très vieux vignoble, qui sait tout faire. | Gaillac",
    Fronton: "Près de Toulouse, la négrette et son parfum de violette. | Fronton",
    "Buzet et Marmande": "Le long de la Garonne, des rouges souples. | Buzet, Côtes du Marmandais",
    Madiran: "Le tannat : beaucoup de tanins, à attendre quelques années. | Madiran, Pacherenc du Vic-Bilh",
    Jurançon: "Face aux Pyrénées, un blanc doux mais vif. | Jurançon, Jurançon Sec",
    Irouléguy: "Des terrasses au Pays basque, des rouges de montagne. | Irouléguy",
    Gascogne: "Le pays de l'armagnac, aux blancs frais et faciles. | Côtes de Gascogne, Saint-Mont",
    Marcillac: "Dans l'Aveyron, un rouge poivré et léger. | Marcillac",
  },
}

export const ZONES: Record<string, Record<string, { say: string; wines: string[] }>> = Object.fromEntries(
  Object.entries(RAW).map(([region, zones]) => [
    region,
    Object.fromEntries(Object.entries(zones).map(([name, s]) => [name, { say: s.split(" | ")[0], wines: s.split(" | ")[1].split(", ") }])),
  ]),
)
