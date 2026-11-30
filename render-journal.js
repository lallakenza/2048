// ============================================================================
// render-journal.js — the transaction ledger (grouped by month, expandable).
//
// WHAT. Every invoice, collection, transfer and adjustment already present in DATA
// becomes one normalised operation, with its status, its business date, its native
// amount and the three values the redesign shows: company EUR, personal EUR and
// personal DH. Nothing here creates a figure: the rules are the ones of
// render-helpers.js (Augustin: personal = company × 0.95, DH = company × tauxMaroc;
// Benoit and Bob: net DH = round(HT × applied rate) − round(… × retention)), applied
// to one operation at a time. Balances still come from computeAugustinPosition,
// computeBenoitSolde and computeBobSolde, never from this ledger.
//
// STATUS = the rule of the balance. An RTL invoice is "collected" when its line is
// `statut: 'ok'` (rtlPaidHT), a council when `statut: 'ok'` (azcsRecuPaid,
// netPaid26), a Bridgevale line when it has no `reglement` or a paid one
// (bridgevaleEUR). A pending settlement keeps its expected date and stays out of
// every confirmed total.
//
// DIRECTION ("Incoming" / "Outgoing") follows the viewer and exists only when the
// viewer's side pays or receives: a council paid by the client to AZCS is confirmed
// but is not a movement on Amine's accounts.
//
// SCOPE. The open year (2026). 2025 is closed and enters as the carried-forward
// balance; its detailed tables remain in the detailed reconciliation.
//
// UMD: classic script in the browser (globals) and CommonJS for Node tests.
// ============================================================================
(function (racine, fabrique) {
  const api = fabrique();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (racine && typeof racine === 'object' && racine.document) Object.assign(racine, api);
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  const DOSSIERS = ['augustin', 'benoit', 'bob'];
  const COLONNES = ['company', 'personalEUR', 'personalMAD'];
  const NATURES = ['invoice', 'receipt', 'transfer', 'adjustment'];
  const ETATS = ['issued', 'confirmed', 'pending'];

  /** `31/12/2025` or `2025-12-31` → `2025-12-31`; anything else → null. */
  function iso(v) {
    if (typeof v !== 'string') return null;
    const s = v.trim();
    let m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
    const out = m ? `${m[3]}-${m[2]}-${m[1]}` : (/^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null);
    if (!out) return null;
    // A well-formed but impossible date (25/13/2031) is treated as undocumented, never displayed.
    const [y, mo, d] = out.split('-').map(Number);
    const dt = new Date(Date.UTC(y, mo - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d ? out : null;
  }

  const payeLigne = x => x && x.statut === 'ok';
  const dateReglement = x => iso(x && x.reglement && x.reglement.paymentDate) || iso(x && x.datePaiement);
  const datePrevue = x => iso(x && x.reglement && x.reglement.scheduledDate) || iso(x && x.dateDue);

  /** Evidence quality, never the raw proof text (it can carry bank references). */
  function preuve(x) {
    const r = x && x.reglement;
    if (!r || !r.paymentEvidenceStatus) return null;
    const src = typeof r.preuve === 'string' && /^[a-z]+:/i.test(r.preuve) ? r.preuve.split(':')[0].toLowerCase() : null;
    return { statut: r.paymentEvidenceStatus, source: src };
  }

  /** The single applied rate documented for a dossier, or null when several (or none) exist. */
  function tauxUnique(councils) {
    const t = new Set((councils || []).map(c => c.tauxApplique).filter(x => typeof x === 'number' && x > 0));
    return t.size === 1 ? [...t][0] : null;
  }

  // ---- Valuation (three columns) ------------------------------------------------
  function valeursAugustin(montant, origine, regle) {
    const T = regle.taux, F = regle.facteur;
    if (!T || !F) return { company: origine === 'company' ? montant : null, personalEUR: origine === 'personalEUR' ? montant : null,
      personalMAD: origine === 'personalMAD' ? montant : null };
    const company = origine === 'company' ? montant : origine === 'personalEUR' ? montant / F : montant / T;
    return {
      company,
      personalEUR: origine === 'personalEUR' ? montant : company * F,
      personalMAD: origine === 'personalMAD' ? montant : company * T,
    };
  }

  /** Council (Benoit, Bob): HT in EUR, applied rate and retention of the person → net DH. */
  function valeursConseil(ht, taux, retenue) {
    if (!(taux > 0)) return { valeurs: { company: ht, personalEUR: null, personalMAD: null }, calcul: { regle: 'councilNoRate' } };
    const dh = Math.round(ht * taux);
    const ret = Math.round(dh * retenue);
    const net = dh - ret;
    return { valeurs: { company: ht, personalEUR: net / taux, personalMAD: net }, calcul: { regle: 'council', taux, retenue, dh, ret, net } };
  }

  /** DH transfer to Benoit or Bob: equivalents only when one applied rate documents the dossier. */
  function valeursVirementConseil(dh, tauxDossier, retenue) {
    if (!(tauxDossier > 0)) return { valeurs: { company: null, personalEUR: null, personalMAD: dh }, calcul: { regle: 'transferNoRate' } };
    return {
      valeurs: { company: dh / (tauxDossier * (1 - retenue)), personalEUR: dh / tauxDossier, personalMAD: dh },
      calcul: { regle: 'transfer', taux: tauxDossier, retenue, indicatif: true },
    };
  }

  // ---- Builder --------------------------------------------------------------------
  /**
   * @param {object} DATA  decrypted blob (full, Benoit-only or Bob-only), PRIV overlay applied or not
   * @param {object} [opts] { facteurPerso } — Augustin's personal factor (default: helpers' PERSO_FACTOR)
   * @returns {object[]} operations
   */
  function construireJournal(DATA, opts) {
    const o = opts || {};
    const ops = [];
    const az = DATA && DATA.augustin2026;
    const b26 = DATA && DATA.benoit2026;
    const bob = DATA && DATA.bob2026;
    const facteur = o.facteurPerso || 0.95;

    const ajouter = (op) => {
      op.categorie = op.origine === 'company' ? 'company' : 'personal';
      op.devise = op.origine === 'personalMAD' ? 'MAD' : 'EUR';
      op.sens = op.sens || {};
      ops.push(op);
    };

    // --- Augustin ---
    if (az) {
      const regleA = { taux: az.tauxMaroc, facteur };
      const calculA = { regle: 'augustin', taux: az.tauxMaroc, facteur };
      const augustin = (id, op) => ajouter(Object.assign({ id: 'augustin:' + id, dossier: 'augustin',
        valeurs: valeursAugustin(op.montant, op.origine, regleA), calcul: calculA }, op));

      (az.rtl || []).forEach((r, i) => {
        const facturee = r.ref && r.ref !== '—';
        augustin('rtl:' + i + ':facture', {
          ref: facturee ? r.ref : null, libelle: facturee ? 'op.rtlInvoice' : 'op.rtlToInvoice', periode: r.periode || null,
          nature: 'invoice', etat: facturee ? 'issued' : 'pending', date: iso(r.dateFacture),
          montant: r.montant, origine: 'company', lien: 'rtl:' + i,
        });
        const paye = payeLigne(r);
        // rtlPaidHT counts every line with statut 'ok', invoiced or not: so does the ledger.
        if (!facturee && !paye) return;
        augustin('rtl:' + i + ':reglement', {
          ref: facturee ? r.ref : null, libelle: 'op.rtlReceipt', periode: r.periode || null, nature: 'receipt',
          etat: paye ? 'confirmed' : 'pending', date: paye ? dateReglement(r) : datePrevue(r),
          montant: r.montant, origine: 'company', sens: { amine: 1, augustin: 0 }, lien: 'rtl:' + i, preuve: paye ? preuve(r) : null,
        });
      });

      // Councils of Benoit collected by AZCS: they reduce what Amine owes Augustin (azcsRecuPaid).
      if (b26) (b26.councils || []).forEach((c, i) => {
        const paye = payeLigne(c);
        augustin('azcs:' + i, {
          ref: c.ref || null, libelle: 'op.azcsCollected', periode: c.mois || null, nature: 'receipt',
          etat: paye ? 'confirmed' : 'pending', date: paye ? dateReglement(c) : datePrevue(c),
          montant: c.htEUR, origine: 'company', sens: { amine: 0, augustin: 0 }, lien: 'council:benoit:' + (c.ref || i), preuve: paye ? preuve(c) : null,
          // Same event as the Benoit council settlement: shown once in Amine's consolidated view.
          miroir: 'benoit:council:' + i + ':reglement',
        });
      });

      (az.virementsBridgevale || []).forEach((v, i) => {
        const avecFacture = !!v.reglement;
        const paye = !v.reglement || v.reglement.status === 'paid';
        if (avecFacture) augustin('bv:' + i + ':facture', {
          ref: v.ref || null, libelle: 'op.bvInvoice', nature: 'invoice', etat: 'issued', date: iso(v.date),
          montant: v.eur, origine: 'company', lien: 'bv:' + i, note: v.motif || null,
        });
        augustin('bv:' + i + ':reglement', {
          ref: v.ref || null, libelle: 'op.bvPayment', nature: 'transfer', etat: paye ? 'confirmed' : 'pending',
          date: paye ? (v.reglement ? dateReglement(v) : iso(v.date)) : datePrevue(v),
          montant: v.eur,
          origine: 'company', sens: { amine: -1, augustin: 1 }, lien: avecFacture ? 'bv:' + i : null,
          preuve: paye ? preuve(v) : null, note: avecFacture ? null : (v.motif || null),
        });
      });

      (az.virementsMaroc || []).forEach((v, i) => augustin('maroc:' + i, {
        ref: v.ref || null, libelle: 'op.madTransfer', nature: 'transfer', etat: 'confirmed', date: iso(v.date),
        montant: v.dh, origine: 'personalMAD', sens: { amine: -1, augustin: 1 }, lien: null, note: v.motif || null,
      }));

      (az.divers || []).forEach((x, i) => {
        const versAugustin = x.montant > 0;
        augustin('divers:' + i, {
          ref: null, libelle: 'op.adjustment', nature: 'adjustment', etat: 'confirmed', date: iso(x.date),
          montant: Math.abs(x.montant), origine: x.proOrigin ? 'company' : 'personalEUR',
          sens: versAugustin ? { amine: -1, augustin: 1 } : { amine: 1, augustin: -1 }, lien: null, note: x.label || null,
        });
      });
    }

    // Transfers seen "in progress" on the real-time statement: displayed, outside every total.
    if (az) (az.virementsEnCours || []).forEach((v, i) => {
      const imp = String(v.imputation || '').trim().toLowerCase();
      // virementsEnCours lives in augustin2026: without a recognised imputation it stays there.
      const dossier = DOSSIERS.includes(imp) ? imp : 'augustin';
      if (dossier !== 'augustin' && !(DATA && DATA[dossier + '2026'])) return;
      const base = { id: dossier + ':encours:' + i, dossier, ref: v.ref || null, libelle: 'op.inProgress', nature: 'transfer',
        etat: 'pending', date: iso(v.date), montant: v.dh, origine: 'personalMAD', sens: { amine: -1, [dossier]: 1 }, lien: null, note: v.note || null };
      if (dossier === 'augustin') ajouter(Object.assign(base, { valeurs: valeursAugustin(v.dh, 'personalMAD', { taux: az.tauxMaroc, facteur }),
        calcul: { regle: 'augustin', taux: az.tauxMaroc, facteur } }));
      else {
        const d = DATA[dossier + '2026'];
        const ret = dossier === 'bob' ? (d.commissionAmineRate || 0) : (d.commissionRate || 0);
        const v2 = valeursVirementConseil(v.dh, tauxUnique(d.councils), ret);
        ajouter(Object.assign(base, v2));
      }
    });

    // --- Benoit and Bob: same pattern, their own retention ---
    const conseil = (dossier, d, retenue, opts2) => {
      const tauxDossier = tauxUnique(d.councils);
      (d.councils || []).forEach((c, i) => {
        const lien = 'council:' + dossier + ':' + (c.ref || i);
        const v = valeursConseil(c.htEUR, c.tauxApplique, retenue);
        const extra = opts2.mgmt != null ? { mgmt: opts2.mgmt } : {};
        ajouter({ id: dossier + ':council:' + i + ':facture', dossier, ref: c.ref || null, libelle: opts2.facture, periode: c.mois || null,
          nature: 'invoice', etat: c.statut === 'ok' || c.statut === 'w' ? 'issued' : 'pending', date: iso(c.dateFacture), montant: c.htEUR, origine: 'company', lien,
          valeurs: v.valeurs, calcul: Object.assign({}, v.calcul, extra) });
        const paye = payeLigne(c);
        ajouter({ id: dossier + ':council:' + i + ':reglement', dossier, ref: c.ref || null, libelle: opts2.reglement, periode: c.mois || null,
          nature: 'receipt', etat: paye ? 'confirmed' : 'pending', date: paye ? dateReglement(c) : datePrevue(c),
          montant: c.htEUR, origine: 'company', sens: { amine: opts2.sensAmine, [dossier]: 0 }, lien,
          preuve: paye ? preuve(c) : null, valeurs: v.valeurs, calcul: Object.assign({}, v.calcul, extra) });
      });
      (d.virements || []).forEach((x, i) => {
        const v = valeursVirementConseil(x.dh, tauxDossier, retenue);
        ajouter({ id: dossier + ':virement:' + i, dossier, ref: x.ref || null, libelle: opts2.virement, libelleAmine: opts2.virementAmine || null,
          nature: 'transfer', etat: 'confirmed',
          date: iso(x.date), montant: x.dh, origine: 'personalMAD', sens: { amine: -1, [dossier]: 1 }, lien: null,
          note: x.motif || null, valeurs: v.valeurs, calcul: v.calcul });
      });
    };
    if (b26) conseil('benoit', b26, b26.commissionRate || 0,
      { facture: 'op.councilInvoice', reglement: 'op.councilPaid', virement: 'op.transfer', sensAmine: 0 });
    if (bob) conseil('bob', bob, bob.commissionAmineRate || 0,
      { facture: 'op.bobInvoice', reglement: 'op.bobPaid', virement: 'op.dispatch', virementAmine: 'op.dispatchAmine', sensAmine: 1,
        mgmt: bob.commissionAugustinRate || 0 });

    return ops;
  }

  // ---- Views ------------------------------------------------------------------------
  /** Operations a viewer may see: Amine sees every dossier, a counterparty only its own. */
  /** In the consolidated view (Amine, all counterparties) a mirrored event is listed once;
   *  it reappears in its own dossier (Augustin tab, or Amine filtering on Augustin). */
  function visibles(ops, vue, partie) {
    if (vue !== 'amine') return ops.filter(op => op.dossier === vue);
    return partie && partie !== 'all' ? ops : ops.filter(op => !op.miroir);
  }
  const sensPour = (op, vue) => (op.sens && op.sens[vue]) || 0;

  function filtrer(ops, f) {
    const x = f || {};
    return ops.filter(op =>
      (!x.party || x.party === 'all' || op.dossier === x.party) &&
      (!x.category || x.category === 'all' || op.categorie === x.category) &&
      (!x.kind || x.kind === 'all' || op.nature === x.kind) &&
      (!x.state || x.state === 'all' || op.etat === x.state));
  }

  /** Month groups, newest first; operations without a business date go last. */
  function grouperParMois(ops) {
    const tri = ops.slice().sort((a, b) =>
      (b.date || '').localeCompare(a.date || '') || String(b.ref || '').localeCompare(String(a.ref || '')) || a.id.localeCompare(b.id));
    const groupes = new Map();
    for (const op of tri) {
      const cle = op.date ? op.date.slice(0, 7) : 'sans-date';
      if (!groupes.has(cle)) groupes.set(cle, []);
      groupes.get(cle).push(op);
    }
    const sansDate = groupes.get('sans-date');
    if (sansDate) { groupes.delete('sans-date'); groupes.set('sans-date', sansDate); }
    return groupes;
  }

  /** Net of confirmed movements on the viewer's side, per native currency (never the equivalents). */
  function totauxConfirmes(ops, vue) {
    const t = new Map();
    let horsCompte = 0;
    for (const op of ops) {
      if (op.etat !== 'confirmed') continue;
      const s = sensPour(op, vue);
      if (!s) { horsCompte++; continue; }
      t.set(op.devise, Math.round(((t.get(op.devise) || 0) + s * op.montant) * 100) / 100);
    }
    return { devises: [...t].sort(([a], [b]) => a.localeCompare(b)), horsCompte };
  }

  /** Last confirmed movement on the viewer's side; next pending one (earliest expected date first). */
  function dernierConfirme(ops, vue) {
    return ops.filter(op => op.etat === 'confirmed' && sensPour(op, vue) && op.date)
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))[0] || null;
  }
  function prochainAttendu(ops) {
    const p = ops.filter(op => op.etat === 'pending');
    return p.sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999') || a.id.localeCompare(b.id))[0] || null;
  }

  return { construireJournal, visibles, filtrer, grouperParMois, totauxConfirmes, dernierConfirme, prochainAttendu,
    sensPour, tauxUnique, valeursConseil, valeursVirementConseil, valeursAugustin, isoJournal: iso,
    DOSSIERS, COLONNES, NATURES, ETATS };
});
