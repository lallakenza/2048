// Jeu de données SYNTHÉTIQUE, de même forme que la source privée. Montants inventés.
'use strict';
const regle = (date, montant, devise = 'EUR') => ({ status: 'paid', paymentDate: date, montant, devise, preuve: 'fixture:releve', paymentEvidenceStatus: 'verified' });
module.exports = () => ({
  FULL_DATA: {
    augustin2025: {
      tauxMaroc: 10,
      mois: [
        { mois: 'Jan', actuals: 1000, bym: 900, maroc: 0, divers: 0 },
        { mois: 'Fév', actuals: 2000, bym: 1500, maroc: 300, divers: 100 },
        { mois: 'Mar', actuals: 2000, bym: 1500, maroc: 200, divers: 0 },
      ],
      rtl: [{ ref: 'INVRTL901', montant: 1000 }, { ref: 'INVRTL902', montant: 2000 }, { ref: 'INVRTL903', montant: 2000 }],
      virementsMaroc: [{ date: '10/02/2030', totalDH: 3000, excelEUR: 300 }, { date: '10/03/2030', totalDH: 2000, excelEUR: 200 }],
      divers: [{ label: 'avance', montant: 100 }],
    },
    augustin2026: {
      report2025: 400, // = (4000 − 3600) : clôture février→mars
      tauxMaroc: 10.26,
      rtl: [
        { ref: 'INVRTL910', montant: 10000, statut: 'ok', reglement: regle('2031-01-05', 10000) },     // véritable règlement
        { ref: 'INVRTL911', montant: 8000, statut: 'w', reglement: { status: 'pending', paymentEvidenceStatus: 'n/a' } },
        { ref: '—', montant: 5000, statut: 'i' },                                                         // couru, pas encore facturé
      ],
      virementsMaroc: [{ date: '01/02/2031', beneficiaire: 'Augustin', dh: 20000, motif: 'Remboursement' }],
      virementsEnCours: [{ date: '02/02/2031', dh: 5000, imputation: 'augustin' }],
      virementsBridgevale: [
        { ref: 'AZCS0910', date: '01/01/2031', eur: 1000, reglement: regle('2031-01-03', 1000) },
        { ref: 'AZCS0912', date: '05/01/2031', dateDue: '20/02/2031', eur: 500, reglement: { status: 'pending', paymentEvidenceStatus: 'n/a' } }, // facture reçue non payée
      ],
      divers: [{ label: 'cash', montant: 95 }],
    },
    benoit2025: { commissionRate: 0.1, councils: [{ date: '01/01/2030', htEUR: 1000, tauxApplique: 10.5 }], virements: [{ date: '02/02/2030', dh: 9000 }] },
    benoit2026: {
      commissionRate: 0.1, tvaRate: 0.21,
      councils: [
        { ref: 'AZCS0911', mois: 'Janvier 2031', htEUR: 2000, tauxApplique: 10.6, statut: 'ok', reglement: regle('2031-02-01', 2420) },
        { ref: 'AZCS0913', mois: 'Février 2031', htEUR: 1000, tauxApplique: 10.6, statut: 'w', reglement: { status: 'pending', paymentEvidenceStatus: 'n/a' } },
      ],
      virements: [{ date: '03/02/2031', dh: 10000 }],
    },
    bob2026: {
      report2025: 0, commissionAmineRate: 0.1, commissionAugustinRate: 0.03,
      councils: [
        { ref: 'INZOR901', mois: 'Janvier 2031', htEUR: 1000, tauxApplique: 10.6, statut: 'ok', reglement: regle('2031-01-20', 1000) },
        { ref: 'INZOR902', mois: 'Février 2031', htEUR: 500, tauxApplique: 10.6, statut: 'ok', reglement: regle('2031-02-20', 500) },
      ],
      virements: [{ date: '04/02/2031', beneficiaire: 'Augustin', dh: 5000, motif: 'Remboursement Bob (via Augustin)', dispatchFor: 'bob' }], // dispatch Bob
    },
  },
  PRIV_DATA: {
    benoit2025: { commissionRate: 0.1, councilsTaux: [{ date: '01/01/2030', tauxMarche: 10.8 }] },
    benoit2026: { tauxApplique: 10.6, commissionRate: 0.1, councilsTauxMarche: [{ mois: 'Janvier 2031', tauxMarche: 10.9 }, { mois: 'Février 2031', tauxMarche: 10.95 }] },
    bob2026: { commissionAmineRate: 0.1, commissionAugustinRate: 0.03, councilsTauxMarche: [{ mois: 'Janvier 2031', tauxMarche: 10.9 }] }, // taux manquant pour INZOR902
    fxP2P: {
      leg1: { transactions: [] },
      leg2: { tauxMarche: 3.6725, transactions: [{ date: '2031-01-01', hUTC: '10:00', orderId: 'A1', aed: 1000, usdt: 270, prix: 3.70 }] },
      leg3: { transactions: [{ date: '2031-01-02', hUTC: '11:00', orderId: 'V1', usdt: 270, mad: 2700, prix: 10, tauxMarche: 9.9 }] },
    },
  },
});
