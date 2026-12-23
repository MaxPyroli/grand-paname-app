import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SECTIONS_MENTIONS } from '../mentions.ts';

test('mentions légales : chaque entrée a un titre et un texte, les liens sont sûrs', () => {
  assert.ok(SECTIONS_MENTIONS.length >= 5);
  const titres = new Set<string>();
  for (const s of SECTIONS_MENTIONS) {
    for (const m of s.mentions) {
      assert.ok(m.titre && m.texte, s.titre);
      assert.ok(!titres.has(m.titre), `doublon : ${m.titre}`);   // sert de clé d'affichage
      titres.add(m.titre);
      if (m.lien) assert.match(m.lien, /^(https:\/\/|mailto:contact@panamedev\.fr$)/);
    }
  }
});

test('mentions légales : les sources utilisées par l app sont citées', () => {
  const tout = JSON.stringify(SECTIONS_MENTIONS);
  for (const source of ['Île-de-France Mobilités', 'OpenStreetMap', 'CARTO', 'Société des grands projets', 'Typo Grand Paris', 'Leaflet', 'Paname Dev']) {
    assert.ok(tout.includes(source), source);
  }
});
