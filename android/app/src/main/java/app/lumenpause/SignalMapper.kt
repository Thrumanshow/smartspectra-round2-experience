package app.lumenpause

import android.os.SystemClock
import com.presagetech.smartspectra.proto.MetricsProto
import org.json.JSONObject

private const val WINDOW_MICROS = 8_000_000L
private const val BLINK_HOLD_MS = 1_200L

class SignalMapper {
    private data class Sample(val timestamp: Long, val value: Float)

    private val trace = ArrayDeque<Sample>()
    private var lastTraceTimestamp = 0L
    private var rate: MetricsProto.MeasurementWithConfidence? = null

    private var lastBlinkTimestamp = 0L
    private var blinkWasOn = false
    private var blinkCount = 0
    private var lastBlinkAtMs = 0L

    fun reset() {
        trace.clear()
        lastTraceTimestamp = 0L
        rate = null
        lastBlinkTimestamp = 0L
        blinkWasOn = false
        blinkCount = 0
        lastBlinkAtMs = 0L
    }

    private fun finite(value: Float?): Double =
        if (value != null && value.isFinite()) value.toDouble() else 0.0

    fun map(metrics: MetricsProto.Metrics): JSONObject {
        metrics.breathing.rateList
            .filter { it.timestamp > 0L }
            .maxByOrNull { it.timestamp }
            ?.let { rate = it }

        metrics.breathing.upperTraceList
            .filter { it.timestamp > lastTraceTimestamp && it.value.isFinite() }
            .sortedBy { it.timestamp }
            .forEach { sample ->
                trace.addLast(Sample(sample.timestamp, sample.value))
                lastTraceTimestamp = sample.timestamp
            }

        val newest = trace.lastOrNull()?.timestamp
        if (newest != null) {
            while (trace.isNotEmpty() && newest - trace.first().timestamp > WINDOW_MICROS) {
                trace.removeFirst()
            }
        }

        val phase: Float = run {
            val current = trace.lastOrNull()?.value ?: return@run 0.5f
            val low = trace.minOf { it.value }
            val high = trace.maxOf { it.value }
            if (high - low > 1e-6f) ((current - low) / (high - low)).coerceIn(0f, 1f) else 0.5f
        }

        metrics.face.blinkingList
            .filter { it.timestamp > lastBlinkTimestamp }
            .sortedBy { it.timestamp }
            .forEach { sample ->
                if (sample.detected && !blinkWasOn) {
                    blinkCount += 1
                    lastBlinkAtMs = SystemClock.elapsedRealtime()
                }
                blinkWasOn = sample.detected
                lastBlinkTimestamp = sample.timestamp
            }

        val blinking = lastBlinkAtMs != 0L &&
            SystemClock.elapsedRealtime() - lastBlinkAtMs < BLINK_HOLD_MS

        val current = rate
        val stable = current != null && current.stable && finite(current.confidence) > 0.0

        return JSONObject()
            .put("signalStable", stable)
            .put("breathPhase", phase.toDouble())
            .put("blinkDetected", blinking)
            .put("blinkCount", blinkCount)
            .put("breathingRate", finite(current?.value))
            .put("confidence", finite(current?.confidence))
            .put("source", "smartspectra")
    }
}
