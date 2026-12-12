# SmartSpectra Round 2 — experiencia limpia

Proyecto nuevo para el reto Presage SmartSpectra Round 2.

## Regla de arquitectura

Este repositorio contiene únicamente la experiencia de usuario basada en SmartSpectra.

- No depende de `sdk-lbh`.
- No contiene el protocolo LBH.
- No contiene laboratorios de serialización.
- No incluye claves ni APKs con claves activas.
- La integración de SmartSpectra debe producir una respuesta visible y útil para la persona.

El repositorio anterior `smart-spectra-hormigas-edge` queda separado como laboratorio técnico de interoperabilidad.

## Producto propuesto

Antes de implementar, completa una sola frase:

> Cuando una persona está concentrada frente a una pantalla y acumula fatiga visual o tensión, la señal de SmartSpectra (respiración y parpadeo) cambia el ritmo y la intensidad visual de Lumen Pause para ayudarle a tomar una pausa breve y recuperar la atención.

La aplicación no debe limitarse a mostrar una métrica. La señal debe modificar una regla, una guía, un objeto, una pausa, un aviso o una decisión dentro de la experiencia.

## Estado actual del repositorio

Este repositorio incluye la máquina de estado de Lumen Pause (`src/lumen-pause-state.mjs`), su prueba unitaria (`src/lumen-pause-state.test.mjs`), la vista de prueba en `sandbox/` (con respaldo simulado explícito y consentimiento visible), la estructura base de `electron/` y los scripts de verificación en `scripts/`. La conexión con señal en vivo de SmartSpectra se integra a través del puente definido y mantiene explícito cuándo la sesión usa simulación o señal conectada.

## Preparación en Termux

```sh
bash scripts/bootstrap-termux.sh
bash scripts/configure-presage.sh
bash scripts/check-secrets.sh
bash scripts/verify-repo.sh
```

La clave se guarda fuera del repositorio en:

```text
$HOME/.config/smart-spectra-round2/presage.properties
```

No pongas una clave en `README.md`, argumentos de shell, `local.properties`, archivos de ejemplo ni commits.

## Separación de responsabilidades

La app debe tener estas capas:

```text
SmartSpectra → señal validada → regla de experiencia → respuesta visible
```

La privacidad y el consentimiento pertenecen al producto. Los detalles técnicos de SmartSpectra pertenecen a la documentación. El protocolo LBH no pertenece a este repositorio.
