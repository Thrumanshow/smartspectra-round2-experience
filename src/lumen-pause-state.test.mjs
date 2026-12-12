import assert from "node:assert/strict";
import { getLumenPauseState } from "./lumen-pause-state.mjs";

const preparing = getLumenPauseState({
  signalStable: false
});

assert.equal(preparing.screen, "preparing");
assert.equal(preparing.motion, "neutral");

const active = getLumenPauseState({
  signalStable: true,
  breathPhase: 0.8,
  blinkDetected: false
});

assert.equal(active.screen, "active");
assert.equal(active.motion, "flow");
assert.equal(active.tempo, 0.9);

const softened = getLumenPauseState({
  signalStable: true,
  breathPhase: 0.4,
  blinkDetected: true
});

assert.equal(softened.screen, "active");
assert.equal(softened.motion, "soften");
assert.equal(softened.contrast, 0.65);

const paused = getLumenPauseState({
  signalStable: true,
  paused: true
});

assert.equal(paused.screen, "paused");
assert.equal(paused.tempo, 0);

const finished = getLumenPauseState({
  signalStable: true,
  elapsedSeconds: 90
});

assert.equal(finished.screen, "finished");
assert.equal(finished.motion, "still");

console.log("OK: Lumen Pause responde a preparación, señal válida, parpadeo, pausa y finalización.");
