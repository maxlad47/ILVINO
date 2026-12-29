# ILVINO

Une cave à vin personnelle, installable sur iPhone et ordinateur, utilisable hors ligne.

## État

- **Étape 1**, structure et design system : fait
- **Étape 2**, Ma cave (meuble, étagères, ajout, dégustation, journal) : fait
- **Étape 3**, fiche bouteille et statut à garder / à boire / à boire vite : fait
- **Étape 4**, Découvrir : carte interactive, goût en jauges, leçons, mots expliqués, progression : fait
- **Étape 5**, lecture d'étiquette : fait, sur l'appareil ou par IA gratuite
- Étape 6, guide d'achat et alerte d'apogée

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
- `src/lib/cellar.ts` décide du rangement : région, puis couleur, puis étagère libre.
- `src/lib/sync.ts` échange avec Supabase : la modification la plus récente gagne.
- `src/data/guide.ts` donne les repères de garde, goût, service, arômes et accords par appellation.
- `src/lib/scan.ts` lit une étiquette sur l'appareil (Tesseract). `src/lib/ai.ts` relie le compte
  OpenRouter gratuit de l'utilisateur (OAuth PKCE) et interroge un modèle gratuit. L'accès reste sur l'appareil, aucun coût.
  La photo entière et un zoom sur l'étiquette sont envoyés ; si un modèle est saturé, le suivant prend le relais.
- `src/data/houses.ts` liste les maisons de Champagne reconnues sans IA.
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
