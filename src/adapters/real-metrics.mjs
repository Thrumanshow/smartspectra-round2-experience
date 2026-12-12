const clamp = (value, minimum, maximum) =>
  Math.min(Math.max(value, minimum), maximum);

function finiteNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function latest(list) {
  return Array.isArray(list) && list.length > 0
    ? list[list.length - 1]
    : null;
}

export function createRealMetricsAdapter({ onSignal }) {
  if (typeof onSignal !== "function") {
    throw new TypeError("onSignal debe ser una función.");
  }

  const traceHistory = [];

  return {
    consumeDecodedMetrics(metrics) {
      const breathingRate = latest(metrics?.breathing?.rate);
      const chestTrace = latest(metrics?.breathing?.upperTrace);
      const blinking = latest(metrics?.face?.blinking);

      if (chestTrace && Number.isFinite(Number(chestTrace.value))) {
        traceHistory.push(Number(chestTrace.value));

        if (traceHistory.length > 24) {
          traceHistory.shift();
        }
      }

      const currentTrace = chestTrace
        ? Number(chestTrace.value)
        : 0;

      const minimum = traceHistory.length > 0
        ? Math.min(...traceHistory)
        : currentTrace;

      const maximum = traceHistory.length > 0
        ? Math.max(...traceHistory)
        : currentTrace;

      const range = maximum - minimum;
      const breathPhase = range > 0
        ? clamp((currentTrace - minimum) / range, 0, 1)
        : 0.5;

      const confidence = finiteNumber(
        breathingRate?.confidence,
        0
      );

      const stable =
        breathingRate?.stable === true &&
        confidence > 0;

      onSignal({
        signalStable: stable,
        breathPhase,
        blinkDetected: blinking?.detected === true,
        breathingRate: finiteNumber(
          breathingRate?.value,
          0
        ),
        confidence,
        source: "smartspectra"
      });
    },

    reset() {
      traceHistory.length = 0;
    }
  };
}
