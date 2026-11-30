// ============================================================================
// retention-p2p.js — rétention de l'historique P2P (AUD-06).
//
// L'historique chiffré est réécrit à chaque passage du poller, sans limite utile :
// chaque commit stocke une copie complète d'un fichier qui grandit, et le dépôt
// dépasse 600 Mo. Politique : points DÉTAILLÉS sur les N derniers jours (90 par
// défaut, la plus longue fenêtre « détaillée » des graphes), puis UN agrégat par jour
// au-delà (moyennes, min/max des spreads, dernier cours). La vue « Tout » garde sa
// couverture, à la résolution du jour.
//
// Propriétés testées (tests/retention-p2p.test.js) : idempotence, déduplication à
// l'heure (une réexécution du poller remplace le point de l'heure au lieu de
// l'ajouter), fenêtres 7/30/90 jours inchangées, première et dernière date conservées.
// Activation : variable P2P_RETENTION=active du workflow, après archivage vérifié.
// ============================================================================
'use strict';

const JOUR_MS = 86400000;
const arrondi4 = x => (x == null || !isFinite(x) ? null : Math.round(x * 10000) / 10000);
const cleHeure = ts => String(ts).slice(0, 13);
const cleJour = ts => String(ts).slice(0, 10);
const estAgrege = e => e && e.agrege === 'jour';

/** Ajoute un point ; un point existant à la même heure est REMPLACÉ (réexécution). */
function ajouterPoint(entries, entry) {
  const k = cleHeure(entry.ts);
  const out = entries.filter(e => estAgrege(e) || cleHeure(e.ts) !== k);
  out.push(entry);
  return out.sort((a, b) => (a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : 0));
}

function moyenne(vals) { const v = vals.filter(x => x != null && isFinite(x)); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; }

/** Fusionne des points (détaillés ou agrégats) d'un même jour en un agrégat. */
function agregerJour(jour, points) {
  const poids = p => (estAgrege(p) ? p.n : 1);
  const pondere = (get) => {
    let s = 0, n = 0;
    for (const p of points) { const v = get(p); if (v != null && isFinite(v)) { s += v * poids(p); n += poids(p); } }
    return n ? s / n : null;
  };
  const extremes = (cote, f) => {
    const v = points.flatMap(p => (estAgrege(p) ? [p.spreadsMin && p.spreadsMin[cote], p.spreadsMax && p.spreadsMax[cote]] : [p.spreads && p.spreads[cote]]))
      .filter(x => x != null && isFinite(x));
    return v.length ? f(...v) : null;
  };
  const dernier = [...points].sort((a, b) => (a.ts < b.ts ? -1 : 1)).pop();
  return {
    ts: jour + 'T12:00:00.000Z',
    agrege: 'jour',
    n: points.reduce((s, p) => s + poids(p), 0),
    buy: { medianPrice: arrondi4(pondere(p => p.buy && p.buy.medianPrice)) },
    sell: { medianPrice: arrondi4(pondere(p => p.sell && p.sell.medianPrice)) },
    fx: dernier && dernier.fx ? dernier.fx : null,
    spreads: { buy: arrondi4(pondere(p => p.spreads && p.spreads.buy)), sell: arrondi4(pondere(p => p.spreads && p.spreads.sell)) },
    spreadsMin: { buy: arrondi4(extremes('buy', Math.min)), sell: arrondi4(extremes('sell', Math.min)) },
    spreadsMax: { buy: arrondi4(extremes('buy', Math.max)), sell: arrondi4(extremes('sell', Math.max)) },
  };
}

/**
 * @param {Array} entries  historique (détaillé et/ou déjà compacté)
 * @param {object} o       { maintenant: Date|number, joursDetail: 90 }
 */
function compacter(entries, o = {}) {
  const maintenant = new Date(o.maintenant || Date.now()).getTime();
  const jours = o.joursDetail || 90;
  // Limite au DÉBUT d'un jour UTC : un jour n'est jamais coupé entre détail et agrégat,
  // ce qui rend l'opération idempotente quelle que soit l'heure d'exécution.
  const limite = cleJour(new Date(maintenant - jours * JOUR_MS).toISOString());
  const recents = new Map();   // heure → dernier point
  const anciens = new Map();   // jour → points
  for (const e of entries) {
    if (!e || !e.ts) continue;
    const j = cleJour(e.ts);
    if (!estAgrege(e) && j >= limite) recents.set(cleHeure(e.ts), e);
    else { if (!anciens.has(j)) anciens.set(j, []); anciens.get(j).push(e); }
  }
  const agreges = [...anciens].map(([j, pts]) => (pts.length === 1 && estAgrege(pts[0]) ? pts[0] : agregerJour(j, pts)));
  return [...agreges, ...recents.values()].sort((a, b) => (a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : 0));
}

module.exports = { ajouterPoint, compacter, agregerJour, cleHeure, cleJour };
