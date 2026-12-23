@AGENTS.md

Charte et guide : https://panamedev.fr/branding/ , à relire avant toute tâche sur l'interface, les textes, les pages légales, le README ou le store.

Sauvegarde : commit et push à la fin de chaque tâche, jamais de secrets (charte, section 16).

Le dépôt est **public**. Procédures (build, publication, serveur, données) : `docs/notes-techniques.md`. Interface : `docs/guide-graphique.md`.

## Décisions

### Travail et échanges
- Réponses courtes, en français simple, sans jargon (ne pas citer `tsc` : dire « testé » ou « pas testé sur ton téléphone »).
- Pas de retour sur un point d'interface = accepté ; le noter « pas de retour », jamais « validé » ou « testé ».
- Pousser sur la branche de travail est permis sans demander. Publier (page sur `main`, serveur, Play Console, étiquette, notification réelle) demande un accord.
- Ne pas lancer le serveur de développement sans prévenir (il sature le PC). Remettre les réglages du téléphone comme avant après un test.
- `.expo/settings.json` ne se commite pas.

### Versions et changelog
- La suite de la 3.3 est la série 3.4, pas la 4.0.0. La branche `4.0.0` (Scanner Navigo NFC, 5 onglets) est une réserve à porter à la main.
- 3.4.0 « Emmental » ; 3.4.1 publiée ; 3.4.2 en préparation (versionCode de départ 304020).
- **Chaque AAB prend un nouveau versionCode**, même si le précédent n'a pas été envoyé.
- Ajouter les puces au changelog au fil du travail (`app/changelogs.ts`, tutoiement) sans réécrire celles de l'auteur.
- Les « Correction d'un bug … » vont à la fin, seulement si le bug existait dans la version publiée.
- `codename` seulement sur la version qui change de nom. « Quoi de neuf » (`app/whatsnew.ts`) seulement pour les grosses versions.
- L'easter egg ne se mentionne jamais au changelog.
- Version à synchroniser : `app/app.config.js` (version et versionCode), `app/package.json`, `app/changelogs.ts`.

### Produit
- Grand Paname a sa propre direction artistique (voir le guide graphique).
- Au plus 3 flous natifs visibles sur la carte (au-delà, plantage) ; pas de flou sur les éléments répétés.
- Le formulaire de signalement est natif (API Tool Proj) et ne propose que « bug ».
- « Couleurs du système » reste un réglage bêta, désactivé par défaut.
- Notifications : simulation pour tester, jamais d'envoi réel sans demande.
- Bêta : test fermé Play Console avec un groupe Google (page `docs/beta.html`, pas encore publiée).
