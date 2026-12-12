const clamp = (value, minimum, maximum) =>
  Math.min(Math.max(value, minimum), maximum);

export function getLumenPauseState(input = {}) {
  const {
    signalStable = false,
    breathPhase = 0.5,
    blinkDetected = false,
    paused = false,
    stopped = false,
    elapsedSeconds = 0
  } = input;

  if (stopped || elapsedSeconds >= 90) {
    return {
      screen: "finished",
      motion: "still",
      tempo: 0,
      contrast: 0.8
    };
  }

  if (paused) {
    return {
      screen: "paused",
      motion: "still",
      tempo: 0,
      contrast: 0.7
    };
  }

  if (!signalStable) {
    return {
      screen: "preparing",
      motion: "neutral",
      tempo: 0,
      contrast: 0.6
    };
  }

  const safeBreathPhase = clamp(Number(breathPhase) || 0.5, 0, 1);

  return {
    screen: "active",
    motion: blinkDetected ? "soften" : "flow",
    tempo: Number((0.5 + safeBreathPhase * 0.5).toFixed(2)),
    contrast: blinkDetected ? 0.65 : 0.9
  };
}
