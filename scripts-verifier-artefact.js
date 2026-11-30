#!/usr/bin/env node
// ============================================================================
// Contrôle HTTP de ce qui est RÉELLEMENT servi : la page et le pont Networth.
//
// Le build vérifie les fichiers écrits localement ; ce script vérifie ce que le
// public reçoit. Les deux divergent dès qu'un déploiement est en retard ou qu'un
// cache sert une ancienne version. Comparer les seuls montants ne suffit pas : une
// page ou un pont d'une version ANTÉRIEURE peut porter exactement les mêmes chiffres
// (déploiement « à empreinte constante »). Les versions servies sont donc vérifiées
// en plus du contrat et des montants.
//
// Vérifications :
//   1. la page servie annonce la version attendue (window.APP_VERSION) ;
//   2. le pont servi respecte le contrat 1.0.0 (validerPontMinimal) ;
//   3. le pont servi a été produit par la version attendue (producerVersion) ;
//   4. ses montants et sa date égalent la RÉFÉRENCE :
//        – mode local : calcul interne depuis la source privée (si présente) ;
//        – mode CI (--sans-source, ou source absente) : l'artefact versionné
//          data/networth-bridge.json du checkout — aucune donnée privée requise.
//
// Usage : node scripts-verifier-artefact.js [--base URL] [--attendu vX.Y]
//                                           [--sans-source] [--timeout ms] [--json]
// Codes de sortie : 0 conforme · 1 anomalie (version, contrat, montants)
//                   2 cible injoignable (réseau, HTTP, délai) · 3 réponse invalide
// ============================================================================
'use strict';
const fs = require('fs');
const path = require('path');

const BASE_DEFAUT = 'https://lallakenza.github.io/2048/';
const CODES = { OK: 0, ANOMALIE: 1, INJOIGNABLE: 2, INVALIDE: 3 };

class ErreurCible extends Error { constructor(code, msg) { super(msg); this.code = code; } }

/** Version déclarée dans un index.html (servi ou local). */
function versionDePage(html) {
  const m = String(html).match(/window\.APP_VERSION\s*=\s*'([^']+)'/);
  return m ? m[1] : null;
}

async function lire(fetchImpl, url, type, timeoutMs) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  let rep;
  try {
    rep = await fetchImpl(url + (url.includes('?') ? '&' : '?') + 'cb=' + Date.now(), { signal: ctrl.signal, cache: 'no-store' });
  } catch (e) {
    throw new ErreurCible(CODES.INJOIGNABLE, `${url} injoignable : ${e.name === 'AbortError' ? 'délai de ' + timeoutMs + ' ms dépassé' : e.message}`);
  } finally { clearTimeout(t); }
  if (!rep.ok) throw new ErreurCible(CODES.INJOIGNABLE, `${url} : HTTP ${rep.status}`);
  const texte = await rep.text();
  if (type === 'json') {
    try { return JSON.parse(texte); } catch (e) { throw new ErreurCible(CODES.INVALIDE, `${url} : JSON invalide`); }
  }
  return texte;
}

/**
 * Vérifie une cible. Pure vis-à-vis du réseau : `fetchImpl` est injectable (tests).
 * @param {object} o { base, versionAttendue, reference: pont minimal de référence | null,
 *                     origineReference, fetchImpl, timeoutMs }
 * @returns {{ code, anomalies, page, pont }}
 */
async function verifier(o) {
  const { validerPontMinimal } = require('./lib/bridge.js');
  const base = o.base.endsWith('/') ? o.base : o.base + '/';
  const timeoutMs = o.timeoutMs || 15000;
  const fetchImpl = o.fetchImpl || fetch;
  const anomalies = [];
  let html, pont;
  try {
    [html, pont] = await Promise.all([
      lire(fetchImpl, base + 'index.html', 'text', timeoutMs),
      lire(fetchImpl, base + 'data/networth-bridge.json', 'json', timeoutMs),
    ]);
  } catch (e) {
    if (e instanceof ErreurCible) return { code: e.code, anomalies: [e.message], page: null, pont: null };
    throw e;
  }
  if (!pont || typeof pont !== 'object' || Array.isArray(pont)) {
    return { code: CODES.INVALIDE, anomalies: ['le pont servi n’est pas un objet JSON'], page: null, pont: null };
  }
  const versionServie = versionDePage(html);
  if (!versionServie) return { code: CODES.INVALIDE, anomalies: ['la page servie ne déclare pas window.APP_VERSION'], page: null, pont };

  if (versionServie !== o.versionAttendue) anomalies.push(`page servie en ${versionServie}, attendue ${o.versionAttendue}`);
  const schema = validerPontMinimal(pont);
  anomalies.push(...schema.erreurs.map(e => 'contrat : ' + e));
  if (pont.producerVersion !== o.versionAttendue) anomalies.push(`pont produit par ${pont.producerVersion}, attendu ${o.versionAttendue}`);

  const ref = o.reference;
  if (ref) {
    for (const k of ['augustin', 'benoit', 'bob']) {
      const servi = pont.positionsGross && pont.positionsGross[k];
      if (servi !== ref.positionsGross[k]) anomalies.push(`${k} servi ${servi} ≠ référence ${ref.positionsGross[k]} (${o.origineReference})`);
    }
    if (pont.netPositionMad !== ref.netPositionMad) anomalies.push(`net servi ${pont.netPositionMad} ≠ référence ${ref.netPositionMad} (${o.origineReference})`);
    if (pont.dataAsOf !== ref.dataAsOf) anomalies.push(`dataAsOf servi ${pont.dataAsOf} ≠ référence ${ref.dataAsOf} (${o.origineReference})`);
  }
  if (pont.nettingApplied !== false) anomalies.push('nettingApplied doit rester false');
  return { code: anomalies.length ? CODES.ANOMALIE : CODES.OK, anomalies, page: { version: versionServie }, pont };
}

/** Référence locale : calcul interne si la source privée est lisible, sinon artefact versionné. */
function referenceLocale(racine, sansSource) {
  const source = process.env.FACT_DATA_SOURCE || path.join(require('os').homedir(), 'facturation-data', 'source.js');
  if (!sansSource && fs.existsSync(source)) {
    const { charger } = require('./lib/charger-donnees.js');
    const { derniereOperation } = require('./lib/data-freshness.js');
    const { construirePont, pontMinimal } = require('./lib/bridge.js');
    const ctx = charger();
    ctx.DATA._meta = { derniereOperation: derniereOperation(ctx.DATA).date };
    return { reference: pontMinimal(construirePont(ctx.DATA, ctx.helpers, { sourceVersion: null })), origine: 'calcul interne (source privée)' };
  }
  const f = path.join(racine, 'data', 'networth-bridge.json');
  return { reference: JSON.parse(fs.readFileSync(f, 'utf8')), origine: 'artefact versionné data/networth-bridge.json' };
}

function arguments_(argv) {
  const a = { base: BASE_DEFAUT, attendu: null, sansSource: false, timeoutMs: 15000, json: false };
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i];
    if (x === '--base') a.base = argv[++i];
    else if (x === '--attendu') a.attendu = argv[++i];
    else if (x === '--sans-source') a.sansSource = true;
    else if (x === '--timeout') a.timeoutMs = +argv[++i];
    else if (x === '--json') a.json = true;
    else if (/^https?:\/\//.test(x)) a.base = x.replace(/data\/networth-bridge\.json$/, ''); // ancien usage : URL du pont
  }
  return a;
}

async function main() {
  const a = arguments_(process.argv.slice(2));
  const racine = __dirname;
  const versionAttendue = a.attendu || versionDePage(fs.readFileSync(path.join(racine, 'index.html'), 'utf8'));
  const { reference, origine } = referenceLocale(racine, a.sansSource);
  const r = await verifier({ base: a.base, versionAttendue, reference, origineReference: origine, timeoutMs: a.timeoutMs });
  if (a.json) {
    console.log(JSON.stringify({ code: r.code, versionAttendue, cible: a.base, reference: origine, versionPage: r.page && r.page.version,
      versionPont: r.pont && r.pont.producerVersion, dataAsOf: r.pont && r.pont.dataAsOf, anomalies: r.anomalies }, null, 2));
  } else {
    console.log(`Cible : ${a.base} · version attendue ${versionAttendue} · référence : ${origine}`);
    if (r.page) console.log(`  page servie ${r.page.version}`);
    if (r.pont) console.log(`  pont servi : schéma ${r.pont.schemaVersion} · producteur ${r.pont.producerVersion} · données au ${r.pont.dataAsOf}`);
    if (r.pont && r.pont.positionsGross) console.log(`  positions ${JSON.stringify(r.pont.positionsGross)} · net ${r.pont.netPositionMad} · netting ${r.pont.nettingApplied}`);
    if (r.code === CODES.OK) console.log('\n✅ Page et pont servis à la version attendue, conformes au contrat et à la référence.');
    else { console.error(`\n✗ ${r.anomalies.length} anomalie(s) (code ${r.code}) :`); r.anomalies.forEach(e => console.error('   ' + e)); }
  }
  process.exit(r.code);
}

if (require.main === module) main().catch(e => { console.error('✗ ' + e.message); process.exit(CODES.INVALIDE); });
module.exports = { verifier, versionDePage, referenceLocale, CODES };
