// ============================================================================
// empreinte.js — empreinte métier de non-régression, GÉNÉRÉE LOCALEMENT.
//
// Remplace les totaux écrits à la main dans verify.js (montants réels dans un dépôt
// public, à corriger à chaque saisie). L'empreinte relève, sur la source privée :
// les positions et leurs variantes (payé / facturé / couru), le pont publié avec ses
// échéances et l'état des preuves, et la suite des nombres affichés par chaque vue,
// horloge figée. Elle est écrite HORS DÉPÔT (~/facturation-data/empreintes/) et ne
// quitte jamais le poste. Ce module ne contient que la méthode, aucune donnée.
// ============================================================================
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const RACINE = path.join(__dirname, '..');
const RENDUS = ['render-i18n.js', 'render-helpers.js', 'lib/bridge.js', 'render-amine.js', 'render-augustin.js', 'render-benoit.js',
  'render-bob.js', 'render-radar.js', 'render-fxp2p.js', 'render-gains.js', 'render-journal.js', 'render-cockpit.js', 'render-main.js'];
// The redesigned cockpits (v7.45) are fingerprinted in both languages: same figures, two formats.
const VUES = { amine: 'renderAmine()', augustin2026: 'renderAugustin2026()', augustin2025: 'renderAugustin2025()',
  augustinAll: 'renderAugustinAll()', benoit2026: 'renderBenoit2026()', benoit2025: 'renderBenoit2025()',
  benoitAll: 'renderBenoitAll()', bob: 'renderBob()', fxp2p: 'renderFXP2P()', gains: 'renderMesGains()',
  cockpitAmine: "rendreCockpit('amine')", cockpitAugustin: "rendreCockpit('augustin')",
  cockpitBenoit: "rendreCockpit('benoit')", cockpitBob: "rendreCockpit('bob')",
  cockpitAmineFr: "(I18N.definir('fr'), rendreCockpit('amine'))", cockpitBobFr: "(I18N.definir('fr'), rendreCockpit('bob'))",
  // Detailed reconciliations in English (the keys above stay in French: same reference as before).
  amineEn: "avecLangue('en', () => renderAmine())", augustin2026En: "avecLangue('en', () => renderAugustin2026())",
  augustin2025En: "avecLangue('en', () => renderAugustin2025())", benoit2026En: "avecLangue('en', () => renderBenoit2026())",
  benoit2025En: "avecLangue('en', () => renderBenoit2025())", bobEn: "avecLangue('en', () => renderBob())",
  fxp2pEn: "avecLangue('en', () => renderFXP2P())", gainsEn: "avecLangue('en', () => renderMesGains())" };
const NOMBRE = /[−+-]?\d[\d   ]*(?:[.,]\d+)?/g;
const MAINTENANT = '2026-11-30T12:00:00Z'; // horloge figée : les retards ne dérivent pas d'un jour à l'autre

function cheminReference() {
  return process.env.FACT_EMPREINTE_REF
    || path.join(require('os').homedir(), 'facturation-data', 'empreintes', 'reference.json');
}

function contexte(src, priv, racine) {
  const { appliquerPriv } = require(path.join(racine, 'lib/charger-donnees.js'));
  const { derniereOperation } = require(path.join(racine, 'lib/data-freshness.js'));
  const DATA = appliquerPriv(JSON.parse(JSON.stringify(src.FULL_DATA)), priv ? JSON.parse(JSON.stringify(src.PRIV_DATA)) : null);
  const fr = derniereOperation(src.FULL_DATA);
  DATA._meta = { derniereOperation: fr.date, champSource: fr.source };
  const noop = () => {};
  const el = () => ({ style: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, appendChild: noop,
    setAttribute: noop, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [], innerHTML: '', textContent: '' });
  const T0 = new Date(process.env.EMPREINTE_NOW || MAINTENANT).getTime();
  class DateFigee extends Date { constructor(...a) { super(...(a.length ? a : [T0])); } static now() { return T0; } }
  const ctx = { console: { log: noop, warn: noop, error: noop, info: noop }, Math, Date: DateFigee, JSON, Intl, Number, String, Array,
    Object, Set, Map, Promise, RegExp, Error, setTimeout: noop, clearTimeout: noop, setInterval: noop, clearInterval: noop,
    fetch: () => Promise.reject(new Error('hors ligne')), btoa: s => Buffer.from(s, 'binary').toString('base64'),
    atob: s => Buffer.from(s, 'base64').toString('binary'), unescape, escape, encodeURIComponent, decodeURIComponent,
    parseFloat, parseInt, isNaN, isFinite, localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    document: { getElementById: () => el(), querySelector: () => null, querySelectorAll: () => [], createElement: el,
      createTextNode: t => ({ textContent: t }), addEventListener: noop, body: el(), documentElement: el() },
    requestAnimationFrame: noop, AbortController };
  ctx.window = ctx; ctx.DATA = DATA; ctx.ACCESS_MODE = 'full';
  vm.createContext(ctx);
  for (const f of RENDUS) if (fs.existsSync(path.join(racine, f))) vm.runInContext(fs.readFileSync(path.join(racine, f), 'utf8'), ctx, { filename: f });
  if (priv) ctx.PRIV = true;
  return ctx;
}

/** @returns {object} empreinte (montants réels : à garder hors dépôt). */
function calculerEmpreinte(src, racine = RACINE) {
  const out = { genereLe: new Date().toISOString(), vues: {} };
  for (const priv of [false, true]) {
    const ctx = contexte(src, priv, racine);
    for (const [k, appel] of Object.entries(VUES)) {
      if (!priv && /^(fxp2p|gains)/.test(k)) continue;
      const cle = k + (priv ? '+priv' : '');
      try {
        const txt = vm.runInContext(appel, ctx).replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ');
        const liste = (txt.match(NOMBRE) || []).map(s => s.replace(/[\s  ]/g, '').replace('−', '-'));
        out.vues[cle] = { nombres: liste.length, sha: crypto.createHash('sha256').update(liste.join('|')).digest('hex').slice(0, 16), liste };
      } catch (e) { out.vues[cle] = { erreur: e.message }; }
    }
    if (priv) {
      out.calculs = JSON.parse(JSON.stringify(vm.runInContext('({ a: computeAugustinPosition(), b: computeBenoitSolde(), bo: computeBobSolde() })', ctx)));
      const B = require(path.join(racine, 'lib/bridge.js'));
      const p = B.construirePont(ctx.DATA, { computeAugustinPosition: ctx.computeAugustinPosition, computeBenoitSolde: ctx.computeBenoitSolde,
        computeBobSolde: ctx.computeBobSolde }, { sourceVersion: 'empreinte' });
      const sans = o => JSON.parse(JSON.stringify(o, (k, v) => (['generatedAt', 'producerVersion', 'sourceVersion'].includes(k) ? undefined : v)));
      out.pont = sans(p);
      out.pontMinimal = sans(B.pontMinimal(p));
    }
  }
  return out;
}

/** Écarts valeur par valeur. Un champ AJOUTÉ n'est pas un écart (extension compatible). */
function comparer(ref, cur) {
  const ecarts = []; let n = 0;
  const cmp = (a, b, p) => {
    if (a && typeof a === 'object' && b && typeof b === 'object') {
      for (const k of Object.keys(a)) cmp(a[k], b[k], p ? p + '.' + k : k);
      return;
    }
    n++;
    if (JSON.stringify(a) !== JSON.stringify(b)) ecarts.push({ chemin: p, avant: a, apres: b });
  };
  for (const k of ['vues', 'calculs', 'pont', 'pontMinimal']) cmp(ref[k], cur[k], k);
  return { compares: n, ecarts };
}

module.exports = { calculerEmpreinte, comparer, cheminReference, VUES };
