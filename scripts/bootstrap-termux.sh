#!/data/data/com.termux/files/usr/bin/bash
set -Eeuo pipefail

if [[ "${PREFIX:-}" != /data/data/com.termux/files/usr* ]]; then
  echo "Este script está diseñado para Termux." >&2
  echo "PREFIX actual: ${PREFIX:-no definido}" >&2
  exit 1
fi

pkg update -y
pkg install -y git curl unzip zip python nodejs jq

CONFIG_DIR="$HOME/.config/smart-spectra-round2"
umask 077
mkdir -p "$CONFIG_DIR"

printf '\nTermux quedó preparado.\n'
printf 'Directorio de configuración: %s\n' "$CONFIG_DIR"
printf 'Siguiente paso: bash scripts/configure-presage.sh\n'
