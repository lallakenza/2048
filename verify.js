// ============================================================================
// verify.js — contrôles des données de facturation, sur la source privée.
//
// Usage : node verify.js            invariants + structure + garde-fous + empreinte
//         node verify.js --figer    idem, puis enregistre l'empreinte courante comme
//                                   référence (après avoir revu les écarts annoncés)
//
// Ce fichier ne contient AUCUN montant. Les anciens totaux écrits à la main (montants
// réels dans un dépôt public, corrigés à chaque saisie, et plusieurs contrôles qui
// comparaient une formule à elle-même) sont remplacés par :
//   1. des INVARIANTS (lib/invariants.js) qui tiennent quelles que soient les données ;
//   2. une EMPREINTE de non-régression générée localement (lib/empreinte.js), écrite
//      hors dépôt : toute variation d'un chiffre affiché, d'une position, d'une
//      échéance ou du pont est listée, et doit être acceptée explicitement (--figer).
// ============================================================================
'use strict';
const fs = require('fs');
const path = require('path');

const SOURCE = process.env.FACT_DATA_SOURCE || path.join(require('os').homedir(), 'facturation-data', 'source.js');
if (!fs.existsSync(SOURCE)) {
  console.error('✗ Source introuvable : ' + SOURCE);
  console.error('  Les données en clair vivent hors du dépôt. Renseigne FACT_DATA_SOURCE si besoin.');
  process.exit(2);
}
const FIGER = process.argv.includes('--figer');
const SRC = require(SOURCE);
const { validerFactures } = require('./lib/validate-invoices.js');
const { tousLesInvariants } = require('./lib/invariants.js');
const { construireJournal } = require('./render-journal.js');
const bridge = require('./lib/bridge.js');
const { charger } = require('./lib/charger-donnees.js');
const { derniereOperation } = require('./lib/data-freshness.js');

let erreurs = 0, avertissements = 0;
const titre = t => console.log('\n=== ' + t + ' ===');

// ── Données telles que le site les voit (overlay privé appliqué) ─────────────
const ctx = charger();
const asOf = derniereOperation(ctx.DATA).date;
ctx.DATA._meta = { derniereOperation: asOf };
const H = { a: ctx.helpers.computeAugustinPosition(), b: ctx.helpers.computeBenoitSolde(), bo: ctx.helpers.computeBobSolde() };
const pont = bridge.construirePont(ctx.DATA, ctx.helpers, { sourceVersion: null });

// ── 1. Invariants ─────────────────────────────────────────────────────────────
titre('INVARIANTS');
for (const inv of tousLesInvariants({ DATA: ctx.DATA, PRIV: ctx.PRIV, H, pont, bridge, construireJournal })) {
  if (inv.ok) { console.log(`✅ ${inv.nom}`); continue; }
  const avert = inv.gravite === 'avertissement';
  if (avert) avertissements++; else erreurs++;
  console.log(`${avert ? '⚠️ ' : '❌'} ${inv.nom}`);
  inv.detail.slice(0, 8).forEach(d => console.log('     ' + d));
}

// ── 2. Structure des factures (2025 clos : contrôles de forme en sourdine) ─────
titre('FACTURES : STRUCTURE');
const val = validerFactures(SRC.FULL_DATA);
for (const a of val.anomalies) {
  if (a.gravite === 'info') continue;
  console.log(`${a.gravite === 'erreur' ? '❌' : '⚠️ '} [${a.contexte}] ${a.message}`);
  if (a.gravite === 'erreur') erreurs++; else avertissements++;
}
if (val.infos) console.log(`ℹ️  exercice clos : ${val.infos} contrôle(s) de forme en sourdine (échéance absente, statut des séries anciennes) — contrôles de fond actifs`);
if (!val.erreurs && !val.avertissements) console.log(`✅ ${val.lots} lot(s) de factures : aucune anomalie hors exercice clos`);

// Le validateur doit résister aux données absentes.
for (const [nom, jeu] of [['jeu vide', {}], ['lot vide', { x: { factures: [] } }], ['lignes nulles', { x: { factures: [null, undefined] } }],
  ['montant nul', { x: { factures: [{ ref: 'INVRTL999', montant: 0 }] } }], ['montant négatif', { x: { factures: [{ ref: 'INVRTL998', montant: -100 }] } }]]) {
  try { validerFactures(jeu); } catch (e) { console.log(`❌ validateur : ${nom} lève « ${e.message} »`); erreurs++; }
}

// ── 3. Garde-fous : régressions déjà vécues ─────────────────────────────────
titre('GARDE-FOUS');
try {
  const g = require('./lib/garde-fous.js');
  const suite = [
    ['statut payé sans preuve structurée', g.payeSansPreuve(ctx.DATA)],
    ['séquence jugée hors périmètre émetteur', g.sequencePerimetreEmetteur(ctx.DATA)],
    ['fenêtre « 3 mois » trop longue', g.fenetreTroisMois(asOf)],
    ['montant financier figé dans un texte', g.montantsEnDurDansLeRecit()],
    ['divergence positions affichées / pont', g.pontCoherent(pont)],
    ['somme des arrondis ≠ total affiché', g.invariantsArrondi()],
    ['schéma et formule de l\'artefact publié', g.artefactPublie(pont)],
    ['champ paymentEvidence manquant', g.preuvesManquantes(ctx.DATA)],
    ['invariants du tableau des gains', g.invariantsGains()],
    ['allocation d\'arrondi dupliquée', g.allocationUnique()],
    ['règlement daté dans le futur', g.reglementsFuturs(ctx.DATA)],
  ];
  for (const [nom, r] of suite) {
    if (r.ok) console.log(`✅ ${nom}`);
    else { erreurs++; console.log(`❌ ${nom}`); (r.detail || []).slice(0, 8).forEach(d => console.log('     ' + d)); }
  }
  console.log(`   → pont : schéma ${pont.schemaVersion} · données au ${pont.dataAsOf} · ${pont.dueDates.length} échéance(s) ouverte(s)`);
  const preuves = g.preuvesManquantes(ctx.DATA);
  if (preuves.aProuver.length) {
    avertissements++;
    console.log(`⚠️  ${preuves.aProuver.length} règlement(s) sans preuve datée — ${preuves.aProuver.join(', ')}`);
  }
} catch (e) { erreurs++; console.log('❌ garde-fous : ' + e.message); }

// ── 4. Empreinte de non-régression (hors dépôt) ─────────────────────────────
titre('EMPREINTE');
const E = require('./lib/empreinte.js');
const courante = E.calculerEmpreinte(SRC);
const ref = E.cheminReference();
const enErreur = Object.entries(courante.vues).filter(([, v]) => v.erreur);
enErreur.forEach(([k, v]) => { erreurs++; console.log(`❌ vue ${k} : ${v.erreur}`); });
if (!fs.existsSync(ref)) {
  avertissements++;
  console.log(`⚠️  aucune empreinte de référence (${ref}) — relance avec --figer après revue`);
} else {
  const { compares, ecarts } = E.comparer(JSON.parse(fs.readFileSync(ref, 'utf8')), courante);
  if (!ecarts.length) console.log(`✅ ${compares} valeurs identiques à la référence`);
  else if (!FIGER) {
    erreurs++;
    console.log(`❌ ${ecarts.length} écart(s) sur ${compares} valeurs — attendus après une saisie : revoir puis « node verify.js --figer »`);
    const parVue = {};
    for (const e of ecarts) {
      const m = e.chemin.match(/^vues\.([^.]+)\./);
      if (m) parVue[m[1]] = (parVue[m[1]] || 0) + 1;
      else console.log(`     ${e.chemin} : ${JSON.stringify(e.avant)} → ${JSON.stringify(e.apres)}`);
    }
    for (const [v, n] of Object.entries(parVue)) console.log(`     vue ${v} : ${n} nombre(s) affiché(s) différent(s)`);
  } else console.log(`ℹ️  ${ecarts.length} écart(s) acceptés`);
}
if (FIGER) {
  fs.mkdirSync(path.dirname(ref), { recursive: true });
  fs.writeFileSync(ref, JSON.stringify(courante, null, 1));
  console.log(`📌 empreinte de référence enregistrée : ${ref}`);
}

console.log('\n=============================');
console.log(erreurs ? `❌ ${erreurs} ÉCHEC(S) — voir les lignes ❌ ci-dessus` : `✅ Aucun échec (${avertissements} avertissement(s) à traiter)`);
console.log('=============================');
process.exit(erreurs ? 1 : 0);
