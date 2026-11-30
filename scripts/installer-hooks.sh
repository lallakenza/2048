#!/bin/sh
# Installe le hook pre-push local : aucun push n'atteint GitHub (donc la publication)
# si un contrôle échoue. Les contrôles métier lisent la source privée, présente
# seulement sur le poste d'Amine. À lancer une fois par clone : sh scripts/installer-hooks.sh
set -e
racine=$(git rev-parse --show-toplevel)
hooks=$(git rev-parse --git-common-dir)/hooks
mkdir -p "$hooks"
cat > "$hooks/pre-push" <<'HOOK'
#!/bin/sh
# Hook pre-push 2048 — généré par scripts/installer-hooks.sh
cd "$(git rev-parse --show-toplevel)" || exit 1
echo "▶ contrôles avant publication"
node --test tests/*.test.js >/tmp/2048-tests.log 2>&1 || { cat /tmp/2048-tests.log; echo "✗ tests en échec : push bloqué"; exit 1; }
node scripts/confidentialite-locale.js || { echo "✗ confidentialité : push bloqué"; exit 1; }
if [ -e "${FACT_DATA_SOURCE:-$HOME/facturation-data/source.js}" ]; then
  node verify.js >/tmp/2048-verify.log 2>&1 || { tail -30 /tmp/2048-verify.log; echo "✗ verify.js : push bloqué"; exit 1; }
fi
echo "✓ contrôles verts"
HOOK
chmod +x "$hooks/pre-push"
echo "Hook installé : $hooks/pre-push"
