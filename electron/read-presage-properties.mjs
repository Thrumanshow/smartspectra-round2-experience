import { chmod, readFile, stat } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

const CONFIG_PATH = join(
  homedir(),
  ".config",
  "smart-spectra-round2",
  "presage.properties"
);

function parseProperties(text) {
  const values = new Map();

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();

    if (!line || line.startsWith("#")) {
      continue;
    }

    const separator = line.indexOf("=");

    if (separator <= 0) {
      continue;
    }

    const key = line.slice(0, separator).trim();
    const value = line.slice(separator + 1).trim();

    values.set(key, value);
  }

  return values;
}

export async function readPresageApiKey() {
  const fileStats = await stat(CONFIG_PATH);

  if ((fileStats.mode & 0o077) !== 0) {
    throw new Error(
      `El archivo de credenciales debe tener permisos privados: ${CONFIG_PATH}`
    );
  }

  const text = await readFile(CONFIG_PATH, "utf8");
  const values = parseProperties(text);
  const apiKey = values.get("PRESAGE_API_KEY");

  if (!apiKey) {
    throw new Error(
      `No existe PRESAGE_API_KEY en ${CONFIG_PATH}`
    );
  }

  return apiKey;
}

export async function protectPresageProperties() {
  await chmod(CONFIG_PATH, 0o600);
}

export function presagePropertiesPath() {
  return CONFIG_PATH;
}
