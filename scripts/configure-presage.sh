#!/data/data/com.termux/files/usr/bin/bash
set -Eeuo pipefail

CONFIG_DIR="$HOME/.config/smart-spectra-round2"
CONFIG_FILE="$CONFIG_DIR/presage.properties"

umask 077
mkdir -p "$CONFIG_DIR"

read -r -s -p 'Presage development key: ' PRESAGE_KEY
echo
if [[ -z "$PRESAGE_KEY" ]]; then
  echo "No se guardó ninguna clave vacía." >&2
  exit 1
fi

printf 'PRESAGE_API_KEY=%s\n' "$PRESAGE_KEY" > "$CONFIG_FILE"
unset PRESAGE_KEY
chmod 600 "$CONFIG_FILE"

echo "Clave guardada fuera del repositorio: $CONFIG_FILE"
echo "No la copies a Git, README, argumentos de shell ni archivos de ejemplo."
