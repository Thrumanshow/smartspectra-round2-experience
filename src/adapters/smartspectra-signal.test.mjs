import assert from "node:assert/strict";
import {
  normalizeSmartSpectraSample,
  createSmartSpectraSignalAdapter
} from "./smartspectra-signal.mjs";

const normalized = normalizeSmartSpectraSample({
  stable: true,
  confidence: 0.91,
  breathingRate: 8.4,
  breathingPhase: 0.8,
  blinkDetected: true
});

assert.equal(normalized.signalStable, true);
assert.equal(normalized.breathingRate, 8.4);
assert.equal(normalized.breathPhase, 0.8);
assert.equal(normalized.blinkDetected, true);
assert.equal(normalized.source, "smartspectra");

const unstable = normalizeSmartSpectraSample({
  stable: false,
  confidence: 0.9,
  breathingPhase: 2
});

assert.equal(unstable.signalStable, false);
assert.equal(unstable.breathPhase, 1);

let received = null;

const adapter = createSmartSpectraSignalAdapter({
  onSignal(signal) {
    received = signal;
  }
});

assert.equal(received, null);

assert.throws(
  () => adapter.start(),
  /Falta conectar el callback real/
);

adapter.stop();

console.log("OK: contrato del adaptador SmartSpectra verificado.");
