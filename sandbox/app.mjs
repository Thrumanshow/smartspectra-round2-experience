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

const simulation = {
  running: false,
  paused: false,
  stopped: false,
  startedAt: 0,
  elapsedSeconds: 0,
  breathPhase: 0.5,
  blinkDetected: false,
  signalStable: false
};

function render() {
  const state = getLumenPauseState(simulation);

  ui.state.textContent = labels[state.screen] ?? state.screen;
  ui.motion.textContent = labels[state.motion] ?? state.motion;
  ui.tempo.textContent = state.tempo;
  ui.contrast.textContent = state.contrast;
  ui.elapsed.textContent = `${Math.floor(simulation.elapsedSeconds)} s`;

  ui.scene.className = `visual-scene state-${state.screen}`;

  if (state.motion === "soften") {
    ui.scene.classList.add("state-soften");
  }

  if (state.screen === "preparing") {
    ui.status.textContent = "Preparando señal";
    ui.message.textContent = "Mira la cámara y espera una señal estable.";
    ui.dot.className = "status-dot";
    ui.breath.textContent = "--";
  } else if (state.screen === "active") {
    ui.status.textContent = "Pausa activa";
    ui.message.textContent = state.motion === "soften"
      ? "La escena baja su intensidad mientras descansas la mirada."
      : "Sigue el movimiento suave de la escena con tu respiración.";
    ui.dot.className = "status-dot active";
    ui.breath.textContent = `${Math.round(6 + simulation.breathPhase * 4)} ciclos/min`;
  } else if (state.screen === "paused") {
    ui.status.textContent = "Pausa detenida";
    ui.message.textContent = "Puedes continuar o detener la experiencia.";
    ui.dot.className = "status-dot paused";
    ui.breath.textContent = "--";
  } else {
    ui.status.textContent = "Pausa finalizada";
    ui.message.textContent = "La pausa terminó. Tú decides cuándo volver.";
    ui.dot.className = "status-dot finished";
    ui.breath.textContent = "--";
  }

  ui.blink.textContent = simulation.blinkDetected
    ? "detectado"
    : "sin evento";

  ui.start.disabled = !ui.consent.checked || simulation.running;
  ui.pause.disabled = !simulation.running || simulation.stopped;
  ui.stop.disabled = !simulation.running || simulation.stopped;
  ui.pause.textContent = simulation.paused ? "Continuar" : "Pausar";
}

function resetSimulation() {
  simulation.running = true;
  simulation.paused = false;
  simulation.stopped = false;
  simulation.startedAt = performance.now();
  simulation.elapsedSeconds = 0;
  simulation.breathPhase = 0.5;
  simulation.blinkDetected = false;
  simulation.signalStable = false;
  render();
}

function tick() {
  if (!simulation.running || simulation.stopped || simulation.paused) {
    return;
  }

  simulation.elapsedSeconds =
    (performance.now() - simulation.startedAt) / 1000;

  simulation.signalStable = simulation.elapsedSeconds >= 2;

  const elapsed = simulation.elapsedSeconds;
  simulation.breathPhase = (Math.sin(elapsed * 1.8) + 1) / 2;
  simulation.blinkDetected = Math.floor(elapsed) % 8 === 5;

  if (simulation.elapsedSeconds >= 90) {
    simulation.stopped = true;
  }

  render();
}

ui.consent.addEventListener("change", render);
ui.start.addEventListener("click", resetSimulation);

ui.pause.addEventListener("click", () => {
  simulation.paused = !simulation.paused;

  if (!simulation.paused) {
    simulation.startedAt =
      performance.now() - simulation.elapsedSeconds * 1000;
  }

  render();
});

ui.stop.addEventListener("click", () => {
  simulation.stopped = true;
  simulation.running = false;
  render();
});

setInterval(tick, 250);
render();
