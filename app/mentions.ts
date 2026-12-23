// Mentions légales et crédits (Paramètres → « Mentions légales et crédits »). Tout ce que l'app utilise et doit citer :
// à compléter dès qu'une source, une bibliothèque ou un fond de carte s'ajoute. Voir docs/guide-graphique.md.
export type Mention = { titre: string; texte: string; lien?: string; libelleLien?: string };
export type SectionMentions = { titre: string; mentions: Mention[] };

export const DATE_MENTIONS = '2 décembre 2026';
export const URL_CONFIDENTIALITE = 'https://maxpyroli.github.io/grand-paname-app/confidentialite.html';

export const SECTIONS_MENTIONS: SectionMentions[] = [
  {
    titre: 'Éditeur',
    mentions: [
      {
        titre: 'Paname Dev',
        texte: 'Grand Paname est éditée par Paname Dev. © 2026 Paname Dev. Conçue et codée avec Claude, par Anthropic.',
        lien: 'mailto:contact@panamedev.fr', libelleLien: 'contact@panamedev.fr',
      },
      {
        titre: 'Application indépendante',
        texte: "Grand Paname n'est affiliée ni à Île-de-France Mobilités, ni à la RATP, ni à la SNCF, ni à la Société des grands projets.",
      },
    ],
  },
  {
    titre: 'Données de transport',
    mentions: [
      {
        titre: 'Île-de-France Mobilités · PRIM',
        texte: 'Horaires, perturbations et arrêts, fournis par la plateforme PRIM d’Île-de-France Mobilités.',
        lien: 'https://prim.iledefrance-mobilites.fr/', libelleLien: 'prim.iledefrance-mobilites.fr',
      },
      {
        titre: 'Île-de-France Mobilités · données ouvertes',
        texte: 'Tracés et gares des lignes en projet (jeux « Lignes de transport en projet en Île-de-France » et « Gares, stations et pôles d’échanges multimodaux en projet »), mis à jour le 31 août 2026. Licence Ouverte (Etalab).',
        lien: 'https://data.iledefrance-mobilites.fr/', libelleLien: 'data.iledefrance-mobilites.fr',
      },
      {
        titre: 'Société des grands projets',
        texte: 'Calendrier de mise en service des lignes du Grand Paris Express (communiqué du 24 septembre 2026), susceptible d’évoluer.',
        lien: 'https://www.grandparisexpress.fr/', libelleLien: 'grandparisexpress.fr',
      },
    ],
  },
  {
    titre: 'Carte',
    mentions: [
      {
        titre: 'OpenStreetMap',
        texte: 'Données de carte © contributeurs d’OpenStreetMap, sous licence ODbL.',
        lien: 'https://www.openstreetmap.org/copyright', libelleLien: 'openstreetmap.org/copyright',
      },
      {
        titre: 'CARTO',
        texte: 'Fond de carte © CARTO.',
        lien: 'https://carto.com/attribution/index.html', libelleLien: 'carto.com/attribution',
      },
    ],
  },
  {
    titre: 'Typographie',
    mentions: [
      {
        titre: 'Typo Grand Paris',
        texte: 'Police de caractères © Grand Paris, proposée par la médiathèque d’Île-de-France Mobilités (utilisation interne et externe, tous supports).',
        lien: 'https://www.mediatheque.iledefrance-mobilites.fr/IDFM/category/1673', libelleLien: 'mediatheque.iledefrance-mobilites.fr',
      },
    ],
  },
  {
    titre: 'Marques et symboles',
    mentions: [
      {
        titre: 'Noms, logos et symboles de lignes',
        texte: 'Ils appartiennent à leurs propriétaires (Île-de-France Mobilités, RATP, SNCF…). Ils servent ici uniquement à identifier les lignes.',
      },
    ],
  },
  {
    titre: 'Logiciels libres',
    mentions: [
      { titre: 'Leaflet', texte: 'Affichage de la carte. © Vladimir Agafonkin, licence BSD 2-Clause.', lien: 'https://leafletjs.com/', libelleLien: 'leafletjs.com' },
      { titre: 'React et React Native', texte: 'Bases de l’application, licence MIT.', lien: 'https://reactnative.dev/', libelleLien: 'reactnative.dev' },
      { titre: 'Expo', texte: 'Outils et modules de l’application, licence MIT.', lien: 'https://expo.dev/', libelleLien: 'expo.dev' },
      {
        titre: 'Autres bibliothèques',
        texte: 'La liste complète des bibliothèques utilisées, avec leurs versions, est dans le code source de l’application.',
        lien: 'https://github.com/MaxPyroli/grand-paname-app', libelleLien: 'github.com/MaxPyroli/grand-paname-app',
      },
    ],
  },
  {
    titre: 'Avertissement',
    mentions: [
      {
        titre: 'Informations indicatives',
        texte: 'Les horaires, perturbations et calendriers affichés sont donnés à titre indicatif, sans garantie. En cas de doute, il faut se référer aux sources officielles des transporteurs.',
      },
    ],
  },
];
