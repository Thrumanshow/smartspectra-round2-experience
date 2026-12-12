const clamp = (value, minimum, maximum) =>
  Math.min(Math.max(value, minimum), maximum);

function finiteNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

/**
 * Normaliza una muestra del adaptador SmartSpectra.
 *
 * Este módulo no importa el SDK directamente.
 * La integración concreta de Node/Electron deberá llamar a
 * normalizeSmartSpectraSample() desde el callback real del SDK.
 */
export function normalizeSmartSpectraSample(sample = {}) {
  const breathingRate = finiteNumber(
    sample.breathingRate ?? sample.breathRate,
    0
  );

  const breathingPhase = clamp(
    finiteNumber(sample.breathingPhase ?? sample.breathPhase, 0.5),
    0,
    1
  );

  const confidence = finiteNumber(sample.confidence, 0);
  const stable = sample.stable === true;
  const blinkDetected =
    sample.blinkDetected === true ||
    sample.face?.blinkDetected === true;

  return {
    signalStable: stable && confidence > 0,
    breathPhase: breathingPhase,
    blinkDetected,
    confidence,
    breathingRate,
    source: "smartspectra"
  };
}

export function createSmartSpectraSignalAdapter({ onSignal }) {
  if (typeof onSignal !== "function") {
    throw new TypeError("onSignal debe ser una función.");
  }

  let started = false;

  return {
    start() {
      if (started) {
        throw new Error("El adaptador SmartSpectra ya está iniciado.");
      }

      started = true;

      throw new Error(
        "Falta conectar el callback real del SDK SmartSpectra. " +
        "No se inicia una cámara falsa ni se inventan señales."
      );
    },

    stop() {
      started = false;
    },

    pushSdkSample(sample) {
      if (!started) {
        throw new Error("El adaptador no está iniciado.");
      }

      onSignal(normalizeSmartSpectraSample(sample));
    }
  };
}
