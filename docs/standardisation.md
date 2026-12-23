# Standardisation de l'interface — pistes classées

Relevé du 02/12/2026 (agent, d'après le code de `app/`, hors fichiers de données). Les chiffres sont des comptages de motifs, à
refaire avant d'attaquer un chantier. Moteur déjà en place : `app/reglages/composants.tsx` (Paramètres), `PanelLayout` / `PanelHeader`
(volets), `surface.tsx` + `notifs.ts` (notifications et fenêtres), `Depliant`, `Selecteur`, `LigneReglage`, `Carte`, `Tuiles`
et, depuis le 02/12, `LigneTexte` (titre + texte + lien, première utilisation : Mentions légales).

## Fait
- `LigneTexte` dans `composants.tsx` (remplace la ligne faite à la main de `PageMentions`).
- Chantier 1, boutons et champs (02/12) : `app/controles.tsx` (`Bouton` grand 48 / moyen 40 / petit 32 en variantes principal, secondaire, discret ; `LienTexte` ; `Champ`). Remplace `ModalButton` (App.tsx), le bouton et le champ du signalement, les « Réessayer » (liste et détail du trafic), « Ouvrir les réglages » (alertes), les choix d'une notification et `PanelPillAction`. Corrige au passage le texte blanc fixe sur l'accent clair du thème sombre (noir désormais, comme le guide). **Restent à migrer** : le bouton « Suivant » du tutoriel (`TutoGuide`, 36 de haut sur verre) et les boutons de copie du scanner (`ScannerScreen`, dev).
- `ModalCard` s'adapte à l'écran (02/12) : hauteur maximale = écran moins barres et marges, contenu qui défile, `pied` toujours visible (boutons). Tâche #183.

## À faire, par ordre conseillé

| # | Chantier | Ce que montre le code | Gain | Effort / risque |
|---|---|---|---|---|
| 1 | **Boutons et champs** (`Bouton` principal / secondaire, `LienAccent`, `Champ`) | Trois boutons « pilule » faits chacun de leur côté (`FormulaireSignalement`, boutons des fenêtres dans `App.tsx` ~2133, `PanelPillAction`) ; un champ de saisie (`Champ`) seulement dans le signalement, 4 `TextInput` en tout | Même rendu, même retour au toucher, un seul endroit à régler | Faible : on déplace ce qui existe |
| 2 | **Mouvements** (`mouvements.ts`) | Le ressort commun (raideur 120, amortissement 15, masse 0,5) est recopié 9 fois ; 43 `Animated.timing` dont une dizaine déplacent des éléments (60 images/s sur écran 120 Hz, voir `reference_animations_120hz` en mémoire) | Fluidité à 120 Hz, une seule constante, aide `fermer`/ouvrir | Moyen : à vérifier à l'œil, écran par écran |
| 3 | **Couleurs sémantiques** dans `theme.ts` | 65 couleurs en dur, dont blanc ×60, vert `#22C55E` ×21, rouge `#E5493E` ×11, orange `#F97316` ×9 et `#F39C12` ×9, or `#F2B705` ×6 ; le guide dit « jamais de couleur en dur » | Trois thèmes (clair, sombre, OLED) toujours justes ; réglages en un point | Moyen : chaque couleur à vérifier dans les trois thèmes |
| 4 | **Échelle de textes** (`Texte` ou styles nommés) | 29 couples (police, taille) pour 14 tailles ; 148 `fontFamily` et 173 `fontSize` écrits à la main | Cohérence typographique ; titres, corps et légendes nommés | Élevé si fait partout : à faire par écrans, en commençant par les Paramètres et le signalement |
| 5 | **Arrondis** (`RAYON.*`) | 23 valeurs différentes pour 8 prévues par le guide (13, 15, 16, 18, 20, 22, 28, 30) ; les plus utilisées : 16 (×14), 13 (×12), 10 (×11) | Guide respecté, retouche globale facile | Faible à moyen |
| 6 | **Stockage** (`stockage.ts`) | 18 clés `@gp_…`, 37 appels à `AsyncStorage`, 12 `JSON.parse` écrits à la main | Lecture sûre partout (erreurs, valeur par défaut), liste unique des clés (utile pour l'effacement de données) | Faible |
| 7 | **Liens** (`ouvrirLien()`) | 6 `Linking.openURL`, dont 2 sans gestion d'erreur | Plus de refus silencieux ou d'erreur non gérée | Très faible |
| 8 | **Petits** : retour haptique (11 appels), indicateur de chargement (11), mise en page des pages plein écran | — | Mineur | Faible |

## Hors standardisation, mais lié
- `App.tsx` fait 3 800 lignes : `SettingsModal`, `AccueilScreen` et les fenêtres pourraient aller dans leurs fichiers (les Paramètres sont déjà
  en partie dans `reglages/`). Facilite tout ce qui précède.

## Règles à tenir
- Chaque composant partagé va dans `composants.tsx` (Paramètres) ou un fichier voisin, avec une phrase d'usage et sa première utilisation.
- Toute décision de design se note dans `docs/guide-graphique.md` ; le détail de la tâche dans `docs/journal-developpement.md`.
- Un chantier à la fois, vérifié sur téléphone dans les trois thèmes avant le suivant.

## Piste : Material 3 Expressive (02/12, à décider avec l'utilisateur)
- Mouvements : le chantier 2 peut suivre le modèle d'Android (ressort de déplacement + ressort d'effet sans rebond).
- `Bouton` : forme qui change légèrement à l'appui ; indicateur de chargement expressif à la place des 11 `ActivityIndicator`.
- Couleurs dynamiques (Material You, Android 12+) pour remplacer l'accent bleu : `MaterialColors` de `@expo/ui/jetpack-compose` (palette du fond d'écran, repli sur la palette de base ; `isDynamicColorAvailable`), ou `@pchmn/expo-material3-theme` ; module natif donc reconstruction de l'app dev. À dériver en jetons (`accent`, texte sur accent, `pillCenter`, `iconGareBg`…) pour les trois thèmes ; réglage « Couleurs du système » à prévoir ; le bleu `#3498db` en dur ailleurs (point de position de la carte, couleur des notifications dans `app.config.js`) à traiter.
- Composants Compose via `@expo/ui/jetpack-compose` (chaque composant dans un `Host`, Android seulement, API récente, liste vue pour la version 58 : à vérifier pour le SDK 57) : réservés à des cas isolés (ex. indicateur de chargement), pas pour remplacer nos boutons, cartes et surfaces en verre.

## Fait le 02/12 (suite)
- Couleurs du système (bêta) : voir docs/guide-graphique.md ; fichiers `couleursSysteme.ts`, `theme.ts` (`texteSurAccent`, `couleursSysteme`), `reglages/composants.tsx` (`Etiquette`, `badge`).
- Retour prédictif : `modules/retour-predictif` (Kotlin), `retourPredictif.ts`, `predictiveBackGestureEnabled: true` dans `app.config.js`. Constat : React Native 0.86 inscrit son propre rappel de retour, toujours actif (`ReactActivity.java`), donc activer l'option seule ne change rien de visible ; le module n'intercepte le geste que tant qu'un écran (Paramètres, signalement) est ouvert.
