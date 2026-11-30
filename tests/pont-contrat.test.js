// Contrat 1.0.0 du pont Facturation → Networth, côté producteur (fixtures synthétiques).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { validerPontMinimal } = require('../lib/bridge.js');
const BASE = require('./fixtures/pont-synthetique.json');
const variante = f => { const p = JSON.parse(JSON.stringify(BASE)); f(p); return validerPontMinimal(p); };

test('un contrat complet est accepté', () => assert.deepEqual(validerPontMinimal(BASE), { ok: true, erreurs: [] }));

const CAS = {
  'contrepartie manquante': p => { delete p.positionsGross.bob; },
  'montant non entier': p => { p.positionsGross.augustin = 1200.5; p.netPositionMad = -2199.5; },
  'net décalé de 1 DH': p => { p.netPositionMad = -2199; },
  'date au bon format mais inexistante': p => { p.dataAsOf = '2030-02-30'; },
  'date illisible': p => { p.dataAsOf = '15/01/2030'; },
  'compensation absente': p => { delete p.nettingApplied; },
  'compensation activée': p => { p.nettingApplied = true; },
  'schéma incompatible': p => { p.schemaVersion = '2.0.0'; },
  'devise autre que MAD': p => { p.currency = 'EUR'; },
  'convention de signe différente': p => { p.signConvention = 'positif = Amine doit au tiers'; },
  'generatedAt illisible': p => { p.generatedAt = 'hier'; },
};
for (const [nom, f] of Object.entries(CAS)) {
  test('rejeté : ' + nom, () => assert.equal(variante(f).ok, false));
}

test('un champ supplémentaire sans effet sur les positions reste toléré', () => {
  assert.equal(variante(p => { p.commentaire = 'extension compatible'; }).ok, true);
  assert.equal(variante(p => { p.schemaVersion = '1.1.0'; }).ok, true, 'une version mineure reste compatible');
});

test('l’artefact versionné est valide et produit par la version de la page', () => {
  const fs = require('fs'), path = require('path');
  const racine = path.join(__dirname, '..');
  const pont = JSON.parse(fs.readFileSync(path.join(racine, 'data/networth-bridge.json'), 'utf8'));
  const html = fs.readFileSync(path.join(racine, 'index.html'), 'utf8');
  const version = (html.match(/window\.APP_VERSION\s*=\s*'([^']+)'/) || [])[1];
  assert.deepEqual(validerPontMinimal(pont).erreurs, []);
  assert.equal(pont.producerVersion, version, 'après un changement de version, relancer node encrypt.js pour régénérer le pont');
});
