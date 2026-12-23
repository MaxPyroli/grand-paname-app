# Notes techniques

Ce qu'il faut pour reprendre le projet sur une autre machine. Aucun secret ici.

## Fichiers à remettre à la main (jamais dans le dépôt)

| Fichier | Contenu |
|---|---|
| `app/.env` | `EXPO_PUBLIC_APP_URL`, `EXPO_PUBLIC_NAVITIA_KEY` (PRIM), `EXPO_PUBLIC_CARTO_API_KEY`, `EXPO_PUBLIC_SIGNALEMENT_JETON`, `EXPO_PUBLIC_SIGNALEMENT_CLE` |
| `app/@maxpyroli__grand-paname.jks` | Clé de signature Android (et ses mots de passe) |
| `app/google-services.json` | Configuration Firebase Android |
| `firebase-service-account.json` | Compte de service (notifications, outils de `scripts/`) |

Les secrets du serveur sont réglés chez Cloudflare.

## Construire l'AAB de production (Windows)

Pas de `eas build --local` sous Windows. JDK 17 et SDK Android requis. Depuis `app/` :

1. `APP_VARIANT=production npx expo prebuild --platform android --clean` (sans la variable, le paquet est la variante `.dev`).
2. Vérifier `applicationId` = `fun.grandpaname.app` dans `android/app/build.gradle`.
3. Construire avec `scripts/construire-aab.ps1` (les mots de passe se saisissent au clavier).
4. Vérifier le paquet et la signature (`keytool -printcert -jarfile app-release.aab`).
5. Copier dans `archive/Grand-Paname-<version>.aab` (ajouter `-<versionCode>` à tous les fichiers d'une version construite plusieurs fois).
6. Déposer à la main dans la Play Console, puis supprimer `app/android/`.

Pièges :
- Un `app/android/` resté en place fait lire le mauvais identifiant à `eas credentials` : le supprimer avant, et ne jamais conclure qu'une clé est perdue sans avoir vérifié.
- `.easignore` remplace entièrement `.gitignore` pour EAS.
- « Erreur lors de l'importation de l'AAB » dans la Play Console : désactiver la traduction automatique du navigateur.

## App de développement

Lancer Metro dans `app/`, puis `adb reverse tcp:8081 tcp:8081` et ouvrir :
`adb shell am start -a android.intent.action.VIEW -d "exp+grand-paname://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8081" fun.grandpaname.app.dev`

## Serveur et notifications

- Alertes trafic : Worker Cloudflare (`cloudflare/`). Tout déploiement passe **les deux** options : `--var ENVOI_REEL:1 --var NOTIFIER_DEV:1`.
- Envoi manuel : `scripts/notifications-ui.js` (case « simulation » pour tester). Canaux : `trafic`, `maj`, `default`.

## Données

- Lignes 15 à 18 : jeux IDFM `projets_lignes_idf` et `projets_arrets_idf` ; `node scripts/preparer-gpe.js` régénère `app/assets/gpe-traces.json`. Dates : calendrier SGP, à mettre à jour dans `app/gpe.ts` **et** dans le script.
- Sorties de gare : `stop_area:IDFM:<n>` = `zdcid` → `zones-d-arrets` → `relations-acces` → `acces`. Ne pas chercher par distance, sauf en secours.
- Tuiles CARTO : clé obligatoire, chemin `/rastertiles/…?key=`.

## Animations et retour prédictif

- `Animated.timing` tourne à 60 images par seconde : utiliser un ressort ou Reanimated pour le 120 Hz.
- Retour prédictif Android : l'option Expo ne suffit pas ; module local `app/modules/systeme-android` et `app/retourPredictif.ts`. Toute modification demande de reconstruire l'app.
