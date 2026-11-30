// Contrôles de confidentialité reproductibles SANS la source privée (CI comprise).
// Les références interdites utilisées ici sont synthétiques ; les vraies sont lues
// à l'exécution par scripts/confidentialite-locale.js, jamais écrites dans le dépôt.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const C = require('../lib/confidentialite.js');

const RACINE = path.join(__dirname, '..');
const lire = f => fs.readFileSync(path.join(RACINE, f), 'utf8');
const versionnes = execSync('git ls-files', { cwd: RACINE, encoding: 'utf8' }).split('\n').filter(Boolean);
const REFS_SYNTHETIQUES = ['Zéphyrin Quelconque'];

test('la fixture synthétique de données interdites est détectée, sans recopier la valeur', () => {
  const contenu = lire('tests/fixtures/donnees-interdites-synthetiques.txt');
  const constats = C.analyserContenu('fixture', contenu, REFS_SYNTHETIQUES);
  const regles = new Set(constats.map(c => c.regle));
  assert.ok(regles.has('reference-privee#1'), 'nom de référence non détecté');
  assert.ok(regles.has('iban'), 'IBAN non détecté');
  assert.ok(regles.has('rib-maroc-24-chiffres'), 'RIB non détecté');
  assert.ok(regles.has('carte-bancaire'), 'numéro de carte non détecté');
  assert.equal(constats.filter(c => c.regle === 'reference-privee#1').length, 2, 'casse et accents doivent être ignorés');
  const sortie = JSON.stringify(constats);
  assert.ok(!/Quelconque|5390|4111/i.test(sortie), 'un constat ne doit jamais contenir la valeur trouvée');
});

test('un nom de référence ne déclenche pas sur un mot plus long qui le contient', () => {
  assert.equal(C.analyserContenu('x', 'Quelconques et Zéphyrinade', ['Quelconque']).length, 0);
  assert.equal(C.analyserContenu('x', 'chez Quelconque.', ['Quelconque']).length, 1);
});

test('aucun fichier versionné ne porte d’IBAN, de RIB ni de numéro de carte', () => {
  const constats = [];
  for (const f of versionnes) {
    if (C.estBlobChiffre(f) || f.startsWith('tests/fixtures/') || /\.(png|jpe?g|gif|ico)$/i.test(f)) continue;
    if (!fs.existsSync(path.join(RACINE, f))) continue;
    constats.push(...C.analyserContenu(f, lire(f), []));
  }
  assert.deepEqual(constats, []);
});

test('la publication GitHub Pages se limite aux fichiers d’exécution', () => {
  const publies = C.ensemblePublie(versionnes, lire('_config.yml'));
  assert.deepEqual(C.publicationNonAutorisee(publies), [], 'fichiers publiés hors liste autorisée');
  for (const f of ['tests/confidentialite-publique.test.js', 'lib/confidentialite.js', 'encrypt.js', 'verify.js', 'README.md', 'scripts/poll-p2p.js'])
    assert.ok(!publies.includes(f), f + ' ne doit pas être publié');
  for (const f of ['index.html', 'render-radar.js', 'lib/bridge.js', 'data/networth-bridge.json'])
    assert.ok(publies.includes(f), f + ' doit rester publié');
});

test('la sémantique d’exclusion suit Jekyll sur les cas utilisés', () => {
  const ex = ['scripts/', '*.md', 'encrypt.js', 'tests/'];
  assert.ok(C.estExclu('scripts/poll-p2p.js', ex));
  assert.ok(C.estExclu('CHANGELOG.md', ex));
  assert.ok(C.estExclu('docs/guide.md', ex));
  assert.ok(C.estExclu('tests/fixtures/a.txt', ex));
  assert.ok(C.estExclu('.github/workflows/a.yml', ex));
  assert.ok(C.estExclu('_config.yml', ex));
  assert.ok(!C.estExclu('render-radar.js', ex));
  assert.ok(!C.estExclu('lib/bridge.js', ex));
});

test('la source de données ne revient pas dans le dépôt', () => {
  const erreurs = C.controlesStructurels({ encryptJs: lire('encrypt.js'), gitignore: lire('.gitignore'), fichiersVersionnes: versionnes });
  assert.deepEqual(erreurs, []);
  // Le contrôle échoue bien quand la règle est violée (fixture en mémoire).
  assert.ok(C.controlesStructurels({ encryptJs: 'const FULL_DATA = {' + 'x'.repeat(600), gitignore: '', fichiersVersionnes: ['.nojekyll'] }).length >= 3);
});
