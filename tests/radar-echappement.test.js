// Une chaîne externe (pseudonyme Binance, moyen de paiement, message d'erreur) qui
// contient du balisage doit s'afficher comme du texte, jamais s'interpréter.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { contexte } = require('./aides/contexte-navigateur.js');

const DATA_FICTIVE = { fxP2P: { leg2: { tauxMarche: 3.6725, transactions: [] }, leg3: { transactions: [] }, merchantsAED: [], confirmedMerchantsAED: [], merchantsMAD: [], confirmedMerchantsMAD: [] } };
const HOSTILE = '<img src=x onerror=alert(1)>';

function charger() {
  return contexte(['render-helpers.js', 'render-radar.js'], { DATA: DATA_FICTIVE });
}

test('echapperHTML neutralise les cinq caractères de balisage', () => {
  const ctx = charger();
  assert.equal(ctx.echapperHTML(`<a href="x" title='y'>&</a>`), '&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;');
  assert.equal(ctx.echapperHTML(null), '');
});

test('le tableau des offres affiche pseudonyme et moyens de paiement comme du texte', () => {
  const ctx = charger();
  const html = ctx.radarOffersTable({
    fiat: 'AED',
    offers: [{ merchant: HOSTILE, price: 3.68, payMethods: ['<b>Banque</b>', 'Wio', 'Cash', '<script>x</script>'],
      minSingleTransAmount: 1000, maxSingleTransAmount: 5000, finishRate: 0.98, monthOrderCount: 12, userType: 'user' }],
  }, 'BUY', 3.6725);
  assert.ok(!html.includes('<img'), 'balise <img> interprétée');
  assert.ok(!html.includes('<b>Banque'), 'balise <b> interprétée');
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'.slice(0, 24 + 9)) || html.includes('&lt;img src=x onerror=a'), 'pseudonyme absent ou non échappé');
  assert.ok(html.includes('&lt;b&gt;Banque&lt;/b&gt;'), 'moyen de paiement non échappé');
});

test('le message d’erreur réseau affiché hors ligne est échappé', () => {
  const ctx = charger();
  ctx.radarRenderOffline(new Error('HTTP 502 <script>alert(1)</script>'), null);
  const html = ctx.__elements.radarBody.innerHTML;
  assert.ok(html.includes('&lt;script&gt;'), 'message non échappé');
  assert.ok(!/<script>alert/.test(html), 'balise script interprétée');
});
