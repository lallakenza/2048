// SYNTHETIC ledger dataset (invented amounts, references and labels), same shape as the
// private source. Covers the cases listed in the redesign spec: company receipt in EUR,
// personal settlement in EUR, personal DH transfer, pending transfer, settlement expected
// the following month, equivalents unavailable, two applied rates, retention, management
// commission outside the balance.
'use strict';
const paye = (date, montant, src = 'fixture') => ({ status: 'paid', paymentDate: date, montant, devise: 'EUR', preuve: src + ':releve', paymentEvidenceStatus: 'verified' });
const attente = (extra) => Object.assign({ status: 'pending', paymentDate: null, montant: null, devise: 'EUR', preuve: null, paymentEvidenceStatus: 'n/a' }, extra || {});

module.exports = () => ({
  _meta: { derniereOperation: '2031-11-27' },
  augustin2026: {
    report2025: 200, tauxMaroc: 10, // round rate: easy checks
    rtl: [
      { ref: 'DEMO-RTL-01', periode: 'Octobre', montant: 1000, dateFacture: '07/10/2031', dateDue: '20/10/2031', statut: 'ok', reglement: paye('2031-10-20', 1000, 'ibanq') },
      { ref: 'DEMO-RTL-02', periode: 'Novembre', montant: 2000, dateFacture: '07/11/2031', dateDue: '04/12/2031', statut: 'w', reglement: attente({ scheduledDate: '2031-12-04' }) },
    ],
    virementsMaroc: [{ date: '25/11/2031', beneficiaire: 'Augustin', dh: 1600, motif: '<img src=x onerror=alert(1)>' }],
    virementsEnCours: [{ date: '29/11/2031', dh: 500, imputation: 'augustin', note: 'en cours' }],
    virementsBridgevale: [
      { ref: 'DEMO-AZ-10', date: '02/11/2031', eur: 300, motif: 'facture', reglement: paye('2031-11-12', 300, 'wise') },
      { ref: 'DEMO-AZ-11', date: '20/11/2031', dateDue: '14/12/2031', eur: 400, reglement: attente() },
    ],
    divers: [{ label: 'Augustin → Amine (remboursement)', montant: -95 }],
  },
  benoit2025: { commissionRate: 0.1, councils: [{ date: '01/06/2030', htEUR: 1000, tauxApplique: 10 }], virements: [{ date: '01/07/2030', dh: 9000 }] },
  benoit2026: {
    commissionRate: 0.1, tvaRate: 0.21,
    councils: [
      { ref: 'DEMO-CO-01', mois: 'Octobre 2031', htEUR: 2000, dateFacture: '01/10/2031', dateDue: '31/10/2031', tauxApplique: 10.6, statut: 'ok', reglement: paye('2031-10-28', 2420) },
      { ref: 'DEMO-CO-02', mois: 'Novembre 2031', htEUR: 1000, dateFacture: '01/11/2031', dateDue: '15/12/2031', tauxApplique: 10.5, statut: 'w', reglement: attente() },
    ],
    virements: [{ date: '27/11/2031', beneficiaire: 'Benoit', dh: 2400, motif: 'Remboursement' }],
  },
  bob2026: {
    report2025: 0, commissionAmineRate: 0.1, commissionAugustinRate: 0.03,
    councils: [
      { ref: 'DEMO-ZO-01', mois: 'Octobre 2031', htEUR: 1000, dateFacture: '03/10/2031', tauxApplique: 10.6, statut: 'ok', reglement: paye('2031-11-05', 1000, 'wise') },
    ],
    virements: [{ date: '26/11/2031', beneficiaire: 'Augustin', dh: 800, motif: 'Remboursement Bob (via Augustin)', dispatchFor: 'bob' }],
  },
});
