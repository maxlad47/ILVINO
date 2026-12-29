# ILVINO

Une cave à vin personnelle, installable sur iPhone et ordinateur, utilisable hors ligne.

## État

- **Étape 1**, structure et design system : fait
- **Étape 2**, Ma cave (meuble, étagères, ajout, dégustation, journal) : fait
- **Étape 3**, fiche bouteille et statut à garder / à boire / à boire vite : fait
- **Étape 4**, Découvrir : carte interactive, goût en jauges, leçons, mots expliqués, progression : fait
- **Étape 5**, lecture d'étiquette : fait, sur l'appareil, sans compte ni IA
- **Étape 6**, guide d'achat (idées par couleur et budget, liste d'envies) et alerte d'apogée sur l'écran Cave : fait
- **Étape 7**, vitrine, bouteille en 3D, quiz, recherche et accords dans Découvrir : fait

## Développer

```bash
npm install
npm run dev      # http://localhost:5173/ILVINO/
npm test
npm run build
```

## Comment c'est fait

- La carte des vignobles est dessinée par `art/map.py` (contours IGN Admin Express, Licence ouverte) ; ses textes sont dans
  `src/data/discover.ts` (régions, familles) et `src/data/zones.ts` (phrases à retenir, zones et leurs vins).
- Les leçons sont dans `src/data/lessons.ts`, les mots expliqués dans `src/data/words.ts`. La progression reste sur l'appareil.
- Les bouteilles sont des images 3D calculées avec Blender : `art/render.py`, puis `art/export.py`.
- React, TypeScript, Vite, Tailwind, composants shadcn/ui restylés (`src/components/ui`).
- Les données vivent sur l'appareil (IndexedDB, `src/lib/db.ts`). La synchronisation est facultative.
- `src/lib/cellar.ts` décide du rangement : région, puis couleur, puis étagère libre. La vitrine (`SHOW`) est la première étagère de toute cave ;
  elle ne se remplit qu'à la main.
- La bouteille qui tourne : `src/components/Stage.tsx` charge `src/stage/scene.ts` (three.js) à la demande. Les cotes de `src/stage/shapes.ts` sont celles
  de `art/render.py`, et `src/stage/label.ts` redessine l'étiquette de `WineLabel.tsx`. Sans 3D, l'image habituelle reste.
- Le quiz : questions écrites dans `src/data/quiz.ts`, et d'autres tirées des données par `src/lib/quiz.ts`.
- `src/lib/pairing.ts` cherche dans Découvrir et relie un plat aux vins ; `src/lib/browse.ts` trie sa cave et repère ce qui est à ouvrir bientôt.
- `src/data/buy.ts` : idées d'achat, avec des budgets indicatifs écrits à la main.
- `src/lib/sync.ts` échange avec Supabase : la modification la plus récente gagne.
- `src/data/guide.ts` donne les repères de garde, goût, service, arômes et accords par appellation.
- L'étiquette est lue sur l'appareil, rien n'est envoyé : `src/lib/scan.ts` ouvre la photo, `src/lib/reader.ts` (dans son propre fil) fait tourner
  le lecteur PP-OCRv6 (Apache 2.0, réduit aux lettres latines, `public/ocr/`), `src/lib/ocr.ts` redresse la bouteille et s'approche de l'étiquette,
  `src/lib/label.ts` en tire année, producteur, appellation et couleur.
- `src/data/producers.json` (6 600 producteurs) est tiré d'[Open Food Facts](https://world.openfoodfacts.org) par `art/producers.py`. Ce fichier est sous
  licence [ODbL](https://opendatacommons.org/licenses/odbl/1-0/). `src/data/more.ts` ajoute les appellations rares, les IGP et le reste du monde.
- `src/lib/label.ts` comprend le texte lu, avec les maisons et châteaux connus de `src/data/houses.ts`.
  Il dit aussi si le nom est sûr (`sure`) ; sinon l'écran demande de le vérifier. Examen sur 99 photos jamais vues : 54 % de fiches entièrement
  justes (nom, année, appellation, producteur). Le lecteur moyen (62 Mo, 4 fois plus lent) a été essayé : presque pas mieux.
- `src/components/LabelCamera.tsx` filme l'étiquette 2 à 3 secondes ; `src/lib/frames.ts` garde les images les plus nettes et donne les conseils à l'écran.
  La plus nette est lue d'abord, les autres seulement en cas de doute (2 images en moyenne), puis `src/lib/vote.ts` garde ce qui revient le plus.
  Sans accès à la caméra, l'appareil photo habituel prend le relais.
- `src/lib/barcode.ts` lit le code-barres sur l'appareil ([zxing-wasm](https://github.com/Sec-ant/zxing-wasm), MIT). `src/data/barcodes.json`
  (17 000 bouteilles, Open Food Facts, licence ODbL, `art/barcodes.py`) donne le nom et l'appellation, jamais l'année. Cette base est écrite par des
  bénévoles : elle corrige une lecture douteuse, elle ne remplace pas une lecture nette.
- Mesure sur 99 étiquettes déjà vues, avec des images « tenues à la main » simulées : 56 % de fiches entièrement justes avec une image, 63 % avec
  plusieurs. Quand le code-barres est dans la base (78 sur 99) : 56 % sans lui, 67 % avec. Ces photos viennent de la même base que les codes :
  la part des bouteilles d'une vraie cave qui s'y trouve reste à mesurer.
- `src/data/appellations.ts` liste les appellations françaises et leur région.

## Mettre en ligne (GitHub Pages)

1. Dans GitHub : Settings > Pages > Source, choisir **GitHub Actions**.
2. Fusionner dans `main` : l'app se publie sur `https://maxlad47.github.io/ILVINO/`.
3. Sur iPhone, ouvrir l'adresse dans Safari, puis Partager > Sur l'écran d'accueil.

## Activer la synchronisation (Supabase)

1. Créer un projet sur supabase.com.
2. SQL Editor : coller le contenu de `supabase/schema.sql`, puis Run.
3. Authentication > Users > Add user : créer son compte (e-mail, mot de passe) en cochant « Auto Confirm User ».
   Puis couper les inscriptions dans Authentication > Sign In / Providers.
4. Mettre l'URL du projet et la clé publique dans `src/config.ts`.

La clé secrète (`service_role` ou `sb_secret_…`) ne doit jamais figurer dans l'app ni dans ce dépôt public.
