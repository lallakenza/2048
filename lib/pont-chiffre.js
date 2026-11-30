// ============================================================================
// pont-chiffre.js — canal AUTHENTIFIÉ du pont Facturation → Networth (proposition).
//
// Aujourd'hui le pont minimal est publié en clair (data/networth-bridge.json) : toute
// personne connaissant l'URL lit les trois positions. Proposition : publier le même
// contenu CHIFFRÉ (AES-256-GCM, clé PBKDF2-SHA256 600 000 itérations d'un secret long
// partagé avec Networth, obtenu après sa propre authentification). Format compatible
// WebCrypto : Networth le déchiffre dans le navigateur, sans serveur.
// Ce module n'est PAS branché sur la publication : il sert la répétition de bascule.
// ============================================================================
(function (racine, fabrique) {
  const api = fabrique();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.PontChiffre = api;
})(this, function () {
  'use strict';
  const FORMAT = 'pont-chiffre/1';
  const ITERATIONS = 600000;
  const sub = () => (globalThis.crypto && globalThis.crypto.subtle);
  const b64 = u8 => (typeof Buffer !== 'undefined' ? Buffer.from(u8).toString('base64') : btoa(String.fromCharCode(...u8)));
  const deB64 = s => (typeof Buffer !== 'undefined' ? new Uint8Array(Buffer.from(s, 'base64')) : Uint8Array.from(atob(s), c => c.charCodeAt(0)));

  async function cle(secret, sel, usage) {
    const base = await sub().importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, ['deriveKey']);
    return sub().deriveKey({ name: 'PBKDF2', salt: sel, iterations: ITERATIONS, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, [usage]);
  }

  /** Chiffre un pont MINIMAL (déjà validé) pour un lecteur qui détient `secret`. */
  async function chiffrerPont(pont, secret) {
    if (!secret || secret.length < 24) throw new Error('secret trop court : 24 caractères minimum');
    const sel = globalThis.crypto.getRandomValues(new Uint8Array(16));
    const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await sub().encrypt({ name: 'AES-GCM', iv }, await cle(secret, sel, 'encrypt'), new TextEncoder().encode(JSON.stringify(pont))));
    // En clair : uniquement ce qui permet de déchiffrer et de juger la fraîcheur.
    return { format: FORMAT, schemaVersion: pont.schemaVersion, producerVersion: pont.producerVersion, dataAsOf: pont.dataAsOf,
      kdf: { alg: 'PBKDF2-SHA256', iterations: ITERATIONS, sel: b64(sel) }, iv: b64(iv), donnees: b64(ct) };
  }

  async function dechiffrerPont(enveloppe, secret) {
    if (!enveloppe || enveloppe.format !== FORMAT) throw new Error('format de pont chiffré inconnu');
    try {
      const clair = await sub().decrypt({ name: 'AES-GCM', iv: deB64(enveloppe.iv) }, await cle(secret, deB64(enveloppe.kdf.sel), 'decrypt'), deB64(enveloppe.donnees));
      return JSON.parse(new TextDecoder().decode(clair));
    } catch (e) { throw new Error('pont illisible : secret incorrect ou contenu altéré'); }
  }

  return { chiffrerPont, dechiffrerPont, FORMAT };
});
