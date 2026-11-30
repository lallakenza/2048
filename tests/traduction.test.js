// Detailed reconciliations in English: the same figures, in the same order, as the French
// rendering; no French sentence left outside data strings; tools stay in French.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { contexte } = require('./aides/contexte-navigateur.js');
const journal = require('./fixtures/journal-synthetique.js');
const jeu = require('./fixtures/jeu-synthetique.js');

const FICHIERS = ['render-i18n.js', 'render-helpers.js', 'lib/bridge.js', 'render-amine.js', 'render-augustin.js', 'render-benoit.js', 'render-bob.js'];
function donnees() {
  const D = journal();
  const a25 = jeu().FULL_DATA.augustin2025;
  D.augustin2025 = Object.assign({ title: 'Augustin 2025', subtitle: '', insights: [], ycarre: [], councils: [], baraka: [], diversVerifie: 100, diversNonVerifie: 0 }, a25,
    { mois: a25.mois.map((m, i) => Object.assign({ nom: ['Janvier', 'Février', 'Mars'][i], commentaire: '', badge: 'ok', badgeText: 'OK' }, m)) });
  D.augustin2026.title = 'Augustin 2026'; D.augustin2026.insights = [];
  D.benoit2026.title = 'Benoit 2026'; D.benoit2025.title = 'Benoit 2025'; D.benoit2025.subtitle = '';
  D.bob2026.title = 'Bob 2026';
  return D;
}
function site(mode, priv) {
  const full = donnees();
  const DATA = mode === 'benoit' ? { benoit2025: full.benoit2025, benoit2026: full.benoit2026 } : mode === 'bob' ? { bob2026: full.bob2026 } : full;
  const w = contexte(FICHIERS, { DATA, ACCESS_MODE: mode });
  w.PRIV = !!priv;
  return w;
}
const texte = h => h.replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' | ').replace(/&nbsp;/g, ' ');
const valeurs = (h, en) => (texte(h).match(en ? /[−+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?/g : /[−+-]?(?:\d{1,3}(?:[   ]\d{3})+|\d+)(?:[.,]\d+)?/g) || [])
  .map(s => s.replace('−', '-').replace(en ? /,/g : /[   ]/g, '').replace(',', '.')).filter(s => /\d/.test(s)).map(Number);
const FRANCAIS = /\b(payé|payés|reçu|virements|écart|doit à|soldé|réconciliation|clôture|détail des|retenue|échéance|en attente|à facturer|preuve|vérifiée?)\b/i;

const VUES = [['full', 'renderAmine()'], ['full', 'renderAugustin2026()'], ['full', 'renderAugustin2025()'], ['full', 'renderAugustinAll()'],
  ['full', 'renderBenoit2026()'], ['full', 'renderBenoit2025()'], ['full', 'renderBenoitAll()'], ['full', 'renderBob()'],
  ['benoit', 'renderBenoit2026()'], ['bob', 'renderBob()']];

for (const priv of [false, true]) for (const [mode, appel] of VUES) {
  if (priv && mode !== 'full') continue;
  test(`${mode}${priv ? '+priv' : ''} ${appel} : mêmes valeurs en anglais, plus de phrase française`, () => {
    const w = site(mode, priv);
    const nom = appel.replace('()', '');
    const htmlFr = w[nom]();
    const htmlEn = w.avecLangue('en', () => w[nom]());
    assert.deepEqual(valeurs(htmlEn, true), valeurs(htmlFr, false));
    const reste = texte(htmlEn).match(FRANCAIS);
    assert.equal(reste, null, reste && `« ${reste[0]} » reste en français`);
    const sansIds = h => h.replace(/coll-[a-z0-9]+/g, 'coll-x');   // collapsible ids are random
    assert.equal(sansIds(w[nom]()), sansIds(htmlFr), 'hors avecLangue, le rendu reste français');
  });
}

test('la langue de rendu ne fuit pas : après une vue anglaise, les outils restent en français', () => {
  const w = site('full', true);
  w.I18N.definir('en');
  w.avecLangue('en', () => w.renderAmine());
  assert.equal(w.langueRendu(), 'fr');
  assert.throws(() => w.avecLangue('en', () => { throw new Error('vue en échec'); }));
  assert.equal(w.langueRendu(), 'fr', 'restaurée même après une erreur');
});

// ---- Tools: FX P2P, My gains, Radar (synthetic market, invented merchants) ----
const { appliquerPriv } = require('../lib/charger-donnees.js');
function siteOutils() {
  const src = jeu();
  const t1 = (date, eur, taux, mkt) => ({ date, source: 'demo', eur, aed: Math.round(eur * taux * 100) / 100, taux, tauxIFX: taux, tauxMarche: mkt });
  Object.assign(src.FULL_DATA.augustin2025, { ycarre: [{ date: '02/06/2025', montant: 500 }], councils: [], baraka: [] });
  const t2 = (date, i, aed, prix) => ({ date, hUTC: '10:0' + i, orderId: 'B' + date + i, aed, usdt: Math.round(aed / prix * 100) / 100, prix, merchant: 'DemoAED' + i });
  const t3 = (date, i, usdt, prix, mkt) => ({ date, hUTC: '11:0' + i, orderId: 'S' + date + i, usdt, mad: Math.round(usdt * prix * 100) / 100, prix, tauxMarche: mkt, merchant: 'DemoMAD' + i });
  src.PRIV_DATA.fxP2P = {
    title: 'FX P2P — demo', subtitle: 'demo', usdtRemaining: 120,
    merchantsAED: ['DemoAED1'], confirmedMerchantsAED: ['DemoAED1'], merchantsMAD: ['DemoMAD1'], confirmedMerchantsMAD: [],
    leg1: { transactions: [t1('2025-11-03', 5000, 4.02, 4.03), t1('2026-02-10', 8000, 4.05, 4.06), t1('2026-10-01', 3000, 4.1, 4.11)] },
    leg2: { tauxMarche: 3.6725, transactions: [t2('2025-11-05', 1, 18000, 3.68), t2('2026-02-12', 2, 30000, 3.675), t2('2026-10-03', 3, 12000, 3.671)] },
    leg3: { tauxMarche: { '2025-11-06': 9.9, '2026-02-13': 9.85, '2026-10-04': 10.02 },
      transactions: [t3('2025-11-06', 1, 4800, 10.5, 9.9), t3('2026-02-13', 2, 8100, 10.6, 9.85), t3('2026-10-04', 3, 3200, 10.7, 10.02)] },
  };
  const DATA = appliquerPriv(src.FULL_DATA, src.PRIV_DATA);
  const w = contexte(['render-i18n.js', 'render-helpers.js', 'lib/bridge.js', 'render-radar.js', 'render-fxp2p.js', 'render-gains.js'], { DATA, ACCESS_MODE: 'full' });
  w.PRIV = true;
  return w;
}
const FRANCAIS_OUTILS = /\b(acheter|vendre|marchands?|chargement|il y a|meilleure|délai|prix relevé|taux marché|taux effectif|moyenne|rafraîchir|écart|achat|vente|virement|période|gain de change|mes gains)\b/i;
function memeValeurs(htmlFr, htmlEn, quoi) {
  assert.deepEqual(valeurs(htmlEn, true), valeurs(htmlFr, false), quoi + ' : valeurs');
  const reste = texte(htmlEn).match(FRANCAIS_OUTILS);
  assert.equal(reste, null, reste && `${quoi} : « ${reste[0]} » reste en français`);
}
for (const y of [0, 2025, 2026]) {
  test(`FX P2P ${y || 'tout'} : mêmes valeurs en anglais, plus de phrase française`, () => {
    const w = siteOutils(); w.fxYear = y;
    memeValeurs(w.renderFXP2P(), w.avecLangue('en', () => w.renderFXP2P()), 'FX P2P');
  });
  for (const pct of [false, true]) test(`Mes gains ${y || 'tout'}${pct ? ' en %' : ''} : mêmes valeurs en anglais`, () => {
    const w = siteOutils(); w.gainsYear = y; w.gainsShowPct = pct;
    memeValeurs(w.renderMesGains(), w.avecLangue('en', () => w.renderMesGains()), 'Mes gains');
  });
}
test('Radar : squelette, contenu, mode dégradé et fraîcheur en anglais, mêmes valeurs', () => {
  const offre = (p, i, fiat) => ({ price: p, merchant: 'Demo' + fiat + i, userType: 'merchant', monthOrderCount: 100 + i, finishRate: 0.95,
    minSingleTransAmount: 1000, maxSingleTransAmount: 50000, payMethods: fiat === 'MAD' ? ['Attijariwafa'] : ['Bank Transfer'] });
  const buy = { fiat: 'AED', userSide: 'BUY', tradeType: 'BUY', transAmount: 10000, topPrice: 3.668, medianPrice: 3.6705, medianBasisLabel: 'demo', aggregator: 'median', takeTop: 10,
    offers: [3.668, 3.67, 3.672].map((p, i) => offre(p, i, 'AED')), source: 'p2p' };
  const sell = { fiat: 'MAD', userSide: 'SELL', tradeType: 'SELL', transAmount: 5000, topPrice: 10.88, medianPrice: 10.85, medianBasisLabel: 'demo', aggregator: 'avg', takeTop: 3,
    offers: [10.88, 10.86, 10.81].map((p, i) => offre(p, i, 'MAD')), source: 'p2p' };
  const rendu = en => {
    const w = siteOutils();
    const r = f => (en ? w.avecLangue('en', f) : f());
    w._radarState.lastLoadAt = Date.now() - 30000;
    const squelette = r(() => w.renderRadar());
    r(() => w.radarRenderContent(buy, sell, { usdMad: 10.04, date: '2031-01-02' }));
    const contenu = w.__elements.radarBody.innerHTML;
    w._radarState.buyPriceUserSet = w._radarState.sellPriceUserSet = w._radarState.usdMadUserSet = false;
    r(() => w.radarRenderContent(null, null, null));
    const degrade = w.__elements.radarBody.innerHTML;
    const badge = r(() => w.radarLiveBadgeInner(Date.now() - 600000));
    return { squelette, contenu, degrade, badge };
  };
  const fr = rendu(false), en = rendu(true);
  for (const k of ['squelette', 'contenu', 'degrade']) memeValeurs(fr[k], en[k], 'Radar ' + k);
  assert.match(en.badge, /min ago/);
});
