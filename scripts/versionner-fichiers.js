#!/usr/bin/env node
// Écrit versions-fichiers.js : un identifiant de contenu (sha-256 tronqué) par fichier
// chargé par la page. Appelé par encrypt.js et par le poller P2P ; tests/versions.test.js
// échoue si le manifeste ne correspond plus aux fichiers (oubli de régénération).
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const RACINE = path.join(__dirname, '..');
const FICHIERS = ['render-i18n.js', 'game-2048.js', 'data-enc.js', 'data-priv.enc.js', 'data-history.enc.js', 'render-helpers.js', 'lib/bridge.js',
  'render-amine.js', 'render-augustin.js', 'render-benoit.js', 'render-bob.js', 'render-radar.js', 'render-fxp2p.js',
  'render-gains.js', 'render-journal.js', 'render-cockpit.js', 'render-main.js'];

function manifeste(racine = RACINE) {
  const v = {};
  for (const f of FICHIERS) {
    const p = path.join(racine, f);
    if (fs.existsSync(p)) v[f] = crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex').slice(0, 12);
  }
  return v;
}
function contenu(v) {
  return '// Généré par scripts/versionner-fichiers.js — NE PAS ÉDITER.\n'
    + '// Identifiant de contenu par fichier : le navigateur garde en cache ce qui n\'a pas changé.\n'
    + 'window.VERSIONS_FICHIERS = ' + JSON.stringify(v, null, 1) + ';\n';
}
if (require.main === module) {
  fs.writeFileSync(path.join(RACINE, 'versions-fichiers.js'), contenu(manifeste()));
  console.log('→ versions-fichiers.js (' + Object.keys(manifeste()).length + ' fichiers)');
}
module.exports = { manifeste, contenu, FICHIERS };
