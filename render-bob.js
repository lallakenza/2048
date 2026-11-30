// ============================================================
// RENDER-BOB.JS — Bob (Bob) rendering — 2026 en-cours
//
// MODÈLE :
//   Amine facture Bob via Bridgevale Consulting (société UK). Flux
//   international HT (Bob basé en Belgique, Bridgevale au UK) → PAS de TVA.
//   Augustin (Augustin = alias "Augustin") récupère les fonds et les dispatche
//   temporairement à Bob, en attendant qu'il ait son propre compte.
//
//   MODÈLE DE COMMISSION (revu 09/08/2026) — deux étages INDÉPENDANTS :
//     1) Amine retient 10 % sur les montants reçus de Molenbeck. C'est la SEULE
//        retenue qui entre dans les soldes → net dû = brut DH − 10 %.
//     2) Amine verse ce net EN DIRHAMS à Augustin, on behalf of Bob. Augustin
//        prélève ensuite SA commission de gestion (3 %) en retransmettant en
//        euros. Cet étage est une affaire Augustin↔Bob : il n'apparaît dans
//        AUCUN solde d'Amine (ni Bob, ni Augustin), seulement en info PRIV.
//
//   Tracking comme Benoit : factures HT en €, converties en DH au tauxApplique
//   de chaque ligne, payées en DH (virements). Relation récente → report = 0.
//
//   PRIV (BINGA) injecte tauxMarche par facture → gain FX (visible Amine only).
//   En vue Bob (EPONGE) et en TIGRE, window.PRIV = false → pas de colonnes FX.
// ============================================================

function renderBob() {
  return renderBob2026();
}

function renderBob2026() {
  const d = DATA.bob2026;
  const year = 2026;
  const report = d.report2025 || 0;

  const rA = d.commissionAmineRate || 0;     // 0.10
  const rM = d.commissionAugustinRate || 0;  // 0.03
  const pctA = Math.round(rA * 100);
  const pctM = Math.round(rM * 100);

  const councils = d.councils || [];
  const virements = d.virements || [];
  const hasRef = councils.some(m => m.ref);

  // ---- Position & breakdown : SOURCE UNIQUE (render-helpers.computeBobSolde) ----
  // Même formule qu'avant, calculée à un seul endroit (dashboard + tab convergent).
  const bobData = computeBobSolde();
  const transactions    = bobData.transactions;
  const paid            = transactions.filter(t => t.statut === 'ok'); // pour .length uniquement
  const totalDHPaid     = bobData.totalDHPaid;
  const totalCommAPaid  = bobData.totalCommAPaid;
  const totalCommMPaid  = bobData.totalCommMPaid;
  const totalNetPaid    = bobData.netPaid;
  const totalGainFXPaid = bobData.totalGainFXPaid;
  const totalPaye       = bobData.totalPaye;

  const soldeDu = report + totalNetPaid;
  const solde   = bobData.solde;

  // ---- HEADER ----
  let html = '';
  html += `<h2 style="font-size:1.05rem;margin-bottom:6px"${tr('', ' lang="fr"')}>${d.title}</h2>`;
  html += `<p style="color:var(--muted);font-size:.8rem;margin-bottom:18px">${tr(`Report ${year - 1} : ${fmtSigned(report, 'DH')} (relation récente). Facturé via Bridgevale Consulting — flux international HT (pas de TVA). Retenue Amine ${pctA} % sur les montants reçus de Molenbeck. Le solde est versé en DH à Augustin (on behalf of Bob) ; Augustin prélève ensuite sa propre commission de gestion de ${pctM} % en retransmettant en euros — hors livres d'Amine. Réconciliation sur Councils payés uniquement.`,
    `Carried forward from ${year - 1}: ${fmtSigned(report, 'DH')} (recent relationship). Invoiced via Bridgevale Consulting — international flow excl. VAT (no VAT). Amine’s retention: ${pctA}% of amounts received from Molenbeck. The balance is paid in DH to Augustin (on behalf of Bob); Augustin then takes his own ${pctM}% management commission when passing it on in euros — outside Amine’s books. Reconciliation on Councils paid only.`)}</p>`;

  // ---- HERO CARD ----
  const heroColor = solde > 0 ? 'yellow' : 'green';
  const heroMsg = solde > 0 ? tr('Amine doit payer Bob', 'Amine owes Bob') : solde < 0 ? tr('Bob a un excédent', 'Bob has a surplus') : tr('Soldé — aucune action', 'Settled — no action needed');
  html += `<div class="hero-card" style="border-color:var(--${heroColor})">
    <div class="hero-label">${tr('Position actuelle', 'Current position')}</div>
    <div class="hero-value ${heroColor}">${fmtSigned(solde, 'DH')}</div>
    <div class="hero-who" style="color:var(--${heroColor})">${heroMsg}</div>
    ${bandeauConvention('contrepartie', 'Bob')}
    <div class="hero-detail">${tr(`En cours ${year} · Basé sur ${paid.length} facture(s) payée(s)`, `In progress ${year} · Based on ${paid.length} paid invoice(s)`)}</div>
  </div>`;

  // ---- EMPTY STATE ----
  if (councils.length === 0) {
    html += `<div class="n" style="margin-top:14px">${tr(`Aucune facture enregistrée pour l'instant. La structure est en place — les Councils et virements s'afficheront ici dès qu'ils seront ajoutés dans <code>encrypt.js</code> (bloc <code>bob2026</code>).`, `No invoice recorded yet. The structure is in place — Councils and transfers will appear here once they are added to <code>encrypt.js</code> (<code>bob2026</code> block).`)}</div>`;
    if (d.notes) {
      let notesHtml = d.notes.map(n => `<div class="n"${tr('', ' lang="fr"')}>${nickText(n)}</div>`).join('');
      html += collapsible(`Notes — Bob ${year}`, notesHtml);
    }
    return html;
  }

  // ---- Summary row ----
  html += `<div class="summary-row">
    <div class="summary-item"><div class="sl">${tr(`Report ${year - 1}`, `Carried forward from ${year - 1}`)}</div><div class="sv" style="color:var(--yellow)">${fmtSigned(report, 'DH')}</div><div class="sd">${tr(`Reste dû de ${year - 1}`, `Still owed from ${year - 1}`)}</div></div>
    <div class="summary-item"><div class="sl">${tr(`Councils payé (net −${pctA} %)`, `Councils paid (net −${pctA}%)`)}</div><div class="sv" style="color:var(--accent)">${fmtPlain(totalNetPaid)} DH</div><div class="sd">${paid.length} ${tr('facture(s)', 'invoice(s)')}</div></div>
    <div class="summary-item"><div class="sl">${tr('Payé DH', 'Paid in DH')}</div><div class="sv" style="color:var(--green)">${fmtPlain(totalPaye)} DH</div><div class="sd">${virements.length} ${tr('virement(s)', 'transfer(s)')}</div></div>
  </div>`;

  // ---- Councils table ----
  const refHeader = hasRef ? '<th>Ref</th>' : '';
  let councilsTableHtml = `<div class="n" style="margin-bottom:8px">${tr(`Bridgevale Consulting facture Bob en <strong>HT</strong> (flux international, pas de TVA). Conversion en DH au taux appliqué. Retenue Amine : ${pctA} %. La commission de gestion d'Augustin (${pctM} %) est prélevée en aval, entre lui et Bob — elle n'apparaît pas ici.`, `Bridgevale Consulting invoices Bob <strong>excl. VAT</strong> (international flow, no VAT). Converted to DH at the applied rate. Amine’s retention: ${pctA}%. Augustin’s management commission (${pctM}%) is taken downstream, between him and Bob — it does not appear here.`)}</div>`;
  councilsTableHtml += `<table>
    <thead><tr>${refHeader}<th data-sort="date">${tr('Mois', 'Month')}</th><th data-sort="num" style="text-align:right">${tr('HT (€)', 'Excl. VAT (€)')}</th><th data-sort="num" style="text-align:right">${tr('Taux appliqué', 'Applied rate')}</th>${window.PRIV ? `<th data-sort="num" style="text-align:right">${tr('Taux marché', 'Market rate')}</th><th data-sort="num" style="text-align:right">${tr('Δ taux', 'Δ rate')}</th>` : ''}<th data-sort="num" style="text-align:right">= DH</th>${window.PRIV ? `<th data-sort="num" style="text-align:right">${tr('Gain FX (DH)', 'FX gain (DH)')}</th>` : ''}<th data-sort="num" style="text-align:right">${tr(`Retenue ${pctA} %`, `Retention ${pctA}%`)}</th><th data-sort="num" style="text-align:right">${tr('Net dû (DH)', 'Net owed (DH)')}</th><th></th></tr></thead><tbody>`;
  transactions.forEach(t => {
    const refCell = hasRef ? `<td style="font-size:.72rem">${t.ref || ''}</td>` : '';
    const privCells1 = window.PRIV
      ? `<td class="a">${t.tauxMarche ? fmtRate(t.tauxMarche) : '—'}</td><td class="a"${t.delta !== null ? ' style="color:var(--green)"' : ''}>${t.delta !== null ? fmtDelta(t.delta) : '—'}</td>`
      : '';
    const privCells2 = window.PRIV
      ? `<td class="a"${t.gainFX !== null ? ' style="color:var(--green)"' : ''}>${t.gainFX !== null ? fmtSigned(t.gainFX, '') : '—'}</td>`
      : '';
    councilsTableHtml += `<tr>${refCell}<td>${t.mois || t.date || ''}</td><td class="a">${fmtPlain(t.htEUR)}</td><td class="a">${fmtRate(t.tauxApplique)}</td>${privCells1}<td class="a">${fmtPlain(t.dh)}</td>${privCells2}<td class="a">${fmtPlain(t.commA)}</td><td class="a">${fmtPlain(t.netBob)}</td><td>${(() => { const e = etatReglement(t); return badge(e.badge, e.libelle); })()}</td></tr>`;
  });
  councilsTableHtml += `<tr class="tr">${hasRef ? '<td></td>' : ''}<td><strong>Total</strong></td><td class="a"><strong>${fmtPlain(sum(transactions, 'htEUR'))}</strong></td><td></td>${window.PRIV ? '<td></td><td></td>' : ''}<td class="a"><strong>${fmtPlain(sum(transactions, 'dh'))}</strong></td>${window.PRIV ? `<td class="a" style="color:var(--green)"><strong>${fmtSigned(sum(transactions, t => t.gainFX || 0), '')}</strong></td>` : ''}<td class="a"><strong>${fmtPlain(sum(transactions, 'commA'))}</strong></td><td class="a"><strong>${fmtPlain(sum(transactions, 'netBob'))}</strong></td><td></td></tr>`;
  councilsTableHtml += `</tbody></table>`;
  const tableTitle = window.PRIV
    ? tr(`Paiements Councils ${year} — convertis en DH (taux appliqué vs marché)`, `Councils payments ${year} — converted to DH (applied vs market rate)`)
    : tr(`Paiements Councils ${year} — convertis en DH`, `Councils payments ${year} — converted to DH`);
  html += collapsible(tableTitle, councilsTableHtml);

  // ---- Virements ----
  if (virements.length > 0) {
    let virementsHtml = `<table>
      <thead><tr><th>#</th><th data-sort="date">Date</th><th>${tr('Bénéficiaire', 'Beneficiary')}</th><th data-sort="num" style="text-align:right">DH</th><th>${tr('Motif', 'Reference')}</th></tr></thead><tbody>`;
    virements.forEach((v, i) => {
      virementsHtml += `<tr><td>${i + 1}</td><td>${v.date}</td><td>${nick(v.beneficiaire)}</td><td class="a">${fmtPlain(v.dh)}</td><td>${nickText(v.motif || '')}</td></tr>`;
    });
    virementsHtml += `<tr class="tr"><td></td><td colspan="2"><strong>${tr('Total payé', 'Total paid')} ${year}</strong></td><td class="a"><strong>${fmtPlain(totalPaye)}</strong></td><td></td></tr></tbody></table>`;
    html += collapsible(tr(`Virements DH → Bob ${year}`, `DH transfers → Bob ${year}`), virementsHtml);
  }

  // ---- Réconciliation ----
  let recoHtml = `<table>
    <thead><tr><th>${tr('Ligne', 'Line')}</th><th style="text-align:right">DH</th><th>${tr('Détail', 'Detail')}</th></tr></thead><tbody>
    <tr><td>${tr(`Report ${year - 1}`, `Carried forward from ${year - 1}`)}</td><td class="a" style="color:var(--yellow)">${fmtSigned(report, '')}</td><td>${tr('Relation récente — aucun report', 'Recent relationship — nothing carried forward')}</td></tr>
    <tr><td>${tr(`Councils HT payé ${year}`, `Councils paid excl. VAT ${year}`)}</td><td class="a">${fmtPlain(totalDHPaid)}</td><td>${paid.length} ${tr('paiement(s) reçu(s)', 'payment(s) received')}</td></tr>
    <tr><td>${tr(`Retenue Amine ${pctA} %`, `Amine’s retention ${pctA}%`)}</td><td class="a" style="color:var(--yellow)">−${fmtPlain(totalCommAPaid)}</td><td>${tr('seule retenue qui entre dans le solde', 'Only retention included in the balance')}</td></tr>
    <tr><td><strong>${tr('Total dû à Bob (par Amine)', 'Total owed to Bob (by Amine)')}</strong></td><td class="a"><strong>${fmtPlain(soldeDu)}</strong></td><td>${tr(`Amine a encaissé → Amine paie Bob. Report + net Councils (−${pctA} %)`, `Amine collected → Amine pays Bob. Carried forward + net Councils (−${pctA}%)`)}</td></tr>
    <tr><td>${tr(`Virements DH ${year}`, `DH transfers ${year}`)}</td><td class="a" style="color:var(--green)">−${fmtPlain(totalPaye)}</td><td>${virements.length} ${tr('virement(s)', 'transfer(s)')}</td></tr>
    <tr class="tr"><td><strong>${tr(`Solde ${year}`, `Balance ${year}`)}</strong></td><td class="a" style="color:${solde > 0 ? 'var(--yellow)' : 'var(--green)'}"><strong>${fmtSigned(solde, '')}</strong></td><td>${solde > 0 ? tr('Amine doit encore ' + fmtPlain(solde) + ' DH à Bob', 'Amine still owes Bob ' + fmtPlain(solde) + ' DH') : solde < 0 ? tr('Bob a un excédent de ' + fmtPlain(Math.abs(solde)) + ' DH', 'Bob has a surplus of ' + fmtPlain(Math.abs(solde)) + ' DH') : tr('Soldé', 'Settled')}</td></tr>
    </tbody></table>`;
  if (d.notes) {
    d.notes.forEach(n => { recoHtml += `<div class="n"${tr('', ' lang="fr"')}>${nickText(n)}</div>`; });
  }
  html += collapsible(tr(`Réconciliation Bob ${year} (payé uniquement)`, `Bob reconciliation ${year} (paid only)`), recoHtml);

  // ---- PRIV: Consolidation gains Amine (commission 10 % + FX seulement) ----
  // Le 3 % Augustin (dispatch) n'est PAS un gain Amine → exclu.
  if (window.PRIV) {
    let gainsHtml = `<table>
      <thead><tr><th>${tr('Source du gain Amine', 'Amine’s gain source')}</th><th data-sort="num" style="text-align:right">DH</th><th>${tr('Détail', 'Detail')}</th></tr></thead><tbody>
      <tr><td><strong>${tr(`Commission Amine ${pctA} %`, `Amine’s commission ${pctA}%`)}</strong></td><td class="a" style="color:var(--green)">${fmtSigned(totalCommAPaid, '')}</td><td>${tr(`${pctA} % sur ${fmtPlain(totalDHPaid)} DH de Councils HT payés`, `${pctA}% of ${fmtPlain(totalDHPaid)} DH of Councils paid excl. VAT`)}</td></tr>
      <tr><td><strong>${tr('Gain FX (Δ taux)', 'FX gain (Δ rate)')}</strong></td><td class="a" style="color:var(--green)">${fmtSigned(totalGainFXPaid, '')}</td><td>${tr('Taux appliqué inférieur au marché', 'Applied rate below market')}</td></tr>
      <tr class="tr"><td><strong>${tr('Total gains Amine', 'Amine’s total gains')}</strong></td><td class="a" style="color:var(--green)"><strong>${fmtSigned(totalCommAPaid + totalGainFXPaid, '')}</strong></td><td></td></tr>
      <tr><td>${tr(`Commission gestion Augustin ${pctM} % (info)`, `Augustin’s management commission ${pctM}% (info)`)}</td><td class="a" style="color:var(--muted)">${fmtSigned(totalCommMPaid, '')}</td><td>${tr('Prélevée par Augustin en aval — hors livres d\'Amine', 'Taken by Augustin downstream — outside Amine’s books')}</td></tr>
      </tbody></table>`;
    html += collapsible(tr(`Consolidation des gains Amine — Bob ${year}`, `Amine’s consolidated gains — Bob ${year}`), gainsHtml);
  }

  return html;
}
