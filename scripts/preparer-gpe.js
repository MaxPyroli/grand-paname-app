// Prépare les tracés des lignes 15 à 18 du Grand Paris Express pour la carte (easter egg), dans app/assets/gpe-traces.json.
// SOURCES (Licence Ouverte Etalab) : jeux « Lignes de transport en projet en Île-de-France » (projets_lignes_idf) et
// « Gares, stations et pôles d'échanges multimodaux en projet en Île-de-France » (projets_arrets_idf), publiés par
// Île-de-France Mobilités sur data.iledefrance-mobilites.fr. DATES : calendrier de la Société des grands projets du
// 24 septembre 2026 (voir app/gpe.ts), qui prime sur les dates du jeu d'IDFM, plus anciennes.
//
// Usage :  node preparer-gpe.js        (écrit app/assets/gpe-traces.json ; à refaire quand le calendrier change)
// Rien d'autre n'est écrit ni envoyé : seulement deux lectures publiques.

const fs = require('fs');
const path = require('path');

const BASE = 'https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets/';
const SORTIE = path.join(__dirname, '..', 'app', 'assets', 'gpe-traces.json');

// ── Calendrier : date de mise en service de chaque gare, d'après les tronçons du calendrier (noms normalisés, « contient ») ──
const D = {
  dec2026: { texte: 'décembre 2026', ordre: 2026.95 },
  aut2027: { texte: 'automne 2027', ordre: 2027.75 },
  aut2028: { texte: 'automne 2028', ordre: 2028.75 },
  aut2029: { texte: 'automne 2029', ordre: 2029.75 },
  an2030: { texte: '2030', ordre: 2030.5 },
  fin2030: { texte: 'fin 2030', ordre: 2030.9 },
  an2031: { texte: '2031', ordre: 2031.5 },
};
const CALENDRIER = {
  '15': {
    couleur: '#A50034', defaut: D.an2031,
    gares: [[D.aut2027, ['pont de sevres', 'issy rer', 'fort d issy', 'chatillon', 'bagneux', 'arcueil', 'gustave roussy', 'villejuif louis aragon', 'vitry centre',
      'les ardoines', 'vert de maisons', 'creteil l echat', 'saint maur creteil', 'champigny centre', 'bry villiers champigny', 'noisy champs']]],
  },
  '16': {
    couleur: '#FF82B4', defaut: D.aut2029,
    gares: [[D.aut2028, ['saint denis pleyel', 'courneuve six routes', '=le bourget', 'le blanc mesnil']]],
  },
  '17': {
    couleur: '#D2D200', defaut: D.fin2030,
    gares: [
      [D.aut2028, ['saint denis pleyel', 'courneuve six routes', '=le bourget', 'le bourget aeroport']],
      [D.aut2029, ['triangle de gonesse', 'parc des expositions']],
    ],
  },
  '18': {
    couleur: '#00A092', defaut: D.an2030,
    gares: [
      [D.dec2026, ['massy palaiseau', 'polytechnique', 'universite paris saclay', 'christ de saclay']],
      [D.aut2027, ['massy opera', 'antonypole', 'orly']],
    ],
  },
};

const normaliser = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function dateGare(code, nom) {
  const n = normaliser(nom);
  for (const [date, motifs] of CALENDRIER[code].gares) {
    if (motifs.some(m => (m.startsWith('=') ? n === m.slice(1) : n.includes(m)))) return date;
  }
  return CALENDRIER[code].defaut;
}

// ── Géométrie (degrés ; une distance en mètres est approchée à cette latitude) ──
const M_LAT = 111_320, M_LON = 111_320 * Math.cos(48.85 * Math.PI / 180);
const metres = (a, b) => Math.hypot((a[0] - b[0]) * M_LAT, (a[1] - b[1]) * M_LON);
function simplifier(pts, tolM) {   // Douglas-Peucker
  if (pts.length < 3) return pts;
  const garde = new Uint8Array(pts.length); garde[0] = garde[pts.length - 1] = 1;
  const pile = [[0, pts.length - 1]];
  while (pile.length) {
    const [i, j] = pile.pop(); let max = 0, k = -1;
    for (let x = i + 1; x < j; x++) {
      const d = distSegment(pts[x], pts[i], pts[j]);
      if (d > max) { max = d; k = x; }
    }
    if (max > tolM && k > 0) { garde[k] = 1; pile.push([i, k], [k, j]); }
  }
  return pts.filter((_, x) => garde[x]);
}
function distSegment(p, a, b) {
  const ax = a[1] * M_LON, ay = a[0] * M_LAT, bx = b[1] * M_LON, by = b[0] * M_LAT, px = p[1] * M_LON, py = p[0] * M_LAT;
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

async function lire(jeu, params) {
  const r = await fetch(`${BASE}${jeu}/records?${new URLSearchParams({ limit: '100', ...params })}`, { headers: { 'User-Agent': 'preparer-gpe/1.0' } });
  if (!r.ok) throw new Error(`HTTP ${r.status} sur ${jeu}`);
  return r.json();
}

(async () => {
  const lignes = await lire('projets_lignes_idf', { where: "mode='métro'" });
  const arrets = await lire('projets_arrets_idf', { where: "indice in ('15','16','17','18')" });
  const sortie = { source: 'Île-de-France Mobilités (data.iledefrance-mobilites.fr), Licence Ouverte ; calendrier : Société des grands projets, 24/09/2026', jeuxMisAJour: '2026-08-31', lignes: {} };

  for (const code of Object.keys(CALENDRIER)) {
    // Morceaux de tracé de la ligne (les doublons exacts, ex. section commune 16-17, ne sont gardés qu'une fois).
    const morceaux = []; const vus = new Set();
    for (const x of lignes.results.filter(x => x.indice === code)) {
      const g = x.geo_shape.geometry;
      for (const c of g.type === 'MultiLineString' ? g.coordinates : [g.coordinates]) {
        const pts = c.map(([lon, lat]) => [lat, lon]);
        const cle = `${pts.length}|${pts[0]}|${pts[pts.length - 1]}`;
        if (!vus.has(cle)) { vus.add(cle); morceaux.push(pts); }
      }
    }
    const gares = []; const noms = new Set();
    for (const a of arrets.results.filter(a => a.indice === code)) {
      const cle = normaliser(a.nom_arret);
      if (noms.has(cle)) continue; noms.add(cle);
      gares.push({ nom: a.nom_arret, lat: a.geo_point_2d.lat, lon: a.geo_point_2d.lon, date: dateGare(code, a.nom_arret) });
    }

    // Chaque morceau est découpé aux gares qu'il dessert ; un tronçon entre deux gares ouvre avec la plus tardive.
    const sections = [];
    const sansGare = [];
    for (const pts of morceaux) {
      const sur = [];
      for (const g of gares) {
        let meilleur = -1, d = Infinity;
        pts.forEach((p, i) => { const m = metres(p, [g.lat, g.lon]); if (m < d) { d = m; meilleur = i; } });
        if (d <= 400) sur.push({ g, i: meilleur, d });
      }
      sur.sort((a, b) => a.i - b.i);
      if (sur.length === 0) { sansGare.push(pts.length); sections.push({ date: CALENDRIER[code].defaut, pts }); continue; }
      const bornes = [{ i: 0, date: sur[0].g.date }, ...sur.map(s => ({ i: s.i, date: s.g.date })), { i: pts.length - 1, date: sur[sur.length - 1].g.date }];
      for (let k = 0; k < bornes.length - 1; k++) {
        const a = bornes[k], b = bornes[k + 1];
        if (b.i <= a.i) continue;
        const date = a.date.ordre >= b.date.ordre ? a.date : b.date;
        const dernier = sections[sections.length - 1];
        const coupe = pts.slice(a.i, b.i + 1);
        if (dernier && dernier.date === date && dernier.suite === pts && dernier.pts[dernier.pts.length - 1] === coupe[0]) dernier.pts.push(...coupe.slice(1));
        else sections.push({ date, pts: coupe, suite: pts });
      }
    }

    const resultat = { couleur: CALENDRIER[code].couleur, sections: [], gares: gares.map(g => ({ nom: g.nom, lat: +g.lat.toFixed(5), lon: +g.lon.toFixed(5), date: g.date.texte })) };
    for (const s of sections) {
      const pts = simplifier(s.pts, 12).map(([la, lo]) => [+la.toFixed(5), +lo.toFixed(5)]);
      if (pts.length >= 2) resultat.sections.push({ date: s.date.texte, ordre: s.date.ordre, pts });
    }
    sortie.lignes[code] = resultat;
    const parDate = {};
    for (const s of resultat.sections) parDate[s.date] = (parDate[s.date] || 0) + s.pts.length;
    const loin = gares.filter(g => !morceaux.some(pts => pts.some(p => metres(p, [g.lat, g.lon]) <= 400))).map(g => g.nom);
    console.log(`L${code} : ${morceaux.length} morceaux, ${gares.length} gares, ${resultat.sections.length} sections ${JSON.stringify(parDate)}${sansGare.length ? ' | morceaux sans gare : ' + sansGare.length : ''}${loin.length ? ' | gares à plus de 400 m du tracé : ' + loin.join(', ') : ''}`);
  }
  // Tronçon commun du 16 et du 17 : les parties de l'une qui suivent le tracé de l'autre sont isolées et marquées `commun`,
  // pour que la carte alterne les deux couleurs au lieu de laisser la dernière dessinée cacher l'autre.
  const COMMUN_M = 30;   // les deux tracés sont simplifiés séparément : on tolère un écart de quelques dizaines de mètres
  const suitAutre = (p, autres) => autres.some(s => s.pts.some((q, i) => i > 0 && distSegment(p, s.pts[i - 1], q) <= COMMUN_M));
  for (const [code, autre] of [['16', '17'], ['17', '16']]) {
    const autres = sortie.lignes[autre].sections;
    const nouvelles = [];
    for (const sec of sortie.lignes[code].sections) {
      let courant = null;
      sec.pts.forEach((p, i) => {
        if (i === 0) return;
        const commun = suitAutre(p, autres) && suitAutre(sec.pts[i - 1], autres);
        if (!courant || !!courant.commun !== commun) { courant = { date: sec.date, ordre: sec.ordre, ...(commun ? { commun: true } : {}), pts: [sec.pts[i - 1]] }; nouvelles.push(courant); }
        courant.pts.push(p);
      });
    }
    sortie.lignes[code].sections = nouvelles;
    console.log(`L${code} : ${nouvelles.filter(n => n.commun).length} section(s) commune(s) avec la L${autre}, ${nouvelles.filter(n => n.commun).reduce((t, n) => t + n.pts.length, 0)} points`);
  }
  fs.writeFileSync(SORTIE, JSON.stringify(sortie));
  console.log(`\nÉcrit : ${path.relative(process.cwd(), SORTIE)} (${fs.statSync(SORTIE).size} octets)`);
})().catch(e => { console.error(e.message); process.exitCode = 1; });
