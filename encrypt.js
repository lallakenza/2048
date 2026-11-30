#!/usr/bin/env node
// ============================================================
// ENCRYPT.JS — Build script: chiffre TOUTES les données
// Usage: node encrypt.js
// Produit:
//   data-enc.js      → ENCRYPTED_FULL (TIGRE) + ENCRYPTED_BENOIT (COUPA)
//   data-priv.enc.js → ENCRYPTED_PRIV (BINGA private overlay)
//
// ARCHITECTURE & CONVENTIONS:
// ---------------------------
// Augustin (Augustin) 2026:
//   - tauxMaroc = 10.26 (= PERSO_FACTOR × 10.8 = 0.95 × 10.8)
//   - PERSO_FACTOR = 0.95 → 1000€ pro = 950€ perso = 10 260 MAD
//   - Positions: Pro → Perso = Pro × 0.95 → MAD = Pro × 10.26
//   - report2025 = -1683 (carryforward clôture 2025)
//   - Divers: montant = PERSO (cash réel). Pro = montant ÷ 0.95
//     Si proOrigin: true → montant = PRO, Perso = montant × 0.95
//     (actuellement aucun item n'a proOrigin)
//
// Benoit (Benoit) 2026:
//   - commissionRate = 0.10 (10% Amine), tvaRate = 0.21
//   - Tracking en DH. Taux appliqué = 10.6 (fixe 2026)
//   - Position = report2025 + netPaid26 - totalPaye26
//   - Fonction partagée: computeBenoitSolde() dans render-helpers.js
//
// Divers 2026: personal transactions (cash, transfers through relatives). Amounts and
// intermediaries live only in the private source, never in this file.
// ============================================================

const crypto = require('crypto');
const fs = require('fs');

const SALT = 'facturation-augustin-2025'; // fixed salt for reproducibility

// ============================================================
// NICK — real→alias mapping. Lives ONLY inside the encrypted blobs (injected at
// runtime by render-helpers.applyNick). NEVER hardcode real names in the public
// served JS. Each blob carries ONLY the aliases its tab needs (isolation): the
// Benoit blob has no Bob entries and vice-versa, so an authenticated counterparty
// can't decode the others' identities.
//   map     = exact-match lookup for nick(beneficiaire)
//   replace = ordered free-text patterns for nickText() (LONGEST match first)
// Family first-names (Amine and close family) pass through unchanged (no entry needed).
// ============================================================
// ── DONNÉES : HORS DÉPÔT ─────────────────────────────────────────────────────
// Elles étaient inline ici, dans un dépôt PUBLIC. Elles vivent désormais dans un
// fichier gardé hors du dépôt, comme la source de networth. Ce script n'en contient
// plus que la logique de chiffrement, qui n'a rien de secret.
const SOURCE = process.env.FACT_DATA_SOURCE
  || require('path').join(require('os').homedir(), 'facturation-data', 'source.js');
if (!fs.existsSync(SOURCE)) {
  console.error('✗ Source introuvable : ' + SOURCE);
  console.error('  Les données en clair vivent hors du dépôt. Renseigne FACT_DATA_SOURCE si besoin.');
  process.exit(1);
}
const {
  NICK_FULL, NICK_BEN, NICK_BOB,
  FULL_DATA, BENOIT_DATA, BOB_DATA, PRIV_DATA,
} = require(SOURCE);

// ============================================================
function encryptData(data, password) {
  const plaintext = JSON.stringify(data);
  const normalizedPwd = password.toUpperCase();

  // Derive key
  const keyMaterial = crypto.pbkdf2Sync(normalizedPwd, SALT, 100000, 32, 'sha256');

  // Random IV
  const iv = crypto.randomBytes(12);

  // Encrypt
  const cipher = crypto.createCipheriv('aes-256-gcm', keyMaterial, iv);
  let encrypted = cipher.update(plaintext, 'utf8');
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  const tag = cipher.getAuthTag();

  // Combine: iv (12) + tag (16) + ciphertext
  const combined = Buffer.concat([iv, tag, encrypted]);
  return combined.toString('base64');
}

// ============================================================
// Main — Generate encrypted data files
// ============================================================
async function main() {
  console.log('Encrypting all data...\n');

  // Fraîcheur DÉRIVÉE des données, injectée dans le blob. Le badge du site affichait
  // `APP_VERSION_DATE`, bumpée à chaque déploiement : le cron P2P le rajeunissait sans
  // qu'aucune opération financière n'ait bougé. Une date dérivée n'avance que si une
  // opération avance.
  const { derniereOperation } = require('./lib/data-freshness.js');
  const fraicheur = derniereOperation(FULL_DATA);
  FULL_DATA._meta = {
    derniereOperation: fraicheur.date,
    champSource: fraicheur.source,
    genereLe: new Date().toISOString().slice(0, 10),
  };
  console.log('  dernière opération financière :', fraicheur.date, '(' + fraicheur.source + ')');

  // 1) Full data → TIGRE
  const fullB64 = encryptData(FULL_DATA, 'TIGRE');
  console.log(`FULL (TIGRE): ${JSON.stringify(FULL_DATA).length} bytes → ${fullB64.length} base64 chars`);

  // 2) Benoit-only → COUPA
  const benoitB64 = encryptData(BENOIT_DATA, 'COUPA');
  console.log(`BENOIT (COUPA): ${JSON.stringify(BENOIT_DATA).length} bytes → ${benoitB64.length} base64 chars`);

  // 3) Bob-only → TESLA (Bob logs in, sees only his own tab)
  const bobB64 = encryptData(BOB_DATA, 'TESLA');
  console.log(`BOB (TESLA): ${JSON.stringify(BOB_DATA).length} bytes → ${bobB64.length} base64 chars`);

  // 4) Private overlay → BINGA
  const privB64 = encryptData(PRIV_DATA, 'BINGA');
  console.log(`PRIV (BINGA): ${JSON.stringify(PRIV_DATA).length} bytes → ${privB64.length} base64 chars`);

  // Write data-enc.js (main encrypted blobs)
  const encOutput = `// Auto-generated — DO NOT EDIT
// Encrypted main data (AES-256-GCM, PBKDF2, password uppercased)
const ENCRYPTED_FULL = "${fullB64}";
const ENCRYPTED_BENOIT = "${benoitB64}";
const ENCRYPTED_BOB = "${bobB64}";
`;
  fs.writeFileSync('data-enc.js', encOutput);
  console.log('\n→ Written to data-enc.js');

  // Write data-priv.enc.js (private overlay)
  const privOutput = `// Auto-generated — DO NOT EDIT
// Encrypted private data (AES-256-GCM, PBKDF2, password uppercased)
const ENCRYPTED_PRIV = "${privB64}";
`;
  fs.writeFileSync('data-priv.enc.js', privOutput);
  console.log('→ Written to data-priv.enc.js');

  // ── 5) PONT vers Networth — artefact versionné, chiffré comme le reste ──────
  // Networth lisait `localStorage.facturation_positions`, écrit seulement quand
  // quelqu'un ouvrait 2048 et saisissait le mot de passe : hors de cette visite, il
  // travaillait sur un instantané périmé sans pouvoir le savoir. L'artefact est
  // produit au build, porte sa propre fraîcheur et se lit sans visite préalable.
  // Il reste CHIFFRÉ : publier des positions financières en clair dans un dépôt
  // public serait un recul par rapport à la protection actuelle.
  const { charger } = require('./lib/charger-donnees.js');
  const { construirePont } = require('./lib/bridge.js');
  const versionSite = (fs.readFileSync('index.html', 'utf8')
    .match(/APP_VERSION = '([^']+)'/) || [])[1] || null;
  const ctx = charger();
  ctx.DATA._meta = FULL_DATA._meta;
  const pont = construirePont(ctx.DATA, ctx.helpers, { sourceVersion: versionSite });
  const pontB64 = encryptData(pont, 'PONT');
  fs.writeFileSync('bridge.enc.js', `// Auto-generated — DO NOT EDIT
// Pont Networth (AES-256-GCM, PBKDF2). Schéma ${pont.schemaVersion} · données au ${pont.dataAsOf}.
const ENCRYPTED_BRIDGE = "${pontB64}";
`);
  console.log(`→ Written to bridge.enc.js (schéma ${pont.schemaVersion}, dataAsOf ${pont.dataAsOf}, source ${pont.sourceVersion})`);

  // ── 6) Artefact MINIMAL en clair — /data/networth-bridge.json ──────────────
  // Source inter-applications. Il ne contient AUCUNE facture ni montant unitaire :
  // seulement les trois soldes agrégés et leur net. C'est cette pauvreté qui rend
  // sa publication en clair acceptable là où le blob détaillé reste chiffré.
  const { pontMinimal, validerPontMinimal } = require('./lib/bridge.js');
  const minimal = pontMinimal(pont);
  const ctrl = validerPontMinimal(minimal);
  if (!ctrl.ok) {
    console.error('✗ Artefact de pont invalide :');
    ctrl.erreurs.forEach(x => console.error('   ' + x));
    process.exit(1);
  }
  fs.mkdirSync('data', { recursive: true });
  fs.writeFileSync('data/networth-bridge.json', JSON.stringify(minimal, null, 2) + '\n');
  console.log(`→ Written to data/networth-bridge.json (net ${minimal.netPositionMad} MAD, nettingApplied ${minimal.nettingApplied})`);

  // ── 7) Identifiants de contenu des fichiers servis (cache navigateur) ────────
  const vf = require('./scripts/versionner-fichiers.js');
  fs.writeFileSync('versions-fichiers.js', vf.contenu(vf.manifeste(__dirname)));
  console.log('→ Written to versions-fichiers.js');

  console.log('\nDone.');
}

main();
