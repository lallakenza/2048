#!/usr/bin/env node
// ============================================================================
// Répétition de la rétention P2P sur une COPIE de l'historique chiffré.
// N'écrit jamais data-history.enc.js : archive complète (privée) → compactage →
// mesures → rechiffrement d'une copie → relecture. N'affiche que des comptes et
// des tailles, aucune valeur.
//
// Usage : BINGA_PASSWORD=… node scripts/repeter-retention-p2p.js <data-history.enc.js> <dossier-archive-privé>
// ============================================================================
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { compacter, ajouterPoint } = require('../lib/retention-p2p.js');

const [fichier, dossier] = process.argv.slice(2);
const pwd = process.env.BINGA_PASSWORD;
if (!fichier || !dossier || !pwd) { console.error('usage : BINGA_PASSWORD=… node scripts/repeter-retention-p2p.js <historique> <archive>'); process.exit(2); }
const SALT = 'facturation-augustin-2025';
const cle = () => crypto.pbkdf2Sync(pwd.toUpperCase(), SALT, 100000, 32, 'sha256');
function dechiffrer(b64) {
  const raw = Buffer.from(b64, 'base64');
  const d = crypto.createDecipheriv('aes-256-gcm', cle(), raw.subarray(0, 12));
  d.setAuthTag(raw.subarray(12, 28));
  return JSON.parse(Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString('utf8'));
}
function chiffrer(obj) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', cle(), iv);
  const enc = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), enc]).toString('base64');
}
const sha = s => crypto.createHash('sha256').update(s).digest('hex');

const maintenant = Date.now();
const source = fs.readFileSync(fichier, 'utf8');
const histo = dechiffrer(source.match(/ENCRYPTED_HISTORY\s*=\s*"([^"]+)"/)[1]);
const entrees = histo.entries;

// 1. Archive complète, relue et comparée avant toute transformation.
fs.mkdirSync(dossier, { recursive: true, mode: 0o700 });
const jour = new Date().toISOString().slice(0, 10);
const archive = path.join(dossier, `p2p-historique-complet-${jour}.json`);
const texte = JSON.stringify(histo);
fs.writeFileSync(archive, texte, { mode: 0o600 });
fs.writeFileSync(archive + '.sha256', sha(texte) + '\n', { mode: 0o600 });
const relu = fs.readFileSync(archive, 'utf8');
const archiveOk = sha(relu) === sha(texte) && JSON.parse(relu).entries.length === entrees.length;

// 2. Compactage, mesures de couverture identiques à celles du graphe.
const compacte = compacter(entrees, { maintenant, joursDetail: 90 });
const fenetre = (h, j) => h.filter(e => Date.parse(e.ts) >= maintenant - j * 86400000).map(e => e.ts + '|' + JSON.stringify(e.spreads)).join('\n');
const fenetres = Object.fromEntries([7, 30, 90].map(j => [j + ' j', fenetre(compacte, j) === fenetre(entrees, j)]));
const pointsDetail = compacte.filter(e => !e.agrege).length;
const agreges = compacte.filter(e => e.agrege);
const conservation = agreges.reduce((s, e) => s + e.n, 0) + pointsDetail;
const doublons = entrees.length - new Set(entrees.map(e => String(e.ts).slice(0, 13))).size;
// Dans la fenêtre détaillée, deux points de la même heure n'en font qu'un (dédup) ;
// dans les agrégats, chaque point compte dans n. On attend donc : total − doublons récents.
const limite = new Date(maintenant - 90 * 86400000).toISOString().slice(0, 10);
const recents = entrees.filter(e => String(e.ts).slice(0, 10) >= limite);
const doublonsRecents = recents.length - new Set(recents.map(e => String(e.ts).slice(0, 13))).size;

// 3. Rechiffrement d'une COPIE, relecture, idempotence, réexécution du poller.
const copie = `const ENCRYPTED_HISTORY = "${chiffrer({ entries: compacte, lastAlertTs: histo.lastAlertTs || null })}";\n`;
const relecture = dechiffrer(copie.match(/"([^"]+)"/)[1]);
const idempotent = JSON.stringify(compacter(compacte, { maintenant, joursDetail: 90 })) === JSON.stringify(compacte);
const dernier = entrees[entrees.length - 1];
const rejoue = ajouterPoint(ajouterPoint(compacte, { ...dernier, ts: new Date(maintenant).toISOString() }), { ...dernier, ts: new Date(maintenant + 60000).toISOString() });

console.log(JSON.stringify({
  archive: { fichier: path.basename(archive), verifiee: archiveOk, points: entrees.length },
  avant: { points: entrees.length, octets: Buffer.byteLength(source), premier: String(entrees[0].ts).slice(0, 10), dernier: String(dernier.ts).slice(0, 10), heuresEnDouble: doublons },
  apres: { points: compacte.length, detailles: pointsDetail, agregatsJour: agreges.length, octets: Buffer.byteLength(copie),
    premier: String(compacte[0].ts).slice(0, 10), dernier: String(compacte[compacte.length - 1].ts).slice(0, 10) },
  controles: { fenetresIdentiques: fenetres, pointsConserves: conservation === entrees.length - doublonsRecents, relectureCopie: relecture.entries.length === compacte.length,
    idempotent, reexecutionSansDoublon: rejoue.length === compacte.length + 1 },
}, null, 1));
