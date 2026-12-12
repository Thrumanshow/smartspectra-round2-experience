#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

command -v python3 >/dev/null 2>&1 || {
  echo "Falta python3. Ejecuta: pkg install -y python" >&2
  exit 1
}

echo "Lumen Pause sandbox:"
echo "Abre en el navegador del A16:"
echo "http://127.0.0.1:4173/sandbox/"
echo
echo "Para detener el servidor: Ctrl+C"

python3 -m http.server 4173 --bind 127.0.0.1
