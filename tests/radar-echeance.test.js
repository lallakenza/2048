// Radar : une source lente ou en erreur ne bloque ni les autres ni le bouton (AUD-24).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { contexte } = require('./aides/contexte-navigateur.js');

const DATA = { fxP2P: { leg2: { tauxMarche: 3.6725, transactions: [] }, leg3: { transactions: [], tauxMarche: {} },
  merchantsAED: [], confirmedMerchantsAED: [], merchantsMAD: [], confirmedMerchantsMAD: [] } };
const rep = corps => Promise.resolve({ ok: true, status: 200, json: async () => corps });
const OK = {
  'binance.vision': () => rep({ askPrice: '3.6800', bidPrice: '3.6790' }),
  'yadio.io': () => rep({ p2p_usdt: '10.40', official: '10.0' }),
  'currency-api': () => rep({ date: '2031-01-01', usd: { mad: 9.9 } }),
};
function radar(routes) {
  const appels = [];
  const fetch = (url, opts) => {
    appels.push(url);
    const k = Object.keys(routes).find(x => url.includes(x));
    if (!k) return Promise.reject(new Error('route inconnue ' + url));
    return routes[k](opts);
  };
  const ctx = contexte(['render-helpers.js', 'render-radar.js'], { DATA, fetch, RADAR_DELAIS: { requete: 80, source: 150 } });
  ctx.PRIV = true;
  return { ctx, appels, statut: () => ctx.__elements.radarStatus.innerHTML, bouton: () => ctx.__elements.radarRefreshBtn };
}
const jamais = () => new Promise(() => {});

test('une source qui ne répond jamais : les autres s’affichent et le bouton revient', async () => {
  const r = radar({ ...OK, 'yadio.io': jamais });
  const t0 = Date.now();
  await r.ctx.radarLoad(true);
  assert.ok(Date.now() - t0 < 2000, 'le chargement doit se terminer');
  assert.equal(r.bouton().disabled, false);
  assert.equal(r.ctx._radarState.inFlight, false);
  assert.match(r.statut(), /AED ✓/);
  assert.match(r.statut(), /USD\/MAD ✓/);
  assert.match(r.statut(), /MAD ⏱ délai dépassé/);
  assert.equal(r.ctx._radarState.buyData.medianPrice, 3.68, 'résultat partiel conservé');
});

test('une source en erreur : signalée, sans bloquer', async () => {
  const r = radar({ ...OK, 'binance.vision': () => Promise.resolve({ ok: false, status: 503, json: async () => ({}) }) });
  await r.ctx.radarLoad(true);
  assert.match(r.statut(), /AED ⚠/);
  assert.match(r.statut(), /MAD ✓/);
  assert.equal(r.bouton().disabled, false);
});

test('nouvelle tentative réussie après un échec, saisie manuelle préservée', async () => {
  let enPanne = true;
  const r = radar({ ...OK, 'yadio.io': () => (enPanne ? Promise.reject(new Error('réseau')) : OK['yadio.io']()) });
  await r.ctx.radarLoad(true);
  assert.match(r.statut(), /MAD ⚠/);
  r.ctx._radarState.buyPrice = 3.70; r.ctx._radarState.buyPriceUserSet = true; // l'utilisateur a saisi un prix
  enPanne = false;
  await r.ctx.radarLoad(true);
  assert.match(r.statut(), /MAD ✓/);
  assert.equal(r.ctx._radarState.sellData.medianPrice, 10.4);
  assert.equal(r.ctx._radarState.buyPrice, 3.70, 'la saisie manuelle ne doit pas être écrasée');
});

test('l’ouverture du Radar demande l’historique une seule fois, sans attendre son arrivée', async () => {
  let appels = 0, liberer;
  const r = radar(OK);
  r.ctx.assurerHistoriqueP2P = () => { appels++; return new Promise(res => { liberer = res; }); };
  await r.ctx.radarLoad(true);           // les prix live s'affichent sans attendre l'historique
  assert.equal(appels, 1);
  assert.match(r.statut(), /AED ✓/);
  r.ctx.DATA.fxP2P.history = [{ ts: '2031-01-01T00:00:00Z', spreads: { buy: 0.2, sell: 3.1 } }];
  liberer({ entries: r.ctx.DATA.fxP2P.history });
  await r.ctx.radarLoad(true);
  assert.equal(appels, 1, 'historique déjà présent : pas de second téléchargement');
  delete r.ctx.DATA.fxP2P.history;
});
