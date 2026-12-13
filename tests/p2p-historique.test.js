// Shared P2P rules (lib/p2p-historique.js): the alert rule the poller always applied, and
// point keys that mirror the hourly deduplication of lib/retention-p2p.js. Synthetic data.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../lib/p2p-historique.js');
const { ajouterPoint } = require('../lib/retention-p2p.js');

const T = Date.parse('2031-06-30T15:00:00.000Z');
const H = 3600000;

test('alerte : strictement au-dessus du seuil, délai strictement écoulé (comme le poller)', () => {
  assert.equal(P.SEUIL_ALERTE_VENTE_PCT, 5);
  assert.equal(P.DELAI_ALERTE_H, 6);
  assert.equal(P.alerteDue({ spreadVente: 5, derniereAlerte: null, maintenant: T }), false);
  assert.equal(P.alerteDue({ spreadVente: 5.0001, derniereAlerte: null, maintenant: T }), true);
  assert.equal(P.alerteDue({ spreadVente: null, derniereAlerte: null, maintenant: T }), false);
  const il6h = new Date(T - 6 * H).toISOString();
  assert.equal(P.alerteDue({ spreadVente: 9, derniereAlerte: il6h, maintenant: T }), false, 'exactement 6 h : pas encore');
  assert.equal(P.alerteDue({ spreadVente: 9, derniereAlerte: il6h, maintenant: T + 1 }), true);
});

test('clés : le dernier point de l’heure porte la clé que ajouterPoint remplacerait', () => {
  const pts = [
    { ts: '2031-06-30T14:02:00.000Z', spreads: { buy: 1, sell: 2 } },
    { ts: '2031-06-30T14:07:00.000Z', spreads: { buy: 1, sell: 3 } },
    { ts: '2031-06-29T12:00:00.000Z', agrege: 'jour', n: 24, spreads: { buy: 1, sell: 2 } },
  ];
  const cles = P.clesPoints(pts);
  assert.deepEqual(cles.map(c => c.cle), ['x:2031-06-30T14:02:00.000Z#0', 'h:2031-06-30T14', 'j:2031-06-29']);
  const apres = ajouterPoint(pts.slice(1), { ts: '2031-06-30T14:30:00.000Z', spreads: { buy: 0, sell: 0 } });
  assert.equal(apres.filter(e => !e.agrege && e.ts.startsWith('2031-06-30T14')).length, 1, 'une réexécution remplace le point de l’heure');
  assert.equal(P.validerPointHistorique({ ts: 'hier' }), 'horodatage');
  assert.equal(P.validerReleve({ ts: '2031-06-30T15:00:00.000Z', spreads: { buy: 1, sell: 2 } }, T), null);
  assert.equal(P.validerReleve({ ts: '2031-06-30T15:00:00.000Z', spreads: { buy: 1, sell: 2 }, agrege: 'jour' }, T), 'champ inattendu');
});
