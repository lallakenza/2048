// ============================================================================
// render-i18n.js — interface language (English by default, French remembered).
//
// WHY. The site was French-only. The redesign asks for English by default — even
// when the browser is set to French — with an English / Français selector on the
// entry screen and on the dashboard. The choice is stored, applied to <html lang>,
// and every listener (game, cockpits, ledger, tabs) re-renders its own text.
//
// What is NOT translated, on purpose: business data (references, period labels typed
// in the data, counterparty aliases), currencies, values and calculation rules. Only
// the display format (digits grouping, date names) follows the language.
//
// Classic script (loaded first by index.html) and CommonJS module for Node tests.
// ============================================================================
(function (racine, fabrique) {
  const api = fabrique(racine);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (racine && typeof racine === 'object') racine.I18N = api;
})(typeof window !== 'undefined' ? window : this, function (racine) {
  'use strict';

  const CLE_STOCKAGE = 'fact_2048_lang';
  const LANGUES = ['en', 'fr'];

  // Strings may contain {placeholders}. Values that are functions receive the vars.
  const DICT = {
    en: {
      'brand': 'Billing',
      'lang.label': 'Language',
      'site.subtitle': 'Payments and positions · EUR · MAD · USDT',
      'site.versionTitle': 'Site version',
      'site.deployed': 'deployed {date}',
      'site.data': 'data · {date}',
      'site.dataDays': '({n} d)',
      'site.dataTitle': 'Last financial operation entered: {date} ({field}). The site version changes with every deployment.',
      'site.dossierRef': 'Case ref.',
      'site.skip': 'Skip to content',
      'tabs.label': 'Views',
      'tab.amine': 'My position', 'tab.augustin': 'Augustin', 'tab.benoit': 'Benoit', 'tab.bob': 'Bob',
      'tab.radar': 'USDT Radar', 'tab.fxp2p': 'FX P2P', 'tab.gains': 'My gains',
      'decrypt.loading': 'Loading data…',

      // Entry screen and game
      'cover.tagline': 'Join the tiles, reach the target tile.',
      'cover.player': 'Player', 'cover.mode': 'Mode', 'cover.playerLabel': 'Player:', 'cover.modeLabel': 'Mode:',
      'cover.themes': 'Theme', 'theme.classic': 'Classic', 'theme.stitch': 'Stitch', 'theme.hakimi': 'Hakimi',
      'cover.difficulty': 'Difficulty', 'cover.target': 'Target {n}',
      'cover.nickname': 'Your nickname', 'cover.play': 'Play',
      'cover.errorEmpty': 'Enter a nickname.', 'cover.errorConnect': 'Connection failed. Try again.',
      'cover.restart': 'New game',
      'cover.howTo': '<strong>How to play:</strong> use the arrow keys (or swipe on mobile) to move the tiles. Two identical tiles merge.',
      'cover.gameLoadError': 'The game module could not load.',
      'score': 'Score', 'best': 'Best',
      'game.board': 'Board {n} × {n}',
      'game.cell': 'Row {r}, column {c}: {v}', 'game.empty': 'empty',
      'dir.left': 'Left', 'dir.right': 'Right', 'dir.up': 'Up', 'dir.down': 'Down',
      'game.noMove': '{dir}: no move possible.',
      'game.moved': '{dir}: +{gain} points, score {score}. Largest tile {max}.',
      'game.noMerge': '{dir}: no merge, score {score}. Largest tile {max}.',
      'game.win': 'You reached {target}! Well done.',
      'game.over': 'Game over — score {score}',
      'game.winHint': 'You can keep playing or start again.',
      'game.overHint': 'Press New game to play again.',
      'game.roledesc': '2048 game',
      'game.label': "{name}'s game, {n} × {n} board, target {target}",
      'game.help': 'Arrow keys (or W, A, S, D) move the tiles. Each move is announced.',
      'game.keep': 'Continue', 'game.new': 'New game',
      'game.started': 'New game {n} × {n}, target {target}. Score 0.',
      'game.restarted': 'New game. Score 0.',

      // Cockpits
      'ck.asOf': 'Data as of {date}',
      'ck.overview': 'Billing overview',
      'ck.toPay': 'Total payable', 'ck.toReceive': 'Total receivable',
      'ck.positions': 'Open balances by counterparty',
      'ck.netAll': 'Net, all three',
      'ck.netPayable': 'Amine owes, overall', 'ck.netReceivable': 'Owed to Amine, overall',
      'ck.owesAmine': '{who} owes Amine', 'ck.amineOwes': 'Amine owes {who}', 'ck.settled': 'Settled',
      'ck.youOwe': 'Amount you owe', 'ck.dueToYou': 'Amount payable to you', 'ck.youSettled': 'Your balance is settled',
      'ck.balance': 'Balance', 'ck.you': 'you',
      'ck.breakdown': 'How the balance is calculated',
      'ck.report': 'Carried forward from 2025',
      'ck.rtlCollected': 'RTL invoices collected',
      'ck.azcsCollected': 'Collected by AZCS (councils)',
      'ck.bridgevalePaid': 'Paid by Bridgevale',
      'ck.madTransfers': 'DH transfers ({dh} at {rate})',
      'ck.adjustments': 'Adjustments',
      'ck.companyNet': 'Company balance',
      'ck.inDH': 'In DH (× {rate})', 'ck.personalEUR': 'Personal EUR (× {f})',
      'ck.validated': 'Validated amounts, net of {pct}% ({n})',
      'ck.transfersPaid': 'DH transfers ({n})',
      'ck.signNote': 'Signs show the effect of each line on what Amine owes {who}: plus increases it, minus reduces it.',
      'ck.confirmedBasis': 'Balance on confirmed movements',
      'ck.mgmtNote': "The intermediary's {pct}% management commission stays outside this balance.",
      'ck.changed': 'What changed',
      'ck.lastConfirmed': 'Last confirmed movement',
      'ck.noConfirmedYet': 'No confirmed movement yet.',
      'ck.next': 'Needs attention',
      'ck.upcoming': 'Expected {date}',
      'ck.overdue': 'Expected since {date}',
      'ck.undatedPending': 'Expected, date not documented',
      'ck.noPending': 'No pending settlement.',
      'ck.review': 'Review details',
      'ck.pendingNote': 'Expected movements stay outside the balance until they are confirmed.',
      'ck.netting': 'Variant: Augustin ⇄ Bob offset (not executed)',
      'ck.nettingBody': 'Augustin is the channel for Bob’s dispatch. Offsetting {amount} would leave Augustin at {a} and Bob at {b}; the net stays {net}. Until Augustin has passed the money on, the claim on him and the debt to Bob both stand. Positions above and the Net Worth bridge stay gross.',
      'ck.nettingNone': 'Augustin and Bob balances run in the same direction: nothing to offset.',
      'ck.legacy': 'Detailed reconciliation',
      'ck.unavailable': 'Unavailable', 'ck.viewError': 'This view could not be displayed. The other views remain available.',
      'ck.empty': 'No data for this view yet.',

      // Radar cockpit
      'rd.title': 'USDT Radar',
      'rd.buy': 'Buy USDT with AED', 'rd.sell': 'Sell USDT for MAD',
      'rd.observed': 'Observed price', 'rd.reference': 'Reference',
      'rd.peg': 'AED/USD peg', 'rd.usdMad': 'USD/MAD',
      'rd.spread': 'Spread vs reference', 'rd.amount': 'Amount studied',
      'rd.sources': 'Sources', 'rd.updated': 'Updated {time}', 'rd.notYet': 'Waiting for the first check',
      'rd.live': 'live ({src})', 'rd.timeout': 'timed out', 'rd.down': 'unavailable',
      'rd.manual': 'manual or historical value', 'rd.loading': 'Checking sources…',
      'rd.note': 'Check the update time before comparing offers. A source that does not answer keeps the last value you entered.',
      'rd.reserved': 'Restricted section',

      // Ledger
      'tx.heading': 'Transactions',
      'tx.scope': '2026 operations. 2025 is closed and enters as the carried-forward balance.',
      'tx.company': 'Company value', 'tx.personalEUR': 'Personal EUR', 'tx.personalMAD': 'Personal DH',
      'tx.companyTag': 'Company', 'tx.personalTag': 'Personal', 'tx.category': 'Category',
      'tx.executed': 'Executed', 'tx.original': 'Original basis', 'tx.equivalent': 'Equivalent',
      'tx.operation': 'Operation', 'tx.kind': 'Type', 'tx.status': 'Status', 'tx.party': 'Counterparty', 'tx.all': 'All',
      'tx.count': n => n === 1 ? '1 transaction' : n + ' transactions',
      'tx.confirmedNet': 'Confirmed net movement', 'tx.noConfirmed': 'No confirmed movement',
      'tx.thirdParty': n => n === 1 ? '1 settlement outside these accounts' : n + ' settlements outside these accounts',
      'tx.empty': 'No transactions match these filters.',
      'tx.none': 'No transactions recorded yet.',
      'tx.undated': 'Undated',
      'kind.invoice': 'Invoice', 'kind.receipt': 'Receipt', 'kind.transfer': 'Transfer', 'kind.adjustment': 'Adjustment',
      'state.issued': 'Issued', 'state.confirmed': 'Confirmed', 'state.pending': 'Pending',
      'dir.incoming': 'Incoming', 'dir.outgoing': 'Outgoing',
      'tx.issuedOn': 'Issued on', 'tx.confirmedOn': 'Confirmed on', 'tx.expectedOn': 'Expected on', 'tx.dateMissing': 'Date not documented',
      'tx.included': 'Included in confirmed movements',
      'tx.excluded': 'Excluded from confirmed movements',
      'tx.outside': 'Settled between other accounts: confirmed, but not a movement on this side',
      'tx.period': 'Period', 'tx.related': 'Related transactions', 'tx.proof': 'Proof', 'tx.note': 'Note', 'tx.valuation': 'Calculation of equivalents',
      'proof.verified': 'Verified ({src})', 'proof.missing': 'No archived proof', 'proof.na': 'Not applicable',
      'op.rtlInvoice': 'RTL invoice', 'op.rtlReceipt': 'RTL payment collected', 'op.rtlToInvoice': 'RTL work to invoice',
      'op.azcsCollected': 'Council collected by AZCS',
      'op.bvInvoice': 'AZCS invoice to Bridgevale', 'op.bvPayment': 'Bridgevale payment',
      'op.madTransfer': 'DH transfer', 'op.inProgress': 'DH transfer in progress',
      'op.adjustment': 'Adjustment',
      'op.councilInvoice': 'Council invoice', 'op.councilPaid': 'Council paid by the client',
      'op.bobInvoice': 'Invoice', 'op.bobPaid': 'Payment received',
      'op.transfer': 'DH transfer', 'op.dispatch': 'DH transfer for you', 'op.dispatchAmine': 'DH dispatch for Bob',
      'val.augustin': 'Personal EUR = company value × {f}. DH = company value × {rate} (the dossier rate).',
      'val.council': 'Net DH = HT × applied rate {rate} = {dh} DH, minus {pct}% retention ({ret} DH) = {net} DH. Personal EUR = net DH ÷ {rate}.',
      'val.councilNoRate': 'No applied rate is documented for this invoice: only the original amount is shown.',
      'val.transfer': 'Indicative: company equivalent = DH ÷ ({rate} × (1 − {pct}%)); personal EUR = DH ÷ {rate}. Uses the single applied rate documented for this dossier.',
      'val.transferNoRate': 'No single applied rate is documented for this dossier: the equivalents are not shown.',
      'val.mgmt': "The intermediary's {pct}% management commission stays outside the balance.",
    },
    fr: {
      'brand': 'Facturation',
      'lang.label': 'Langue',
      'site.subtitle': 'Paiements et positions · EUR · MAD · USDT',
      'site.versionTitle': 'Version du site',
      'site.deployed': 'déployé le {date}',
      'site.data': 'données · {date}',
      'site.dataDays': '({n} j)',
      'site.dataTitle': 'Dernière opération financière saisie : {date} ({field}). La version du site, elle, change à chaque déploiement.',
      'site.dossierRef': 'Réf. dossier',
      'site.skip': 'Aller au contenu',
      'tabs.label': 'Vues',
      'tab.amine': 'Ma position', 'tab.augustin': 'Augustin', 'tab.benoit': 'Benoit', 'tab.bob': 'Bob',
      'tab.radar': 'Radar USDT', 'tab.fxp2p': 'FX P2P', 'tab.gains': 'Mes gains',
      'decrypt.loading': 'Chargement des données…',

      'cover.tagline': 'Réunis les tuiles, atteins la tuile cible.',
      'cover.player': 'Joueur', 'cover.mode': 'Mode', 'cover.playerLabel': 'Joueur :', 'cover.modeLabel': 'Mode :',
      'cover.themes': 'Thème', 'theme.classic': 'Classique', 'theme.stitch': 'Stitch', 'theme.hakimi': 'Hakimi',
      'cover.difficulty': 'Difficulté', 'cover.target': 'Objectif {n}',
      'cover.nickname': 'Ton pseudo', 'cover.play': 'Jouer',
      'cover.errorEmpty': 'Saisis un pseudo.', 'cover.errorConnect': 'Échec de connexion. Réessaie.',
      'cover.restart': 'Nouvelle partie',
      'cover.howTo': '<strong>Comment jouer :</strong> flèches du clavier (ou glisser sur mobile) pour déplacer les tuiles. Deux tuiles identiques fusionnent.',
      'cover.gameLoadError': 'Le module de jeu n’a pas pu se charger.',
      'score': 'Score', 'best': 'Record',
      'game.board': 'Plateau {n} × {n}',
      'game.cell': 'Ligne {r}, colonne {c} : {v}', 'game.empty': 'vide',
      'dir.left': 'Gauche', 'dir.right': 'Droite', 'dir.up': 'Haut', 'dir.down': 'Bas',
      'game.noMove': '{dir} : aucun déplacement possible.',
      'game.moved': '{dir} : +{gain} points, score {score}. Plus grande tuile {max}.',
      'game.noMerge': '{dir} : aucune fusion, score {score}. Plus grande tuile {max}.',
      'game.win': 'Tu as atteint {target} ! Bravo.',
      'game.over': 'Partie terminée — score {score}',
      'game.winHint': 'Tu peux continuer ou recommencer.',
      'game.overHint': 'Appuie sur Nouvelle partie pour rejouer.',
      'game.roledesc': 'jeu 2048',
      'game.label': 'Partie de {name}, plateau {n} × {n}, objectif {target}',
      'game.help': 'Flèches (ou W, A, S, D) pour déplacer les tuiles. Chaque coup est annoncé.',
      'game.keep': 'Continuer', 'game.new': 'Nouvelle partie',
      'game.started': 'Nouvelle partie {n} × {n}, objectif {target}. Score 0.',
      'game.restarted': 'Nouvelle partie. Score 0.',

      'ck.asOf': 'Données au {date}',
      'ck.overview': 'Vue d’ensemble',
      'ck.toPay': 'Total à verser', 'ck.toReceive': 'Total à recevoir',
      'ck.positions': 'Soldes ouverts par contrepartie',
      'ck.netAll': 'Net, les trois réunis',
      'ck.netPayable': 'Amine doit, au total', 'ck.netReceivable': 'Dû à Amine, au total',
      'ck.owesAmine': '{who} doit à Amine', 'ck.amineOwes': 'Amine doit à {who}', 'ck.settled': 'Soldé',
      'ck.youOwe': 'Montant que vous devez', 'ck.dueToYou': 'Montant restant à vous verser', 'ck.youSettled': 'Votre solde est à l’équilibre',
      'ck.balance': 'Solde', 'ck.you': 'vous',
      'ck.breakdown': 'Comment le solde est calculé',
      'ck.report': 'Report 2025',
      'ck.rtlCollected': 'Factures RTL encaissées',
      'ck.azcsCollected': 'Encaissé par AZCS (councils)',
      'ck.bridgevalePaid': 'Réglé par Bridgevale',
      'ck.madTransfers': 'Virements DH ({dh} à {rate})',
      'ck.adjustments': 'Ajustements',
      'ck.companyNet': 'Solde entreprise',
      'ck.inDH': 'En DH (× {rate})', 'ck.personalEUR': 'EUR perso (× {f})',
      'ck.validated': 'Montants validés, nets de {pct} % ({n})',
      'ck.transfersPaid': 'Virements DH ({n})',
      'ck.signNote': 'Les signes donnent l’effet de chaque ligne sur ce qu’Amine doit à {who} : plus l’augmente, moins le réduit.',
      'ck.confirmedBasis': 'Solde sur les mouvements confirmés',
      'ck.mgmtNote': 'La commission de gestion de {pct} % de l’intermédiaire reste hors de ce solde.',
      'ck.changed': 'Ce qui a changé',
      'ck.lastConfirmed': 'Dernier mouvement confirmé',
      'ck.noConfirmedYet': 'Aucun mouvement confirmé pour l’instant.',
      'ck.next': 'À regarder',
      'ck.upcoming': 'Prévu le {date}',
      'ck.overdue': 'Attendu depuis le {date}',
      'ck.undatedPending': 'Attendu, date non documentée',
      'ck.noPending': 'Aucun règlement en attente.',
      'ck.review': 'Voir le détail',
      'ck.pendingNote': 'Les mouvements attendus restent hors du solde jusqu’à leur confirmation.',
      'ck.netting': 'Variante : compensation Augustin ⇄ Bob (non exécutée)',
      'ck.nettingBody': 'Augustin est le canal du dispatch de Bob. Compenser {amount} laisserait Augustin à {a} et Bob à {b} ; le net reste {net}. Tant qu’Augustin n’a pas retransmis, la créance sur lui et la dette envers Bob coexistent. Les positions ci-dessus et le pont Net Worth restent bruts.',
      'ck.nettingNone': 'Les soldes Augustin et Bob vont dans le même sens : rien à compenser.',
      'ck.legacy': 'Rapprochement détaillé',
      'ck.unavailable': 'Indisponible', 'ck.viewError': 'Cette vue n’a pas pu s’afficher. Les autres vues restent disponibles.',
      'ck.empty': 'Aucune donnée pour cette vue pour l’instant.',

      'rd.title': 'Radar USDT',
      'rd.buy': 'Acheter de l’USDT en AED', 'rd.sell': 'Vendre de l’USDT en MAD',
      'rd.observed': 'Prix observé', 'rd.reference': 'Référence',
      'rd.peg': 'Parité AED/USD', 'rd.usdMad': 'USD/MAD',
      'rd.spread': 'Écart à la référence', 'rd.amount': 'Montant étudié',
      'rd.sources': 'Sources', 'rd.updated': 'Mis à jour à {time}', 'rd.notYet': 'En attente du premier relevé',
      'rd.live': 'en direct ({src})', 'rd.timeout': 'délai dépassé', 'rd.down': 'indisponible',
      'rd.manual': 'valeur saisie ou historique', 'rd.loading': 'Vérification des sources…',
      'rd.note': 'Vérifier l’heure de mise à jour avant de comparer les offres. Une source qui ne répond pas garde la dernière valeur saisie.',
      'rd.reserved': 'Section réservée',

      'tx.heading': 'Transactions',
      'tx.scope': 'Opérations 2026. L’exercice 2025 est clos et entre comme report.',
      'tx.company': 'Valeur entreprise', 'tx.personalEUR': 'Valeur perso €', 'tx.personalMAD': 'Valeur perso DH',
      'tx.companyTag': 'Entreprise', 'tx.personalTag': 'Perso', 'tx.category': 'Catégorie',
      'tx.executed': 'Exécuté', 'tx.original': 'Base d’origine', 'tx.equivalent': 'Équivalent',
      'tx.operation': 'Opération', 'tx.kind': 'Type', 'tx.status': 'Statut', 'tx.party': 'Contrepartie', 'tx.all': 'Tout',
      'tx.count': n => n === 1 ? '1 transaction' : n + ' transactions',
      'tx.confirmedNet': 'Mouvement net confirmé', 'tx.noConfirmed': 'Aucun mouvement confirmé',
      'tx.thirdParty': n => n === 1 ? '1 règlement hors de ces comptes' : n + ' règlements hors de ces comptes',
      'tx.empty': 'Aucune transaction ne correspond à ces filtres.',
      'tx.none': 'Aucune transaction enregistrée pour l’instant.',
      'tx.undated': 'Sans date',
      'kind.invoice': 'Facture', 'kind.receipt': 'Encaissement', 'kind.transfer': 'Virement', 'kind.adjustment': 'Ajustement',
      'state.issued': 'Émise', 'state.confirmed': 'Confirmé', 'state.pending': 'En attente',
      'dir.incoming': 'Entrant', 'dir.outgoing': 'Sortant',
      'tx.issuedOn': 'Émise le', 'tx.confirmedOn': 'Confirmé le', 'tx.expectedOn': 'Prévu le', 'tx.dateMissing': 'Date non documentée',
      'tx.included': 'Inclus dans les mouvements confirmés',
      'tx.excluded': 'Hors mouvements confirmés',
      'tx.outside': 'Réglé entre d’autres comptes : confirmé, sans mouvement de ce côté',
      'tx.period': 'Période', 'tx.related': 'Opérations liées', 'tx.proof': 'Justificatif', 'tx.note': 'Note', 'tx.valuation': 'Calcul des équivalents',
      'proof.verified': 'Vérifié ({src})', 'proof.missing': 'Aucune pièce archivée', 'proof.na': 'Sans objet',
      'op.rtlInvoice': 'Facture RTL', 'op.rtlReceipt': 'Paiement RTL encaissé', 'op.rtlToInvoice': 'Prestation RTL à facturer',
      'op.azcsCollected': 'Council encaissé par AZCS',
      'op.bvInvoice': 'Facture AZCS à Bridgevale', 'op.bvPayment': 'Règlement Bridgevale',
      'op.madTransfer': 'Virement DH', 'op.inProgress': 'Virement DH en cours',
      'op.adjustment': 'Ajustement',
      'op.councilInvoice': 'Facture council', 'op.councilPaid': 'Council payé par le client',
      'op.bobInvoice': 'Facture', 'op.bobPaid': 'Paiement reçu',
      'op.transfer': 'Virement DH', 'op.dispatch': 'Virement DH pour vous', 'op.dispatchAmine': 'Dispatch DH pour Bob',
      'val.augustin': 'Perso EUR = valeur entreprise × {f}. DH = valeur entreprise × {rate} (taux du dossier).',
      'val.council': 'Net DH = HT × taux appliqué {rate} = {dh} DH, moins la retenue de {pct} % ({ret} DH) = {net} DH. Perso EUR = net DH ÷ {rate}.',
      'val.councilNoRate': 'Aucun taux appliqué n’est documenté pour cette facture : seul le montant d’origine est affiché.',
      'val.transfer': 'Indicatif : équivalent entreprise = DH ÷ ({rate} × (1 − {pct} %)) ; perso EUR = DH ÷ {rate}. Utilise le taux appliqué unique documenté pour ce dossier.',
      'val.transferNoRate': 'Aucun taux appliqué unique n’est documenté pour ce dossier : les équivalents ne sont pas affichés.',
      'val.mgmt': 'La commission de gestion de {pct} % de l’intermédiaire reste hors du solde.',
    },
  };

  let langue = 'en';
  try {
    const v = racine && racine.localStorage ? racine.localStorage.getItem(CLE_STOCKAGE) : null;
    if (LANGUES.includes(v)) langue = v;
  } catch (e) { /* storage blocked: stay in English */ }

  const ecouteurs = [];

  function t(cle, vars) {
    let s = DICT[langue][cle];
    if (s == null) s = DICT.en[cle];
    if (s == null) return cle;
    if (typeof s === 'function') return s(vars);
    if (!vars) return s;
    return s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? String(vars[k]) : m));
  }

  const locale = () => (langue === 'fr' ? 'fr-FR' : 'en-GB');
  const MOINS = '−';

  /** Grouped number in the current language. `dec` fixed decimals, or {min,max}. */
  function nombre(n, dec) {
    const o = typeof dec === 'object' && dec ? dec : { min: dec || 0, max: dec || 0 };
    // French groups digits with a narrow no-break space (U+202F), nearly invisible at display
    // sizes with tight tracking: a regular no-break space keeps "11 600" readable.
    return new Intl.NumberFormat(locale(), { minimumFractionDigits: o.min, maximumFractionDigits: o.max }).format(n).replace(/\u202f/g, '\u00a0');
  }

  /** Amount with its native currency: DH without decimals, EUR up to cents. */
  function montant(n, devise, signe) {
    if (n == null || !Number.isFinite(n)) return '—';
    const mad = devise === 'MAD' || devise === 'DH';
    const v = mad ? Math.round(n) : Math.round(n * 100) / 100;
    const abs = nombre(Math.abs(v), mad ? 0 : { min: 0, max: 2 });
    const prefixe = v < 0 ? MOINS : (signe && v > 0 ? '+' : '');
    return prefixe + abs + ' ' + (mad ? 'DH' : devise);
  }

  function date(iso) {
    if (!iso) return '';
    const d = new Date(iso + 'T12:00:00Z');
    if (Number.isNaN(d.getTime())) return String(iso); // an unreadable date is shown as typed, never thrown
    return new Intl.DateTimeFormat(locale(), { dateStyle: 'medium', timeZone: 'UTC' }).format(d);
  }

  function mois(cle) {
    const s = new Intl.DateTimeFormat(locale(), { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(cle + '-01T12:00:00Z'));
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function heure(d) {
    return new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(d);
  }

  function pourcent(x, dec) {
    return new Intl.NumberFormat(locale(), { style: 'percent', minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 0 }).format(x);
  }

  /** Static markup: data-i18n="key" → textContent; data-i18n-html → innerHTML (own strings only);
   *  data-i18n-attr="aria-label:key;placeholder:key". */
  function appliquer(rac) {
    const doc = racine && racine.document;
    if (!doc) return;
    if (doc.documentElement) doc.documentElement.lang = langue;
    const base = rac || doc;
    if (!base.querySelectorAll) return;
    base.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.getAttribute('data-i18n'), lireVars(el)); });
    base.querySelectorAll('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.getAttribute('data-i18n-html')); });
    base.querySelectorAll('[data-i18n-attr]').forEach(el => {
      el.getAttribute('data-i18n-attr').split(';').forEach(paire => {
        const [attr, cle] = paire.split(':');
        if (attr && cle) el.setAttribute(attr.trim(), t(cle.trim(), lireVars(el)));
      });
    });
    base.querySelectorAll('select[data-langue]').forEach(s => { s.value = langue; });
  }
  function lireVars(el) {
    const v = el.getAttribute('data-i18n-vars');
    if (!v) return undefined;
    try { return JSON.parse(v); } catch (e) { return undefined; }
  }

  function definir(l) {
    if (!LANGUES.includes(l) || l === langue) { appliquer(); return; }
    langue = l;
    try { if (racine && racine.localStorage) racine.localStorage.setItem(CLE_STOCKAGE, l); } catch (e) { /* not remembered */ }
    appliquer();
    ecouteurs.slice().forEach(f => { try { f(l); } catch (e) { if (racine && racine.console) racine.console.error('[i18n]', e); } });
  }

  function surChangement(f) { ecouteurs.push(f); }

  return {
    t, nombre, montant, date, mois, heure, pourcent, appliquer, definir, surChangement, locale,
    get langue() { return langue; }, LANGUES, CLE_STOCKAGE, DICT, MOINS,
  };
});
