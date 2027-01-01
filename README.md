![Lumen Pause Cover Banner](https://media2.dev.to/dynamic/image/width=1000,height=420,fit=cover,gravity=auto,format=auto/https%3A%2F%2Fdev-to-uploads.s3.us-east-2.amazonaws.com%2Fuploads%2Farticles%2Fyct2me7j2m1hqdyvtpzp.jpg)

# Lumen Pause (`app.lumenpause`)

**Presage SmartSpectra SDK Challenge — Round Two Submission**

> *«What if an app could respond to you instead of just displaying your data?»*

[![Landing Page](https://img.shields.io/badge/Live%20Landing-GitHub%20Pages-0f766e?style=flat-square)](https://thrumanshow.github.io/lumen-round2-hud-bridge/)
[![DEV.to Submission](https://img.shields.io/badge/Submission-DEV.to-0A0A0A?style=flat-square)](https://dev.to/thrumanshow/android-apk-1j7c)
[![Challenge](https://img.shields.io/badge/Challenge-Presage%20Round%202-F4C95D?style=flat-square)](https://dev.to/challenges/presage-2026-12-09)
[![Release v0.1.2](https://img.shields.io/badge/APK-v0.1.2%20(Debug)-38696D?style=flat-square)](https://github.com/Thrumanshow/lumen-round2-hud-bridge/releases/tag/v0.1.2)

- **Submission Post:** [DEV.to — Android APK (Presage SmartSpectra Round Two)](https://dev.to/thrumanshow/android-apk-1j7c)
- **Challenge Page:** [Presage SmartSpectra SDK Challenge (`presage-2026-12-09`)](https://dev.to/challenges/presage-2026-12-09)
- **Project Landing Page:** [https://thrumanshow.github.io/lumen-round2-hud-bridge/](https://thrumanshow.github.io/lumen-round2-hud-bridge/)
- **Docs Mirror (`v0.1.3-docs`):** [Thrumanshow/android-apk (`v0.1.3-docs`)](https://github.com/Thrumanshow/android-apk/releases/tag/v0.1.3-docs)

---
## Overview

<p align="center">
  <img src="https://media2.dev.to/dynamic/image/width=800%2Cheight=%2Cfit=scale-down%2Cgravity=auto%2Cformat=auto/https%3A%2F%2Fdev-to-uploads.s3.us-east-2.amazonaws.com%2Fuploads%2Farticles%2Fyydqktyb38u2y6acj9jw.jpg" alt="Lumen Pause application icon" width="220" />
</p>

**Lumen Pause** is a native Android application built with **Kotlin** and the **Presage SmartSpectra SDK**. It transforms consented breathing cadence and blink events into an adaptive **90-second visual micro-break**, adjusting visual pacing and contrast instead of presenting another passive metrics dashboard.

Core design pillars:
- **Breathing:** Observing incoming breathing-related signals.
- **Blink events:** Processing blink-related events through a dedicated signal-mapping layer.
- **Adaptive feedback:** Using deterministic application logic to adjust the visual experience.

---
## How It Works

    Presage SmartSpectra SDK -> Signal Mapping & Validation -> Deterministic State Engine -> Adaptive Visual Pause

| Stage | Responsibility |
| :--- | :--- |
| **Presage SmartSpectra SDK** | Provides consented camera-based sensing signals. |
| **SignalMapper** | Processes incoming measurements and blink events. |
| **Deterministic State Engine** | Determines how the experience should respond. |
| **Android Interface** | Adapts visual pacing and contrast during the pause. |

![Lumen Pause four-stage architecture diagram](https://media2.dev.to/dynamic/image/width=800%2Cheight=%2Cfit=scale-down%2Cgravity=auto%2Cformat=auto/https%3A%2F%2Fdev-to-uploads.s3.us-east-2.amazonaws.com%2Fuploads%2Farticles%2Fsaq7dol3ef3uxtwbe7jx.jpg)

---

## Original Android Interface

![Lumen Pause original Android application interface showing breathing status, blink events, session timer and consent controls](https://media2.dev.to/dynamic/image/width=800%2Cheight=%2Cfit=scale-down%2Cgravity=auto%2Cformat=auto/https%3A%2F%2Fdev-to-uploads.s3.us-east-2.amazonaws.com%2Fuploads%2Farticles%2Fo8914kx8nynxx2ziki4k.jpg)

---
## Built and Tested on Real Android Hardware

- **Device:** Samsung Galaxy A16 (`SM-A165M`)
- **OS:** Android 17
- **Application:** Native Kotlin
- **Build & validation workflow:** Termux + ADB
- **SDK:** Presage SmartSpectra

During a reported **90-second** development validation session:

| Validation metric | Observation |
| :--- | :--- |
| Continuous SDK samples | `900` |
| Reported signal confidence | `88.80` |
| Blink detection | Edge detection |
| Sample processing | Rolling-window behavior |

*These are development observations, not clinical measurements or guarantees across devices.

<!-- LUMEN_90S_DETAILS -->
<details>
<summary>90s telemetry reconciliation &amp; SDK scope (click to expand)</summary>

- **90s run (`evidence/run_20270101_90s_estable.md`):** `523` samples, rate `22.4`, confidence `84.34`, `estable: si`, `22 ciclos/min`, `3` blinks, `Tempo: 0` (reconciles the earlier `900` / `88.80` note above).
- **Isolation:** Test flavor `app.lumenpause.pruebas` (`[2cb08b4e]`); production `app.lumenpause` (`0.1.3`, `versionCode=5`) untouched.
- **Scope:** Standalone Presage SmartSpectra challenge APK only; LBH/EBH stays strictly separate outside this repo.

</details>
*

### Runtime Resilience
Lumen Pause monitors camera frame stability and surfaces a performance advisory when background load affects capture performance (e.g., *«Camera running slow. Close other apps.»*), rather than silently allowing degraded capture.

---
## Release & Build Traceability

The public release and the subsequent local submission build are **separate artifacts** and their checksums are not interchangeable.

| Field | Public Release (`v0.1.2`) | Local Submission Build (`v0.1.3`) |
| :--- | :--- | :--- |
| **Version / Code** | `0.1.2` (`versionCode=4`) | `0.1.3` (`versionCode=5`) |
| **Build Profile** | Debug APK · `LOCK_HUD_V12_SAFE_BOTTOM` | `targetSdk=36`, `minSdk=28` |
| **Build Record** | GitHub Release · commit `621b029` | `2026-12-27 23:46:01 CST` (Termux + ADB) |
| **APK Artifact** | `app-debug.apk` (97.8 MB) | Built locally; not committed as a Git binary |
| **SHA-256** | `bcd0b935663adf6d7d20e53fd831d5714689799b90c397878b62cb8304715bfb` | `142e9dc9f2dbd697c01fa28f1c5e3a215aadfa612b1044d329fe97b90a1436ae` |
| **Verification** | `SHA256SUMS_v0.1.2.txt` (`560b8c5ddd3ad99cc896b68b2ab786917be5ed4245d787f30b8ddf94bb4c6dff`) | [android-apk · `v0.1.3-docs`](https://github.com/Thrumanshow/android-apk/releases/tag/v0.1.3-docs) |

    # Verify the downloaded v0.1.2 APK
    sha256sum app-debug.apk
    # Expected: bcd0b935663adf6d7d20e53fd831d5714689799b90c397878b62cb8304715bfb

---
## Consent, Privacy & Scope

- **Front-camera consent:** Explicit consent gate before sensing begins (`sandbox/app.mjs` / `#consent-checkbox`).
- **Telemetry & image output:** `enableTelemetry = false` and `imageOutputEnabled = false` in the documented configuration.
- **No embedded API keys:** Runtime credentials stay outside the repository at `$HOME/.config/smart-spectra-round2/presage.properties`, with local credential deletion controls.
- **Biometric files:** Designed not to persist raw biometric imagery or measurements to disk.
- **Permissions:** `CAMERA` (`ONE_TIME` granted during testing), `POST_NOTIFICATIONS`, and `ACCESS_LOCAL_NETWORK`.
- **Documentation:** See [`docs/PRIVACY.md`](docs/PRIVACY.md), [`docs/demo-script.md`](docs/demo-script.md), and [`docs/product-brief.md`](docs/product-brief.md).

> **Scope statement:** Lumen Pause is designed for general screen-break and focus-wellbeing support. It is not a medical device and does not diagnose, prevent, or treat health conditions.

---

## What's Next

- Further validation across Android hardware conditions.
- Preparing `WebChromeClient.onPermissionRequest` in `MainActivity.kt` and camera permission reporting inside the developer diagnostics panel (`cameraPermissionState()`).
- Refining adaptive visual feedback and expanding automated testing and release verification.

---

Built by **Cristhiam Leonardo Hernández Quiñonez** ([`@Thrumanshow`](https://github.com/Thrumanshow)) · [DEV.to Submission](https://dev.to/thrumanshow/android-apk-1j7c)
