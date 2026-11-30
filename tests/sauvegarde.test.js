// Sauvegarde chiffrée de la source : aller-retour identique, refus si phrase ou archive invalide (fixture).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const S = require('../scripts/sauvegarde-source.js');

function dossierFictif() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'fsv-'));
  fs.writeFileSync(path.join(d, 'source.js'), 'module.exports = { FULL_DATA: { fictif: true, montant: 1234 } };\n');
  fs.writeFileSync(path.join(d, 'references-privees.txt'), 'Zéphyrin Quelconque\n');
  return d;
}

test('sauvegarder puis restaurer redonne des fichiers identiques octet pour octet', () => {
  const src = dossierFictif(), cible = fs.mkdtempSync(path.join(os.tmpdir(), 'fsv-c-')), rest = fs.mkdtempSync(path.join(os.tmpdir(), 'fsv-r-'));
  const s = S.sauvegarder(src, cible, 'phrase de test fictive');
  const r = S.restaurer(s.archive, rest, 'phrase de test fictive');
  assert.deepEqual(r.fichiers, s.fichiers);
  for (const f of ['source.js', 'references-privees.txt'])
    assert.ok(fs.readFileSync(path.join(src, f)).equals(fs.readFileSync(path.join(rest, f))), f);
  assert.equal(require(path.join(rest, 'source.js')).FULL_DATA.montant, 1234, 'la restauration se relit avec les outils habituels');
  assert.ok(!fs.readFileSync(s.archive).includes(Buffer.from('fictif')), 'aucun clair dans l’archive');
});

test('une phrase incorrecte ou une archive altérée est refusée', () => {
  const s = S.sauvegarder(dossierFictif(), fs.mkdtempSync(path.join(os.tmpdir(), 'fsv-c-')), 'bonne phrase');
  assert.throws(() => S.restaurer(s.archive, fs.mkdtempSync(path.join(os.tmpdir(), 'x-')), 'mauvaise phrase'), /refusé/);
  const buf = fs.readFileSync(s.archive); buf[buf.length - 5] ^= 1; fs.writeFileSync(s.archive, buf);
  assert.throws(() => S.restaurer(s.archive, fs.mkdtempSync(path.join(os.tmpdir(), 'x-')), 'bonne phrase'), /refusé/);
});
