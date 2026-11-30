// Rétention P2P sur historique synthétique : couverture, idempotence, déduplication (AUD-06).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { ajouterPoint, compacter } = require('../lib/retention-p2p.js');

const MAINTENANT = Date.parse('2031-06-30T15:20:00Z');
const H = 3600000;
function historique(jours) {
  const out = [];
  for (let t = MAINTENANT - jours * 24 * H; t <= MAINTENANT; t += H) {
    const i = out.length;
    out.push({ ts: new Date(t).toISOString(), buy: { medianPrice: 3.68 + (i % 7) / 1000 }, sell: { medianPrice: 10.3 + (i % 5) / 100 },
      fx: { usdMad: 9.9, date: new Date(t).toISOString().slice(0, 10) }, spreads: { buy: 0.2 + (i % 11) / 100, sell: 3 + (i % 13) / 10 } });
  }
  return out;
}
const fenetre = (h, jours) => h.filter(e => Date.parse(e.ts) >= MAINTENANT - jours * 24 * H).map(e => e.ts + '|' + e.spreads.buy + '|' + e.spreads.sell);

test('les fenêtres 7, 30 et 90 jours sont inchangées, la vue « Tout » garde sa couverture', () => {
  const h = historique(200);
  const c = compacter(h, { maintenant: MAINTENANT });
  for (const j of [7, 30, 90]) assert.deepEqual(fenetre(c, j), fenetre(h, j), j + ' jours');
  assert.equal(c[0].ts.slice(0, 10), h[0].ts.slice(0, 10), 'premier jour conservé');
  assert.equal(c[c.length - 1].ts, h[h.length - 1].ts, 'dernier point conservé');
  const agreges = c.filter(e => e.agrege === 'jour');
  assert.equal(new Set(agreges.map(e => e.ts.slice(0, 10))).size, agreges.length, 'un agrégat par jour');
  assert.equal(agreges.reduce((s, e) => s + e.n, 0) + c.filter(e => !e.agrege).length, h.length, 'aucun point perdu ni compté deux fois');
  assert.ok(c.length < h.length / 2, 'réduction effective');
});

test('compacter est idempotent, et reste cohérent le lendemain', () => {
  const h = historique(150);
  const c1 = compacter(h, { maintenant: MAINTENANT });
  assert.deepEqual(compacter(c1, { maintenant: MAINTENANT }), c1);
  const lendemain = MAINTENANT + 24 * H;
  const c2 = compacter(c1, { maintenant: lendemain });
  assert.equal(c2.filter(e => e.agrege).reduce((s, e) => s + e.n, 0) + c2.filter(e => !e.agrege).length, h.length);
  assert.deepEqual(compacter(c2, { maintenant: lendemain }), c2);
});

test('une réexécution du poller dans la même heure ne duplique pas le point', () => {
  const h = historique(2);
  const p = { ts: '2031-06-30T16:05:00.000Z', spreads: { buy: 0.3, sell: 3.2 } };
  const une = ajouterPoint(h, p);
  const deux = ajouterPoint(une, { ...p, ts: '2031-06-30T16:40:00.000Z', spreads: { buy: 0.31, sell: 3.3 } });
  assert.equal(une.length, h.length + 1);
  assert.equal(deux.length, une.length, 'même heure : remplacement');
  assert.equal(deux[deux.length - 1].spreads.sell, 3.3, 'le point le plus récent de l’heure est gardé');
});
