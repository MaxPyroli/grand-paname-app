import { test } from 'node:test';
import assert from 'node:assert/strict';
import { envoyerSignalement, corpsAvecInfos, emailValide, ErreurSignalement, DETAILS_MAX } from '../signalement.ts';

const ACCES = { jeton: 'jeton-de-test', cle: 'cle-de-test' };
const INFOS = 'Grand Paname 9.9.9 · Android 15';
const BASE = { type: 'bug' as const, titre: ' Ça plante ', details: 'Au lancement', email: '' };

function faux(reponses: { ok: boolean; corps?: unknown }[]) {
  const appels: { adresse: string; options: any }[] = [];
  const requete = (async (adresse: string, options: any) => {
    appels.push({ adresse, options });
    const r = reponses.shift()!;
    return { ok: r.ok, json: async () => r.corps };
  }) as unknown as typeof fetch;
  return { appels, requete };
}

test('un signalement sans image : un seul appel, infos jointes, numéro renvoyé', async () => {
  const { appels, requete } = faux([{ ok: true, corps: 42 }]);
  assert.equal(await envoyerSignalement(BASE, INFOS, ACCES, requete), 42);
  assert.equal(appels.length, 1);
  assert.ok(appels[0].adresse.endsWith('/rest/v1/rpc/submit_ticket'));
  assert.equal(appels[0].options.headers.apikey, 'cle-de-test');
  assert.deepEqual(JSON.parse(appels[0].options.body), {
    p_token: 'jeton-de-test', p_kind: 'bug', p_title: 'Ça plante', p_body: `Au lancement\n\n— ${INFOS}`, p_email: '', p_image: null,
  });
});

test('avec une image : elle est envoyée d abord, puis son chemin est joint au ticket', async () => {
  const { appels, requete } = faux([{ ok: true }, { ok: true, corps: 7 }]);
  await envoyerSignalement({ ...BASE, image: new Uint8Array([1, 2]) }, INFOS, ACCES, requete);
  assert.match(appels[0].adresse, /\/storage\/v1\/object\/ticket-images\/jeton-de-test\/[\w-]+\.jpg$/);
  assert.equal(appels[0].options.headers['Content-Type'], 'image/jpeg');
  assert.ok(appels[0].adresse.endsWith(JSON.parse(appels[1].options.body).p_image));
});

test('si l image ne part pas, aucun ticket n est envoyé', async () => {
  const { appels, requete } = faux([{ ok: false }]);
  await assert.rejects(envoyerSignalement({ ...BASE, image: new Uint8Array([1]) }, INFOS, ACCES, requete), /image n’a pas pu/);
  assert.equal(appels.length, 1);
});

test('titre vide ou e-mail incomplet : rien n est envoyé', async () => {
  const { appels, requete } = faux([]);
  await assert.rejects(envoyerSignalement({ ...BASE, titre: '  ' }, INFOS, ACCES, requete), ErreurSignalement);
  await assert.rejects(envoyerSignalement({ ...BASE, email: 'moi@' }, INFOS, ACCES, requete), /e-mail/);
  assert.equal(appels.length, 0);
  assert.ok(emailValide('a@b.fr'));
});

test('le refus du serveur est affiché tel quel, la panne réseau a son message', async () => {
  const { requete } = faux([{ ok: false, corps: { message: 'Ce formulaire est fermé.' } }]);
  await assert.rejects(envoyerSignalement(BASE, INFOS, ACCES, requete), /Ce formulaire est fermé\./);
  const panne = (async () => { throw new TypeError('Network request failed'); }) as unknown as typeof fetch;
  await assert.rejects(envoyerSignalement(BASE, INFOS, ACCES, panne), /Vérifie ta connexion/);
});

test('les infos tiennent toujours dans la limite du serveur', () => {
  assert.equal(corpsAvecInfos('', INFOS), `— ${INFOS}`);
  const long = corpsAvecInfos('a'.repeat(9000), INFOS);
  assert.equal(long.length, DETAILS_MAX);
  assert.ok(long.endsWith(INFOS));
});
