// Transaction ledger (render-journal.js) on the synthetic dataset: statuses, months,
// three values, executed origin, confirmed totals per native currency, scopes, filters.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const J = require('../render-journal.js');
const jeu = require('./fixtures/journal-synthetique.js');

const ops = () => J.construireJournal(jeu(), { facteurPerso: 0.95 });
const parId = (liste, id) => liste.find(o => o.id === id);
const proche = (a, b) => assert.ok(Math.abs(a - b) < 0.006, `${a} ≠ ${b}`);

test('statuts : facture émise, encaissement confirmé à la date bancaire, règlement attendu à sa date prévue', () => {
  const L = ops();
  const f = parId(L, 'augustin:rtl:1:facture');
  assert.equal(f.etat, 'issued'); assert.equal(f.date, '2031-11-07'); assert.equal(f.nature, 'invoice');
  const r = parId(L, 'augustin:rtl:1:reglement');
  assert.equal(r.etat, 'pending'); assert.equal(r.date, '2031-12-04', 'date annoncée = date prévue');
  const c = parId(L, 'augustin:rtl:0:reglement');
  assert.equal(c.etat, 'confirmed'); assert.equal(c.date, '2031-10-20');
  assert.deepEqual(c.preuve, { statut: 'verified', source: 'ibanq' }, 'qualité de la preuve, jamais son texte');
  assert.equal(parId(L, 'augustin:encours:0').etat, 'pending');
  assert.equal(parId(L, 'augustin:divers:0').date, null, 'un ajustement sans date reste sans date');
});

test('trois valeurs Augustin : facteur perso et taux du dossier', () => {
  const L = ops();
  const enc = parId(L, 'augustin:rtl:0:reglement');           // encaissement entreprise en EUR
  assert.equal(enc.origine, 'company'); assert.equal(enc.categorie, 'company');
  proche(enc.valeurs.company, 1000); proche(enc.valeurs.personalEUR, 950); proche(enc.valeurs.personalMAD, 10000);
  const dh = parId(L, 'augustin:maroc:0');                      // virement perso en DH
  assert.equal(dh.origine, 'personalMAD'); assert.equal(dh.categorie, 'personal'); assert.equal(dh.devise, 'MAD');
  proche(dh.valeurs.company, 160); proche(dh.valeurs.personalEUR, 152);
  const eur = parId(L, 'augustin:divers:0');                    // règlement perso en EUR
  assert.equal(eur.origine, 'personalEUR'); assert.equal(eur.devise, 'EUR');
  proche(eur.valeurs.company, 100); proche(eur.valeurs.personalMAD, 1000);
  assert.deepEqual(eur.sens, { amine: 1, augustin: -1 }, 'montant négatif = Augustin vers Amine');
});

test('Benoit et Bob : HT, taux appliqué, retenue ; commission de gestion hors solde ; équivalent indisponible = null', () => {
  const L = ops();
  const co = parId(L, 'benoit:council:0:reglement');
  assert.deepEqual([co.calcul.dh, co.calcul.ret, co.calcul.net], [21200, 2120, 19080]);
  proche(co.valeurs.personalEUR, 1800); assert.equal(co.valeurs.company, 2000);
  const vb = parId(L, 'benoit:virement:0');                     // deux taux appliqués : pas de base unique
  assert.equal(vb.valeurs.company, null); assert.equal(vb.valeurs.personalEUR, null); assert.equal(vb.valeurs.personalMAD, 2400);
  assert.equal(vb.calcul.regle, 'transferNoRate');
  const zo = parId(L, 'bob:council:0:reglement');
  assert.deepEqual([zo.calcul.dh, zo.calcul.ret, zo.calcul.net], [10600, 1060, 9540], 'seule la retenue d’Amine entre');
  assert.equal(zo.calcul.mgmt, 0.03, 'la commission de gestion est signalée, pas déduite');
  const disp = parId(L, 'bob:virement:0');                      // taux unique : équivalent indicatif
  proche(disp.valeurs.personalEUR, 800 / 10.6); proche(disp.valeurs.company, 800 / (10.6 * 0.9));
  assert.equal(disp.calcul.indicatif, true);
  assert.equal(disp.libelleAmine, 'op.dispatchAmine');
});

test('mois : émission, confirmation, date prévue ; plus récent d’abord ; sans date en dernier', () => {
  const g = J.grouperParMois(ops());
  assert.deepEqual([...g.keys()], ['2031-12', '2031-11', '2031-10', 'sans-date']);
  const dec = g.get('2031-12');
  assert.ok(dec.every(o => o.etat === 'pending'), 'décembre ne contient que l’attendu');
  assert.ok(dec.some(o => o.id === 'augustin:rtl:1:reglement'), 'le règlement attendu le mois suivant reste visible dans son mois');
});

test('totaux mensuels : confirmés seulement, par devise d’origine, du côté du lecteur', () => {
  const g = J.grouperParMois(ops());
  const nov = J.totauxConfirmes(g.get('2031-11'), 'amine');
  assert.deepEqual(nov.devises, [['EUR', 700], ['MAD', -4800]], 'Bridgevale −300 + client Bob +1000 ; DH −1600 −2400 −800 ; en cours exclu');
  const oct = J.totauxConfirmes(g.get('2031-10'), 'amine');
  assert.deepEqual(oct.devises, [['EUR', 1000]]);
  assert.equal(oct.horsCompte, 2, 'councils encaissés par AZCS : confirmés, hors des comptes d’Amine');
  assert.deepEqual(J.totauxConfirmes(g.get('2031-12'), 'amine').devises, [], 'aucun attendu dans le total');
  const vueBenoit = J.totauxConfirmes(J.visibles(g.get('2031-11'), 'benoit'), 'benoit');
  assert.deepEqual(vueBenoit.devises, [['MAD', 2400]], 'le sens suit le profil affiché');
});

test('périmètres : chaque contrepartie ne voit que son dossier', () => {
  const L = ops();
  const miroirs = L.filter(o => o.miroir);
  assert.deepEqual(miroirs.map(o => o.miroir), ['benoit:council:0:reglement', 'benoit:council:1:reglement']);
  assert.equal(J.visibles(L, 'amine').length, L.length - miroirs.length, 'vue consolidée : un événement, une ligne');
  assert.equal(J.visibles(L, 'amine', 'augustin').length, L.length, 'filtre Augustin : son dossier complet');
  assert.ok(J.visibles(L, 'augustin').some(o => o.miroir));
  for (const d of ['augustin', 'benoit', 'bob']) assert.ok(J.visibles(L, d).every(o => o.dossier === d));
  // Accès dédié : le blob ne contient que le dossier de la personne.
  const seulBenoit = J.construireJournal({ benoit2025: jeu().benoit2025, benoit2026: jeu().benoit2026 });
  assert.ok(seulBenoit.length > 0 && seulBenoit.every(o => o.dossier === 'benoit'));
});

test('filtres combinés : contrepartie, catégorie, type, statut', () => {
  const L = ops();
  assert.ok(J.filtrer(L, { category: 'company' }).every(o => o.categorie === 'company'));
  assert.deepEqual(J.filtrer(L, { state: 'pending', kind: 'transfer' }).map(o => o.id).sort(),
    ['augustin:bv:1:reglement', 'augustin:encours:0']);
  assert.deepEqual(J.filtrer(L, { state: 'pending', kind: 'invoice' }), []);
  assert.deepEqual(J.filtrer(L, { party: 'bob', category: 'personal' }).map(o => o.id), ['bob:virement:0']);
});

test('dernier mouvement confirmé et prochain attendu', () => {
  const L = ops();
  assert.equal(J.dernierConfirme(L, 'amine').id, 'benoit:virement:0');
  assert.equal(J.dernierConfirme(J.visibles(L, 'bob'), 'bob').id, 'bob:virement:0');
  assert.equal(J.prochainAttendu(L).id, 'augustin:encours:0');
  assert.equal(J.prochainAttendu(J.visibles(L, 'bob')), null);
});

test('règles du calcul reprises à l’identique dans les cas limites', () => {
  const D = jeu();
  D.augustin2026.rtl.push({ ref: '—', periode: 'Décembre', montant: 700, statut: 'ok', reglement: { status: 'paid', paymentDate: '2031-12-02', paymentEvidenceStatus: 'missing' } });
  D.augustin2026.virementsBridgevale[0].reglement.paymentDate = null;          // payé, date bancaire inconnue
  D.augustin2026.virementsEnCours[0].imputation = 'Bob';                        // casse différente
  D.benoit2026.councils[1].statut = 'i';                                        // pas encore facturé
  D.augustin2026.virementsMaroc[0].date = '31/02/2031';                         // date impossible
  const L = J.construireJournal(D, { facteurPerso: 0.95 });
  const rtl = L.find(o => o.id === 'augustin:rtl:2:reglement');
  assert.equal(rtl.etat, 'confirmed', 'statut ok = encaissé, avec ou sans référence (rtlPaidHT)');
  assert.equal(L.find(o => o.id === 'augustin:rtl:2:facture').etat, 'pending');
  assert.equal(L.find(o => o.id === 'augustin:bv:0:reglement').date, null, 'jamais la date de facture comme date de paiement');
  assert.equal(L.find(o => o.id === 'bob:encours:0').dossier, 'bob');
  assert.equal(L.find(o => o.id === 'benoit:council:1:facture').etat, 'pending', 'facturé seulement si statut ok ou w');
  assert.equal(L.find(o => o.id === 'augustin:maroc:0').date, null);
  assert.equal(J.isoJournal('29/02/2032'), '2032-02-29');
  assert.equal(J.isoJournal('29/02/2031'), null);
});
