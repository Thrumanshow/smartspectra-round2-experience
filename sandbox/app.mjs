import { getLumenPauseState } from "./../src/lumen-pause-state.mjs";

const ui = {
  consent: document.querySelector("#consent-checkbox"),
  start: document.querySelector("#start-button"),
  pause: document.querySelector("#pause-button"),
  stop: document.querySelector("#stop-button"),
  modeBadge: document.querySelector("#mode-badge"),
  dot: document.querySelector("#status-dot"),
  status: document.querySelector("#status-label"),
  scene: document.querySelector("#visual-scene"),
  message: document.querySelector("#scene-message"),
  breath: document.querySelector("#breath-value"),
  blink: document.querySelector("#blink-value"),
  elapsed: document.querySelector("#elapsed-value"),
  state: document.querySelector("#state-value"),
  motion: document.querySelector("#motion-value"),
  tempo: document.querySelector("#tempo-value"),
  contrast: document.querySelector("#contrast-value")
};

const labels = {
  preparing: "preparando",
  active: "activo",
  paused: "pausado",
  finished: "finalizado",
  neutral: "neutral",
  flow: "flujo suave",
  soften: "intensidad reducida",
  still: "quieto"
};

const bridge = typeof window !== "undefined" ? window.lumenPauseBridge : undefined;
const hasRealBridge = Boolean(
  bridge &&
  typeof bridge.start === "function" &&
  typeof bridge.stop === "function" &&
  typeof bridge.onSignal === "function" &&
  typeof bridge.onStatus === "function"
);

const simulation = {
  running: false,
  paused: false,
  stopped: false,
  startedAt: 0,
  elapsedSeconds: 0,
  breathPhase: 0.5,
  blinkDetected: false,
  signalStable: false,
  breathingRate: 0,
  lastBreathingRate: 0,
  usingBridge: false,
  bridgeError: ""
};

function renderModeBadge() {
  const consentLabel = document.querySelector("#consent-text");

  if (simulation.usingBridge) {
    if (ui.modeBadge) {
      ui.modeBadge.textContent = `Modo: ${bridge.mode ?? "real"}`;
    }
    if (consentLabel) {
      consentLabel.textContent = "Entiendo que esta sesión usa el puente de señal conectado y acepto iniciar la pausa.";
    }
  } else if (hasRealBridge) {
    if (ui.modeBadge) {
      ui.modeBadge.textContent = bridge.mode === "real" ? "Modo: real · listo" : "Modo: puente listo";
    }
    if (consentLabel) {
      consentLabel.textContent = bridge.fallback === false ? "Entiendo que la app usará la cámara frontal de este dispositivo para medir mi respiración y mi parpadeo con SmartSpectra, y acepto iniciar la pausa." : "Entiendo que el puente está disponible y que si no hay señal activa se usará respaldo simulado; acepto iniciar.";
    }
  } else {
    if (ui.modeBadge) {
      ui.modeBadge.textContent = "Modo: simulado";
    }
    if (consentLabel) {
      consentLabel.textContent = "Entiendo que esta demostración usa una señal simulada y acepto iniciar la pausa.";
    }
  }
}

function render() {
  const state = getLumenPauseState(simulation);

  renderModeBadge();
  ui.state.textContent = labels[state.screen] ?? state.screen;
  ui.motion.textContent = labels[state.motion] ?? state.motion;
  ui.tempo.textContent = state.tempo;
  ui.contrast.textContent = state.contrast;
  ui.elapsed.textContent = `${Math.floor(simulation.elapsedSeconds)} s`;
  const rawNode = document.querySelector("#sdk-raw-value");
  if (rawNode) {
    rawNode.textContent = simulation.signalCount ? "muestras " + simulation.signalCount + " · tasa " + Number(simulation.rawRate || 0).toFixed(1) + " · confianza " + Number(simulation.rawConfidence || 0).toFixed(2) + " · estable " + (simulation.rawStable ? "si" : "no") + " · parpadeos " + (simulation.blinkTotal ?? 0) + " · aviso: " + (simulation.bridgeError || "ninguno") : "sin datos del SDK";
  }

  ui.scene.className = `visual-scene state-${state.screen}`;

  if (state.motion === "soften") {
    ui.scene.classList.add("state-soften");
  }

  if (state.screen === "preparing") {
    ui.status.textContent = "Preparando señal";
    ui.message.textContent = simulation.bridgeError
      || "Mira la cámara y espera una señal estable.";
    ui.dot.className = "status-dot";
    ui.breath.textContent = "--";
  } else if (state.screen === "active") {
    ui.status.textContent = "Pausa activa";
    ui.message.textContent = state.motion === "soften"
      ? "La escena baja su intensidad mientras descansas la mirada."
      : "Sigue el movimiento suave de la escena con tu respiración.";
    ui.dot.className = "status-dot active";
    ui.breath.textContent = simulation.usingBridge && simulation.breathingRate > 0 ? `${Math.round(simulation.breathingRate)} ciclos/min` : (hasRealBridge ? "--" : `${Math.round(6 + simulation.breathPhase * 4)} ciclos/min`);
  } else if (state.screen === "paused") {
    ui.status.textContent = "Pausa detenida";
    ui.message.textContent = "Puedes continuar o detener la experiencia.";
    ui.dot.className = "status-dot paused";
    ui.breath.textContent = simulation.lastBreathingRate > 0 ? `${Math.round(simulation.lastBreathingRate)} ciclos/min` : "--";
  } else {
    ui.status.textContent = "Pausa finalizada";
    ui.message.textContent = simulation.fatalError || "La pausa terminó. Tú decides cuándo volver.";
    ui.dot.className = "status-dot finished";
    ui.breath.textContent = simulation.lastBreathingRate > 0 ? `${Math.round(simulation.lastBreathingRate)} ciclos/min` : "--";
  }

  const blinkTotal = Number(simulation.blinkTotal || 0);
  ui.blink.textContent = simulation.blinkDetected ? (blinkTotal > 0 ? `detectado (${blinkTotal})` : "detectado") : (blinkTotal > 0 ? `${blinkTotal} eventos` : "sin evento");

  ui.start.disabled = !ui.consent.checked || simulation.running;
  ui.pause.disabled = !simulation.running || simulation.stopped;
  ui.stop.disabled = !simulation.running || simulation.stopped;
  ui.pause.textContent = simulation.paused ? "Continuar" : "Pausar";
}

function resetSimulationState() {
  simulation.awaitingStart = hasRealBridge;
  simulation.signalCount = 0;
  simulation.fatalError = "";
  simulation.running = true;
  simulation.paused = false;
  simulation.stopped = false;
  simulation.startedAt = performance.now();
  simulation.elapsedSeconds = 0;
  simulation.breathPhase = 0.5;
  simulation.blinkDetected = false;
  simulation.signalStable = false;
  simulation.breathingRate = 0;
  simulation.bridgeError = "";
}

function applySignalPayload(signal = {}) {
  if (signal && typeof signal === "object") {
    simulation.signalCount = (simulation.signalCount || 0) + 1;
    simulation.rawRate = signal.breathingRate;
    simulation.rawConfidence = signal.confidence;
    simulation.rawStable = signal.signalStable;
    simulation.blinkTotal = signal.blinkCount;
  }
  if (!signal || typeof signal !== "object" || !simulation.running || simulation.stopped) {
    return;
  }

  if (typeof signal.signalStable === "boolean") {
    simulation.signalStable = signal.signalStable;
  } else if (typeof signal.stable === "boolean") {
    simulation.signalStable = signal.stable;
  }

  if (typeof signal.breathPhase === "number" && Number.isFinite(signal.breathPhase)) {
    simulation.breathPhase = Math.max(0, Math.min(1, signal.breathPhase));
  }

  if (typeof signal.blinkDetected === "boolean") {
    simulation.blinkDetected = signal.blinkDetected;
  } else if (typeof signal.blink === "boolean") {
    simulation.blinkDetected = signal.blink;
  }

  if (typeof signal.breathingRate === "number" && Number.isFinite(signal.breathingRate) && signal.breathingRate >= 0) {
    simulation.breathingRate = signal.breathingRate;
      if (signal.breathingRate > 0) simulation.lastBreathingRate = signal.breathingRate;
  }

  if (typeof signal.elapsedSeconds === "number" && Number.isFinite(signal.elapsedSeconds)) {
    simulation.elapsedSeconds = Math.max(0, signal.elapsedSeconds);
  }

  render();
}

function applyStatusPayload(status = {}) {
  if (!status || typeof status !== "object") {
    return;
  }

  if (typeof status.signalStable === "boolean") {
    simulation.signalStable = status.signalStable;
  }

  if (status.type === "started") {
    if (simulation.awaitingStart) {
      simulation.awaitingStart = false;
      simulation.startedAt = performance.now();
      simulation.elapsedSeconds = 0;
    }
    simulation.running = true;
    simulation.stopped = false;
    simulation.usingBridge = true;
    simulation.bridgeError = "";
  } else if (status.type === "processing") {
    simulation.running = true;
    simulation.stopped = false;
  } else if (status.type === "validation") {
    if (typeof status.hint === "string") {
      simulation.bridgeError = status.hint.trim();
    }
  } else if (status.type === "stopped" && (simulation.paused || simulation.pausedBridge)) {
    simulation.usingBridge = false;
  } else if (status.type === "stopped") {
    simulation.stopped = true;
    simulation.running = false;
    simulation.usingBridge = false;
  } else if (status.type === "error") {
    simulation.fatalError = typeof status.message === "string" ? status.message : "Error en SmartSpectra.";
    simulation.bridgeError = typeof status.message === "string" && status.message ? status.message : "Error en SmartSpectra.";
  }

  if (status.phase === "preparing") {
    simulation.running = true;
    simulation.stopped = false;
    simulation.signalStable = false;
  } else if (status.phase === "active") {
    simulation.running = true;
    simulation.stopped = false;
    simulation.signalStable = true;
  } else if (status.phase === "finished" || status.phase === "stopped") {
    simulation.stopped = true;
    simulation.running = false;
  }

  if (typeof status.error === "string" && status.error.length > 0) {
    simulation.bridgeError = status.error;
  } else if (typeof status.message === "string" && status.message.length > 0 && status.type !== "error") {
    simulation.bridgeError = status.message;
  }

  render();
}

let unbindSignal = null;
let unbindStatus = null;

function bindBridgeListeners() {
  if (!hasRealBridge) {
    return;
  }

  if (typeof unbindSignal === "function") {
    unbindSignal();
    unbindSignal = null;
  }

  if (typeof unbindStatus === "function") {
    unbindStatus();
    unbindStatus = null;
  }

  unbindSignal = bridge.onSignal(applySignalPayload);
  unbindStatus = bridge.onStatus(applyStatusPayload);
}

async function handleStart() {
  if (!ui.consent.checked || simulation.running) {
    return;
  }

  resetSimulationState();

  if (hasRealBridge) {
    bindBridgeListeners();
    try {
      await bridge.start();
      simulation.usingBridge = true;
    } catch (err) {
      simulation.usingBridge = false;
      simulation.bridgeError = err instanceof Error && err.message
        ? err.message
        : "No se pudo iniciar el puente nativo; usando simulación local.";
      if (bridge.fallback === false) {
        simulation.running = false;
        simulation.stopped = true;
        simulation.fatalError = simulation.bridgeError;
      }
    }
  } else {
    simulation.usingBridge = false;
  }

  render();
}

  async function handleStop() {
    const stopBridge = hasRealBridge && simulation.usingBridge && !simulation.pausedBridge;
    simulation.stopped = true;
    simulation.paused = false;
    simulation.pausedBridge = false;
    simulation.running = false;
    render();
    if (stopBridge) {
      try { await bridge.stop(); } catch (e) {
        simulation.bridgeError = (e && e.message) || "Error al detener la sesión.";
      }
    }
    simulation.usingBridge = false;
    render();
  }

function tick() {
  if (!simulation.running || simulation.stopped || simulation.paused || simulation.awaitingStart) {
    return;
  }

  simulation.elapsedSeconds =
    (performance.now() - simulation.startedAt) / 1000;

  if (!simulation.usingBridge && !hasRealBridge) {
    simulation.signalStable = simulation.elapsedSeconds >= 2;
    const elapsed = simulation.elapsedSeconds;
    simulation.breathPhase = (Math.sin(elapsed * 1.8) + 1) / 2;
    simulation.blinkDetected = Math.floor(elapsed) % 8 === 5;
  }

  if (simulation.elapsedSeconds >= 90) {
    if (hasRealBridge && simulation.usingBridge) {
      bridge.stop().catch(() => {});
    }
    simulation.stopped = true;
    simulation.running = false;
  }

  render();
}

ui.consent.addEventListener("change", render);
ui.start.addEventListener("click", handleStart);

  ui.pause.addEventListener("click", async () => {
    if (!simulation.running || simulation.stopped) return;
    if (!simulation.paused) {
      simulation.paused = true;
      simulation.signalStable = false;
      render();
      if (hasRealBridge && simulation.usingBridge) {
        try { await bridge.stop(); simulation.pausedBridge = true; } catch (e) {
          simulation.bridgeError = (e && e.message) || "No se pudo liberar la cámara.";
        }
        render();
      }
      return;
    }
    simulation.paused = false;
    simulation.startedAt = performance.now() - simulation.elapsedSeconds * 1000;
    if (hasRealBridge && simulation.pausedBridge) {
      simulation.pausedBridge = false;
      bindBridgeListeners();
      try { await bridge.start(); simulation.usingBridge = true; simulation.bridgeError = ""; } catch (e) {
        simulation.usingBridge = false;
        simulation.bridgeError = (e && e.message) || "No se pudo reanudar la cámara.";
      }
    }
    render();
  });

ui.stop.addEventListener("click", handleStop);

if (hasRealBridge) {
  bindBridgeListeners();
}

const forgetKeyButton = document.querySelector("#forget-key-button");
if (forgetKeyButton && hasRealBridge && typeof bridge.forgetKey === "function") {
  forgetKeyButton.style.display = "";
  forgetKeyButton.addEventListener("click", async () => {
    try {
      await bridge.forgetKey();
      simulation.bridgeError = "Clave de Presage borrada de este dispositivo.";
      simulation.fatalError = simulation.bridgeError;
    } catch (err) {
      simulation.bridgeError = "No se pudo borrar la clave.";
    }
    render();
  });
}

setInterval(tick, 250);
render();
