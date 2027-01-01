# Privacy & Consent Notice — Lumen Pause (`app.lumenpause`)

This notice applies to the **Lumen Pause** (`app.lumenpause`) submission and documentation for the **Presage SmartSpectra SDK Challenge: Round Two**.

## 1. Purpose & Non-Clinical Scope
Lumen Pause is designed for general screen-break and focus reflection. It does not provide medical diagnosis, clinical monitoring, or treatment.

## 2. Permissions & On-Device Processing
- **Camera (`CAMERA`)**: Used only during consented local sessions (e.g., `ONE_TIME` permission during on-device validation on Android).
- **Notifications (`POST_NOTIFICATIONS`)**: Used solely for local pause reminders or HUD status alerts.
- **Local Network (`ACCESS_LOCAL_NETWORK`)**: Restricted to local development/bridge workflows where applicable.

## 3. Telemetry, Raw Imagery & Secrets
- **Telemetry disabled**: `enableTelemetry = false` in code.
- **Raw image export disabled**: `imageOutputEnabled = false` in code.
- **No embedded credentials**: API keys and runtime configuration are kept outside the repository (e.g., `$HOME/.config/smart-spectra-round2/presage.properties`).

## 4. Consent Gating
Explicit user consent is required prior to session flows (referenced in `sandbox/app.mjs` via `#consent-checkbox`).

## 5. Build Traceability
- **Public debug release (`v0.1.2`, `versionCode=4`)**: `app-debug.apk` (`SHA-256: bcd0b935663adf6d7d20e53fd831d5714689799b90c397878b62cb8304715bfb`).
- **Local submission build (`v0.1.3`, `versionCode=5`)**: `SHA-256: 142e9dc9f2dbd697c01fa28f1c5e3a215aadfa612b1044d329fe97b90a1436ae` (mirrored in `Thrumanshow/android-apk`, tag `v0.1.3-docs`).

## 6. Contact
Maintainer: **Cristhiam Leonardo Hernández Quiñonez** (`@Thrumanshow`) — `clhq@hormigasais.com`.
