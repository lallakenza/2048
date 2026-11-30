#!/usr/bin/env node
// ============================================================================
// Serveur d'ESSAI de la bascule privée (aucune cible réelle). Simule la porte d'accès
// placée devant le site (rôle tenu en production par Cloudflare Access ou équivalent) :
//   public  — état actuel : tout fichier de la liste blanche est servi anonymement ;
//   prive   — porte fermée : sans jeton de session, aucune page ni aucun blob ; seul le
//             pont CHIFFRÉ reste lisible (inexploitable sans le secret du lecteur) ;
//   retour  — retour arrière de la PORTE seulement : le site redevient accessible, mais
//             avec les artefacts de la bascule (blobs à secrets forts, pont chiffré) ;
//             le pont en clair et les anciens blobs ne sont jamais republiés.
// Usage : node scripts/bascule/serveur-essai.js <dossier-du-site> <mode> [port]
// ============================================================================
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const PUBLIC_TOUJOURS = new Set(['/data/networth-bridge.chiffre.json', '/connexion']);

function creerServeur({ dossier, mode, jeton }) {
  return http.createServer((req, rep) => {
    const chemin = decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html');
    const cookie = String(req.headers.cookie || '');
    const authentifie = jeton && cookie.split(/;\s*/).includes('acces=' + jeton);
    if (chemin === '/connexion') { rep.writeHead(200, { 'content-type': 'text/html' }); return rep.end('<!doctype html><p>Connexion requise.</p>'); }
    if (mode === 'prive' && !authentifie && !PUBLIC_TOUJOURS.has(chemin)) {
      if (/\.html$/.test(chemin)) { rep.writeHead(302, { location: '/connexion' }); return rep.end(); }
      rep.writeHead(401); return rep.end();
    }
    const p = path.join(dossier, path.normalize(chemin).replace(/^(\.\.[/\\])+/, ''));
    if (!p.startsWith(dossier) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { rep.writeHead(404); return rep.end(); }
    rep.writeHead(200, { 'cache-control': mode === 'public' ? 'max-age=600' : 'private, no-store' });
    fs.createReadStream(p).pipe(rep);
  });
}

if (require.main === module) {
  const [dossier, mode = 'prive', port = '8799'] = process.argv.slice(2);
  const jeton = process.env.JETON_ESSAI || require('crypto').randomBytes(16).toString('hex');
  creerServeur({ dossier: path.resolve(dossier), mode, jeton }).listen(+port, '127.0.0.1', () =>
    console.log(`serveur d'essai « ${mode} » sur http://127.0.0.1:${port}/ (cookie acces=${process.env.JETON_ESSAI ? '…' : jeton})`));
}
module.exports = { creerServeur };
