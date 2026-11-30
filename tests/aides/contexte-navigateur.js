// Minimal browser-like sandbox to load the site's classic scripts in Node (no DOM library).
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const RACINE = path.join(__dirname, '..', '..');
const noop = () => {};

function element() {
  return { style: {}, dataset: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    appendChild: noop, removeChild: noop, setAttribute: noop, removeAttribute: noop, getAttribute: () => null,
    addEventListener: noop, removeEventListener: noop, querySelector: () => null, querySelectorAll: () => [],
    focus: noop, blur: noop, innerHTML: '', textContent: '', disabled: false, value: '' };
}

/** Loads the given repo files into a fresh context. `extra` is merged into the global scope. */
function contexte(fichiers, extra = {}) {
  const elements = {};
  const ctx = {
    console, Math, Date, JSON, Intl, Number, String, Array, Object, Set, Map, Promise, RegExp, Error, Symbol,
    setTimeout, clearTimeout, setInterval: () => 0, clearInterval: noop, queueMicrotask,
    AbortController, URL, URLSearchParams, TextEncoder, TextDecoder,
    btoa: s => Buffer.from(s, 'binary').toString('base64'), atob: s => Buffer.from(s, 'base64').toString('binary'),
    unescape, escape, encodeURIComponent, decodeURIComponent, parseFloat, parseInt, isNaN, isFinite,
    fetch: () => Promise.reject(new Error('réseau coupé (test)')),
    localStorage: (() => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; })(),
    document: { getElementById: id => (elements[id] = elements[id] || element()), querySelector: () => null, querySelectorAll: () => [],
      createElement: element, createTextNode: t => ({ textContent: t }), addEventListener: noop, removeEventListener: noop,
      body: element(), documentElement: element(), hidden: false, visibilityState: 'visible' },
    navigator: { userAgent: 'node' }, location: { hostname: 'localhost', search: '' },
    requestAnimationFrame: noop, cancelAnimationFrame: noop, addEventListener: noop, removeEventListener: noop,
    __elements: elements,
    ...extra,
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const f of fichiers) vm.runInContext(fs.readFileSync(path.join(RACINE, f), 'utf8'), ctx, { filename: f });
  return ctx;
}

module.exports = { contexte, RACINE };
