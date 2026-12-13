package app.lumenpause

import com.presagetech.smartspectra.proto.MetricsProto
import org.json.JSONObject

private const val WINDOW_MICROS = 8_000_000L

/** Convierte las métricas del SDK en la señal que entiende la interfaz web. */
class SignalMapper {
    private data class Sample(val timestamp: Long, val value: Float)

    private val trace = ArrayDeque<Sample>()
    private var lastTraceTimestamp = 0L
    private var rate: MetricsProto.MeasurementWithConfidence? = null

    fun reset() {
        trace.clear()
        lastTraceTimestamp = 0L
        rate = null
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

        val blinking = metrics.face.blinkingList
            .filter { it.timestamp > 0L }
            .maxByOrNull { it.timestamp }
            ?.detected == true

        val current = rate
        val stable = current != null && current.stable && finite(current.confidence) > 0.0

        return JSONObject()
            .put("signalStable", stable)
            .put("breathPhase", phase.toDouble())
            .put("blinkDetected", blinking)
            .put("breathingRate", finite(current?.value))
            .put("confidence", finite(current?.confidence))
            .put("source", "smartspectra")
    }
}
