// ============================================================================
// p2p-historique.js — what a P2P history point is, and when an alert is due.
//
// Shared by the hourly poller (scripts/poll-p2p.js), the private Worker
// (prive/worker/p2p.js, bundled) and the D1 import (prive/scripts/import-d1.mjs), so
// the three agree on the keys of the stored points, on what the machine route accepts
// and on the alert rule. Node / Worker module only: never served by Pages.
// ============================================================================
'use strict';

const SEUIL_ALERTE_VENTE_PCT = 5.0; // sell spread (%) above which an alert is raised
const DELAI_ALERTE_H = 6;           // no new alert before this many hours
const TAILLE_MAX_POINT = 4096;      // JSON characters per stored point
const AVANCE_MAX_MS = 10 * 60000;   // a reading may be stamped this far in the future
const RETARD_MAX_MS = 3 * 3600000;  // ...and this far in the past (older ones: the import)

const RE_ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;
const RE_TS_RELEVE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;

const cleHeure = ts => String(ts).slice(0, 13);
const cleJour = ts => String(ts).slice(0, 10);
const estObjet = v => !!v && typeof v === 'object' && !Array.isArray(v);
const nombreOuNul = v => v === null || (typeof v === 'number' && Number.isFinite(v));

/** A point of the historical file, as the import accepts it (lenient: old shapes too). */
function validerPointHistorique(e) {
  if (!estObjet(e)) return 'pas un objet';
  if (typeof e.ts !== 'string' || !RE_ISO.test(e.ts) || !Number.isFinite(Date.parse(e.ts))) return 'horodatage';
  if (JSON.stringify(e).length > TAILLE_MAX_POINT) return 'taille';
  return null;
}

/**
 * Stable keys for the points of a history, in its order. Mirrors lib/retention-p2p.js:
 * one point per hour ('h:'), one aggregate per day ('j:'). Same-hour points written
 * before the poller deduplicated keep their own key ('x:<ts>#<k>'), so the import loses
 * nothing and stays idempotent; the LAST point of the hour holds the 'h:' key, the one
 * a later reading of that hour would replace.
 * @returns {Array<{cle: string, point: object}>}
 */
function clesPoints(entries) {
  const derniers = new Map();
  entries.forEach((e, i) => {
    const k = e && e.agrege === 'jour' ? 'j:' + cleJour(e.ts) : 'h:' + cleHeure(e.ts);
    derniers.set(k, i);
  });
  const rangs = new Map();
  return entries.map((e, i) => {
    const k = e && e.agrege === 'jour' ? 'j:' + cleJour(e.ts) : 'h:' + cleHeure(e.ts);
    if (derniers.get(k) === i) return { cle: k, point: e };
    const r = rangs.get(e.ts) || 0;
    rangs.set(e.ts, r + 1);
    return { cle: 'x:' + e.ts + '#' + r, point: e };
  });
}

function prixValides(c, champsTexte) {
  if (c === null) return true;
  if (!estObjet(c)) return false;
  for (const [k, v] of Object.entries(c)) {
    if (champsTexte.includes(k)) { if (v !== null && typeof v !== 'string' && !(typeof v === 'number' && Number.isFinite(v))) return false; }
    else if (!['topPrice', 'medianPrice', 'offerCount', 'transAmount', 'takeTop'].includes(k) || !nombreOuNul(v)) return false;
  }
  return true;
}

/**
 * A fresh reading sent by the poller to the machine route (strict: the shape the poller
 * writes, a time close to now, no aggregate — older points only come through the import).
 * @returns {string|null} the reason of the refusal, or null
 */
function validerReleve(e, maintenantMs) {
  if (!estObjet(e)) return 'pas un objet';
  for (const k of Object.keys(e)) if (!['ts', 'buy', 'sell', 'fx', 'spreads'].includes(k)) return 'champ inattendu';
  if (typeof e.ts !== 'string' || !RE_TS_RELEVE.test(e.ts)) return 'horodatage';
  const t = Date.parse(e.ts);
  if (!Number.isFinite(t) || t > maintenantMs + AVANCE_MAX_MS || t < maintenantMs - RETARD_MAX_MS) return 'horodatage hors fenêtre';
  if (!prixValides(e.buy === undefined ? null : e.buy, [])) return 'achat';
  if (!prixValides(e.sell === undefined ? null : e.sell, ['aggregator'])) return 'vente';
  if (e.fx != null) {
    if (!estObjet(e.fx) || !Number.isFinite(e.fx.usdMad) || Object.keys(e.fx).some(k => !['usdMad', 'date'].includes(k))) return 'change';
    if (e.fx.date != null && typeof e.fx.date !== 'string') return 'change';
  }
  if (!estObjet(e.spreads) || !nombreOuNul(e.spreads.buy) || !nombreOuNul(e.spreads.sell)
    || Object.keys(e.spreads).some(k => !['buy', 'sell'].includes(k))) return 'écarts';
  if (JSON.stringify(e).length > TAILLE_MAX_POINT) return 'taille';
  return null;
}

/** The alert rule of the poller: sell spread above the threshold, cooldown elapsed. */
function alerteDue({ spreadVente, derniereAlerte, maintenant }) {
  if (spreadVente == null || !Number.isFinite(spreadVente) || spreadVente <= SEUIL_ALERTE_VENTE_PCT) return false;
  if (!derniereAlerte) return true;
  return (maintenant - new Date(derniereAlerte).getTime()) > DELAI_ALERTE_H * 3600000;
}

module.exports = {
  SEUIL_ALERTE_VENTE_PCT, DELAI_ALERTE_H, TAILLE_MAX_POINT,
  cleHeure, cleJour, validerPointHistorique, clesPoints, validerReleve, alerteDue,
};
