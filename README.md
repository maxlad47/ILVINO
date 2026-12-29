# ILVINO

Une cave à vin personnelle, installable sur iPhone et ordinateur, utilisable hors ligne.

## État

- **Étape 1**, structure et design system : fait
- **Étape 2**, Ma cave (meuble, étagères, ajout, dégustation, journal) : fait
- **Étape 3**, fiche bouteille et statut à garder / à boire / à boire vite : fait
- Étape 4, carte de France et grandes familles
- **Étape 5**, lecture d'étiquette : fait sur l'appareil, version IA à activer (voir plus bas)
- Étape 6, guide d'achat et alerte d'apogée

## Développer

```bash
npm install
npm run dev      # http://localhost:5173/ILVINO/
npm test
npm run build
```

## Comment c'est fait

- Les bouteilles sont des images 3D calculées avec Blender : `art/render.py`, puis `art/export.py`.
- React, TypeScript, Vite, Tailwind, composants shadcn/ui restylés (`src/components/ui`).
- Les données vivent sur l'appareil (IndexedDB, `src/lib/db.ts`). La synchronisation est facultative.
- `src/lib/cellar.ts` décide du rangement : région, puis couleur, puis étagère libre.
- `src/lib/sync.ts` échange avec Supabase : la modification la plus récente gagne.
- `src/data/guide.ts` donne les repères de garde, service, arômes et accords par appellation.
- `src/lib/scan.ts` lit une étiquette : par l'IA si le compte est connecté, sinon sur l'appareil (Tesseract).
- `src/data/appellations.ts` liste les appellations françaises et leur région.

## Mettre en ligne (GitHub Pages)

1. Dans GitHub : Settings > Pages > Source, choisir **GitHub Actions**.
2. Fusionner dans `main` : l'app se publie sur `https://maxlad47.github.io/ILVINO/`.
3. Sur iPhone, ouvrir l'adresse dans Safari, puis Partager > Sur l'écran d'accueil.

## Activer la synchronisation (Supabase)

1. Créer un projet sur supabase.com.
2. SQL Editor : coller le contenu de `supabase/schema.sql`, puis Run.
3. Authentication, modèles d'e-mail « Magic Link » et « Confirm signup » : ajouter `{{ .Token }}` dans le texte.
   Sans cela, l'e-mail contient un lien et non le code demandé par l'app.
4. Dans GitHub : Settings > Secrets and variables > Actions > **Variables**, créer
   `SUPABASE_URL` (l'URL du projet) et `SUPABASE_PUBLISHABLE_KEY` (la clé publique).
5. Relancer la publication.

## Activer la lecture par IA

Après la synchronisation, depuis le site Supabase (possible sur téléphone) :

1. Edge Functions > Secrets : ajouter `ANTHROPIC_API_KEY` (clé créée sur platform.claude.com) et `ILVINO_EMAILS` (l'adresse du compte ILVINO).
2. Edge Functions > Deploy a new function > Via Editor : la nommer `lire-etiquette`, coller
   `supabase/functions/lire-etiquette/index.ts`, puis déployer.
3. Dans ses réglages, désactiver « Verify JWT » : la fonction vérifie elle-même le compte et l'adresse.

Seules les adresses de `ILVINO_EMAILS` peuvent l'utiliser. La photo est alors envoyée à Anthropic.

La clé secrète (`service_role` ou `sb_secret_…`) ne doit jamais figurer dans l'app ni dans ce dépôt public.
