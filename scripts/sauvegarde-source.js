#!/usr/bin/env node
// ============================================================================
// Sauvegarde CHIFFRÉE et versionnée de la source métier (AUD-07).
//
// La source (~/facturation-data/source.js) n'existe qu'en un exemplaire, sur un seul
// poste. Cet outil en produit des archives chiffrées (AES-256-GCM, clé dérivée par
// scrypt d'une phrase secrète), horodatées, avec un manifeste d'empreintes (sha-256
// du clair) pour prouver qu'une restauration est identique à l'original.
//
//   sauvegarder --vers <dossier>                 chiffre source.js (+ fichiers privés associés)
//   restaurer   --depuis <archive> --vers <dossier>   déchiffre et vérifie les empreintes
//   verifier    --depuis <archive>               déchiffre en mémoire et vérifie, sans rien écrire
//
// Phrase secrète : variable FACT_SAUVEGARDE_PHRASE, ou trousseau macOS (service
// « facturation-sauvegarde »). Elle n'est jamais écrite par cet outil. Le dossier de
// destination (hors poste : iCloud Drive, dépôt PRIVÉ…) est un choix du propriétaire.
// ============================================================================
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');

const SOURCE_DIR = process.env.FACT_DATA_DIR || path.join(os.homedir(), 'facturation-data');
const FICHIERS = ['source.js', 'references-privees.txt', 'empreintes/reference.json'];
const FORMAT = 'facturation-sauvegarde/1';

function phrase() {
  if (process.env.FACT_SAUVEGARDE_PHRASE) return process.env.FACT_SAUVEGARDE_PHRASE;
  try {
    return require('child_process').execFileSync('security', ['find-generic-password', '-s', 'facturation-sauvegarde', '-w'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch (e) {
    throw new Error('phrase secrète absente : FACT_SAUVEGARDE_PHRASE ou trousseau « facturation-sauvegarde »');
  }
}
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
function cle(secret, sel) { return crypto.scryptSync(secret, sel, 32, { N: 1 << 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }); }

function chiffrerArchive(fichiers, secret) {
  const charge = Buffer.from(JSON.stringify({
    format: FORMAT, creeLe: new Date().toISOString(),
    fichiers: fichiers.map(f => ({ chemin: f.chemin, sha256: sha(f.contenu), contenu: f.contenu.toString('base64') })),
  }));
  const sel = crypto.randomBytes(16), iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', cle(secret, sel), iv);
  const chiffre = Buffer.concat([c.update(charge), c.final()]);
  return Buffer.concat([Buffer.from('FSV1'), sel, iv, c.getAuthTag(), chiffre]);
}
function dechiffrerArchive(buf, secret) {
  if (buf.subarray(0, 4).toString() !== 'FSV1') throw new Error('format d’archive inconnu');
  const sel = buf.subarray(4, 20), iv = buf.subarray(20, 32), tag = buf.subarray(32, 48);
  const d = crypto.createDecipheriv('aes-256-gcm', cle(secret, sel), iv);
  d.setAuthTag(tag);
  let clair;
  try { clair = Buffer.concat([d.update(buf.subarray(48)), d.final()]); }
  catch (e) { throw new Error('déchiffrement refusé : phrase incorrecte ou archive altérée'); }
  const a = JSON.parse(clair.toString('utf8'));
  if (a.format !== FORMAT) throw new Error('format ' + a.format + ' non pris en charge');
  const fichiers = a.fichiers.map(f => ({ chemin: f.chemin, sha256: f.sha256, contenu: Buffer.from(f.contenu, 'base64') }));
  for (const f of fichiers) if (sha(f.contenu) !== f.sha256) throw new Error('empreinte divergente pour ' + f.chemin);
  return { creeLe: a.creeLe, fichiers };
}

function lireSource(dir) {
  return FICHIERS.map(c => ({ chemin: c, p: path.join(dir, c) })).filter(x => fs.existsSync(x.p))
    .map(x => ({ chemin: x.chemin, contenu: fs.readFileSync(x.p) }));
}

function sauvegarder(dirSource, dirCible, secret) {
  const fichiers = lireSource(dirSource);
  if (!fichiers.some(f => f.chemin === 'source.js')) throw new Error('source.js introuvable dans ' + dirSource);
  fs.mkdirSync(dirCible, { recursive: true, mode: 0o700 });
  const nom = 'source-' + new Date().toISOString().replace(/[:.]/g, '-') + '.fsv';
  const cible = path.join(dirCible, nom);
  fs.writeFileSync(cible, chiffrerArchive(fichiers, secret), { mode: 0o600 });
  const verif = dechiffrerArchive(fs.readFileSync(cible), secret); // relecture immédiate
  return { archive: cible, fichiers: verif.fichiers.map(f => ({ chemin: f.chemin, sha256: f.sha256 })) };
}

function restaurer(archive, dirCible, secret) {
  const a = dechiffrerArchive(fs.readFileSync(archive), secret);
  fs.mkdirSync(dirCible, { recursive: true, mode: 0o700 });
  for (const f of a.fichiers) {
    const p = path.join(dirCible, f.chemin);
    fs.mkdirSync(path.dirname(p), { recursive: true, mode: 0o700 });
    fs.writeFileSync(p, f.contenu, { mode: 0o600 });
    if (sha(fs.readFileSync(p)) !== f.sha256) throw new Error('écriture divergente pour ' + f.chemin);
  }
  return { creeLe: a.creeLe, fichiers: a.fichiers.map(f => ({ chemin: f.chemin, sha256: f.sha256 })) };
}

if (require.main === module) {
  const [cmd, ...r] = process.argv.slice(2);
  const opt = n => { const i = r.indexOf('--' + n); return i >= 0 ? r[i + 1] : null; };
  try {
    let out;
    if (cmd === 'sauvegarder') out = sauvegarder(SOURCE_DIR, opt('vers'), phrase());
    else if (cmd === 'restaurer') out = restaurer(opt('depuis'), opt('vers'), phrase());
    else if (cmd === 'verifier') { const a = dechiffrerArchive(fs.readFileSync(opt('depuis')), phrase()); out = { creeLe: a.creeLe, fichiers: a.fichiers.map(f => ({ chemin: f.chemin, sha256: f.sha256 })) }; }
    else { console.error('usage : sauvegarder --vers <dir> | restaurer --depuis <archive> --vers <dir> | verifier --depuis <archive>'); process.exit(2); }
    console.log(JSON.stringify(out, null, 1));
  } catch (e) { console.error('✗ ' + e.message); process.exit(1); }
}
module.exports = { sauvegarder, restaurer, chiffrerArchive, dechiffrerArchive, lireSource };
