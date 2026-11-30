// Cache navigateur par identifiant de contenu, et historique P2P chargé à la demande (AUD-12).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { manifeste } = require('../scripts/versionner-fichiers.js');
const RACINE = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(RACINE, 'index.html'), 'utf8');

test('le manifeste versions-fichiers.js correspond au contenu des fichiers', () => {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(RACINE, 'versions-fichiers.js'), 'utf8'), ctx);
  assert.deepEqual({ ...ctx.window.VERSIONS_FICHIERS }, manifeste(), 'relancer node scripts/versionner-fichiers.js (ou node encrypt.js)');
});

test('la page d’accueil ne charge pas l’historique P2P', () => {
  const chargeur = html.slice(html.indexOf('var scripts = ['), html.indexOf('];', html.indexOf('var scripts = [')));
  assert.ok(chargeur.length > 0);
  assert.ok(!chargeur.includes('data-history.enc.js'), 'data-history.enc.js est chargé au démarrage');
  assert.ok(/window\.assurerHistoriqueP2P\s*=/.test(html), 'chargement à la demande absent');
});

test('plus de cache-busting systématique sur les scripts', () => {
  assert.ok(!/src="' \+ src \+ '\?t=/.test(html), 'les scripts portent encore ?t=Date.now()');
  assert.ok(/\?v=' \+ window\.versionDeFichier\(src\)/.test(html));
});
