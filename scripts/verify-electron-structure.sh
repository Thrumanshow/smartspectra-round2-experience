#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

required_files=(
  "electron/main.mjs"
  "electron/preload.cjs"
  "electron/read-presage-properties.mjs"
  "src/adapters/real-metrics.mjs"
)

for file in "${required_files[@]}"; do
  test -f "$file" || {
    echo "ERROR: falta $file" >&2
    exit 1
  }
done

if grep -RInE \
  --exclude-dir=.git \
  --exclude='*.lock' \
  'PRESAGE_API_KEY[[:space:]]*=' \
  electron src sandbox package.json; then
  echo "ERROR: se encontró una clave embebida en el repositorio." >&2
  exit 1
fi

if grep -RInE \
  --exclude-dir=.git \
  'sdk-lbh|lbh-sdk|HormigasAIS|LbhEncoder|PresageLbhBridge' \
  electron src sandbox package.json; then
  echo "ERROR: se encontró una referencia del laboratorio separado." >&2
  exit 1
fi

if grep -RInE \
  --exclude-dir=.git \
  'YOUR_API_KEY|YOUR_KEY|API_KEY_HERE' \
  electron src sandbox package.json; then
  echo "ERROR: quedó un marcador de clave en código ejecutable." >&2
  exit 1
fi

node --check electron/main.mjs
node --check electron/read-presage-properties.mjs
node --check electron/preload.cjs
node --check src/adapters/real-metrics.mjs

echo "OK: estructura Electron y adaptador SmartSpectra verificados."
echo "Nota: la ejecución real requiere Electron y un sistema compatible con el runtime nativo."
