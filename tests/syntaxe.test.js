// Chaque fichier JavaScript versionné doit au moins se compiler : une faute de syntaxe
// dans un fichier que les autres tests ne chargent pas casserait le site en silence.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execSync } = require('child_process');
const RACINE = path.join(__dirname, '..');

const fichiers = execSync('git ls-files "*.js"', { cwd: RACINE, encoding: 'utf8' })
  .split('\n').filter(f => f && !f.endsWith('.enc.js') && fs.existsSync(path.join(RACINE, f)));

test('tous les fichiers JavaScript versionnés se compilent', () => {
  const echecs = [];
  for (const f of fichiers) {
    const code = fs.readFileSync(path.join(RACINE, f), 'utf8').replace(/^#!.*/, '');
    try { new vm.Script(code, { filename: f }); }
    catch (e) { echecs.push(`${f} : ${e.message}`); }
  }
  assert.deepEqual(echecs, []);
  assert.ok(fichiers.length >= 20, 'liste des fichiers anormalement courte');
});
