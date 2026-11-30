// Le vérificateur de déploiement, contre un serveur HTTP local (données synthétiques).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const path = require('path');
const { execFile } = require('child_process');
const { verifier, CODES } = require('../scripts-verifier-artefact.js');
const PONT = require('./fixtures/pont-synthetique.json');

const page = v => `<!doctype html><script>window.APP_VERSION = '${v}';</script>`;

function serveur(routes) {
  return new Promise(res => {
    const s = http.createServer((req, rep) => {
      const r = routes[req.url.split('?')[0]];
      if (!r) { rep.writeHead(404); return rep.end(); }
      if (r === 'jamais') return; // ne répond jamais
      rep.writeHead(r.status || 200, { 'content-type': r.type || 'text/plain' });
      rep.end(r.corps);
    });
    s.listen(0, '127.0.0.1', () => res({ s, base: `http://127.0.0.1:${s.address().port}/` }));
  });
}
const json = o => ({ corps: JSON.stringify(o), type: 'application/json' });
async function avec(routes, opts) {
  const { s, base } = await serveur(routes);
  try { return await verifier({ base, versionAttendue: 'v9.99', reference: PONT, origineReference: 'fixture', timeoutMs: 300, ...opts }); }
  finally { s.close(); }
}

test('page et pont à la version attendue, montants conformes → code 0', async () => {
  const r = await avec({ '/index.html': { corps: page('v9.99') }, '/data/networth-bridge.json': json(PONT) });
  assert.equal(r.code, CODES.OK, r.anomalies.join(' | '));
});

test('page servie à une version antérieure, montants identiques → échec', async () => {
  const r = await avec({ '/index.html': { corps: page('v9.98') }, '/data/networth-bridge.json': json(PONT) });
  assert.equal(r.code, CODES.ANOMALIE);
  assert.match(r.anomalies.join(), /page servie en v9\.98/);
});

test('pont produit par une version antérieure, montants identiques → échec', async () => {
  const r = await avec({ '/index.html': { corps: page('v9.99') }, '/data/networth-bridge.json': json({ ...PONT, producerVersion: 'v9.98' }) });
  assert.equal(r.code, CODES.ANOMALIE);
  assert.match(r.anomalies.join(), /pont produit par v9\.98/);
});

test('montant divergent de la référence → échec', async () => {
  const p = { ...PONT, positionsGross: { ...PONT.positionsGross, bob: 1 }, netPositionMad: PONT.netPositionMad + 1 };
  const r = await avec({ '/index.html': { corps: page('v9.99') }, '/data/networth-bridge.json': json(p) });
  assert.equal(r.code, CODES.ANOMALIE);
});

test('réponse JSON invalide → code 3', async () => {
  const r = await avec({ '/index.html': { corps: page('v9.99') }, '/data/networth-bridge.json': { corps: '<html>erreur</html>' } });
  assert.equal(r.code, CODES.INVALIDE);
});

test('HTTP 503 → code 2', async () => {
  const r = await avec({ '/index.html': { corps: page('v9.99') }, '/data/networth-bridge.json': { status: 503, corps: '' } });
  assert.equal(r.code, CODES.INJOIGNABLE);
});

test('source qui ne répond jamais → code 2 après le délai', async () => {
  const r = await avec({ '/index.html': { corps: page('v9.99') }, '/data/networth-bridge.json': 'jamais' });
  assert.equal(r.code, CODES.INJOIGNABLE);
  assert.match(r.anomalies.join(), /délai/);
});

test('serveur arrêté → code 2', async () => {
  const { s, base } = await serveur({});
  await new Promise(r => s.close(r));
  const r = await verifier({ base, versionAttendue: 'v9.99', reference: PONT, origineReference: 'fixture', timeoutMs: 300 });
  assert.equal(r.code, CODES.INJOIGNABLE);
});

test('la ligne de commande sort avec un code non nul sur une version antérieure', async () => {
  const { s, base } = await serveur({ '/index.html': { corps: page('v0.1') }, '/data/networth-bridge.json': json(PONT) });
  try {
    const code = await new Promise(res => execFile(process.execPath,
      [path.join(__dirname, '..', 'scripts-verifier-artefact.js'), '--base', base, '--attendu', 'v9.99', '--sans-source', '--timeout', '1000', '--json'],
      (err) => res(err ? err.code : 0)));
    assert.notEqual(code, 0);
  } finally { s.close(); }
});
