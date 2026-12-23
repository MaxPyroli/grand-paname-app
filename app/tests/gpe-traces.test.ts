import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { OUVERTURES } from '../gpe.ts';

// Tracés des lignes 15 à 18 sur la carte (easter egg), produits par scripts/preparer-gpe.js.
const donnees = JSON.parse(readFileSync(new URL('../assets/gpe-traces.json', import.meta.url), 'utf8'));

test('les quatre lignes ont des tronçons et des gares, dans l Île-de-France', () => {
  assert.deepEqual(Object.keys(donnees.lignes).sort(), ['15', '16', '17', '18']);
  for (const [code, l] of Object.entries<any>(donnees.lignes)) {
    assert.match(l.couleur, /^#[0-9A-F]{6}$/i, code);
    assert.ok(l.sections.length >= 3 && l.gares.length >= 9, `ligne ${code}`);
    for (const s of l.sections) {
      assert.ok(s.pts.length >= 2);
      for (const [lat, lon] of s.pts) assert.ok(lat > 48.5 && lat < 49.1 && lon > 1.9 && lon < 2.8, `${code} ${lat},${lon}`);
    }
  }
});

test('chaque date affichée sur la carte figure dans le calendrier de gpe.ts', () => {
  for (const [code, l] of Object.entries<any>(donnees.lignes)) {
    for (const s of l.sections) assert.ok(OUVERTURES[code].some(t => t.includes(s.date)), `ligne ${code} : « ${s.date} » absente de gpe.ts`);
    for (const g of l.gares) assert.ok(OUVERTURES[code].some(t => t.includes(g.date)), `gare ${g.nom} : « ${g.date} »`);
  }
});

test('le fichier reste léger et cite ses sources', () => {
  assert.ok(readFileSync(new URL('../assets/gpe-traces.json', import.meta.url)).length < 60_000);
  assert.match(donnees.source, /Île-de-France Mobilités/);
});
