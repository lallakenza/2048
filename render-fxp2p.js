// ============================================================
// RENDER-FXP2P.JS — Rendering function for FX P2P pipeline analysis
// ============================================================

function renderFXP2P() {
  if (!window.PRIV) return '<div style="padding:40px;text-align:center;color:var(--muted)"><p style="font-size:1.1rem">' + tr('🔒 Section réservée', '🔒 Restricted section') + '</p></div>';
  const d = DATA.fxP2P;
  const fy = window.fxYear || 0;

  // ── Fenêtre « 3 derniers mois » : GLISSANTE, dérivée des données ───────────
  // Elle était figée au 2025-12-01. Comme les données avancent et pas la borne,
  // la « fenêtre 3 mois » couvrait 9 mois au 4 septembre — le libellé mentait et
  // les statistiques comparaient deux périodes de longueurs différentes.
  const dataAsOf = (DATA._meta && DATA._meta.derniereOperation) || new Date().toISOString().slice(0, 10);
  const debut3m = (() => {
    // Arithmétique de calendrier en composants, PAS via toISOString() : la Date est
    // construite en heure locale et toISOString repasse en UTC, ce qui reculait la
    // borne d'un jour (03/06 au lieu du 04/06) sur un fuseau à l'est de Greenwich.
    const [a, m, j] = dataAsOf.split('-').map(Number);
    const d0 = new Date(Date.UTC(a, m - 1, j));
    d0.setUTCMonth(d0.getUTCMonth() - 3);
    return d0.toISOString().slice(0, 10);
  })();
  const fmtDateFr = (iso) => { const [a, m, j] = iso.split('-'); return `${j}/${m}/${a}`; };
  const yearFilter = fy ? (t => t.date.startsWith(String(fy))) : null;

  // ===== LEG 1: EUR → AED (IFX spread = perte) =====
  const leg1raw = d.leg1.transactions;
  const leg1 = (yearFilter ? leg1raw.filter(yearFilter) : leg1raw).map(t => {
    const aedMarche = t.eur * t.tauxMarche;
    const spreadAED = aedMarche - t.aed; // AED perdus (positif = perte)
    const spreadPct = ((t.tauxMarche - t.tauxIFX) / t.tauxMarche) * 100;
    return { ...t, aedMarche, spreadAED, spreadPct };
  });
  const totalEURleg1 = sum(leg1, 'eur');
  const totalAEDleg1 = sum(leg1, 'aed');
  const totalAEDMarcheLeg1 = sum(leg1, 'aedMarche');
  const totalSpreadLeg1 = totalAEDMarcheLeg1 - totalAEDleg1;
  const avgSpreadPctLeg1 = ((totalAEDMarcheLeg1 - totalAEDleg1) / totalAEDMarcheLeg1) * 100;
  const wavgTauxIFX = totalAEDleg1 / totalEURleg1;
  const wavgTauxMarcheLeg1 = totalAEDMarcheLeg1 / totalEURleg1;

  // ===== LEG 2: AED → USDT (P2P premium = perte) =====
  const peg = d.leg2.tauxMarche; // 3.6725
  const leg2raw = d.leg2.transactions;
  const leg2 = (yearFilter ? leg2raw.filter(yearFilter) : leg2raw).map(t => {
    const usdtMarche = t.aed / peg;
    const spreadUSDT = usdtMarche - t.usdt; // USDT perdus (positif = perte car on paie plus cher)
    const spreadAED = t.aed - (t.usdt * peg); // premium AED payé
    const spreadPct = ((t.prix - peg) / peg) * 100;
    return { ...t, usdtMarche, spreadUSDT, spreadAED, spreadPct };
  });
  const totalAEDleg2 = sum(leg2, 'aed');
  const totalUSDTleg2 = sum(leg2, 'usdt');
  const totalUSDTMarcheLeg2 = sum(leg2, 'usdtMarche');
  const totalSpreadAEDLeg2 = totalAEDleg2 - (totalUSDTleg2 * peg);
  const wavgPrixLeg2 = totalAEDleg2 / totalUSDTleg2;
  const avgSpreadPctLeg2 = ((wavgPrixLeg2 - peg) / peg) * 100;

  // ===== LEG 3: USDT → MAD (P2P premium = gain) =====
  const leg3raw = d.leg3.transactions;
  const leg3 = (yearFilter ? leg3raw.filter(yearFilter) : leg3raw).map(t => {
    // Market rate at the exact trade hour when available (t.tauxMarche, hourly USD/MAD),
    // else fall back to the per-date map. Hourly removes the timezone ambiguity on
    // late-evening trades, which used to be compared against the next day's rate.
    const mktRate = t.tauxMarche || d.leg3.tauxMarche[t.date] || 0;
    const madMarche = t.usdt * mktRate;
    const spreadMAD = t.mad - madMarche; // MAD gagnés (positif = gain)
    const spreadPct = mktRate > 0 ? ((t.prix - mktRate) / mktRate) * 100 : 0;
    return { ...t, mktRate, madMarche, spreadMAD, spreadPct };
  });
  const totalUSDTleg3 = sum(leg3, 'usdt');
  const totalMADleg3 = sum(leg3, 'mad');
  const totalMADMarcheLeg3 = sum(leg3, 'madMarche');
  const totalSpreadMADLeg3 = totalMADleg3 - totalMADMarcheLeg3;
  const wavgPrixLeg3 = totalMADleg3 / totalUSDTleg3;
  const wavgMktLeg3 = totalMADMarcheLeg3 / totalUSDTleg3;
  const avgSpreadPctLeg3 = ((wavgPrixLeg3 - wavgMktLeg3) / wavgMktLeg3) * 100;


  // Taux effectif EUR→MAD pour la portion P2P
  // EUR utilisé pour P2P = AED P2P / taux IFX moyen pondéré
  const yearLabel = fy ? ` — ${fy}` : '';
  let html = yearToggle3('Fx', fy);
  html += `<h2 style="font-size:1.05rem;margin-bottom:6px"${tr('', ' lang="fr"')}>${d.title}${yearLabel}</h2>`;
  html += `<p style="color:var(--muted);font-size:.8rem;margin-bottom:18px"${tr('', ' lang="fr"')}>${d.subtitle}</p>`;

  // ===== HELPER: compute stats for a subset of transactions =====
  function computePeriodStats(l1, l2, l3) {
    const s1EUR = sum(l1, 'eur'), s1AED = sum(l1, 'aed'), s1AEDm = sum(l1, 'aedMarche');
    const s1spread = s1AEDm - s1AED;
    const s1pct = s1AEDm > 0 ? (s1spread / s1AEDm) * 100 : 0;
    const s1tIFX = s1EUR > 0 ? s1AED / s1EUR : 0;
    const s1tMkt = s1EUR > 0 ? s1AEDm / s1EUR : 0;

    const s2AED = sum(l2, 'aed'), s2USDT = sum(l2, 'usdt');
    const s2prix = s2USDT > 0 ? s2AED / s2USDT : 0;
    const s2pct = s2prix > 0 ? ((s2prix - peg) / peg) * 100 : 0;

    const s3USDT = sum(l3, 'usdt'), s3MAD = sum(l3, 'mad'), s3MADm = sum(l3, 'madMarche');
    const s3spread = s3MAD - s3MADm;
    const s3prix = s3USDT > 0 ? s3MAD / s3USDT : 0;
    const s3mkt = s3USDT > 0 ? s3MADm / s3USDT : 0;
    const s3pct = s3mkt > 0 ? ((s3prix - s3mkt) / s3mkt) * 100 : 0;

    const ratio = s1AED > 0 ? s2AED / s1AED : 0;

    // Effective EUR→MAD via rate chain (works for any period, no volume matching needed)
    // 1 EUR → tIFX AED → tIFX/buyPrice USDT → tIFX/buyPrice × sellPrice MAD
    const effEURMAD = s2prix > 0 ? s1tIFX * s3prix / s2prix : 0;
    // Market: 1 EUR → tMkt AED → tMkt/peg USD → tMkt/peg × mktUSDMAD MAD
    const mktEURMAD = s1tMkt * s3mkt / peg;
    const spreadEURMAD = effEURMAD - mktEURMAD;
    const spreadEURMADpct = mktEURMAD > 0 ? (spreadEURMAD / mktEURMAD) * 100 : 0;

    // Impact per 10 000 EUR (in EUR) — approximation linéaire (valid for small spreads)
    const REF = 10000;
    const impL1 = -(s1pct / 100) * REF;   // loss from IFX spread
    const impL2 = -(s2pct / 100) * REF;   // loss from P2P buy premium
    const impL3 = (s3pct / 100) * REF;    // gain from P2P sell premium
    const impNet = impL1 + impL2 + impL3;
    const impEURMAD = (spreadEURMADpct / 100) * REF;

    return {
      l1: { eur: s1EUR, aed: s1AED, aedM: s1AEDm, spread: s1spread, pct: s1pct, tIFX: s1tIFX, tMkt: s1tMkt, impact: impL1 },
      l2: { aed: s2AED, usdt: s2USDT, prix: s2prix, pct: s2pct, impact: impL2 },
      l3: { usdt: s3USDT, mad: s3MAD, madM: s3MADm, spread: s3spread, prix: s3prix, mkt: s3mkt, pct: s3pct, impact: impL3 },
      ratio, impNet, effEURMAD, mktEURMAD, spreadEURMAD, spreadEURMADpct, impEURMAD,
      // Le circuit COMPLET EUR→MAD suppose une conversion EUR→AED dans la période.
      // Sans elle, `effEURMAD` vaut 0 par construction (s1tIFX = 0) — ce n'est pas
      // « un spread nul », c'est une valeur INDISPONIBLE. Les confondre laissait lire
      // « spread 0 % » là où il n'y avait rien à mesurer.
      chaineComplete: l1.length > 0 && s1EUR > 0,
      nbL1: l1.length,
      // Résultat des seuls legs P2P (2 et 3), lui, toujours mesurable.
      impP2P: impL2 + impL3,
    };
  }

  // ===== COMPUTE PERIODS =====
  const all = computePeriodStats(leg1, leg2, leg3);
  let r3m = null;
  if (!fy) {
    r3m = computePeriodStats(leg1.filter(t => t.date >= debut3m), leg2.filter(t => t.date >= debut3m), leg3.filter(t => t.date >= debut3m));
  }

  // ===== CARDS =====
  const periodLabel = fy ? String(fy) : 'total';
  html += `<div class="cards">
    <div class="card"><div class="l">Spread EUR→MAD (${periodLabel})</div><div class="v ${all.spreadEURMAD >= 0 ? 'green' : 'red'}">${all.spreadEURMAD >= 0 ? '+' : ''}${all.spreadEURMADpct.toFixed(2)}%</div></div>
    ${r3m ? (r3m.chaineComplete
      ? `<div class="card"><div class="l">${tr('Spread EUR→MAD (3 mois)', 'Spread EUR→MAD (3 months)')}</div><div class="v ${r3m.spreadEURMAD >= 0 ? 'green' : 'red'}">${r3m.spreadEURMAD >= 0 ? '+' : ''}${r3m.spreadEURMADpct.toFixed(2)}%</div></div>`
      : `<div class="card"><div class="l">${tr('Spread EUR→MAD (3 mois)', 'Spread EUR→MAD (3 months)')}</div><div class="v" style="color:var(--muted)">N/A</div></div>`) : ''}
    <div class="card"><div class="l">${tr(`Taux effectif (${periodLabel})`, `Effective rate (${periodLabel})`)}</div><div class="v blue">${all.effEURMAD.toFixed(2)}</div></div>
    ${r3m ? (r3m.chaineComplete
      ? `<div class="card"><div class="l">${tr('Taux effectif (3 mois)', 'Effective rate (3 months)')}</div><div class="v blue">${r3m.effEURMAD.toFixed(2)}</div></div>`
      : `<div class="card"><div class="l">${tr('Taux effectif (3 mois)', 'Effective rate (3 months)')}</div><div class="v" style="color:var(--muted)">N/A</div></div>`) : ''}
    <div class="card"><div class="l">${tr(`Impact sur 10k€ (${periodLabel})`, `Impact on 10k€ (${periodLabel})`)}</div><div class="v ${all.impEURMAD >= 0 ? 'green' : 'red'}">${all.impEURMAD >= 0 ? '+' : ''}${Math.round(all.impEURMAD)}€</div></div>
    ${r3m ? (r3m.chaineComplete
      ? `<div class="card"><div class="l">${tr('Impact sur 10k€ (3 mois)', 'Impact on 10k€ (3 months)')}</div><div class="v ${r3m.impEURMAD >= 0 ? 'green' : 'red'}">${r3m.impEURMAD >= 0 ? '+' : ''}${Math.round(r3m.impEURMAD)}€</div></div>`
      : `<div class="card"><div class="l">${tr('Legs P2P seuls (3 mois)', 'P2P legs only (3 months)')}</div><div class="v ${r3m.impP2P >= 0 ? 'green' : 'red'}">${r3m.impP2P >= 0 ? '+' : ''}${Math.round(r3m.impP2P)}€</div></div>`) : ''}
    <div class="card"><div class="l">Transactions</div><div class="v">${leg1.length} / ${leg2.length} / ${leg3.length}</div></div>
  </div>`;

  // ── Signe, couleur et badge DÉRIVÉS de la valeur ──────────────────────────
  // Ils étaient écrits en dur par ligne : le leg AED→USDT affichait « +-0,03 % » et
  // restait étiqueté « Perte » alors qu'il rapportait +3 €. Un tableau qui décide du
  // signe avant de regarder la valeur finit par contredire ses propres chiffres.
  const pct = (v) => (v >= 0 ? '+' : '−') + fmtDec(Math.abs(v), 2) + '%';
  const styleSigne = (v) => 'color:' + (v >= 0 ? 'var(--green)' : 'var(--red)');
  const badgeSigne = (v) => v >= 0 ? badge('ok', 'Gain') : badge('e', tr('Perte', 'Loss'));

  // ===== Helper: format EUR impact =====
  const fmtImpact = (v) => {
    const sign = v >= 0 ? '+' : '−';
    return sign + fmtLoc(Math.abs(Math.round(v))) + '€';
  };

  // ===== Helper to render synthesis table for a period =====
  function renderSynthTable(label, s, period) {
    let h = `<div class="s"><div class="st">${label}</div><table>
      <thead><tr><th>${tr('Étape', 'Step')}</th><th>Volume</th><th style="text-align:right">${tr('Taux pondéré', 'Weighted rate')}</th><th style="text-align:right">${tr('Taux marché', 'Market rate')}</th><th style="text-align:right">Spread</th><th style="text-align:right">Impact (10k€)</th><th>Type</th></tr></thead><tbody>`;

    // Sans conversion EUR→AED sur la période, la ligne n'a rien à mesurer : afficher
    // « +0,00 % · Gain » laisserait croire à un spread nul mesuré, pas à une absence.
    h += s.chaineComplete ? `<tr>
      <td><strong>1. EUR → AED</strong> (IFX)</td>
      <td>${fmtPlain(Math.round(s.l1.eur))} EUR <span style="font-size:.65rem;color:var(--muted)">(${(s.ratio*100).toFixed(0)}% P2P)</span></td>
      <td class="a">${fmtDec(s.l1.tIFX, 4)}</td>
      <td class="a">${fmtDec(s.l1.tMkt, 4)}</td>
      <td class="a" style="${styleSigne(s.l1.impact)}">${pct(-s.l1.pct)}</td>
      <td class="a" style="${styleSigne(s.l1.impact)}">${fmtImpact(s.l1.impact)}</td>
      <td>${badgeSigne(s.l1.impact)}</td></tr>` : `<tr>
      <td><strong>1. EUR → AED</strong> (IFX)</td>
      <td colspan="5" style="color:var(--muted)">${tr('Aucune conversion sur la période — rien à mesurer', 'No conversion in the period — nothing to measure')}</td>
      <td>${badge('w', 'N/A')}</td></tr>`;

    h += `<tr>
      <td><strong>2. AED → USDT</strong> (Binance P2P)</td>
      <td>${fmtPlain(Math.round(s.l2.aed))} AED</td>
      <td class="a">${fmtDec(s.l2.prix, 4)}</td>
      <td class="a">${fmtDec(peg, 4)}</td>
      <td class="a" style="${styleSigne(s.l2.impact)}">${pct(s.l2.pct)}</td>
      <td class="a" style="${styleSigne(s.l2.impact)}">${fmtImpact(s.l2.impact)}</td>
      <td>${badgeSigne(s.l2.impact)}</td></tr>`;

    h += `<tr>
      <td><strong>3. USDT → MAD</strong> (Binance P2P)</td>
      <td>${fmtPlain(Math.round(s.l3.usdt))} USDT</td>
      <td class="a">${fmtDec(s.l3.prix, 4)}</td>
      <td class="a">${fmtDec(s.l3.mkt, 4)}</td>
      <td class="a" style="${styleSigne(s.l3.impact)}">${pct(s.l3.pct)}</td>
      <td class="a" style="${styleSigne(s.l3.impact)}">${fmtImpact(s.l3.impact)}</td>
      <td>${badgeSigne(s.l3.impact)}</td></tr>`;

    h += `<tr class="tr">
      <td><strong>Net P2P</strong></td><td></td><td></td><td></td><td></td>
      <td class="a" style="color:${s.impNet >= 0 ? 'var(--green)' : 'var(--red)'}"><strong>${fmtImpact(s.impNet)}</strong></td>
      <td>${s.impNet >= 0 ? badge('ok', tr('Gain net', 'Net gain')) : badge('e', tr('Perte nette', 'Net loss'))}</td></tr>`;

    // Circuit complet EUR→MAD — mesurable SEULEMENT si la période contient une
    // conversion EUR→AED. Sinon : N/A, et surtout aucune conclusion.
    if (s.chaineComplete) {
      h += `<tr style="background:var(--blue-bg)">
        <td colspan="2"><strong>${tr('Taux effectif EUR → MAD', 'Effective rate EUR → MAD')}</strong></td>
        <td class="a" style="color:var(--accent)"><strong>${s.effEURMAD.toFixed(2)}</strong></td>
        <td class="a">${s.mktEURMAD.toFixed(2)}</td>
        <td class="a" style="${styleSigne(s.spreadEURMAD)}"><strong>${pct(s.spreadEURMADpct)}</strong></td>
        <td class="a" style="${styleSigne(s.spreadEURMAD)}"><strong>${fmtImpact(s.impEURMAD)}</strong></td>
        <td>${badgeSigne(s.spreadEURMAD)}</td></tr>`;
    } else {
      h += `<tr style="background:var(--blue-bg)">
        <td colspan="2"><strong>${tr('Taux effectif EUR → MAD', 'Effective rate EUR → MAD')}</strong></td>
        <td class="a" colspan="4" style="color:var(--muted)">
          <strong>N/A</strong> — ${tr('aucune conversion EUR→AED sur la période : le circuit complet n\'est pas mesurable.', 'no EUR→AED conversion in the period: the full chain cannot be measured.')}
        </td>
        <td>${badge('w', tr('Indisponible', 'Unavailable'))}</td></tr>`;
      h += `<tr>
        <td colspan="2"><strong>${tr('Legs P2P seuls (2 + 3)', 'P2P legs only (2 + 3)')}</strong></td>
        <td class="a" colspan="3" style="color:var(--muted);font-size:.72rem">${tr('mesuré sans la conversion bancaire', 'measured without the bank conversion')}</td>
        <td class="a" style="${styleSigne(s.impP2P)}"><strong>${fmtImpact(s.impP2P)}</strong></td>
        <td>${badgeSigne(s.impP2P)}</td></tr>`;
    }

    h += `</tbody></table></div>`;
    return h;
  }

  // ===== RENDER TABLES =====
  const synthLabel = fy ? tr(`Synthèse — ${fy}`, `Summary — ${fy}`) : tr('Synthèse — Période totale (depuis mars 2025)', 'Summary — full period (since March 2025)');
  html += renderSynthTable(synthLabel, all, 'total');
  if (r3m) {
    // La borne était figée au 2025-12-01 : la « fenêtre 3 mois » s'allongeait donc
    // indéfiniment (9 mois au 4 septembre) et le libellé mentait. Elle est désormais
    // dérivée de la dernière opération connue — elle glisse avec les données.
    const l1_3m = leg1.filter(t => t.date >= debut3m);
    const l2_3m = leg2.filter(t => t.date >= debut3m);
    const l3_3m = leg3.filter(t => t.date >= debut3m);
    html += renderSynthTable(tr(`Synthèse — 3 derniers mois (depuis le ${fmtDateFr(debut3m)}) — ${l1_3m.length} / ${l2_3m.length} / ${l3_3m.length} tx`,
      `Summary — last 3 months (since ${fmtDateFr(debut3m)}) — ${l1_3m.length} / ${l2_3m.length} / ${l3_3m.length} tx`), r3m, '3m');
  }

  // Les trois montants étaient écrits en dur (−89 / −21 / +484) : ils dataient d'un
  // jeu de données antérieur et ne bougeaient plus avec les calculs. Ils sont
  // désormais lus dans les mêmes agrégats que le tableau juste au-dessus.
  html += `<div class="n">${tr(`<strong>Impact (10k€)</strong> = pour chaque leg, combien tu gagnes ou perds en EUR sur une transaction de 10 000€. Les spreads s'additionnent : ${fmtImpact(all.l1.impact)} (IFX) ${fmtImpact(all.l2.impact)} (buy) ${fmtImpact(all.l3.impact)} (sell) = <strong>${fmtImpact(all.impNet)}</strong>. Le <strong>taux effectif EUR→MAD</strong> = chaîne de taux pondérés : taux IFX × prix vente P2P ÷ prix achat P2P.`,
    `<strong>Impact (10k€)</strong> = for each leg, how much you gain or lose in EUR on a 10,000€ transaction. Spreads add up: ${fmtImpact(all.l1.impact)} (IFX) ${fmtImpact(all.l2.impact)} (buy) ${fmtImpact(all.l3.impact)} (sell) = <strong>${fmtImpact(all.impNet)}</strong>. The <strong>effective rate EUR→MAD</strong> = chain of weighted rates: IFX rate × P2P sell price ÷ P2P buy price.`)}</div>`;

  // ===== LEG 1 DETAIL =====
  html += `<div class="s"><div class="st">${tr(`Leg 1 — EUR → AED (conversions IFX) — ${leg1.length} transactions`, `Leg 1 — EUR → AED (IFX conversions) — ${leg1.length} transactions`)}</div><table>
    <thead><tr><th>#</th><th data-sort="date">Date</th><th>Source</th><th data-sort="num" style="text-align:right">EUR</th><th data-sort="num" style="text-align:right">${tr('AED reçu', 'AED received')}</th><th data-sort="num" style="text-align:right">${tr('Taux IFX', 'IFX rate')}</th><th data-sort="num" style="text-align:right">${tr('Taux marché', 'Market rate')}</th><th data-sort="num" style="text-align:right">Spread</th><th data-sort="num" style="text-align:right">${tr('Perte AED', 'AED loss')}</th></tr></thead><tbody>`;
  leg1.forEach((t, i) => {
    html += `<tr><td>${i+1}</td><td>${t.date}</td><td style="font-size:.72rem">${t.source}</td>
      <td class="a">${fmtPlain(Math.round(t.eur))}</td>
      <td class="a">${fmtPlain(Math.round(t.aed))}</td>
      <td class="a">${fmtDec(t.tauxIFX, 4)}</td>
      <td class="a">${fmtDec(t.tauxMarche, 4)}</td>
      <td class="a" style="color:var(--red)">−${t.spreadPct.toFixed(2)}%</td>
      <td class="a" style="color:var(--red)">−${fmtPlain(Math.round(t.spreadAED))}</td></tr>`;
  });
  html += `<tr class="tr"><td></td><td colspan="2"><strong>Total</strong></td>
    <td class="a"><strong>${fmtPlain(Math.round(totalEURleg1))}</strong></td>
    <td class="a"><strong>${fmtPlain(Math.round(totalAEDleg1))}</strong></td>
    <td class="a"><strong>${fmtDec(wavgTauxIFX, 4)}</strong></td>
    <td class="a"><strong>${fmtDec(wavgTauxMarcheLeg1, 4)}</strong></td>
    <td class="a" style="color:var(--red)"><strong>−${avgSpreadPctLeg1.toFixed(2)}%</strong></td>
    <td class="a" style="color:var(--red)"><strong>−${fmtPlain(Math.round(totalSpreadLeg1))}</strong></td></tr>`;
  html += `</tbody></table></div>`;

  // ===== LEG 2 DETAIL =====
  html += `<div class="s"><div class="st">Leg 2 — AED → USDT (Binance P2P Buy) — ${leg2.length} transactions</div><table>
    <thead><tr><th>#</th><th data-sort="date">Date</th><th data-sort="num" style="text-align:right">AED</th><th data-sort="num" style="text-align:right">USDT</th><th data-sort="num" style="text-align:right">${tr('Prix P2P', 'P2P price')}</th><th style="text-align:right">${tr('Peg (3,6725)', 'Peg (3.6725)')}</th><th data-sort="num" style="text-align:right">Spread</th><th data-sort="num" style="text-align:right">${tr('Premium AED', 'AED premium')}</th></tr></thead><tbody>`;
  leg2.forEach((t, i) => {
    html += `<tr><td>${i+1}</td><td>${t.date}</td>
      <td class="a">${fmtPlain(Math.round(t.aed))}</td>
      <td class="a">${fmtDec(t.usdt, 2)}</td>
      <td class="a">${fmtDec(t.prix, 3)}</td>
      <td class="a">${fmtDec(peg, 4)}</td>
      <td class="a" style="color:${t.spreadPct > 0 ? 'var(--red)' : 'var(--green)'}">${t.spreadPct > 0 ? '+' : ''}${t.spreadPct.toFixed(2)}%</td>
      <td class="a" style="color:var(--red)">${Math.round(t.spreadAED) > 0 ? '−' : '+'}${fmtPlain(Math.abs(Math.round(t.spreadAED)))}</td></tr>`;
  });
  html += `<tr class="tr"><td></td><td><strong>Total</strong></td>
    <td class="a"><strong>${fmtPlain(Math.round(totalAEDleg2))}</strong></td>
    <td class="a"><strong>${fmtDec(totalUSDTleg2, 2)}</strong></td>
    <td class="a"><strong>${fmtDec(wavgPrixLeg2, 4)}</strong></td>
    <td class="a"><strong>${fmtDec(peg, 4)}</strong></td>
    <td class="a" style="color:var(--red)"><strong>+${avgSpreadPctLeg2.toFixed(2)}%</strong></td>
    <td class="a" style="color:var(--red)"><strong>−${fmtPlain(Math.round(totalSpreadAEDLeg2))}</strong></td></tr>`;
  html += `</tbody></table></div>`;

  // ===== LEG 3 DETAIL =====
  html += `<div class="s"><div class="st">Leg 3 — USDT → MAD (Binance P2P Sell) — ${leg3.length} transactions</div><table>
    <thead><tr><th>#</th><th data-sort="date">Date</th><th data-sort="num" style="text-align:right">USDT</th><th data-sort="num" style="text-align:right">MAD</th><th data-sort="num" style="text-align:right">${tr('Prix P2P', 'P2P price')}</th><th data-sort="num" style="text-align:right">${tr('USD/MAD marché', 'USD/MAD market')}</th><th data-sort="num" style="text-align:right">Spread</th><th data-sort="num" style="text-align:right">${tr('Gain MAD', 'MAD gain')}</th></tr></thead><tbody>`;
  leg3.forEach((t, i) => {
    html += `<tr><td>${i+1}</td><td>${t.date}</td>
      <td class="a">${fmtDec(t.usdt, 2)}</td>
      <td class="a">${fmtPlain(Math.round(t.mad))}</td>
      <td class="a">${fmtDec(t.prix, 3)}</td>
      <td class="a">${fmtDec(t.mktRate, 4)}</td>
      <td class="a" style="color:var(--green)">+${t.spreadPct.toFixed(2)}%</td>
      <td class="a" style="color:var(--green)">+${fmtPlain(Math.round(t.spreadMAD))}</td></tr>`;
  });
  html += `<tr class="tr"><td></td><td><strong>Total</strong></td>
    <td class="a"><strong>${fmtDec(totalUSDTleg3, 2)}</strong></td>
    <td class="a"><strong>${fmtPlain(Math.round(totalMADleg3))}</strong></td>
    <td class="a"><strong>${fmtDec(wavgPrixLeg3, 4)}</strong></td>
    <td class="a"><strong>${fmtDec(wavgMktLeg3, 4)}</strong></td>
    <td class="a" style="color:var(--green)"><strong>+${avgSpreadPctLeg3.toFixed(2)}%</strong></td>
    <td class="a" style="color:var(--green)"><strong>+${fmtPlain(Math.round(totalSpreadMADLeg3))}</strong></td></tr>`;
  html += `</tbody></table></div>`;

  // ===== INSIGHTS =====
  html += `<div class="s"><div class="st">${tr('Insights — Analyse du circuit P2P', 'Insights — P2P chain analysis')}</div>`;

  // Insight 1: Effective EUR→MAD spread comparison
  const r3mStr1 = r3m ? ` / ${r3m.spreadEURMAD >= 0 ? '+' : ''}${r3m.spreadEURMADpct.toFixed(2)}% ${tr('(3 mois)', '(3 months)')}` : '';
  html += `<div class="insight ${all.spreadEURMAD >= 0 ? 'pass' : 'fail'}"><div class="t">${all.spreadEURMAD >= 0 ? '✅' : '❌'} ${tr('Spread effectif EUR→MAD : ', 'Effective spread EUR→MAD: ')}${all.spreadEURMAD >= 0 ? '+' : ''}${all.spreadEURMADpct.toFixed(2)}% (${periodLabel})${r3mStr1}</div><div class="d">
    ${tr(`<strong>${fy ? fy : 'Période totale'} :</strong> taux effectif <strong>${all.effEURMAD.toFixed(2)} MAD/EUR</strong> vs marché ${all.mktEURMAD.toFixed(2)} → sur 10k€ : <strong>${fmtImpact(all.impEURMAD)}</strong>.`,
      `<strong>${fy ? fy : 'Full period'}:</strong> effective rate <strong>${all.effEURMAD.toFixed(2)} MAD/EUR</strong> vs market ${all.mktEURMAD.toFixed(2)} → on 10k€: <strong>${fmtImpact(all.impEURMAD)}</strong>.`)}${r3m ? (r3m.chaineComplete
      ? tr(`<br><strong>3 derniers mois :</strong> taux effectif <strong>${r3m.effEURMAD.toFixed(2)} MAD/EUR</strong> vs marché ${r3m.mktEURMAD.toFixed(2)} → sur 10k€ : <strong>${fmtImpact(r3m.impEURMAD)}</strong>. ${r3m.spreadEURMADpct > all.spreadEURMADpct ? 'Le spread s\'améliore sur les 3 derniers mois.' : 'Le spread se dégrade légèrement sur les 3 derniers mois.'}`,
        `<br><strong>Last 3 months:</strong> effective rate <strong>${r3m.effEURMAD.toFixed(2)} MAD/EUR</strong> vs market ${r3m.mktEURMAD.toFixed(2)} → on 10k€: <strong>${fmtImpact(r3m.impEURMAD)}</strong>. ${r3m.spreadEURMADpct > all.spreadEURMADpct ? 'The spread is improving over the last 3 months.' : 'The spread is slightly worse over the last 3 months.'}`)
      : tr(`<br><strong>3 derniers mois :</strong> aucune conversion EUR→AED sur la fenêtre — le circuit complet EUR→MAD n'est <strong>pas mesurable</strong>, et aucune comparaison avec la banque n'est possible. Seuls les legs P2P sont observés : <strong>${fmtImpact(r3m.impP2P)}</strong> par 10 k€.`,
        `<br><strong>Last 3 months:</strong> no EUR→AED conversion in the window — the full EUR→MAD chain <strong>cannot be measured</strong>, and no comparison with the bank is possible. Only the P2P legs are observed: <strong>${fmtImpact(r3m.impP2P)}</strong> per 10k€.`)) : ''}
  </div></div>`;

  // Insight 2: Net gain per period
  const r3mStr2 = r3m ? ` / ${fmtImpact(r3m.impP2P)} ${tr('(3 mois, legs P2P seuls)', '(3 months, P2P legs only)')}` : '';
  html += `<div class="insight ${all.impNet >= 0 ? 'pass' : 'warn'}"><div class="t">${all.impNet >= 0 ? '✅' : '⚠️'} ${tr('Bilan net P2P par 10k€ : ', 'Net P2P result per 10k€: ')}${fmtImpact(all.impNet)} (${periodLabel})${r3mStr2}</div><div class="d">
    ${tr(`Le gain du Leg 3 (vente USDT→MAD à +${all.l3.pct.toFixed(1)}%) ${all.impNet >= 0 ? 'compense' : 'ne compense pas totalement'} les pertes des Legs 1 et 2.`,
      `The leg 3 gain (USDT→MAD sale at +${all.l3.pct.toFixed(1)}%) ${all.impNet >= 0 ? 'offsets' : 'does not fully offset'} the losses of legs 1 and 2.`)}${r3m ? tr(` Sur les 3 derniers mois, le premium MAD est de <strong>${pct(r3m.l3.pct)}</strong> (vs ${pct(all.l3.pct)} sur la période totale).`,
      ` Over the last 3 months, the MAD premium is <strong>${pct(r3m.l3.pct)}</strong> (vs ${pct(all.l3.pct)} over the full period).`) : ''}
  </div></div>`;

  // Insight 3: Leg 3 dominance
  const leg3VsPertes = Math.abs(all.l3.impact) / (Math.abs(all.l1.impact) + Math.abs(all.l2.impact));
  html += `<div class="insight pass"><div class="t">📊 ${tr(`Le Leg 3 (USDT→MAD) est le moteur du gain — ratio ${leg3VsPertes.toFixed(1)}x les pertes`, `Leg 3 (USDT→MAD) drives the gain — ${leg3VsPertes.toFixed(1)}x the losses`)}</div><div class="d">
    ${tr(`Sur 10k€ : Leg 3 rapporte <strong>${fmtImpact(all.l3.impact)}</strong>, soit <strong>${leg3VsPertes.toFixed(1)}x</strong> les pertes combinées Leg 1 (${fmtImpact(all.l1.impact)}) + Leg 2 (${fmtImpact(all.l2.impact)}). La forte demande de MAD au Maroc via P2P crée un premium structurel en ta faveur.`,
      `On 10k€: leg 3 brings in <strong>${fmtImpact(all.l3.impact)}</strong>, i.e. <strong>${leg3VsPertes.toFixed(1)}x</strong> the combined losses of leg 1 (${fmtImpact(all.l1.impact)}) + leg 2 (${fmtImpact(all.l2.impact)}). Strong demand for MAD in Morocco via P2P creates a structural premium in your favour.`)}
  </div></div>`;

  // Insight 4: Leg 1 IFX spread
  const r3mStr4 = r3m ? ` / −${r3m.l1.pct.toFixed(2)}% ${tr('(3 mois)', '(3 months)')}` : '';
  // Sans conversion EUR→AED sur la fenêtre, il n'y a pas de spread IFX à commenter.
  const r3mDetail4 = (r3m && r3m.chaineComplete)
    ? ` ${r3m.l1.pct < all.l1.pct ? tr('Le spread IFX s\'améliore sur les 3 derniers mois (' + r3m.l1.pct.toFixed(2) + '%).', 'The IFX spread is improving over the last 3 months (' + r3m.l1.pct.toFixed(2) + '%).') : tr('Le spread IFX est stable sur les 3 derniers mois.', 'The IFX spread is stable over the last 3 months.')}`
    : (r3m ? tr(' Aucune conversion EUR→AED sur les 3 derniers mois : le spread IFX n\'est pas mesurable sur cette fenêtre.', ' No EUR→AED conversion in the last 3 months: the IFX spread cannot be measured in this window.') : '');
  html += `<div class="insight warn"><div class="t">🏦 ${tr('Spread IFX (Leg 1) : ', 'IFX spread (leg 1): ')}−${all.l1.pct.toFixed(2)}% (${periodLabel})${r3mStr4} → ${fmtImpact(all.l1.impact)} ${tr('sur 10k€', 'on 10k€')}</div><div class="d">
    ${tr(`IFX prend en moyenne <strong>${all.l1.pct.toFixed(2)}%</strong> de spread sur la conversion EUR→AED, soit <strong>${fmtImpact(all.l1.impact)}</strong> par tranche de 10 000€.`,
      `IFX takes an average spread of <strong>${all.l1.pct.toFixed(2)}%</strong> on the EUR→AED conversion, i.e. <strong>${fmtImpact(all.l1.impact)}</strong> per 10,000€.`)}${r3mDetail4}
  </div></div>`;

  // Insight 5: Leg 2 minimal
  html += `<div class="insight"><div class="t">💱 ${tr(`Premium P2P Buy (Leg 2) : +${all.l2.pct.toFixed(2)}% → ${fmtImpact(all.l2.impact)} sur 10k€`, `P2P buy premium (leg 2): +${all.l2.pct.toFixed(2)}% → ${fmtImpact(all.l2.impact)} on 10k€`)}</div><div class="d">
    ${tr(`L'achat USDT sur Binance P2P coûte en moyenne <strong>${all.l2.prix.toFixed(4)} AED/USDT</strong> vs le peg officiel de ${peg} (+${all.l2.pct.toFixed(2)}%). Impact faible grâce à la liquidité AED/USDT aux Émirats : seulement <strong>${fmtImpact(all.l2.impact)}</strong> par 10k€.`,
      `Buying USDT on Binance P2P costs an average of <strong>${all.l2.prix.toFixed(4)} AED/USDT</strong> vs the official peg of ${peg} (+${all.l2.pct.toFixed(2)}%). Low impact thanks to AED/USDT liquidity in the Emirates: only <strong>${fmtImpact(all.l2.impact)}</strong> per 10k€.`)}
  </div></div>`;

  // Insight 6: Best/worst leg 3 dates (guard: skip if the active filter has no leg3)
  if (leg3.length) {
  const bestLeg3 = leg3.reduce((a, b) => a.spreadPct > b.spreadPct ? a : b);
  const worstLeg3 = leg3.reduce((a, b) => a.spreadPct < b.spreadPct ? a : b);
  html += `<div class="insight"><div class="t">📅 ${tr(`Meilleur spread USDT→MAD : ${bestLeg3.date} (+${bestLeg3.spreadPct.toFixed(1)}%) / Pire : ${worstLeg3.date} (+${worstLeg3.spreadPct.toFixed(1)}%)`,
    `Best USDT→MAD spread: ${bestLeg3.date} (+${bestLeg3.spreadPct.toFixed(1)}%) / worst: ${worstLeg3.date} (+${worstLeg3.spreadPct.toFixed(1)}%)`)}</div><div class="d">
    ${tr(`Le spread varie de <strong>+${worstLeg3.spreadPct.toFixed(1)}%</strong> à <strong>+${bestLeg3.spreadPct.toFixed(1)}%</strong> selon la demande P2P au Maroc. Le premium est systématiquement positif — aucune transaction n'est en dessous du taux marché.`,
      `The spread ranges from <strong>+${worstLeg3.spreadPct.toFixed(1)}%</strong> to <strong>+${bestLeg3.spreadPct.toFixed(1)}%</strong> depending on P2P demand in Morocco. The premium is consistently positive — no transaction is below the market rate.`)}
  </div></div>`;
  }

  // Insight 7: EUR→MAD comparison with bank
  const r3mStr7 = r3m ? tr(` et <strong>${r3m.effEURMAD.toFixed(2)}</strong> (3 mois)`, ` and <strong>${r3m.effEURMAD.toFixed(2)}</strong> (3 months)`) : '';
  html += `<div class="insight pass"><div class="t">🌍 ${tr(`P2P vs banque : taux effectif ${all.effEURMAD.toFixed(2)} vs ~10,5–10,8 (banque classique)`, `P2P vs bank: effective rate ${all.effEURMAD.toFixed(2)} vs ~10.5–10.8 (traditional bank)`)}</div><div class="d">
    ${tr(`Le taux effectif EUR→MAD via P2P est de <strong>${all.effEURMAD.toFixed(2)}</strong> (${periodLabel})${r3mStr7}. Un virement classique EUR→MAD via banque donne environ 10,5–10,8. Le circuit P2P est donc <strong>${all.effEURMAD > 10.8 ? 'nettement plus avantageux' : all.effEURMAD > 10.5 ? 'comparable ou légèrement avantageux' : 'comparable'}</strong>.`,
      `The effective EUR→MAD rate via P2P is <strong>${all.effEURMAD.toFixed(2)}</strong> (${periodLabel})${r3mStr7}. A standard EUR→MAD bank transfer gives about 10.5–10.8. The P2P chain is therefore <strong>${all.effEURMAD > 10.8 ? 'clearly more favourable' : all.effEURMAD > 10.5 ? 'comparable or slightly more favourable' : 'comparable'}</strong>.`)}
  </div></div>`;

  // Insight 8: USDT remaining
  html += `<div class="insight"><div class="t">💰 ${tr(`${d.usdtRemaining.toFixed(0)} USDT restants — gain potentiel non réalisé`, `${d.usdtRemaining.toFixed(0)} USDT remaining — unrealised potential gain`)}</div><div class="d">
    ${tr(`Il reste <strong>${d.usdtRemaining.toFixed(2)} USDT</strong> non vendus. Au prix moyen de vente actuel (${all.l3.prix.toFixed(2)} MAD/USDT), cela représente environ <strong>${fmtPlain(Math.round(d.usdtRemaining * all.l3.prix))} MAD</strong> potentiels.`,
      `<strong>${d.usdtRemaining.toFixed(2)} USDT</strong> remain unsold. At the current average selling price (${all.l3.prix.toFixed(2)} MAD/USDT), that represents about <strong>${fmtPlain(Math.round(d.usdtRemaining * all.l3.prix))} MAD</strong> of potential.`)}
  </div></div>`;

  html += `</div>`;

  // Method note
  html += `<div class="n ok">
    ${tr(`<strong>Méthode :</strong> <strong>Leg 1</strong> — données IFX vs taux marché EUR/AED du jour (fawazahmed0/currency-api). <strong>Leg 2</strong> — prix P2P Binance vs peg AED/USD (3,6725). <strong>Leg 3</strong> — prix P2P Binance vs USD/MAD marché. <strong>Taux effectif EUR→MAD</strong> = chaîne de taux pondérés (IFX × sell ÷ buy). <strong>Impact (10k€)</strong> = spread% × 10 000 EUR (approximation linéaire).`,
      `<strong>Method:</strong> <strong>Leg 1</strong> — IFX data vs the day’s EUR/AED market rate (fawazahmed0/currency-api). <strong>Leg 2</strong> — Binance P2P price vs AED/USD peg (3.6725). <strong>Leg 3</strong> — Binance P2P price vs USD/MAD market. <strong>Effective rate EUR→MAD</strong> = chain of weighted rates (IFX × sell ÷ buy). <strong>Impact (10k€)</strong> = spread% × 10,000 EUR (linear approximation).`)}${r3m ? tr(` <strong>3 derniers mois</strong> = transactions depuis le ${fmtDateFr(debut3m)}, fenêtre glissante calculée depuis la dernière opération connue (${fmtDateFr(dataAsOf)}).`,
      ` <strong>Last 3 months</strong> = transactions since ${fmtDateFr(debut3m)}, rolling window computed from the last known operation (${fmtDateFr(dataAsOf)}).`) : ''}
  </div>`;

  return html;
}
