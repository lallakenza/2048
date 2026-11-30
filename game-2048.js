// ============================================================
// game-2048.js — Classic 2048 game module (cover/decoy)
// ============================================================
// Self-contained 2048 implementation used as a cover screen
// for the facturation portal. When a wrong "name" is entered
// in the auth gate, this game is unlocked so the page looks
// like a real game site. The real reconciliation UI is only
// reached by submitting one of the AES passwords (TIGRE
// / COUPA / BINGA).
//
// Difficulty:
//   - 4×4 grid, target 2048
//   - 5×5 grid, target 4096
//   - 6×6 grid, target 8192
//
// API (window.Game2048):
//   start({mountEl, gridSize, target, playerName,
//          scoreEl, bestEl})
//     → builds DOM, attaches handlers, starts a new game.
//       scoreEl/bestEl are external nodes (in the cover header,
//       outside mountEl) updated on every move.
//   stop()
//     → detaches handlers, clears mount node
//
// All DOM created lives inside `mountEl`; styles live in
// index.html (selectors prefixed with .g- to avoid clashes).
// ============================================================

(function () {
  'use strict';
  // Interface language (render-i18n.js); the game still works without it.
  function t(cle, vars) {
    if (window.I18N) return window.I18N.t(cle, vars);
    return cle;
  }

  // ---- module state ---------------------------------------
  var state = null;            // current game instance state
  var keyHandler = null;       // bound document keydown handler
  var touchHandlers = null;    // bound touchstart/touchend handlers
  var mountEl = null;          // root container provided by caller
  var scoreEl = null;          // external score display (caller-provided)
  var bestEl  = null;          // external best display (caller-provided)

  // ---- helpers --------------------------------------------
  function makeGrid(n) {
    var g = new Array(n);
    for (var i = 0; i < n; i++) {
      g[i] = new Array(n);
      for (var j = 0; j < n; j++) g[i][j] = 0;
    }
    return g;
  }

  function clone(g) {
    return g.map(function (row) { return row.slice(); });
  }

  function emptyCells(g) {
    var out = [];
    for (var i = 0; i < g.length; i++)
      for (var j = 0; j < g.length; j++)
        if (g[i][j] === 0) out.push([i, j]);
    return out;
  }

  function spawnTile(g) {
    var empties = emptyCells(g);
    if (empties.length === 0) return false;
    var pick = empties[Math.floor(Math.random() * empties.length)];
    g[pick[0]][pick[1]] = Math.random() < 0.9 ? 2 : 4;
    return true;
  }

  // Slide a single row to the LEFT, merging adjacent equals once.
  // Returns { row: newRow, gained: scoreGain, moved: bool }
  function slideRowLeft(row) {
    var n = row.length;
    var compact = row.filter(function (v) { return v !== 0; });
    var merged = [];
    var gained = 0;
    var i = 0;
    while (i < compact.length) {
      if (i + 1 < compact.length && compact[i] === compact[i + 1]) {
        var v = compact[i] * 2;
        merged.push(v);
        gained += v;
        i += 2;
      } else {
        merged.push(compact[i]);
        i += 1;
      }
    }
    while (merged.length < n) merged.push(0);
    var moved = false;
    for (var k = 0; k < n; k++) if (merged[k] !== row[k]) { moved = true; break; }
    return { row: merged, gained: gained, moved: moved };
  }

  // Move the whole grid in a direction by transposing/reversing
  // around the canonical "left slide" primitive.
  // dir ∈ {'left','right','up','down'}
  function move(g, dir) {
    var n = g.length;
    var totalGain = 0;
    var anyMoved = false;

    function transpose(m) {
      var t = makeGrid(n);
      for (var i = 0; i < n; i++)
        for (var j = 0; j < n; j++) t[j][i] = m[i][j];
      return t;
    }
    function reverseRows(m) {
      return m.map(function (r) { return r.slice().reverse(); });
    }

    var work = clone(g);
    if (dir === 'right') work = reverseRows(work);
    else if (dir === 'up') work = transpose(work);
    else if (dir === 'down') work = reverseRows(transpose(work));

    for (var i = 0; i < n; i++) {
      var res = slideRowLeft(work[i]);
      work[i] = res.row;
      totalGain += res.gained;
      if (res.moved) anyMoved = true;
    }

    if (dir === 'right') work = reverseRows(work);
    else if (dir === 'up') work = transpose(work);
    else if (dir === 'down') work = transpose(reverseRows(work));

    return { grid: work, gained: totalGain, moved: anyMoved };
  }

  function maxTile(g) {
    var m = 0;
    for (var i = 0; i < g.length; i++)
      for (var j = 0; j < g.length; j++)
        if (g[i][j] > m) m = g[i][j];
    return m;
  }

  function canMove(g) {
    if (emptyCells(g).length > 0) return true;
    var n = g.length;
    for (var i = 0; i < n; i++) {
      for (var j = 0; j < n; j++) {
        var v = g[i][j];
        if (i + 1 < n && g[i + 1][j] === v) return true;
        if (j + 1 < n && g[i][j + 1] === v) return true;
      }
    }
    return false;
  }

  // ---- DOM ------------------------------------------------
  function buildDOM(n) {
    // Build a static n×n grid of empty backing cells, then a
    // separate tile layer that we redraw on each render.
    // The visual layers are hidden from assistive technology: a parallel,
    // visually hidden grid (.g-sr) exposes rows, columns and values instead.
    var html = '';
    html += '<div class="g-sr" role="grid" aria-label="' + t('game.board', { n: n }) + '" aria-rowcount="' + n + '" aria-colcount="' + n + '"></div>';
    html += '<div class="g-grid" data-size="' + n + '" aria-hidden="true">';
    for (var i = 0; i < n * n; i++) {
      html += '<div class="g-cell"></div>';
    }
    html += '</div>';
    html += '<div class="g-tiles" data-size="' + n + '" aria-hidden="true"></div>';
    return html;
  }

  function renderTiles(g, scoreNode, score, bestNode, best) {
    var n = g.length;
    var tilesLayer = mountEl.querySelector('.g-tiles');
    if (!tilesLayer) return;
    var html = '';
    for (var i = 0; i < n; i++) {
      for (var j = 0; j < n; j++) {
        var v = g[i][j];
        if (v === 0) continue;
        // value class clamped to 8192 for color palette; bigger
        // values reuse the highest tier so the page never breaks
        // on continued play past the target.
        var tier = Math.min(v, 8192);
        // Long values get a smaller font (1024+ is 4 digits)
        var size = v >= 1024 ? ' g-small' : (v >= 128 ? ' g-med' : '');
        html += '<div class="g-tile g-v' + tier + size + '"'
              + ' style="--gx:' + j + ';--gy:' + i + '">'
              + v + '</div>';
      }
    }
    tilesLayer.innerHTML = html;
    if (scoreNode) scoreNode.textContent = score;
    if (bestNode) bestNode.textContent = best;
    renderAccessible(g);
  }

  // Accessible mirror of the board: one row per line, one cell per tile,
  // each cell named with its position and value ("vide" when empty).
  function renderAccessible(g) {
    var sr = mountEl && mountEl.querySelector('.g-sr');
    if (!sr) return;
    var n = g.length, html = '';
    for (var i = 0; i < n; i++) {
      html += '<div role="row" aria-rowindex="' + (i + 1) + '">';
      for (var j = 0; j < n; j++) {
        var v = g[i][j];
        html += '<span role="gridcell" aria-colindex="' + (j + 1) + '">'
              + t('game.cell', { r: i + 1, c: j + 1, v: v ? v : t('game.empty') }) + '</span>';
      }
      html += '</div>';
    }
    sr.innerHTML = html;
  }

  // Polite announcement after each action; assertive for the end of the game.
  function dirLabel(dir) { return t('dir.' + dir); }
  function announce(text, urgent) {
    var live = mountEl && mountEl.querySelector(urgent ? '.g-live-urgent' : '.g-live');
    if (!live) return;
    live.textContent = '';
    // Re-set on the next frame so identical consecutive messages are re-announced.
    setTimeout(function () { live.textContent = text; }, 30);
  }

  // ---- best score (per-grid-size, localStorage) -----------
  function bestKey(n) { return 'g2048_best_' + n; }
  function readBest(n) {
    try {
      var raw = localStorage.getItem(bestKey(n));
      var v = raw ? parseInt(raw, 10) : 0;
      return isNaN(v) ? 0 : v;
    } catch (e) { return 0; }
  }
  function writeBest(n, v) {
    try { localStorage.setItem(bestKey(n), String(v)); } catch (e) {}
  }

  // ---- input ---------------------------------------------
  var KEY_MAP = {
    'ArrowLeft': 'left', 'ArrowRight': 'right',
    'ArrowUp': 'up', 'ArrowDown': 'down',
    'a': 'left', 'A': 'left', 'd': 'right', 'D': 'right',
    'w': 'up', 'W': 'up', 's': 'down', 'S': 'down',
    'h': 'left', 'l': 'right', 'k': 'up', 'j': 'down'
  };

  function attachInput() {
    keyHandler = function (e) {
      if (!state || state.over) return;
      var dir = KEY_MAP[e.key];
      if (!dir) return;
      e.preventDefault();
      doMove(dir);
    };
    document.addEventListener('keydown', keyHandler);

    var touchStart = null;
    function onStart(e) {
      if (!e.touches || e.touches.length === 0) return;
      touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
    function onEnd(e) {
      if (!touchStart || !e.changedTouches || e.changedTouches.length === 0) return;
      var t = e.changedTouches[0];
      var dx = t.clientX - touchStart.x;
      var dy = t.clientY - touchStart.y;
      touchStart = null;
      var ax = Math.abs(dx), ay = Math.abs(dy);
      if (Math.max(ax, ay) < 24) return;  // dead zone
      var dir = ax > ay ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      doMove(dir);
    }
    var grid = mountEl.querySelector('.g-grid');
    if (grid) {
      grid.addEventListener('touchstart', onStart, { passive: true });
      grid.addEventListener('touchend', onEnd, { passive: true });
      touchHandlers = { el: grid, onStart: onStart, onEnd: onEnd };
    }
  }

  function detachInput() {
    if (keyHandler) {
      document.removeEventListener('keydown', keyHandler);
      keyHandler = null;
    }
    if (touchHandlers) {
      touchHandlers.el.removeEventListener('touchstart', touchHandlers.onStart);
      touchHandlers.el.removeEventListener('touchend', touchHandlers.onEnd);
      touchHandlers = null;
    }
  }

  // ---- game loop ------------------------------------------
  function doMove(dir) {
    var res = move(state.grid, dir);
    if (!res.moved) {
      announce(t('game.noMove', { dir: dirLabel(dir) }));
      return;
    }
    state.grid = res.grid;
    state.score += res.gained;
    if (state.score > state.best) {
      state.best = state.score;
      writeBest(state.size, state.best);
    }
    spawnTile(state.grid);
    render();
    announce(t(res.gained ? 'game.moved' : 'game.noMerge',
      { dir: dirLabel(dir), gain: res.gained, score: state.score, max: maxTile(state.grid) }));
    // Win: tile reached target. We allow continued play, so
    // we only fire the message once per game.
    if (!state.wonShown && maxTile(state.grid) >= state.target) {
      state.wonShown = true;
      showMessage(t('game.win', { target: state.target }), /*win=*/true);
      return;
    }
    // Loss: no possible moves left.
    if (!canMove(state.grid)) {
      state.over = true;
      showMessage(t('game.over', { score: state.score }), /*win=*/false);
    }
  }

  function showMessage(text, isWin) {
    var msg = mountEl.querySelector('.g-message');
    var msgText = mountEl.querySelector('.g-message-text');
    if (!msg || !msgText) return;
    msgText.textContent = text;
    state.message = isWin ? 'win' : 'over';
    msg.className = 'g-message show ' + (isWin ? 'g-win' : 'g-lose');
    msg.setAttribute('aria-hidden', 'false');
    announce(text.replace(/[.!]?\s*$/, '.') + ' ' + t(isWin ? 'game.winHint' : 'game.overHint'), true);
    // Move focus into the dialog so keyboard users land on its actions.
    var first = msg.querySelector(isWin ? '.g-btn-keep' : '.g-btn-new');
    if (first) first.focus();
  }

  function hideMessage() {
    var msg = mountEl.querySelector('.g-message');
    if (msg) { msg.className = 'g-message'; msg.setAttribute('aria-hidden', 'true'); }
    if (state) state.message = null;
    var urgent = mountEl.querySelector('.g-live-urgent');
    if (urgent) urgent.textContent = ''; // a finished game's alert must not linger
    var board = mountEl.querySelector('.g-board');
    if (board) board.focus();
  }

  function render() {
    // Score/best nodes were provided by the caller via start() opts —
    // they live in the cover header, OUTSIDE mountEl, so we can't
    // querySelector them locally.
    renderTiles(state.grid, scoreEl, state.score, bestEl, state.best);
  }

  // ---- public API -----------------------------------------
  function start(opts) {
    opts = opts || {};
    var size = opts.gridSize || 4;
    var target = opts.target || 2048;
    var name = opts.playerName || t('cover.player');
    var mount = opts.mountEl;
    if (!mount) {
      console.error('[Game2048] start: missing mountEl');
      return;
    }
    stop();  // idempotent if not running
    mountEl  = mount;
    scoreEl  = opts.scoreEl || null;
    bestEl   = opts.bestEl  || null;

    // Header (player + mode + score + restart) is owned by the
    // outer cover; we only own the grid + tiles + message overlay.
    mount.innerHTML = ''
      + '<div class="g-board g-size-' + size + '" tabindex="0" role="application"'
      +   ' aria-roledescription="' + t('game.roledesc') + '" aria-label="' + t('game.label', { name: name.replace(/[<>&"]/g, ''), n: size, target: target }) + '"'
      +   ' aria-describedby="g-aide">'
      +   '<p id="g-aide" class="g-sr-only">' + t('game.help') + '</p>'
      +   '<div class="g-live g-sr-only" role="status" aria-live="polite" aria-atomic="true"></div>'
      +   '<div class="g-live-urgent g-sr-only" role="alert" aria-live="assertive" aria-atomic="true"></div>'
      +   buildDOM(size)
      +   '<div class="g-message" role="dialog" aria-modal="false" aria-hidden="true" aria-labelledby="g-message-texte">'
      +     '<p class="g-message-text" id="g-message-texte"></p>'
      +     '<div class="g-message-actions">'
      +       '<button class="g-btn g-btn-keep" type="button">' + t('game.keep') + '</button>'
      +       '<button class="g-btn g-btn-new" type="button">' + t('game.new') + '</button>'
      +     '</div>'
      +   '</div>'
      + '</div>';

    // Wire message buttons
    mount.querySelector('.g-btn-keep').addEventListener('click', hideMessage);
    mount.querySelector('.g-btn-new').addEventListener('click', function () {
      hideMessage();
      newGame();
    });

    state = {
      size: size,
      target: target,
      name: name,
      grid: makeGrid(size),
      score: 0,
      best: readBest(size),
      over: false,
      wonShown: false
    };

    spawnTile(state.grid);
    spawnTile(state.grid);
    attachInput();
    render();
    var board = mount.querySelector('.g-board');
    if (board) board.focus();
    announce(t('game.started', { n: size, target: target }));
  }

  function newGame() {
    if (!state) return;
    state.grid = makeGrid(state.size);
    state.score = 0;
    state.over = false;
    state.wonShown = false;
    spawnTile(state.grid);
    spawnTile(state.grid);
    render();
    var urgent = mountEl.querySelector('.g-live-urgent');
    if (urgent) urgent.textContent = '';
    announce(t('game.restarted'));
  }

  function stop() {
    detachInput();
    if (mountEl) mountEl.innerHTML = '';
    state = null;
    mountEl = null;
    scoreEl = null;
    bestEl  = null;
  }

  // Language change during a game: labels, help, buttons, board mirror and an open
  // end-of-game message follow the new language; the game itself is untouched.
  function localiser() {
    if (!state || !mountEl) return;
    var board = mountEl.querySelector('.g-board');
    if (board) {
      board.setAttribute('aria-roledescription', t('game.roledesc'));
      board.setAttribute('aria-label', t('game.label', { name: String(state.name).replace(/[<>&"]/g, ''), n: state.size, target: state.target }));
    }
    var aide = mountEl.querySelector('#g-aide');
    if (aide) aide.textContent = t('game.help');
    var sr = mountEl.querySelector('.g-sr');
    if (sr) sr.setAttribute('aria-label', t('game.board', { n: state.size }));
    var keep = mountEl.querySelector('.g-btn-keep'), nw = mountEl.querySelector('.g-btn-new');
    if (keep) keep.textContent = t('game.keep');
    if (nw) nw.textContent = t('game.new');
    var msgText = mountEl.querySelector('.g-message-text');
    if (msgText && state.message) msgText.textContent = state.message === 'win' ? t('game.win', { target: state.target }) : t('game.over', { score: state.score });
    renderAccessible(state.grid);
  }

  window.Game2048 = {
    start: start,
    stop: stop,
    newGame: newGame,
    localiser: localiser
  };
})();
