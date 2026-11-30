// ============================================================
// RENDER-AUGUSTIN.JS — Rendering for Augustin (Augustin) reconciliation
//
// 2025: Clôture (month-by-month: RTL, B+Y+M, Maroc, Divers)
// 2026: En cours — Reco table with signed additive display
//
// RECO TABLE STRUCTURE (2026):
//   ① Position Entreprise = RTL paid − Majalis AZCS + Report 2025
//   ② Position Net = Pos.Ent. + Virements Maroc + Divers (all signed)
//
// SIGN DISPLAY: All values signed additively (sum = total)
//   RTL: positive (+26 350, money in)
//   Majalis: negative (−30 625, money out)
//   Virements Maroc: negative (money sent to Augustin)
//   Divers: negated for display (data positive = cost → display negative)
//
// PILL BADGES: pill(val, type)
//   'pro' = indigo (invoiced amounts), 'eur' = emerald (perso EUR),
//   'mad' = amber (native MAD amounts)
//
// TAUX 2026: tauxMaroc = 10.26, PERSO_FACTOR = 0.95
// ============================================================

// Déplie/replie les lignes de détail nominatif des flux Augustin (on behalf)
// dans la reco table. Scopé par ${id} de vue (paid/invoiced/accrued) pour
// éviter les collisions entre les 3 tables pré-rendues.
window.toggleDiversDetail = function (id, el) {
  var rows = document.querySelectorAll('.divers-detail-' + id);
  if (!rows.length) return;
  var show = rows[0].style.display === 'none';
  rows.forEach(function (r) { r.style.display = show ? '' : 'none'; });
  if (el) el.textContent = (show ? '▾' : '▸') + el.textContent.slice(1);
};

// ---- AUGUSTIN 2025 ----
function renderAugustinAll() {
  let html = yearToggle3('Az', 0);
  html += `<h2 style="font-size:1.05rem;margin-bottom:18px">Augustin — Vue combinée 2025 / 2026</h2>`;
  // Render 2026 first (current), then 2025
  html += `<div style="margin-bottom:30px;padding-bottom:20px;border-bottom:2px solid var(--border)">`;
  html += renderAugustin2026(true);
  html += `</div>`;
  html += renderAugustin2025(true);
  return html;
}

function renderAugustin2025(embedded) {
  const d = DATA.augustin2025;
  const mois = d.mois;

  // Computed values
  const totalActuals = sum(mois, 'actuals');
  const totalBYM = sum(mois, 'bym');
  const totalMaroc = sum(mois, 'maroc');
  const totalDivers = sum(mois, 'divers');
  const totalDepenses = totalBYM + totalMaroc + totalDivers;

  // Balance = Fév-Déc only (exclude January)
  const moisFevDec = mois.slice(1);
  const actualsFevDec = sum(moisFevDec, 'actuals');
  const depFevDec = sum(moisFevDec, m => m.bym + m.maroc + m.divers);
  const soldeExcel = actualsFevDec - depFevDec;
  const soldeCorrige = soldeExcel; // Same since Maroc matches

  // Ycarré total
  const totalYcarré = sum(d.ycarre, 'montant');
  // Councils total
  const totalCouncils = sum(d.councils, 'ebsHT');
  // Baraka total
  const totalBaraka = sum(d.baraka, 'montant');
  // Maroc total (from virements)
  const totalMarocExcel = sum(d.virementsMaroc, 'excelEUR');
  const totalMarocDH = sum(d.virementsMaroc, 'totalDH');
  const totalMarocReel = totalMarocDH / d.tauxMaroc;
  // Divers total
  const totalDiversCalc = sum(d.divers, x => x.montant);
  // RTL total
  const totalRTL = sum(d.rtl, 'montant');
  const totalRecuRTL = sum(d.rtl, 'recu');

  let html = embedded ? '' : yearToggle3('Az', 2025);

  // Title
  html += `<h2 style="font-size:1.05rem;margin-bottom:6px">${d.title}</h2>`;
  html += `<p style="color:var(--muted);font-size:.8rem;margin-bottom:18px">${d.subtitle}</p>`;

  // Hero card
  const solde25Color = soldeCorrige < 0 ? 'red' : 'green';
  const solde25Msg = soldeCorrige < 0 ? 'Augustin doit à Amine' : 'Amine doit à Augustin';
  html += `<div class="hero-card" style="border-color:var(--${solde25Color})">
    <div class="hero-label">Clôture 2025</div>
    <div class="hero-value ${solde25Color}">${fmtSigned(soldeCorrige)}</div>
    <div class="hero-who" style="color:var(--${solde25Color})">${solde25Msg}</div>
    <div class="hero-detail">Réconciliation 100% complète · 0€ sans preuve</div>
  </div>`;
  html += `<div class="summary-row">
    <div class="summary-item"><div class="sl">Actuals Jan–Déc</div><div class="sv" style="color:var(--accent)">${fmtPlain(totalActuals)} €</div></div>
    <div class="summary-item"><div class="sl">Total dépenses</div><div class="sv" style="color:var(--yellow)">${fmtPlain(totalDepenses)} €</div></div>
    <div class="summary-item"><div class="sl">RTL 2025</div><div class="sv" style="color:var(--green)">${fmtPlain(totalRTL)} €</div><div class="sd">${d.rtl.length} factures payées</div></div>
  </div>`;

  // Synthèse 5 catégories
  const categories = [
    { nom: "1. Ycarré (Oum Yakout)", excel: totalYcarré, verifie: totalYcarré, statut: `✓ ${d.ycarre.length}/${d.ycarre.length} match` },
    { nom: "2. Councils HT (Benoit)", excel: totalCouncils, verifie: totalCouncils, statut: `✓ ${d.councils.length}/${d.councils.length} corrigé` },
    { nom: "3. Baraka (→ Augustin EUR)", excel: totalBaraka, verifie: totalBaraka, statut: `✓ ${d.baraka.length}/${d.baraka.length} match` },
    { nom: "4. Virements Maroc (→ Augustin DH)", excel: totalMarocExcel, verifie: totalMarocReel, statut: `✓ ${d.virementsMaroc.length}/${d.virementsMaroc.length} match` },
    { nom: "5. Autre (Divers)", excel: totalDiversCalc, verifie: totalDiversCalc, statut: `✓ ${d.divers.length}/${d.divers.length} EBS` },
  ];

  const totalExcelCat = categories.reduce((s, c) => s + c.excel, 0);
  const totalVerifieCat = categories.reduce((s, c) => s + c.verifie, 0);

  let synthHtml = `<table>
    <thead><tr><th>Catégorie</th><th style="text-align:right">Excel v2 (€)</th><th style="text-align:right">Vérifié EBS/Banque (€)</th><th style="text-align:right">Écart (€)</th><th>Statut</th></tr></thead><tbody>`;

  categories.forEach(c => {
    const ecart = c.excel - c.verifie;
    const ecartColor = ecart === 0 ? 'var(--green)' : 'var(--yellow)';
    synthHtml += `<tr><td><strong>${c.nom}</strong></td><td class="a">${fmtPlain(c.excel)}</td><td class="a">${fmtPlain(c.verifie)}</td><td class="a" style="color:${ecartColor}">${ecart === 0 ? '0' : fmtSigned(ecart, '')}</td><td>${badge('ok', c.statut)}</td></tr>`;
  });

  const ecartTotal = totalExcelCat - totalVerifieCat;
  synthHtml += `<tr class="tr"><td><strong>Total dépenses</strong></td><td class="a"><strong>${fmtPlain(totalExcelCat)}</strong></td><td class="a"><strong>${fmtPlain(totalVerifieCat)}</strong></td><td class="a" style="color:var(--yellow)"><strong>${fmtSigned(ecartTotal, '')}</strong></td><td></td></tr>`;
  synthHtml += `</tbody></table>`;

  // Note synthèse
  synthHtml += `<div class="n">
    <strong>Résultat (Excel v2) :</strong> Augustin a largement corrigé son fichier. <strong>Les 5 catégories sont désormais 100% vérifiées par EBS/Banque.</strong> Ycarré, Councils, Baraka matchent à 100%. Le Maroc Fév-Déc matche parfaitement (${fmtPlain(totalMarocExcel)}€ Excel = ${fmtPlain(totalMarocReel)}€ réel). Les Divers (${d.divers.length} opérations, ${fmtPlain(d.diversVerifie)}€ en valeur absolue) sont intégralement confirmés par EBS.<br><br>
    Solde Excel = Solde corrigé : <strong>${fmtSigned(soldeExcel)}</strong> (Augustin te doit).<br>
    <strong style="color:var(--green)">0€ sans preuve — Réconciliation complète.</strong>
  </div>`;

  html += collapsible('Synthèse des 5 catégories (Excel v2)', synthHtml);

  // Mois par mois
  let moisHtml = `<table>
    <thead><tr><th>Mois</th><th data-sort="num" style="text-align:right">Actuals (€)</th><th data-sort="num" style="text-align:right">B+Y+M (€)</th><th data-sort="num" style="text-align:right">Maroc (€)</th><th data-sort="num" style="text-align:right">Divers (€)</th><th data-sort="num" style="text-align:right">Total dép. (€)</th><th data-sort="num" style="text-align:right">Solde mois (€)</th><th>Commentaire</th></tr></thead><tbody>`;

  let totalSoldeMois = 0;
  mois.forEach(m => {
    const dep = m.bym + m.maroc + m.divers;
    const solde = m.actuals - dep;
    totalSoldeMois += solde;
    const soldeColor = colorForSolde(solde);
    const bymStyle = m.bymHighlight ? ' style="color:var(--yellow)"' : '';
    const marocStyle = m.marocCorrige ? ' style="color:var(--green)"' : '';
    const diversStyle = m.diversVerifie ? ' style="color:var(--green)"' : '';

    moisHtml += `<tr><td><strong>${m.nom}</strong></td>
      <td class="a">${fmtPlain(m.actuals)}</td>
      <td class="a"${bymStyle}>${m.bym === 0 ? '—' : fmtPlain(m.bym)}</td>
      <td class="a"${marocStyle}>${m.maroc === 0 ? '—' : fmtPlain(m.maroc)}</td>
      <td class="a"${diversStyle}>${m.divers === 0 ? '—' : (m.divers < 0 ? '−' + fmtPlain(Math.abs(m.divers)) : fmtPlain(m.divers))}</td>
      <td class="a">${fmtPlain(dep)}</td>
      <td class="a" style="color:${soldeColor}">${fmtSigned(solde, '')}</td>
      <td style="font-size:.7rem;color:var(--muted)">${badge(m.badge, m.badgeText)} ${nickText(m.commentaire)}</td></tr>`;
  });

  moisHtml += `<tr class="tr"><td><strong>Total</strong></td>
    <td class="a"><strong>${fmtPlain(totalActuals)}</strong></td>
    <td class="a"><strong>${fmtPlain(totalBYM)}</strong></td>
    <td class="a"><strong>${fmtPlain(totalMaroc)}</strong></td>
    <td class="a"><strong>${fmtPlain(totalDivers)}</strong></td>
    <td class="a"><strong>${fmtPlain(totalDepenses)}</strong></td>
    <td class="a"><strong>${fmtSigned(totalSoldeMois, '')}</strong></td>
    <td style="font-size:.7rem;color:var(--muted)">Maroc Fév-Déc = Excel (${fmtPlain(totalMarocExcel)}€)</td></tr>`;
  moisHtml += `</tbody></table>`;
  moisHtml += `<div class="n"><strong>Note :</strong> Le solde cumulé (${fmtSigned(totalSoldeMois, '€')}) inclut Janvier (${fmtPlain(mois[0].actuals)}€ d'Actuals sans dépenses). Le solde "Balance" d'Augustin (${fmtSigned(soldeExcel)}) est calculé <strong>sans Janvier</strong> (Fév-Déc uniquement) : ${fmtPlain(actualsFevDec)} − ${fmtPlain(depFevDec)} = ${fmtSigned(soldeExcel)}. Maroc réel = Excel (${fmtPlain(totalMarocExcel)}€) — parfait match.</div>`;

  html += collapsible('Réconciliation mois par mois (Janvier → Décembre 2025)', moisHtml);

  // Insights
  let insightsHtml = '';
  d.insights.forEach(ins => {
    const cls = ins.type === 'pass' ? 'pass' : ins.type === 'warn' ? 'warn' : ins.type === 'fail' ? 'fail' : '';
    insightsHtml += `<div class="insight ${cls}"><div class="t">${nickText(ins.titre)}</div><div class="d">${nickText(ins.desc)}</div></div>`;
  });
  html += collapsible('Insights clés — Fichier v2 vs v1', insightsHtml);

  // Cat 1: Ycarré
  let ycarreHtml = `<table>
    <thead><tr><th>#</th><th data-sort="date">Date EBS</th><th data-sort="num" style="text-align:right">EBS (€)</th><th></th></tr></thead><tbody>`;
  d.ycarre.forEach((y, i) => {
    ycarreHtml += `<tr><td>${i+1}</td><td>${y.date}</td><td class="a">${fmtPlain(y.montant)}</td><td>${badge('ok','✓ EBS')}</td></tr>`;
  });
  ycarreHtml += `<tr class="tr"><td></td><td><strong>Total</strong></td><td class="a"><strong>${fmtPlain(totalYcarré)}</strong></td><td></td></tr></tbody></table>`;
  html += collapsible('1. Ycarré (Oum Yakout) — ' + fmtPlain(totalYcarré) + '€ ✓', ycarreHtml);

  // Cat 2: Councils
  let councilsHtml = `<table>
    <thead><tr><th>#</th><th data-sort="date">Date EBS</th><th data-sort="num" style="text-align:right">Excel HT (€)</th><th data-sort="num" style="text-align:right">EBS HT (€)</th><th data-sort="num" style="text-align:right">Écart</th><th></th></tr></thead><tbody>`;
  d.councils.forEach((m, i) => {
    const ecart = m.excelHT - m.ebsHT;
    councilsHtml += `<tr><td>${i+1}</td><td>${m.date}</td><td class="a">${fmtPlain(m.excelHT)}</td><td class="a">${fmtPlain(m.ebsHT)}</td><td class="a">${ecart}</td><td>${badge('ok', m.note ? '✓ ' + m.note : '✓')}</td></tr>`;
  });
  const totalMajExcel = sum(d.councils, 'excelHT');
  councilsHtml += `<tr class="tr"><td></td><td><strong>Total</strong></td><td class="a"><strong>${fmtPlain(totalMajExcel)}</strong></td><td class="a"><strong>${fmtPlain(totalCouncils)}</strong></td><td class="a" style="color:var(--green)"><strong>0</strong></td><td></td></tr></tbody></table>`;
  html += collapsible('2. Councils HT (Benoit) — ' + fmtPlain(totalCouncils) + '€ ✓ (corrigé v2)', councilsHtml);

  // Cat 3: Baraka
  let barakaHtml = `<table>
    <thead><tr><th>#</th><th data-sort="date">Date EBS</th><th data-sort="num" style="text-align:right">Montant (€)</th><th></th></tr></thead><tbody>`;
  d.baraka.forEach((b, i) => {
    barakaHtml += `<tr><td>${i+1}</td><td>${b.date}</td><td class="a">${fmtPlain(b.montant)}</td><td>${badge('ok','✓ EBS')}</td></tr>`;
  });
  barakaHtml += `<tr class="tr"><td></td><td><strong>Total 2025</strong></td><td class="a"><strong>${fmtPlain(totalBaraka)}</strong></td><td></td></tr></tbody></table>`;
  barakaHtml += `<div class="n ok">${d.baraka.length}/${d.baraka.length} paiements 2025 vérifiés. Les 4 autres résultats EBS sont de 2024, hors périmètre.</div>`;
  html += collapsible('3. Baraka EUR (→ Augustin) — ' + fmtPlain(totalBaraka) + '€ ✓', barakaHtml);

  // Cat 4: Virements Maroc
  let virementsHtml = `<table>
    <thead><tr><th data-sort="date">Mois</th><th data-sort="num" style="text-align:right">Excel v2 (€)</th><th>Virements réels</th><th data-sort="num" style="text-align:right">Total DH</th><th data-sort="num" style="text-align:right">= EUR (÷10)</th><th data-sort="num" style="text-align:right">Écart (€)</th><th></th></tr></thead><tbody>`;
  d.virementsMaroc.forEach(v => {
    const eurEquiv = v.totalDH / d.tauxMaroc;
    const ecart = v.excelEUR - eurEquiv;
    const excelStyle = v.corrige ? ' style="color:var(--green)"' : '';
    virementsHtml += `<tr><td><strong>${v.mois}</strong></td><td class="a"${excelStyle}>${fmtPlain(v.excelEUR)}</td><td style="font-size:.72rem;color:var(--muted)">${v.detail}</td><td class="a">${fmtPlain(v.totalDH)}</td><td class="a">${fmtPlain(eurEquiv)}</td><td class="a" style="color:var(--green)">${ecart}</td><td>${badge('ok', v.corrige ? '✓ corrigé v2' : '✓')}</td></tr>`;
  });
  virementsHtml += `<tr class="tr"><td><strong>Total</strong></td><td class="a"><strong>${fmtPlain(totalMarocExcel)}</strong></td><td></td><td class="a"><strong>${fmtPlain(totalMarocDH)}</strong></td><td class="a"><strong>${fmtPlain(totalMarocReel)}</strong></td><td class="a" style="color:var(--green)"><strong>0</strong></td><td></td></tr></tbody></table>`;
  virementsHtml += `<div class="n ok"><strong>Match parfait</strong> : ${fmtPlain(totalMarocExcel)}€ Excel = ${fmtPlain(totalMarocReel)}€ réel (${fmtPlain(totalMarocDH)} DH). ${d.virementsMaroc.length} mois vérifiés, 0€ d'écart.</div>`;
  html += collapsible('4. Virements Maroc → Augustin (DH) — ' + fmtPlain(totalMarocExcel) + '€ ✓ match parfait', virementsHtml);

  // Cat 5: Divers
  let diversHtml = `<table>
    <thead><tr><th data-sort="date">Mois</th><th data-sort="date">Date EBS</th><th>Libellé</th><th data-sort="num" style="text-align:right">Montant (€)</th><th>Preuve</th></tr></thead><tbody>`;
  d.divers.forEach(dv => {
    const rowStyle = dv.preuve === 'ok' ? ' style="background:var(--green-bg)"' : '';
    const montantStr = dv.montant < 0 ? '−' + fmtPlain(Math.abs(dv.montant)) : fmtPlain(dv.montant);
    diversHtml += `<tr${rowStyle}><td>${dv.mois}</td><td>${dv.date || '—'}</td><td>${nickText(dv.label)}</td><td class="a">${montantStr}</td><td>${badge(dv.preuve, dv.preuveText)}</td></tr>`;
  });
  diversHtml += `<tr class="tr"><td colspan="3"><strong>Total</strong></td><td class="a"><strong>${fmtPlain(totalDiversCalc)}</strong></td><td><strong style="color:var(--green)">✓ 100% vérifié EBS</strong></td></tr></tbody></table>`;
  diversHtml += `<div class="n ok"><strong>100% vérifié EBS</strong> — ${d.divers.length} opérations, ${fmtPlain(d.diversVerifie)}€ en valeur absolue. Vols ✓, iPhone ✓, virements Nov/Déc ✓, prêts ✓. <strong>0€ sans preuve.</strong></div>`;
  html += collapsible('5. Autre (Divers) — ' + fmtPlain(totalDiversCalc) + '€ net · 100% vérifié EBS (' + d.divers.length + ' opérations)', diversHtml);

  // RTL Factures
  let rtlHtml = `<table>
    <thead><tr><th>Facture</th><th data-sort="date">Période</th><th data-sort="num">Jours</th><th data-sort="num" style="text-align:right">Facturé (€)</th><th data-sort="date">Date paiement</th><th data-sort="num" style="text-align:right">Reçu (€)</th><th></th></tr></thead><tbody>`;
  d.rtl.forEach(r => {
    rtlHtml += `<tr><td>${r.ref}</td><td>${r.periode}</td><td>${r.jours}</td><td class="a">${fmtPlain(r.montant)}</td><td>${r.datePaiement}</td><td class="a">${fmtPlain(r.recu)}</td><td>${badge('ok','✓ EBS')}</td></tr>`;
  });
  rtlHtml += `<tr class="tr"><td colspan="3"><strong>Total 2025</strong></td><td class="a"><strong>${fmtPlain(totalRTL)}</strong></td><td></td><td class="a"><strong>${fmtPlain(totalRecuRTL)}</strong></td><td></td></tr></tbody></table>`;
  html += collapsible('Factures RTL 2025 — Revenus (' + fmtPlain(totalRTL) + '€ ✓)', rtlHtml);

  return html;
}

// ---- AUGUSTIN 2026 ----
/**
 * Insight « Factures RTL » DÉRIVÉ de la collection canonique `d.rtl`.
 * Aucun montant n'est écrit ici : tout vient des mêmes lignes que le tableau.
 */
function insightFacturesRTL(d) {
  const rtl = (d && d.rtl) || [];
  if (!rtl.length) return null;
  const payees = rtl.filter(f => f.statut === 'ok');
  const attente = rtl.filter(f => f.statut !== 'ok');
  const somme = (a) => a.reduce((s, f) => s + (f.montant || 0), 0);
  const totalFacture = somme(rtl), totalEncaisse = somme(payees), totalAttente = somme(attente);
  const jours = rtl.reduce((s, f) => s + (f.jours || 0), 0);

  // MÊME source que la cellule de statut du tableau : etatReglement(). C'est ce qui
  // garantit qu'on ne puisse plus lire « Paid 01/04 » ici et « date non prouvée » là.
  const ligne = (f) => {
    const e = etatReglement(f);
    const quand = e.status === 'pending' ? ` — <strong>${e.libelle}</strong>`
      : e.verifiee ? ` — payée le <strong>${e.date}</strong>`
      : ' — <strong>Paid — preuve/date non vérifiée</strong>';
    return `${f.ref} (${f.periode}, ${f.jours}j, ${fmtPlain(f.montant)} € HT)${quand}`;
  };

  return {
    type: attente.length ? 'warn' : 'pass',
    titre: `📄 Factures RTL 2026 : ${payees.length} payée${payees.length > 1 ? 's' : ''}, ${attente.length} en attente`,
    desc: `${rtl.map(ligne).join('. ')}. <strong>Total RTL 2026 = ${fmtPlain(totalFacture)} € HT sur ${jours} jours `
        + `(${fmtPlain(totalEncaisse)} € encaissés + ${fmtPlain(totalAttente)} € en attente`
        + `${attente.length ? ' [' + attente.map(f => f.ref).join(', ') + ']' : ''}). `
        + `Toutes les factures RTL sont HT (TVA 0 % — Bairok LLC est basée aux EAU).</strong>`,
  };
}

/** `2026-09-04` → `04/09/2026`. Laisse passer une date déjà au format FR. */
function fmtDateFr(iso) {
  if (typeof iso !== 'string') return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

function renderAugustin2026(embedded) {
  const d = DATA.augustin2026;

  // =====================================================
  // CALCULS — 3 montants par flux : TTC / HT (Pro) / Perso
  // =====================================================
  const b26 = DATA.benoit2026;
  const tvaAZCS = (b26 && b26.tvaRate) ? b26.tvaRate : 0.21;

  // --- RTL (Bairok, TVA 0%) : TTC = HT = Perso ---
  const totalFacture = sum(d.rtl, 'montant');        // toutes factures
  const paidRTL = d.rtl.filter(r => r.statut === 'ok');
  const amineRecu = sum(paidRTL, 'montant');          // paid only
  const pendingRTL = d.rtl.filter(r => r.statut !== 'ok');
  const totalPending = sum(pendingRTL, 'montant');
  // RTL: TTC = HT = Perso (TVA 0%)
  const rtlPaidHT = amineRecu;
  const rtlPaidTTC = amineRecu;
  const rtlPaidPerso = amineRecu;

  // --- AZCS (Majalis→AZCS via Benoit, 21% TVA belge) : TTC = HT×1.21, Perso = HT ---
  const azcsAll = (b26 && b26.councils) ? b26.councils : [];
  const azcsPaid = azcsAll.filter(c => c.statut === 'ok');
  const azcsInvoiced = azcsAll.filter(c => c.statut === 'ok' || c.statut === 'w');
  const azcsRecuPaid = sum(azcsPaid, 'htEUR');
  const azcsRecuInvoiced = sum(azcsInvoiced, 'htEUR');
  const azcsRecuAll = sum(azcsAll, 'htEUR');
  const azcsPaidTTC = Math.round(azcsRecuPaid * (1 + tvaAZCS));
  const azcsInvoicedTTC = Math.round(azcsRecuInvoiced * (1 + tvaAZCS));
  const azcsAllTTC = Math.round(azcsRecuAll * (1 + tvaAZCS));

  // --- TAUX DE CHANGE PRO → PERSO (commission 5% Amine) ---
  // Règle universelle : Perso = Pro × 0.95 (comme un taux de change fixe)
  // Chaque transaction est postée en TTC / Pro / Perso avec cette règle
  const PERSO_FACTOR = 0.95; // 1€ Pro = 0.95€ Perso

  // --- Virements Maroc ---
  const totalMAD = sum(d.virementsMaroc, 'dh');
  const virementsProEUR = totalMAD / d.tauxMaroc;
  // Paiements à Augustin via Bridgevale (EUR direct, hors Maroc — nouveau canal).
  // Une facture AZCS reçue mais pas encore réglée (AZCS0015) vit dans le même tableau :
  // elle est FACTURÉE, pas PAYÉE. Les sommer ensemble ferait croire qu'Augustin a déjà
  // reçu l'argent et éteindrait la dette d'avance. D'où deux totaux, comme pour Majalis.
  const bridgevaleLignes = d.virementsBridgevale || [];
  const estPaye = (v) => !v.reglement || v.reglement.status === 'paid';
  const bridgevaleEUR = sum(bridgevaleLignes.filter(estPaye), 'eur');
  const bridgevaleEURFacture = sum(bridgevaleLignes, 'eur');
  const bridgevaleEnAttente = bridgevaleEURFacture - bridgevaleEUR;

  // --- Divers : montant = PERSO (cash réel donné). Pro = montant / PERSO_FACTOR ---
  // Exception: proOrigin = true → montant IS Pro. Perso = montant × PERSO_FACTOR
  //   (remboursement prêt : dette en pro, display montant* en perso)
  const diversPerso = d.divers ? d.divers.reduce((s, x) => {
    if (x.proOrigin) return s + Math.round(x.montant * PERSO_FACTOR * 100) / 100;
    return s + x.montant;
  }, 0) : 0;
  const diversPro = d.divers ? d.divers.reduce((s, x) => {
    if (x.proOrigin) return s + x.montant; // montant IS pro
    return s + Math.round(x.montant / PERSO_FACTOR * 100) / 100;
  }, 0) : 0;

  // --- Itemized divers for table display ---
  const diversItems = d.divers ? d.divers.map(x => {
    if (x.proOrigin) {
      // montant = PRO. Perso = Pro × 0.95. Display: montant* in perso col
      const pro = x.montant;
      const perso = Math.round(pro * PERSO_FACTOR * 100) / 100;
      return { ...x, pro, perso, displayPerso: x.montant, commission: 0 };
    }
    const perso = x.montant; // montant IS perso (cash réel)
    const pro = Math.round(perso / PERSO_FACTOR * 100) / 100;
    return { ...x, pro, perso, commission: Math.round((pro - perso) * 100) / 100 };
  }) : [];

  // =====================================================
  // POSITIONS — Entreprise + Net (Pro & Perso)
  // =====================================================

  // Position Entreprise
  // Position Entreprise = ce qu'AZCS aurait dû recevoir (RTL) − ce qu'AZCS a
  // vraiment reçu (Majalis via Benoit + Bridgevale) + report. On traque la
  // position d'AZCS (société d'Augustin), pas celle de Bairok.
  const deltaEntreprisePaid = rtlPaidHT - azcsRecuPaid - bridgevaleEUR + d.report2025;
  const deltaEntreprisePaidTTC = rtlPaidTTC - azcsPaidTTC - bridgevaleEUR + d.report2025;

  // Position Net PRO = Entreprise − virements Maroc − divers (le delta réglé en
  // perso). Bridgevale est DANS l'Entreprise (paiement B2B à AZCS), pas ici.
  const deltaNetPro = deltaEntreprisePaid - virementsProEUR - diversPro;
  const deltaNetPerso = deltaNetPro * PERSO_FACTOR; // le delta se règle en perso au deal ×0.95 (hero card)

  // Invoiced
  const invoicedRTL = d.rtl.filter(r => r.ref !== '—');
  const totalInvoiced = sum(invoicedRTL, 'montant');
  const deltaEntrepriseInvoiced = totalInvoiced - azcsRecuInvoiced - bridgevaleEURFacture + d.report2025;
  const deltaInvoicedPro = deltaEntrepriseInvoiced - virementsProEUR - diversPro;

  // Accrued
  const deltaEntrepriseAccrued = totalFacture - azcsRecuAll - bridgevaleEURFacture + d.report2025;
  const deltaAccruedPro = deltaEntrepriseAccrued - virementsProEUR - diversPro;

  let html = embedded ? '' : yearToggle3('Az', 2026);
  html += `<h2 style="font-size:1.05rem;margin-bottom:16px">${d.title}</h2>`;

  // ---- HERO CARDS: 3 options de règlement équivalentes ----
  // Taux fixe : 1 000€ PRO = 10 000 MAD → Maroc = deltaNetPro × tauxMaroc
  const absNetPro = Math.abs(Math.round(deltaNetPro));
  const absNetPerso = Math.abs(Math.round(deltaNetPerso));
  const absNetMAD = Math.abs(Math.round(deltaNetPro * d.tauxMaroc));
  // `whoOwes` qualifie la position NET PRO (les cartes hero). Le bandeau Entreprise
  // juste en dessous affiche un AUTRE montant : il lui faut sa propre direction, sinon
  // il annonce un chiffre et la direction d'un autre.
  const whoOwes = directionPosition(deltaNetPro, 'Augustin');
  const whoOwesEntreprise = directionPosition(deltaEntreprisePaid, 'Augustin');
  // ── Normalisation au POINT DE VUE D'AMINE ────────────────────────────────
  // `deltaNetPro` et `deltaEntreprisePaid` sont calculés du point de vue d'AUGUSTIN
  // (négatif = Augustin doit à Amine). La vue globale, elle, expose l'inverse :
  // positif = le tiers doit à Amine. La fiche affichait donc −66 239 sous un bandeau
  // « point de vue Amine » — le libellé était juste, la valeur non.
  // On ne change aucun calcul : on retourne le signe AU MOMENT DE L'EXPOSER.
  const vueAmine = (v) => -v;
  const netProAmine   = vueAmine(deltaNetPro);
  const netPersoAmine = vueAmine(deltaNetPerso);
  const entrepriseAmine = vueAmine(deltaEntreprisePaid);
  const heroColor = netProAmine >= 0 ? 'var(--green)' : 'var(--red)';
  const heroCls = netProAmine >= 0 ? 'green' : 'red';

  html += `<div style="font-size:.7rem;color:var(--muted);margin-bottom:6px">Position Entreprise (AZCS) : <strong style="color:${entrepriseAmine >= 0 ? 'var(--green)' : 'var(--red)'}">${fmtSigned(entrepriseAmine)}</strong> (RTL dû à AZCS − reçu : Majalis${bridgevaleEUR ? ' + Bridgevale' : ''} + Report) · <strong>${whoOwesEntreprise}</strong></div>`;
  html += `<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:16px">
    <div class="hero-card" style="border-color:${heroColor}">
      <div class="hero-label">Si paiement France (pro)</div>
      <div class="hero-value ${heroCls}" style="font-size:1.3rem">${fmtSigned(Math.round(netProAmine))}</div>
      <div class="hero-who" style="color:${heroColor}">→ ${whoOwes}</div>
      ${bandeauConvention('amine', 'Augustin')}
      <div class="hero-detail">Virement entreprise · montant brut</div>
    </div>
    <div class="hero-card" style="border-color:${heroColor}">
      <div class="hero-label">Si paiement France (perso)</div>
      <div class="hero-value ${heroCls}" style="font-size:1.3rem">${fmtSigned(Math.round(netPersoAmine))}</div>
      <div class="hero-who" style="color:${heroColor}">→ ${whoOwes}</div>
      ${bandeauConvention('amine', 'Augustin')}
      <div class="hero-detail">Cash EUR · Perso = Pro × 0.95</div>
    </div>
    <div class="hero-card" style="border-color:${heroColor}">
      <div class="hero-label">Si paiement Maroc</div>
      <div class="hero-value ${heroCls}" style="font-size:1.3rem">${netProAmine >= 0 ? '+' : '−'}${absNetMAD.toLocaleString('fr-FR')} MAD</div>
      <div class="hero-who" style="color:${heroColor}">→ ${whoOwes}</div>
      ${bandeauConvention('amine', 'Augustin')}
      <div class="hero-detail">Taux fixe : 1 000€ pro = ${(d.tauxMaroc * 1000).toLocaleString('fr-FR')} MAD</div>
    </div>
  </div>`;

  // ---- Summary row ----
  html += `<div style="font-size:.7rem;font-weight:600;color:var(--muted);margin-bottom:4px;text-transform:uppercase;letter-spacing:.5px">Flux entreprise (TTC / HT identiques car TVA 0% sur RTL)</div>`;
  html += `<div class="summary-row" style="margin-bottom:8px">
    <div class="summary-item"><div class="sl">RTL reçu (Bairok)</div><div class="sv" style="color:var(--green)">${fmtPlain(rtlPaidHT)} €</div><div class="sd">HT = TTC (TVA 0%)</div></div>
    <div class="summary-item"><div class="sl">Majalis → AZCS (via Benoit)</div><div class="sv" style="color:var(--blue,#60a5fa)">${fmtPlain(azcsRecuPaid)} €</div><div class="sd">TTC : ${fmtPlain(azcsPaidTTC)}€ (21% TVA)</div></div>
    ${bridgevaleEUR || bridgevaleEnAttente ? `<div class="summary-item"><div class="sl">Bridgevale → AZCS</div><div class="sv" style="color:var(--blue,#60a5fa)">${fmtPlain(bridgevaleEUR)} €</div><div class="sd">EUR B2B · TVA 0% (export)${bridgevaleEnAttente ? ` · <strong>${fmtPlain(bridgevaleEnAttente)} € facturés non réglés</strong>` : ''}</div></div>` : ''}
    <div class="summary-item"><div class="sl">Report 2025</div><div class="sv" style="color:var(--red)">${fmtSigned(d.report2025)}</div><div class="sd">Solde clôture 2025</div></div>
    <div class="summary-item"><div class="sl">En attente RTL</div><div class="sv" style="color:var(--yellow)">${fmtPlain(totalPending)} €</div><div class="sd">Pas encore payé</div></div>
  </div>`;
  html += `<div style="font-size:.7rem;font-weight:600;color:var(--muted);margin-bottom:4px;text-transform:uppercase;letter-spacing:.5px">Flux personnel (Pro vs Perso)</div>`;
  html += `<div class="summary-row">
    <div class="summary-item"><div class="sl">Virements Maroc</div><div class="sv" style="color:var(--accent)">${fmtPlain(virementsProEUR)} €</div><div class="sd">${fmtPlain(totalMAD)} MAD · Pro = Perso</div></div>
    <div class="summary-item"><div class="sl">Cash divers (perso)</div><div class="sv" style="color:var(--accent)">${fmtPlain(Math.round(diversPerso))} €</div><div class="sd">Cash réel donné</div></div>
    <div class="summary-item"><div class="sl">Cash divers (pro)</div><div class="sv" style="color:var(--accent)">${fmtPlain(Math.round(diversPro))} €</div><div class="sd">= Perso ÷ 0.95</div></div>
  </div>`;

  // View toggle (secondary)
  html += `<div style="display:flex;gap:0;margin-bottom:16px;background:var(--surface2);border-radius:8px;padding:3px;width:fit-content">
    <button onclick="switchRecoView('paid')" id="reco-btn-paid" style="padding:5px 14px;border:none;border-radius:6px;cursor:pointer;font-size:.7rem;font-weight:600;background:var(--accent);color:#fff;transition:all .2s">Cash réel</button>
    <button onclick="switchRecoView('invoiced')" id="reco-btn-invoiced" style="padding:5px 14px;border:none;border-radius:6px;cursor:pointer;font-size:.7rem;font-weight:600;background:transparent;color:var(--muted);transition:all .2s">Facturé</button>
    <button onclick="switchRecoView('accrued')" id="reco-btn-accrued" style="padding:5px 14px;border:none;border-radius:6px;cursor:pointer;font-size:.7rem;font-weight:600;background:transparent;color:var(--muted);transition:all .2s">Projection</button>
  </div>`;

  // =====================================================
  // HELPER: Build a reconciliation table with TTC / Pro / Perso columns
  // =====================================================
  function recoTable(id, title, display, cfg) {
    const { rtlLabel, rtlHT, rtlTTC, azcsHT, azcsTTC, azcsLabel, azcsCount,
            rtlCount, deltaE, deltaEtc,
            deltaNetPro: dnPro } = cfg;
    const s = display === 'none' ? ' style="display:none"' : '';
    const thStyle = 'style="text-align:right;font-size:.7rem"';
    const secHdr = (n, label, bg) => `<tr style="background:${bg}"><td colspan="7" style="font-size:.72rem;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:var(--muted)">${n} ${label}</td></tr>`;
    // Pill badge for native currency highlighting
    const pill = (val, type) => {
      const styles = {
        pro:  'background:rgba(99,102,241,.13);color:#6366f1;border-radius:4px;padding:1px 6px;font-weight:700',
        eur:  'background:rgba(16,185,129,.13);color:#059669;border-radius:4px;padding:1px 6px;font-weight:700',
        mad:  'background:rgba(245,158,11,.13);color:#d97706;border-radius:4px;padding:1px 6px;font-weight:700',
      };
      return `<span style="${styles[type] || styles.pro};display:inline-block;white-space:nowrap">${val}</span>`;
    };

    let t = `<div id="reco-table-${id}" class="s"${s}><div class="st">${title}</div><table style="font-size:.8rem">
    <thead><tr><th>Ligne</th><th ${thStyle}>TTC</th><th ${thStyle}>HT (Pro)</th><th ${thStyle}>Perso €</th><th ${thStyle}>Perso MAD</th><th>Détail</th></tr></thead><tbody>`;

    // Section 1: Position Entreprise
    const PF = PERSO_FACTOR;
    t += secHdr('①', 'Position Entreprise (sociétés)', 'var(--green-bg,rgba(34,197,94,.07))');
    const TX = d.tauxMaroc;
    // RTL = money IN → positive (green)
    t += `<tr style="background:var(--green-bg,rgba(34,197,94,.07))">
      <td><strong>${rtlLabel}</strong></td>
      <td class="a" style="color:var(--green)">${fmtSigned(rtlTTC, '')}</td>
      <td class="a">${pill(fmtSigned(rtlHT, ''), 'pro')}</td>
      <td class="a" style="color:var(--green)">${fmtSigned(Math.round(rtlHT * PF), '')}</td>
      <td class="a" style="color:var(--green)">${fmtSigned(Math.round(rtlHT * TX), '')}</td>
      <td style="font-size:.72rem">${rtlCount} facture(s) · TVA 0%</td></tr>`;
    // AZCS = money OUT → negative (blue)
    t += `<tr>
      <td>${azcsLabel}</td>
      <td class="a" style="color:var(--blue,#60a5fa)">${fmtSigned(-azcsTTC, '')}</td>
      <td class="a">${pill(fmtSigned(-azcsHT, ''), 'pro')}</td>
      <td class="a" style="color:var(--blue,#60a5fa)">${fmtSigned(-Math.round(azcsHT * PF), '')}</td>
      <td class="a" style="color:var(--blue,#60a5fa)">${fmtSigned(-Math.round(azcsHT * TX), '')}</td>
      <td style="font-size:.72rem">${azcsCount} facture(s) · TVA 21%</td></tr>`;
    // Bridgevale = argent reçu par AZCS via Bridgevale (B2B EUR, export) → money OUT
    if (bridgevaleEUR > 0) {
      t += `<tr>
        <td>Bridgevale → AZCS payé</td>
        <td class="a" style="color:var(--blue,#60a5fa)">${fmtSigned(-Math.round(bridgevaleEUR), '')}</td>
        <td class="a">${pill(fmtSigned(-Math.round(bridgevaleEUR), ''), 'pro')}</td>
        <td class="a" style="color:var(--blue,#60a5fa)">${fmtSigned(-Math.round(bridgevaleEUR * PF), '')}</td>
        <td class="a" style="color:var(--blue,#60a5fa)">${fmtSigned(-Math.round(bridgevaleEUR * TX), '')}</td>
        <td style="font-size:.72rem">Payé en EUR à la société AZCS · TVA 0% (export)</td></tr>`;
    }
    // Report = carried forward (already signed correctly)
    t += `<tr>
      <td>Report 2025</td>
      <td class="a" style="color:var(--red)">${fmtSigned(d.report2025, '')}</td>
      <td class="a">${pill(fmtSigned(d.report2025, ''), 'pro')}</td>
      <td class="a" style="color:var(--red)">${fmtSigned(Math.round(d.report2025 * PF), '')}</td>
      <td class="a" style="color:var(--red)">${fmtSigned(Math.round(d.report2025 * TX), '')}</td>
      <td style="font-size:.72rem">Clôture 2025</td></tr>`;
    const eColor = deltaE >= 0 ? 'var(--green)' : 'var(--red)';
    const ePerso = Math.round(deltaE * PF);
    const eMAD = Math.round(deltaE * TX);
    const eMsg = deltaE >= 0 ? 'Amine doit' : 'Augustin doit';
    t += `<tr class="tr" style="background:rgba(99,102,241,.06)">
      <td><strong>= Pos. Entreprise</strong></td>
      <td class="a" style="color:${eColor}">${fmtSigned(deltaEtc)}</td>
      <td class="a" style="color:${eColor}"><strong>${fmtSigned(deltaE)}</strong></td>
      <td class="a" style="color:${eColor}"><strong>${fmtSigned(ePerso)}</strong></td>
      <td class="a" style="color:${eColor}"><strong>${fmtSigned(eMAD, 'MAD')}</strong></td>
      <td style="font-size:.72rem">${eMsg} ${fmtPlain(Math.abs(deltaE))}€ pro</td></tr>`;

    // Spacer
    t += `<tr><td colspan="7" style="padding:6px 0"></td></tr>`;

    // Section 2: Position Net
    const virementsPerso = Math.round(virementsProEUR * PF);
    const virementsMAD = Math.round(virementsProEUR * TX);
    t += secHdr('②', 'Position Net (entreprise + personnel)', 'var(--yellow-bg,rgba(202,138,4,.07))');
    t += `<tr>
      <td>Pos. Entreprise</td>
      <td class="a" style="color:var(--muted)">—</td>
      <td class="a" style="color:${eColor}">${fmtSigned(deltaE)}</td>
      <td class="a" style="color:${eColor}">${fmtSigned(ePerso)}</td>
      <td class="a" style="color:${eColor}">${fmtSigned(eMAD, 'MAD')}</td>
      <td></td></tr>`;
    // Virements Maroc = money OUT → negative
    t += `<tr>
      <td>Virements Maroc</td>
      <td class="a" style="color:var(--muted)">—</td>
      <td class="a" style="color:var(--blue,#60a5fa)">${fmtSigned(-Math.round(virementsProEUR), '')}</td>
      <td class="a" style="color:var(--blue,#60a5fa)">${fmtSigned(-virementsPerso, '')}</td>
      <td class="a">${pill(fmtSigned(-totalMAD, ''), 'mad')}</td>
      <td style="font-size:.72rem">${fmtPlain(totalMAD)} MAD · Pro = MAD ÷ ${TX}</td></tr>`;

    // Divers — agrégés par SENS (au lieu d'1 ligne par intermédiaire) :
    //   "envoyé à Augustin" = flux vers Augustin (pro > 0)
    //   "reçu d'Augustin"   = flux depuis Augustin (pro < 0)
    // Affichage additif : money to Augustin → négatif. Le dépliable garde le
    // détail nominatif (flux via intermédiaires…). Règle générale :
    // tout nouveau flux "et similaire" se range par le signe de son montant.
    const _envoyes = diversItems.filter(x => x.pro > 0);
    const _recus   = diversItems.filter(x => x.pro < 0);
    const diversAggRow = (label, arr) => {
      if (!arr.length) return '';
      const proSum = arr.reduce((s, x) => s + x.pro, 0);
      const persoSum = arr.reduce((s, x) => s + x.perso, 0);
      const dp = -Math.round(proSum);
      const dpe = -Math.round(persoSum);
      const dm = -Math.round(proSum * TX);
      const c = dpe > 0 ? 'var(--green)' : 'var(--blue,#60a5fa)';
      return `<tr>
        <td style="font-size:.75rem">${label}</td>
        <td class="a" style="color:var(--muted)">—</td>
        <td class="a" style="color:${c}">${fmtSigned(dp, '')}</td>
        <td class="a">${pill(fmtSigned(dpe, ''), 'eur')}</td>
        <td class="a" style="color:${c}">${fmtSigned(dm, '')}</td>
        <td style="font-size:.72rem;color:var(--muted)">cash perso · ${arr.length} flux</td></tr>`;
    };
    t += diversAggRow('Virement envoyé à Augustin (on behalf)', _envoyes);
    t += diversAggRow('Virement reçu d\'Augustin (on behalf)', _recus);
    if (diversItems.length) {
      t += `<tr><td colspan="6" style="padding:2px 0 4px 6px"><span onclick="toggleDiversDetail('${id}',this)" style="cursor:pointer;font-size:.66rem;color:var(--muted);user-select:none">▸ détail des ${diversItems.length} flux via intermédiaires</span></td></tr>`;
      diversItems.forEach(x => {
        const dp = -Math.round(x.pro);
        const dpe = -Math.round(x.perso);
        const dm = -Math.round(x.pro * TX);
        const c = dpe > 0 ? 'var(--green)' : 'var(--blue,#60a5fa)';
        const truncLabel = ((l) => l.length > 45 ? l.substring(0, 45) + '…' : l)(nickText(x.label));
        t += `<tr class="divers-detail-${id}" style="display:none">
          <td style="font-size:.72rem;padding-left:20px;color:var(--muted)">${truncLabel}</td>
          <td class="a" style="color:var(--muted)">—</td>
          <td class="a" style="color:${c}">${fmtSigned(dp, '')}</td>
          <td class="a">${pill(fmtSigned(dpe, ''), 'eur')}</td>
          <td class="a" style="color:${c}">${fmtSigned(dm, '')}</td>
          <td style="font-size:.72rem;color:var(--muted)">via intermédiaire</td></tr>`;
      });
    }

    // Net totals
    const proColor = dnPro >= 0 ? 'var(--green)' : 'var(--red)';
    const proMsg = dnPro >= 0 ? 'Amine doit' : 'Augustin doit';
    const dnPersoCalc = Math.round(dnPro * PF);
    const dnMADCalc = Math.round(dnPro * TX);
    const commGlobal = Math.round(dnPro * (1 - PF));
    t += `<tr class="tr" style="background:rgba(99,102,241,.06)">
      <td><strong>= Pos. Net</strong></td>
      <td class="a" style="color:var(--muted)">—</td>
      <td class="a" style="color:${proColor}"><strong>${fmtSigned(Math.round(dnPro))}</strong></td>
      <td class="a" style="color:${proColor}"><strong>${fmtSigned(dnPersoCalc)}</strong></td>
      <td class="a" style="color:${proColor}"><strong>${fmtSigned(dnMADCalc, 'MAD')}</strong></td>
      <td style="font-size:.72rem">${proMsg}</td></tr>`;

    t += `</tbody></table>
    <div class="n" style="margin-top:8px;font-size:.72rem;color:var(--muted)"><strong>TTC</strong> = cash réel (TVA incluse). <strong>Pro</strong> = valeur business. <strong>Perso € = Pro × ${PF}</strong>. <strong>Perso MAD = Pro × ${TX}</strong> (taux fixe). Donc 1 000€ pro = ${(PF * 1000).toLocaleString('fr-FR')}€ perso = ${(TX * 1000).toLocaleString('fr-FR')} MAD.</div>
    <div class="n" style="margin-top:6px;font-size:.7rem;display:flex;gap:12px;align-items:center;flex-wrap:wrap"><span style="color:var(--muted)">Devise d'origine :</span> ${pill('Pro', 'pro')} <span style="color:var(--muted)">factures / prêts</span> ${pill('Perso €', 'eur')} <span style="color:var(--muted)">cash EUR</span> ${pill('MAD', 'mad')} <span style="color:var(--muted)">virements DH</span> <span style="color:var(--muted)">· * = montant virement perso (calcul : Perso = Pro × ${PF})</span></div></div>`;
    return t;
  }

  // 3 reconciliation tables
  html += recoTable('paid', 'Réconciliation 2026 — Cash réel (paid)', 'block', {
    rtlLabel: 'RTL paid (Bairok)', rtlHT: rtlPaidHT, rtlTTC: rtlPaidTTC, rtlCount: paidRTL.length,
    azcsLabel: 'Majalis → AZCS paid (via Benoit)', azcsHT: azcsRecuPaid, azcsTTC: azcsPaidTTC, azcsCount: azcsPaid.length,
    deltaE: deltaEntreprisePaid, deltaEtc: deltaEntreprisePaidTTC,
    deltaNetPro: deltaNetPro
  });

  html += recoTable('invoiced', 'Réconciliation 2026 — Facturé (invoiced)', 'none', {
    rtlLabel: 'RTL facturé (Bairok)', rtlHT: totalInvoiced, rtlTTC: totalInvoiced, rtlCount: invoicedRTL.length,
    azcsLabel: 'Majalis → AZCS invoiced (via Benoit)', azcsHT: azcsRecuInvoiced, azcsTTC: azcsInvoicedTTC, azcsCount: azcsInvoiced.length,
    deltaE: deltaEntrepriseInvoiced, deltaEtc: totalInvoiced - azcsInvoicedTTC - bridgevaleEUR + d.report2025,
    deltaNetPro: deltaInvoicedPro
  });

  html += recoTable('accrued', 'Réconciliation 2026 — Projection (accrued)', 'none', {
    rtlLabel: 'RTL total (Bairok)', rtlHT: totalFacture, rtlTTC: totalFacture, rtlCount: d.rtl.length,
    azcsLabel: 'Majalis → AZCS total (via Benoit)', azcsHT: azcsRecuAll, azcsTTC: azcsAllTTC, azcsCount: azcsAll.length,
    deltaE: deltaEntrepriseAccrued, deltaEtc: totalFacture - azcsAllTTC - bridgevaleEUR + d.report2025,
    deltaNetPro: deltaAccruedPro
  });

  // Factures RTL 2026
  let rtlTableHtml = `<table>
    <thead><tr><th>Facture</th><th data-sort="date">Période</th><th data-sort="num">Jours</th><th data-sort="num" style="text-align:right">HT (€)</th><th data-sort="date">Date facture</th><th data-sort="date">Échéance</th><th>Statut</th></tr></thead><tbody>`;
  d.rtl.forEach(r => {
    rtlTableHtml += `<tr><td>${r.ref}</td><td>${r.periode}</td><td>${r.jours}</td><td class="a">${fmtPlain(r.montant)}</td><td>${r.dateFacture || '—'}</td><td>${r.dateDue || '—'}</td><td>${(() => { const e = etatReglement(r); return badge(e.badge, e.libelle); })()}</td></tr>`;
  });
  rtlTableHtml += `<tr class="tr"><td colspan="3"><strong>Total facturé HT</strong></td><td class="a"><strong>${fmtPlain(totalFacture)}</strong></td><td></td><td></td><td></td></tr></tbody></table>`;
  html += collapsible('Factures RTL 2026 (HT — TVA 0% Bairok LLC / EAU)', rtlTableHtml);

  // Facturation AZCS → Majalis (Benoit)
  // ORDRE : les onglets suivent l'ordre du tableau de réconciliation ci-dessus.
  //   ① Position Entreprise : RTL → AZCS/Majalis → Bridgevale
  //   ② Position Net        : Virements Maroc → Divers
  if (b26 && b26.councils) {
    const tjm = b26.tjm || 625;
    const tva = b26.tvaRate || 0.21;
    const tvaPctAz = Math.round(tva * 100);
    const totalHTBenoit = sum(b26.councils, 'htEUR');
    const totalTTCBenoit = Math.round(totalHTBenoit * (1 + tva));
    const paidBenoit = b26.councils.filter(c => c.statut === 'ok');
    const totalHTpaid = sum(paidBenoit, 'htEUR');
    let azcsHtml = `<div class="n" style="margin-bottom:8px">TJM ${tjm}€ HT + TVA ${tvaPctAz}%. ${paidBenoit.length}/${b26.councils.length} factures payées (${fmtPlain(totalHTpaid)}€ HT reçus).</div>`;
    azcsHtml += `<table><thead><tr><th>Ref</th><th data-sort="date">Période</th><th data-sort="num">Jours</th><th data-sort="num" style="text-align:right">HT (€)</th><th data-sort="num" style="text-align:right">TTC (€)</th><th data-sort="date">Date facture</th><th data-sort="date">Échéance</th><th>Statut</th></tr></thead><tbody>`;
    b26.councils.forEach(c => {
      const ttcVal = Math.round(c.htEUR * (1 + tva) * 100) / 100;
      const bl = c.backlog ? ' <span style="color:var(--yellow)">(backlog)</span>' : '';
      azcsHtml += `<tr><td style="font-size:.72rem">${c.ref || '—'}${bl}</td><td>${c.mois}</td><td>${c.jours || '—'}</td><td class="a">${fmtPlain(c.htEUR)}</td><td class="a" style="color:var(--muted)">${fmtPlain(Math.round(ttcVal))}</td><td>${c.dateFacture || '—'}</td><td>${c.dateDue || '—'}</td><td>${(() => { const e = etatReglement(c); return badge(e.badge, e.libelle); })()}</td></tr>`;
    });
    azcsHtml += `<tr class="tr"><td colspan="3"><strong>Total</strong></td><td class="a"><strong>${fmtPlain(totalHTBenoit)}</strong></td><td class="a" style="color:var(--muted)"><strong>${fmtPlain(totalTTCBenoit)}</strong></td><td></td><td></td><td></td></tr></tbody></table>`;
    html += collapsible('Facturation AZCS → Majalis (Benoit) — ' + fmtPlain(totalHTBenoit) + '€ HT (' + fmtPlain(totalTTCBenoit) + '€ TTC)', azcsHtml);
  }

  // Paiements Bridgevale (EUR direct à Augustin, hors Maroc)
  if (d.virementsBridgevale && d.virementsBridgevale.length) {
    let bvHtml = `<table>
      <thead><tr><th>Réf</th><th data-sort="date">Date</th><th data-sort="num" style="text-align:right">EUR</th><th>Motif</th></tr></thead><tbody>`;
    d.virementsBridgevale.forEach(v => {
      bvHtml += `<tr><td style="font-size:.72rem">${v.ref || ''}</td><td>${v.date}</td><td class="a">${fmtPlain(v.eur)}</td><td style="font-size:.72rem">${nickText(v.motif || '')}</td></tr>`;
    });
    bvHtml += `<tr class="tr"><td></td><td><strong>Total 2026</strong></td><td class="a"><strong>${fmtPlain(bridgevaleEUR)}</strong></td><td></td></tr></tbody></table>`;
    bvHtml += `<div class="n">Amine règle Augustin <strong>en EUR via Bridgevale</strong> (société UK) car Augustin refuse les paiements depuis Dubai (Bairok). Amine lui rend une part du CA RTL <strong>sans commission</strong>. Déduit directement de la position Pro (montant EUR, PAS converti au taux ${d.tauxMaroc}).</div>`;
    html += collapsible('Paiements Bridgevale → Augustin (EUR) — ' + fmtPlain(bridgevaleEUR) + '€', bvHtml);
  }

  // Virements Maroc
  let virementsMarocHtml = `<table>
    <thead><tr><th>#</th><th data-sort="date">Date</th><th>Bénéficiaire</th><th data-sort="num" style="text-align:right">DH</th><th data-sort="num" style="text-align:right">= EUR (÷${d.tauxMaroc})</th></tr></thead><tbody>`;
  d.virementsMaroc.forEach((v, i) => {
    virementsMarocHtml += `<tr><td>${i+1}</td><td>${v.date}</td><td>${nick(v.beneficiaire)}</td><td class="a">${fmtPlain(v.dh)}</td><td class="a">${fmtPlain(v.dh / d.tauxMaroc)}</td></tr>`;
  });
  virementsMarocHtml += `<tr class="tr"><td></td><td colspan="2"><strong>Total 2026</strong></td><td class="a"><strong>${fmtPlain(totalMAD)}</strong></td><td class="a"><strong>${fmtPlain(virementsProEUR)}</strong></td></tr></tbody></table>`;

  virementsMarocHtml += `<div class="n"><strong>Règle :</strong> 1 000€ pro = ${(PERSO_FACTOR * 1000).toLocaleString('fr-FR')}€ perso = ${(d.tauxMaroc * 1000).toLocaleString('fr-FR')} MAD. Total : ${fmtPlain(totalMAD)} MAD = ${fmtPlain(virementsProEUR)}€ pro = ${fmtPlain(Math.round(virementsProEUR * PERSO_FACTOR))}€ perso.</div>`;

  html += collapsible('Virements Maroc 2026', virementsMarocHtml);

  // Virements EN COURS et NON AFFECTES — hors de tous les totaux.
  // Ils sont montres parce que l'argent est parti ; ils ne sont imputes a personne
  // parce que l'affectation n'est pas prouvee. Les deux affirmations doivent tenir
  // ensemble : les taire reviendrait a cacher 80 000 DH, les imputer a inventer.
  if (d.virementsEnCours && d.virementsEnCours.length) {
    const totalEnCours = d.virementsEnCours.reduce((s, v) => s + v.dh, 0);
    let ecHtml = `<table>
      <thead><tr><th>Réf</th><th data-sort="date">Date</th><th>Bénéficiaire</th><th data-sort="num" style="text-align:right">DH</th><th>Affectation</th></tr></thead><tbody>`;
    d.virementsEnCours.forEach(v => {
      ecHtml += `<tr><td style="font-size:.72rem">${v.ref || ''}</td><td>${v.date}</td><td>${nick(v.beneficiaire)}</td><td class="a">${fmtPlain(v.dh)}</td>`
        + `<td style="font-size:.72rem;color:var(--muted)">${v.imputation ? nickText(v.imputation) : (v.dispatchFor ? nick(v.dispatchFor) : 'non établie')}</td></tr>`;
    });
    ecHtml += `<tr class="tr"><td></td><td colspan="2"><strong>Total en cours</strong></td><td class="a"><strong>${fmtPlain(totalEnCours)}</strong></td><td></td></tr></tbody></table>`;
    const toutesImputees = d.virementsEnCours.every(v => v.imputation || v.dispatchFor);
    ecHtml += `<div class="n warn"><strong>${fmtPlain(totalEnCours)} DH hors totaux.</strong> Le relevé les marque encore « (*) » : la banque ne les a pas passés en écriture définitive, ils ne comptent donc pas comme des règlements. `
      + (toutesImputees
          ? `L'imputation, elle, est connue — elle figure en dernière colonne. Les montants rejoindront les totaux dès que le relevé les comptabilisera.`
          : `Leur affectation — Augustin, Bob ou dette personnelle — n'est pas prouvée, donc elle n'est pas devinée : aucune position ne bouge tant qu'elle n'est pas établie.`)
      + `</div>`;
    html += collapsible('⏳ Virements en cours' + (toutesImputees ? '' : ', non affectés') + ' — ' + fmtPlain(totalEnCours) + ' DH', ecHtml);
  }

  // Divers 2026 (cash direct) — avec Pro vs Perso
  if (d.divers && d.divers.length) {
    const totalDiversPerso = diversItems.reduce((s, x) => s + x.perso, 0);
    let diversTable = `<table>
      <thead><tr><th>Opération</th><th data-sort="num" style="text-align:right">Pro (€)</th><th data-sort="num" style="text-align:right">Perso (€)</th><th>Règle</th></tr></thead><tbody>`;
    diversItems.forEach(x => {
      const color = x.pro > 0 ? 'var(--green)' : 'var(--red)';
      diversTable += `<tr><td>${nickText(x.label)}</td><td class="a" style="color:${color}">${fmtSigned(Math.round(x.pro), '')}</td><td class="a" style="color:${color}">${fmtSigned(Math.round(x.perso), '')}</td><td style="font-size:.72rem;color:var(--muted)">Pro = Perso ÷ ${PERSO_FACTOR}</td></tr>`;
      // Breakdown sub-rows (if present)
      if (x.breakdown && x.breakdown.length) {
        x.breakdown.forEach(b => {
          const bColor = b.montant >= 0 ? 'var(--muted)' : 'var(--green)';
          const sign = b.montant >= 0 ? '+' : '−';
          diversTable += `<tr style="background:rgba(99,102,241,.04)"><td style="padding-left:28px;font-size:.72rem;color:var(--muted)">${sign} ${nickText(b.label)}</td><td class="a" style="color:var(--muted);font-size:.72rem">—</td><td class="a" style="color:${bColor};font-size:.72rem">${sign}${fmtPlain(Math.abs(b.montant))}</td><td style="font-size:.68rem;color:var(--muted)">composant</td></tr>`;
        });
      }
    });
    diversTable += `<tr class="tr"><td><strong>Total</strong></td><td class="a"><strong>${fmtSigned(Math.round(diversPro), '')}</strong></td><td class="a" style="color:var(--accent)"><strong>${fmtSigned(Math.round(totalDiversPerso), '')}</strong></td><td style="font-size:.72rem;color:var(--muted)">Pro = Perso ÷ ${PERSO_FACTOR}</td></tr>`;
    diversTable += `</tbody></table>`;
    diversTable += `<div class="n" style="margin-top:6px"><strong>Règle :</strong> Les montants sont en <strong>Perso</strong> (cash réel donné). Pro = Perso ÷ ${PERSO_FACTOR}. Donc 950€ perso = 1 000€ pro = ${(d.tauxMaroc * 1000).toLocaleString('fr-FR')} MAD.</div>`;
    html += collapsible('Divers — Cash direct 2026 (Pro vs Perso)', diversTable);
  }

  // Insights 2026
  // L'insight RTL était une CHAÎNE FIGÉE dans les données : il annonçait encore
  // « 6 payées, 1 émise » et 103 700 € alors que le tableau au-dessus, lui, lisait
  // la collection réelle. Deux calculs parallèles sur la même chose finissent
  // toujours par diverger — celui-ci est donc dérivé de `d.rtl`, la collection
  // canonique, exactement comme le tableau.
  if (d.insights || (d.rtl && d.rtl.length)) {
    let insightsHtml2026 = '';
    const insRtl = insightFacturesRTL(d);
    if (insRtl) {
      insightsHtml2026 += `<div class="insight ${insRtl.type}"><div class="t">${nickText(insRtl.titre)}</div><div class="d">${nickText(insRtl.desc)}</div></div>`;
    }
    (d.insights || []).forEach(ins => {
      const cls = ins.type === 'pass' ? 'pass' : ins.type === 'warn' ? 'warn' : ins.type === 'fail' ? 'fail' : '';
      insightsHtml2026 += `<div class="insight ${cls}"><div class="t">${nickText(ins.titre)}</div><div class="d">${nickText(ins.desc)}</div></div>`;
    });
    html += collapsible('Insights', insightsHtml2026);
  }

  return html;
}
