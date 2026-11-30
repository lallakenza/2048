// ============================================================================
// confidentialite.js — règles de confidentialité du dépôt public, SANS données.
//
// POURQUOI CE MODULE. L'ancien test listait en clair les vrais noms qu'il était
// censé protéger, dans un fichier versionné ET servi : le garde-fou publiait la
// fuite. Ici, aucune donnée personnelle : seulement des règles. Les références
// privées (noms réels) sont fournies À L'EXÉCUTION par l'appelant :
//   • en local, scripts/confidentialite-locale.js les lit dans la source privée ;
//   • en CI, les tests passent une liste SYNTHÉTIQUE pour prouver la détection.
// Un constat ne recopie jamais la valeur détectée (ni dans la console, ni dans
// un journal de CI) : il cite le fichier, la ligne et la règle.
//
// Module Node uniquement (jamais chargé par le site) — exclu de la publication.
// ============================================================================
'use strict';

// Fichiers que le site a réellement besoin de servir. Tout autre fichier publié
// est une fuite potentielle (tests, outils, documentation, sources).
const PUBLICATION_AUTORISEE = [
  'index.html', 'game-2048.js',
  'data-enc.js', 'data-priv.enc.js', 'data-history.enc.js', 'bridge.enc.js',
  'render-helpers.js', 'render-amine.js', 'render-augustin.js', 'render-benoit.js',
  'render-bob.js', 'render-radar.js', 'render-fxp2p.js', 'render-gains.js', 'render-main.js',
  'render-i18n.js', 'render-journal.js', 'render-cockpit.js',
  'lib/bridge.js',
  'data/networth-bridge.json',
  'versions-fichiers.js',
];
const PUBLICATION_AUTORISEE_PREFIXES = ['assets/'];

// Motifs interdits quel que soit le fichier (hors blobs chiffrés).
const MOTIFS_PUBLICS = [
  { regle: 'iban', re: /\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,7}(?: ?[A-Z0-9]{1,4})?\b/g,
    valider: m => /\d{6}/.test(m.replace(/ /g, '')) && /^(AE|BE|FR|GB|LU|MA|NL|DE|ES|IT|LT|CH)\d\d/.test(m) },
  { regle: 'rib-maroc-24-chiffres', re: /(?<![\d.])\d{3} ?\d{3} ?\d{16} ?\d{2}(?![\d.])/g, valider: () => true },
  { regle: 'carte-bancaire', re: /(?<![\d.])(?:\d{4}[ -]){3}\d{4}(?![\d.])/g, valider: luhn },
];

function luhn(m) {
  const d = m.replace(/\D/g, '');
  let s = 0;
  for (let i = 0; i < d.length; i++) {
    let x = +d[d.length - 1 - i];
    if (i % 2) { x *= 2; if (x > 9) x -= 9; }
    s += x;
  }
  return d.length >= 13 && s % 10 === 0;
}

const normaliser = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const echapperRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Analyse un contenu. `references` = valeurs interdites fournies à l'exécution
 * (jamais écrites dans le dépôt). Retourne des constats SANS la valeur trouvée.
 */
function analyserContenu(chemin, contenu, references) {
  const constats = [];
  const lignes = String(contenu).split('\n');
  const refs = (references || []).filter(r => r && String(r).trim().length >= 3)
    .map((r, i) => ({ i, re: new RegExp('(^|[^\\p{L}\\p{N}])' + echapperRe(normaliser(r)) + '(?=$|[^\\p{L}\\p{N}])', 'u') }));
  lignes.forEach((l, n) => {
    const ln = normaliser(l);
    for (const r of refs) if (r.re.test(ln)) constats.push({ chemin, ligne: n + 1, regle: 'reference-privee#' + (r.i + 1) });
    for (const m of MOTIFS_PUBLICS) {
      m.re.lastIndex = 0;
      let x;
      while ((x = m.re.exec(l))) if (m.valider(x[0])) { constats.push({ chemin, ligne: n + 1, regle: m.regle }); break; }
    }
  });
  return constats;
}

/** Les blobs chiffrés sont exclus de l'analyse de contenu (base64 aléatoire). */
const estBlobChiffre = chemin => /\.enc\.js$/.test(chemin);

/**
 * Applique la liste `exclude:` de _config.yml (sémantique Jekyll simplifiée) et
 * les exclusions implicites de Jekyll (fichiers et dossiers en « . » ou « _ »).
 */
function lireExclusions(configYml) {
  const out = [];
  let dans = false;
  for (const l of String(configYml).split('\n')) {
    if (/^exclude:\s*$/.test(l)) { dans = true; continue; }
    if (dans) {
      const m = l.match(/^\s+-\s+"?([^"#]+?)"?\s*(#.*)?$/);
      if (m) out.push(m[1].trim());
      else if (/^\S/.test(l)) dans = false;
    }
  }
  return out;
}

function estExclu(chemin, exclusions) {
  const segments = chemin.split('/');
  if (segments.some(s => s.startsWith('.') || s.startsWith('_'))) return true;
  return exclusions.some(e => {
    if (e.endsWith('/')) return chemin.startsWith(e) || segments.slice(0, -1).includes(e.slice(0, -1));
    if (e.includes('*')) {
      const re = new RegExp('^' + e.split('*').map(echapperRe).join('[^/]*') + '$');
      return re.test(chemin) || re.test(segments[segments.length - 1]);
    }
    return chemin === e || segments.includes(e);
  });
}

function ensemblePublie(fichiersVersionnes, configYml) {
  const ex = lireExclusions(configYml);
  return fichiersVersionnes.filter(f => !estExclu(f, ex));
}

function publicationNonAutorisee(publies) {
  return publies.filter(f => !PUBLICATION_AUTORISEE.includes(f)
    && !PUBLICATION_AUTORISEE_PREFIXES.some(p => f.startsWith(p)));
}

/** Contrôles structurels : la source ne doit pas revenir dans le dépôt. */
function controlesStructurels({ encryptJs, gitignore, fichiersVersionnes }) {
  const e = [];
  if (encryptJs.length >= 20000) e.push('encrypt.js dépasse 20 000 octets : les données y sont probablement revenues');
  if (!/FACT_DATA_SOURCE|facturation-data/.test(encryptJs)) e.push('encrypt.js ne lit plus la source hors dépôt');
  if (/const FULL_DATA = \{[\s\S]{500,}/.test(encryptJs)) e.push('FULL_DATA est de nouveau déclaré en ligne dans encrypt.js');
  if (!/^source\.js$/m.test(gitignore)) e.push('source.js n’est plus ignoré par .gitignore');
  if (fichiersVersionnes.includes('.nojekyll')) e.push('.nojekyll publierait les fichiers masqués par _config.yml');
  for (const f of fichiersVersionnes) if (/(^|\/)(source|data)\.js$/.test(f)) e.push(f + ' : fichier de données en clair versionné');
  return e;
}

module.exports = {
  PUBLICATION_AUTORISEE, PUBLICATION_AUTORISEE_PREFIXES,
  analyserContenu, estBlobChiffre, lireExclusions, estExclu, ensemblePublie,
  publicationNonAutorisee, controlesStructurels, normaliser,
};
