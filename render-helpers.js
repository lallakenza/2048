// ============================================================
// RENDER-HELPERS.JS — Utility functions for formatting and DOM manipulation
//
// SHARED FUNCTIONS:
//   computeBenoitSolde() — Single source of truth for Benoit position
//     Called by render-amine.js (dashboard) AND render-benoit.js (tab).
//     Returns { report25, netPaid26, totalPaye26, solde, paidCount }
//
// FORMATTING:
//   fmtSigned(n, suffix='€')  — "+1 234 €" ou "−1 234 €"
//   fmtPlain(n)               — "1 234" (absolute value, no sign)
//   fmtRate(r)                — "10,500"
//   fmtDelta(d)               — "+0,300" ou "−0,100"
//
// DISPLAY:
//   badge(type, text)         — Status badge HTML
//   nick(name)                — Real name → nickname (Augustin → Augustin)
//   nickText(text)            — Replace all real names in free text
//   collapsible(title, html)  — Collapsible section
//   yearToggle3(section, y)   — Year toggle (Tout/2025/2026)
//
// Pill badge helper (in render-augustin.js):
//   pill(val, type) — Colored inline badge: 'pro'=indigo, 'eur'=emerald, 'mad'=amber
//
// SIGN CONVENTION in reco table:
//   All amounts are ADDITIVE — sum all rows to get the total.
//   + = money received, − = money paid out.
//   Divers: data positive = money to Augustin = display NEGATIVE (negate for display)
// ============================================================

// ---- MODE ----
window.PRIV = false;

// ---- LANGUE DE RENDU des vues détaillées et des outils ----
// Deux niveaux. La langue PAR DÉFAUT vaut pour tout ce qui se rend, y compris les mises à
// jour asynchrones des outils (Radar rafraîchi toutes les 60 s, minuteries, saisies) :
// le site la pose sur la langue de l'interface (definirLangueDefaut). avecLangue() la
// remplace le temps d'un rendu explicite (empreinte anglaise, tests). Sans site autour
// (Node, empreinte, vérifications), la langue par défaut reste le français : la sortie
// française est la référence, octet pour octet.
let _langueDefaut = 'fr';
let _langueRendu = null;
function langueRendu() { return _langueRendu || _langueDefaut; }
function definirLangueDefaut(langue) { _langueDefaut = langue === 'en' ? 'en' : 'fr'; }
function avecLangue(langue, rendu) {
  const precedente = _langueRendu;
  _langueRendu = langue === 'en' ? 'en' : 'fr';
  try { return rendu(); } finally { _langueRendu = precedente; }
}
/** Texte bilingue en place : le français reste la référence, octet pour octet. */
const tr = (fr, en) => (langueRendu() === 'en' ? en : fr);
const locNombres = () => (langueRendu() === 'en' ? 'en-GB' : 'fr-FR');
/** Nombre à `dec` décimales avec le séparateur de la langue de rendu (10,600 / 10.600). */
const fmtDec = (x, dec) => { const s = Number(x).toFixed(dec); return langueRendu() === 'en' ? s : s.replace('.', ','); };
/** toLocaleString dans la langue de rendu. */
const fmtLoc = (x, opts) => Number(x).toLocaleString(locNombres(), opts);

// ---- HELPERS ----
const fmtSigned = (n, suffix = '€') => {
  if (n == null) return '—';
  if (n === 0) return '0';
  const abs = Math.abs(n);
  const formatted = abs.toLocaleString(locNombres());
  const sign = n < 0 ? '−' : '+';
  return sign + formatted + (suffix ? ' ' + suffix : '');
};

const fmtPlain = (n) => {
  if (n === 0 || n === null || n === undefined) return '—';
  return Math.abs(n).toLocaleString(locNombres());
};

// Texte externe (API Binance, messages d'erreur réseau…) → HTML inerte.
// Toute chaîne qui ne vient pas de nos données doit passer par ici avant
// d'être interpolée dans un gabarit innerHTML : un pseudonyme de marchand
// contenant « <img onerror=…> » doit s'afficher tel quel, pas s'exécuter.
function echapperHTML(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const fmtRate = (r) => {
  if (!r) return '—';
  return fmtDec(r, 3);
};

const fmtDelta = (d) => {
  if (d === null || d === undefined) return '—';
  const sign = d < 0 ? '−' : '+';
  return sign + fmtDec(Math.abs(d), 3);
};

const colorForSolde = (n) => n > 0 ? 'var(--green)' : n < 0 ? 'var(--red)' : 'var(--green)';

const badge = (type, text) => `<span class="b ${type}">${text}</span>`;

const sum = (arr, key) => arr.reduce((s, x) => s + (typeof key === 'function' ? key(x) : (x[key] || 0)), 0);

// ---- SHARED: Benoit position calculation ----
// Single source of truth — called by render-amine.js AND render-benoit.js
function computeBenoitSolde() {
  const b25 = DATA.benoit2025;
  const b26 = DATA.benoit2026;
  const rate25 = b25.commissionRate || 0;
  const rate26 = b26.commissionRate || 0;

  // Report 2025: net dû − payé
  const net25 = b25.councils.reduce((s, m) => {
    const dh = Math.round(m.htEUR * m.tauxApplique);
    return s + dh - Math.round(dh * rate25);
  }, 0);
  const paye25 = sum(b25.virements, 'dh');
  const report25 = net25 - paye25;

  // 2026: only paid councils count
  const paidCouncils26 = b26.councils.filter(c => c.statut === 'ok');
  const netPaid26 = paidCouncils26.reduce((s, c) => {
    const dh = Math.round(c.htEUR * c.tauxApplique);
    return s + dh - Math.round(dh * rate26);
  }, 0);
  const totalPaye26 = sum(b26.virements, 'dh');
  const solde = report25 + netPaid26 - totalPaye26;

  return { report25, netPaid26, totalPaye26, solde, paidCount: paidCouncils26.length };
}

// ---- SHARED: Bob (Bob) position calculation ----
// Single source of truth — called by render-amine.js (dashboard) AND
// render-bob.js (tab). Retenue Amine 10 % = SEULE composante des soldes ;
// la commission de gestion Augustin (3 %) est info seulement. report = 0.
// Guarded: returns zeros when bob2026 is absent (e.g. COUPA/benoit blob).
function computeBobSolde() {
  const b = (typeof DATA !== 'undefined') ? DATA.bob2026 : null;
  if (!b) return { report: 0, netPaid: 0, totalPaye: 0, solde: 0, paidCount: 0,
                   transactions: [], totalDHPaid: 0, totalCommAPaid: 0, totalCommMPaid: 0,
                   totalGainFXPaid: 0, commAugEUR: 0, rA: 0, rM: 0 };
  const rA = b.commissionAmineRate || 0;
  const rM = b.commissionAugustinRate || 0;
  const report = b.report2025 || 0;

  // Per-transaction breakdown (aussi utilisé pour la table de render-bob.js)
  const transactions = (b.councils || []).map(m => {
    const taux = m.tauxApplique || 0;
    const dh = taux ? Math.round(m.htEUR * taux) : 0;
    const delta = m.tauxMarche && taux ? taux - m.tauxMarche : null;
    const gainFX = m.tauxMarche && taux ? Math.round(m.htEUR * (m.tauxMarche - taux)) : (m.tauxMarche ? 0 : null);
    const commA = Math.round(dh * rA);   // retenue Amine (10 %) — SEULE à entrer dans les soldes
    const commM = Math.round(dh * rM);   // commission de gestion Augustin (3 %) — INFO SEULEMENT
    const netBob = dh - commA;           // ce qu'Amine doit, versé en DH à Augustin on behalf of Bob
    return { ...m, dh, delta, gainFX, commA, commM, netBob };
  });
  const paid = transactions.filter(t => t.statut === 'ok');
  const totalDHPaid = sum(paid, 'dh');
  const totalCommAPaid = sum(paid, 'commA');
  const totalCommMPaid = sum(paid, 'commM');   // = commission Augustin (dispatch)
  const totalGainFXPaid = sum(paid, t => t.gainFX || 0);
  const netPaid = sum(paid, 'netBob');
  const totalPaye = sum(b.virements || [], 'dh');
  const solde = report + netPaid - totalPaye;
  // Commission Augustin en EUR (dashboard Amine) : round(Σ htEUR × rM × 100)/100
  const commAugEUR = Math.round(paid.reduce((s, c) => s + c.htEUR * rM, 0) * 100) / 100;

  return { report, netPaid, totalPaye, solde, paidCount: paid.length,
           transactions, totalDHPaid, totalCommAPaid, totalCommMPaid, totalGainFXPaid,
           commAugEUR, rA, rM };
}

// ---- SHARED: Augustin (Augustin) position (paid) ----
// Source unique pour le dashboard (render-amine.js), cohérent avec Benoit/Bob.
// Position AZCS payée : Entreprise = RTL payé − AZCS reçu (Majalis via Benoit)
// − Bridgevale + report ; Net = Entreprise − virements Maroc − divers.
// Même calcul (au caractère près) que le bloc « paid » de render-augustin.js.
function computeAugustinPosition() {
  const az = (typeof DATA !== 'undefined') ? DATA.augustin2026 : null;
  const b26 = (typeof DATA !== 'undefined') ? DATA.benoit2026 : null;
  const PERSO_FACTOR = 0.95;
  if (!az) return { rtlPaidHT: 0, azcsRecuPaid: 0, totalMAD: 0, virementsEUR: 0, bridgevaleEUR: 0, bridgevaleEURFacture: 0,
                    diversPro: 0, diversPerso: 0, posEntreprise: 0, posNetPro: 0, posNetPerso: 0,
                    posNetMAD: 0, PERSO_FACTOR, tauxMaroc: 0, report2025: 0 };
  const rtlPaidHT = sum(az.rtl.filter(r => r.statut === 'ok'), 'montant');
  const azcsAll = (b26 && b26.councils) ? b26.councils : [];
  const azcsRecuPaid = sum(azcsAll.filter(c => c.statut === 'ok'), 'htEUR');
  const totalMAD = sum(az.virementsMaroc, 'dh');
  const virementsEUR = totalMAD / az.tauxMaroc;
  // Le tableau Bridgevale porte deux natures de lignes : des VIREMENTS faits a Augustin
  // et, depuis AZCS0015, une FACTURE recue qui n'est pas encore reglee. Seuls les
  // reglements eteignent la position ; compter une facture non payee reviendrait a
  // declarer Augustin paye avant qu'il ne le soit (ecart constate : 20 520 MAD).
  const bridgevaleLignes = az.virementsBridgevale || [];
  const bridgevaleEUR = sum(bridgevaleLignes.filter(v => !v.reglement || v.reglement.status === 'paid'), 'eur');
  const bridgevaleEURFacture = sum(bridgevaleLignes, 'eur');
  const diversPerso = az.divers ? az.divers.reduce((s, x) => {
    if (x.proOrigin) return s + Math.round(x.montant * PERSO_FACTOR * 100) / 100;
    return s + x.montant;
  }, 0) : 0;
  const diversPro = az.divers ? az.divers.reduce((s, x) => {
    if (x.proOrigin) return s + x.montant; // montant IS pro
    return s + Math.round(x.montant / PERSO_FACTOR * 100) / 100;
  }, 0) : 0;
  const posEntreprise = rtlPaidHT - azcsRecuPaid - bridgevaleEUR + az.report2025;
  const posNetPro = posEntreprise - virementsEUR - diversPro;
  const posNetPerso = posNetPro * PERSO_FACTOR;
  const posNetMAD = posNetPro * az.tauxMaroc;

  // ---- Variantes FACTURÉ et COURU — même ordre d'opérations que la base payée ----
  // La page les calculait seule : une règle corrigée d'un côté seulement a déjà
  // produit 20 520 MAD d'écart entre l'affichage et le pont. Elles vivent ici.
  const tvaAZCS = (b26 && b26.tvaRate) ? b26.tvaRate : 0.21;
  const totalFacture = sum(az.rtl, 'montant');                                  // toutes lignes RTL (couru)
  const totalInvoiced = sum(az.rtl.filter(r => r.ref !== '—'), 'montant');      // factures émises
  const totalPending = sum(az.rtl.filter(r => r.statut !== 'ok'), 'montant');
  const azcsRecuInvoiced = sum(azcsAll.filter(c => c.statut === 'ok' || c.statut === 'w'), 'htEUR');
  const azcsRecuAll = sum(azcsAll, 'htEUR');
  const azcsPaidTTC = Math.round(azcsRecuPaid * (1 + tvaAZCS));
  const azcsInvoicedTTC = Math.round(azcsRecuInvoiced * (1 + tvaAZCS));
  const azcsAllTTC = Math.round(azcsRecuAll * (1 + tvaAZCS));
  const posEntreprisePaidTTC = rtlPaidHT - azcsPaidTTC - bridgevaleEUR + az.report2025;
  const posEntrepriseInvoiced = totalInvoiced - azcsRecuInvoiced - bridgevaleEURFacture + az.report2025;
  const posInvoicedPro = posEntrepriseInvoiced - virementsEUR - diversPro;
  const posEntrepriseAccrued = totalFacture - azcsRecuAll - bridgevaleEURFacture + az.report2025;
  const posAccruedPro = posEntrepriseAccrued - virementsEUR - diversPro;
  return { rtlPaidHT, azcsRecuPaid, totalMAD, virementsEUR, bridgevaleEUR, bridgevaleEURFacture, diversPro, diversPerso,
           posEntreprise, posNetPro, posNetPerso, posNetMAD, PERSO_FACTOR,
           tauxMaroc: az.tauxMaroc, report2025: az.report2025,
           tvaAZCS, totalFacture, totalInvoiced, totalPending, azcsRecuInvoiced, azcsRecuAll,
           azcsPaidTTC, azcsInvoicedTTC, azcsAllTTC, bridgevaleEnAttente: bridgevaleEURFacture - bridgevaleEUR,
           posEntreprisePaidTTC, posEntrepriseInvoiced, posInvoicedPro, posEntrepriseAccrued, posAccruedPro };
}

// ---- NICKNAME MAPPING (real → alias) ----
// Règle : on n'affiche JAMAIS les vrais noms, uniquement les alias. La table
// réelle→alias vit dans le BLOB CHIFFRÉ (jamais dans ce fichier servi en clair) ;
// elle est injectée au runtime par applyNick() après déchiffrement. Tant qu'elle
// n'est pas injectée, nick()/nickText() = identité (le site ne rend rien avant
// login de toute façon). Chaque blob ne porte que les alias de son onglet.
window._NICK_MAP = window._NICK_MAP || {};
window._NICK_REPLACE = window._NICK_REPLACE || [];
// Appelé par index.html (tryAccess) avec les données déchiffrées (data._nick).
function applyNick(data) {
  if (data && data._nick) {
    window._NICK_MAP = data._nick.map || {};
    window._NICK_REPLACE = data._nick.replace || [];
  }
}
const nick = (name) => {
  if (!name) return '—';
  return window._NICK_MAP[name.toLowerCase().trim()] || name;
};
const _escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Replace ALL real names in a free-text string (labels, descriptions, etc.)
const nickText = (text) => {
  if (!text) return '';
  return (window._NICK_REPLACE || []).reduce(
    (t, pair) => t.replace(new RegExp('\\b' + _escRe(pair[0]) + '\\b', 'gi'), pair[1]),
    text
  );
};

// ---- SORTABLE TABLE SUPPORT ----
(function() {
  const MOIS_FR = {'janvier':0,'février':1,'mars':2,'avril':3,'mai':4,'juin':5,
    'juillet':6,'août':7,'septembre':8,'octobre':9,'novembre':10,'décembre':11};

  function parseNum(s, anglais) {
    if (!s || s === '—') return 0;
    // Strip spaces, currency, signs → keep digits, minus, comma, dot.
    // English tables group with commas (74,853) and use a decimal point.
    let c = s.replace(/\s/g,'').replace('−','-');
    c = anglais ? c.replace(/,/g, '') : c.replace(',', '.');
    c = c.replace(/[^0-9.\-]/g,'');
    return parseFloat(c) || 0;
  }

  function parseDate(s) {
    if (!s || s === '—') return 0;
    s = s.trim();
    // ISO: 2025-03-15
    if (/^\d{4}-\d{2}/.test(s)) return new Date(s).getTime();
    // DD/MM/YYYY
    let m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (m) return new Date(+m[3],+m[2]-1,+m[1]).getTime();
    // DD/MM
    m = s.match(/^(\d{2})\/(\d{2})$/);
    if (m) return new Date(2025,+m[2]-1,+m[1]).getTime();
    // Month name (French), optionally with year: "Février", "Janvier 2026"
    const lower = s.toLowerCase();
    for (const [name, idx] of Object.entries(MOIS_FR)) {
      if (lower.startsWith(name)) {
        const ym = s.match(/\d{4}/);
        return new Date(ym ? +ym[0] : 2025, idx, 1).getTime();
      }
    }
    return 0;
  }

  document.addEventListener('click', function(e) {
    const th = e.target.closest('th[data-sort]');
    if (!th) return;
    const table = th.closest('table');
    const tbody = table && table.querySelector('tbody');
    if (!tbody) return;

    const headers = Array.from(th.closest('tr').children);
    const colIdx = headers.indexOf(th);
    const type = th.dataset.sort; // 'date' or 'num'
    const curDir = th.dataset.dir || '';
    const newDir = curDir === 'asc' ? 'desc' : 'asc';

    // Reset sibling headers
    headers.forEach(h => { delete h.dataset.dir; h.classList.remove('sort-asc','sort-desc'); });
    th.dataset.dir = newDir;
    th.classList.add('sort-' + newDir);

    // Separate data rows vs total/separator rows
    const allRows = Array.from(tbody.children);
    const dataRows = allRows.filter(r => !r.classList.contains('tr') && !r.querySelector('td[colspan]'));
    const otherRows = allRows.filter(r => r.classList.contains('tr') || r.querySelector('td[colspan]'));

    const porteur = table.closest('[lang]');
    const anglais = (porteur ? porteur.getAttribute('lang') : document.documentElement.lang) === 'en';
    const parser = type === 'date' ? parseDate : (t => parseNum(t, anglais));
    dataRows.sort((a, b) => {
      const va = parser((a.children[colIdx] || {}).textContent || '');
      const vb = parser((b.children[colIdx] || {}).textContent || '');
      return newDir === 'asc' ? va - vb : vb - va;
    });

    // Rebuild: data rows first, then total/separator rows
    while (tbody.firstChild) tbody.removeChild(tbody.firstChild);
    dataRows.forEach(r => tbody.appendChild(r));
    otherRows.forEach(r => tbody.appendChild(r));
  });
})();

// ---- COLLAPSIBLE SECTION HELPER ----
function collapsible(title, contentHtml, opts = {}) {
  const id = 'coll-' + Math.random().toString(36).substr(2, 6);
  const openByDefault = opts.open || false;
  const cls = openByDefault ? 'open' : '';
  return `<div class="s">
    <div class="st section-toggle ${cls}" onclick="toggleSection('${id}',this)"><span>${title}</span></div>
    <div class="section-body ${cls}" id="${id}">${contentHtml}</div>
  </div>`;
}

function toggleSection(id, btn) {
  const body = document.getElementById(id);
  if (!body) return;
  body.classList.toggle('open');
  btn.classList.toggle('open');
}

// ---- RECO VIEW TOGGLE (Paid / Invoiced / Accrued) ----
function switchRecoView(view) {
  ['paid','invoiced','accrued'].forEach(v => {
    const table = document.getElementById('reco-table-' + v);
    const btn = document.getElementById('reco-btn-' + v);
    if (table) table.style.display = v === view ? '' : 'none';
    if (btn) {
      btn.style.background = v === view ? 'var(--accent)' : 'transparent';
      btn.style.color = v === view ? '#fff' : 'var(--muted)';
    }
  });
}

// ---- YEAR TOGGLE HELPER (Tout / 2025 / 2026) ----
function yearToggle3(section, activeYear) {
  return `<div class="year-toggle">
    <div class="year-btn ${!activeYear?'active':''}" data-year="0" onclick="switch${section}Year(0)">${tr('Tout', 'All')}</div>
    <div class="year-btn ${activeYear===2025?'active':''}" data-year="2025" onclick="switch${section}Year(2025)">2025</div>
    <div class="year-btn ${activeYear===2026?'active':''}" data-year="2026" onclick="switch${section}Year(2026)">2026</div>
  </div>`;
}

// ────────────────────────────────────────────────────────────────────────────
// Direction d'une position : « qui doit à qui ».
//
// Le bandeau « Position Entreprise (AZCS) » affichait `deltaEntreprisePaid` mais y
// accolait une direction calculée sur `deltaNetPro` — une AUTRE position
// (Entreprise moins virements Maroc moins divers). Les deux peuvent être de signes
// opposés : l'interface annonçait alors un montant et son contraire.
//
// Convention, identique partout : positif = Amine doit à la contrepartie ; négatif =
// la contrepartie doit à Amine. Le zéro a son propre libellé — le traiter comme
// positif faisait dire « Amine doit 0 € », ce qui n'est pas une dette.
function directionPosition(montant, contrepartie) {
  const m = Math.round(Number(montant) || 0);
  const qui = contrepartie || 'Augustin';
  if (m === 0) return tr('Position à l’équilibre', 'Balanced position');
  return m > 0 ? tr('Amine doit à ' + qui, 'Amine owes ' + qui) : tr(qui + ' doit à Amine', qui + ' owes Amine');
}

/**
 * ÉTAT DE RÈGLEMENT — source unique pour le tableau ET pour l'insight.
 *
 * POURQUOI. INVRTL014 affichait « Paid 01/04 » dans le tableau pendant que l'insight
 * disait « date non prouvée » : deux lectures du même fait, parce que chacune
 * interprétait les données à sa façon. Une date RENSEIGNÉE n'est pas une date PROUVÉE —
 * l'avis CLT-UFA du 01/04 couvre 013 et 014 globalement, sans ventilation par facture.
 *
 * La qualité de la preuve est donc portée explicitement (`paymentEvidenceStatus`),
 * jamais déduite de la présence d'une date.
 *
 * @returns {{status, date, verifiee, libelle, court, badge}}
 */
function etatReglement(f) {
  const r = (f && f.reglement) || null;
  const enAttente = !r || r.status === 'pending';
  if (enAttente) {
    // A payment ANNOUNCED for a later date (e.g. a CLT-UFA advice received a few days
    // before the value date) stays pending: an announcement is not a collection.
    if (r && r.scheduledDate) {
      const annonce = formaterDateISO(r.scheduledDate);
      return { status: 'pending', date: null, verifiee: false, badge: 'w', annonce,
               libelle: tr(`En attente — paiement annoncé le ${annonce}`, `Pending — payment announced for ${annonce}`),
               court: tr(`Annoncé ${annonce}`, `Announced ${annonce}`) };
    }
    return { status: 'pending', date: null, verifiee: false, badge: 'w',
             libelle: tr('En attente', 'Pending') + (f && f.dateDue ? tr(` (échéance ${f.dateDue})`, ` (due ${f.dateDue})`) : ''),
             court: tr('En attente', 'Pending') };
  }
  const verifiee = r.paymentEvidenceStatus === 'verified';
  const dateFr = r.paymentDate ? formaterDateISO(r.paymentDate) : null;
  return {
    status: 'paid', date: dateFr, verifiee,
    badge: verifiee ? 'ok' : 'w',
    libelle: verifiee ? `Paid — ${dateFr}` : tr('Paid — preuve/date non vérifiée', 'Paid — proof/date not verified'),
    court: verifiee ? `Paid ${dateFr}` : 'Paid ⚠',
  };
}

/** `2026-04-01` → `01/04/2026`. Laisse passer une date déjà au format FR. */
function formaterDateISO(v) {
  if (typeof v !== 'string') return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : v;
}

/**
 * Bandeau de convention de signe, à placer sous un solde affiché.
 *
 * POURQUOI. La même relation s'affichait avec deux signes opposés : « Ma Position »
 * montre −92 376 DH « je dois à Bob » (point de vue d'Amine), tandis que l'onglet Bob
 * montre +92 376 DH « Amine doit payer Bob » (point de vue de Bob, qui s'y connecte
 * lui-même). Aucun des deux n'est faux — mais rien ne disait lequel on lisait.
 *
 * On ne renverse donc pas les signes : on NOMME le point de vue partout.
 *
 * @param {'amine'|'contrepartie'} pointDeVue
 */
function bandeauConvention(pointDeVue, contrepartie) {
  const txt = pointDeVue === 'amine'
    ? tr(`Point de vue <strong>Amine</strong> · positif = ${contrepartie} doit à Amine · négatif = Amine doit à ${contrepartie}`,
         `Amine’s point of view · positive = ${contrepartie} owes Amine · negative = Amine owes ${contrepartie}`)
    : tr(`Point de vue <strong>${contrepartie}</strong> · positif = Amine doit à ${contrepartie} · négatif = ${contrepartie} a un excédent`,
         `${contrepartie}’s point of view · positive = Amine owes ${contrepartie} · negative = ${contrepartie} has a surplus`);
  return `<div style="font-size:.62rem;color:var(--muted);margin-top:6px;line-height:1.4">${txt}</div>`;
}

/**
 * Arrondit une série de valeurs en CONSERVANT leur somme.
 *
 * POURQUOI. Arrondir chaque ligne puis les additionner ne donne pas le même résultat
 * qu'arrondir la somme : le tableau des gains affichait 237 036 en total alors que les
 * lignes visibles faisaient 237 035. Aucun des deux n'est « faux » — mais un lecteur
 * qui additionne la colonne doit retrouver le total, sinon il croit à une erreur.
 *
 * Méthode des plus forts restes : on arrondit vers le bas, puis on distribue les unités
 * manquantes aux valeurs dont la partie décimale était la plus grande.
 *
 * @param {number[]} valeurs
 * @returns {number[]} entiers dont la somme vaut Math.round(somme des valeurs)
 */
function repartirArrondi(valeurs) {
  const bas = valeurs.map(v => Math.floor(v));
  const cible = Math.round(valeurs.reduce((s, v) => s + v, 0));
  let reste = cible - bas.reduce((s, v) => s + v, 0);
  const ordre = valeurs
    .map((v, i) => ({ i, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac);
  const out = bas.slice();
  // `reste` peut être négatif si les valeurs sont négatives : on ajuste dans le bon sens.
  const pas = reste >= 0 ? 1 : -1;
  for (let k = 0; k < Math.abs(reste); k++) {
    const cible2 = ordre[(pas > 0 ? k : ordre.length - 1 - k) % ordre.length];
    out[cible2.i] += pas;
  }
  return out;
}

// ---- TAUX DE MARCHÉ PRIVÉS → FACTURES ----
// L'overlay privé (BINGA) porte un taux de marché par facture. Il était appliqué PAR
// RANG : insérer ou réordonner une facture décalait tous les taux sans erreur. Le
// rattachement se fait désormais par clé — `ref` si l'entrée en porte une, sinon le
// libellé de période (`mois`, ou `date` pour 2025) des données historiques. Le rang
// n'est plus qu'un dernier recours, signalé. Rien n'est jamais complété : un taux
// absent reste absent et apparaît dans les anomalies.
function cleTauxPrive(x) {
  if (!x) return null;
  if (x.ref) return 'ref:' + String(x.ref).trim().toUpperCase();
  if (x.mois) return 'mois:' + String(x.mois).toLowerCase().replace(/\bbacklog\b/g, '').replace(/\s+/g, ' ').trim();
  if (x.date) return 'date:' + String(x.date).trim();
  return null;
}
function rattacherTauxPrives(councils, overlay, contexte) {
  const anomalies = [];
  const lignes = councils || [];
  const entrees = (overlay || []).filter(Boolean);
  const ctx = contexte || 'overlay';
  const parCle = new Map();
  lignes.forEach((c, i) => {
    for (const k of [c && c.ref ? cleTauxPrive({ ref: c.ref }) : null, cleTauxPrive({ mois: c && c.mois }), cleTauxPrive({ date: c && c.date })]) {
      if (!k || k.endsWith(':')) continue;
      if (parCle.has(k) && parCle.get(k) !== i) anomalies.push(`${ctx} : clé ${k} portée par deux factures`);
      else parCle.set(k, i);
    }
  });
  const vues = new Set();
  const affectees = new Set();
  entrees.forEach((t, j) => {
    const k = cleTauxPrive(t);
    let i = k != null ? parCle.get(k) : undefined;
    if (k == null) {
      i = j < lignes.length ? j : undefined;
      anomalies.push(`${ctx} : entrée n°${j + 1} sans ref ni période — rattachée par rang`);
    } else if (vues.has(k)) {
      anomalies.push(`${ctx} : entrée en double pour ${k}`);
      return;
    }
    vues.add(k);
    if (i === undefined) { anomalies.push(`${ctx} : aucune facture pour ${k} (décalage ou facture retirée)`); return; }
    if (affectees.has(i)) { anomalies.push(`${ctx} : facture n°${i + 1} reçoit deux taux`); return; }
    affectees.add(i);
    lignes[i].tauxMarche = t.tauxMarche;
  });
  lignes.forEach((c, i) => {
    if (!affectees.has(i)) anomalies.push(`${ctx} : taux de marché absent pour ${c.ref || c.mois || c.date || 'facture n°' + (i + 1)}`);
  });
  return { anomalies, rattaches: affectees.size };
}

// Exporté aussi pour Node : le générateur du pont (lib/bridge.js) appelle EXACTEMENT
// ces fonctions, pour que le payload publié et l'affichage ne puissent pas diverger.
// Elles lisent le global `DATA` ; en Node il suffit de le poser avant l'appel.
if (typeof module !== 'undefined' && module.exports) module.exports = {
  directionPosition, computeBenoitSolde, computeBobSolde, computeAugustinPosition, repartirArrondi, bandeauConvention, etatReglement, formaterDateISO,
  echapperHTML, rattacherTauxPrives, cleTauxPrive, avecLangue, langueRendu, definirLangueDefaut,
};
if (typeof window !== 'undefined') { window.directionPosition = directionPosition; window.repartirArrondi = repartirArrondi; window.bandeauConvention = bandeauConvention; window.etatReglement = etatReglement; window.formaterDateISO = formaterDateISO; window.echapperHTML = echapperHTML; window.rattacherTauxPrives = rattacherTauxPrives; }
