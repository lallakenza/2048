// Taux de marché privés rattachés aux factures par clé, plus par rang (AUD-10).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { contexte } = require('./aides/contexte-navigateur.js');
const { rattacherTauxPrives } = contexte(['render-helpers.js']);

const factures = () => [
  { ref: 'INX001', mois: 'Janvier 2030' },
  { ref: 'INX002', mois: 'Février 2030' },
  { ref: 'INX003', mois: 'Octobre 2029' },
];
const overlayHistorique = [ // indexé par rang, sans ref : forme des données existantes
  { mois: 'Janvier 2030', tauxMarche: 10.71 },
  { mois: 'Février 2030', tauxMarche: 10.72 },
  { mois: 'Octobre 2029 backlog', tauxMarche: 10.69 },
];
const taux = l => Object.fromEntries(l.map(f => [f.ref, f.tauxMarche]));

test('le réordonnancement des factures ne change pas leur taux', () => {
  const a = factures(); rattacherTauxPrives(a, overlayHistorique, 't');
  const b = factures().reverse(); const r = rattacherTauxPrives(b, overlayHistorique, 't');
  assert.deepEqual(taux(b), taux(a));
  assert.deepEqual(taux(a), { INX001: 10.71, INX002: 10.72, INX003: 10.69 });
  assert.equal(r.anomalies.length, 0, [...r.anomalies].join());
});

test('une entrée portant une ref est rattachée par ref, quel que soit son rang', () => {
  const l = factures();
  rattacherTauxPrives(l, [{ ref: 'inx003', tauxMarche: 1 }, { ref: 'INX001', tauxMarche: 2 }, { ref: 'INX002', tauxMarche: 3 }], 't');
  assert.deepEqual(taux(l), { INX001: 2, INX002: 3, INX003: 1 });
});

test('un taux absent reste absent et est signalé, sans complétion', () => {
  const l = factures();
  const r = rattacherTauxPrives(l, overlayHistorique.slice(0, 2), 't');
  assert.equal(l[2].tauxMarche, undefined);
  assert.match(r.anomalies.join(), /taux de marché absent pour INX003/);
});

test('doublons et décalages sont détectés', () => {
  const r1 = rattacherTauxPrives(factures(), [...overlayHistorique, { mois: 'Janvier 2030', tauxMarche: 9 }], 't');
  assert.match(r1.anomalies.join(), /en double/);
  const l = factures();
  const r2 = rattacherTauxPrives(l, [{ mois: 'Mars 2030', tauxMarche: 9 }, ...overlayHistorique.slice(1)], 't');
  assert.match(r2.anomalies.join(), /aucune facture pour mois:mars 2030/);
  assert.equal(l[0].tauxMarche, undefined, 'un décalage ne doit pas rattacher le taux à la mauvaise facture');
});

test('une entrée sans clé est rattachée par rang, et signalée', () => {
  const l = factures();
  const r = rattacherTauxPrives(l, [{ tauxMarche: 5 }], 't');
  assert.equal(l[0].tauxMarche, 5);
  assert.match(r.anomalies.join(), /rattachée par rang/);
});
