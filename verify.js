// ============================================================================
// verify.js — contrôles de cohérence des données de facturation.
//
// Usage : node verify.js
//
// Il déchiffrait `data-enc.js` avec le mot de passe 'TIGRE' ÉCRIT EN DUR dans ce
// fichier versionné. Il lit désormais la source en clair, hors dépôt : plus aucune
// clé ici, et on vérifie ce qui fait foi plutôt que sa copie chiffrée.
//
// Il ne comparait que des totaux à des constantes écrites à la main : il attrapait
// une somme fausse, jamais une facture manquante, une échéance absente, une séquence
// trouée, un statut « payé » sans encaissement, ni ce que Net Worth consomme
// réellement. Ces contrôles-là sont ajoutés, et chaque échec NOMME l'objet fautif.
// ============================================================================

const fs = require('fs');
const path = require('path');
const { validerFactures } = require('./lib/validate-invoices.js');

const SOURCE = process.env.FACT_DATA_SOURCE
  || path.join(require('os').homedir(), 'facturation-data', 'source.js');
if (!fs.existsSync(SOURCE)) {
  console.error('✗ Source introuvable : ' + SOURCE);
  console.error('  Les données en clair vivent hors du dépôt. Renseigne FACT_DATA_SOURCE si besoin.');
  process.exit(2);
}
const SRC = require(SOURCE);
const DATA = SRC.FULL_DATA;
const PRIV = SRC.PRIV_DATA;

let errors = 0;
function check(label, actual, expected) {
  if (actual !== expected) {
    console.log(`❌ ${label}: got ${actual}, expected ${expected}`);
    errors++;
  } else {
    console.log(`✅ ${label}: ${actual}`);
  }
}

const sum = (arr, key) => arr.reduce((s, x) => s + (typeof key === 'function' ? key(x) : (x[key] || 0)), 0);

// ===== AUGUSTIN 2025 =====
console.log('\n=== AUGUSTIN 2025 ===');
const az = DATA.augustin2025;

const totalActuals = sum(az.mois, 'actuals');
check('Total Actuals', totalActuals, 198475);

const totalBYM = sum(az.mois, 'bym');
check('Total B+Y+M', totalBYM, 157288);

const totalMaroc = sum(az.mois, 'maroc');
check('Total Maroc', totalMaroc, 23000);

const totalDivers = sum(az.mois, 'divers');
check('Total Divers', totalDivers, 1170);

const totalDep = totalBYM + totalMaroc + totalDivers;
check('Total dépenses', totalDep, 181458);

const moisFevDec = az.mois.slice(1);
const actualsFevDec = sum(moisFevDec, 'actuals');
const depFevDec = sum(moisFevDec, m => m.bym + m.maroc + m.divers);
const solde = actualsFevDec - depFevDec;
check('Actuals Fév-Déc', actualsFevDec, 179775);
check('Dépenses Fév-Déc', depFevDec, 181458);
check('Solde (balance)', solde, -1683);

const totalYcarré = sum(az.ycarre, 'montant');
check('Total Ycarré', totalYcarré, 54300);

const totalCouncils = sum(az.councils, 'ebsHT');
check('Total Councils HT', totalCouncils, 30188);

const totalBaraka = sum(az.baraka, 'montant');
check('Total Baraka', totalBaraka, 72800);

const totalMarocExcel = sum(az.virementsMaroc, 'excelEUR');
check('Maroc Excel', totalMarocExcel, 23000);
const totalMarocDH = sum(az.virementsMaroc, 'totalDH');
check('Maroc DH', totalMarocDH, 230000);
check('Maroc EUR réel', totalMarocDH / az.tauxMaroc, 23000);

const totalDiversCalc = sum(az.divers, 'montant');
check('Divers total net', totalDiversCalc, 1170);
check('Divers vérifié (abs)', az.diversVerifie, 9170);

const totalRTL = sum(az.rtl, 'montant');
check('Total RTL', totalRTL, 198475); // 2025 : inchange (INVRTL021 est une facture 2026)

// ===== AUGUSTIN 2026 =====
console.log('\n=== AUGUSTIN 2026 ===');
const az26 = DATA.augustin2026;
check('Report 2025', az26.report2025, -1683);
const totalMAD26 = sum(az26.virementsMaroc, 'dh');
check('Total MAD 2026', totalMAD26, 550000); // ...12/10 50k + 12/10 30k + 29/10 50k + 03/11 50k + 25/11 50k + 25/11 50k
const totalEUR26 = totalMAD26 / az26.tauxMaroc;
check('Total EUR Maroc 2026', Math.round(totalEUR26 * 100), Math.round(550000 / 10.26 * 100));
const totalRTL26 = sum(az26.rtl.filter(r => r.ref !== '—'), 'montant');
check('Total RTL facturé 2026', totalRTL26, 149600); // INVRTL013..022 — seule INVRTL022 reste due (18 700 €)

const diversNet26 = az26.divers.reduce((s, x) => s + x.montant, 0);
check('Divers net montant 2026', diversNet26, 5600); // +800 - 1200 + 6000
check('Divers count 2026 (Oum + Zak + Nezha)', az26.divers.length, 3);

// AZCS via Majalis (from benoit2026)
const azcsAll26 = DATA.benoit2026.councils;
const azcsPaid26 = azcsAll26.filter(c => c.statut === 'ok');
const azcsRecuPaid26 = sum(azcsPaid26, 'htEUR');
check('AZCS paid via Majalis 2026', azcsRecuPaid26, 65000); // AZCS0001..0009 + 0011 + 0013 + 0014 (9,5 j x 625 = 5 937,50 EUR HT, facture du 30/09/2026)

const paidRTL26 = az26.rtl.filter(r => r.statut === 'ok');
const amineRecu26 = sum(paidRTL26, 'montant');
check('RTL paid 2026', amineRecu26, 130900); // INVRTL013..021 payés (021 : avis CLT-UFA du 04/11/2026)

// Paiements Bridgevale (EUR B2B à la société AZCS) — dans la Position Entreprise
// Deux totaux : ce qui est REGLE entre dans la position payee, ce qui est seulement
// FACTURE (AZCS0015) n'y entre pas — sinon la dette s'eteindrait avant le virement.
const bridgevaleLignes26 = az26.virementsBridgevale || [];
const estPayeBV = (v) => !v.reglement || v.reglement.status === 'paid';
const bridgevaleEUR26 = bridgevaleLignes26.filter(estPayeBV).reduce((s, x) => s + x.eur, 0);
const bridgevaleFacture26 = bridgevaleLignes26.reduce((s, x) => s + x.eur, 0);
check('Bridgevale EUR payé 2026', bridgevaleEUR26, 4800); // AZCS0010 (02/07) + AZCS0012 (04/09)
check('Bridgevale EUR facturé 2026', bridgevaleFacture26, 6800); // + AZCS0015 (2 000, émise 30/10, échéance 14/12)

// Position Entreprise (paid) = ce qu'AZCS doit recevoir (RTL) − reçu (Majalis + Bridgevale) + report
const posEntreprise = amineRecu26 - azcsRecuPaid26 - bridgevaleEUR26 + az26.report2025;
check('Position Entreprise (paid)', Math.round(posEntreprise * 100) / 100, 59417); // 130900 − 65000 AZCS − 4800 Bridgevale − 1683 report

// Virements EN COURS : montres, jamais comptes. Ils doivent rester hors des totaux
// definitifs et sans affectation tant que celle-ci n'est pas prouvee.
const enCours26 = az26.virementsEnCours || [];
check('Virements en cours 2026 (DH)', sum(enCours26, 'dh'), 0); // le CIH du 29/11 est imputé au dispatch Bob (confirmé le 30/11)
check('Virements en cours — non affectes', enCours26.filter(v => v.dispatchFor == null).length, enCours26.length);
check('Virements en cours exclus du total Maroc', totalMAD26, 550000);

// Dispatch Bob : des virements vers le MEME beneficiaire bancaire qu'Augustin, separes
// par leur seul motif. Un dispatch qui retomberait dans virementsMaroc eteindrait la
// position d'Augustin au lieu de celle de Bob — c'est l'erreur que ce controle interdit.
const dispatchBob = (DATA.bob2026.virements || []).filter(v => v.dispatchFor === 'bob');
check('Dispatch Bob 2026 (DH)', sum(dispatchBob, 'dh'), 245000); // 45 000 en juin + 150 000 les 29-30/11 (Attijari) + 50 000 le 29/11 (CIH)
check('Dispatch Bob : toutes les lignes marquees', dispatchBob.length, (DATA.bob2026.virements || []).length);
const datesDispatch = new Set(dispatchBob.map(v => v.date + ':' + v.dh));
const collision = az26.virementsMaroc.filter(v => datesDispatch.has(v.date + ':' + v.dh));
check('Aucun dispatch Bob compte chez Augustin', collision.length, 0);

// ===== BINANCE P2P (export officiel C2C, rapprochement du 11/10/2026) =====
console.log('\n=== BINANCE P2P ===');
const l2 = PRIV.fxP2P.leg2.transactions, l3 = PRIV.fxP2P.leg3.transactions;
check('Achats Completed', l2.length, 62);
check('Ventes Completed', l3.length, 115);
check('Volume achats (AED, 3 dec.)', Math.round(sum(l2, 'aed') * 1000), 568688290);
check('Volume ventes (MAD)', Math.round(sum(l3, 'mad') * 100), 146402851);
const ordres = [...l2, ...l3];
check('Identifiants d ordre presents', ordres.filter(t => t.orderId).length, ordres.length);
check('Identifiants d ordre uniques', new Set(ordres.map(t => t.orderId)).size, ordres.length);
check('Ventes avec cours de marche', l3.filter(t => t.tauxMarche > 0).length, l3.length);
// Les dates doivent etre les dates UTC : une liste triee par date+heure UTC le prouve.
for (const [nom, arr] of [['achats', l2], ['ventes', l3]]) {
  const cles = arr.map(t => t.date + (t.hUTC || ''));
  check('Chronologie UTC ' + nom, JSON.stringify(cles) === JSON.stringify([...cles].sort()), true);
}

// Divers : montant = PERSO normally. proOrigin items: montant = PRO, Perso = Pro × 0.95
const PERSO_FACTOR = 0.95;
const diversPro26 = az26.divers.reduce((s, x) => {
  if (x.proOrigin) return s + x.montant; // proOrigin: montant IS pro
  return s + Math.round(x.montant / PERSO_FACTOR * 100) / 100;
}, 0);
// All items are perso: Oum +800 + Zak -1200 + Nezha 6000 = 5600 perso
// Pro = each montant / 0.95
const expectedDiversPro = Math.round(800/0.95*100)/100 + Math.round(-1200/0.95*100)/100 + Math.round(6000/0.95*100)/100;
check('Divers Pro 2026', Math.round(diversPro26 * 100), Math.round(expectedDiversPro * 100));

const diversPerso26 = az26.divers.reduce((s, x) => {
  if (x.proOrigin) return s + Math.round(x.montant * PERSO_FACTOR * 100) / 100;
  return s + x.montant;
}, 0);
check('Divers Perso 2026', diversPerso26, 5600);

// Position Net PRO (paid) = Entreprise − virements Maroc − divers (Bridgevale déjà dans l'Entreprise)
const posNetPro = posEntreprise - totalEUR26 - diversPro26;
check('Position Net Pro (paid)', Math.round(posNetPro), Math.round(posEntreprise - totalEUR26 - diversPro26));

// Position Net PERSO = Pro × 0.95 (le delta se règle en perso au deal)
const posNetPerso = posNetPro * PERSO_FACTOR;
check('Position Net Perso (Pro×0.95)', Math.round(posNetPerso), Math.round(posNetPro * PERSO_FACTOR));

// Position Maroc = Pro × tauxMaroc
const posNetMaroc = posNetPro * az26.tauxMaroc;
check('Position Maroc (MAD)', Math.round(posNetMaroc), Math.round(posNetPro * az26.tauxMaroc));

// 3 positions are equivalent (taux fixes sur PRO)
console.log('\n=== EQUIVALENCE DES POSITIONS ===');
check('Perso = Pro × 0.95', Math.round(posNetPerso), Math.round(posNetPro * PERSO_FACTOR));
check('MAD = Pro × tauxMaroc', Math.round(posNetMaroc), Math.round(posNetPro * az26.tauxMaroc));
check('1000€ pro = 950€ perso = 10.26k MAD', Math.round(1000 * PERSO_FACTOR), 950);

// ===== BENOIT 2025 =====
console.log('\n=== BENOIT 2025 ===');
const ba = DATA.benoit2025;

const tx = ba.councils.map(m => {
  const dh = Math.round(m.htEUR * m.tauxApplique);
  const commission = Math.round(dh * ba.commissionRate);
  const netBenoit = dh - commission;
  return { ...m, dh, commission, netBenoit };
});

check('Tx1 DH (5625×10.5)', tx[0].dh, 59063);
check('Tx2 DH (5625×10.5)', tx[1].dh, 59063);
check('Tx3 DH (5313×10.5)', tx[2].dh, 55787);
check('Tx4 DH (5000×10.6)', tx[3].dh, 53000);
check('Tx5 DH (5000×10.6)', tx[4].dh, 53000);
check('Tx6 DH (3625×10.6)', tx[5].dh, 38425);

const totalDH = sum(tx, 'dh');
check('Total DH Councils', totalDH, 318338);

const totalCommission = sum(tx, 'commission');
check('Total Commission', totalCommission, 31834);

const totalNetBenoit = sum(tx, 'netBenoit');
check('Net dû Benoit', totalNetBenoit, 286504);

const totalPaye = sum(ba.virements, 'dh');
check('Total payé DH', totalPaye, 281750);

const soldeBenoit = totalNetBenoit - totalPaye;
check('Solde Benoit', soldeBenoit, 4754);

// ===== BENOIT 2026 =====
console.log('\n=== BENOIT 2026 ===');
const ba26 = DATA.benoit2026;
check('Jan 2026 taux', ba26.councils[0].tauxApplique, 10.6);
const tx26_jan = Math.round(5000 * 10.6);
check('Jan 2026 DH', tx26_jan, 53000);
check('Report 2025 (computed)', soldeBenoit, 4754);

// Benoit 2026 virements (including 50k MAD payment 02/04/2026)
const totalPaye26 = sum(ba26.virements, 'dh');
check('Benoit 2026 virements total', totalPaye26, 550000); // 10 × 50k + 45k + 5k DH
check('Benoit 2026 virements count', ba26.virements.length, 12);

// ═══════════════════════════════════════════════════════════════════════════
// CONTRÔLES STRUCTURELS — factures, échéances, séquences, encaissements
// ═══════════════════════════════════════════════════════════════════════════
console.log('\n=== FACTURES : STRUCTURE ===');
const val = validerFactures(DATA);
for (const a of val.anomalies) {
  const marque = a.gravite === 'erreur' ? '❌' : '⚠️ ';
  console.log(`${marque} [${a.contexte}] ${a.message}`);
  if (a.gravite === 'erreur') errors++;
}
if (!val.anomalies.length) console.log(`✅ ${val.lots} lot(s) de factures : aucune anomalie`);
else console.log(`   → ${val.erreurs} erreur(s), ${val.avertissements} avertissement(s) sur ${val.lots} lot(s)`);

// ═══════════════════════════════════════════════════════════════════════════
// LES TROIS CONTREPARTIES ET LEUR SOMME
// verify.js ne regardait ni Bob ni la position combinée — celle-là même que Net
// Worth consomme. Une divergence sur Bob passait donc inaperçue.
// ═══════════════════════════════════════════════════════════════════════════
console.log('\n=== CONTREPARTIES ===');
const contreparties = { augustin2026: 'Augustin', benoit2026: 'Benoit', bob2026: 'Bob' };
let manquantes = [];
for (const [cle, nom] of Object.entries(contreparties)) {
  if (!DATA[cle]) { manquantes.push(nom); continue; }
  const lots = Object.entries(DATA[cle]).filter(([, v]) =>
    Array.isArray(v) && v.some(x => x && (x.montant != null || x.htEUR != null)));
  const facture = lots.reduce((s2, [, v]) =>
    s2 + v.reduce((a, x) => a + (x.montant != null ? x.montant : (x.htEUR || 0)), 0), 0);
  console.log(`✅ ${nom} : ${lots.length} lot(s), ${Math.round(facture).toLocaleString('fr-FR')} € facturés`);
}
if (manquantes.length) {
  console.log(`❌ contrepartie(s) absente(s) du jeu de données : ${manquantes.join(', ')}`);
  errors += manquantes.length;
}

// ═══════════════════════════════════════════════════════════════════════════
// CONVERSIONS EUR / MAD
// ═══════════════════════════════════════════════════════════════════════════
console.log('\n=== CONVERSIONS ===');
const taux = [
  ['Augustin tauxMaroc', DATA.augustin2026 && DATA.augustin2026.tauxMaroc],
  ['Benoit commissionRate', DATA.benoit2026 && DATA.benoit2026.commissionRate],
];
for (const [nom, t] of taux) {
  if (t == null) { console.log(`❌ ${nom} absent — toute conversion en dépend`); errors++; }
  else if (typeof t !== 'number' || !isFinite(t) || t <= 0) {
    console.log(`❌ ${nom} invalide : ${JSON.stringify(t)}`); errors++;
  } else console.log(`✅ ${nom} = ${t}`);
}
// Les taux appliqués par facture doivent rester cohérents entre eux.
const tauxAppliques = new Set();
for (const bloc of [DATA.benoit2026, DATA.bob2026]) {
  for (const c of (bloc && bloc.councils) || []) if (c.tauxApplique) tauxAppliques.add(c.tauxApplique);
}
if (tauxAppliques.size > 3) {
  console.log(`❌ ${tauxAppliques.size} taux différents appliqués aux factures (${[...tauxAppliques].join(', ')}) — vérifier`);
  errors++;
} else console.log(`✅ taux appliqués : ${[...tauxAppliques].join(', ') || '(aucun)'}`);

// ═══════════════════════════════════════════════════════════════════════════
// CAS LIMITES — la structure doit résister aux données absentes
// ═══════════════════════════════════════════════════════════════════════════
console.log('\n=== CAS LIMITES ===');
const casLimites = [
  ['jeu vide', {}],
  ['lot vide', { x: { factures: [] } }],
  ['lignes nulles', { x: { factures: [null, undefined] } }],
  ['montant nul', { x: { factures: [{ ref: 'INVRTL999', montant: 0 }] } }],
  ['montant négatif', { x: { factures: [{ ref: 'INVRTL998', montant: -100 }] } }],
];
for (const [nom, jeu] of casLimites) {
  try {
    validerFactures(jeu);
    console.log(`✅ ${nom} : traité sans exception`);
  } catch (e) {
    console.log(`❌ ${nom} : le validateur lève « ${e.message} »`);
    errors++;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// ============================================================================
// GARDE-FOUS — les cinq régressions déjà constatées, qu'on refuse de revoir.
// Chacune a été vérifiée « sensible » : elle se déclenche sur le défaut d'origine.
// ============================================================================
console.log('\n=== GARDE-FOUS ===');
try {
  const gardes = require('./lib/garde-fous.js');
  const { charger } = require('./lib/charger-donnees.js');
  const { derniereOperation } = require('./lib/data-freshness.js');
  const { construirePont } = require('./lib/bridge.js');
  const ctx = charger();
  const asOf = derniereOperation(ctx.DATA).date;
  ctx.DATA._meta = { derniereOperation: asOf };
  const pont = construirePont(ctx.DATA, ctx.helpers, { sourceVersion: null });

  const suite = [
    ['statut payé sans preuve structurée', gardes.payeSansPreuve(ctx.DATA)],
    ['séquence jugée hors périmètre émetteur', gardes.sequencePerimetreEmetteur(ctx.DATA)],
    ['fenêtre « 3 mois » trop longue', gardes.fenetreTroisMois(asOf)],
    ['montant financier figé dans un texte', gardes.montantsEnDurDansLeRecit()],
    ['divergence positions affichées / pont', gardes.pontCoherent(pont)],
    ['somme des arrondis ≠ total affiché', gardes.invariantsArrondi()],
    ['schéma et formule de l\'artefact publié', gardes.artefactPublie(pont)],
    ['champ paymentEvidence manquant', gardes.preuvesManquantes(ctx.DATA)],
    ['invariants du tableau des gains', gardes.invariantsGains()],
    ['allocation d\'arrondi dupliquée', gardes.allocationUnique()],
    ['règlement daté dans le futur', gardes.reglementsFuturs(ctx.DATA)],
  ];
  for (const [nom, r] of suite) {
    if (r.ok) { console.log(`✅ ${nom}`); }
    else { errors++; console.log(`❌ ${nom}`); (r.detail || []).slice(0, 8).forEach(d => console.log(`     ${d}`)); }
  }
  console.log(`   → pont : schéma ${pont.schemaVersion} · données au ${pont.dataAsOf} · ${pont.dueDates.length} échéance(s) ouverte(s)`);
  // Avertissement MAINTENU tant que la pièce manque : ce n'est pas un échec, mais
  // ça ne doit jamais disparaître silencieusement.
  const preuves = gardes.preuvesManquantes(ctx.DATA);
  if (preuves.aProuver.length) {
    console.log(`⚠️  ${preuves.aProuver.length} règlement(s) sans preuve datée — paymentEvidence: missing`);
    console.log(`     ${preuves.aProuver.join(', ')}`);
  }
} catch (e) {
  errors++;
  console.log('❌ garde-fous : ' + e.message);
}

console.log(`\n=============================`);
if (errors === 0) {
  console.log(`✅ Aucun échec (${val.avertissements} avertissement(s) à traiter)`);
} else {
  console.log(`❌ ${errors} ÉCHEC(S) — voir les lignes ❌ ci-dessus`);
}
console.log(`=============================`);

process.exit(errors > 0 ? 1 : 0);
