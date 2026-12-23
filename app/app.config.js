// app.config.js plutôt qu'app.json : on a besoin de logique dynamique pour
// distinguer le build "dev" (installé à côté de la version publique sur le
// téléphone, avec son propre identifiant d'app) du build de production.
//
// On lit APP_VARIANT (défini explicitement dans eas.json → env pour chaque
// profil), PAS EAS_BUILD_PROFILE : ce dernier est une variable d'environnement
// interne à l'EAS CLI, invisible pour l'outil de "fingerprint" qu'EAS utilise
// pour décider de réutiliser ou non un build/prebuild en cache. Comme le
// contenu des fichiers ne changeait jamais entre un build dev et un build
// prod (seule EAS_BUILD_PROFILE différait), EAS considérait les deux comme
// identiques et réutilisait le même dossier android/ (et les mêmes
// credentials) entre les deux — d'où des builds de prod signés/packagés
// comme des builds dev. APP_VARIANT étant une valeur littérale dans
// eas.json, elle fait bien partie de l'empreinte du projet.
const IS_DEV = process.env.APP_VARIANT !== 'production';

const BASE_ID = 'fun.grandpaname.app';
const APP_ID = IS_DEV ? `${BASE_ID}.dev` : BASE_ID;

export default {
  expo: {
    name: IS_DEV ? 'Grand Paname Dev' : 'Grand Paname',
    slug: 'grand-paname',
    version: '3.4.2',
    // Pas de verrou statique ici : l'orientation est libre partout, y
    // compris sur téléphone (paysage supporté depuis la 3.3.1, panneau
    // Favoris/Trafic permanent — voir responsive.ts), géré au runtime via
    // useAdaptiveOrientationLock() dans App.tsx.
    icon: './assets/icon.png',
    userInterfaceStyle: 'automatic',
    newArchEnabled: true,
    splash: {
      image: './assets/splash_icon.png',
      resizeMode: 'contain',
      backgroundColor: '#ffffff',
    },
    ios: {
      supportsTablet: true,
      bundleIdentifier: APP_ID,
      infoPlist: {
        NSLocationWhenInUseUsageDescription: 'Grand Paname utilise votre position pour afficher les gares et arrêts proches.',
        NSLocationAlwaysAndWhenInUseUsageDescription: 'Grand Paname utilise votre position pour afficher les gares et arrêts proches.',
        ITSAppUsesNonExemptEncryption: false,
      },
    },
    android: {
      // Play Console exige un versionCode strictement supérieur à chaque
      // upload, même quand le nom de version change. Le re-upload de la
      // 3.2.0 avait utilisé un schéma étendu (302001 = 30200*10 + 1, voir
      // git blame) pour rester au-dessus du calcul standard sans bump de
      // nom — on adopte donc ce schéma de façon permanente désormais :
      // versionCode = (major*10000+minor*100+patch)*10 + n° d'upload de
      // cette version (0 pour le premier). 3.2.1 → 30201*10+0 = 302010.
      // Piège vécu : revenir naïvement au calcul standard (30201) est
      // PLUS PETIT que 302001 déjà utilisé pour 3.2.0 → Play Console
      // refuse le déploiement ("aucun utilisateur actuel ne peut mettre à
      // jour"). Toujours vérifier contre le dernier code réellement publié,
      // pas juste recalculer depuis le nom de version. 3.2.2 → 30202*10+0.
      // 3.3.0 → 30300*10+0. 3.3.1 → 30301*10+0 (jamais publiée au-delà des
      // testeurs internes — bug critique, carte injouable, voir git log).
      // 3.3.2 → 30302*10+0 pour le premier build (jamais publié non plus —
      // tuiles de carte cassées par la fermeture de l'accès anonyme CARTO).
      // Fix inclus sans changer le nom de version : re-upload sous le même
      // nom "3.3.2", donc numéro d'upload 1 au lieu de 0 → 30302*10+1.
      // 3.3.3 → 30303*10+0. 3.4.0 → 304000 (premier build), 304001 (version testée sur le Play Store), 304002 (version définitive « Emmental ») : changer le code À CHAQUE nouvel AAB, même si le précédent n'a pas été publié.
      versionCode: 304020,
      // google-services.json est gitignore (pas commité) donc EAS Build ne le
      // voit pas nativement — on le fournit via une variable d'environnement
      // EAS de type "fichier" (GOOGLE_SERVICES_JSON), qui pointe vers un
      // chemin temporaire au moment du build. En local, on retombe sur le
      // fichier du repo.
      googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? './google-services.json',
      adaptiveIcon: {
        foregroundImage: './assets/adaptive-icon.png',
        backgroundColor: '#ffffff',
        monochromeImage: './assets/android-icon-monochrome.png',
      },
      // Retiré (SDK 55+) : edge-to-edge est désormais toujours actif nativement,
      // l'option de config n'existe plus.
      // Retour prédictif (Android 13+) : nécessaire pour recevoir la progression du geste (module local
      // modules/retour-predictif, voir retourPredictif.ts). Demande une nouvelle construction native.
      predictiveBackGestureEnabled: true,
      package: APP_ID,
      permissions: [
        'android.permission.ACCESS_FINE_LOCATION',
        'android.permission.ACCESS_COARSE_LOCATION',
        'android.permission.MODIFY_AUDIO_SETTINGS',
      ],
    },
    web: {
      favicon: './assets/favicon.png',
    },
    plugins: [
      'expo-font',
      'expo-video',
      'expo-image',
      'expo-status-bar',
      'expo-asset',
      [
        'expo-audio',
        {
          microphonePermission: false,
          recordAudioAndroid: false,
        },
      ],
      [
        // Choix d'une capture pour un signalement : sélecteur de photos du système, ni caméra ni micro.
        'expo-image-picker',
        { cameraPermission: false, microphonePermission: false },
      ],
      'react-native-nfc-manager',
      './plugins/withRemoveMicPermission',
      './plugins/withCutoutShortEdges',
      [
        'expo-build-properties',
        {
          android: {
            enableMultiDex: true,
            enableProguardInReleaseBuilds: true,
            enableShrinkResourcesInReleaseBuilds: true,
          },
        },
      ],
      [
        'expo-location',
        {
          locationAlwaysAndWhenInUsePermission: 'Grand Paname utilise votre position pour afficher les gares et arrêts proches.',
        },
      ],
      [
        'expo-notifications',
        {
          // Petite icône de la barre d'état : silhouette BLANCHE sur fond transparent (96 × 96), seule forme que
          // Android accepte pour une icône de notification (une image colorée devient un carré blanc).
          // `color` : teinte de l'icône dans le volet des notifications (le bleu de l'app).
          icon: './assets/notification-icon.png',
          color: '#3498db',
          // Une notification sans catégorie précise atterrit dans « Autres »
          // (id `default`) plutôt que dans la catégorie « Miscellaneous » que la
          // bibliothèque crée sinon toute seule. Demande un nouveau build natif.
          defaultChannel: 'default',
        },
      ],
    ],
    extra: {
      eas: {
        projectId: '5cdd5f6c-cf74-4b17-8c74-c347c0b6e301',
      },
    },
  },
};
