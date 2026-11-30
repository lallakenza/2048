#!/usr/bin/env node
// ============================================================================
// Contrôle LOCAL de confidentialité : lit les références privées À L'EXÉCUTION
// dans la source hors dépôt (table des alias), puis vérifie qu'aucune n'apparaît
// dans un fichier versionné. Ne fonctionne qu'avec la source privée : en CI, ce
// sont les règles publiques et les fixtures synthétiques qui tournent
// (tests/confidentialite-publique.test.js).
//
// Rien de privé n'est jamais affiché : un constat cite fichier, ligne et numéro
// de référence. L'historique Git (messages de commit) est compté à part, pour
// information : le purger est une décision du propriétaire (AUD-03).
// ============================================================================
'use strict';
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const C = require('../lib/confidentialite.js');

const RACINE = path.join(__dirname, '..');
const SOURCE = process.env.FACT_DATA_SOURCE || path.join(require('os').homedir(), 'facturation-data', 'source.js');
if (!fs.existsSync(SOURCE)) {
  console.log('⏭  Source privée absente : contrôle local ignoré (les contrôles publics restent actifs).');
  process.exit(0);
}

function referencesPrivees() {
  const src = require(SOURCE);
  const refs = new Set();
  // Chaque table d'alias a la forme { map: { nomRéel: alias }, replace: [[nomRéel, alias], …] }.
  const tables = [src.FULL_DATA && src.FULL_DATA._nick, src.NICK_FULL, src.NICK_BEN, src.NICK_BOB].filter(Boolean);
  for (const t of tables) {
    for (const k of Object.keys(t.map || {})) refs.add(k);
    for (const r of t.replace || []) if (Array.isArray(r) && typeof r[0] === 'string') refs.add(r[0]);
  }
  // Liste complémentaire facultative, tenue hors dépôt (un nom par ligne).
  const extra = path.join(path.dirname(SOURCE), 'references-privees.txt');
  if (fs.existsSync(extra)) fs.readFileSync(extra, 'utf8').split('\n').map(s => s.trim()).filter(Boolean).forEach(r => refs.add(r));
  // Les alias publics ne sont pas des références privées.
  for (const a of ['Augustin', 'Benoit', 'Bob', 'Amine']) refs.delete(a);
  return [...refs].filter(r => r.length >= 3);
}

const refs = referencesPrivees();
const versionnes = execSync('git ls-files', { cwd: RACINE, encoding: 'utf8' }).split('\n').filter(Boolean);
const constats = [];
for (const f of versionnes) {
  if (C.estBlobChiffre(f) || f.startsWith('tests/fixtures/') || /\.(png|jpe?g|gif|ico)$/i.test(f) || !fs.existsSync(path.join(RACINE, f))) continue;
  constats.push(...C.analyserContenu(f, fs.readFileSync(path.join(RACINE, f), 'utf8'), refs));
}
let historique = 0;
try {
  const msgs = execSync('git log --format=%B', { cwd: RACINE, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  historique = C.analyserContenu('historique', msgs, refs).length;
} catch (e) { historique = -1; }

console.log(`Contrôle local : ${refs.length} référence(s) privée(s) lue(s) à l'exécution, ${versionnes.length} fichiers versionnés.`);
if (historique > 0) console.log(`ℹ️  Historique Git : ${historique} ligne(s) de message de commit concernée(s) — hors périmètre de ce contrôle (AUD-03, décision du propriétaire).`);
if (constats.length) {
  console.error(`✗ ${constats.length} occurrence(s) dans des fichiers versionnés :`);
  for (const c of constats) console.error(`   ${c.chemin}:${c.ligne}  (${c.regle})`);
  process.exit(1);
}
console.log('✓ Aucune référence privée ni donnée bancaire dans les fichiers versionnés.');
