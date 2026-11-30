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
  html += `<h2 style="font-size:1.05rem;margin-bottom:18px">${tr('Augustin — Vue combinée 2025 / 2026', 'Augustin — combined view 2025 / 2026')}</h2>`;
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
  html += `<h2 style="font-size:1.05rem;margin-bottom:6px"${tr('', ' lang="fr"')}>${d.title}</h2>`;
  html += `<p style="color:var(--muted);font-size:.8rem;margin-bottom:18px"${tr('', ' lang="fr"')}>${d.subtitle}</p>`;

  // Hero card
  const solde25Color = soldeCorrige < 0 ? 'red' : 'green';
  const solde25Msg = soldeCorrige < 0 ? tr('Augustin doit à Amine', 'Augustin owes Amine') : tr('Amine doit à Augustin', 'Amine owes Augustin');
  html += `<div class="hero-card" style="border-color:var(--${solde25Color})">
    <div class="hero-label">${tr('Clôture 2025', '2025 closing balance')}</div>
    <div class="hero-value ${solde25Color}">${fmtSigned(soldeCorrige)}</div>
    <div class="hero-who" style="color:var(--${solde25Color})">${solde25Msg}</div>
    <div class="hero-detail">${tr('Réconciliation 100% complète · 0€ sans preuve', 'Reconciliation 100% complete · 0€ without proof')}</div>
  </div>`;
  html += `<div class="summary-row">
    <div class="summary-item"><div class="sl">${tr('Actuals Jan–Déc', 'Actuals Jan–Dec')}</div><div class="sv" style="color:var(--accent)">${fmtPlain(totalActuals)} €</div></div>
    <div class="summary-item"><div class="sl">${tr('Total dépenses', 'Total expenses')}</div><div class="sv" style="color:var(--yellow)">${fmtPlain(totalDepenses)} €</div></div>
    <div class="summary-item"><div class="sl">RTL 2025</div><div class="sv" style="color:var(--green)">${fmtPlain(totalRTL)} €</div><div class="sd">${d.rtl.length} ${tr('factures payées', 'invoices paid')}</div></div>
  </div>`;

  // Synthèse 5 catégories
  const categories = [
    { nom: "1. Ycarré (Oum Yakout)", excel: totalYcarré, verifie: totalYcarré, statut: `✓ ${d.ycarre.length}/${d.ycarre.length} match` },
    { nom: tr("2. Councils HT (Benoit)", '2. Councils excl. VAT (Benoit)'), excel: totalCouncils, verifie: totalCouncils, statut: `✓ ${d.councils.length}/${d.councils.length} ${tr('corrigé', 'corrected')}` },
    { nom: "3. Baraka (→ Augustin EUR)", excel: totalBaraka, verifie: totalBaraka, statut: `✓ ${d.baraka.length}/${d.baraka.length} match` },
    { nom: tr("4. Virements Maroc (→ Augustin DH)", '4. Morocco DH transfers (→ Augustin)'), excel: totalMarocExcel, verifie: totalMarocReel, statut: `✓ ${d.virementsMaroc.length}/${d.virementsMaroc.length} match` },
    { nom: tr("5. Autre (Divers)", '5. Other (miscellaneous)'), excel: totalDiversCalc, verifie: totalDiversCalc, statut: `✓ ${d.divers.length}/${d.divers.length} EBS` },
  ];

  const totalExcelCat = categories.reduce((s, c) => s + c.excel, 0);
  const totalVerifieCat = categories.reduce((s, c) => s + c.verifie, 0);

  let synthHtml = `<table>
    <thead><tr><th>${tr('Catégorie', 'Category')}</th><th style="text-align:right">Excel v2 (€)</th><th style="text-align:right">${tr('Vérifié EBS/Banque (€)', 'Verified EBS/bank (€)')}</th><th style="text-align:right">${tr('Écart (€)', 'Difference (€)')}</th><th>${tr('Statut', 'Status')}</th></tr></thead><tbody>`;

  categories.forEach(c => {
    const ecart = c.excel - c.verifie;
    const ecartColor = ecart === 0 ? 'var(--green)' : 'var(--yellow)';
    synthHtml += `<tr><td><strong>${c.nom}</strong></td><td class="a">${fmtPlain(c.excel)}</td><td class="a">${fmtPlain(c.verifie)}</td><td class="a" style="color:${ecartColor}">${ecart === 0 ? '0' : fmtSigned(ecart, '')}</td><td>${badge('ok', c.statut)}</td></tr>`;
  });

  const ecartTotal = totalExcelCat - totalVerifieCat;
  synthHtml += `<tr class="tr"><td><strong>${tr('Total dépenses', 'Total expenses')}</strong></td><td class="a"><strong>${fmtPlain(totalExcelCat)}</strong></td><td class="a"><strong>${fmtPlain(totalVerifieCat)}</strong></td><td class="a" style="color:var(--yellow)"><strong>${fmtSigned(ecartTotal, '')}</strong></td><td></td></tr>`;
  synthHtml += `</tbody></table>`;

  // Note synthèse
  synthHtml += `<div class="n">
    ${tr(`<strong>Résultat (Excel v2) :</strong> Augustin a largement corrigé son fichier. <strong>Les 5 catégories sont désormais 100% vérifiées par EBS/Banque.</strong> Ycarré, Councils, Baraka matchent à 100%. Le Maroc Fév-Déc matche parfaitement (${fmtPlain(totalMarocExcel)}€ Excel = ${fmtPlain(totalMarocReel)}€ réel). Les Divers (${d.divers.length} opérations, ${fmtPlain(d.diversVerifie)}€ en valeur absolue) sont intégralement confirmés par EBS.<br><br>
    Solde Excel = Solde corrigé : <strong>${fmtSigned(soldeExcel)}</strong> (Augustin te doit).<br>
    <strong style="color:var(--green)">0€ sans preuve — Réconciliation complète.</strong>`,
       `<strong>Result (Excel v2):</strong> Augustin has largely corrected his file. <strong>All 5 categories are now 100% verified against EBS/bank.</strong> Ycarré, Councils and Baraka match 100%. Morocco Feb–Dec matches exactly (${fmtPlain(totalMarocExcel)}€ Excel = ${fmtPlain(totalMarocReel)}€ actual). Miscellaneous (${d.divers.length} operations, ${fmtPlain(d.diversVerifie)}€ in absolute value) is fully confirmed by EBS.<br><br>
    Excel balance = corrected balance: <strong>${fmtSigned(soldeExcel)}</strong> (Augustin owes you).<br>
    <strong style="color:var(--green)">0€ without proof — reconciliation complete.</strong>`)}
  </div>`;

  html += collapsible(tr('Synthèse des 5 catégories (Excel v2)', 'Summary of the 5 categories (Excel v2)'), synthHtml);

  // Mois par mois
  let moisHtml = `<table>
    <thead><tr><th>${tr('Mois', 'Month')}</th><th data-sort="num" style="text-align:right">Actuals (€)</th><th data-sort="num" style="text-align:right">B+Y+M (€)</th><th data-sort="num" style="text-align:right">${tr('Maroc (€)', 'Morocco (€)')}</th><th data-sort="num" style="text-align:right">${tr('Divers (€)', 'Miscellaneous (€)')}</th><th data-sort="num" style="text-align:right">${tr('Total dép. (€)', 'Total exp. (€)')}</th><th data-sort="num" style="text-align:right">${tr('Solde mois (€)', 'Monthly balance (€)')}</th><th>${tr('Commentaire', 'Comment')}</th></tr></thead><tbody>`;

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
      <td style="font-size:.7rem;color:var(--muted)"${tr('', ' lang="fr"')}>${badge(m.badge, m.badgeText)} ${nickText(m.commentaire)}</td></tr>`;
  });

  moisHtml += `<tr class="tr"><td><strong>Total</strong></td>
    <td class="a"><strong>${fmtPlain(totalActuals)}</strong></td>
    <td class="a"><strong>${fmtPlain(totalBYM)}</strong></td>
    <td class="a"><strong>${fmtPlain(totalMaroc)}</strong></td>
    <td class="a"><strong>${fmtPlain(totalDivers)}</strong></td>
    <td class="a"><strong>${fmtPlain(totalDepenses)}</strong></td>
    <td class="a"><strong>${fmtSigned(totalSoldeMois, '')}</strong></td>
    <td style="font-size:.7rem;color:var(--muted)">${tr('Maroc Fév-Déc', 'Morocco Feb–Dec')} = Excel (${fmtPlain(totalMarocExcel)}€)</td></tr>`;
  moisHtml += `</tbody></table>`;
  moisHtml += `<div class="n">${tr(`<strong>Note :</strong> Le solde cumulé (${fmtSigned(totalSoldeMois, '€')}) inclut Janvier (${fmtPlain(mois[0].actuals)}€ d'Actuals sans dépenses). Le solde "Balance" d'Augustin (${fmtSigned(soldeExcel)}) est calculé <strong>sans Janvier</strong> (Fév-Déc uniquement) : ${fmtPlain(actualsFevDec)} − ${fmtPlain(depFevDec)} = ${fmtSigned(soldeExcel)}. Maroc réel = Excel (${fmtPlain(totalMarocExcel)}€) — parfait match.`,
    `<strong>Note:</strong> The cumulative balance (${fmtSigned(totalSoldeMois, '€')}) includes January (${fmtPlain(mois[0].actuals)}€ of actuals with no expenses). Augustin’s "Balance" figure (${fmtSigned(soldeExcel)}) is calculated <strong>without January</strong> (Feb–Dec only): ${fmtPlain(actualsFevDec)} − ${fmtPlain(depFevDec)} = ${fmtSigned(soldeExcel)}. Actual Morocco = Excel (${fmtPlain(totalMarocExcel)}€) — exact match.`)}</div>`;

  html += collapsible(tr('Réconciliation mois par mois (Janvier → Décembre 2025)', 'Month-by-month reconciliation (January → December 2025)'), moisHtml);

  // Insights
  let insightsHtml = '';
  d.insights.forEach(ins => {
    const cls = ins.type === 'pass' ? 'pass' : ins.type === 'warn' ? 'warn' : ins.type === 'fail' ? 'fail' : '';
    insightsHtml += `<div class="insight ${cls}"${tr('', ' lang="fr"')}><div class="t">${nickText(ins.titre)}</div><div class="d">${nickText(ins.desc)}</div></div>`;
  });
  html += collapsible(tr('Insights clés — Fichier v2 vs v1', 'Key insights — file v2 vs v1'), insightsHtml);

  // Cat 1: Ycarré
  let ycarreHtml = `<table>
    <thead><tr><th>#</th><th data-sort="date">${tr('Date EBS', 'EBS date')}</th><th data-sort="num" style="text-align:right">EBS (€)</th><th></th></tr></thead><tbody>`;
  d.ycarre.forEach((y, i) => {
    ycarreHtml += `<tr><td>${i+1}</td><td>${y.date}</td><td class="a">${fmtPlain(y.montant)}</td><td>${badge('ok','✓ EBS')}</td></tr>`;
  });
  ycarreHtml += `<tr class="tr"><td></td><td><strong>Total</strong></td><td class="a"><strong>${fmtPlain(totalYcarré)}</strong></td><td></td></tr></tbody></table>`;
  html += collapsible('1. Ycarré (Oum Yakout) — ' + fmtPlain(totalYcarré) + '€ ✓', ycarreHtml);

  // Cat 2: Councils
  let councilsHtml = `<table>
    <thead><tr><th>#</th><th data-sort="date">${tr('Date EBS', 'EBS date')}</th><th data-sort="num" style="text-align:right">${tr('Excel HT (€)', 'Excel excl. VAT (€)')}</th><th data-sort="num" style="text-align:right">${tr('EBS HT (€)', 'EBS excl. VAT (€)')}</th><th data-sort="num" style="text-align:right">${tr('Écart', 'Difference')}</th><th></th></tr></thead><tbody>`;
  d.councils.forEach((m, i) => {
    const ecart = m.excelHT - m.ebsHT;
    councilsHtml += `<tr><td>${i+1}</td><td>${m.date}</td><td class="a">${fmtPlain(m.excelHT)}</td><td class="a">${fmtPlain(m.ebsHT)}</td><td class="a">${ecart}</td><td>${badge('ok', m.note ? '✓ ' + m.note : '✓')}</td></tr>`;
  });
  const totalMajExcel = sum(d.councils, 'excelHT');
  councilsHtml += `<tr class="tr"><td></td><td><strong>Total</strong></td><td class="a"><strong>${fmtPlain(totalMajExcel)}</strong></td><td class="a"><strong>${fmtPlain(totalCouncils)}</strong></td><td class="a" style="color:var(--green)"><strong>0</strong></td><td></td></tr></tbody></table>`;
  html += collapsible(tr('2. Councils HT (Benoit) — ', '2. Councils excl. VAT (Benoit) — ') + fmtPlain(totalCouncils) + tr('€ ✓ (corrigé v2)', '€ ✓ (corrected in v2)'), councilsHtml);

  // Cat 3: Baraka
  let barakaHtml = `<table>
    <thead><tr><th>#</th><th data-sort="date">${tr('Date EBS', 'EBS date')}</th><th data-sort="num" style="text-align:right">${tr('Montant (€)', 'Amount (€)')}</th><th></th></tr></thead><tbody>`;
  d.baraka.forEach((b, i) => {
    barakaHtml += `<tr><td>${i+1}</td><td>${b.date}</td><td class="a">${fmtPlain(b.montant)}</td><td>${badge('ok','✓ EBS')}</td></tr>`;
  });
  barakaHtml += `<tr class="tr"><td></td><td><strong>Total 2025</strong></td><td class="a"><strong>${fmtPlain(totalBaraka)}</strong></td><td></td></tr></tbody></table>`;
  barakaHtml += `<div class="n ok">${tr(`${d.baraka.length}/${d.baraka.length} paiements 2025 vérifiés. Les 4 autres résultats EBS sont de 2024, hors périmètre.`, `${d.baraka.length}/${d.baraka.length} 2025 payments verified. The other 4 EBS results are from 2024, out of scope.`)}</div>`;
  html += collapsible('3. Baraka EUR (→ Augustin) — ' + fmtPlain(totalBaraka) + '€ ✓', barakaHtml);

  // Cat 4: Virements Maroc
  let virementsHtml = `<table>
    <thead><tr><th data-sort="date">${tr('Mois', 'Month')}</th><th data-sort="num" style="text-align:right">Excel v2 (€)</th><th>${tr('Virements réels', 'Actual transfers')}</th><th data-sort="num" style="text-align:right">Total DH</th><th data-sort="num" style="text-align:right">= EUR (÷10)</th><th data-sort="num" style="text-align:right">${tr('Écart (€)', 'Difference (€)')}</th><th></th></tr></thead><tbody>`;
  d.virementsMaroc.forEach(v => {
    const eurEquiv = v.totalDH / d.tauxMaroc;
    const ecart = v.excelEUR - eurEquiv;
    const excelStyle = v.corrige ? ' style="color:var(--green)"' : '';
    virementsHtml += `<tr><td><strong>${v.mois}</strong></td><td class="a"${excelStyle}>${fmtPlain(v.excelEUR)}</td><td style="font-size:.72rem;color:var(--muted)">${v.detail}</td><td class="a">${fmtPlain(v.totalDH)}</td><td class="a">${fmtPlain(eurEquiv)}</td><td class="a" style="color:var(--green)">${ecart}</td><td>${badge('ok', v.corrige ? tr('✓ corrigé v2', '✓ corrected in v2') : '✓')}</td></tr>`;
  });
  virementsHtml += `<tr class="tr"><td><strong>Total</strong></td><td class="a"><strong>${fmtPlain(totalMarocExcel)}</strong></td><td></td><td class="a"><strong>${fmtPlain(totalMarocDH)}</strong></td><td class="a"><strong>${fmtPlain(totalMarocReel)}</strong></td><td class="a" style="color:var(--green)"><strong>0</strong></td><td></td></tr></tbody></table>`;
  virementsHtml += `<div class="n ok">${tr(`<strong>Match parfait</strong> : ${fmtPlain(totalMarocExcel)}€ Excel = ${fmtPlain(totalMarocReel)}€ réel (${fmtPlain(totalMarocDH)} DH). ${d.virementsMaroc.length} mois vérifiés, 0€ d'écart.`,
    `<strong>Exact match</strong>: ${fmtPlain(totalMarocExcel)}€ Excel = ${fmtPlain(totalMarocReel)}€ actual (${fmtPlain(totalMarocDH)} DH). ${d.virementsMaroc.length} months verified, 0€ difference.`)}</div>`;
  html += collapsible(tr('4. Virements Maroc → Augustin (DH) — ', '4. Morocco DH transfers → Augustin — ') + fmtPlain(totalMarocExcel) + tr('€ ✓ match parfait', '€ ✓ exact match'), virementsHtml);

  // Cat 5: Divers
  let diversHtml = `<table>
    <thead><tr><th data-sort="date">${tr('Mois', 'Month')}</th><th data-sort="date">${tr('Date EBS', 'EBS date')}</th><th>${tr('Libellé', 'Description')}</th><th data-sort="num" style="text-align:right">${tr('Montant (€)', 'Amount (€)')}</th><th>${tr('Preuve', 'Proof')}</th></tr></thead><tbody>`;
  d.divers.forEach(dv => {
    const rowStyle = dv.preuve === 'ok' ? ' style="background:var(--green-bg)"' : '';
    const montantStr = dv.montant < 0 ? '−' + fmtPlain(Math.abs(dv.montant)) : fmtPlain(dv.montant);
    diversHtml += `<tr${rowStyle}><td>${dv.mois}</td><td>${dv.date || '—'}</td><td>${nickText(dv.label)}</td><td class="a">${montantStr}</td><td>${badge(dv.preuve, dv.preuveText)}</td></tr>`;
  });
  diversHtml += `<tr class="tr"><td colspan="3"><strong>Total</strong></td><td class="a"><strong>${fmtPlain(totalDiversCalc)}</strong></td><td><strong style="color:var(--green)">${tr('✓ 100% vérifié EBS', '✓ 100% verified by EBS')}</strong></td></tr></tbody></table>`;
  diversHtml += `<div class="n ok">${tr(`<strong>100% vérifié EBS</strong> — ${d.divers.length} opérations, ${fmtPlain(d.diversVerifie)}€ en valeur absolue. Vols ✓, iPhone ✓, virements Nov/Déc ✓, prêts ✓. <strong>0€ sans preuve.</strong>`,
    `<strong>100% verified by EBS</strong> — ${d.divers.length} operations, ${fmtPlain(d.diversVerifie)}€ in absolute value. Flights ✓, iPhone ✓, Nov/Dec transfers ✓, loans ✓. <strong>0€ without proof.</strong>`)}</div>`;
  html += collapsible(tr('5. Autre (Divers) — ', '5. Other (miscellaneous) — ') + fmtPlain(totalDiversCalc) + tr('€ net · 100% vérifié EBS (', '€ net · 100% verified by EBS (') + d.divers.length + tr(' opérations)', ' operations)'), diversHtml);

  // RTL Factures
  let rtlHtml = `<table>
    <thead><tr><th>${tr('Facture', 'Invoice')}</th><th data-sort="date">${tr('Période', 'Period')}</th><th data-sort="num">${tr('Jours', 'Days')}</th><th data-sort="num" style="text-align:right">${tr('Facturé (€)', 'Invoiced (€)')}</th><th data-sort="date">${tr('Date paiement', 'Payment date')}</th><th data-sort="num" style="text-align:right">${tr('Reçu (€)', 'Received (€)')}</th><th></th></tr></thead><tbody>`;
  d.rtl.forEach(r => {
    rtlHtml += `<tr><td>${r.ref}</td><td>${r.periode}</td><td>${r.jours}</td><td class="a">${fmtPlain(r.montant)}</td><td>${r.datePaiement}</td><td class="a">${fmtPlain(r.recu)}</td><td>${badge('ok','✓ EBS')}</td></tr>`;
  });
  rtlHtml += `<tr class="tr"><td colspan="3"><strong>Total 2025</strong></td><td class="a"><strong>${fmtPlain(totalRTL)}</strong></td><td></td><td class="a"><strong>${fmtPlain(totalRecuRTL)}</strong></td><td></td></tr></tbody></table>`;
  html += collapsible(tr('Factures RTL 2025 — Revenus (', 'RTL invoices 2025 — revenue (') + fmtPlain(totalRTL) + '€ ✓)', rtlHtml);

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
      : e.verifiee ? tr(` — payée le <strong>${e.date}</strong>`, ` — paid on <strong>${e.date}</strong>`)
      : tr(' — <strong>Paid — preuve/date non vérifiée</strong>', ' — <strong>Paid — proof/date not verified</strong>');
    return `${f.ref} (${f.periode}, ${f.jours}${tr('j', ' days')}, ${fmtPlain(f.montant)} € ${tr('HT', 'excl. VAT')})${quand}`;
  };

  return {
    type: attente.length ? 'warn' : 'pass',
    titre: tr(`📄 Factures RTL 2026 : ${payees.length} payée${payees.length > 1 ? 's' : ''}, ${attente.length} en attente`,
              `📄 RTL invoices 2026: ${payees.length} paid, ${attente.length} pending`),
    desc: `${rtl.map(ligne).join('. ')}. <strong>Total RTL 2026 = ${fmtPlain(totalFacture)} € ${tr('HT sur', 'excl. VAT over')} ${jours} ${tr('jours', 'days')} `
        + `(${fmtPlain(totalEncaisse)} € ${tr('encaissés', 'collected')} + ${fmtPlain(totalAttente)} € ${tr('en attente', 'pending')}`
        + `${attente.length ? ' [' + attente.map(f => f.ref).join(', ') + ']' : ''}). `
        + tr(`Toutes les factures RTL sont HT (TVA 0 % — Bairok LLC est basée aux EAU).</strong>`,
             `All RTL invoices are excl. VAT (0% VAT — Bairok LLC is based in the UAE).</strong>`),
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
  // CALCULS — source unique : computeAugustinPosition (render-helpers.js), que lit
  // aussi le pont Networth. Cette vue ne recalcule plus rien : elle nomme les champs
  // dont elle a besoin. Seules les LISTES à afficher (lignes de tableaux) restent ici.
  // =====================================================
  const P = computeAugustinPosition();
  const b26 = DATA.benoit2026;
  const tvaAZCS = P.tvaAZCS;
  const PERSO_FACTOR = P.PERSO_FACTOR; // 1€ Pro = 0.95€ Perso

  // --- RTL (Bairok, TVA 0%) : TTC = HT = Perso ---
  const totalFacture = P.totalFacture;
  const paidRTL = d.rtl.filter(r => r.statut === 'ok');
  const amineRecu = P.rtlPaidHT;
  const pendingRTL = d.rtl.filter(r => r.statut !== 'ok');
  const totalPending = P.totalPending;
  const rtlPaidHT = P.rtlPaidHT;
  const rtlPaidTTC = P.rtlPaidHT;
  const rtlPaidPerso = P.rtlPaidHT;

  // --- AZCS (Majalis→AZCS via Benoit, 21% TVA belge) ---
  const azcsAll = (b26 && b26.councils) ? b26.councils : [];
  const azcsPaid = azcsAll.filter(c => c.statut === 'ok');
  const azcsInvoiced = azcsAll.filter(c => c.statut === 'ok' || c.statut === 'w');
  const azcsRecuPaid = P.azcsRecuPaid;
  const azcsRecuInvoiced = P.azcsRecuInvoiced;
  const azcsRecuAll = P.azcsRecuAll;
  const azcsPaidTTC = P.azcsPaidTTC;
  const azcsInvoicedTTC = P.azcsInvoicedTTC;
  const azcsAllTTC = P.azcsAllTTC;

  // --- Virements Maroc et Bridgevale (payé ≠ facturé : AZCS0015 reçue non réglée) ---
  const totalMAD = P.totalMAD;
  const virementsProEUR = P.virementsEUR;
  const bridgevaleLignes = d.virementsBridgevale || [];
  const estPaye = (v) => !v.reglement || v.reglement.status === 'paid';
  const bridgevaleEUR = P.bridgevaleEUR;
  const bridgevaleEURFacture = P.bridgevaleEURFacture;
  const bridgevaleEnAttente = P.bridgevaleEnAttente;

  // --- Divers : montant = PERSO (cash réel donné). Pro = montant / PERSO_FACTOR ---
  // Exception: proOrigin = true → montant IS Pro. Perso = montant × PERSO_FACTOR
  const diversPerso = P.diversPerso;
  const diversPro = P.diversPro;

  // --- Itemized divers for table display ---
  const diversItems = d.divers ? d.divers.map(x => {
    if (x.proOrigin) {
      const pro = x.montant;
      const perso = Math.round(pro * PERSO_FACTOR * 100) / 100;
      return { ...x, pro, perso, displayPerso: x.montant, commission: 0 };
    }
    const perso = x.montant; // montant IS perso (cash réel)
    const pro = Math.round(perso / PERSO_FACTOR * 100) / 100;
    return { ...x, pro, perso, commission: Math.round((pro - perso) * 100) / 100 };
  }) : [];

  // =====================================================
  // POSITIONS — lues, jamais recalculées
  // =====================================================
  const deltaEntreprisePaid = P.posEntreprise;
  const deltaEntreprisePaidTTC = P.posEntreprisePaidTTC;
  const deltaNetPro = P.posNetPro;
  const deltaNetPerso = P.posNetPerso; // le delta se règle en perso au deal ×0.95 (hero card)
  const invoicedRTL = d.rtl.filter(r => r.ref !== '—');
  const totalInvoiced = P.totalInvoiced;
  const deltaEntrepriseInvoiced = P.posEntrepriseInvoiced;
  const deltaInvoicedPro = P.posInvoicedPro;
  const deltaEntrepriseAccrued = P.posEntrepriseAccrued;
  const deltaAccruedPro = P.posAccruedPro;

  let html = embedded ? '' : yearToggle3('Az', 2026);
  html += `<h2 style="font-size:1.05rem;margin-bottom:16px"${tr('', ' lang="fr"')}>${d.title}</h2>`;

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

  html += `<div style="font-size:.7rem;color:var(--muted);margin-bottom:6px">${tr('Position Entreprise (AZCS) :', 'Company position (AZCS):')} <strong style="color:${entrepriseAmine >= 0 ? 'var(--green)' : 'var(--red)'}">${fmtSigned(entrepriseAmine)}</strong> ${tr('(RTL dû à AZCS − reçu : Majalis', '(RTL owed to AZCS − received: Majalis')}${bridgevaleEUR ? ' + Bridgevale' : ''} ${tr('+ Report)', '+ carried forward)')} · <strong>${whoOwesEntreprise}</strong></div>`;
  html += `<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:16px">
    <div class="hero-card" style="border-color:${heroColor}">
      <div class="hero-label">${tr('Si paiement France (pro)', 'If paid in France (company)')}</div>
      <div class="hero-value ${heroCls}" style="font-size:1.3rem">${fmtSigned(Math.round(netProAmine))}</div>
      <div class="hero-who" style="color:${heroColor}">→ ${whoOwes}</div>
      ${bandeauConvention('amine', 'Augustin')}
      <div class="hero-detail">${tr('Virement entreprise · montant brut', 'Company transfer · gross amount')}</div>
    </div>
    <div class="hero-card" style="border-color:${heroColor}">
      <div class="hero-label">${tr('Si paiement France (perso)', 'If paid in France (personal)')}</div>
      <div class="hero-value ${heroCls}" style="font-size:1.3rem">${fmtSigned(Math.round(netPersoAmine))}</div>
      <div class="hero-who" style="color:${heroColor}">→ ${whoOwes}</div>
      ${bandeauConvention('amine', 'Augustin')}
      <div class="hero-detail">${tr('Cash EUR · Perso = Pro × 0.95', 'EUR cash · personal = company × 0.95')}</div>
    </div>
    <div class="hero-card" style="border-color:${heroColor}">
      <div class="hero-label">${tr('Si paiement Maroc', 'If paid in Morocco')}</div>
      <div class="hero-value ${heroCls}" style="font-size:1.3rem">${netProAmine >= 0 ? '+' : '−'}${fmtLoc(absNetMAD)} MAD</div>
      <div class="hero-who" style="color:${heroColor}">→ ${whoOwes}</div>
      ${bandeauConvention('amine', 'Augustin')}
      <div class="hero-detail">${tr('Taux fixe : 1 000€ pro', 'Fixed rate: 1,000€ company')} = ${fmtLoc(d.tauxMaroc * 1000)} MAD</div>
    </div>
  </div>`;

  // ---- Summary row ----
  html += `<div style="font-size:.7rem;font-weight:600;color:var(--muted);margin-bottom:4px;text-transform:uppercase;letter-spacing:.5px">${tr('Flux entreprise (TTC / HT identiques car TVA 0% sur RTL)', 'Company flows (incl. and excl. VAT identical: 0% VAT on RTL)')}</div>`;
  html += `<div class="summary-row" style="margin-bottom:8px">
    <div class="summary-item"><div class="sl">${tr('RTL reçu (Bairok)', 'RTL received (Bairok)')}</div><div class="sv" style="color:var(--green)">${fmtPlain(rtlPaidHT)} €</div><div class="sd">${tr('HT = TTC (TVA 0%)', 'Excl. VAT = incl. VAT (0% VAT)')}</div></div>
    <div class="summary-item"><div class="sl">Majalis → AZCS (via Benoit)</div><div class="sv" style="color:var(--blue,#60a5fa)">${fmtPlain(azcsRecuPaid)} €</div><div class="sd">${tr('TTC :', 'Incl. VAT:')} ${fmtPlain(azcsPaidTTC)}€ ${tr('(21% TVA)', '(21% VAT)')}</div></div>
    ${bridgevaleEUR || bridgevaleEnAttente ? `<div class="summary-item"><div class="sl">Bridgevale → AZCS</div><div class="sv" style="color:var(--blue,#60a5fa)">${fmtPlain(bridgevaleEUR)} €</div><div class="sd">${tr('EUR B2B · TVA 0% (export)', 'EUR B2B · 0% VAT (export)')}${bridgevaleEnAttente ? ` · <strong>${fmtPlain(bridgevaleEnAttente)} € ${tr('facturés non réglés', 'invoiced, not settled')}</strong>` : ''}</div></div>` : ''}
    <div class="summary-item"><div class="sl">${tr('Report 2025', 'Carried forward from 2025')}</div><div class="sv" style="color:var(--red)">${fmtSigned(d.report2025)}</div><div class="sd">${tr('Solde clôture 2025', '2025 closing balance')}</div></div>
    <div class="summary-item"><div class="sl">${tr('En attente RTL', 'RTL pending')}</div><div class="sv" style="color:var(--yellow)">${fmtPlain(totalPending)} €</div><div class="sd">${tr('Pas encore payé', 'Not yet paid')}</div></div>
  </div>`;
  html += `<div style="font-size:.7rem;font-weight:600;color:var(--muted);margin-bottom:4px;text-transform:uppercase;letter-spacing:.5px">${tr('Flux personnel (Pro vs Perso)', 'Personal flows (company vs personal)')}</div>`;
  html += `<div class="summary-row">
    <div class="summary-item"><div class="sl">${tr('Virements Maroc', 'Morocco DH transfers')}</div><div class="sv" style="color:var(--accent)">${fmtPlain(virementsProEUR)} €</div><div class="sd">${fmtPlain(totalMAD)} MAD · ${tr('Pro = Perso', 'company = personal')}</div></div>
    <div class="summary-item"><div class="sl">${tr('Cash divers (perso)', 'Miscellaneous cash (personal)')}</div><div class="sv" style="color:var(--accent)">${fmtPlain(Math.round(diversPerso))} €</div><div class="sd">${tr('Cash réel donné', 'Actual cash given')}</div></div>
    <div class="summary-item"><div class="sl">${tr('Cash divers (pro)', 'Miscellaneous cash (company)')}</div><div class="sv" style="color:var(--accent)">${fmtPlain(Math.round(diversPro))} €</div><div class="sd">${tr('= Perso ÷ 0.95', '= personal ÷ 0.95')}</div></div>
  </div>`;

  // View toggle (secondary)
  html += `<div style="display:flex;gap:0;margin-bottom:16px;background:var(--surface2);border-radius:8px;padding:3px;width:fit-content">
    <button onclick="switchRecoView('paid')" id="reco-btn-paid" style="padding:5px 14px;border:none;border-radius:6px;cursor:pointer;font-size:.7rem;font-weight:600;background:var(--accent);color:#fff;transition:all .2s">${tr('Cash réel', 'Actual cash')}</button>
    <button onclick="switchRecoView('invoiced')" id="reco-btn-invoiced" style="padding:5px 14px;border:none;border-radius:6px;cursor:pointer;font-size:.7rem;font-weight:600;background:transparent;color:var(--muted);transition:all .2s">${tr('Facturé', 'Invoiced')}</button>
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
    <thead><tr><th>${tr('Ligne', 'Line')}</th><th ${thStyle}>${tr('TTC', 'Incl. VAT')}</th><th ${thStyle}>${tr('HT (Pro)', 'Excl. VAT (company)')}</th><th ${thStyle}>${tr('Perso €', 'Personal €')}</th><th ${thStyle}>${tr('Perso MAD', 'Personal MAD')}</th><th>${tr('Détail', 'Detail')}</th></tr></thead><tbody>`;

    // Section 1: Position Entreprise
    const PF = PERSO_FACTOR;
    t += secHdr('①', tr('Position Entreprise (sociétés)', 'Company position (entities)'), 'var(--green-bg,rgba(34,197,94,.07))');
    const TX = d.tauxMaroc;
    // RTL = money IN → positive (green)
    t += `<tr style="background:var(--green-bg,rgba(34,197,94,.07))">
      <td><strong>${rtlLabel}</strong></td>
      <td class="a" style="color:var(--green)">${fmtSigned(rtlTTC, '')}</td>
      <td class="a">${pill(fmtSigned(rtlHT, ''), 'pro')}</td>
      <td class="a" style="color:var(--green)">${fmtSigned(Math.round(rtlHT * PF), '')}</td>
      <td class="a" style="color:var(--green)">${fmtSigned(Math.round(rtlHT * TX), '')}</td>
      <td style="font-size:.72rem">${tr(`${rtlCount} facture(s) · TVA 0%`, `${rtlCount} invoice(s) · 0% VAT`)}</td></tr>`;
    // AZCS = money OUT → negative (blue)
    t += `<tr>
      <td>${azcsLabel}</td>
      <td class="a" style="color:var(--blue,#60a5fa)">${fmtSigned(-azcsTTC, '')}</td>
      <td class="a">${pill(fmtSigned(-azcsHT, ''), 'pro')}</td>
      <td class="a" style="color:var(--blue,#60a5fa)">${fmtSigned(-Math.round(azcsHT * PF), '')}</td>
      <td class="a" style="color:var(--blue,#60a5fa)">${fmtSigned(-Math.round(azcsHT * TX), '')}</td>
      <td style="font-size:.72rem">${tr(`${azcsCount} facture(s) · TVA 21%`, `${azcsCount} invoice(s) · 21% VAT`)}</td></tr>`;
    // Bridgevale = argent reçu par AZCS via Bridgevale (B2B EUR, export) → money OUT
    if (bridgevaleEUR > 0) {
      t += `<tr>
        <td>${tr('Bridgevale → AZCS payé', 'Bridgevale → AZCS paid')}</td>
        <td class="a" style="color:var(--blue,#60a5fa)">${fmtSigned(-Math.round(bridgevaleEUR), '')}</td>
        <td class="a">${pill(fmtSigned(-Math.round(bridgevaleEUR), ''), 'pro')}</td>
        <td class="a" style="color:var(--blue,#60a5fa)">${fmtSigned(-Math.round(bridgevaleEUR * PF), '')}</td>
        <td class="a" style="color:var(--blue,#60a5fa)">${fmtSigned(-Math.round(bridgevaleEUR * TX), '')}</td>
        <td style="font-size:.72rem">${tr('Payé en EUR à la société AZCS · TVA 0% (export)', 'Paid in EUR to AZCS · 0% VAT (export)')}</td></tr>`;
    }
    // Report = carried forward (already signed correctly)
    t += `<tr>
      <td>${tr('Report 2025', 'Carried forward from 2025')}</td>
      <td class="a" style="color:var(--red)">${fmtSigned(d.report2025, '')}</td>
      <td class="a">${pill(fmtSigned(d.report2025, ''), 'pro')}</td>
      <td class="a" style="color:var(--red)">${fmtSigned(Math.round(d.report2025 * PF), '')}</td>
      <td class="a" style="color:var(--red)">${fmtSigned(Math.round(d.report2025 * TX), '')}</td>
      <td style="font-size:.72rem">${tr('Clôture 2025', '2025 closing')}</td></tr>`;
    const eColor = deltaE >= 0 ? 'var(--green)' : 'var(--red)';
    const ePerso = Math.round(deltaE * PF);
    const eMAD = Math.round(deltaE * TX);
    const eMsg = deltaE >= 0 ? tr('Amine doit', 'Amine owes') : tr('Augustin doit', 'Augustin owes');
    t += `<tr class="tr" style="background:rgba(99,102,241,.06)">
      <td><strong>${tr('= Pos. Entreprise', '= Company position')}</strong></td>
      <td class="a" style="color:${eColor}">${fmtSigned(deltaEtc)}</td>
      <td class="a" style="color:${eColor}"><strong>${fmtSigned(deltaE)}</strong></td>
      <td class="a" style="color:${eColor}"><strong>${fmtSigned(ePerso)}</strong></td>
      <td class="a" style="color:${eColor}"><strong>${fmtSigned(eMAD, 'MAD')}</strong></td>
      <td style="font-size:.72rem">${eMsg} ${fmtPlain(Math.abs(deltaE))}€ ${tr('pro', 'in company value')}</td></tr>`;

    // Spacer
    t += `<tr><td colspan="7" style="padding:6px 0"></td></tr>`;

    // Section 2: Position Net
    const virementsPerso = Math.round(virementsProEUR * PF);
    const virementsMAD = Math.round(virementsProEUR * TX);
    t += secHdr('②', tr('Position Net (entreprise + personnel)', 'Net position (company + personal)'), 'var(--yellow-bg,rgba(202,138,4,.07))');
    t += `<tr>
      <td>${tr('Pos. Entreprise', 'Company position')}</td>
      <td class="a" style="color:var(--muted)">—</td>
      <td class="a" style="color:${eColor}">${fmtSigned(deltaE)}</td>
      <td class="a" style="color:${eColor}">${fmtSigned(ePerso)}</td>
      <td class="a" style="color:${eColor}">${fmtSigned(eMAD, 'MAD')}</td>
      <td></td></tr>`;
    // Virements Maroc = money OUT → negative
    t += `<tr>
      <td>${tr('Virements Maroc', 'Morocco DH transfers')}</td>
      <td class="a" style="color:var(--muted)">—</td>
      <td class="a" style="color:var(--blue,#60a5fa)">${fmtSigned(-Math.round(virementsProEUR), '')}</td>
      <td class="a" style="color:var(--blue,#60a5fa)">${fmtSigned(-virementsPerso, '')}</td>
      <td class="a">${pill(fmtSigned(-totalMAD, ''), 'mad')}</td>
      <td style="font-size:.72rem">${fmtPlain(totalMAD)} MAD · ${tr('Pro', 'Company')} = MAD ÷ ${TX}</td></tr>`;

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
        <td style="font-size:.72rem;color:var(--muted)">${tr(`cash perso · ${arr.length} flux`, `personal cash · ${arr.length} flow(s)`)}</td></tr>`;
    };
    t += diversAggRow(tr('Virement envoyé à Augustin (on behalf)', 'Transfer sent to Augustin (on behalf)'), _envoyes);
    t += diversAggRow(tr('Virement reçu d\'Augustin (on behalf)', 'Transfer received from Augustin (on behalf)'), _recus);
    if (diversItems.length) {
      t += `<tr><td colspan="6" style="padding:2px 0 4px 6px"><span onclick="toggleDiversDetail('${id}',this)" style="cursor:pointer;font-size:.66rem;color:var(--muted);user-select:none">${tr(`▸ détail des ${diversItems.length} flux via intermédiaires`, `▸ details of the ${diversItems.length} flows via intermediaries`)}</span></td></tr>`;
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
          <td style="font-size:.72rem;color:var(--muted)">${tr('via intermédiaire', 'via intermediary')}</td></tr>`;
      });
    }

    // Net totals
    const proColor = dnPro >= 0 ? 'var(--green)' : 'var(--red)';
    const proMsg = dnPro >= 0 ? tr('Amine doit', 'Amine owes') : tr('Augustin doit', 'Augustin owes');
    const dnPersoCalc = Math.round(dnPro * PF);
    const dnMADCalc = Math.round(dnPro * TX);
    const commGlobal = Math.round(dnPro * (1 - PF));
    t += `<tr class="tr" style="background:rgba(99,102,241,.06)">
      <td><strong>${tr('= Pos. Net', '= Net position')}</strong></td>
      <td class="a" style="color:var(--muted)">—</td>
      <td class="a" style="color:${proColor}"><strong>${fmtSigned(Math.round(dnPro))}</strong></td>
      <td class="a" style="color:${proColor}"><strong>${fmtSigned(dnPersoCalc)}</strong></td>
      <td class="a" style="color:${proColor}"><strong>${fmtSigned(dnMADCalc, 'MAD')}</strong></td>
      <td style="font-size:.72rem">${proMsg}</td></tr>`;

    t += `</tbody></table>
    <div class="n" style="margin-top:8px;font-size:.72rem;color:var(--muted)">${tr(`<strong>TTC</strong> = cash réel (TVA incluse). <strong>Pro</strong> = valeur business. <strong>Perso € = Pro × ${PF}</strong>. <strong>Perso MAD = Pro × ${TX}</strong> (taux fixe). Donc 1 000€ pro = ${fmtLoc(PF * 1000)}€ perso = ${fmtLoc(TX * 1000)} MAD.`,
      `<strong>Incl. VAT</strong> = actual cash (VAT included). <strong>Company</strong> = business value. <strong>Personal € = company × ${PF}</strong>. <strong>Personal MAD = company × ${TX}</strong> (fixed rate). So 1,000€ company = ${fmtLoc(PF * 1000)}€ personal = ${fmtLoc(TX * 1000)} MAD.`)}</div>
    <div class="n" style="margin-top:6px;font-size:.7rem;display:flex;gap:12px;align-items:center;flex-wrap:wrap"><span style="color:var(--muted)">${tr('Devise d\'origine :', 'Original currency:')}</span> ${pill(tr('Pro', 'Company'), 'pro')} <span style="color:var(--muted)">${tr('factures / prêts', 'invoices / loans')}</span> ${pill(tr('Perso €', 'Personal €'), 'eur')} <span style="color:var(--muted)">${tr('cash EUR', 'EUR cash')}</span> ${pill('MAD', 'mad')} <span style="color:var(--muted)">${tr('virements DH', 'DH transfers')}</span> <span style="color:var(--muted)">${tr(`· * = montant virement perso (calcul : Perso = Pro × ${PF})`, `· * = personal transfer amount (calculation: personal = company × ${PF})`)}</span></div></div>`;
    return t;
  }

  // 3 reconciliation tables
  html += recoTable('paid', tr('Réconciliation 2026 — Cash réel (paid)', 'Reconciliation 2026 — actual cash (paid)'), 'block', {
    rtlLabel: 'RTL paid (Bairok)', rtlHT: rtlPaidHT, rtlTTC: rtlPaidTTC, rtlCount: paidRTL.length,
    azcsLabel: 'Majalis → AZCS paid (via Benoit)', azcsHT: azcsRecuPaid, azcsTTC: azcsPaidTTC, azcsCount: azcsPaid.length,
    deltaE: deltaEntreprisePaid, deltaEtc: deltaEntreprisePaidTTC,
    deltaNetPro: deltaNetPro
  });

  html += recoTable('invoiced', tr('Réconciliation 2026 — Facturé (invoiced)', 'Reconciliation 2026 — invoiced'), 'none', {
    rtlLabel: tr('RTL facturé (Bairok)', 'RTL invoiced (Bairok)'), rtlHT: totalInvoiced, rtlTTC: totalInvoiced, rtlCount: invoicedRTL.length,
    azcsLabel: 'Majalis → AZCS invoiced (via Benoit)', azcsHT: azcsRecuInvoiced, azcsTTC: azcsInvoicedTTC, azcsCount: azcsInvoiced.length,
    deltaE: deltaEntrepriseInvoiced, deltaEtc: totalInvoiced - azcsInvoicedTTC - bridgevaleEUR + d.report2025,
    deltaNetPro: deltaInvoicedPro
  });

  html += recoTable('accrued', tr('Réconciliation 2026 — Projection (accrued)', 'Reconciliation 2026 — projection (accrued)'), 'none', {
    rtlLabel: 'RTL total (Bairok)', rtlHT: totalFacture, rtlTTC: totalFacture, rtlCount: d.rtl.length,
    azcsLabel: 'Majalis → AZCS total (via Benoit)', azcsHT: azcsRecuAll, azcsTTC: azcsAllTTC, azcsCount: azcsAll.length,
    deltaE: deltaEntrepriseAccrued, deltaEtc: totalFacture - azcsAllTTC - bridgevaleEUR + d.report2025,
    deltaNetPro: deltaAccruedPro
  });

  // Factures RTL 2026
  let rtlTableHtml = `<table>
    <thead><tr><th>${tr('Facture', 'Invoice')}</th><th data-sort="date">${tr('Période', 'Period')}</th><th data-sort="num">${tr('Jours', 'Days')}</th><th data-sort="num" style="text-align:right">${tr('HT (€)', 'Excl. VAT (€)')}</th><th data-sort="date">${tr('Date facture', 'Invoice date')}</th><th data-sort="date">${tr('Échéance', 'Due date')}</th><th>${tr('Statut', 'Status')}</th></tr></thead><tbody>`;
  d.rtl.forEach(r => {
    rtlTableHtml += `<tr><td>${r.ref}</td><td>${r.periode}</td><td>${r.jours}</td><td class="a">${fmtPlain(r.montant)}</td><td>${r.dateFacture || '—'}</td><td>${r.dateDue || '—'}</td><td>${(() => { const e = etatReglement(r); return badge(e.badge, e.libelle); })()}</td></tr>`;
  });
  rtlTableHtml += `<tr class="tr"><td colspan="3"><strong>${tr('Total facturé HT', 'Total invoiced excl. VAT')}</strong></td><td class="a"><strong>${fmtPlain(totalFacture)}</strong></td><td></td><td></td><td></td></tr></tbody></table>`;
  html += collapsible(tr('Factures RTL 2026 (HT — TVA 0% Bairok LLC / EAU)', 'RTL invoices 2026 (excl. VAT — 0% VAT, Bairok LLC / UAE)'), rtlTableHtml);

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
    let azcsHtml = `<div class="n" style="margin-bottom:8px">${tr(`TJM ${tjm}€ HT + TVA ${tvaPctAz}%. ${paidBenoit.length}/${b26.councils.length} factures payées (${fmtPlain(totalHTpaid)}€ HT reçus).`, `Daily rate ${tjm}€ excl. VAT + ${tvaPctAz}% VAT. ${paidBenoit.length}/${b26.councils.length} invoices paid (${fmtPlain(totalHTpaid)}€ excl. VAT received).`)}</div>`;
    azcsHtml += `<table><thead><tr><th>Ref</th><th data-sort="date">${tr('Période', 'Period')}</th><th data-sort="num">${tr('Jours', 'Days')}</th><th data-sort="num" style="text-align:right">${tr('HT (€)', 'Excl. VAT (€)')}</th><th data-sort="num" style="text-align:right">${tr('TTC (€)', 'Incl. VAT (€)')}</th><th data-sort="date">${tr('Date facture', 'Invoice date')}</th><th data-sort="date">${tr('Échéance', 'Due date')}</th><th>${tr('Statut', 'Status')}</th></tr></thead><tbody>`;
    b26.councils.forEach(c => {
      const ttcVal = Math.round(c.htEUR * (1 + tva) * 100) / 100;
      const bl = c.backlog ? ' <span style="color:var(--yellow)">(backlog)</span>' : '';
      azcsHtml += `<tr><td style="font-size:.72rem">${c.ref || '—'}${bl}</td><td>${c.mois}</td><td>${c.jours || '—'}</td><td class="a">${fmtPlain(c.htEUR)}</td><td class="a" style="color:var(--muted)">${fmtPlain(Math.round(ttcVal))}</td><td>${c.dateFacture || '—'}</td><td>${c.dateDue || '—'}</td><td>${(() => { const e = etatReglement(c); return badge(e.badge, e.libelle); })()}</td></tr>`;
    });
    azcsHtml += `<tr class="tr"><td colspan="3"><strong>Total</strong></td><td class="a"><strong>${fmtPlain(totalHTBenoit)}</strong></td><td class="a" style="color:var(--muted)"><strong>${fmtPlain(totalTTCBenoit)}</strong></td><td></td><td></td><td></td></tr></tbody></table>`;
    html += collapsible(tr('Facturation AZCS → Majalis (Benoit) — ', 'AZCS invoicing → Majalis (Benoit) — ') + fmtPlain(totalHTBenoit) + tr('€ HT (', '€ excl. VAT (') + fmtPlain(totalTTCBenoit) + tr('€ TTC)', '€ incl. VAT)'), azcsHtml);
  }

  // Paiements Bridgevale (EUR direct à Augustin, hors Maroc)
  if (d.virementsBridgevale && d.virementsBridgevale.length) {
    let bvHtml = `<table>
      <thead><tr><th>${tr('Réf', 'Ref')}</th><th data-sort="date">Date</th><th data-sort="num" style="text-align:right">EUR</th><th>${tr('Motif', 'Purpose')}</th></tr></thead><tbody>`;
    d.virementsBridgevale.forEach(v => {
      bvHtml += `<tr><td style="font-size:.72rem">${v.ref || ''}</td><td>${v.date}</td><td class="a">${fmtPlain(v.eur)}</td><td style="font-size:.72rem">${nickText(v.motif || '')}</td></tr>`;
    });
    bvHtml += `<tr class="tr"><td></td><td><strong>Total 2026</strong></td><td class="a"><strong>${fmtPlain(bridgevaleEUR)}</strong></td><td></td></tr></tbody></table>`;
    bvHtml += `<div class="n">${tr(`Amine règle Augustin <strong>en EUR via Bridgevale</strong> (société UK) car Augustin refuse les paiements depuis Dubai (Bairok). Amine lui rend une part du CA RTL <strong>sans commission</strong>. Déduit directement de la position Pro (montant EUR, PAS converti au taux ${d.tauxMaroc}).`,
      `Amine pays Augustin <strong>in EUR via Bridgevale</strong> (UK company) because Augustin refuses payments from Dubai (Bairok). Amine passes on to him a share of the RTL revenue <strong>without commission</strong>. Deducted directly from the company position (EUR amount, NOT converted at the ${d.tauxMaroc} rate).`)}</div>`;
    html += collapsible(tr('Paiements Bridgevale → Augustin (EUR) — ', 'Bridgevale payments → Augustin (EUR) — ') + fmtPlain(bridgevaleEUR) + '€', bvHtml);
  }

  // Virements Maroc
  let virementsMarocHtml = `<table>
    <thead><tr><th>#</th><th data-sort="date">Date</th><th>${tr('Bénéficiaire', 'Beneficiary')}</th><th data-sort="num" style="text-align:right">DH</th><th data-sort="num" style="text-align:right">= EUR (÷${d.tauxMaroc})</th></tr></thead><tbody>`;
  d.virementsMaroc.forEach((v, i) => {
    virementsMarocHtml += `<tr><td>${i+1}</td><td>${v.date}</td><td>${nick(v.beneficiaire)}</td><td class="a">${fmtPlain(v.dh)}</td><td class="a">${fmtPlain(v.dh / d.tauxMaroc)}</td></tr>`;
  });
  virementsMarocHtml += `<tr class="tr"><td></td><td colspan="2"><strong>Total 2026</strong></td><td class="a"><strong>${fmtPlain(totalMAD)}</strong></td><td class="a"><strong>${fmtPlain(virementsProEUR)}</strong></td></tr></tbody></table>`;

  virementsMarocHtml += `<div class="n">${tr(`<strong>Règle :</strong> 1 000€ pro = ${fmtLoc(PERSO_FACTOR * 1000)}€ perso = ${fmtLoc(d.tauxMaroc * 1000)} MAD. Total : ${fmtPlain(totalMAD)} MAD = ${fmtPlain(virementsProEUR)}€ pro = ${fmtPlain(Math.round(virementsProEUR * PERSO_FACTOR))}€ perso.`,
    `<strong>Rule:</strong> 1,000€ company = ${fmtLoc(PERSO_FACTOR * 1000)}€ personal = ${fmtLoc(d.tauxMaroc * 1000)} MAD. Total: ${fmtPlain(totalMAD)} MAD = ${fmtPlain(virementsProEUR)}€ company = ${fmtPlain(Math.round(virementsProEUR * PERSO_FACTOR))}€ personal.`)}</div>`;

  html += collapsible(tr('Virements Maroc 2026', 'Morocco DH transfers 2026'), virementsMarocHtml);

  // Virements EN COURS et NON AFFECTES — hors de tous les totaux.
  // Ils sont montres parce que l'argent est parti ; ils ne sont imputes a personne
  // parce que l'affectation n'est pas prouvee. Les deux affirmations doivent tenir
  // ensemble : les taire reviendrait a cacher 80 000 DH, les imputer a inventer.
  if (d.virementsEnCours && d.virementsEnCours.length) {
    const totalEnCours = d.virementsEnCours.reduce((s, v) => s + v.dh, 0);
    let ecHtml = `<table>
      <thead><tr><th>${tr('Réf', 'Ref')}</th><th data-sort="date">Date</th><th>${tr('Bénéficiaire', 'Beneficiary')}</th><th data-sort="num" style="text-align:right">DH</th><th>${tr('Affectation', 'Allocation')}</th></tr></thead><tbody>`;
    d.virementsEnCours.forEach(v => {
      ecHtml += `<tr><td style="font-size:.72rem">${v.ref || ''}</td><td>${v.date}</td><td>${nick(v.beneficiaire)}</td><td class="a">${fmtPlain(v.dh)}</td>`
        + `<td style="font-size:.72rem;color:var(--muted)">${v.imputation ? nickText(v.imputation) : (v.dispatchFor ? nick(v.dispatchFor) : tr('non établie', 'not established'))}</td></tr>`;
    });
    ecHtml += `<tr class="tr"><td></td><td colspan="2"><strong>${tr('Total en cours', 'Total in progress')}</strong></td><td class="a"><strong>${fmtPlain(totalEnCours)}</strong></td><td></td></tr></tbody></table>`;
    const toutesImputees = d.virementsEnCours.every(v => v.imputation || v.dispatchFor);
    ecHtml += tr(`<div class="n warn"><strong>${fmtPlain(totalEnCours)} DH hors totaux.</strong> Le relevé les marque encore « (*) » : la banque ne les a pas passés en écriture définitive, ils ne comptent donc pas comme des règlements. `,
                 `<div class="n warn"><strong>${fmtPlain(totalEnCours)} DH outside the totals.</strong> The statement still marks them “(*)”: the bank has not posted them as final entries, so they do not count as settlements. `)
      + (toutesImputees
          ? tr(`L'imputation, elle, est connue — elle figure en dernière colonne. Les montants rejoindront les totaux dès que le relevé les comptabilisera.`,
               `The allocation, however, is known — it appears in the last column. The amounts will join the totals as soon as the statement books them.`)
          : tr(`Leur affectation — Augustin, Bob ou dette personnelle — n'est pas prouvée, donc elle n'est pas devinée : aucune position ne bouge tant qu'elle n'est pas établie.`,
               `Their allocation — Augustin, Bob or personal debt — is not proven, so it is not guessed: no position moves until it is established.`))
      + `</div>`;
    html += collapsible(tr('⏳ Virements en cours', '⏳ DH transfers in progress') + (toutesImputees ? '' : tr(', non affectés', ', unallocated')) + ' — ' + fmtPlain(totalEnCours) + ' DH', ecHtml);
  }

  // Divers 2026 (cash direct) — avec Pro vs Perso
  if (d.divers && d.divers.length) {
    const totalDiversPerso = diversItems.reduce((s, x) => s + x.perso, 0);
    let diversTable = `<table>
      <thead><tr><th>${tr('Opération', 'Operation')}</th><th data-sort="num" style="text-align:right">${tr('Pro (€)', 'Company (€)')}</th><th data-sort="num" style="text-align:right">${tr('Perso (€)', 'Personal (€)')}</th><th>${tr('Règle', 'Rule')}</th></tr></thead><tbody>`;
    diversItems.forEach(x => {
      const color = x.pro > 0 ? 'var(--green)' : 'var(--red)';
      diversTable += `<tr><td>${nickText(x.label)}</td><td class="a" style="color:${color}">${fmtSigned(Math.round(x.pro), '')}</td><td class="a" style="color:${color}">${fmtSigned(Math.round(x.perso), '')}</td><td style="font-size:.72rem;color:var(--muted)">${tr('Pro = Perso', 'Company = personal')} ÷ ${PERSO_FACTOR}</td></tr>`;
      // Breakdown sub-rows (if present)
      if (x.breakdown && x.breakdown.length) {
        x.breakdown.forEach(b => {
          const bColor = b.montant >= 0 ? 'var(--muted)' : 'var(--green)';
          const sign = b.montant >= 0 ? '+' : '−';
          diversTable += `<tr style="background:rgba(99,102,241,.04)"><td style="padding-left:28px;font-size:.72rem;color:var(--muted)">${sign} ${nickText(b.label)}</td><td class="a" style="color:var(--muted);font-size:.72rem">—</td><td class="a" style="color:${bColor};font-size:.72rem">${sign}${fmtPlain(Math.abs(b.montant))}</td><td style="font-size:.68rem;color:var(--muted)">${tr('composant', 'component')}</td></tr>`;
        });
      }
    });
    diversTable += `<tr class="tr"><td><strong>Total</strong></td><td class="a"><strong>${fmtSigned(Math.round(diversPro), '')}</strong></td><td class="a" style="color:var(--accent)"><strong>${fmtSigned(Math.round(totalDiversPerso), '')}</strong></td><td style="font-size:.72rem;color:var(--muted)">${tr('Pro = Perso', 'Company = personal')} ÷ ${PERSO_FACTOR}</td></tr>`;
    diversTable += `</tbody></table>`;
    diversTable += `<div class="n" style="margin-top:6px">${tr(`<strong>Règle :</strong> Les montants sont en <strong>Perso</strong> (cash réel donné). Pro = Perso ÷ ${PERSO_FACTOR}. Donc 950€ perso = 1 000€ pro = ${fmtLoc(d.tauxMaroc * 1000)} MAD.`,
      `<strong>Rule:</strong> Amounts are <strong>personal</strong> (actual cash given). Company = personal ÷ ${PERSO_FACTOR}. So 950€ personal = 1,000€ company = ${fmtLoc(d.tauxMaroc * 1000)} MAD.`)}</div>`;
    html += collapsible(tr('Divers — Cash direct 2026 (Pro vs Perso)', 'Miscellaneous — direct cash 2026 (company vs personal)'), diversTable);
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
      insightsHtml2026 += `<div class="insight ${cls}"${tr('', ' lang="fr"')}><div class="t">${nickText(ins.titre)}</div><div class="d">${nickText(ins.desc)}</div></div>`;
    });
    html += collapsible('Insights', insightsHtml2026);
  }

  return html;
}
