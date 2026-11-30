// ============================================================
// RENDER-MAIN.JS — Main rendering orchestration + dynamic tab system
// ============================================================

// ---- TAB CONFIGURATION (single source of truth) ----
// access: 'full' → visible en mode full (TIGRE/BINGA). 'priv' → BINGA only.
// soloMode: si présent, le tab est AUSSI visible quand ACCESS_MODE === soloMode
//   (porte dédiée d'un tiers). Garantit l'isolement : COUPA (benoit) ne voit
//   que Benoit, EPONGE (bob) ne voit que Bob — jamais les deux.
// label: clé de traduction (render-i18n.js).
const TAB_CONFIG = [
  { id: 'amine',    label: 'tab.amine',    access: 'full' },
  { id: 'augustin', label: 'tab.augustin', access: 'full' },
  { id: 'benoit',   label: 'tab.benoit',   access: 'full', soloMode: 'benoit' },
  { id: 'bob',      label: 'tab.bob',      access: 'full', soloMode: 'bob' },
  { id: 'radar',    label: 'tab.radar',    access: 'priv' },
  { id: 'fxp2p',    label: 'tab.fxp2p',    access: 'priv' },
  { id: 'gains',    label: 'tab.gains',    access: 'priv' },
];

const libelleOnglet = t => (window.I18N ? window.I18N.t(t.label) : t.id);

// ---- Detailed view of a panel ----
// Reconciliations and tools render in the interface language (render-helpers.js:
// definirLangueDefaut for asynchronous updates, avecLangue for this explicit render).
function renderAncien(id) {
  if (typeof avecLangue === 'function' && window.I18N) return avecLangue(window.I18N.langue, () => renderAncienBrut(id));
  return renderAncienBrut(id);
}
function renderAncienBrut(id) {
  switch (id) {
    case 'amine': return renderAmine();
    case 'augustin': {
      const y = window.azYear || 2026;
      return y === 0 ? renderAugustinAll() : y === 2025 ? renderAugustin2025() : renderAugustin2026();
    }
    case 'benoit': {
      const y = window.baYear || 2026;
      return y === 0 ? renderBenoitAll() : y === 2025 ? renderBenoit2025() : renderBenoit2026();
    }
    case 'bob': return renderBob();
    case 'radar': return renderRadar();
    case 'fxp2p': return renderFXP2P();
    case 'gains': return renderMesGains();
  }
  return '';
}

// ---- Render a single panel by id ----
// Counterparty views and "My position": cockpit (synthesis + ledger) then the detailed
// reconciliation. Radar: header then the tool. FX P2P and My gains: the tools. Each detailed
// body lives in #legacy-<id> so year switches and toggles re-render it without touching the
// cockpit.
function renderPanel(id) {
  const el = document.getElementById(id);
  if (!el) return;
  if (id === 'amine' || id === 'augustin' || id === 'benoit' || id === 'bob') {
    el.innerHTML = rendrePanneauCockpit(id, renderAncien(id));
  } else if (id === 'radar') {
    el.innerHTML = rendrePanneauRadar(renderAncien(id));
  } else {
    const langue = window.I18N ? window.I18N.langue : 'fr';
    el.innerHTML = `<h1 class="ck-title">${libelleOnglet(TAB_CONFIG.find(t => t.id === id))}</h1>`
      + `<div class="ck-legacy-body ck-legacy-open" id="legacy-${id}" lang="${langue}">${renderAncien(id)}</div>`;
  }
}

// ---- Visibility: single source of truth ----
// Honors window.RADAR_ONLY (set when the user typed BINANCE) to restrict
// the UI to the Radar tab only. Standard access-level rules otherwise.
function isTabVisible(t) {
  if (window.RADAR_ONLY) return t.id === 'radar';
  const mode = window.ACCESS_MODE;
  const priv = window.PRIV;
  // Priv tabs (Radar / FX / Gains) need BINGA.
  if (t.access === 'priv') return !!priv;
  // Full mode (TIGRE / BINGA) sees every 'full' tab — incl. counterparty tabs.
  if (mode === 'full') return t.access === 'full';
  // Counterparty solo modes (COUPA → benoit, EPONGE → bob) see ONLY their tab.
  return !!(t.soloMode && mode === t.soloMode);
}

// ---- Render all visible panels (skip hidden ones to avoid missing-data crashes) ----
// One view that fails (unexpected data, missing block) no longer stops the others nor
// leaves the loading overlay on screen: it shows an explicit unavailable state.
function renderAll() {
  TAB_CONFIG.forEach(t => {
    if (!isTabVisible(t)) return;
    try {
      renderPanel(t.id);
    } catch (e) {
      console.error('[vue ' + t.id + ']', e);
      const el = document.getElementById(t.id);
      if (el) el.innerHTML = `<h1 class="ck-title">${libelleOnglet(t)}</h1><p class="ck-empty" role="alert" data-i18n="ck.viewError">${window.I18N ? window.I18N.t('ck.viewError') : 'Unavailable'}</p>`;
    }
  });
}

// ---- Build tabs + panels from TAB_CONFIG ----
// WAI-ARIA tabs: buttons in a tablist, roving tabindex, arrow keys / Home / End.
// A dedicated access has a single view: the tab bar is then hidden.
function buildTabs() {
  const tabBar = document.getElementById('tabBar');
  const content = document.getElementById('content');
  if (!tabBar || !content) return;

  tabBar.innerHTML = '';
  content.innerHTML = '';
  tabBar.setAttribute('role', 'tablist');
  if (window.I18N) tabBar.setAttribute('aria-label', window.I18N.t('tabs.label'));

  TAB_CONFIG.forEach(t => {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'tab';
    tab.id = 'tab-' + t.id;
    tab.textContent = libelleOnglet(t);
    tab.dataset.tab = t.id;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', t.id);
    tab.setAttribute('aria-selected', 'false');
    tab.tabIndex = -1;
    tab.hidden = !isTabVisible(t);
    tab.onclick = function() { showTab(t.id); };
    tabBar.appendChild(tab);

    let panel = document.getElementById(t.id);
    if (!panel) {
      panel = document.createElement('div');
      panel.id = t.id;
      panel.className = 'panel';
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', 'tab-' + t.id);
      panel.tabIndex = -1;
      content.appendChild(panel);
    }
  });

  tabBar.onkeydown = function(e) {
    const tabs = Array.from(tabBar.querySelectorAll('.tab')).filter(b => !b.hidden);
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    let j = null;
    if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = tabs.length - 1;
    if (j === null) return;
    e.preventDefault();
    showTab(tabs[j].dataset.tab);
    tabs[j].focus();
  };

  refreshTabVisibility();
  // Direct link (#augustin…) honoured only for a view this access may open.
  const demande = (location.hash || '').replace('#', '');
  const autorise = TAB_CONFIG.find(t => t.id === demande && isTabVisible(t));
  const premier = TAB_CONFIG.find(isTabVisible);
  // An unauthorised or unknown hash is replaced by the view actually shown.
  if (autorise || premier) showTab((autorise || premier).id, { sansHash: !autorise && !demande });
}

// ---- Tab switching ----
function showTab(id, opts) {
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.tab').forEach(t => {
    const actif = t.dataset.tab === id;
    t.classList.toggle('active', actif);
    t.setAttribute('aria-selected', actif ? 'true' : 'false');
    t.tabIndex = actif ? 0 : -1;
  });
  const panel = document.getElementById(id);
  if (panel) panel.classList.add('active');
  if (!(opts && opts.sansHash)) {
    try { history.replaceState(null, '', '#' + id); } catch (e) { /* file:// or sandbox */ }
  }
}

// ---- Refresh tab visibility (called when PRIV changes) ----
function refreshTabVisibility() {
  let visibles = 0;
  TAB_CONFIG.forEach(t => {
    const tab = document.getElementById('tab-' + t.id);
    const v = isTabVisible(t);
    if (tab) tab.hidden = !v;
    if (v) visibles++;
  });
  const bar = document.getElementById('tabBar');
  if (bar) bar.hidden = visibles <= 1;
}

// ---- Language change: tab labels and the translated parts of each panel ----
function relocaliserOnglets() {
  const bar = document.getElementById('tabBar');
  if (bar && window.I18N) bar.setAttribute('aria-label', window.I18N.t('tabs.label'));
  TAB_CONFIG.forEach(t => {
    const tab = document.getElementById('tab-' + t.id);
    if (tab) tab.textContent = libelleOnglet(t);
    if (t.id === 'fxp2p' || t.id === 'gains') {
      const h = document.querySelector('#' + t.id + ' > .ck-title');
      if (h) h.textContent = libelleOnglet(t);
    }
  });
  if (typeof ckRelocaliser === 'function') ckRelocaliser();
  if (window.I18N) window.I18N.appliquer(document.getElementById('content'));
}
