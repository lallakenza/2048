// ============================================================================
// render-cockpit.js — the redesigned views: synthesis first, then the ledger.
//
// One cockpit per profile (Amine, Augustin, Benoit, Bob) plus the Radar header.
// Each cockpit reads its balance from the existing helpers — computeAugustinPosition,
// computeBenoitSolde, computeBobSolde, construirePont — and never recomputes it.
// The previous detailed tables remain available below, unchanged, in a
// "Detailed reconciliation" disclosure (they are written in French and marked as such).
//
// Wording follows the reader: in a dedicated access (Benoit, Bob) the counterparty
// reads "Amount payable to you"; in the full access Amine reads "Amine owes Benoit".
// A dedicated access only ever builds its own dossier: the other counterparties are
// neither loaded (their data is not in the blob) nor named.
// ============================================================================
(function (racine) {
  'use strict';
  const W = racine;
  const t = (k, v) => W.I18N.t(k, v);
  const M = (n, dev, signe) => W.I18N.montant(n, dev, signe);
  const esc = v => (typeof W.echapperHTML === 'function' ? W.echapperHTML(v) : String(v == null ? '' : v));
  // nickText is a top-level `const` of render-helpers.js: a global binding, NOT a window
  // property. Reading W.nickText silently returned undefined and real names went through.
  // eslint-disable-next-line no-undef
  const alias = v => (typeof nickText === 'function' ? nickText(v) : v);
  const NOMS = { augustin: 'Augustin', benoit: 'Benoit', bob: 'Bob' };

  // UI state survives re-renders (language change, netting toggle, year switch).
  const CK = W.CK = W.CK || { filtres: {}, ouverts: {}, detailsOuverts: {} };

  /** Who reads: a dedicated access reads its own dossier, the full access reads as Amine. */
  function lecteur() {
    const m = W.ACCESS_MODE;
    return m === 'benoit' || m === 'bob' ? m : 'amine';
  }

  function journal() {
    const P = typeof W.computeAugustinPosition === 'function' ? W.computeAugustinPosition() : null;
    return W.construireJournal(W.DATA || {}, { facteurPerso: P && P.PERSO_FACTOR });
  }

  /** Signed position in DH, bridge convention: positive = the counterparty owes Amine. */
  function positions() {
    const D = W.DATA || {};
    const out = {};
    if (D.augustin2026) out.augustin = Math.round(-W.computeAugustinPosition().posNetMAD);
    if (D.benoit2026) out.benoit = Math.round(-W.computeBenoitSolde().solde);
    if (D.bob2026) out.bob = Math.round(-W.computeBobSolde().solde);
    return out;
  }

  function sensPosition(signe, qui, deuxiemePersonne) {
    if (signe === 0) return deuxiemePersonne ? t('ck.youSettled') : t('ck.settled');
    if (deuxiemePersonne) return signe > 0 ? t('ck.youOwe') : t('ck.dueToYou');
    return signe > 0 ? t('ck.owesAmine', { who: qui }) : t('ck.amineOwes', { who: qui });
  }

  const ligne = (nom, valeur, contexte, cls) => `<div class="ck-line${cls ? ' ' + cls : ''}"><dt>${nom}${contexte ? `<span>${contexte}</span>` : ''}</dt><dd>${valeur}</dd></div>`;
  const temps = iso => iso ? `<time datetime="${esc(iso)}">${W.I18N.date(iso)}</time>` : '';
  const dateDonnees = () => (W.DATA && W.DATA._meta && W.DATA._meta.derniereOperation) || null;
  const nombreDH = n => W.I18N.nombre(Math.abs(Math.round(n)));
  const pct = r => W.I18N.nombre(Math.round((r || 0) * 1000) / 10, { min: 0, max: 1 });

  // ---- Heroes ----------------------------------------------------------------
  function heroAmine() {
    const pos = positions();
    const cles = ['augustin', 'benoit', 'bob'].filter(k => pos[k] != null);
    const aVerser = cles.reduce((s, k) => s + Math.max(-pos[k], 0), 0);
    const aRecevoir = cles.reduce((s, k) => s + Math.max(pos[k], 0), 0);
    const net = cles.reduce((s, k) => s + pos[k], 0);
    const lignes = cles.map(k => ligne(NOMS[k], M(Math.abs(pos[k]), 'MAD'), sensPosition(pos[k], NOMS[k], false))).join('')
      + ligne(t('ck.netAll'), M(Math.abs(net), 'MAD'), net === 0 ? t('ck.settled') : net < 0 ? t('ck.netPayable') : t('ck.netReceivable'), 'ck-line-total');
    let variante = '';
    if (cles.length === 3 && typeof W.scenarioCompensation === 'function') {
      const sc = W.scenarioCompensation(pos.augustin, pos.benoit, pos.bob);
      const corps = sc.applicable
        ? t('ck.nettingBody', { amount: M(sc.montantMAD, 'MAD'), a: M(sc.augustin, 'MAD', true), b: M(sc.bob, 'MAD', true), net: M(sc.total, 'MAD', true) })
        : t('ck.nettingNone');
      variante = details('amine:variante', `<summary>${t('ck.netting')}</summary><p>${corps}</p>`, 'ck-variant');
    }
    return `<section class="ck-hero" aria-labelledby="ck-amine-main">
      <div class="ck-balance">
        <p class="ck-eyebrow" id="ck-amine-main">${t('ck.toPay')}</p>
        <p class="ck-amount">${nombreDH(aVerser)}<span class="ck-unit">DH</span></p>
        <p class="ck-sub">${t('ck.toReceive')} · ${M(aRecevoir, 'MAD')}</p>
        ${dateDonnees() ? `<p class="ck-asof">${t('ck.asOf', { date: temps(dateDonnees()) })}</p>` : ''}
      </div>
      <div class="ck-breakdown"><p class="ck-eyebrow">${t('ck.positions')}</p><dl>${lignes}</dl>${variante}</div>
    </section>`;
  }

  function heroContrepartie(vue) {
    const dedie = lecteur() === vue;
    const pos = positions()[vue];
    let lignes = '', note = '';
    if (vue === 'augustin') {
      const P = W.computeAugustinPosition();
      const S = v => M(v, 'EUR', true);
      lignes = ligne(t('ck.report'), S(P.report2025))
        + ligne(t('ck.rtlCollected'), S(P.rtlPaidHT))
        + ligne(t('ck.azcsCollected'), S(-P.azcsRecuPaid))
        + ligne(t('ck.bridgevalePaid'), S(-P.bridgevaleEUR))
        + ligne(t('ck.madTransfers', { dh: M(P.totalMAD, 'MAD'), rate: W.I18N.nombre(P.tauxMaroc, { min: 0, max: 4 }) }), S(-P.virementsEUR))
        + ligne(t('ck.adjustments'), S(-P.diversPro))
        // Totals: amount without sign, direction in words (bridge convention, same as the hero).
        + ligne(t('ck.companyNet'), M(Math.abs(P.posNetPro), 'EUR'), sensPosition(Math.round(-P.posNetPro), NOMS[vue], dedie), 'ck-line-total')
        + ligne(t('ck.inDH', { rate: W.I18N.nombre(P.tauxMaroc, { min: 0, max: 4 }) }), M(Math.abs(P.posNetMAD), 'MAD'))
        + ligne(t('ck.personalEUR', { f: W.I18N.nombre(P.PERSO_FACTOR, { min: 0, max: 2 }) }), M(Math.abs(P.posNetPerso), 'EUR'));
      note = t('ck.signNote', { who: NOMS[vue] });
    } else {
      const B = vue === 'benoit' ? W.computeBenoitSolde() : W.computeBobSolde();
      const d = W.DATA[vue + '2026'] || {};
      const report = vue === 'benoit' ? B.report25 : B.report;
      const net = vue === 'benoit' ? B.netPaid26 : B.netPaid;
      const paye = vue === 'benoit' ? B.totalPaye26 : B.totalPaye;
      const retenue = vue === 'benoit' ? d.commissionRate : d.commissionAmineRate;
      const S = v => M(v, 'MAD', true);
      lignes = ligne(t('ck.report'), S(report))
        + ligne(t('ck.validated', { pct: pct(retenue), n: B.paidCount }), S(net))
        + ligne(t('ck.transfersPaid', { n: (d.virements || []).length }), S(-paye))
        + ligne(t('ck.balance'), M(Math.abs(B.solde), 'MAD'), sensPosition(Math.round(-B.solde), NOMS[vue], dedie), 'ck-line-total');
      note = t('ck.signNote', { who: dedie ? t('ck.you') : NOMS[vue] }) + (vue === 'bob' && d.commissionAugustinRate ? ' ' + t('ck.mgmtNote', { pct: pct(d.commissionAugustinRate) }) : '');
    }
    const libelle = dedie ? sensPosition(pos, NOMS[vue], true) : sensPosition(pos, NOMS[vue], false);
    return `<section class="ck-hero" aria-labelledby="ck-${vue}-main">
      <div class="ck-balance">
        <p class="ck-eyebrow" id="ck-${vue}-main">${libelle}</p>
        <p class="ck-amount">${nombreDH(pos)}<span class="ck-unit">DH</span></p>
        <p class="ck-sub">${t('ck.confirmedBasis')}</p>
        ${dateDonnees() ? `<p class="ck-asof">${t('ck.asOf', { date: temps(dateDonnees()) })}</p>` : ''}
      </div>
      <div class="ck-breakdown"><p class="ck-eyebrow">${t('ck.breakdown')}</p><dl>${lignes}</dl><p class="ck-note">${note}</p></div>
    </section>`;
  }

  // ---- "What changed" and "Needs attention" -------------------------------------
  function cartes(vue, ops) {
    const lec = lecteur();
    const vis = W.visibles(ops, vue);
    const dernier = W.dernierConfirme(vis, lec);
    const attendu = W.prochainAttendu(vis);
    const partie = op => vue === 'amine' ? ' · ' + NOMS[op.dossier] : '';
    const titreOp = op => esc(t(lec === 'amine' && op.libelleAmine ? op.libelleAmine : op.libelle)) + (op.ref ? ' · ' + esc(op.ref) : '');
    const activite = dernier
      ? `<dl>${ligne(titreOp(dernier), M(W.sensPour(dernier, lec) * dernier.montant, dernier.devise, true))}</dl><p>${temps(dernier.date)}${partie(dernier)}</p>`
      : `<p>${t('ck.noConfirmedYet')}</p>`;
    let suite;
    if (attendu) {
      const aujourdhui = new Date().toISOString().slice(0, 10);
      const quand = !attendu.date ? t('ck.undatedPending')
        : attendu.date < aujourdhui ? t('ck.overdue', { date: W.I18N.date(attendu.date) }) : t('ck.upcoming', { date: W.I18N.date(attendu.date) });
      suite = `<p class="ck-meta">${quand}${partie(attendu)}</p><h3>${titreOp(attendu)} · ${M(attendu.montant, attendu.devise)}</h3>`
        + details(vue + ':attente', `<summary>${t('ck.review')}</summary><p>${t('ck.pendingNote')}</p>`);
    } else {
      suite = `<p>${t('ck.noPending')}</p>`;
    }
    return `<div class="ck-after">
      <section class="ck-card ck-activity"><h2>${t('ck.changed')}</h2><p class="ck-meta">${t('ck.lastConfirmed')}</p>${activite}</section>
      <section class="ck-card ck-next"><h2>${t('ck.next')}</h2>${suite}</section>
    </div>`;
  }

  /** <details> whose open state survives re-renders. */
  function details(cle, contenu, cls) {
    return `<details class="${cls || 'ck-more'}" data-ck-details="${esc(cle)}"${CK.detailsOuverts[cle] ? ' open' : ''}>${contenu}</details>`;
  }

  // ---- Ledger ------------------------------------------------------------------------
  function filtresDe(vue) {
    if (!CK.filtres[vue]) CK.filtres[vue] = { party: 'all', category: 'all', kind: 'all', state: 'all' };
    return CK.filtres[vue];
  }
  function ouvertsDe(vue) {
    if (!CK.ouverts[vue]) CK.ouverts[vue] = new Set();
    return CK.ouverts[vue];
  }

  function texteValorisation(op) {
    const c = op.calcul || {};
    const taux = v => W.I18N.nombre(v, { min: 0, max: 4 });
    let s = '';
    if (c.regle === 'augustin') s = t('val.augustin', { f: W.I18N.nombre(c.facteur, { min: 0, max: 2 }), rate: taux(c.taux) });
    else if (c.regle === 'council') s = t('val.council', { rate: taux(c.taux), dh: W.I18N.nombre(c.dh), pct: pct(c.retenue), ret: W.I18N.nombre(c.ret), net: W.I18N.nombre(c.net) });
    else if (c.regle === 'councilNoRate') s = t('val.councilNoRate');
    else if (c.regle === 'transfer') s = t('val.transfer', { rate: taux(c.taux), pct: pct(c.retenue) });
    else if (c.regle === 'transferNoRate') s = t('val.transferNoRate');
    if (c.mgmt) s += ' ' + t('val.mgmt', { pct: pct(c.mgmt) });
    return s;
  }

  function cellules(op, lec) {
    const s = W.sensPour(op, lec);
    const signe = op.nature !== 'invoice' && s !== 0;
    return `<span class="ck-values">${W.COLONNES.map(col => {
      const natif = col === op.origine;
      const execute = natif && op.etat === 'confirmed';
      const v = op.valeurs ? op.valeurs[col] : null;
      const texte = v == null ? '—' : M((signe ? s : 1) * v, col === 'personalMAD' ? 'MAD' : 'EUR', signe);
      const cls = execute ? ' ck-native' : natif ? ' ck-origin' : '';
      const sens = execute ? t('tx.executed') : natif ? t('tx.original') : t('tx.equivalent');
      const titre = t('tx.' + col);
      return `<span class="ck-val${cls}" data-col="${col}"><span class="ck-col-title">${titre}</span><span title="${esc(titre + ' · ' + sens)}">${texte}</span>${execute ? `<span class="ck-exec">${t('tx.executed')}</span>` : ''}</span>`;
    }).join('')}</span>`;
  }

  function ligneTransaction(op, vue, toutes) {
    const lec = lecteur();
    const s = W.sensPour(op, lec);
    const titre = t(lec === 'amine' && op.libelleAmine ? op.libelleAmine : op.libelle);
    const tag = `<span class="ck-tag ck-tag-${op.categorie}">${t(op.categorie === 'company' ? 'tx.companyTag' : 'tx.personalTag')}</span>`;
    const ref = op.ref ? esc(op.ref) : op.periode ? esc(alias(op.periode)) : '';
    const meta = [ref, vue === 'amine' ? NOMS[op.dossier] : '', s ? t(s > 0 ? 'dir.incoming' : 'dir.outgoing') : ''].filter(Boolean).join(' · ');
    const libDate = !op.date ? t('tx.dateMissing') : op.etat === 'pending' ? t('tx.expectedOn') : op.nature === 'invoice' ? t('tx.issuedOn') : t('tx.confirmedOn');
    const contexte = op.etat !== 'confirmed' ? t('tx.excluded') : s ? t('tx.included') : t('tx.outside');
    const lies = op.lien ? toutes.filter(o => o.lien === op.lien && o.id !== op.id) : [];
    const plein = W.ACCESS_MODE === 'full';
    let dl = `<dt>${t('tx.operation')}</dt><dd><strong>${contexte}</strong></dd>`
      + `<dt>${libDate}</dt><dd>${op.date ? temps(op.date) : '—'}</dd>`;
    if (op.periode && op.ref) dl += `<dt>${t('tx.period')}</dt><dd>${esc(alias(op.periode))}</dd>`;
    dl += `<dt>${t('tx.valuation')}</dt><dd>${texteValorisation(op)}</dd>`;
    if (op.preuve) {
      const p = op.preuve;
      const txt = p.statut === 'verified' ? t('proof.verified', { src: p.source || '—' }) : p.statut === 'missing' ? t('proof.missing') : t('proof.na');
      dl += `<dt>${t('tx.proof')}</dt><dd>${esc(txt)}</dd>`;
    }
    if (plein && op.note) dl += `<dt>${t('tx.note')}</dt><dd>${esc(alias(op.note))}</dd>`;
    if (lies.length) dl += `<dt>${t('tx.related')}</dt><dd><ul>${lies.map(o => `<li>${t('kind.' + o.nature)} · ${esc(o.ref || '—')} · ${t('state.' + o.etat)}${o.date ? ' · ' + W.I18N.date(o.date) : ''}</li>`).join('')}</ul></dd>`;
    const ouvert = ouvertsDe(vue).has(op.id);
    return `<details class="ck-tx" data-ck-op="${esc(op.id)}" data-ck-vue="${vue}"${ouvert ? ' open' : ''}><summary>`
      + `<span class="ck-tx-date">${op.date ? temps(op.date) : t('tx.undated')}</span>`
      + `<span class="ck-tx-names"><span class="ck-tx-title">${titre}${tag}</span><span class="ck-tx-ref">${meta}</span></span>`
      + `<span class="ck-status ck-${op.etat}">${t('state.' + op.etat)}</span>`
      + cellules(op, lec)
      + `<span class="ck-arrow" aria-hidden="true"></span></summary><div class="ck-tx-detail"><dl>${dl}</dl></div></details>`;
  }

  function resultats(vue, ops) {
    const f = filtresDe(vue);
    const toutes = W.visibles(ops, vue, vue === 'amine' ? f.party : null);
    const items = W.filtrer(toutes, vue === 'amine' ? f : Object.assign({}, f, { party: 'all' }));
    if (!toutes.length) return { compte: t('tx.count', 0), html: `<p class="ck-empty">${t('tx.none')}</p>` };
    if (!items.length) return { compte: t('tx.count', 0), html: `<p class="ck-empty">${t('tx.empty')}</p>` };
    const html = [...W.grouperParMois(items)].map(([cle, liste]) => {
      const tot = W.totauxConfirmes(liste, lecteur());
      let resume = tot.devises.length
        ? t('tx.confirmedNet') + ' · ' + tot.devises.map(([dev, v]) => `<strong>${M(v, dev, true)}</strong>`).join(' / ')
        : t('tx.noConfirmed');
      if (tot.horsCompte) resume += ' · ' + t('tx.thirdParty', tot.horsCompte);
      const titreMois = cle === 'sans-date' ? t('tx.undated') : W.I18N.mois(cle);
      return `<section class="ck-month-group" aria-label="${esc(titreMois)}"><div class="ck-month"><h3>${titreMois}</h3><p>${resume}</p></div>`
        + `<div class="ck-columns" aria-hidden="true"><span></span><span>${t('tx.operation')}</span><span>${t('tx.status')}</span><span class="ck-values">${W.COLONNES.map(c => `<span>${t('tx.' + c)}</span>`).join('')}</span></div>`
        + liste.map(op => ligneTransaction(op, vue, toutes)).join('') + '</section>';
    }).join('');
    return { compte: t('tx.count', items.length), html };
  }

  function grandLivre(vue, ops) {
    const f = filtresDe(vue);
    const select = (nom, titre, options) => `<label>${titre}<select data-ck-filtre="${nom}" data-ck-vue="${vue}">`
      + [['all', t('tx.all')], ...options].map(([v, l]) => `<option value="${v}"${f[nom] === v ? ' selected' : ''}>${l}</option>`).join('') + '</select></label>';
    const parties = W.DOSSIERS.filter(k => W.DATA && W.DATA[k + '2026']).map(k => [k, NOMS[k]]);
    const r = resultats(vue, ops);
    return `<section class="ck-ledger" aria-labelledby="ck-ledger-${vue}">
      <div class="ck-ledger-head"><div><h2 id="ck-ledger-${vue}">${t('tx.heading')}</h2><p class="ck-scope">${t('tx.scope')}</p></div>
        <div class="ck-controls">${vue === 'amine' ? select('party', t('tx.party'), parties) : ''}
          ${select('category', t('tx.category'), [['company', t('tx.companyTag')], ['personal', t('tx.personalTag')]])}
          ${select('kind', t('tx.kind'), W.NATURES.map(k => [k, t('kind.' + k)]))}
          ${select('state', t('tx.status'), W.ETATS.map(k => [k, t('state.' + k)]))}</div></div>
      <p class="ck-count" id="ck-count-${vue}" role="status">${r.compte}</p>
      <div id="ck-res-${vue}">${r.html}</div>
    </section>`;
  }

  // ---- Panels --------------------------------------------------------------------
  function titreVue(vue) {
    return vue === 'amine' ? t('ck.overview') : NOMS[vue];
  }

  /** Inner cockpit (re-rendered alone on language change). */
  function rendreCockpit(vue) {
    const D = W.DATA || {};
    if (vue !== 'amine' && !D[vue + '2026']) return `<h1 class="ck-title">${titreVue(vue)}</h1><p class="ck-empty">${t('ck.empty')}</p>`;
    const ops = journal();
    return `<h1 class="ck-title">${titreVue(vue)}</h1>`
      + (vue === 'amine' ? heroAmine() : heroContrepartie(vue))
      + cartes(vue, ops)
      + grandLivre(vue, ops);
  }

  /** Full panel: cockpit + the detailed reconciliation, rendered in the same language. */
  function rendrePanneau(vue, ancien) {
    return `<div class="ck-view" id="ck-${vue}">${rendreCockpit(vue)}</div>`
      + `<details class="ck-legacy" data-ck-details="legacy:${vue}"${CK.detailsOuverts['legacy:' + vue] ? ' open' : ''}>`
      + `<summary><span data-i18n="ck.legacy">${t('ck.legacy')}</span></summary>`
      + `<div class="ck-legacy-body" id="legacy-${vue}" lang="${W.I18N.langue}">${ancien}</div></details>`;
  }

  /** Re-render a detailed reconciliation in the new language, keeping what was open:
   *  collapsible sections (by position) and the paid / invoiced / accrued table choice. */
  function relocaliserDetail(vue) {
    const doc = W.document;
    const corps = doc.getElementById('legacy-' + vue);
    if (!corps || typeof W.renderAncien !== 'function') return;
    const ouverts = Array.from(corps.querySelectorAll('.section-body')).map(b => b.classList.contains('open'));
    const reco = ['paid', 'invoiced', 'accrued'].find(v => { const x = corps.querySelector('#reco-table-' + v); return x && x.style.display !== 'none'; });
    corps.innerHTML = W.renderAncien(vue);
    corps.setAttribute('lang', W.I18N.langue);
    Array.from(corps.querySelectorAll('.section-body')).forEach((b, i) => {
      if (ouverts[i] === undefined) return;
      b.classList.toggle('open', ouverts[i]);
      const titre = b.previousElementSibling;
      if (titre && titre.classList.contains('section-toggle')) titre.classList.toggle('open', ouverts[i]);
    });
    if (reco && typeof W.switchRecoView === 'function') W.switchRecoView(reco);
  }

  // ---- Radar header ------------------------------------------------------------------
  function rendreRadar() {
    const s = W._radarState || {};
    const src = s.sources || null;
    const etatSource = (k, nom) => {
      const x = src && src[k];
      if (!x) return ligne(nom, t('rd.loading'));
      const v = x.ok ? t('rd.live', { src: x.provenance || 'live' }) : x.raison === 'timeout' ? t('rd.timeout') : t('rd.down');
      return ligne(nom, esc(v), '', x.ok ? 'ck-ok' : 'ck-warn');
    };
    const cote = (cle, titre, obs, ref, refNom, montant, devise) => {
      const ecart = obs && ref ? (obs - ref) / ref : null;
      const live = cle === 'buy' ? !!s.buyData && !s.buyPriceUserSet : !!s.sellData && !s.sellPriceUserSet;
      return `<div class="ck-radar-side"><p class="ck-eyebrow">${titre}</p>
        <p class="ck-amount ck-amount-s">${obs ? W.I18N.nombre(obs, 4) : '—'}</p>
        <p class="ck-sub">${t('rd.spread')} · ${ecart == null ? '—' : (ecart > 0 ? '+' : '') + W.I18N.pourcent(ecart, 2)}</p>
        <dl>${ligne(t('rd.observed'), obs ? W.I18N.nombre(obs, 4) : '—', live ? '' : t('rd.manual'))}${ligne(refNom, ref ? W.I18N.nombre(ref, 4) : '—')}${ligne(t('rd.amount'), W.I18N.nombre(montant) + ' ' + devise)}</dl></div>`;
    };
    if (!W.PRIV) return `<h1 class="ck-title">${t('rd.title')}</h1><p class="ck-empty">${t('rd.reserved')}</p>`;
    // RADAR_CFG is a global lexical binding of render-radar.js (amounts used for the Binance query).
    const cfg = typeof RADAR_CFG !== 'undefined' ? { buy: RADAR_CFG.BUY.transAmount, sell: RADAR_CFG.SELL.transAmount } : { buy: 10000, sell: 5000 };
    const maj = s.lastLoadAt ? t('rd.updated', { time: W.I18N.heure(new Date(s.lastLoadAt)) }) : t('rd.notYet');
    return `<h1 class="ck-title">${t('rd.title')}</h1>
      <section class="ck-hero ck-hero-radar">
        ${cote('buy', t('rd.buy'), s.buyPrice, s.peg || 3.6725, t('rd.peg'), cfg.buy, 'AED')}
        ${cote('sell', t('rd.sell'), s.sellPrice, s.usdMad, t('rd.usdMad'), cfg.sell, 'MAD')}
      </section>
      <div class="ck-after"><section class="ck-card ck-activity"><h2>${t('rd.sources')}</h2><p class="ck-meta">${maj}</p>
        <dl>${etatSource('aed', 'AED · P2P')}${etatSource('mad', 'MAD · P2P')}${etatSource('fx', 'USD/MAD')}</dl></section>
        <section class="ck-card ck-next"><h2>${t('ck.next')}</h2><p>${t('rd.note')}</p></section></div>`;
  }

  function rendrePanneauRadar(ancien) {
    return `<div class="ck-view" id="ck-radar">${rendreRadar()}</div>`
      + `<div class="ck-legacy-body ck-legacy-open" id="legacy-radar" lang="${W.I18N.langue}">${ancien}</div>`;
  }

  /** Refresh the Radar header only (called after each Radar load and on language change). */
  function majRadar() {
    const el = W.document && W.document.getElementById && W.document.getElementById('ck-radar');
    if (el && typeof el.innerHTML === 'string') el.innerHTML = rendreRadar();
  }

  /** Re-render the ledger results only: controls (and their focus) stay in place. */
  function majResultats(vue) {
    const doc = W.document;
    const res = doc.getElementById('ck-res-' + vue);
    const cpt = doc.getElementById('ck-count-' + vue);
    if (!res) return;
    const r = resultats(vue, journal());
    res.innerHTML = r.html;
    if (cpt) cpt.textContent = r.compte;
  }

  // ---- Events (delegated once) ----------------------------------------------------
  function installer() {
    const doc = W.document;
    if (!doc || !doc.addEventListener || CK.installe) return;
    CK.installe = true;
    doc.addEventListener('change', e => {
      const el = e.target;
      if (!el || !el.getAttribute) return;
      const nom = el.getAttribute('data-ck-filtre');
      if (nom) {
        const vue = el.getAttribute('data-ck-vue');
        filtresDe(vue)[nom] = el.value;
        majResultats(vue);
      }
    });
    // Typed prices and reference rates change the Radar header too.
    ['radarUpdateBuy', 'radarUpdateSell', 'radarUpdateUsdMad'].forEach(nom => {
      const f = W[nom];
      if (typeof f !== 'function' || f.__ck) return;
      const g = function () { const r = f.apply(this, arguments); majRadar(); return r; };
      g.__ck = true;
      W[nom] = g;
    });
    // `toggle` does not bubble: listen in the capture phase.
    doc.addEventListener('toggle', e => {
      const el = e.target;
      if (!el || !el.getAttribute) return;
      const op = el.getAttribute('data-ck-op');
      if (op) { const s = ouvertsDe(el.getAttribute('data-ck-vue')); if (el.open) s.add(op); else s.delete(op); return; }
      const cle = el.getAttribute('data-ck-details');
      if (cle) CK.detailsOuverts[cle] = el.open;
    }, true);
  }

  /** Language change: cockpits, Radar header and legacy summaries; legacy bodies are untouched. */
  function relocaliser() {
    const doc = W.document;
    if (!doc || !doc.getElementById) return;
    ['amine', 'augustin', 'benoit', 'bob'].forEach(vue => {
      const el = doc.getElementById('ck-' + vue);
      if (el) el.innerHTML = rendreCockpit(vue);
      const leg = doc.querySelector && doc.querySelector(`details[data-ck-details="legacy:${vue}"] > summary`);
      if (leg) leg.innerHTML = `<span data-i18n="ck.legacy">${t('ck.legacy')}</span>`;
      relocaliserDetail(vue);
    });
    majRadar();
    // Tools: FX P2P and My gains re-render at once (year filters are global state); the Radar
    // re-renders from its current state, without a new fetch (radarRelocaliser).
    ['fxp2p', 'gains', 'radar'].forEach(id => {
      const corps = doc.getElementById('legacy-' + id);
      if (!corps || typeof W.renderAncien !== 'function') return;
      if (id === 'radar' && typeof W.radarRelocaliser === 'function') W.radarRelocaliser();
      else corps.innerHTML = W.renderAncien(id);
      corps.setAttribute('lang', W.I18N.langue);
    });
  }

  Object.assign(W, {
    rendreCockpit, rendrePanneauCockpit: rendrePanneau, rendrePanneauRadar, rendreCockpitRadar: rendreRadar,
    majCockpitRadar: majRadar, ckRelocaliser: relocaliser, ckInstaller: installer, ckPositions: positions, ckLecteur: lecteur,
  });
})(typeof window !== 'undefined' ? window : this);
