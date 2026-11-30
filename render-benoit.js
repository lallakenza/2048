// ============================================================
// RENDER-BENOIT.JS — Generic Benoit rendering (2025 & 2026)
// ============================================================

// ---- BENOIT ALL ----
function renderBenoitAll() {
  let html = yearToggle3('Ba', 0);
  html += `<h2 style="font-size:1.05rem;margin-bottom:18px">${tr('Benoit — Vue combinée 2025 / 2026', 'Benoit — combined view 2025 / 2026')}</h2>`;
  html += `<div style="margin-bottom:30px;padding-bottom:20px;border-bottom:2px solid var(--border)">`;
  html += renderBenoit2026(true);
  html += `</div>`;
  html += renderBenoit2025(true);
  return html;
}

// ---- Convenience wrappers ----
function renderBenoit2025(embedded) {
  return renderBenoitYear('benoit2025', { embedded, year: 2025, report: 0 });
}

function renderBenoit2026(embedded) {
  // Uses shared computeBenoitSolde() for report — single source of truth
  const { report25 } = computeBenoitSolde();
  return renderBenoitYear('benoit2026', { embedded, year: 2026, report: report25 });
}

// ============================================================
// GENERIC BENOIT YEAR RENDERER
// ============================================================
function renderBenoitYear(dataKey, opts = {}) {
  const { embedded = false, year = 2025, report = 0 } = opts;
  const d = DATA[dataKey];
  const rate = d.commissionRate || 0;
  const ratePct = Math.round(rate * 100);  // e.g. 10 for 0.10
  const netPct = 100 - ratePct;            // e.g. 90
  const tvaRate = d.tvaRate || 0;
  const tvaPct = Math.round(tvaRate * 100); // e.g. 21

  // Detect if this is a clôture year (no statut field) or en-cours
  const isClotured = !d.councils[0]?.statut;
  const dateField = isClotured ? 'date' : 'mois';
  const dateLabel = isClotured ? tr('Date EBS', 'EBS date') : tr('Mois', 'Month');
  const hasRef = d.councils.some(m => m.ref);

  // ---- Compute per-transaction ----
  const transactions = d.councils.map(m => {
    const taux = m.tauxApplique || 0;
    const dh = taux ? Math.round(m.htEUR * taux) : 0;
    const delta = m.tauxMarche && taux ? taux - m.tauxMarche : null;
    const gainFX = m.tauxMarche && taux ? Math.round(m.htEUR * (m.tauxMarche - taux)) : (m.tauxMarche ? 0 : null);
    const commission = Math.round(dh * rate);
    const netBenoit = dh - commission;
    return { ...m, dh, delta, gainFX, commission, netBenoit };
  });

  // ---- Totals ----
  const totalHTEUR = sum(transactions, 'htEUR');
  const totalDH = sum(transactions, 'dh');
  const totalCommission = sum(transactions, 'commission');
  const totalNetBenoit = sum(transactions, 'netBenoit');
  const totalGainFX = sum(transactions, t => t.gainFX || 0);
  const totalPaye = sum(d.virements, 'dh');

  // For en-cours: only paid transactions count in reconciliation
  const paidTransactions = isClotured ? transactions : transactions.filter(t => t.statut === 'ok');
  const totalDHPaid = sum(paidTransactions, 'dh');
  const totalNetPaid = sum(paidTransactions, 'netBenoit');
  const totalCommPaid = sum(paidTransactions, 'commission');

  // Reconciliation
  const soldeDu = report + totalNetPaid;
  const solde = soldeDu - totalPaye;
  const totalGains = totalCommission + totalGainFX;

  // ---- HTML BUILD ----
  let html = embedded ? '' : yearToggle3('Ba', year);

  // Title
  html += `<h2 style="font-size:1.05rem;margin-bottom:6px"${tr('', ' lang="fr"')}>${d.title}</h2>`;
  if (!isClotured) {
    // En-cours: show report in subtitle
    const subtitleExtra = window.PRIV
      ? tr(`Report ${year - 1} : ${fmtSigned(report, 'DH')} (dû à Benoit). Réconciliation sur paiements Councils reçus uniquement.`,
           `Carried forward from ${year - 1}: ${fmtSigned(report, 'DH')} (owed to Benoit). Reconciliation on Councils payments received only.`)
      : tr(`Report ${year - 1} : ${fmtSigned(report, 'DH')} (dû à Benoit).`,
           `Carried forward from ${year - 1}: ${fmtSigned(report, 'DH')} (owed to Benoit).`);
    html += `<p style="color:var(--muted);font-size:.8rem;margin-bottom:18px">${subtitleExtra}</p>`;
  } else {
    html += `<p style="color:var(--muted);font-size:.8rem;margin-bottom:18px"${tr('', ' lang="fr"')}>${nickText(d.subtitle)}</p>`;
  }

  // ---- HERO CARD ----
  const heroColor = solde > 0 ? 'yellow' : 'green';
  const heroMsg = solde > 0 ? tr('Amine doit payer Benoit', 'Amine owes Benoit') : solde < 0 ? tr('Benoit a un excédent', 'Benoit has a surplus') : tr('Soldé — aucune action', 'Settled — no action needed');
  html += `<div class="hero-card" style="border-color:var(--${heroColor})">
    <div class="hero-label">${tr('Position actuelle', 'Current position')}</div>
    <div class="hero-value ${heroColor}">${fmtSigned(solde, 'DH')}</div>
    <div class="hero-who" style="color:var(--${heroColor})">${heroMsg}</div>
    ${bandeauConvention('contrepartie', 'Benoit')}
    <div class="hero-detail">${isClotured ? tr('Clôture ' + year, 'Closed ' + year) : tr('En cours ' + year + ' · Basé sur ' + paidTransactions.length + ' factures payées', 'In progress ' + year + ' · Based on ' + paidTransactions.length + ' paid invoice(s)')}</div>
  </div>`;

  // ---- Summary row ----
  if (isClotured) {
    html += `<div class="summary-row">
      <div class="summary-item"><div class="sl">${tr(`Dû à Benoit (${netPct}%)`, `Owed to Benoit (${netPct}%)`)}</div><div class="sv" style="color:var(--accent)">${fmtPlain(totalNetBenoit)} DH</div></div>
      <div class="summary-item"><div class="sl">${tr('Payé en DH', 'Paid in DH')}</div><div class="sv" style="color:var(--green)">${fmtPlain(totalPaye)} DH</div><div class="sd">${d.virements.length} ${tr('virement(s)', 'transfer(s)')}</div></div>
      ${window.PRIV ? `<div class="summary-item"><div class="sl">${tr('Gains Amine', 'Amine’s gains')}</div><div class="sv" style="color:var(--green)">${fmtPlain(totalGains)} DH</div><div class="sd">${tr('FX + Commission', 'FX + commission')}</div></div>` : ''}
    </div>`;
  } else {
    html += `<div class="summary-row">
      <div class="summary-item"><div class="sl">${tr(`Report ${year - 1}`, `Carried forward from ${year - 1}`)}</div><div class="sv" style="color:var(--yellow)">${fmtSigned(report, 'DH')}</div><div class="sd">${tr(`Reste dû de ${year - 1}`, `Still owed from ${year - 1}`)}</div></div>
      <div class="summary-item"><div class="sl">${tr(`Councils payé (net −${ratePct}%)`, `Councils paid (net −${ratePct}%)`)}</div><div class="sv" style="color:var(--accent)">${fmtPlain(totalNetPaid)} DH</div><div class="sd">${paidTransactions.length} ${tr('factures', 'invoice(s)')}</div></div>
      <div class="summary-item"><div class="sl">${tr('Payé DH', 'Paid in DH')}</div><div class="sv" style="color:var(--green)">${fmtPlain(totalPaye)} DH</div><div class="sd">${d.virements.length} ${tr('virement(s)', 'transfer(s)')}</div></div>
    </div>`;
  }

  // ---- Councils table ----
  const tableTitle = isClotured
    ? tr(`Paiements Councils HT ${year} — convertis en DH`, `Councils payments excl. VAT ${year} — converted to DH`)
    : tr(`Paiements Councils ${year} — convertis en DH`, `Councils payments ${year} — converted to DH`);

  let councilsTableHtml = '';
  if (tvaRate) councilsTableHtml += `<div class="n" style="margin-bottom:8px">${tr(`AZCS → Majalis. Augustin reçoit les paiements <strong>TTC</strong> (TVA ${tvaPct}%) en Belgique — on comptabilise en <strong>HT</strong>.`, `AZCS → Majalis. Augustin receives the payments <strong>incl. VAT</strong> (VAT ${tvaPct}%) in Belgium — they are recorded <strong>excl. VAT</strong>.`)}</div>`;

  if (window.PRIV) {
    const privTitle = tableTitle.replace(tr('convertis en DH', 'converted to DH'), tr('convertis en DH (taux appliqué vs marché)', 'converted to DH (applied vs market rate)'));
    const ttcHeader = tvaRate ? `<th data-sort="num" style="text-align:right">${tr('TTC (€)', 'Incl. VAT (€)')}</th>` : '';
    const refHeader = hasRef ? '<th>Ref</th>' : '';
    councilsTableHtml += `<table>
      <thead><tr>${isClotured ? '<th>#</th>' : ''}${refHeader}<th data-sort="date">${dateLabel}</th><th data-sort="num" style="text-align:right">${tr('HT (€)', 'Excl. VAT (€)')}</th>${ttcHeader}<th data-sort="num" style="text-align:right">${tr('Taux appliqué', 'Applied rate')}</th><th data-sort="num" style="text-align:right">${tr('Taux marché', 'Market rate')}</th><th data-sort="num" style="text-align:right">${tr('Δ taux', 'Δ rate')}</th><th data-sort="num" style="text-align:right">= DH</th><th data-sort="num" style="text-align:right">${tr('Gain FX (DH)', 'FX gain (DH)')}</th><th data-sort="num" style="text-align:right">Commission ${ratePct}%</th><th data-sort="num" style="text-align:right">${tr('Net Benoit (DH)', 'Net to Benoit (DH)')}</th><th></th></tr></thead><tbody>`;
    transactions.forEach((t, i) => {
      const dateVal = t[dateField];
      const ttc = tvaRate ? Math.round(t.htEUR * (1 + tvaRate) * 100) / 100 : null;
      const ttcCell = tvaRate ? `<td class="a" style="color:var(--muted)">${fmtPlain(Math.round(ttc))}</td>` : '';
      const refCell = hasRef ? `<td style="font-size:.72rem">${t.ref || ''}${t.backlog ? ' <span style="color:var(--yellow)">(backlog)</span>' : ''}</td>` : '';
      const statusCell = isClotured
        ? badge('ok', '✓ EBS')
        : (() => { const e = etatReglement(t); return badge(e.badge, e.libelle); })();
      councilsTableHtml += `<tr>${isClotured ? `<td>${i+1}</td>` : ''}${refCell}<td>${dateVal}</td><td class="a">${fmtPlain(t.htEUR)}</td>${ttcCell}<td class="a">${fmtRate(t.tauxApplique)}</td><td class="a">${t.tauxMarche ? fmtRate(t.tauxMarche) : '—'}</td><td class="a"${t.delta !== null ? ' style="color:var(--green)"' : ''}>${t.delta !== null ? fmtDelta(t.delta) : '—'}</td><td class="a">${fmtPlain(t.dh)}</td><td class="a"${t.gainFX !== null ? ' style="color:var(--green)"' : ''}>${t.gainFX !== null ? fmtSigned(t.gainFX, '') : '—'}</td><td class="a">${fmtPlain(t.commission)}</td><td class="a">${fmtPlain(t.netBenoit)}</td><td>${statusCell}</td></tr>`;
    });
    {
      const totalTTC = tvaRate ? Math.round(totalHTEUR * (1 + tvaRate)) : null;
      const ttcTotalCell = tvaRate ? `<td class="a" style="color:var(--muted)"><strong>${fmtPlain(totalTTC)}</strong></td>` : '';
      councilsTableHtml += `<tr class="tr">${isClotured ? '<td></td>' : ''}${hasRef ? '<td></td>' : ''}<td><strong>Total</strong></td><td class="a"><strong>${fmtPlain(totalHTEUR)}</strong></td>${ttcTotalCell}<td></td><td></td><td></td><td class="a"><strong>${fmtPlain(totalDH)}</strong></td><td class="a" style="color:var(--green)"><strong>${fmtSigned(totalGainFX, '')}</strong></td><td class="a"><strong>${fmtPlain(totalCommission)}</strong></td><td class="a"><strong>${fmtPlain(totalNetBenoit)}</strong></td><td></td></tr>`;
    }
    councilsTableHtml += `</tbody></table>`;
  } else {
    const ttcHeader2 = tvaRate ? `<th data-sort="num" style="text-align:right">${tr('TTC (€)', 'Incl. VAT (€)')}</th>` : '';
    const refHeader2 = hasRef ? '<th>Ref</th>' : '';
    councilsTableHtml += `<table>
      <thead><tr>${isClotured ? '<th>#</th>' : ''}${refHeader2}<th data-sort="date">${dateLabel}</th><th data-sort="num" style="text-align:right">${tr('HT (€)', 'Excl. VAT (€)')}</th>${ttcHeader2}<th data-sort="num" style="text-align:right">${tr('Taux appliqué', 'Applied rate')}</th><th data-sort="num" style="text-align:right">= DH</th><th data-sort="num" style="text-align:right">Commission ${ratePct}%</th><th data-sort="num" style="text-align:right">${tr('Net Benoit (DH)', 'Net to Benoit (DH)')}</th><th></th></tr></thead><tbody>`;
    transactions.forEach((t, i) => {
      const dateVal = t[dateField];
      const ttc2 = tvaRate ? Math.round(t.htEUR * (1 + tvaRate) * 100) / 100 : null;
      const ttcCell2 = tvaRate ? `<td class="a" style="color:var(--muted)">${fmtPlain(Math.round(ttc2))}</td>` : '';
      const refCell2 = hasRef ? `<td style="font-size:.72rem">${t.ref || ''}${t.backlog ? ' <span style="color:var(--yellow)">(backlog)</span>' : ''}</td>` : '';
      const statusCell = isClotured
        ? badge('ok', '✓ EBS')
        : (() => { const e = etatReglement(t); return badge(e.badge, e.libelle); })();
      councilsTableHtml += `<tr>${isClotured ? `<td>${i+1}</td>` : ''}${refCell2}<td>${dateVal}</td><td class="a">${fmtPlain(t.htEUR)}</td>${ttcCell2}<td class="a">${fmtRate(t.tauxApplique)}</td><td class="a">${fmtPlain(t.dh)}</td><td class="a">${fmtPlain(t.commission)}</td><td class="a">${fmtPlain(t.netBenoit)}</td><td>${statusCell}</td></tr>`;
    });
    {
      const totalTTC2 = tvaRate ? Math.round(totalHTEUR * (1 + tvaRate)) : null;
      const ttcTotalCell2 = tvaRate ? `<td class="a" style="color:var(--muted)"><strong>${fmtPlain(totalTTC2)}</strong></td>` : '';
      councilsTableHtml += `<tr class="tr">${isClotured ? '<td></td>' : ''}${hasRef ? '<td></td>' : ''}<td><strong>Total</strong></td><td class="a"><strong>${fmtPlain(totalHTEUR)}</strong></td>${ttcTotalCell2}<td></td><td class="a"><strong>${fmtPlain(totalDH)}</strong></td><td class="a"><strong>${fmtPlain(totalCommission)}</strong></td><td class="a"><strong>${fmtPlain(totalNetBenoit)}</strong></td><td></td></tr>`;
    }
    councilsTableHtml += `</tbody></table>`;
  }

  const privTitle = tableTitle.replace(tr('convertis en DH', 'converted to DH'), tr('convertis en DH (taux appliqué vs marché)', 'converted to DH (applied vs market rate)'));
  html += collapsible(window.PRIV ? privTitle : tableTitle, councilsTableHtml);

  // ---- Virements ----
  if (d.virements.length > 0) {
    let virementsHtml = `<table>
      <thead><tr><th>#</th><th data-sort="date">Date</th><th>${tr('Bénéficiaire', 'Beneficiary')}</th><th data-sort="num" style="text-align:right">DH</th><th>${tr('Motif', 'Reference')}</th></tr></thead><tbody>`;
    d.virements.forEach((v, i) => {
      virementsHtml += `<tr><td>${i+1}</td><td>${v.date}</td><td>${nick(v.beneficiaire)}</td><td class="a">${fmtPlain(v.dh)}</td><td>${nickText(v.motif || '')}</td></tr>`;
    });
    virementsHtml += `<tr class="tr"><td></td><td colspan="2"><strong>${tr('Total payé', 'Total paid')} ${year}</strong></td><td class="a"><strong>${fmtPlain(totalPaye)}</strong></td><td></td></tr></tbody></table>`;
    html += collapsible(tr(`Virements DH → Benoit ${year}`, `DH transfers → Benoit ${year}`), virementsHtml);
  }

  // ---- Réconciliation ----
  let recoHtml = '';
  if (isClotured) {
    recoHtml += `<table>
      <thead><tr><th>${tr('Ligne', 'Line')}</th><th style="text-align:right">DH</th><th>${tr('Détail', 'Detail')}</th></tr></thead><tbody>
      <tr><td>${tr('Councils HT total (taux appliqué)', 'Councils total excl. VAT (applied rate)')}</td><td class="a">${fmtPlain(totalDH)}</td><td>${transactions.length} ${tr('paiements EBS × taux appliqué', 'EBS payment(s) × applied rate')}</td></tr>
      <tr><td>Commission ${ratePct}%</td><td class="a" style="color:var(--yellow)">−${fmtPlain(totalCommission)}</td><td>${tr('Retenue par Amine', 'Retained by Amine')}</td></tr>
      <tr><td><strong>${tr('Net dû à Benoit', 'Net owed to Benoit')}</strong></td><td class="a"><strong>${fmtPlain(totalNetBenoit)}</strong></td><td></td></tr>
      <tr><td>${tr('Total virements DH', 'Total DH transfers')}</td><td class="a" style="color:var(--green)">−${fmtPlain(totalPaye)}</td><td>${d.virements.length} ${tr('virement(s)', 'transfer(s)')}</td></tr>
      <tr class="tr"><td><strong>${tr(`Solde → Report ${year + 1}`, `Balance → carried forward to ${year + 1}`)}</strong></td><td class="a" style="color:var(--yellow)"><strong>${fmtSigned(solde, 'DH')}</strong></td><td>${solde > 0 ? tr('Amine doit encore ' + fmtPlain(solde) + ' DH à Benoit → carryforward ' + (year + 1), 'Amine still owes Benoit ' + fmtPlain(solde) + ' DH → carried forward to ' + (year + 1)) : tr('Soldé', 'Settled')}</td></tr>
      </tbody></table>`;
  } else {
    recoHtml += `<table>
      <thead><tr><th>${tr('Ligne', 'Line')}</th><th style="text-align:right">DH</th><th>${tr('Détail', 'Detail')}</th></tr></thead><tbody>
      <tr><td>${tr(`Report ${year - 1}`, `Carried forward from ${year - 1}`)}</td><td class="a" style="color:var(--yellow)">${fmtSigned(report, '')}</td><td>${tr(`Solde clôture ${year - 1} (dû à Benoit)`, `${year - 1} closing balance (owed to Benoit)`)}</td></tr>
      <tr><td>${tr(`Councils HT payé ${year}`, `Councils paid excl. VAT ${year}`)}</td><td class="a">${fmtPlain(totalDHPaid)}</td><td>${paidTransactions.length} ${tr('paiement(s) reçu(s)', 'payment(s) received')}</td></tr>
      <tr><td>Commission ${ratePct}%</td><td class="a" style="color:var(--yellow)">−${fmtPlain(totalCommPaid)}</td><td>${tr('Retenue par Amine', 'Retained by Amine')}</td></tr>
      <tr><td><strong>${tr('Total dû à Benoit', 'Total owed to Benoit')}</strong></td><td class="a"><strong>${fmtPlain(soldeDu)}</strong></td><td>${tr('Report + net Councils payé', 'Carried forward + net Councils paid')}</td></tr>
      <tr><td>${tr(`Virements DH ${year}`, `DH transfers ${year}`)}</td><td class="a" style="color:var(--green)">−${fmtPlain(totalPaye)}</td><td>${d.virements.length} ${tr('virement(s)', 'transfer(s)')}</td></tr>
      <tr class="tr"><td><strong>${tr(`Solde ${year}`, `Balance ${year}`)}</strong></td><td class="a" style="color:${solde > 0 ? 'var(--yellow)' : 'var(--green)'}"><strong>${fmtSigned(solde, '')}</strong></td><td>${solde > 0 ? tr('Amine doit encore ' + fmtPlain(solde) + ' DH à Benoit', 'Amine still owes Benoit ' + fmtPlain(solde) + ' DH') : solde < 0 ? tr('Benoit a un excédent de ' + fmtPlain(Math.abs(solde)) + ' DH', 'Benoit has a surplus of ' + fmtPlain(Math.abs(solde)) + ' DH') : tr('Soldé', 'Settled')}</td></tr>
      </tbody></table>`;
    // Footer notes from data (if any)
    if (d.notes) {
      d.notes.forEach(n => { recoHtml += `<div class="n"${tr('', ' lang="fr"')}>${nickText(n)}</div>`; });
    }
  }
  html += collapsible(`${tr(`Réconciliation Benoit ${year}`, `Benoit reconciliation ${year}`)}${!isClotured ? tr(' (payé uniquement)', ' (paid only)') : ''}`, recoHtml);

  // ---- PRIV: Consolidation gains (clôture only) ----
  if (window.PRIV && isClotured) {
    let gainsHtml = `<table>
      <thead><tr><th>${tr('Source du gain', 'Gain source')}</th><th data-sort="num" style="text-align:right">DH</th><th>${tr('Détail', 'Detail')}</th></tr></thead><tbody>
      <tr><td><strong>Commission ${ratePct}%</strong></td><td class="a" style="color:var(--green)">${fmtSigned(totalCommission, '')}</td><td>${tr(`${ratePct}% sur ${fmtPlain(totalDH)} DH de Councils HT`, `${ratePct}% of ${fmtPlain(totalDH)} DH of Councils excl. VAT`)}</td></tr>
      <tr><td><strong>${tr('Gain FX (Δ taux)', 'FX gain (Δ rate)')}</strong></td><td class="a" style="color:var(--green)">${fmtSigned(totalGainFX, '')}</td><td>${tr(`Taux appliqué inférieur au marché sur ${transactions.length} transactions`, `Applied rate below market on ${transactions.length} transaction(s)`)}</td></tr>
      <tr class="tr"><td><strong>${tr('Total gains Amine', 'Amine’s total gains')}</strong></td><td class="a" style="color:var(--green)"><strong>${fmtSigned(totalGains, '')}</strong></td><td></td></tr>
      </tbody></table>`;

    const gainDetails = transactions.map((t, i) => `#${i+1} ${fmtSigned(t.gainFX || 0, '')} DH (Δ ${fmtDelta(t.delta)})`).join(' · ');
    gainsHtml += `<div class="n ok"><strong>${tr('Gains FX par transaction :', 'FX gains per transaction:')}</strong> ${gainDetails}${tr(`. Le taux appliqué est systématiquement inférieur au taux marché, générant un gain FX de <strong>${fmtPlain(totalGainFX)} DH</strong> en plus de la commission.`, `. The applied rate is consistently below the market rate, generating an FX gain of <strong>${fmtPlain(totalGainFX)} DH</strong> on top of the commission.`)}</div>`;
    html += collapsible(tr(`Consolidation des gains Amine — Benoit ${year}`, `Amine’s consolidated gains — Benoit ${year}`), gainsHtml);
  }

  return html;
}
