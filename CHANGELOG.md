# Changelog

Toutes les versions substantielles du site. Le numéro de version est exposé
via `window.APP_VERSION` dans `index.html` et affiché dans le header après
login.

Le site a démarré sans versionnage ; l'introduction du système s'est faite en
`v1` (2026-04-19). Les entrées antérieures sont regroupées sous "pre-v1".

---

## Data — 2026-10-31

### Augustin : INVRTL020 encaissée, virements Maroc d'octobre imputés
Mise à jour de données seule (pas de changement de version).
- **INVRTL020** (août, 12 750 €) : payée le 22/10/2026, SEPA CLT-UFA S.A. reçu sur iBanq (Bairok).
- **Virements Maroc** : les 2 virements du 10/10 tenus « en cours » (50 000 + 30 000 DH) sont
  exécutés (date de valeur 12/10, relevé Attijarinet) ; nouveau virement de 50 000 DH le 29/10.
  Affectation confirmée par Amine : netting Augustin (part RTL), pas un dispatch Bob.
  `virementsEnCours` est vide.
- Position Augustin : −66 → −881 DH (la part d'INVRTL020, 130 815 DH, est quasi soldée par les
  130 000 DH virés). Bob (−92 376 DH) et Benoit (−74 853 DH) inchangés. Net pont : −168 110 DH.
- `verify.js` : valeurs attendues mises à jour (Maroc 400 000 DH, RTL payé 116 450 €).

---

## `v7.41` — 2026-11-30

### Correction du 30/11 (soir) — les 150 000 DH de novembre étaient pour Bob
Le « Suivi des virements » Attijariwafa donne le motif de chaque ordre, que le relevé
n'affiche pas. Quatre virements de novembre vers le compte d'Augustin portent
**« Remboursement hamza »** : 50 000 + 10 000 + 40 000 le 29/11 et 50 000 le 30/11. Ce
sont des **dispatchs Bob**, pas des reversements à Augustin — même bénéficiaire bancaire,
destinataire final différent. Ils passent dans `bob2026.virements` avec `dispatchFor: 'bob'`.
Les trois autres (03/11 et deux le 25/11, dont un ordonné le 24) portent « Remboursement » :
ils restent chez Augustin.

Sans ce motif, 150 000 DH auraient éteint la mauvaise dette. Un contrôle le vérifie
désormais : aucune ligne marquée `dispatchFor: 'bob'` ne peut se retrouver dans les
virements Maroc d'Augustin.

**Le virement CIH du 29/11 (50 000 DH) est lui aussi un dispatch Bob.** Seul virement de
novembre dont le motif n'apparaît nulle part — l'historique CIH ne le montre pas et le suivi
Attijariwafa ne couvre pas ce canal. Tenu hors des totaux le temps de poser la question,
puis imputé à Bob sur confirmation d'Amine le 30/11. Il avait d'abord été saisi chez
Augustin dans l'après-midi : c'est corrigé.

Positions : Augustin +50 862 → **+862 DH**, Bob −206 856 → **−6 856 DH**, Benoit inchangé,
net −230 847 → **−80 847 DH**. Virements Maroc 2026 : 600 000 → 550 000 DH (17 lignes) ;
dispatch Bob : 45 000 → 245 000 DH (8 lignes). Les deux relations hors Benoit sont
désormais à moins de 7 000 DH de l'équilibre.


### Les quatre virements du 29 novembre
Relevés Attijarinet, CIH et iBanq relus le 30/11.

- **50 000 DH partis du CIH** vers Augustin le 29/11 : la capture de l'historique CIH porte
  la coche de validation, l'opération est donc **exécutée** et entre dans les totaux.
  Virements Maroc 2026 : 550 000 → **600 000 DH** sur 18 virements.
- **150 000 DH partis d'Attijari** et encore marqués « (*) » au relevé : 50 000 + 40 000 +
  10 000 le 29/11, puis 50 000 le 30/11. La banque ne les a pas passés en écriture
  définitive, ils restent **hors des totaux** dans « Virements en cours ».
- Position Augustin : +862 → **−50 862 DH**. Si les 150 000 DH en cours se confirment, elle
  passera à −200 862 DH : Amine aurait alors reversé 150 000 DH d'avance sur la part RTL
  à venir (INVRTL022, 18 700 €, échéance 04/12).
- **iBanq : rien de neuf.** Le compte EUR Bairok a été vidé le 24/11 par la migration vers
  ibanq 2.0 (solde 0). Les prochains encaissements RTL n'y apparaîtront pas — à surveiller.

### En cours ne veut plus dire inconnu
Le bloc « Virements en cours » annonçait systématiquement une affectation « non établie ».
C'était vrai en octobre, faux ici : le bénéficiaire et le schéma sont identiques à ceux
qu'Amine a rattachés à Augustin le 26/11. Une ligne peut désormais porter son imputation
(`imputation`) tout en restant hors des totaux — les deux questions, *exécuté ?* et
*imputé à qui ?*, sont enfin distinctes à l'affichage.

## `v7.40` — 2026-11-27

### Relevé du 26/11 : Wise, Attijarinet, mails Bairok et Bridgevale
Relevés et boîtes mail dépouillés jusqu'au 26/11/2026. Six événements saisis, un
seul changement de code.

- **INVRTL021 encaissée** (14 450 €) : avis CLT-UFA « Payment Advice 04.11.2026 », reçu
  le 30/10. Aucune ligne bancaire ne la confirme côté Bairok, donc la preuve reste l'avis
  et le règlement est marqué « preuve/date non vérifiée », pas « vérifié ».
- **INVRTL022 ajoutée** : 22 j × 850 € = 18 700 €, facture du 04/11, prestation du 14/09
  au 16/10, échéance 04/12, PO 4500619649. Non encaissée. RTL 2026 : 149 600 € facturés,
  130 900 € encaissés, 18 700 € en attente.
- **AZCS0015 reçue, pas payée** : facture électronique AZCS → Bridgevale du
  30/10 (XML UBL), 5 j × 400 € = 2 000 €, TVA 0 %, échéance 14/12. Aucun virement Wise à
  AZCS depuis le 04/09.
- **INZOR005 et INZOR006** (canal ZOR → Bridgevale) : 4 500 € (7,5 j × 600 €, facture du
  06/10) encaissés le 26/10, et 7 500 € (12,5 j × 600 €, facture du 03/11) encaissés le
  05/11, tous deux sur Wise avec leur référence.
- **150 000 DH de virements** vers Augustin : 50 000 le 03/11 et deux fois 50 000 le
  25/11, relevé Attijarinet. Imputation à Augustin confirmée par Amine.

### Une facture reçue n'est pas une facture payée
`virementsBridgevale` ne portait que des virements ; AZCS0015 y entre comme facture non
réglée. Le total était sommé sans condition, dans la page **et** dans le calcul partagé
que lit le pont Networth : Augustin serait passé pour payé six semaines avant de l'être,
soit 20 520 DH d'écart. Les deux lisent désormais `reglement.status`, avec un total payé
et un total facturé distincts — la correction a été faite dans `computeAugustinPosition`,
la source commune, pas seulement là où ça se voyait.

### Positions
Augustin −881 → **+862 DH** (soldée : les 150 000 DH reversés effacent la position).
Bob −92 376 → **−206 856 DH** (sa part sur INZOR005 et 006). Benoit inchangé.
Net −168 110 → **−280 847 DH**.

## `v7.39` — 2026-10-11

### Delta du 11/10/2026 : RTL, Binance, virements en cours
Aucune règle métier touchée, aucun historique réimporté — seuls les événements
réellement nouveaux ou corrigés.

- **INVRTL019 encaissée.** L'avis annonçait le 23/09 ; l'encaissement IFX est daté du
  24/09/2026 (réf. `INVRTL019-7001700117000029252026`). Les deux dates sont conservées
  séparément : `scheduledDate` reste l'annonce, `paymentDate` est la date bancaire.
  Un seul règlement, preuve vérifiée.
- **INVRTL021 ajoutée** (septembre, prestation 17/08 → 11/09) : 17 j × 850 € = 14 450 €,
  facture du 06/10, envoyée le 07/10, échéance 06/11. Non encaissée.
  Périmètre RTL INVRTL013–021 : 130 900 € facturés = 103 700 € encaissés + 27 200 € en attente.
- **Binance P2P rapproché avec l'export officiel** : chaque opération porte son `orderId`
  et son heure UTC. 46 opérations Completed manquaient (18 achats / 120 067,770 AED,
  28 ventes / 330 500 MAD) → 62 achats et 115 ventes, 568 688,290 AED et 1 464 028,51 MAD.
  Cinq dates décalées d'un jour (date locale au lieu d'UTC sur des ordres après 23 h UTC)
  corrigées sans toucher aux cours utilisés ; les décimales AED de l'export sont préservées.
  Pour les 28 nouvelles ventes, le cours USD/MAD vient des relevés horaires du dépôt
  (`tauxMarcheSrc`) : aucun cours inventé. Annulations et ordre en attente du 11/10 exclus.
- **80 000 DH du 10/10/2026 montrés sans être comptés.** Les deux virements (`404881515`
  50 000 DH, `404881607` 30 000 DH) sont « Executed » au suivi mais encore « (*) » au relevé,
  et leur affectation (Augustin, Bob ou dette personnelle) n'est pas prouvée. Nouveau bloc
  « Virements en cours, non affectés » : hors de tous les totaux, `dispatchFor: null`.
  Les taire cacherait 80 000 DH ; les imputer inventerait une affectation.

### Contrôles
`verify.js` vérifie désormais les volumes et l'unicité des identifiants Binance, la
chronologie UTC des deux legs, et que les virements en cours restent exclus des totaux.

## `v7.34` — 2026-08-27

### Le netting Augustin ⇄ Bob devient la vue par défaut

`v7.33` livrait le netting en option, vue brute par défaut. À l'usage c'est l'inverse
qui est utile : la vue nettée montre ce qu'il reste réellement à régler.

Le stockage distingue désormais trois états au lieu de deux :

| `localStorage.am_netting_view` | Vue |
|---|---|
| `null` (jamais choisi) | **nettée** — nouveau défaut |
| `'1'` | nettée |
| `'0'` | brute |

Un choix explicite de l'utilisateur continue donc de primer : qui a déjà basculé en
vue brute la conserve.

Les trois garde-fous de `v7.33` sont inchangés — le pont `localStorage` reste sur les
valeurs brutes, la vue « Reçu / Envoyé » n'est jamais nettée, et Benoit reste exclu.
La réserve (« compensation acquise seulement une fois Augustin retransmis ») s'affiche
désormais par défaut, ce qui est cohérent : elle accompagne le mode actif.

---

## `v7.33` — 2026-08-27

### Netting Augustin ⇄ Bob sur « Ma Position » (vue optionnelle)

Augustin reçoit **à la fois ses propres virements et ceux destinés à Hamza** (dispatch
*on behalf of*). Quand les positions Augustin et Bob sont de **sens opposés**, elles
sont donc compensables : se libérer envers Bob passe de toute façon par un virement
à Augustin.

Un bouton sur le bloc « Position globale » bascule entre vue brute et vue nettée.
On transfère `min(|Augustin|, |Bob|)` de l'une vers l'autre, ce qui met la plus petite
à zéro :

| | Brut | Netté |
|---|---:|---:|
| Augustin | +41 615 DH | **0** |
| Bob | −58 032 DH | **−16 417 DH** |
| Benoit | +17 566 DH | +17 566 DH |
| **Net** | +1 149 DH | **+1 149 DH** |

**La somme des trois est invariante** — c'est le test de validité de l'opération.

### Trois garde-fous

1. **Le pont `localStorage` reste TOUJOURS sur les valeurs brutes.** Le netting est
   une lecture, pas une écriture : le patrimoine continue de voir la créance sur
   Augustin et la dette envers Bob séparément.
2. **La vue « Reçu / Envoyé » n'est jamais nettée.** Elle décrit des flux de trésorerie
   réels — le netting ne change pas l'argent effectivement envoyé. Seule la vue
   « Position (delta) » bascule. `envoye = recu + pos` utilise donc la position brute.
3. **Benoit est exclu.** Il est réglé en direct, sans canal commun : le netter serait
   purement cosmétique.

### La réserve, affichée dans l'interface

La compensation n'est **acquise qu'une fois qu'Augustin a effectivement retransmis**.
D'ici là, tu as renoncé à ta créance sur lui sans être libéré envers Bob : le netting
anticipe un règlement qui n'a pas eu lieu. C'est pourquoi la vue est **brute par
défaut** (préférence mémorisée dans `localStorage.am_netting_view`) et que la note
explicative accompagne le mode actif.

Détail d'implémentation : `fmtSigned()` rend `'0'` sans unité — convention globale
laissée intacte. Le netting produisant des zéros exacts, un helper local `fmtZ()`
les affiche avec leur unité, et les libellés passent à « soldé » plutôt que
« te doit 0 ».

---

## `v7.38` — 2026-09-19

### Paiement annoncé ≠ paiement encaissé

L'avis CLT-UFA 1700002925 est arrivé le **19/09** et annonce le règlement d'INVRTL019
(16 150 €) pour le **23/09/2026**. CLT-UFA envoie toujours ses avis quelques jours
avant la date de valeur (celui du 26/08 avait été reçu le 21/08). Si on avait booké le
paiement à réception, Augustin aurait bougé de 165 699 DH quatre jours trop tôt et
`dataAsOf` serait passé dans le futur.

- La facture reste `pending`. L'annonce est consignée à part (`scheduledDate`,
  `scheduledRef`), sans effet sur les positions : net inchangé à **−5 871 DH**.
- Tableau et insight affichent tous deux « En attente — paiement annoncé le 23/09/2026 »
  (même `etatReglement()`).
- Le pont chiffré expose `paiementAnnonce` dans ses échéances.
- **Garde-fou 11** : refuse tout `paymentDate` (et tout `dataAsOf`) postérieur à la
  date du build. Vérifié sensible : il rejette INVRTL019 payée au 23/09 un 19/09.

La facture INVRTL019 et son timesheet signé (152 h, 19 j, 15/06 → 17/07) concordent
avec la saisie existante : rien à corriger.

---

## Mise à jour de données — 2026-09-19

Pas de changement de code : version `v7.37` conservée.

### AZCS0013 — councils Majalis d'août, facturé et réglé

| Pièce | Détail |
|---|---|
| Facture AZ Consulting → Majalis | 31/08/2026 · « Prestation SAP Août 2026 » · 6 j × 625 € = **3 750 € HT** · 4 537,50 € TTC · échéance 15/10/2026 |
| Règlement | virement Majalis → AZCS **exécuté le 15/09/2026**, 4 537,50 €, communication AZCS0013, réf. BNP Fortis 2609151431465478 |

`paymentEvidenceStatus: verified`, par cohérence avec AZCS0011 (même nature de pièce).
Réserve consignée dans la source : le détail de transaction BNP précise lui-même ne
constituer « ni un extrait de compte ni une preuve de paiement ».

La séquence AZ Consulting reste continue au périmètre émetteur : 0012 (Bridgevale),
0013 (Majalis). L'overlay PRIV indexé par position reçoit son index 10.

### Effet — point de vue Amine

| | Avant | Après | Écart |
|---|---:|---:|---:|
| Augustin | +66 239 | **+104 714 DH** | +38 475 (3 750 € × 10,26) |
| Benoit | +17 566 | **−18 209 DH** | −35 775 (3 750 € × 10,6 × 0,9) |
| Bob | −92 376 | −92 376 DH | — |
| **Net** | −8 571 | **−5 871 DH** | **+2 700** |

Les +2 700 DH de net sont la marge d'Amine sur ce council : ce qu'Augustin lui doit en
plus, moins ce qu'il doit désormais à Benoit. Benoit change de signe — c'est de nouveau
Amine qui lui doit.

`dataAsOf` : 2026-09-04 → **2026-09-15** (dérivé). Gains 2026 : 131 956 → **137 615 DH**
(commission Benoit +3 975).

---

## `v7.37` — 2026-09-05

### Quatre contradictions entre vues, aucun chiffre métier touché

Positions, factures, fenêtre FX et contrat `/data/networth-bridge.json` sont
inchangés : **+66 239 / +17 566 / −92 376 · net −8 571 DH**, `nettingApplied: false`.

### 1 · Une seule allocation d'arrondi pour toute la page

Le récapitulatif répartissait les restes sur la colonne entière (Augustin 2025 →
17 858) tandis que le détail les répartissait sur la seule paire Augustin (17 857).
Deux allocations légitimes, donc deux totaux : 48 639 d'un côté, 48 638 de l'autre.

L'allocation est désormais calculée **une fois**, en amont, et tous les tableaux la
lisent — le total n'est plus recalculé nulle part, c'est la somme des cellules
affichées. Vérifié : **17 858 / 30 781 / 48 639** au récapitulatif *comme* au détail.

Trois invariants ajoutés (300 matrices aléatoires) : total d'une source = 2025 + 2026 ·
total général = somme des sources · total général = sous-total 2025 + sous-total 2026.
Plus un garde-fou qui **refuse une seconde allocation** sur les gains Augustin.

### 2 · Modèle de preuve unique

INVRTL014 affichait « Paid 01/04 » dans le tableau et « date non prouvée » dans
l'insight : deux lectures du même fait, chacune interprétant les données à sa façon.

Modèle unique — `status` · `paymentDate` · `paymentEvidenceStatus: verified | missing` —
et une fonction partagée, `etatReglement()`, que **le tableau et l'insight appellent
tous les deux**. Une date renseignée ne vaut plus preuve : l'avis CLT-UFA du 01/04
couvre 013 et 014 globalement, sans ventilation, donc les deux sont `missing`.

À l'écran : INVRTL013 et 014 → « Paid — preuve/date non vérifiée » · INVRTL015→018 →
« Paid — <date> » · INZOR002/003, longtemps affichées « Paid » sans date, montrent
enfin la leur.

### 3 · Point de vue Amine dans la fiche Augustin

La fiche exposait `−66 239 DH` sous un bandeau « point de vue Amine » : le libellé était
juste, la valeur non — elle venait d'une formule calculée du point de vue d'Augustin.
Aucun calcul n'a changé ; le signe est retourné **au moment de l'exposer**.

Les trois cartes affichent **+6 456 € pro · +6 133 € perso · +66 239 MAD**, toutes avec
« Augustin doit à Amine ». La Position Entreprise passe à **−25 754 €** : sous la
convention d'Amine, c'est bien lui qui doit à AZCS sur la jambe société.

### 4 · Contrôle de l'artefact déployé

Le garde-fou de build compare désormais l'artefact **aux calculs internes** : un fichier
valide mais périmé serait pire qu'un fichier absent — rien ne paraîtrait anormal.

Nouveau `scripts-verifier-artefact.js` : contrôle **HTTP** du fichier réellement servi
(schéma, positions, net, `dataAsOf`, `nettingApplied`). Le build vérifie ce qu'on écrit,
celui-ci vérifie ce que le public reçoit.

### Tests

**Dix garde-fous**, `verify.js` : 0 erreur. Avertissement nominatif maintenu sur les
11 règlements sans preuve datée.

---

## `v7.36` — 2026-09-05

### Sept anomalies de lecture, aucun chiffre validé touché

Les positions de la V7.35 sont inchangées (Augustin +66 239, Benoit +17 566,
Bob −92 376, net **−8 571 DH**), le netting reste théorique et la fenêtre FX
démarre toujours au 04/06/2026. Ce qui change, c'est ce que le site *dit*.

### 1 · Insight Augustin — le calcul parallèle est supprimé

L'insight RTL était une **chaîne figée dans les données** : il annonçait « 6 payées,
1 émise » et 103 700 € pendant que le tableau, lui, lisait la collection réelle. Il est
désormais dérivé de `d.rtl`, exactement comme le tableau : **8 factures, 6 payées,
2 en attente · 116 450 € facturés · 87 550 € encaissés · 28 900 € dus
(INVRTL019, INVRTL020)**.

### 2 · Arrondis — les colonnes s'additionnent enfin

Le total affichait 237 036 quand les lignes visibles faisaient 237 035, et la ligne
Augustin donnait 17 858 + 30 781 = 48 638. Arrondir la somme et sommer les arrondis ne
peuvent pas coïncider — sauf à répartir les restes.

Le moteur garde la pleine précision ; l'affichage applique la **méthode des plus forts
restes** par colonne (`repartirArrondi`). Résultat vérifié à l'écran : chaque ligne vaut
la somme de ses cellules (Augustin **48 639**), chaque colonne vaut son sous-total
(105 080 / 131 956), et leur somme vaut le total (**237 036**).

### 3 · FX trois mois — on ne mesure pas ce qui n'existe pas

Aucune conversion EUR→AED sur la fenêtre : `effEURMAD` valait 0 *par construction*, ce
qui se lisait « spread nul » au lieu de « indisponible ».

- Circuit complet EUR→MAD : **N/A**, et toutes les conclusions sur son spread supprimées.
- Legs P2P seuls, conservés séparément : **+527 € par 10 k€**.
- Leg EUR→AED vide : **N/A** plutôt que « +0,00 % · Gain ».
- `+-0,03 %` → **−0,03 %**, et le leg AED→USDT (+3 €) est classé **Gain**, plus « Perte ».

Signe, couleur et badge sont désormais *dérivés* de la valeur. Ils étaient écrits en dur
par ligne — un tableau qui décide du signe avant de regarder la valeur finit par
contredire ses propres chiffres.

### 4 · Date de version

Le badge associait V7.35 au 27 août alors que la version venait d'être publiée.
`APP_VERSION_DATE` = **2026-09-05** et le libellé dit maintenant « déployé le … », à
distinguer de « données · 04/09/2026 », qui reste dérivée des opérations.

### 5 · Traçabilité — `paymentEvidence`

Chaque règlement porte un état explicite : `complete` (11), `missing` (11), `n/a` (2).
Aucune date n'a été inventée. Le validateur **maintient un avertissement nominatif**
tant que la pièce manque : INVRTL013/014, AZCS0001→0008, INZOR001.

AZCS0010 n'est toujours pas « manquante » : la continuité est validée **par émetteur**,
AZ Consulting numérotant en continu pour Majalis comme pour Bridgevale.

### 6 · Contrat Networth — `/data/networth-bridge.json`

Artefact minimal versionné, **sans aucune facture** : c'est cette pauvreté qui rend sa
publication acceptable là où le blob détaillé reste chiffré. Il expose `schemaVersion`,
`producerVersion`, `generatedAt`, `dataAsOf`, `currency`, la **convention de signe
écrite en clair**, les positions brutes, `netPositionMad: -8571` et
`nettingApplied: false`.

Le build refuse d'écrire un artefact non conforme : schéma contrôlé et **formule
vérifiée** (le net doit égaler la somme des trois positions). `localStorage` est
conservé pour compatibilité.

### 7 · Convention de signe

La même relation s'affichait avec deux signes opposés — −92 376 « je dois à Bob » dans
Ma Position, +92 376 « Amine doit payer Bob » dans l'onglet Bob. Aucun n'est faux : les
onglets sont consultés par les contreparties elles-mêmes. On ne renverse donc pas les
signes, on **nomme le point de vue** sous chaque solde.

### Tests

Huit garde-fous, chacun vérifié *sensible* sur son défaut d'origine : preuve de
règlement · périmètre émetteur · fenêtre > 92 j · montant figé dans un texte ·
divergence positions/pont · **somme des arrondis ≠ total** (test de propriété,
404 cas) · **schéma et formule de l'artefact** · **champ `paymentEvidence`**.
`verify.js` : 0 erreur.

---

## `v7.35` — 2026-09-05

### Opérations de septembre, preuves structurées et pont versionné

Trois pièces intégrées depuis les archives Notion, puis trois défauts de méthode
corrigés dans la foulée.

| Flux | Pièce | Effet |
|---|---|---|
| RTL | INVRTL020 · 12 750 € · émise 03/09, échéance 03/10 | non encaissée |
| ZOR | INZOR004 · 3 600 € · émise 01/09 | encaissée le 04/09 (Wise #2352466206) |
| AZCS → Bridgevale | AZCS0012 · 2 400 € · reçue 31/08 | réglée le 04/09 (Wise #2352472310) |

**AZCS0012 appartient au flux Augustin/Bridgevale, pas au flux Majalis/Benoit.**

### Positions — recalculées, jamais saisies

| | Avant | Après |
|---|---:|---:|
| RTL facturé / encaissé / en attente | 103 700 / 87 550 / 16 150 | **116 450 / 87 550 / 28 900** |
| Augustin | +41 615 DH | **+66 239 DH** |
| Benoit | +17 566 DH | +17 566 DH |
| Bob | −58 032 DH | **−92 376 DH** |
| **Position globale brute** | +1 149 DH | **−8 571 DH** |

`dataAsOf` (**2026-09-04**) est *dérivé* de la dernière opération financière, pas saisi :
une date dérivée ne peut pas prétendre une fraîcheur que les données n'ont pas.

### Preuve de règlement : un libellé n'est plus une preuve

Le contrôle acceptait `statutText: "Paid"` comme trace. Chaque règlement porte désormais
un bloc structuré `{ statut, date, montant, devise, preuve }`, sur un vocabulaire fermé :
`paye` (exige date + montant + pièce), `paye_non_verifie`, `inconnu`, `en_attente`.

Onze règlements sont déclarés **`paye_non_verifie`** plutôt que d'inventer une date —
notamment AZCS0008 (facture archivée, aucune preuve de paiement), INZOR001 (seule la
notification Wise atteste) et INVRTL013 (l'avis CLT-UFA du 01/04 couvre 013 + 014
globalement, sans ventilation par facture). Un trou déclaré vaut mieux qu'un trou masqué.

### Séquence : périmètre émetteur, pas périmètre relation

AZCS0010 était signalée « manquante » entre 0009 et 0011. Elle ne l'était pas : AZ
Consulting numérote en continu pour **tous** ses clients, et 0010/0012 sont rangées
dans `virementsBridgevale`. La séquence est désormais jugée sur l'ensemble du jeu de
données. Les factures groupées (`INVRTL004+5`) sont développées avant contrôle.

### Fenêtre « 3 mois », arrondis, horodatages

- La borne était figée au `2025-12-01` : la fenêtre couvrait **277 jours** au 4 septembre.
  Elle glisse maintenant depuis `dataAsOf` → **04/06/2026**.
- Le texte `−89 −21 +484` était gelé ; il est lu dans les mêmes agrégats que le tableau :
  **−89 (IFX) −14 (buy) +510 (sell) = +407**.
- Les gains gardent leur pleine précision et n'arrondissent qu'au rendu — le total ne
  varie plus (stable sur 5 rendus successifs).
- Le Radar affiche **deux** horodatages : prix relevé et dernier point du graphe, avec
  l'écart en clair (4 h à la vérification).

### Pont Networth — artefact versionné et chiffré

`bridge.enc.js`, produit au build et chiffré comme le reste : publier des positions
financières en clair dans un dépôt public aurait été un recul.

Il expose `schemaVersion`, `generatedAt`, `dataAsOf`, `sourceVersion`, `currency`,
`positionsGross`, `positionsNettingScenario`, `dueDates`, `evidenceStatus`.

**Le brut reste séparé de la compensation.** `positionsNettingScenario` décrit un
règlement qui n'a pas eu lieu : tant qu'Augustin n'a pas retransmis à Hamza, la créance
sur l'un et la dette envers l'autre coexistent. Le total est identique dans les deux
vues — un scénario qui déplacerait le total créerait de la valeur.

Le payload `localStorage` est conservé pour compatibilité, **construit par la même
fonction** (`lib/bridge.js`, chargée en Node comme au navigateur) : l'affichage et la
publication ne peuvent pas diverger.

### Cinq garde-fous

Chacun a été vérifié *sensible* — il se déclenche sur le défaut d'origine :
statut payé sans preuve · séquence hors périmètre émetteur · fenêtre « 3 mois » au-delà
de 92 jours · montant signé figé dans un texte narratif · divergence entre positions
affichées et payload du pont.

---

## Mise à jour de données — 2026-08-27

Pas de changement de code, donc pas de bump de version (`v7.32` conservée).

### Virements non enregistrés, retrouvés en banque

Relevé Attijarinet (28/05 → 27/08) recoupé ligne à ligne avec le suivi. Les dates
bancaires accusent 1 à 3 jours de décalage sur la date d'ordre — recoupement fait sur
les 6 lignes déjà connues, puis report des dates de valeur pour les nouvelles.

| Bénéficiaire | Ajouts | Montant |
|---|---|---|
| Augustin (Augustin) | 17/07 · 10 000 + 03/08 · 50 000 + 27/08 · 20 000 | **+80 000 DH** |
| Elmouksit (Benoit) | 24/08 · 3 × 50 000 (Attijari) | **+150 000 DH** |
| Elmouksit (Benoit) | 23/08 · 45 000 + 24/08 · 5 000 (CIH) | **+50 000 DH** |

Les 3 virements du 24/08 sont bien 3 ordres distincts : chacun porte sa propre
`COMMISSION VIREMENT WEB` de 24,20 DH au relevé.

### INVRTL018 payée

Payment advice CLT-UFA du 26.08.2026 (doc 1600002379, 16 150 €). INVRTL019 reste seule
en attente. RTL encaissé 2026 : 71 400 → **87 550 €**.

### Effet sur les positions

| | Avant | Après |
|---|---|---|
| Augustin | +127 314 DH | **+41 615 DH** |
| Benoit | −182 434 DH | **+17 566 DH** |
| Bob | −58 032 DH | −58 032 DH |
| **Net** | −113 152 DH | **+1 149 DH** |

Benoit change de signe : après 200 000 DH de virements, c'est lui qui doit 17 566 DH.
Le net revient à **+1 149 DH (≈ +36 €)**, soit l'équilibre à 0,2 % près du brut cumulé.
Gains 2026 : 119 020 → **128 140 DH** (le poste « Virements Augustin » suit le volume
envoyé, 420 000 → 500 000 DH).

Le dernier virement (27/08 · 20 000 DH) a été saisi depuis le relevé **temps réel**, où
il figurait encore comme opération en cours (marqueur `(*)`). Virement du jour : la date
bancaire est ici aussi la date d'ordre.

### Vérifié sans effet

AZCS0008 (facture PDF reçue) confirme les valeurs déjà saisies · Bob/ZOR complet
(3 factures, 3 encaissements Wise 01/06, 13/07, 06/08) · le Wise sortant de 8 000 € du
12/08 est un transfert interne Bridgevale → Bairok, hors flux de sous-traitance.

---

## `v7.32` — 2026-08-27

### Historique Binance P2P complet + taux de marché à l'heure exacte

Le bloc `fxP2P` ne contenait qu'une fraction des ordres réellement passés. L'historique
Binance a été récupéré intégralement (198 ordres, dont **131 terminés**), révélant
**55 transactions terminées manquantes** — pas seulement récentes : des trous existaient
aussi en juillet 2025 et janvier 2026.

| | Avant | Après |
|---|---|---|
| Achats AED → USDT | 25 | **44** |
| Ventes USDT → MAD | 51 | **87** |
| Volume AED | 249 486 | **448 621** |
| Volume MAD | 639 704 | **1 133 529** |
| `usdtRemaining` | 937,10 | **4 587,88** |
| Marchands AED / confirmés | 37 / 11 | **70 / 27** |
| Marchands MAD / confirmés | 50 / 45 | **94 / 82** |

### Le taux de marché passe du jour à l'heure

En recoupant, 9 ventes ressortaient décalées d'un jour : les données historiques étaient
datées en **UTC+4 (Dubaï)**, alors que ces ordres ont été exécutés entre 20 h et 21 h UTC —
soit 22 h–23 h au Maroc **la veille**. Elles étaient donc comparées au cours du lendemain.

Plutôt que de corriger le fuseau, chaque vente porte désormais **son propre `tauxMarche`**,
pris sur la série horaire USD/MAD (Yahoo `USDMAD=X`, `interval=1h`, 6 811 points) au dernier
cours coté avant l'horodatage du trade. Couverture **87/87**, aucun trou.

Résolution du taux dans `render-fxp2p.js` et `render-gains.js` :

```js
const mktRate = t.tauxMarche || d.leg3.tauxMarche[t.date] || 0;
```

La map par date subsiste en repli. Écart de méthode mesuré : **+827 MAD** sur le
sous-ensemble comparable (max 64 MAD sur une ligne).

> ⚠️ Piège écarté : la série **journalière** Yahoo affiche 8,81 et 8,83 certains dimanches
> contre ~9,12 en semaine — des ticks parasites sur un marché fermé. La série horaire les évite.

### Facture AZCS0011 reçue

Saisie le 09/08 à partir du seul relevé bancaire (mois, jours et HT **déduits** de
6 050 € TTC ÷ 1,21), elle est désormais confirmée par le PDF : « Prestation SAP Juillet 2026 »,
8 j × 625 € = 5 000 € HT. Ajout de `dateFacture: "29/07/2026"` et `dateDue: "12/09/2026"`.
Aucun montant ne change.

### Effets sur « Mes Gains »

| Poste 2026 (DH) | Avant | Après |
|---|---|---|
| Virements Augustin | 20 506 | **21 661** |
| Spread P2P Benoit | 26 436 | **24 846** |
| **Total 2026** | 119 455 | **119 020** |

Le −435 DH n'est pas une perte mais une correction : l'échantillon 2026 passe de
6 achats / 22 ventes à 25 / 58, le taux effectif s'améliore (11,3673 → 11,4297) mais la
référence de marché monte davantage (10,7978 → 10,8915), donc l'avantage mesuré se
resserre de 5,27 % à **4,94 %**. Total tous exercices : 208 936 → **224 100 DH**.

---

## `v7.31` — 2026-08-09

### Flux Bob : modèle de commission revu — 10 % pour Amine, les 3 % sortent des soldes

Le montage Bob comptait une commission **totale de 13 %** (10 % Amine + 3 % Augustin),
et les 3 % étaient portés comme une **dette d'Amine envers Augustin**. Le modèle réel
est différent, et c'est désormais celui qui est implémenté — **deux étages indépendants** :

1. **Amine retient 10 %** sur les montants reçus de ZOR. C'est la **seule** retenue qui
   entre dans les soldes → `net dû = brut DH − 10 %`.
2. Amine verse ce net **en dirhams** à Augustin, *on behalf of* Bob. Augustin prélève
   ensuite **sa** commission de gestion (3 %) en retransmettant en euros — affaire
   Augustin↔Bob, **hors livres d'Amine**, conservée en information PRIV seulement.

**Effets :**

| | Avant | Après |
|---|---|---|
| Bob | −54 597 DH | **−58 032 DH** (net −10 % au lieu de −13 %) |
| Augustin | +123 879 DH | **+127 314 DH** (plus de déduction des 3 %) |
| **Total** | −113 152 DH | **−113 152 DH** — *inchangé* |

Le total ne bouge pas, et c'est le contrôle qui valide le changement : les 3 %
circulaient d'une contrepartie à l'autre, les retirer des deux côtés se compense.

Retenue Amine sur le flux Bob : **11 448 DH**. Commission de gestion Augustin
(info) : 3 435 DH.

`render-helpers.js` (`computeBobSolde` : `netBob = dh − commA`), `render-amine.js`
(suppression de `bobCommAug*` des positions et du champ `bobCommissionDH` du pont
networth), `render-bob.js` (colonnes « Retenue 10 % » / « Net dû »), `encrypt.js`
(notes). Bump v7.30 → v7.31.

---

### Données — 9 août 2026 : rattrapage depuis les boîtes mail (pas de bump de version)

Mise à jour **de données uniquement** (`encrypt.js` + blobs regénérés), donc pas
de changement d'`APP_VERSION`. Sources : boîtes `bairok.consulting@gmail.com` et
`bridgevale.consulting@gmail.com` lues via Apple Mail, + relevé bancaire.

**ZOR / Bob** — deux encaissements Wise non enregistrés (3 600 € chacun) :
- `INZOR002` (Juin) passe **en attente → payée** (encaissée le 13/07/2026).
- `INZOR003` (Juillet) **créée** : 3 600 €, facturée 05/08, encaissée 06/08/2026.
- Position Bob : **+11 801 → −54 597 DH** — elle change de sens, tu dois à Bob.

**Benoit** — `AZCS0011` **créée** : 5 000 € HT (6 050 € TTC reçus de MAJALIS
CONSULTING SERVICE le 02/08/2026, communication AZCS0011). Position Benoit :
**−134 734 → −182 434 DH**. ⚠️ Mois et jours déduits du montant (6 050 ÷ 1,21
= 5 000 = 8 j × 625) — aucune facture AZCS0011 retrouvée par mail.

**RTL** — statuts corrigés depuis les payment advices CLT-UFA :
- `INVRTL017` passe **en attente → payée** le 22/07/2026 (advice 1700002285).
- `INVRTL019` **créée** : Juillet, 19 j, 16 150 €, facturée 05/08, due 05/09.
- Total RTL 2026 : 87 550 → **103 700 €** (71 400 encaissés + 32 300 en attente).

**Effet global : la position nette passe de +108 914 à −113 152 MAD** (écart de
222 066 DH). `verify.js` mis à jour en conséquence (4 valeurs de référence).

*Hors périmètre, volontairement* : SAP&Tax (`sapandtax.com`) est un client
direct d'Amine, pas un flux triangulaire — non intégré au suivi de sous-traitance.

---

## `v7.30` — 2026-08-08

### Radar : spread live permanent, sans proxy ni cron (le live était cassé)

**Diagnostic.** Le radar affichait `Binance AED ⚠ · Binance MAD ⚠` en production :
le carnet P2P de Binance n'envoie **aucun header CORS** (préflight vérifié :
HTTP 200 sans `Access-Control-Allow-Origin`), donc il est injoignable depuis le
navigateur ; et le proxy de secours **corsproxy.io est devenu payant** en 2026
(`{"error":"Server-side requests are not allowed on your plan"}` → HTTP 403).
Les deux chemins live étaient donc morts — seul le cron GitHub alimentait encore
des données.

**Correctif — deux sources CORS-ouvertes, gratuites, sans clé ni serveur** (les
deux vérifiées en exécutant le fetch depuis `https://lallakenza.github.io`) :

| Devise | Source | Donnée |
|---|---|---|
| AED | Binance **spot** `USDTAED` (`data-api.binance.vision`) | vrai carnet d'ordres (ask) |
| MAD | **Yadio** (`api.yadio.io/compare/1/MAD`) | agrégat P2P **+ taux officiel** → spread direct |

À noter : `USDTMAD` n'existe PAS en spot Binance — le P2P/agrégat est la seule
voie pour le dirham. Yadio a été recoupé contre le vrai carnet P2P (9,716 tombe
entre le bid 9,70 et l'ask 9,775) : agrégat légitime, pas un chiffre inventé.

- Nouvelle `radarFetchLiveDirect(fiat, userSide)` — aucun proxy, `cache:'no-store'`.
- Drapeau `RADAR_TRY_P2P_PROXY = false` : la chaîne de proxies morte n'est plus
  tentée (elle coûtait 4 requêtes vouées à l'échec, ~2 s et 6 erreurs console à
  chaque chargement). La repasser à `true` restaure la profondeur du carnet si un
  proxy CORS fonctionnel est un jour reconfiguré.
- Table des offres : gardée derrière `offers.length` (l'agrégat n'a pas de détail
  par annonce), donc plus de table vide.
- Statut et libellés nomment la **vraie** source (`AED ✓ (spot)`, `MAD ✓ (Yadio)`,
  « Marché P2P » au lieu de « Marché Binance » quand le prix vient de Yadio).

**Limite assumée** : cette source donne le prix/spread, pas le détail par annonce
(marchands, médiane top-N, filtre Attijari) ni l'historique — qui restent
alimentés par le cron GitHub existant (gratuit et illimité sur repo public).

`render-radar.js`, `index.html`. Bump v7.29 → v7.30.

---

## `v7.29` — 2026-07-12

### Audit — Batch 2 : refactoring money-math (source unique), zéro régression

Consolidation des calculs monétaires dupliqués, sans aucun changement de chiffre
affiché (vérifié par empreinte figée avant/après, par onglet + bridge networth).

- **`computeBobSolde()` devient la vraie source unique.** Le helper renvoie
  désormais aussi le détail par transaction (`transactions`) et les agrégats payés
  (`totalDHPaid/CommAPaid/CommMPaid/GainFXPaid`, `commAugEUR`, `rA`, `rM`).
  `render-bob.js` le consomme au lieu de recalculer la même formule inline ;
  `render-amine.js` en tire la commission dispatch Bob (3 % → Augustin) au lieu
  de la recalculer. La formule Bob ne vit plus qu'à un seul endroit.
- **Nouveau `computeAugustinPosition()`** dans `render-helpers.js` : position AZCS
  payée (Entreprise/Net Pro/Perso/MAD). `render-amine.js` le consomme, comme il le
  fait déjà pour Benoit et Bob — le dashboard n'a plus de calcul de position inline.
- **`computeRates` / chaîne de taux (fxp2p ↔ gains) : NON fusionné** (reporté).
  Les deux implémentations ont divergé sur le taux marché (champ stocké
  `aedMarche`/`madMarche` vs recalcul inline), donc une fusion aurait pu changer un
  chiffre. Laissé tel quel pour respecter le « zéro régression ».

Vérification : les 6 onglets déterministes (amine/augustin/benoit/bob/fxp2p/gains)
et le JSON bridge sont **byte-identiques** avant/après. `verify.js` ✓.
`render-helpers.js`, `render-bob.js`, `render-amine.js`, `index.html`.
Bump v7.28 → v7.29.

---

## `v7.28` — 2026-07-12

### Audit — Batch 1 : correctifs, sécurité, gardes, code mort

Suite à l'audit multi-agents (40 findings vérifiés), premier lot de correctifs
à faible risque :

**Correctness**
- Bridgevale manquait dans le sous-total TTC des tables Facturé/Projection
  (`render-augustin.js`) → le total TTC « = Pos. Entreprise » était 2 400 € plus
  haut que la somme de ses lignes. Ajout de `- bridgevaleEUR` aux deux `deltaEtc`.
- Nombre de mois d'activité codé en dur (11/2/13) dans `render-gains.js` → la
  « Moyenne DH/mois » 2026 était ~3× trop haute. Dérivé du calendrier (auto-MAJ).

**Sécurité (noms réels hors des fichiers servis)**
- Chaînes rendues « Augustin » → alias « Augustin » (`render-augustin.js`,
  `render-amine.js`) ; commentaires nominatifs nettoyés ; identifiants renommés
  (`*Badre*` → `*Benoit*`). `render-benoit.js` : motif de virement passé par
  `nickText()`. Plus aucun nom réel (Augustin/Badre/Hamza/…) dans le source servi.

**Gardes**
- `fmtSigned(null/undefined)` renvoie `—` au lieu de `+NaN €` (`render-helpers.js`).
- `leg3.reduce` protégé contre un tableau vide (`render-fxp2p.js`).
- Message d'erreur radar : `tradeType` (undefined) → `userSide` (`render-radar.js`).

**Code mort supprimé** : `fmt()`, `classForSolde()`, `yearToggle()` 2-ans, lookup
`reco-cards-*` inexistant (`render-helpers.js`) ; bloc `CONSOLIDATION` mort
(`render-fxp2p.js`) ; `radarCardOffline()`, `RADAR_MIN_AMOUNT`, reduce `avgPrice`
(`render-radar.js`) ; vars inutilisées (`tvaAZCS`, `commissionAmine` ×2,
`totalGainFXPaid`, `netPct`, `deltaNetPerso` param + orphelins, branche
`ecartOverride`).

Aucun changement de résultat (verify.js ✓). Bump v7.27 → v7.28.

---

## `v7.27` — 2026-07-12

### Ma Position : code couleur par équilibre (|delta| en MAD)

Les couleurs ne suivent plus le sens (te doit / tu dois) mais l'**écart à
l'équilibre** — objectif : ramener chaque position et le total vers 0 (pas de
dettes) :

- `|valeur| ≤ 50 000 MAD` → **vert** (équilibré)
- `50 000 < |valeur| ≤ 100 000` → **orange** (`#f59e0b`)
- `|valeur| > 100 000` → **rouge**

Appliqué de façon cohérente : barres de la vue Position (delta), cartes par
personne (bordure + montant + libellé) et **position globale** du hero. Le sens
(gauche/droite, « te doit » / « tu lui dois ») reste indiqué par la direction de
la barre et le libellé. État actuel : Augustin +231 847 et Benoit −134 734 en
rouge, Bob +11 801 en vert, total +108 914 en rouge.

`render-amine.js`, `index.html`. Bump v7.26 → v7.27.

---

## `v7.26` — 2026-07-12

### Ma Position : hero centré + barres delta interactives (survol reçu/envoyé)

- Le bloc « Position globale estimée » (hero du haut) est désormais **centré**.
- Les barres de la vue **Position (delta)** sont **interactives** : au survol
  d'une barre, une bulle affiche le détail `Reçu X DH · Envoyé Y DH` de la
  personne. Aucun changement de calcul (mêmes valeurs que la vue Reçu/Envoyé).

`render-amine.js`, `index.html`. Bump v7.25 → v7.26.

---

## `v7.25` — 2026-07-12

### Ma Position : diagramme au-dessus des cartes + vue Position par défaut

Deux ajustements du diagramme « Flux par personne » :

- Il est désormais placé **avant** les cartes « Situation par personne »
  (juste sous le hero de position globale).
- La **vue Position (delta)** est celle par défaut (au lieu de Reçu / Envoyé) :
  on voit d'abord la position divergente de chacun, le bouton bascule vers le
  détail Reçu / Envoyé.

Aucun changement de calcul. `render-amine.js`, `index.html`. Bump v7.24 → v7.25.

---

## `v7.24` — 2026-07-12

### Ma Position : 3 positions en DH + diagramme Reçu/Envoyé ⇄ Position

**Les 3 positions affichées en dirham.** La carte Augustin passe en DH comme
Benoit et Bob (headline +231 847 DH, l'équivalent € en sous-ligne + chips
Pro/Perso). « Comme si je faisais un virement au Maroc à chacun ». La table
« Historique virements Benoit » est retirée de la page Ma Position (elle reste
sur l'onglet Benoit).

**Nouveau diagramme « Flux par personne » (DH perso, après commission).** Pour
chaque personne, deux barres :

- `Reçu` = sa prestation nette (councils/RTL après commission Amine)
- `Envoyé` = ce qu'Amine lui a versé / crédité sur son compte

Un bouton bascule vers la vue `Position (delta)` : une barre divergente par
personne où `delta = Envoyé − Reçu` (+ = te doit, − = tu lui dois). Le delta
réconcilie exactement avec les positions canoniques (Augustin +231 847,
Benoit −134 734, Bob +11 801 DH). Barres HTML/CSS pures — aucune lib de
graphe ajoutée. Toggle via `window.amFluxMode`.

Décomposition : `Reçu` = ce que la personne a gagné ; `Envoyé` = tout ce
qu'Amine a versé ou crédité sur son compte (pour Augustin : virements Maroc +
Bridgevale + réceptions AZCS + divers) ; l'écart est la position.

`render-amine.js`, `index.html`. Bump v7.23 → v7.24.

---

## `v7.23` — 2026-07-12

### Ordre des onglets Augustin aligné sur la reco + position globale tout en dirham

**Onglets « détail » dans l'ordre du tableau de réconciliation.** Les sections
dépliables de l'onglet Augustin 2026 suivent désormais l'ordre des lignes de la
reco table au-dessus :

1. Factures RTL 2026 — ① Position Entreprise (money in)
2. Facturation AZCS → Majalis (Benoit) — ① (money out)
3. Paiements Bridgevale → Augustin — ① (money out)
4. Virements Maroc 2026 — ② Position Net
5. Divers — Cash direct 2026 — ② Position Net

Avant, l'ordre était RTL → Virements Maroc → Bridgevale → Divers → AZCS
(incohérent avec la lecture du tableau). Aucun changement de contenu, juste
l'ordre des blocs `collapsible()`.

**Position globale estimée entièrement en dirham.** Le hero de l'onglet
« Ma Position » abandonne le toggle Maroc/France : il affiche uniquement la
position nette consolidée **en MAD** (+108 914 MAD), avec le bandeau de
répartition Augustin / Benoit / Bob lui aussi tout en dirham. La somme reste
native (Augustin ×tauxMaroc, Benoit + Bob en DH, sans conversion croisée). Le
`combined.eur` reste calculé pour le bridge networth (juste plus affiché) ;
`window.amPosMode` (toggle) supprimé. Les cartes par personne gardent leur
devise native (Augustin €, Benoit/Bob DH).

`render-augustin.js` (réordonnancement), `render-amine.js` (hero dirham-only),
`index.html`. Bump v7.22 → v7.23.

---

## `v7.22` — 2026-07-12

### Rebuild de l'onglet « Ma Position » + agrégation des flux Augustin (on behalf)

**Onglet « Ma Position » repensé.** L'onglet répondait relation par relation
sans jamais donner la vue d'ensemble. Nouveau layout en pyramide inversée :

- **Position nette totale en haut** — hero avec toggle `Maroc · cash` /
  `France · EUR`. Maroc = +108 914 MAD (somme MAD native, sans conversion
  croisée) ; France = +9 868 € (Augustin réglé en France perso). Bandeau de
  répartition Augustin / Benoit / Bob sous le total. Les deux scénarios sont
  réels : ils diffèrent car le taux fixe Augustin (10.26) ≠ Benoit/Bob (10.6).
- **3 cartes personnes de poids égal** — au lieu de 3 hero cards pour Augustin
  seul + 1 chacun pour Benoit/Bob. Augustin garde ses 3 scénarios Pro/Perso/Maroc
  en chips compactes. Benoit ressort enfin comme la plus grosse exposition.
- Les détails de calcul passent dans un dépliable ; la position globale bas de
  page (grille 5 colonnes) est remplacée par le hero. Le bridge localStorage
  vers networth est inchangé (mêmes clés, mêmes valeurs).

**Flux perso ↔ Augustin agrégés.** Dans la reco table (② Position Net), les
lignes nominatives par intermédiaire (Oumaima, Zakaria, Nezha→Hanane) sont
regroupées par sens :

- `Virement envoyé à Augustin (on behalf)` (montant > 0) et
  `Virement reçu d'Augustin (on behalf)` (montant < 0), 1 ligne par sens.
- Un dépliable `▸ détail des N flux via intermédiaires` garde la traçabilité
  nominative. Règle générale : tout nouveau flux « et similaire » se range
  automatiquement par le signe de son montant. Les totaux sont inchangés
  (envoyé −6 800 € + reçu +1 200 € = −5 600 € net, identique à avant).

`render-amine.js` (rebuild présentation, calcul + bridge inchangés),
`render-augustin.js` (agrégation divers + `toggleDiversDetail`), `index.html`.
Bump v7.21 → v7.22.

---

## `v7.21` — 2026-07-12

### Bridgevale reclassé dans la Position Entreprise (AZCS) + ligne Total sur toutes les tables

**Bridgevale → Position Entreprise.** Correction de sémantique (règle d'Amine :
« on traque la position d'**AZCS** — ce qu'elle aurait dû recevoir de RTL vs ce
qu'elle a réellement encaissé »). Le paiement Bridgevale est un encaissement B2B
**à la société AZCS** → il appartient à la **Position Entreprise**, pas à la
Position Net (qui, elle, ne porte que les règlements perso).

- Avant (v7.20) : Bridgevale déduit dans la Position **Net** (avec un
  traitement ×0,95 spécial qui laissait la ligne de réco incohérente avec le total).
- Après : `posEntreprise = RTL payé − AZCS reçu (Majalis) − **Bridgevale** + report`.
  Puis `posNetPro = posEntreprise − virements Maroc − divers` et
  `posNetPerso = posNetPro × 0,95` (uniforme, plus de cas spécial).
- Effet : **Position Entreprise 4 104,5 → 1 704,5 €** (56 100 − 50 312,5 − 2 400
  − 1 683). Position Net Pro **−22 709 €** et Perso **−21 573 €** inchangées
  (le ×0,95 redevient uniforme). La ligne « Bridgevale → AZCS payé » passe de la
  section ② Position Net à la section ① Position Entreprise dans les 3 tables de
  réconciliation (payé / facturé / accru).

**Ligne de total sur toutes les tables.** Audit de toutes les tables des
renderers : ajout d'une ligne `Total` en pied de tableau là où elle manquait.

- `render-benoit.js` : tables Councils (PRIV + non-PRIV) — le total n'était rendu
  que pour l'année clôturée ; il l'est désormais aussi pour l'année en cours, avec
  cellules d'en-tête `#`/`Ref` correctement alignées.
- `render-bob.js` : table Councils Bob — ajout du total (HT €, = DH, Gain FX,
  Commission, Net Bob).

`render-amine.js`, `render-augustin.js`, `render-benoit.js`, `render-bob.js`,
`verify.js`, `index.html`. Bump v7.20 → v7.21.

---

## `v7.20` — 2026-06-19

### Paiements Bridgevale traités comme PRO pur (pleine valeur, sans ×0,95)

Correction du critère Pro/Perso (règle d'Amine : **Pro = on paie une société,
Perso = on paie un compte perso**). Le paiement Bridgevale (AZCS0010) va à la
**société AZCS** → c'est du **PRO pur, sans commission 5 %**. Il n'est donc plus
soumis au facteur ×0,95 de la vue Perso.

- Avant : `posNetPerso = posNetPro × 0,95` (Bridgevale décompté à 2 400 × 0,95 =
  2 280 en Perso → laissait croire à une commission).
- Après : `posNetPerso = (base convertible) × 0,95 − Bridgevale` (Bridgevale à
  **pleine valeur 2 400 €** dans Pro ET Perso ; MAD reste à ×taux = Pro→MAD).
- Effet : Position Net Perso −21 573 → **−21 693 €** (les 120 € = la commission
  de 5 % qu'Amine ne prend PAS sur ce paiement pro). Position Pro et MAD
  inchangées. Ligne de réconciliation Bridgevale : « −2 400 » en Pro et en Perso,
  taguée « · PRO ».

`render-amine.js`, `render-augustin.js` (paid/invoiced/accrued), `verify.js`.
Bump v7.19 → v7.20.

---

## `v7.19` — 2026-06-19

### Augustin : nouveau canal de paiement « Bridgevale » (EUR direct) + INVRTL018 + INZOR002

**Paiements Bridgevale → Augustin (nouveau modèle).** Amine paie désormais Augustin
**en EUR via Bridgevale** (société UK), car Augustin refuse les paiements depuis
Dubai (Bairok). Amine lui rend une part du CA RTL **sans commission**. Nouveau champ
`augustin2026.virementsBridgevale` (EUR, canal distinct des virements Maroc en DH) :
- 1ère entrée : **AZCS0010** (Prestation SAP Juin, **2 400 €**, payé via Bridgevale).
- Effet : déduit **directement de posNetPro** (montant EUR, PAS converti au taux
  10,26 comme le Maroc). Position Net Pro : −16 559 → **−18 959 €**. Augustin doit
  donc ~24 624 DH de plus à Amine (bridge networth mis à jour).
- Affiché : ligne dans « Ma Position » + ligne de réconciliation + table dédiée
  « Paiements Bridgevale » dans l'onglet Augustin. `verify.js` : Bridgevale 2 400 €.
- ⚠️ NB : c'est un **paiement** (réduit la position), PAS une facture AZCS (n'entre
  pas dans `azcsRecuPaid`, donc Position Entreprise inchangée à 7 854,5).

**Factures (data).** INVRTL018 (Juin, 16 150 € HT, émise → RTL facturé 87 550 €) ·
INZOR002 (Bob/Molenbeck, Juin, 3 600 € HT, émise). Payment advices 13/05 (INVRTL015)
+ 10/06 (INVRTL016) : déjà enregistrés.

Fichiers : `encrypt.js`, `render-amine.js`, `render-augustin.js`, `index.html`.
Bump v7.18 → v7.19.

---

## `v7.18` — 2026-06-19

### 🇲🇦 3ème thème 2048 : « Hakimi » (couleurs de l'équipe du Maroc)

Ajout d'un 3ème thème au jeu 2048 (façade), à côté de Classique et Stitch :
**Hakimi** — rouge/vert/or aux couleurs des Lions de l'Atlas.
- Fond champ rouge (#6d0f16) + halo vert central (l'étoile du drapeau), boutons
  verts (#006233), tuiles sable → rouge (#c1272d) → vert (#006233) → étoile dorée
  pour la 2048. Étoile verte (pentagramme) + badge « 🇲🇦 Lions de l'Atlas » au-dessus
  du titre, visibles seulement dans ce thème.
- `applyTheme()` généralisé (3 thèmes), persistance `localStorage['fx_2048_theme']`
  = `classic|stitch|hakimi`. Switcher à 3 boutons (tient sur une ligne à 375px).
- Aucune image (pas de photo joueur — droits) : l'étoile est un caractère ★ stylé.
  Vérifié : lisibilité OK, Classique/Stitch intacts, 0 erreur console.

Bump v7.17 → v7.18.

---

## `v7.17` — 2026-06-19

### 🔒 SÉCURITÉ : zéro vrai nom dans les fichiers servis (NICK_MAP → blob chiffré)

Suite logique du fix v7.16. Les vrais noms n'apparaissent désormais **dans AUCUN
fichier servi publiquement** (vérifié : 0 occurrence).

**1. Table d'alias déplacée dans le blob chiffré.** `render-helpers.js` ne contient
plus le `NICK_MAP` (vrais noms ↔ alias). La table vit maintenant dans chaque blob
chiffré (`_nick`), injectée au runtime par `applyNick()` après déchiffrement.
**Isolement par contrepartie** : le blob Benoit (COUPA) ne contient QUE les alias
augustin+benoit (aucun Bob), le blob Bob (TESLA) que augustin+bob (aucun Benoit) —
une contrepartie authentifiée ne peut pas décoder l'identité des autres. Le blob
full (TIGRE/BINGA) a tout.

**2. Commentaires de code scrubés.** Tous les vrais noms dans les commentaires des
fichiers servis (render-amine/augustin/bob/gains/helpers, index.html) remplacés par
les alias (plusieurs étaient des « decoder rings » explicites type « Augustin = alias
Augustin »).

**3. `commissionMohammedRate` → `commissionAugustinRate`** (le nom de propriété
exposait « Mohammed »). Renommé dans les données + les 5 lecteurs.

**4. Couverture `nickText()` complétée.** 2 chaînes rendues + plusieurs champs data
(insights/divers/commentaires Augustin, subtitle/notes Benoit) affichaient encore
les vrais noms dans le DOM post-login faute de `nickText()` ; corrigé. Vérifié dans
les 4 modes (TIGRE/COUPA/TESLA/BINGA) + bascules d'année : 0 vrai nom rendu.

**5. Alias société** : Molenbeck → « Molenbeck » désormais aussi dans la table
`_nick` (chiffrée) → toute occurrence « ZOR » dans les données s'affiche « Molenbeck ».

Reste exposés (acceptable) : les **alias** (Augustin/Benoit/Bob) et noms de sociétés
non anonymisés (Bridgevale/AZCS/Majalis). Fichiers : render-helpers/amine/augustin/
benoit/bob/gains.js, index.html, encrypt.js. Bump v7.16 → v7.17.

---

## `v7.16` — 2026-06-19

### 🔒 SÉCURITÉ : encrypt.js (base en clair) n'est plus servi publiquement + alias Molenbeck

**Faille corrigée** : GitHub Pages servait depuis `main:/` SANS exclusion → tous
les fichiers source étaient téléchargeables publiquement, dont **`encrypt.js`** qui
contient **toute la base en clair** (`FULL_DATA` + `PRIV_DATA` : montants, vrais
noms, transactions). Le chiffrement AES (TIGRE/COUPA/BINGA/TESLA) était donc
**entièrement contournable** par `lallakenza.github.io/2048/encrypt.js`. Idem pour
`verify.js` et les `*.md` (noms + montants en clair).

**Fix** : ajout d'un `_config.yml` (Jekyll) qui exclut du build Pages : `encrypt.js`,
`verify.js`, `render.js` (mort), `scripts/`, `content_escaped.json`, tous les `*.md`.
Fichiers gardés en version (repo) mais **plus publiés**. Vérifié post-déploiement :
`encrypt.js` → 404, fichiers runtime → 200, site fonctionnel. ⚠️ Ne JAMAIS ajouter
de `.nojekyll` (réexposerait tout).

**Reste à traiter (suivi)** : `render-helpers.js` (servi, runtime) expose encore le
`NICK_MAP` (mapping vrais noms ↔ alias). Le masquer nécessite de déplacer la map
dans le blob chiffré — chantier séparé.

**Anonymat Molenbeck** : la société de Hamza (réelle = Molenbeck) est désormais
nommée **« Molenbeck »** partout (alias, comme Augustin/Benoit/Bob pour les personnes).
ZOR n'apparaît dans aucun fichier servi ; le mapping ZOR↔Molenbeck reste local
(mémoire), jamais dans `NICK_MAP` public.

Bump v7.15 → v7.16.

---

## `v7.15` — 2026-06-19

### Bob : fusion colonnes commission + commission Augustin dans sa position + networth somme les 3 tiers

**Onglet Bob** : les 2 colonnes « Comm. Amine 10 % » et « Comm. Augustin 3 % »
fusionnées en une seule **« Commission 13 % »** (table + réconciliation). La
réconciliation précise que **c'est Amine qui paie Bob** (Amine encaisse l'argent).

**Commission Augustin sur le flux Bob** : modèle clarifié — Amine encaisse, retient
sa commission (10 %), **reverse à Augustin sa part (3 %)**, puis paie Bob (87 %).
La part Augustin est désormais **intégrée à la position Augustin** (dashboard « Ma
Position ») : ligne « Commission dispatch Bob », Amine doit **+108 € / +1 145 DH**
à Augustin → réduit ce qu'Augustin doit à Amine (ligne séparée, montants au taux
Bob, hors facteur 0,95). Augustin n'est plus présenté comme partie dans la
réconciliation Bob.

**Bridge networth — somme des 3 tiers** : le bridge localStorage émet désormais le
schéma **`counterparts`** (Augustin incl. commission Bob + Benoit + Bob, chacun en
`signedMAD`). networth (déjà conçu pour ce schéma) somme automatiquement les 3 dans
les créances/dettes, et le NW via `combined.mad` (Σ = −123 410 DH). **Aucune
modification côté networth nécessaire.**

Fichiers : `render-bob.js`, `render-amine.js`, `index.html`. Bump v7.14 → v7.15.

---

## `v7.14` — 2026-06-19

### Bob : mot de passe `EPONGE` → `TESLA` + 1er versement Hamza

**Mot de passe** : la porte dédiée de Bob passe de `EPONGE` à `TESLA` (demande
d'Amine). Changé dans `index.html` (`tryAccess`) ET `encrypt.js` (chiffrement du
blob `ENCRYPTED_BOB`) — les deux doivent rester synchrones. `EPONGE` ne décrypte
plus rien (vérifié). Bump v7.13 → v7.14 (changement de code dans l'inline script).

**1er versement Bob (data)** : Molenbeck (société de Hamza) a payé
**3 600 € HT** à Bridgevale (reçu via Wise). Enregistré comme council payé dans
`bob2026` :
- HT 3 600 € × taux 10,6 = **38 160 DH** brut.
- Commission 13 % : 3 816 DH (Amine 10 %) + 1 145 DH (Augustin 3 %).
- **Net Bob = 33 199 DH** → Amine doit dispatcher ce montant à Hamza (via Augustin).
- Solde Bob 2026 : **+33 199 DH** (Amine doit Bob). Visible dashboard + Mes Gains
  (part Amine 3 816 DH).
- **À préciser** (non fournis) : période exacte de la prestation, réf facture
  Bridgevale, date de paiement. Libellé provisoire « Versement 1 ». tauxMarche =
  10,6 par défaut (0 gain FX tant qu'aucun cours réel daté n'est disponible).

Bump : v7.13 → v7.14

---

## `v7.13` — 2026-06-19

### Nouveau tiers : Bob (Bob) — onglet + porte dédiée

Introduction d'un 3ème tiers à côté d'Augustin (Augustin) et Benoit (Badre).
Alias **Bob** (= Bob), suivant la convention d'obfuscation : les
vrais noms n'apparaissent jamais en clair (id `bob`, clé `bob2026`,
`render-bob.js`) ; `nick()`/`nickText()` traduisent à l'affichage.

**Modèle comptable (`bob2026`, 2026 uniquement, en-cours)** :
- Amine facture Hamza via **Bridgevale Consulting** (société UK) → flux
  international **HT, pas de TVA** (Hamza en BE, Bridgevale au UK).
- **Augustin (Augustin)** récupère et dispatche temporairement les fonds à
  Hamza (en attendant qu'il ait son propre compte).
- **Commission 13 % = 10 % Amine + 3 % Augustin** (dispatch). Net Hamza = brut
  − 13 %. Le 3 % Augustin n'est PAS un gain Amine (exclu de "Mes Gains").
- Tracking multidevise comme Badre : factures HT en €, converties en DH au
  `tauxApplique` de chaque ligne, payées en DH. `report2025 = 0`.
- Données initiales vides — scaffold prêt à recevoir Councils/virements.

**Accès & isolement (refactor visibilité)** :
- Nouvelle **porte `EPONGE`** → blob `ENCRYPTED_BOB` (chiffré AES-256-GCM),
  mode `bob` : Hamza ne voit QUE son onglet.
- `isTabVisible` refactoré avec `soloMode` : `COUPA`→Benoit seul,
  `EPONGE`→Bob seul (plus de fuite croisée entre tiers). Vérifié : EPONGE ne
  décrypte pas Benoit, COUPA ne décrypte pas Bob.
- `TIGRE`/`BINGA` (Amine) voient Bob avec les autres. PRIV (`BINGA`) injecte
  les taux marché Bob (`bob2026.councilsTauxMarche`) → gain FX, masqué à Bob.

**Intégrations** :
- Dashboard "Ma Position" : section Bob + colonne "vs Bob" (grille 5 colonnes)
  + Bob inclus dans le total combiné EUR/MAD affiché.
- "Mes Gains" : ligne Bob (commission 10 % Amine + écart taux) dans le récap
  2026 ; détail par facture quand des données existent.
- Bridge localStorage : nouvelle clé `bob` (additive). **networth inchangé**
  (il agrège `augustin.mad` + `benoit.dh`, ne lit pas `combined`) → Bob reste
  hors NW tant qu'on ne le câble pas explicitement côté networth.

Fichiers : `encrypt.js`, `render-bob.js` (nouveau), `render-helpers.js`,
`render-main.js`, `render-amine.js`, `render-gains.js`, `index.html`.

Bump : v7.12 → v7.13

---

## `v7.12` — 2026-05-14

### Augustin 2026 — INVRTL015 payé + INVRTL016 facturé

Source : 2 PDFs reçus de RTL/Bairok.

**INVRTL015 (Mars, 20j, 17 000€ HT)** :
- Précédemment placeholder `ref: "—" / statut: "à facturer"`
- Confirmée : facturée 01/04/2026, due 01/05/2026
- **Payée 13/05/2026** (payment advice CLT-UFA 17 000€, doc 1700001468)
- `statut: "ok", statutText: "Paid 13/05"`

**INVRTL016 (Avril, 15j, 12 750€ HT)** : **NOUVELLE FACTURE**
- Period: April 2026 invoicing from 16/03 to 10/04
- 15j × 850€ = 12 750€ HT (TVA 0%)
- Facturée 04/05/2026, due 04/06/2026 (30 jours)
- `statut: "w", statutText: "Invoiced"` — paiement attendu sous ~30j

**Récap RTL 2026** :
- Total facturé : 9350 + 17000 + 17000 + 12750 = **56 100€ HT**
- Total reçu : 9350 + 17000 + 17000 = **43 350€** (INVRTL013/014/015)
- En attente : 12 750€ (INVRTL016)

L'insight Factures RTL 2026 mis à jour : "3 payées, 1 en attente".

Bump : v7.11 → v7.12

---

## `v7.11` — 2026-05-14

### Backfill — taux marché par défaut pour Badre
Les 4 placeholders `null` dans `PRIV_DATA.benoit2026.councilsTauxMarche`
(AZCS0003-6, backlog 2025 paid en mars 2026) sont remplis avec **10,6**
— le taux deal Amine-Badre par défaut.

Conséquence : pas de gain FX comptabilisé sur ces 4 transactions (tauxMarche
== tauxApplique → diff = 0). Si un cours marché réel devient disponible
pour ces dates, il pourra remplacer la valeur 10,6.

Convention documentée en commentaire dans `encrypt.js` :
> Pour Badre, tauxMarche par défaut = 10,6 (= taux deal Amine-Badre,
> identique à tauxApplique → 0 gain FX sur ces lignes). On ne met un
> autre tauxMarche QUE quand un cours marché réel est disponible.

Pour Augustin (`augustin2026.tauxMaroc: 10.26`) : rien à changer, déjà
correct par convention deal annuel (v7.6).

Bump : v7.10 → v7.11

---

## `v7.10` — 2026-05-14

### Benoit 2026 — paiement AZCS0002 + nouvelle facture AZCS0007

Trois PDFs reçus de Badre : 1 facture Augustin + 2 reçus de paiement
BNP Paribas Fortis (Majalis → AZCS, pay-on-behalf model).

**AZCS0002 — passé à PAYÉ** :
- 5 000 € HT (8j × 625) — invoicée 27/02/2026
- Payée par Majalis le **13/05/2026** (6 050 € TTC = 5000 × 1,21)
- `statut: "w" → "ok"`, `statutText: "Invoiced" → "Paid 13/05"`

**AZCS0007 — nouvelle facture (Avril 2026), DIRECTEMENT PAYÉE** :
- 8,5 jours × 625€ = **5 312,50 € HT** (TTC 6 428,13 €)
- Invoicée 30/04/2026, échéance 14/06/2026
- Payée par Majalis le **13/05/2026** (same-day après AZCS0002)
- Tauxapplique : 10,600 (conv. EUR/MAD interne Amine-Badre, inchangée)

**`tauxMarche` PRIV** :
- AZCS0002 : `null → 10,7214` (EUR/MAD du 13/05/2026 via fawazahmed0)
- AZCS0007 : `10,7214` (même date de paiement)
- Backlog AZCS0003-6 : entrées explicites avec `null` (placeholder pour
  backfill futur). Le rendu Mes Gains montrera `—` jusqu'à backfill.

**Impact** :
- Benoit councils 2026 passe de **6 → 7 entrées**
- AZCS payés 2026 : 5 → **7** (sur 7) — Fév + Avril sont les nouveaux paid
- HT total payé : 30 625 € → **40 937,50 €** (+5000 + 5312,50)
- Net dû Benoit (90%) augmente, virements Amine→Badre inchangés (250k DH)

Bump : v7.9 → v7.10 (2026-05-14)

---

## `v7.9` — 2026-05-12

### Données FX P2P — import export Binance C2C
Import des transactions Completed 2026 depuis l'export Binance C2C
(file UTC+10, dates converties en Morocco time UTC+1).

**Leg 2 (AED → USDT) — +4 transactions** :
- 2026-04-20 — RMK LTD — 10 000 AED → 2 713,70 USDT @ 3,685
- 2026-05-11 — Abdulla_Saif_Mohamme — 5 000 AED → 1 357,22 USDT @ 3,684
- 2026-05-11 — Abdulla_Saif_Mohamme — 14 400 AED → 3 908,79 USDT @ 3,684
- 2026-05-11 — amro_sd — 13 250 AED → 3 597,61 USDT @ 3,683

**Leg 3 (USDT → MAD) — +8 transactions** :
- 2026-04-22 — User-859a0 — 2 085,50 USDT → 20 000 MAD @ 9,59
- 2026-05-11 — 7 ventes (5k, 20k, 6k, 9k, 8k, 24k, 13,5k MAD) @ 9,63–9,64

**Cours USD/MAD marché (fawazahmed0)** :
- 2026-04-22 : 9,2545
- 2026-05-11 : 9,1214

**`usdtRemaining`** : 319,71 → **937,10 USDT**
  (+11 577,32 leg2 / −10 959,93 leg3 = +617,39 net)

**Marchands P2P** :
- AED `merchants` +8 (-Pro-Merchant, abdullah_trader2, Abdulla_Saif_Mohamme,
  amro_sd, M7usdt, Mooddy, OFFICIAL__MERCHANT, SalimCapital)
- AED `confirmedMerchants` +2 (Abdulla_Saif_Mohamme, amro_sd)
- MAD `merchants` +8 (P2P-59dbaepc, P2P-76c3f3dh, P2P-fc2d6fbv, R-A-H-I-L,
  Rachid_Erin, User-35404, User-732eb, User-859a0)
- MAD `confirmedMerchants` +7 (tous sauf P2P-fc2d6fbv qui est Cancelled)

Bump : v7.8 → v7.9

---

## `v7.8` — 2026-05-12

### Données — Augustin + Benoit (rapprochement banque)

**Correction date Augustin** : le virement 20 000 DH à Jean Augustin
était daté `23/04/2026` (v7.5). Le commit ayant été fait le 6 mai mais
avec un system date erroné (snapshot Apr 23 dans le contexte session),
la date a été figée 13 jours trop tôt. La banque confirme exécution
**06/05/2026** — date corrigée pour matcher.

**Ajout 3 virements Benoit (Benoit)** :
- 11/05/2026 — 50 000 DH (remboursement)
- 11/05/2026 — 50 000 DH (remboursement)
- 12/05/2026 — 50 000 DH (remboursement)

Cumul Benoit 2026 passe de **100 000 DH → 250 000 DH** payés.
Cumul Augustin 2026 reste 80 000 DH (date corrigée, montant inchangé).

Bump : v7.7 → v7.8

---

## `v7.7` — 2026-05-11

### Bug fix — USD/MAD stale date sur le Radar (cache jsdelivr)
**Symptôme** : le badge `live YYYY-MM-DD` à côté du taux USD/MAD sur le
Radar pouvait afficher une date vieille de plusieurs jours, même après
hard-refresh, sans aucun signal d'erreur.

**Root cause** : l'API `fawazahmed0/currency-api` est servie via jsdelivr
avec le header `cache-control: public, max-age=604800, s-maxage=43200`
— donc **7 jours en cache navigateur** + 12h au CDN edge sur le tag
`@latest`. Une fois `@latest` mis en cache localement, le browser sert
la même réponse pendant une semaine sans rappeler l'API, et la date
`j.date` retournée est figée à celle du premier fetch.

**Fix** : pointer vers des URLs **date-pinnées** `@YYYY-MM-DD/...` (donc
immuables, le cache TTL est inoffensif puisque l'URL change chaque jour).
Cascade : `today` → `yesterday` (au cas où le snapshot du jour n'est pas
encore publié vers 16h UTC) → `@latest` (filet) → mirror `pages.dev`.

Appliqué dans :
- `render-radar.js` (`radarFetchUsdMad`) — affichage live sur le Radar
- `scripts/poll-p2p.js` (`fetchUsdMad`) — cron horaire qui alimente
  l'historique du spread (le CDN edge `s-maxage=43200`/12h pouvait aussi
  fausser la date dans `data-history.enc.js`)

**Vérif manuelle** :
- `@2026-05-09/.../usd.json` → `date: 2026-05-09, usd.mad: 9.1204`
- `@2026-05-11/.../usd.json` → `date: 2026-05-11, usd.mad: 9.1214`
- `@latest/.../usd.json` (réponse fresh) → `date: 2026-05-11, usd.mad: 9.1214`

Bump : v7.6 → v7.7

---

## `v7.6` — 2026-05-06

### Doc refresh + clarification deal Augustin
Suite à un audit complet du site, plusieurs incohérences documentaires ont
été corrigées (le runtime n'a pas changé) :

**`encrypt.js` — clarification `tauxMaroc`** :
Commentaires ajoutés sur `augustin2025.tauxMaroc: 10` et
`augustin2026.tauxMaroc: 10.26` pour expliquer que ce ratio est un **deal
contractuel négocié annuellement avec Augustin**, pas un taux marché EUR/MAD.

**`Architecture.md` — refresh majeur** :
- Mention du repo `lallakenza/2048` (et non plus `lallakenza/facturation`)
- Façade : jeu 2048 (et non plus "portail Riad Anwar" — supprimé en v6.1)
- Passwords : `TIGRE` (remplace `BRIDGEVALE` depuis v6), `COUPA`, `BINGA`,
  `BINANCE` (mode radar-only, ajouté en v6)
- TAB_CONFIG mis à jour avec `radar`
- Section "Fonctionnalités UI" : ajout Radar USDT, cover 2048 avec thème
  Stitch, cron P2P horaire avec alerte mail
- Cache-busting : auto via `<script>`-loader (suppression mention `?v=N`)
- Structure des fichiers : ajout `assets/`, `data-history.enc.js`, `scripts/`,
  `.github/workflows/`
- `tauxMaroc` documenté comme deal annuel (10 en 2025 → 10,26 en 2026)

**`README.md`** : version actuelle bumpée v3 → v7.6.

### Pas de changement runtime
Aucun `.js` ni `.html` modifié hors le bump version + commentaires data.
Le déploiement reste identique fonctionnellement.

Bump : v7.5 → v7.6

---

## `v7.5` — 2026-04-23

### Données — Augustin 2026
- Nouveau virement Maroc : **20 000 DH** envoyés à Jean Augustin le 23/04/2026.
  → Total 2026 : 80 000 DH (5 virements depuis janvier).

### Header — fix sous-titre incorrect
Le sous-titre claimait "Taux de conversion : 10 000 DH = 1 000 €", ce qui
implique un taux fixe 10:1 inexistant. Les vrais taux varient (10,26 pour
Augustin 2026, 10,5–10,6 pour les Councils Benoit, etc.).
Remplacé par : "Suivi des paiements et positions multi-devises ·
EUR · MAD · USDT (taux du jour)".

Bump : v7.4 → v7.5

---

## `v7.4` — 2026-04-23

### 2048 cover — Thème Stitch
Nouveau thème alternatif pour la façade 2048 : **👾 Stitch** (inspiré de
Lilo & Stitch). Toggle classic/stitch persisté dans
`localStorage.fx_2048_theme`.

**Palette Stitch** (override des `--g-*` CSS vars + `.g-v2..v8192`) :
- Fond aurora sky-blue → lavande (radial-gradient multi-couches)
- Tuiles pale-blue → teal → pink → purple → midnight
- Chrome bleu/rose-magenta, inputs pâles
- Message overlays roses (win) / bleu-pâle (lose)

**Mascotte Stitch** : vraie image PNG du perso (pngimg.com, transparente)
affichée au-dessus du titre "2048", avec animations :
- Bob idle 3.6s (-2° / +2° oscillation)
- Wiggle au hover (rotation +8° / -8° + scale 1.04)
- Masquée en thème classique

**Badge "👾 Experiment 626"** : pill décorative rose au-dessus du Stitch.

**Toggle** : pill segmentée "🟫 Classique" / "👾 Stitch", gradient
bleu→magenta sur le bouton actif en Stitch mode.

Bump : v7.3 → v7.4 (2026-04-23)

---

## `v7.3` — 2026-04-23

### Radar USDT — Graphs interactifs
- **Sparklines BUY + SELL devenus interactifs** : crosshair vertical + dot
  plus large au hover, tooltip flottant qui affiche date/heure, spread,
  verdict coloré (✅/⚠️/❌) et diff vs moyenne.
- **Hauteur passée de 80px → 140px** avec padding pour accueillir axes.
- **Axe Y** : 3 ticks labelled (min, threshold, max) avec gridlines subtiles
  et highlight vert sur la ligne du seuil "bon".
- **Axe X** : 3 dates (début / milieu / fin) en monospace.
- **Tous les points visibles** comme dots subtils (opacity .35), le dernier
  point mis en évidence avec bordure blanche.
- **Auto-flip du tooltip** : si le dot est près du haut du graph, le tooltip
  passe en-dessous pour éviter de chevaucher le titre de la card.
- Support tactile (touchmove + touchend) pour mobile.
- Hover handler utilise une binary search O(log n) pour trouver le point
  le plus proche du curseur.

### Radar USDT — UX polish
- **Countdown live vers le prochain auto-refresh** : pill "auto dans 34s"
  qui décompte chaque seconde (cohérent avec les cycles de 60s).
- **Raccourci clavier `R`** pour rafraîchir (quand le tab radar est actif
  et qu'aucun input n'est focus). Hint visible dans le bouton Rafraîchir.
- **Cards avec hover elevation** : shadow + translate(-1px) pour feedback.
- **Rows des tables d'offres** : hover highlight bleu-ciel.
- **Transitions fluides** sur les éléments interactifs (border-color,
  box-shadow, transform).
- **Responsive mobile** : tooltips plus compacts < 480px.

Bump : v7.2 → v7.3 (2026-04-23)

---

## `v7.2` — 2026-04-20

### Refonte sémantique SELL (Maroc)
**Avant** : on regardait les BUY ads (gens voulant acheter notre USDT) et
on calculait "à quel prix ils nous payaient" (sort DESC, médiane top 10).
**Maintenant** : on suppose que tu PUBLIES TA PROPRE ANNONCE de vente.
Tes vrais concurrents sont les autres SELL ads, donc :
- Query Binance avec `tradeType='BUY'` (qui renvoie les SELL ads)
- Filtres : max ∈ [5k, 50k] MAD + **banque Attijari obligatoire**
- Sort ASC (cheapest first = floor des concurrents)
- Moyenne top 3 cheapest = prix max où tu peux poster ton ad et capter
  des clients

**Validation live** au moment du commit :
- Ancienne méthode : spread +3,27%
- Nouvelle méthode : spread **+4,03%** → gain **+0,76%** par tx
- L'alerte se déclenche immédiatement (4,03% > seuil 4%)

### Alerte email > 4%
Le poller (cron 6h) génère `ALERT.md` dès que la moyenne SELL > 4%.
Le workflow lit ce fichier et crée une GitHub Issue → notification email
auto à `amine.koraibi@gmail.com` (config notif GitHub).

Contenu de l'alerte :
- Spread moyen + cours USD/MAD live
- Tableau top 3 utilisées pour le calcul
- Tableau de TOUTES les offres avec spread > 4% (jusqu'à 20)
- Lien direct vers le Radar

Anti-spam : cooldown 6h entre alertes (stocké dans `data-history.enc.js`).

Mode test : `FORCE_ALERT=1` (env) ou input `force_alert: true` dans
workflow_dispatch UI → simule une alerte avec données fictives.

### Historique
- Old data-history.enc.js (calculé en ancienne méthode) reset.
- Nouvelle entrée bootstrap générée en live (réelle, méthode v2).

### Cadence
- **Cron passé de 6h → 1h** (`'0 * * * *'`) : check toutes les heures.
- Cooldown alerte reste à **6h** pour ne pas spammer même si check 1/h.
- HISTORY_CAP bumped 1500 → 8760 (≈ 1 an de polling à 1/h).

### Setup user requis
1. Créer secret GitHub `BINGA_PASSWORD = BINGA`
2. Activer write permissions Actions (`contents: write` + `issues: write`)
3. Créer le fichier workflow `.github/workflows/poll-p2p.yml` via UI
   (PAT actuel n'a pas le scope `workflow`)
4. Trigger manuel via UI Actions pour valider

Bump : v7.1 → v7.2 (2026-04-20)

---

## `v7.1` — 2026-04-20

### Radar USDT
- Tooltip "Mes stats" au hover des gauges (BUY + SELL).
  Affiche : dernière tx, moyenne 30j, moyenne globale.
- Stats calculées depuis `DATA.fxP2P.leg2/leg3.transactions` (tes tx
  historiques).

Bump : v7 → v7.1

---

## `v7` — 2026-04-20

### Background polling P2P (GitHub Actions, cron 6h)
- Nouveau workflow `.github/workflows/poll-p2p.yml` qui tourne 4× par jour
  (00h, 06h, 12h, 18h UTC) sur l'infra GitHub Actions (gratuit pour repos
  publics).
- Script `scripts/poll-p2p.js` (Node natif, zero dep) qui :
  1. Fetch Binance P2P AED BUY (transAmount=10000) + MAD SELL (20000)
  2. Fetch USD/MAD live (fawazahmed0)
  3. Calcule les spreads (vs peg / vs marché)
  4. Append au fichier `data-history.enc.js` (chiffré BINGA, AES-256-GCM)
  5. Cap à 1500 entrées (≈ 1 an d'historique)
- Workflow commit + push automatique du fichier mis à jour.
- Robustesse : si une source échoue, les autres restent enregistrées
  (sellSpread = null si USD/MAD down, etc.). Aucun commit vide.

### Radar USDT — Section "Historique du spread"
- Sparklines SVG inline (pas de Chart.js, zero dep) pour BUY et SELL.
- Toggle de période : 7j / 30j / 90j / Tout.
- Stats par côté : dernier, moyenne, min/max bon, tendance vs moyenne.
- Ligne pointillée verte = seuil "bon" (0.35% pour BUY, 3% pour SELL).
- Zone fillée sous la courbe colorée selon le verdict en cours.
- Re-render seulement la section sur changement de période (pas de
  re-fetch live).

### Setup nécessaire (manuel, une seule fois)
1. Créer secret GitHub `BINGA_PASSWORD = BINGA` :
   https://github.com/lallakenza/2048/settings/secrets/actions
2. Activer write permissions Actions :
   https://github.com/lallakenza/2048/settings/actions
3. Trigger un premier run manuel via UI Actions (workflow_dispatch)

Voir `UPDATE_GUIDE.md` §12 pour les détails complets.

Bump : v6.1 → v7 (2026-04-20)

---

## `v6.1` — 2026-04-20

### Login
- **Mode radar-only (BINANCE) sans dark theme ni overlay BINGA** : le mode
  radar-only doit visuellement matcher TIGRE/COUPA. Le décryptage PRIV
  reste actif (Radar a besoin des données privées) — c'est juste
  l'apparence qui change. Plus de fanfare au login BINANCE.

Bump : v6 → v6.1

---

## `v6` — 2026-04-20

### Login
- **Mot de passe `TIGRE` remplace `BRIDGEVALE`** pour la vue full Amine.
  Même comportement, juste un nouveau mdp. Re-chiffrement complet du
  `ENCRYPTED_FULL` blob — l'ancien mdp ne marche plus.
- **Mode radar-only pour `BINANCE`** : auth identique à BINGA (full data +
  PRIV décrypté) MAIS l'UI est restreinte au seul tab Radar USDT — les
  autres tabs (Ma Position, Augustin, Benoit, FX P2P, Mes Gains) sont
  cachés. Le champ "Réf. dossier" est aussi masqué. Pour avoir l'accès
  complet, taper BINGA à la place. Implémenté via `window.RADAR_ONLY`
  consommé par `isTabVisible()` dans `render-main.js`.

### Refactor
- `render-main.js` : extraction de `isTabVisible(t)` comme single source
  of truth pour la visibilité des tabs (utilisée par `buildTabs`,
  `refreshTabVisibility`, `renderAll`).

### Docs
- Toutes les références BRIDGEVALE → TIGRE (8 fichiers : README,
  Architecture, DATA_MODEL, UPDATE_GUIDE, BUG_TRACKER, CHANGELOG,
  encrypt.js, index.html, verify.js, game-2048.js).

Bump : v5 → v6 (2026-04-20)

---

## Rename repo `facturation` → `2048` — 2026-04-20

- Repo GitHub renommé `lallakenza/facturation` → `lallakenza/2048`
- URL live: `https://lallakenza.github.io/facturation/` → `https://lallakenza.github.io/2048/`
- Motivation : cohérence avec la façade 2048 côté cover — l'URL elle-même
  ne trahit plus l'usage réel du site.
- `localStorage.facturation_positions` (bridge vers networth) **inchangé** —
  c'est une clé de localStorage partagée par origine (`lallakenza.github.io`),
  le path ne joue pas. Pas de migration nécessaire côté networth.
- ⚠️ **GitHub Pages NE redirige PAS** : `https://lallakenza.github.io/facturation/`
  renvoie désormais 404. Seul le repo (`github.com/lallakenza/facturation`)
  redirige automatiquement vers `lallakenza/2048`. Si tu as bookmarké
  l'ancienne URL, à updater. (Le `git remote` continue à fonctionner aussi
  via redirect — mais bonne pratique de l'updater.)
- Toutes les docs mises à jour (README, Architecture, UPDATE_GUIDE,
  BUG_TRACKER) avec la nouvelle URL + nouveaux clones.

---

## `v5` — 2026-04-20

### Radar USDT
- **3 niveaux de marchands** (au lieu de 2 précédemment) :
  - ⭐ **Confirmé** — transaction *Completed* dans l'historique Binance
  - 🔸 **RIB validé** — orders passés (même cancellés) → RIB déjà enregistré
  - 🆕 **Nouveau** — jamais interagi → 4h de validation RIB nécessaire
- Extraction initiale depuis le Binance C2C Order History export :
  - AED : 29 marchands dont 9 confirmés
  - MAD : 42 marchands dont 38 confirmés
- Clic sur l'icône à gauche d'un marchand cycle : nouveau → RIB → confirmé
- Résumé en en-tête de table : `· 3 ⭐ confirmés · 2 🔸 RIB ok`
- Surlignage de ligne par niveau (vert pour confirmé, bleu pour RIB validé)

### Login
- **Shortcut `BINANCE`** dans le champ pseudo — même auth que BINGA
  mais navigue directement vers l'onglet Radar USDT après le unlock
  (au lieu de "Ma Position" par défaut).

### Données
- Réencryption complète (PRIV blob passe de 7.8k → 8.7k chars base64 à
  cause des listes de marchands).

### Docs
- `UPDATE_GUIDE.md` §9 : procédure complète d'extraction des marchands
  depuis l'export Excel Binance (script Python inclus).
- `DATA_MODEL.md` : schémas des 4 nouvelles arrays dans `PRIV_DATA.fxP2P`.

Commit : `6187c66`

---

## `v4` — 2026-04-20

### Radar USDT
- **Distinction marchands connus vs nouveaux** (version 2 niveaux).
  - ⭐ Connu = RIB validé → transaction rapide possible
  - 🆕 Nouveau = RIB à ajouter → ~4h de validation
  - Toggle ☆ ↔ ⭐ par clic, persisté dans `localStorage.radar_known_merchants`
  - Seed canonique possible via `PRIV_DATA.fxP2P.knownMerchantsAED/MAD`
- Note explicative affichée au-dessus de chaque table.
- Surlignage vert discret pour les lignes "connues".

### Docs
- Création de **README.md** : entry point, quick-start, structure repo,
  principes clés, conventions commits/signes/nicknames, tech stack,
  troubleshooting.

Commit : `76b8d20`

---

## `v3` — 2026-04-20

### Radar USDT
- **Filtre des offres parasites** (BUG-011) : `transAmount=10000` AED /
  `20000` MAD envoyé à Binance + filtre client-side en double sécurité
  (rejette toute offre dont `maxSingleTransAmount < seuil`).
- **Indicateur live/stale par carte** : `● live · 15:43:54` (vert, < 75s)
  ou `● stale · il y a 2 min` (jaune, > 75s). Tick toutes les 5s qui
  rafraîchit JUSTE le badge (pas la carte → pas de perte de focus
  dans les inputs).
- **Préservation des saisies utilisateur** (BUG-010) : flag user-set
  posé dès qu'on tape. L'auto-refresh continue à mettre à jour le lien
  "Marché Binance live" mais ne touche plus à l'input. Click sur le lien
  pour re-sync manuellement.
- Titres de tables : `(filtré ≥ 10 000 AED)` affiché explicitement.
- Résumé offres parasites : 10/10 offres filtrées valides (avant le fix,
  7/10 étaient des micro-offres à 100 AED max).

Commit : `ad85c52`

---

## `v2` — 2026-04-20

### Radar USDT
- **Fix CORS** (BUG-009) : routage des requêtes Binance P2P via
  `corsproxy.io`. Testé : direct fetch `Failed to fetch` → via proxy,
  200 OK. Fallback direct gardé pour localhost dev. Autres proxies
  testés (allorigins, thingproxy) rejetés car ne forwardent pas le POST
  body.
- **Gauges toujours visibles** (BUG-008) : refactor `radarRenderContent`
  — les cards sont rendues même si Binance échoue. Inputs éditables pour
  "Prix observé" (AED/USDT ou MAD/USDT) et USD/MAD. Accept virgule ou
  point comme séparateur décimal.
- **Binance en bonus** : lien cliquable "Marché Binance live: 3,6830"
  qui sync l'input à la médiane d'un clic.
- **Status per-source** : remplacement du "✓ À jour" global par 3 badges
  (USD/MAD ✓ · Binance AED ✓ · Binance MAD ✓).
- Focus préservé pendant le re-render via `setSelectionRange`.

Commit : `72618b0`

---

## `v1` — 2026-04-19

### Nouveau : Radar USDT (page dédiée BINGA only)
- Fetch live Binance P2P (AED BUY + MAD SELL) + USD/MAD live
  (fawazahmed0/currency-api).
- Verdicts automatiques avec seuils calibrés sur l'historique Amine
  (BUY ≤0.35% = bon ; SELL ≥3% = bon).
- Gauge visuel banded (Excellent / Bon / Moyen / Mauvais-Faible) avec
  bulle flottante indiquant le spread courant, pour chaque côté.
- Top 10 offres live par côté (marchand, prix, spread, min-max, paiement,
  taux 30j).
- Contexte historique : meilleur/moyen/pire de tes trades + positioning
  vs la distribution historique.
- Auto-refresh 60s (paused si onglet inactif) + bouton manuel Rafraîchir.
- Fallback offline gracieux si Binance P2P rejette (CORS/rate-limit).

### Nouveau : Site versioning
- `window.APP_VERSION = 'v1'` + `APP_VERSION_DATE` (single source of truth).
- Badge visible dans le header après unlock : point vert pulsant + `v1 · 2026-04-19`.

### Nettoyage
- Section inline "Qualité des deals USDT" retirée de `render-fxp2p.js`
  (remplacée par la page Radar, plus complète).

Commit : `176bb04`

---

## pre-v1 (non versionné)

Historique des commits substantiels avant le système de versioning formel.

### Cover 2048 fixes (`0fe06e3`)
- Score live qui s'actualise (BUG-005)
- Bouton restart renommé "Nouvelle partie", hint "Retour à l'écran de pseudo"
  supprimé (BUG-006)
- Flash "Pseudo refusé" supprimé (BUG-007)

### Cover : 2048 au lieu de Riad Anwar (`bc6c82c`)
Remplacement de la façade — un jeu 2048 plausible comme fallback quand
un pseudo invalide est saisi. Les scores sont sauvegardés en localStorage
par taille de grille.

### Bridge facturation → networth (`963038d`)
`render-amine.js` écrit `localStorage.facturation_positions` pour que le
dashboard patrimonial `networth` récupère les valeurs en live au lieu de
les hardcoder (BUG-004).

### Documentation initiale (`3041ae1`)
En-têtes détaillés dans tous les modules `render-*.js` + extraction de
`computeBenoitSolde()` dans `render-helpers.js` pour éviter la duplication
entre dashboard et onglet Benoit (BUG-002).

### Initial encryption (commits plus anciens)
Passage de `data.js` en clair à `data-enc.js` + `data-priv.enc.js` chiffrés
AES-256-GCM avec 3 couches (TIGRE / COUPA / BINGA). Suppression de
`data.js` du repo.

---

## Format des versions

- **Version** : `vN` (incrément entier simple — pas de semver, trop d'overhead
  pour un site statique 1-dev).
- **Bumper** quand : changement fonctionnel visible, refactor significatif,
  nouvelle data encryptée, nouvelle page.
- **Ne PAS bumper** quand : typos doc, correction de commit message, rebase.
- **Toujours** :
  - Mettre `APP_VERSION` + `APP_VERSION_DATE` dans `index.html`
  - Ajouter une entrée ici dans `CHANGELOG.md`
  - Mentionner la version dans le message de commit (`vN: …`)
