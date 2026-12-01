// Cas réels du 1er décembre 2026 : numéros d'incident qui changent et annonces de bus rattachées aux lignes voisines.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { alertesActuelles, trierNouvelles, composerMessages } = createRequire(import.meta.url)('../../functions/alertes-trafic.js');

const annonce = (id, niveau = 'perturbe', ligne = 'A') => ({ id, gravite: 'PERTURBEE', lignes: new Map([[ligne, { id: ligne, code: 'A', mode: 'RapidTransit', niveau }]]) });
const fr = (titre, detail, disruptionId, etiquette = 'Trafic fortement perturbé') => ({ titre, detail, disruptionId, etiquette });

// Rejoue des passages ; renvoie les notifications composées pour un abonné de la ligne (réglage « toutes »).
function suivi(ligne = 'A') {
  let memoire = {}, attente = {}, t = 1_000_000;
  const textes = new Map();
  const jouer = (neuves, { actives = neuves.map(x => x[0]), minutes = 2 } = {}) => {
    t += minutes * 60_000;
    for (const [a, texte] of neuves) textes.set(a.id, texte);
    const r = trierNouvelles({ nouvelles: neuves.map(x => x[0]), alertes: new Map(actives.map(a => [a.id, a])), francais: textes, suivies: new Set([ligne]), memoire, attente, maintenant: t });
    memoire = JSON.parse(JSON.stringify(r.memoire)); attente = r.attente;   // la mémoire passe par la base
    return composerMessages(r.aEnvoyer, [ligne], textes, 'toutes');
  };
  return jouer;
}

const INTERROMPU = fr('RER A : Neuilly-Plaisance Noisy-le-Grand-M. trafic interrompu',
  "Le trafic est interrompu entre Neuilly-Plaisance et Noisy-le-Grand-Mt-d'Est dans les 2 sens jusqu'à 16h30 et perturbé sur le reste de la ligne.\nMotif : affaires oubliées à Bry sur Marne.", 'e0db0bbe');
const SUITE = fr('RER A : Nanterre-Préfectu -> Poissy trafic perturbé',
  'Le trafic est perturbé de Nanterre Préfecture vers Poissy.\nMotif : affaires oubliées en gare de Bry sur Marne (Incident terminé)', '9e78d7d5');

test('RER A : le même événement sous un nouveau numéro remplace la notification au lieu de s ajouter', () => {
  const passage = suivi();
  const a = annonce('a'), b = annonce('b');
  const [premiere] = passage([[a, INTERROMPU]]);
  const [seconde] = passage([[b, SUITE]], { actives: [b], minutes: 18 });
  assert.equal(premiere.tag, 'trafic-A-e0db0bbe');
  assert.equal(seconde.tag, premiere.tag);
});

test('les titres suivent le texte de l annonce quand l étiquette IDFM est générale', () => {
  const titre = texte => composerMessages([annonce('a')], ['A'], new Map([['a', texte]]), 'toutes')[0].title;
  assert.equal(titre(INTERROMPU), 'RER A : trafic interrompu');
  assert.equal(titre(SUITE), 'RER A : trafic perturbé');
  // « RER A : perturbations » : c'est la première phrase du détail qui dit l'état.
  assert.equal(titre(fr('RER A : perturbations', 'Le trafic est perturbé de La Défense vers Poissy.', 'x')), 'RER A : trafic perturbé');
  // Une étiquette précise est gardée ; sans état dans le texte, l'étiquette générale aussi.
  assert.equal(titre(fr('RER A : trafic perturbé', '', 'x', 'Reprise progressive / trafic reste perturbé')), 'RER A : reprise progressive / trafic reste perturbé');
  assert.equal(titre(fr('Panne de train', '', 'x')), 'RER A : trafic fortement perturbé');
  // 18:56 : trafic interrompu étiqueté « Arrêt(s) non desservi(s) ».
  assert.equal(titre(fr('RER A : La Défense Auber trafic interrompu', "Le trafic est interrompu entre La Défense et Auber dans les 2 sens jusqu'à 20h.", 'x', 'Arrêt(s) non desservi(s)')), 'RER A : trafic interrompu');
  // De vrais arrêts non desservis gardent leur titre, comme une reprise.
  assert.equal(titre(fr('RER A : arrêt non desservi', 'La gare d Auber n est pas desservie.', 'x', 'Arrêt(s) non desservi(s)')), 'RER A : arrêt(s) non desservi(s)');
  assert.equal(titre(fr('RER A : reprise', 'Le trafic reste interrompu à Auber.', 'x', 'Reprise progressive / trafic reste perturbé')), 'RER A : reprise progressive / trafic reste perturbé');
});

test('un autre motif, un motif vague ou un motif trop ancien : deux incidents distincts', () => {
  const cas = (motif1, motif2, minutes) => {
    const passage = suivi();
    const a = annonce('a'), b = annonce('b');
    const [x] = passage([[a, fr('RER A : trafic perturbé', `Vers Poissy.\nMotif : ${motif1}.`, 'n1')]]);
    const [y] = passage([[b, fr('RER A : trafic perturbé', `Vers Chessy.\nMotif : ${motif2}.`, 'n2')]], { actives: [b], minutes });
    return [x.tag, y.tag];
  };
  assert.deepEqual(cas('panne d un train à Noisy le Grand', 'panne d un train à Houilles Carrières', 10), ['trafic-A-n1', 'trafic-A-n2']);
  assert.deepEqual(cas('manifestation', 'manifestation', 10), ['trafic-A-n1', 'trafic-A-n2']);
  assert.deepEqual(cas('affaires oubliées à Bry sur Marne', 'affaires oubliées à Bry sur Marne', 120), ['trafic-A-n1', 'trafic-A-n2']);
});

const DEVIATION = (reprise, debut = 'Rungis') => fr('Bus 67 : Manifestation - Arrêt(s) non desservi(s)',
  `La ligne 67 est déviée : les arrêts situés entre ${debut} et Saint-Marcel - Jeanne d'Arc ne sont plus desservis en direction de Palais Royal – Musée du Louvre. Reprise estimée : ${reprise}. Raison : manifestation.`,
  `d-${reprise}-${debut}`, 'Arrêt(s) non desservi(s)');

test('bus 67 : un texte identique sous un autre numéro n est pas renvoyé, même avec une nouvelle heure de reprise', () => {
  const passage = suivi();
  const a = annonce('a'), jumelle = annonce('j'), plusTard = annonce('t'), autre = annonce('o');
  assert.equal(passage([[a, DEVIATION('21h01')], [jumelle, { ...DEVIATION('21h01'), disruptionId: 'autre-numero' }]]).length, 1);
  assert.equal(passage([[plusTard, DEVIATION('16h20')]], { actives: [plusTard], minutes: 150 }).length, 0);
  // Un autre tronçon est une autre information.
  assert.equal(passage([[autre, DEVIATION('16h20', 'Cuvier')]], { actives: [plusTard, autre] }).length, 1);
});

test('des horaires de trains différents ne sont pas confondus', () => {
  const suppression = (heure, n) => fr('RER A : Poissy - Maisons-Laffitte : suppression',
    `Train supprimé : le train de ${heure} au départ de Poissy ne circulera pas, risque d'affluence à bord du train suivant.`, n, 'Trafic perturbé');
  const passage = suivi();
  assert.equal(passage([[annonce('a'), suppression('06h29', 'n1')]]).length, 1);
  assert.equal(passage([[annonce('b'), suppression('07h41', 'n2')]], { minutes: 60 }).length, 1);
});

// Données comme celles d'IDFM : l'annonce du 87 est aussi posée sur un arrêt partagé avec le 67.
const p = n => String(n).padStart(2, '0');
const date = d => `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}T${p(d.getUTCHours())}0000`;
const PERIODE = [{ begin: date(new Date(Date.now() - 86_400_000)), end: date(new Date(Date.now() + 86_400_000)) }];
const reseau = (titre, lignes) => ({
  disruptions: [{ id: 'd', cause: 'PERTURBATION', severity: 'BLOQUANTE', applicationPeriods: PERIODE, title: titre }],
  lines: lignes.map(([code, type = 'stop_point', mode = 'Bus']) => ({ id: `L${code}`, shortName: code, mode, impactedObjects: [{ type, disruptionIds: ['d'] }] })),
});
const touchees = b => [...(alertesActuelles(b).get('d')?.lignes.keys() || [])].sort();

test('l annonce d un bus ne part pas aux autres bus qui partagent seulement l arrêt', () => {
  assert.deepEqual(touchees(reseau('Bus 87 : Manifestation - Arrêt(s) non desservi(s)', [['87'], ['67'], ['89']])), ['L87']);
  assert.deepEqual(touchees(reseau('Bus 391: Incident on public roads - Stop (s) not served', [['391'], ['197'], ['N14']])), ['L391']);
});

test('on ne retire rien en cas de doute', () => {
  // Le bus nommé n'est pas dans les lignes touchées.
  assert.deepEqual(touchees(reseau('Bus 87 : arrêt non desservi', [['67'], ['89']])), ['L67', 'L89']);
  // Titre sans bus nommé, ou plusieurs bus nommés.
  assert.deepEqual(touchees(reseau('Arrêt non desservi', [['87'], ['67']])), ['L67', 'L87']);
  assert.deepEqual(touchees(reseau('Bus 87, 67 : arrêt non desservi', [['87'], ['67'], ['89']])), ['L67', 'L87']);
  // Une ligne visée en entier, ou qui n'est pas un bus, est gardée.
  assert.deepEqual(touchees(reseau('Bus 87 : déviation', [['87'], ['67', 'line'], ['6', 'stop_point', 'Metro']])), ['L6', 'L67', 'L87']);
});
