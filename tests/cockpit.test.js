// Redesigned cockpits on the synthetic dataset: figures taken from the helpers and the
// bridge, dedicated accesses limited to their own dossier, English by default, French
// remembered, filters and open rows kept across a language change, external text escaped.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { contexte, RACINE } = require('./aides/contexte-navigateur.js');
const jeu = require('./fixtures/journal-synthetique.js');

const FICHIERS = ['render-i18n.js', 'render-helpers.js', 'lib/bridge.js', 'render-journal.js', 'render-cockpit.js'];
function site(mode, extra) {
  const full = jeu();
  let DATA = full;
  if (mode === 'benoit') DATA = { _meta: full._meta, benoit2025: full.benoit2025, benoit2026: full.benoit2026 };
  if (mode === 'bob') DATA = { _meta: full._meta, bob2026: full.bob2026 };
  return contexte(FICHIERS, Object.assign({ DATA, ACCESS_MODE: mode, navigator: { userAgent: 'node', language: 'fr-FR', languages: ['fr-FR', 'fr'] } }, extra));
}
const ligne = (html, id) => html.split(`data-ck-op="${id}"`)[1].split('</details>')[0];
const AUTRES = { benoit: ['Augustin', 'Bob', 'AZCS', 'Bridgevale', 'RTL'], bob: ['Augustin', 'Benoit', 'AZCS', 'Bridgevale', 'RTL', 'via'] };

test('Amine : à verser, à recevoir et positions brutes = pont ; compensation identifiée comme variante', () => {
  const w = site('full');
  const pont = w.construirePont(w.DATA, w, { sourceVersion: 'test' });
  assert.deepEqual({ ...w.ckPositions() }, { augustin: pont.positionsGross.augustin.signedMAD, benoit: pont.positionsGross.benoit.signedMAD, bob: pont.positionsGross.bob.signedMAD });
  assert.deepEqual({ ...w.ckPositions() }, { augustin: 11600, benoit: -16680, bob: -8740 });
  const html = w.rendreCockpit('amine');
  assert.match(html, /Total payable<\/p>\s*<p class="ck-amount">25,420<span class="ck-unit">DH/);
  assert.match(html, /Total receivable · 11,600 DH/);
  assert.match(html, /<dt>Augustin<span>Augustin owes Amine<\/span><\/dt><dd>11,600 DH/);
  assert.match(html, /<dt>Benoit<span>Amine owes Benoit<\/span><\/dt><dd>16,680 DH/);
  assert.match(html, /Net, all three<span>Amine owes, overall<\/span><\/dt><dd>13,820 DH/);
  assert.match(html, /Variant: Augustin ⇄ Bob offset \(not executed\)[\s\S]*8,740 DH[\s\S]*\+2,860 DH/);
  assert.match(html, /data-ck-filtre="party"/, 'Amine filtre par contrepartie');
});

test('Amine : journal par mois, total confirmé par devise d’origine, « Exécuté » réservé au mouvement confirmé', () => {
  const w = site('full');
  const html = w.rendreCockpit('amine');
  assert.match(html, /id="ck-count-amine" role="status">19 transactions</, 'un council encaissé par AZCS est listé une fois dans la vue consolidée');
  assert.deepEqual([...html.matchAll(/<div class="ck-month"><h3>([^<]+)<\/h3>/g)].map(m => m[1]), ['December 2031', 'November 2031', 'October 2031', 'Undated']);
  assert.match(html, /November 2031<\/h3><p>Confirmed net movement · <strong>\+700 EUR<\/strong> \/ <strong>−4,800 DH<\/strong>/);
  assert.match(html, /October 2031<\/h3><p>Confirmed net movement · <strong>\+1,000 EUR<\/strong> · 1 settlement outside these accounts/);
  assert.match(html, /December 2031<\/h3><p>No confirmed movement/);
  const dh = ligne(html, 'augustin:maroc:0');
  assert.match(dh, /ck-val ck-native" data-col="personalMAD"><span class="ck-col-title">Personal DH<\/span><span [^>]*>−1,600 DH<\/span><span class="ck-exec">Executed/);
  assert.match(dh, /data-col="company">[\s\S]*?−160 EUR/); assert.match(dh, /data-col="personalEUR">[\s\S]*?−152 EUR/);
  assert.equal((dh.match(/ck-native/g) || []).length, 1);
  const enc = ligne(html, 'augustin:rtl:0:reglement');
  assert.match(enc, /ck-val ck-native" data-col="company"[\s\S]*?\+1,000 EUR[\s\S]*?Executed/);
  assert.match(enc, /\+10,000 DH/);
  const perso = ligne(html, 'augustin:divers:0');                  // troisième origine : règlement perso en EUR
  assert.match(perso, /ck-val ck-native" data-col="personalEUR"[\s\S]*?\+95 EUR[\s\S]*?Executed/);
  assert.match(perso, /Personal<\/span>/); assert.equal((perso.match(/ck-native/g) || []).length, 1);
  const facture = ligne(html, 'augustin:rtl:1:facture');
  assert.doesNotMatch(facture, /ck-native|ck-exec/); assert.match(facture, /ck-origin/); assert.match(facture, /Issued/);
  const attendu = ligne(html, 'augustin:encours:0');
  assert.doesNotMatch(attendu, /ck-native|ck-exec/); assert.match(attendu, /Pending/); assert.match(attendu, /Excluded from confirmed movements/);
  const lie = ligne(html, 'augustin:rtl:1:facture');
  assert.match(lie, /Related transactions[\s\S]*Receipt · DEMO-RTL-02 · Pending · 4 Dec 2031/);
  assert.match(ligne(html, 'benoit:virement:0'), /data-col="company"><span class="ck-col-title">Company value<\/span><span [^>]*>—<\/span>/, 'base indisponible : tiret');
});

test('texte externe ou saisi : rendu comme texte', () => {
  const html = site('full').rendreCockpit('amine');
  assert.doesNotMatch(html, /<img src=x/);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
});

for (const qui of ['benoit', 'bob']) {
  test(`accès dédié ${qui} : son dossier seulement, deuxième personne, sans filtre contrepartie ni note`, () => {
    const w = site(qui);
    assert.equal(w.ckLecteur(), qui);
    const html = w.rendreCockpit(qui);
    assert.match(html, /Amount payable to you<\/p>\s*<p class="ck-amount">(16,680|8,740)</);
    for (const nom of AUTRES[qui]) assert.ok(!html.includes(nom), `${nom} apparaît dans la vue ${qui}`);
    assert.doesNotMatch(html, /data-ck-filtre="party"/);
    assert.doesNotMatch(html, /Remboursement/, 'les motifs bancaires restent réservés à l’accès complet');
    assert.match(html, /Incoming/);
  });
}

test('Bob : commission de gestion annoncée hors solde ; accès complet : troisième personne', () => {
  assert.match(site('bob').rendreCockpit('bob'), /The intermediary's 3% management commission stays outside this balance/);
  const html = site('full').rendreCockpit('benoit');
  assert.match(html, /Amine owes Benoit<\/p>/);
  assert.doesNotMatch(html, /payable to you/);
});

test('langue : anglais par défaut même avec un navigateur en français ; le français est mémorisé', () => {
  const w = site('full');
  assert.equal(w.I18N.langue, 'en');
  w.I18N.definir('fr');
  assert.equal(w.localStorage.getItem('fact_2048_lang'), 'fr');
  const html = w.rendreCockpit('amine');
  assert.match(html, /Total à verser<\/p>\s*<p class="ck-amount">25\s420</u);
  assert.match(html, /Novembre 2031<\/h3><p>Mouvement net confirmé · <strong>\+700 EUR<\/strong> \/ <strong>−4\s800 DH<\/strong>/u);
  assert.match(html, /Valeur entreprise[\s\S]*Valeur perso €[\s\S]*Valeur perso DH/);
  const rechargé = contexte(FICHIERS, { DATA: jeu(), ACCESS_MODE: 'full', localStorage: w.localStorage });
  assert.equal(rechargé.I18N.langue, 'fr', 'le choix survit au rechargement');
  rechargé.I18N.definir('en');
  assert.equal(rechargé.localStorage.getItem('fact_2048_lang'), 'en');
});

test('changement de langue : filtres et lignes ouvertes conservés', () => {
  const w = site('full');
  w.CK.filtres.amine = { party: 'bob', category: 'all', kind: 'all', state: 'all' };
  w.CK.ouverts.amine = new Set(['bob:virement:0']);
  const avant = w.rendreCockpit('amine');
  assert.match(avant, /3 transactions/);
  w.I18N.definir('fr');
  const apres = w.rendreCockpit('amine');
  assert.match(apres, /3 transactions/);
  assert.match(apres, /<option value="bob" selected>Bob<\/option>/);
  assert.match(apres, /data-ck-op="bob:virement:0" data-ck-vue="amine" open>/);
});

test('Radar : prix, référence, écart, montant et état de chaque source', () => {
  const ferme = site('full');
  assert.match(ferme.rendreCockpitRadar(), /Restricted section/);
  const w = site('full', { _radarState: { buyPrice: 3.6799, peg: 3.6725, sellPrice: 10.1, usdMad: 9.8, buyData: { medianPrice: 3.6799 }, sellData: null,
    lastLoadAt: Date.UTC(2031, 10, 30, 9, 5, 0), sources: { aed: { ok: true, provenance: 'P2P' }, mad: { ok: false, raison: 'timeout' }, fx: { ok: false, raison: 'erreur' } } } });
  w.PRIV = true; // render-helpers.js resets PRIV at load; the private overlay sets it afterwards
  const html = w.rendreCockpitRadar();
  assert.match(html, /Spread vs reference · \+0\.20%/);
  assert.match(html, /Spread vs reference · \+3\.06%/);
  assert.match(html, /live \(P2P\)/); assert.match(html, /timed out/); assert.match(html, /unavailable/);
  assert.match(html, /manual or historical value/, 'côté vente sans carnet live');
  assert.match(html, /Amount studied<\/dt><dd>10,000 AED/);
});

test('dictionnaires : mêmes clés en anglais et en français', () => {
  const I = require('../render-i18n.js');
  assert.deepEqual(Object.keys(I.DICT.fr).sort(), Object.keys(I.DICT.en).sort());
});

test('écran d’entrée : anglais par défaut, sélecteur de langue, aucun libellé figé en français', () => {
  const html = fs.readFileSync(path.join(RACINE, 'index.html'), 'utf8');
  assert.match(html, /<html lang="en">/);
  assert.equal((html.match(/<select data-langue/g) || []).length, 2, 'accueil + tableau de bord');
  for (const fige of ['Ton pseudo', '>Jouer<', 'Réunis les tuiles', 'Chargement des données', '>Nouvelle partie<', 'Objectif 2048<'])
    assert.ok(!html.includes(fige), fige);
});

test('alias : les vrais noms des données sont remplacés dans les nouvelles vues', () => {
  const w = site('full');
  w.DATA._nick = { map: {}, replace: [['Ximenez', 'Augustin']] };
  w.applyNick(w.DATA);
  w.DATA.augustin2026.divers[0].label = 'Ximenez → Amine (remboursement)';
  w.DATA.augustin2026.virementsMaroc[0].motif = 'Remboursement Ximenez';
  const html = w.rendreCockpit('amine');
  assert.ok(!html.includes('Ximenez'), 'nom réel affiché');
  assert.match(html, /Augustin → Amine \(remboursement\)/);
});

test('accès complet : le sens, les libellés et les totaux suivent Amine, lecteur de l’onglet', () => {
  const w = site('full');
  const benoit = w.rendreCockpit('benoit');
  assert.match(ligne(benoit, 'benoit:virement:0'), /Outgoing/);
  assert.match(benoit, /November 2031<\/h3><p>Confirmed net movement · <strong>−2,400 DH<\/strong>/);
  const bob = w.rendreCockpit('bob');
  assert.match(ligne(bob, 'bob:virement:0'), /DH dispatch for Bob[\s\S]*Outgoing/);
  assert.doesNotMatch(bob, /for you/);
  assert.match(ligne(w.rendreCockpit('augustin'), 'augustin:rtl:0:reglement'), /Incoming/);
  // L'onglet Augustin montre l'encaissement AZCS de son dossier.
  assert.match(w.rendreCockpit('augustin'), /Council collected by AZCS/);
});

test('date impossible : la vue s’affiche, l’opération passe « sans date »', () => {
  const w = site('full');
  w.DATA.augustin2026.virementsMaroc[0].date = '25/13/2031';
  const html = w.rendreCockpit('amine');
  assert.match(ligne(html, 'augustin:maroc:0'), /Undated/);
});

test('Radar : l’outil suit la langue de l’interface (plus de mention « disponible en français »)', () => {
  const w = site('full');
  w.PRIV = true;
  w.I18N.definir('fr');
  assert.match(w.rendrePanneauRadar(''), /id="legacy-radar" lang="fr"/);
  w.I18N.definir('en');
  const html = w.rendrePanneauRadar('');
  assert.match(html, /id="legacy-radar" lang="en"/);
  assert.doesNotMatch(html, /ck-fr-note|available in French/);
});
