// Chaque invariant passe sur un jeu sain et ÉCHOUE quand on casse sa règle (fixtures synthétiques).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { contexte } = require('./aides/contexte-navigateur.js');
const { appliquerPriv } = require('../lib/charger-donnees.js');
const bridge = require('../lib/bridge.js');
const I = require('../lib/invariants.js');
const jeu = require('./fixtures/jeu-synthetique.js');
const { construireJournal } = require('../render-journal.js');

function evaluer(muter, journal) {
  const src = jeu();
  if (muter) muter(src);
  const DATA = appliquerPriv(src.FULL_DATA, src.PRIV_DATA);
  DATA._meta = { derniereOperation: '2031-02-20' };
  const ctx = contexte(['render-helpers.js'], { DATA });
  const H = { a: ctx.computeAugustinPosition(), b: ctx.computeBenoitSolde(), bo: ctx.computeBobSolde() };
  const pont = bridge.construirePont(DATA, ctx, { sourceVersion: 'fixture' });
  const res = I.tousLesInvariants({ DATA, PRIV: src.PRIV_DATA, H, pont, bridge, construireJournal: journal || construireJournal });
  return { H, pont, res, echecs: res.filter(r => !r.ok && r.gravite === 'erreur').map(r => r.nom), avert: res.filter(r => !r.ok && r.gravite === 'avertissement').map(r => r.nom) };
}

test('le jeu synthétique sain passe tous les invariants ; le taux manquant reste un avertissement visible', () => {
  const { echecs, avert } = evaluer();
  assert.deepEqual(echecs, []);
  assert.deepEqual(avert, ['taux de marché manquants']);
});

test('facture reçue non payée : facturée, jamais déduite de la position payée', () => {
  const { H } = evaluer();
  assert.equal(H.a.bridgevaleEUR, 1000);
  assert.equal(H.a.bridgevaleEURFacture, 1500);
  assert.equal(H.a.posEntreprise, 10000 - 2000 - 1000 + 400);
});

test('véritable règlement : compte dès qu’il est payé, et seulement alors', () => {
  const avant = evaluer().H.a.rtlPaidHT;
  const apres = evaluer(s => { const f = s.FULL_DATA.augustin2026.rtl[1]; f.statut = 'ok'; f.reglement = { status: 'paid', paymentDate: '2031-02-04', montant: 8000, devise: 'EUR', preuve: 'fixture', paymentEvidenceStatus: 'verified' }; }).H.a.rtlPaidHT;
  assert.equal(apres - avant, 8000);
});

test('dispatch Bob : n’éteint pas la position d’Augustin', () => {
  const { H } = evaluer();
  assert.equal(H.a.totalMAD, 20000);
  assert.equal(H.bo.totalPaye, 5000);
});

const CASSES = {
  'clôture 2025 = report 2026': s => { s.FULL_DATA.augustin2026.report2025 = 401; },
  '2025 : récapitulatif = détail': s => { s.FULL_DATA.augustin2025.virementsMaroc[0].excelEUR = 301; },
  'payé ≤ facturé ≤ couru': s => { Object.assign(s.FULL_DATA.augustin2026.rtl[2], { statut: 'ok', montant: 20000 }); }, // payé sans être facturé
  'statut = règlement': s => { s.FULL_DATA.augustin2026.rtl[0].reglement.status = 'pending'; },
  'virements en cours hors des totaux': s => { s.FULL_DATA.augustin2026.virementsEnCours[0].dispatchFor = 'bob'; },
  'dispatch Bob séparé d’Augustin': s => { s.FULL_DATA.augustin2026.virementsMaroc.push({ ...s.FULL_DATA.bob2026.virements[0] }); },
  'ordres Binance': s => { s.PRIV_DATA.fxP2P.leg3.transactions[0].orderId = 'A1'; },
  'taux contractuels': s => { s.FULL_DATA.augustin2026.tauxMaroc = 0; },
  'références de facture uniques': s => { s.FULL_DATA.bob2026.councils[1].ref = 'INZOR901'; },
  'taux privés rattachés sans décalage': s => { s.PRIV_DATA.benoit2026.councilsTauxMarche.push({ mois: 'Mars 2031', tauxMarche: 11 }); },
};
for (const [nom, casser] of Object.entries(CASSES)) {
  test('sensible : « ' + nom + ' » échoue quand on casse la règle', () => {
    assert.ok(evaluer(casser).echecs.includes(nom), 'invariant resté vert : ' + nom);
  });
}

test('sensible : « pont = calculs » échoue si le pont diverge des calculs', () => {
  const src = jeu();
  const DATA = appliquerPriv(src.FULL_DATA, src.PRIV_DATA);
  DATA._meta = { derniereOperation: '2031-02-20' };
  const ctx = contexte(['render-helpers.js'], { DATA });
  const H = { a: ctx.computeAugustinPosition(), b: ctx.computeBenoitSolde(), bo: ctx.computeBobSolde() };
  const pont = bridge.construirePont(DATA, ctx, { sourceVersion: 'fixture' });
  pont.positionsGross.bob.signedMAD += 1;
  assert.equal(I.pontFidele(pont, H, bridge).ok, false);
});

test('exercice clos : les contrôles de forme 2025 deviennent informatifs, les autres restent', () => {
  const { validerFactures } = require('../lib/validate-invoices.js');
  const v = validerFactures({ x2025: { rtl: [{ ref: 'INVRTL951', montant: 10, dateFacture: '01/01/2025' }] },
                               x2026: { rtl: [{ ref: 'INVRTL952', montant: 10, dateFacture: '01/01/2026' }] } });
  const de = an => v.anomalies.filter(a => a.contexte.startsWith(an)).map(a => a.gravite);
  assert.ok(de('x2025').every(g => g === 'info'), 'la forme 2025 doit être en sourdine');
  assert.ok(de('x2026').includes('avertissement'), 'la même anomalie en 2026 reste visible');
});

test('journal = soldes : un journal qui lirait un statut autrement échoue', () => {
  assert.deepEqual(evaluer().echecs, []);
  // Variante fautive : le règlement RTL attendu est présenté comme exécuté.
  const fautif = (D, o) => construireJournal(D, o).map(op => (op.libelle === 'op.rtlReceipt' && op.etat === 'pending' ? { ...op, etat: 'confirmed' } : op));
  assert.deepEqual(evaluer(null, fautif).echecs, ['journal = soldes']);
  // Variante fautive : un virement Bob perdu.
  const perdu = (D, o) => construireJournal(D, o).filter(op => op.id !== 'bob:virement:0');
  assert.deepEqual(evaluer(null, perdu).echecs, ['journal = soldes']);
});
