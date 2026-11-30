// ============================================================================
// invariants.js — règles qui doivent tenir QUELLES QUE SOIENT les données.
//
// Aucune valeur métier ici : pas de total attendu, pas de montant. Les montants de
// référence vivent dans l'EMPREINTE, générée localement hors dépôt (lib/empreinte.js).
// Chaque invariant compare deux informations indépendantes (deux saisies, deux
// calculs, un calcul et sa publication) : il peut donc réellement échouer.
// tests/invariants.test.js le prouve, cas par cas, sur fixtures synthétiques.
// ============================================================================
'use strict';

const somme = (arr, k) => (arr || []).reduce((s, x) => s + (typeof k === 'function' ? k(x) : (x && x[k]) || 0), 0);
const egal = (a, b, tol = 0.005) => Math.abs(a - b) <= tol;
const r = (nom, detail, gravite) => ({ nom, ok: detail.length === 0, detail, gravite: gravite || 'erreur' });

/** Clôture 2025 (solde des mois février→décembre) = report porté en 2026. */
function clotureEgaleReport(DATA) {
  const a25 = DATA.augustin2025, a26 = DATA.augustin2026;
  if (!a25 || !a26) return r('clôture 2025 = report 2026', []);
  const mois = (a25.mois || []).slice(1); // janvier porte l'antériorité, hors clôture (règle établie)
  const solde = somme(mois, 'actuals') - somme(mois, m => (m.bym || 0) + (m.maroc || 0) + (m.divers || 0));
  return r('clôture 2025 = report 2026', egal(solde, a26.report2025) ? [] : [`solde de clôture ${solde} ≠ report2025 ${a26.report2025}`]);
}

/** 2025 : le récapitulatif mensuel et le détail des pièces racontent la même histoire. */
function coherence2025(DATA) {
  const a = DATA.augustin2025; const d = [];
  if (!a) return r('2025 : récapitulatif = détail', d);
  const maroc = somme(a.mois, 'maroc');
  if (!egal(maroc, somme(a.virementsMaroc, 'excelEUR'))) d.push('Maroc mensuel ≠ détail des virements (EUR)');
  if (a.tauxMaroc && !egal(maroc, somme(a.virementsMaroc, 'totalDH') / a.tauxMaroc)) d.push('Maroc mensuel ≠ détail des virements (DH ÷ taux)');
  if (!egal(somme(a.mois, 'divers'), somme(a.divers, 'montant'))) d.push('divers mensuels ≠ détail des divers');
  if (!egal(somme(a.mois, 'actuals'), somme(a.rtl, 'montant'))) d.push('actuals mensuels ≠ factures RTL');
  return r('2025 : récapitulatif = détail', d);
}

/** Payé ≤ facturé ≤ couru, pour chaque flux. Une inversion trahit un statut mal posé. */
function ordrePayeFactureCouru(A) {
  const d = [];
  const chaine = (nom, ...v) => { for (let i = 1; i < v.length; i++) if (v[i - 1] > v[i] + 0.005) d.push(`${nom} : ${v.join(' ≤ ')} non respecté`); };
  chaine('RTL', A.rtlPaidHT, A.totalInvoiced, A.totalFacture);
  chaine('AZCS via Majalis', A.azcsRecuPaid, A.azcsRecuInvoiced, A.azcsRecuAll);
  chaine('Bridgevale', A.bridgevaleEUR, A.bridgevaleEURFacture);
  return r('payé ≤ facturé ≤ couru', d);
}

/** Le statut d'affichage et le bloc de règlement disent la même chose. */
function statutCoherent(DATA) {
  const d = [];
  const vu = new Set();
  const visiter = (o) => {
    if (!o || typeof o !== 'object' || vu.has(o)) return; vu.add(o);
    if (Array.isArray(o)) return o.forEach(visiter);
    if (o.ref && o.reglement && o.statut != null) {
      const paye = o.statut === 'ok', regle = o.reglement.status === 'paid';
      if (paye !== regle) d.push(`${o.ref} : statut « ${o.statut} » mais règlement « ${o.reglement.status} »`);
      // Sans pièce (« missing »), l'absence de date est assumée et signalée ailleurs ;
      // une date manquante sur un règlement déclaré prouvé, non.
      if (regle && !o.reglement.paymentDate && o.reglement.paymentEvidenceStatus !== 'missing') d.push(`${o.ref} : réglée « ${o.reglement.paymentEvidenceStatus} » sans date de paiement`);
      if (!regle && o.reglement.paymentDate) d.push(`${o.ref} : date de paiement sur un règlement non payé`);
    }
    Object.values(o).forEach(visiter);
  };
  visiter(DATA);
  return r('statut = règlement', d);
}

/** Les virements « en cours » n'entrent dans aucun total. */
function enCoursHorsTotaux(DATA, A) {
  const a = DATA.augustin2026; const d = [];
  if (!a) return r('virements en cours hors des totaux', d);
  if (!egal(A.totalMAD, somme(a.virementsMaroc, 'dh'), 0)) d.push(`total Maroc calculé ${A.totalMAD} ≠ somme des virements exécutés ${somme(a.virementsMaroc, 'dh')}`);
  for (const v of a.virementsEnCours || []) if (v.dispatchFor) d.push(`virement en cours du ${v.date} porte dispatchFor : l'imputation se note dans « imputation »`);
  return r('virements en cours hors des totaux', d);
}

/** Un dispatch Bob n'éteint jamais la position d'Augustin. */
function dispatchBobSepare(DATA) {
  const d = [];
  const bob = (DATA.bob2026 && DATA.bob2026.virements) || [];
  const az = (DATA.augustin2026 && DATA.augustin2026.virementsMaroc) || [];
  bob.forEach(v => { if (v.dispatchFor !== 'bob') d.push(`virement Bob du ${v.date} sans dispatchFor: 'bob'`); });
  az.forEach(v => { if (v.dispatchFor) d.push(`virement Augustin du ${v.date} marqué dispatchFor: '${v.dispatchFor}'`); });
  const cles = new Set(bob.map(v => v.date + ':' + v.dh));
  az.forEach(v => { if (cles.has(v.date + ':' + v.dh)) d.push(`virement du ${v.date} (${v.dh} DH) compté chez Augustin ET chez Bob`); });
  return r('dispatch Bob séparé d’Augustin', d);
}

/** Le pont publié = les calculs, au signe près, et son net = la somme. */
function pontFidele(pont, H, B) {
  const d = [];
  const g = pont.positionsGross;
  const attendu = { augustin: Math.round(-H.a.posNetMAD), benoit: Math.round(-H.b.solde), bob: Math.round(-H.bo.solde) };
  for (const k of Object.keys(attendu)) if (g[k].signedMAD !== attendu[k]) d.push(`${k} publié ${g[k].signedMAD} ≠ calcul ${attendu[k]}`);
  if (g.total.signedMAD !== g.augustin.signedMAD + g.benoit.signedMAD + g.bob.signedMAD) d.push('net publié ≠ somme des trois positions');
  const v = B.validerPontMinimal(B.pontMinimal({ ...pont, sourceVersion: pont.sourceVersion || 'controle' }));
  d.push(...v.erreurs.map(e => 'contrat : ' + e));
  return r('pont = calculs', d);
}

/** Ordres Binance : identifiants présents et uniques, chronologie UTC, montants positifs. */
function ordresBinance(PRIV) {
  const d = [];
  const fx = PRIV && PRIV.fxP2P; if (!fx) return r('ordres Binance', d);
  const l2 = (fx.leg2 && fx.leg2.transactions) || [], l3 = (fx.leg3 && fx.leg3.transactions) || [];
  const tous = [...l2, ...l3];
  if (tous.some(t => !t.orderId)) d.push(`${tous.filter(t => !t.orderId).length} ordre(s) sans identifiant`);
  if (new Set(tous.map(t => t.orderId)).size !== tous.length) d.push('identifiants d’ordre en double');
  for (const [nom, arr] of [['achats', l2], ['ventes', l3]]) {
    const cles = arr.map(t => t.date + (t.hUTC || ''));
    if (cles.some((c, i) => i && c < cles[i - 1])) d.push(`${nom} hors ordre chronologique UTC`);
  }
  if (l3.some(t => !(t.tauxMarche > 0))) d.push('vente sans cours de marché');
  if (l2.some(t => !(t.aed > 0)) || l3.some(t => !(t.mad > 0))) d.push('montant d’ordre nul ou négatif');
  return r('ordres Binance', d);
}

/** Taux contractuels présents et plausibles. */
function tauxValides(DATA) {
  const d = [];
  const t = DATA.augustin2026 && DATA.augustin2026.tauxMaroc;
  if (!(t > 0)) d.push('tauxMaroc absent ou invalide');
  const c = DATA.benoit2026 && DATA.benoit2026.commissionRate;
  if (!(c > 0 && c < 1)) d.push('commissionRate Benoit hors de ]0, 1[');
  const appliques = new Set();
  for (const b of [DATA.benoit2026, DATA.bob2026]) for (const x of (b && b.councils) || []) if (x.tauxApplique) appliques.add(x.tauxApplique);
  if (appliques.size > 3) d.push(`${appliques.size} taux appliqués différents`);
  return r('taux contractuels', d);
}

/** Une référence de facture n'existe qu'une fois. */
function referencesUniques(DATA) {
  const d = [];
  const vu = new Map();
  const lots = [['augustin2026.rtl', DATA.augustin2026 && DATA.augustin2026.rtl], ['benoit2026.councils', DATA.benoit2026 && DATA.benoit2026.councils],
    ['bob2026.councils', DATA.bob2026 && DATA.bob2026.councils], ['augustin2026.virementsBridgevale', DATA.augustin2026 && DATA.augustin2026.virementsBridgevale]];
  for (const [lot, arr] of lots) for (const f of arr || []) {
    if (!f || !f.ref || f.ref === '—') continue;
    if (vu.has(f.ref)) d.push(`${f.ref} présente dans ${vu.get(f.ref)} et ${lot}`); else vu.set(f.ref, lot);
  }
  return r('références de facture uniques', d);
}

/** Taux privés : un décalage ou un doublon est une erreur ; un taux absent, un avertissement. */
function tauxPrives(DATA) {
  const a = DATA._anomaliesTauxPrives || [];
  const absents = a.filter(x => /taux de marché absent/.test(x));
  return [r('taux privés rattachés sans décalage', a.filter(x => !absents.includes(x))),
          r('taux de marché manquants', absents, 'avertissement')];
}

/**
 * Le journal des transactions (render-journal.js) raconte les mêmes soldes que les
 * fonctions de position : mêmes lignes confirmées, mêmes montants, même ordre de
 * grandeur au centime. Un statut lu différemment par le journal et par le calcul ferait
 * afficher un mouvement « exécuté » qui n'entre pas dans le solde, ou l'inverse.
 * H = { a: computeAugustinPosition(), b: computeBenoitSolde(), bo: computeBobSolde() }.
 */
function journalFidele(DATA, H, construireJournal) {
  const d = [];
  if (typeof construireJournal !== 'function') return r('journal = soldes', ['journal indisponible']);
  const ops = construireJournal(DATA, { facteurPerso: H.a && H.a.PERSO_FACTOR });
  const conf = (dossier, filtre) => ops.filter(o => o.dossier === dossier && o.etat === 'confirmed' && filtre(o));
  const tot = (arr, f) => arr.reduce((s, o) => s + f(o), 0);
  if (DATA.augustin2026 && H.a) {
    const rtl = tot(conf('augustin', o => o.libelle === 'op.rtlReceipt'), o => o.montant);
    const azcs = tot(conf('augustin', o => o.libelle === 'op.azcsCollected'), o => o.montant);
    const bv = tot(conf('augustin', o => o.libelle === 'op.bvPayment'), o => o.montant);
    const mad = tot(conf('augustin', o => o.libelle === 'op.madTransfer'), o => o.montant);
    const divPro = tot(conf('augustin', o => o.nature === 'adjustment'), o => -o.sens.amine * o.valeurs.company);
    if (!egal(rtl, H.a.rtlPaidHT)) d.push(`Augustin : RTL encaissé journal ${rtl} ≠ rtlPaidHT ${H.a.rtlPaidHT}`);
    if (DATA.benoit2026 && !egal(azcs, H.a.azcsRecuPaid)) d.push(`Augustin : AZCS journal ${azcs} ≠ azcsRecuPaid ${H.a.azcsRecuPaid}`);
    if (!egal(bv, H.a.bridgevaleEUR)) d.push(`Augustin : Bridgevale journal ${bv} ≠ bridgevaleEUR ${H.a.bridgevaleEUR}`);
    if (!egal(mad, H.a.totalMAD)) d.push(`Augustin : DH journal ${mad} ≠ totalMAD ${H.a.totalMAD}`);
    if (!egal(divPro, H.a.diversPro, 0.05)) d.push(`Augustin : ajustements journal ${divPro} ≠ diversPro ${H.a.diversPro}`);
  }
  for (const [dossier, h, net, paye] of [['benoit', H.b, 'netPaid26', 'totalPaye26'], ['bob', H.bo, 'netPaid', 'totalPaye']]) {
    if (!DATA[dossier + '2026'] || !h) continue;
    const n = tot(conf(dossier, o => o.nature === 'receipt'), o => o.valeurs.personalMAD || 0);
    const p = tot(conf(dossier, o => o.nature === 'transfer'), o => o.montant);
    if (!egal(n, h[net])) d.push(`${dossier} : net validé journal ${n} ≠ ${net} ${h[net]}`);
    if (!egal(p, h[paye])) d.push(`${dossier} : virements journal ${p} ≠ ${paye} ${h[paye]}`);
  }
  return r('journal = soldes', d);
}

function tousLesInvariants({ DATA, PRIV, H, pont, bridge, construireJournal }) {
  return [
    clotureEgaleReport(DATA), coherence2025(DATA), ordrePayeFactureCouru(H.a), statutCoherent(DATA),
    enCoursHorsTotaux(DATA, H.a), dispatchBobSepare(DATA), pontFidele(pont, H, bridge), ordresBinance(PRIV),
    tauxValides(DATA), referencesUniques(DATA), ...tauxPrives(DATA), journalFidele(DATA, H, construireJournal),
  ];
}

module.exports = { tousLesInvariants, clotureEgaleReport, coherence2025, ordrePayeFactureCouru, statutCoherent,
  enCoursHorsTotaux, dispatchBobSepare, pontFidele, ordresBinance, tauxValides, referencesUniques, tauxPrives, journalFidele };
