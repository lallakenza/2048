// Répétition de la bascule privée sur un serveur d'essai (aucune cible réelle, données synthétiques).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { creerServeur } = require('../scripts/bascule/serveur-essai.js');
const { chiffrerPont, dechiffrerPont } = require('../lib/pont-chiffre.js');
const PONT = require('./fixtures/pont-synthetique.json');

const SECRET_LECTEUR = 'secret-lecteur-fictif-de-test-0123456789';
const SECRET_FORT = 'secret-donnees-fictif-de-test-9876543210';
const JETON = 'jeton-session-fictif';
// Format actuel des blobs (encrypt.js) : PBKDF2 100 000 sur un code court, sel fixe.
function blobHerite(obj, code) {
  const k = crypto.pbkdf2Sync(code.toUpperCase(), 'facturation-augustin-2025', 100000, 32, 'sha256');
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', k, iv);
  const e = Buffer.concat([c.update(JSON.stringify(obj)), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), e]).toString('base64');
}
function lireBlobHerite(b64, code) {
  const raw = Buffer.from(b64, 'base64'), k = crypto.pbkdf2Sync(code.toUpperCase(), 'facturation-augustin-2025', 100000, 32, 'sha256');
  const d = crypto.createDecipheriv('aes-256-gcm', k, raw.subarray(0, 12)); d.setAuthTag(raw.subarray(12, 28));
  return JSON.parse(Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString());
}
const DONNEES = { fictif: true, positions: PONT.positionsGross };

async function sites() {
  const avant = fs.mkdtempSync(path.join(os.tmpdir(), 'site-avant-'));
  fs.mkdirSync(path.join(avant, 'data'));
  fs.writeFileSync(path.join(avant, 'index.html'), '<!doctype html><title>2048</title>MARQUEUR-SITE');
  fs.writeFileSync(path.join(avant, 'data-enc.js'), `const ENCRYPTED_FULL = "${blobHerite(DONNEES, 'CODEX')}";`);
  fs.writeFileSync(path.join(avant, 'data/networth-bridge.json'), JSON.stringify(PONT));
  const apres = fs.mkdtempSync(path.join(os.tmpdir(), 'site-apres-'));
  fs.mkdirSync(path.join(apres, 'data'));
  fs.writeFileSync(path.join(apres, 'index.html'), '<!doctype html><title>2048</title>MARQUEUR-SITE');
  fs.writeFileSync(path.join(apres, 'data-enc.js'), `const ENCRYPTED_FULL = ${JSON.stringify(await chiffrerPont({ ...PONT, donnees: DONNEES }, SECRET_FORT))};`);
  fs.writeFileSync(path.join(apres, 'data/networth-bridge.chiffre.json'), JSON.stringify(await chiffrerPont(PONT, SECRET_LECTEUR)));
  return { avant, apres };
}
async function servir(dossier, mode, f) {
  const s = creerServeur({ dossier, mode, jeton: JETON });
  await new Promise(r => s.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${s.address().port}`;
  const get = (p, auth) => fetch(base + p, { redirect: 'manual', headers: auth ? { cookie: 'acces=' + JETON } : {} });
  try { return await f(get); } finally { s.close(); }
}
const contientPositions = txt => /"positionsGross"|"augustin"\s*:\s*-?\d|netPositionMad/.test(txt);

test('état actuel (référence) : un anonyme lit les positions en clair et ouvre les blobs avec un code court', async () => {
  const { avant } = await sites();
  await servir(avant, 'public', async get => {
    const pont = await (await get('/data/networth-bridge.json')).text();
    assert.ok(contientPositions(pont));
    const blob = (await (await get('/data-enc.js')).text()).match(/"([^"]+)"/)[1];
    assert.equal(lireBlobHerite(blob, 'CODEX').fictif, true);
  });
});

test('porte fermée : un anonyme ne reçoit aucune donnée privée, le lecteur autorisé récupère le même pont', async () => {
  const { apres } = await sites();
  await servir(apres, 'prive', async get => {
    const page = await get('/index.html');
    assert.equal(page.status, 302);
    assert.equal(page.headers.get('location'), '/connexion');
    assert.ok(!(await page.text()).includes('MARQUEUR-SITE'));
    for (const p of ['/data-enc.js', '/data/networth-bridge.json']) assert.ok([401, 404].includes((await get(p)).status), p);
    const enveloppe = await (await get('/data/networth-bridge.chiffre.json')).text();
    assert.ok(!contientPositions(enveloppe), 'aucune position lisible sans le secret');
    assert.deepEqual(await dechiffrerPont(JSON.parse(enveloppe), SECRET_LECTEUR), PONT);
    await assert.rejects(dechiffrerPont(JSON.parse(enveloppe), 'mauvais-secret-mauvais-secret-000'), /illisible/);
    assert.equal((await get('/index.html', true)).status, 200, 'session authentifiée');
  });
});

test('retour arrière de la porte : le site revient sans réexposer d’artefact privé', async () => {
  const { apres } = await sites();
  await servir(apres, 'retour', async get => {
    assert.equal((await get('/index.html')).status, 200);
    assert.equal((await get('/data/networth-bridge.json')).status, 404, 'le pont en clair n’est pas republié');
    const blob = await (await get('/data-enc.js')).text();
    assert.ok(!contientPositions(blob.replace(/"donnees":"[^"]+"/, '')), 'métadonnées sans positions');
    assert.throws(() => lireBlobHerite(JSON.parse(blob.match(/= (\{.*\});/)[1]).donnees, 'CODEX'));
    const enveloppe = JSON.parse(await (await get('/data/networth-bridge.chiffre.json')).text());
    assert.deepEqual(await dechiffrerPont(enveloppe, SECRET_LECTEUR), PONT, 'le lecteur Networth continue de fonctionner');
  });
});
