# Brouillon de changelog — branche 4.0.0 (en cours, rien commité)

- Correction d'aiguillage : ce travail avait été fait par erreur sur `3.3.0` (les deux branches
  pointaient sur le même commit, donc rien ne s'en distinguait) — tout a été déplacé sur `4.0.0`
  via `git stash` + `checkout` + `pop`, qui reste propre (juste son commit icônes/police GrandParis).
- Numéro de version corrigé en conséquence : `app.config.js` et `package.json` passent à **4.0.0**
  (versionCode 302020 → 400000). Codename inchangé ("Comté") — il ne change qu'aux bumps de version
  majeure, ce qui est justement le cas ici, mais un nouveau nom n'a pas encore été choisi. Entrée
  `changelogs.ts` volontairement pas encore ajoutée — viendra avec le reste au moment du récap final.

> Notes techniques au fil de l'eau, pas encore reformulées en langage utilisateur.
> À distiller dans `app/changelogs.ts` une fois la branche prête à être commitée/publiée.

## Scanner Navigo (NFC)

- Intégration du lecteur NFC Navigo (Grand Paname Reader) : lecture/décodage des passes
  Calypso (contrats, validations, incidents), support Passe Rigide / Navigo Easy / Passe Souple.
- Diagnostiqué et documenté : les passes virtuels (Google/Apple Wallet) sont bloqués par
  sécurité au niveau de l'émulation (pas un bug de l'app).
- Statut contrat distinct de ce qui est simplement écrit sur la puce (expiré / pas encore actif /
  épuisé / actif), avec caveat honnête sur le nombre de tickets à l'unité (champ pas fiable,
  vérifié sur carte réelle — pas de faux chiffre affiché).
- Erreurs NFC traduites en messages compréhensibles (passe retiré trop tôt, erreur de
  communication, etc.) au lieu du message technique brut.
- Annulation du scan (bouton dédié) + timeout automatique à 20s.
- Vibrations distinctes : détection du passe, succès, timeout, erreur (pas sur annulation
  volontaire).
- Écran d'attente / lecture en cours / échec unifiés (même position du logo, pas de saut visuel),
  logo en rouge sur échec.
- Redesign des résultats de scan : cartes de contrats avec pastille de statut colorée
  (grisées si expiré/épuisé), historique validations+incidents fusionné et trié
  chronologiquement (plus récent en haut), titres de section propres.
- Mode dump/dev remplacé par un interrupteur (visible seulement si le mode dev de l'app est actif).
- **Scanner caché par défaut** : accessible via un réglage "Scanner Navigo (bêta)" dans
  Paramètres > Avancé. Badge "BÊTA" à côté du titre sur la page.

## Refonte de la navigation (5 onglets)

- Barre de navigation étendue de 3 à 5 onglets : Bientôt (placeholder) / Favoris / Accueil /
  Trafic / Scanner.
- Favoris et Trafic restent des tiroirs qui glissent par-dessus la carte (comme avant).
- Bientôt et Scanner sont maintenant de "vraies pages" plein écran (overlay dans le même arbre
  React, pas un `<Modal>` natif — évitait un flash blanc et une barre de nav dupliquée).
- La barre de navigation reste visible et utilisable en permanence, y compris sur ces pages.
- Bientôt et Scanner masqués tant que le réglage bêta n'est pas activé (symétrie).
- Bouton retour dédié retiré des pages plein écran (redondant avec la barre de nav toujours visible).
- Barre de recherche masquée automatiquement hors de l'onglet Accueil (gain de place dans les tiroirs).
- Tiroirs Favoris/Trafic agrandis (plus besoin de réserver la place de la barre de recherche).

## Système d'icônes

- Icône info-trafic ajoutée (mono + couleur).
- Icônes Avancer/Reculer/Valider/Quitter ajoutées, fidèles au tracé original fourni par
  l'utilisateur (recentrées dans le viewBox standard, pas redessinées).
- Remplacement de tous les caractères texte/emoji faisant office d'icônes (✕, ›, ‹, ˅) par
  les vraies icônes SVG, dans toute l'app (Paramètres, favoris, recherche, panneau de gare, tuto).

## Composants "moteur" partagés (nouveaux fichiers)

- `PanelHeader.tsx` / `PanelLayout.tsx` — gabarit commun des volets latéraux (header, actions,
  contenu, footer), avec support d'alignement de titre (`headerAlign`) et badge de titre
  (`titleBadge`).
- `PanelEmptyState.tsx` — état vide standard.
- `Fade.tsx` — `FadeTop`/`FadeBottom` extraits de App.tsx, réutilisables.
- `TabBar.tsx` — barre de navigation extraite, réutilisable partout, avec `showExtraTabs`.
- `FullPageModal.tsx` — moteur des pages plein écran non-tiroir.
- `PillButton.tsx` — bouton pastille réutilisable (utilisé pour "Modifier" dans Favoris).

## Favoris

- Titre "Mes Favoris" aligné à droite (vers le centre de l'écran), symétrique avec Trafic aligné
  à gauche ; icônes agrandies, couleurs habituelles restaurées (étoile jaune).
- Bouton "Modifier" restylé en pastille (`PillButton`), header vertical centré.
- **Icônes de mode de transport** (Train/RER/Métro/Tram...) affichées à côté de chaque favori,
  bus volontairement exclu (trop systématique pour être informatif). Récupérées immédiatement à
  l'ajout depuis le panneau de gare (déjà en mémoire), ou récupérées puis mises en cache pour les
  favoris plus anciens / ajoutés depuis la recherche.

## Autres

- Header des volets centré verticalement (bénéficie aussi au switch dev de Scanner).

---
*Dernière mise à jour : au fil des changements de cette session — voir aussi `git status`/`git diff`
sur la branche `4.0.0` tant que rien n'est commité.*
