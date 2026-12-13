#!/data/data/com.termux/files/usr/bin/bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

for required in README.md docs/product-brief.md scripts/bootstrap-termux.sh scripts/configure-presage.sh scripts/check-secrets.sh scripts/verify-repo.sh; do
  [[ -f "$required" ]] || { echo "Falta archivo requerido: $required" >&2; exit 1; }
done

for forbidden in .env android/local.properties app-debug.apk app-release.apk; do
  if [[ -e "$forbidden" ]]; then
    echo "ERROR: artefacto sensible o generado encontrado: $forbidden" >&2
    exit 1
  fi
done

if find . -type f \( -name '*.apk' -o -name '*.aab' -o -name '*.keystore' -o -name '*.jks' \) -not -path './.git/*' -not -path './android/app/build/*' -not -path './android/build/*' -not -path './android/.gradle/*' -not -path './_tmp/*' | grep -q .; then
  echo "ERROR: se encontró un artefacto binario o de firma dentro del repositorio." >&2
  exit 1
fi

echo "OK: estructura inicial y exclusión de artefactos verificadas."
