#!/data/data/com.termux/files/usr/bin/bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [[ ! -d .git ]]; then
  echo "Aviso: todavía no existe .git; se revisarán los archivos locales." >&2
fi

mapfile -d '' FILES < <(find . -type f \
  -not -path './.git/*' \
  -not -path './android/app/build/*' \
  -not -path './android/build/*' \
  -not -path './android/.gradle/*' \
  -not -path './_tmp/*' \
  -not -path './README.md' \
  -not -path './docs/*' \
  -not -path './scripts/*' \
  -not -name '.gitignore' \
  -print0)

if ((${#FILES[@]} > 0)) && grep -nHE 'PRESAGE_API_KEY[[:space:]]*=[[:space:]]*[^[:space:]<]+' "${FILES[@]}"; then
  echo "ERROR: parece haber una clave Presage dentro del proyecto." >&2
  exit 1
fi

if ((${#FILES[@]} > 0)) && grep -nHE 'sdk-lbh|lbh-sdk|HormigasAIS|LbhEncoder|PresageLbhBridge' "${FILES[@]}"; then
  echo "ERROR: este repositorio limpio contiene referencias al laboratorio LBH." >&2
  exit 1
fi

echo "OK: no se encontraron claves ni referencias LBH en los archivos revisados."
