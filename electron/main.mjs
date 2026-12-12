import { app, BrowserWindow, ipcMain, session } from "electron";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  readPresageApiKey,
  presagePropertiesPath
} from "./read-presage-properties.mjs";

import { createRealMetricsAdapter } from "../src/adapters/real-metrics.mjs";

const require = createRequire(import.meta.url);
const {
  SmartSpectraSDK,
  CameraSelection,
  breathingMetrics,
  faceMetrics,
  decodeMetrics
} = require("@smartspectra/node-sdk");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow = null;
let sdk = null;
let metricsAdapter = null;

function sendStatus(status) {
  if (!mainWindow || mainWindow.isDestroyed()) {
    return;
  }

  mainWindow.webContents.send("lumen:status", status);
}

function sendSignal(signal) {
  if (!mainWindow || mainWindow.isDestroyed()) {
    return;
  }

  mainWindow.webContents.send("lumen:signal", signal);
}

async function startSmartSpectra() {
  if (sdk) {
    throw new Error("SmartSpectra ya está iniciado.");
  }

  const apiKey = await readPresageApiKey();

  const instance = new SmartSpectraSDK({
    apiKey,
    requestedMetrics: [
      ...breathingMetrics,
      ...faceMetrics
    ],
    enableTelemetry: false
  });

  sdk = instance;
  metricsAdapter = createRealMetricsAdapter({
    onSignal: sendSignal
  });

  sdk.on("processingStatus", (status) => {
    sendStatus({
      type: "processing",
      status
    });
  });

  sdk.on("validationStatus", (code, timestampUs, hint) => {
    sendStatus({
      type: "validation",
      code,
      timestampUs,
      hint
    });
  });

  sdk.on("metrics", (buffer) => {
    const metrics = decodeMetrics(buffer);

    if (Buffer.isBuffer(metrics)) {
      sendStatus({
        type: "error",
        message: "SmartSpectra devolvió métricas no decodificables."
      });
      return;
    }

    metricsAdapter.consumeDecodedMetrics(metrics);
  });

  sdk.on("error", (code, message, retryable) => {
    sendStatus({
      type: "error",
      code,
      message,
      retryable
    });
  });

  sdk.useCamera(CameraSelection.default);
  sdk.start();

  sendStatus({
    type: "started",
    telemetry: "disabled",
    credentialsPath: presagePropertiesPath()
  });

  return {
    ok: true,
    mode: "real",
    telemetry: "disabled"
  };
}

async function stopSmartSpectra() {
  if (!sdk) {
    return {
      ok: true,
      alreadyStopped: true
    };
  }

  await sdk.stopAsync();
  await sdk.destroy();

  sdk = null;
  metricsAdapter?.reset();
  metricsAdapter = null;

  sendStatus({
    type: "stopped"
  });

  return {
    ok: true
  };
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 760,
    backgroundColor: "#07111f",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false
    }
  });

  mainWindow.webContents.setWindowOpenHandler(() => ({
    action: "deny"
  }));

  mainWindow.webContents.on("will-navigate", (event) => {
    event.preventDefault();
  });

  mainWindow.loadFile(
    path.join(__dirname, "..", "sandbox", "index.html")
  );

  mainWindow.on("closed", async () => {
    mainWindow = null;

    try {
      await stopSmartSpectra();
    } catch (error) {
      console.error("[lumen] Error al cerrar SmartSpectra:", error);
    }
  });
}

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler(
    (webContents, permission, callback, details) => {
      const requestingUrl =
        details?.requestingUrl ??
        webContents?.getURL() ??
        "";

      const mediaTypes = details?.mediaTypes ?? [];
      const cameraOnly =
        mediaTypes.length === 1 &&
        mediaTypes[0] === "video";

      const localPage = requestingUrl.startsWith("file://");

      callback(
        permission === "media" &&
        cameraOnly &&
        localPage
      );
    }
  );

  ipcMain.handle("lumen:start", startSmartSpectra);
  ipcMain.handle("lumen:stop", stopSmartSpectra);

  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", async () => {
  await stopSmartSpectra();

  if (process.platform !== "darwin") {
    app.quit();
  }
});
