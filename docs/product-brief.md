# SmartSpectra Round 2 — Product Brief

## Nombre provisional

Lumen Pause

## Declaración central de la experiencia

Cuando una persona lleva varios minutos concentrada frente a una pantalla y necesita recuperar su atención, la respiración y el parpadeo detectados en vivo por SmartSpectra cambian el ritmo y la intensidad de una pausa visual breve para ayudarle a descansar sin abandonar completamente la tarea.

## Dirección elegida

- **Categoría principal:** Best Accessibility or Wellbeing Use.
- **Tipo de experiencia:** pausa de bienestar interactiva.
- **Señales iniciales:** ritmo respiratorio y parpadeo.
- **Respuesta visible:** una escena visual minimalista adapta su movimiento, ritmo y contraste según las señales válidas.
- **Resultado esperado:** la persona completa una pausa breve y decide cuándo regresar a su tarea.

La experiencia usa una sola dirección de producto. No es un monitor de signos vitales y no muestra métricas médicas como objetivo principal.

## Flujo de usuario

1. La persona abre la aplicación y lee un consentimiento breve.
2. La aplicación muestra una cuenta regresiva de preparación.
3. La persona mira la cámara mientras la aplicación verifica que la señal sea utilizable.
4. La pausa comienza solo cuando existe una señal válida.
5. La escena se adapta a la respiración y al parpadeo en tiempo real.
6. La persona puede pausar, detener o salir en cualquier momento.
7. Al finalizar, la aplicación muestra una confirmación simple, sin diagnóstico ni puntuación médica.

## Respuesta ante ruido y calibración

- Si la señal todavía no está lista, la interfaz muestra “Preparando señal”.
- Si la señal se vuelve inestable, la escena pasa a un estado neutral.
- La aplicación nunca inventa valores ni mantiene una lectura vieja como si fuera actual.
- La pausa no se completa automáticamente mientras la señal sea inválida.
- La persona puede pausar, detener o salir en cualquier momento.
- El sistema no presenta la experiencia como tratamiento, diagnóstico ni decisión médica.

## Privacidad y manejo de datos

- La cámara se activa solamente después del consentimiento y del permiso del sistema.
- La aplicación explica qué señales utiliza y para qué cambia la experiencia.
- La aplicación no guarda video de la cámara.
- Las señales usadas para controlar la escena se mantienen en memoria durante la sesión.
- No se crea un perfil fisiológico de la persona.
- La documentación indicará claramente la telemetría del SDK y la configuración elegida para ella.
- La persona puede detener el procesamiento de cámara en cualquier momento.

## Criterios de aceptación

1. La aplicación tiene una sola experiencia entendible en una frase.
2. La respiración o el parpadeo cambian algo visible en pantalla.
3. El video demuestra la señal y su consecuencia, no solo una métrica.
4. La interfaz diferencia preparación, señal válida, señal inestable, pausa y finalización.
5. El consentimiento está escrito para usuarios y no usa detalles internos del protocolo.
6. El proyecto contiene únicamente la experiencia de SmartSpectra y sus pruebas.
7. Una prueba automatizada cubre la transformación de una señal válida en un estado visual.
8. El video muestra el resultado dentro de los primeros segundos de la demostración.

## Frase para la futura publicación en DEV

Lumen Pause turns live breathing and blink signals into a short adaptive visual break for people who need to recover attention after focused screen work.
