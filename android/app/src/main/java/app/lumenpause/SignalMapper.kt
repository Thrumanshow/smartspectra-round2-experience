package app.lumenpause

import android.os.SystemClock
import com.presagetech.smartspectra.proto.MetricsProto
import org.json.JSONObject

private const val WINDOW_MICROS = 8_000_000L
private const val MIN_TRACE_SAMPLES = 4
private const val MIN_TRACE_SPAN = 1e-3f
private const val BLINK_HOLD_MS = 1_200L
private const val MIN_BLINK_INTERVAL_MS = 250L
private const val TIMESTAMP_RESET_TOLERANCE_MICROS = 2_000_000L

class SignalMapper {
    private data class Sample(val timestamp: Long, val value: Float)

    private val trace = ArrayDeque<Sample>()
    private var lastTraceTimestamp = 0L
    private var rate: MetricsProto.MeasurementWithConfidence? = null

    private var lastBlinkTimestamp = 0L
    private var blinkWasOn = false
    private var blinkCount = 0
    private var lastBlinkAtMs = 0L
    private var lastAcceptedBlinkAtMs = 0L

    fun reset() {
        trace.clear()
        lastTraceTimestamp = 0L
        rate = null
        lastBlinkTimestamp = 0L
        blinkWasOn = false
        blinkCount = 0
        lastBlinkAtMs = 0L
        lastAcceptedBlinkAtMs = 0L
    }

    private fun finite(value: Float?): Double =
        if (value != null && value.isFinite()) value.toDouble() else 0.0

    fun map(metrics: MetricsProto.Metrics): JSONObject {
        val nowMs = SystemClock.elapsedRealtime()

        metrics.breathing.rateList
            .filter { it.timestamp > 0L }
            .maxByOrNull { it.timestamp }
            ?.let { rate = it }

        val validTrace = metrics.breathing.upperTraceList
            .filter { it.timestamp > 0L && it.value.isFinite() }
            .sortedBy { it.timestamp }

        val newestTraceTs = validTrace.lastOrNull()?.timestamp
        if (newestTraceTs != null && lastTraceTimestamp > 0L &&
            newestTraceTs + TIMESTAMP_RESET_TOLERANCE_MICROS < lastTraceTimestamp
        ) {
            trace.clear()
            lastTraceTimestamp = 0L
        }

        validTrace
            .filter { it.timestamp > lastTraceTimestamp }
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
            if (trace.size < MIN_TRACE_SAMPLES) return@run 0.5f
            val current = trace.lastOrNull()?.value ?: return@run 0.5f
            val low = trace.minOf { it.value }
            val high = trace.maxOf { it.value }
            val span = high - low
            if (span.isFinite() && span >= MIN_TRACE_SPAN) {
                ((current - low) / span).coerceIn(0f, 1f)
            } else {
                0.5f
            }
        }

        val validBlinks = metrics.face.blinkingList
            .filter { it.timestamp > 0L }
            .sortedBy { it.timestamp }

        val newestBlinkTs = validBlinks.lastOrNull()?.timestamp
        if (newestBlinkTs != null && lastBlinkTimestamp > 0L &&
            newestBlinkTs + TIMESTAMP_RESET_TOLERANCE_MICROS < lastBlinkTimestamp
        ) {
            blinkWasOn = false
            lastBlinkTimestamp = 0L
        }

        validBlinks
            .filter { it.timestamp > lastBlinkTimestamp }
            .forEach { sample ->
                if (sample.detected && !blinkWasOn) {
                    val elapsedMs = if (lastAcceptedBlinkAtMs == 0L) {
                        Long.MAX_VALUE
                    } else {
                        nowMs - lastAcceptedBlinkAtMs
                    }
                    if (elapsedMs >= MIN_BLINK_INTERVAL_MS) {
                        blinkCount += 1
                        lastBlinkAtMs = nowMs
                        lastAcceptedBlinkAtMs = nowMs
                    }
                }
                blinkWasOn = sample.detected
                lastBlinkTimestamp = sample.timestamp
            }

        val blinking = lastBlinkAtMs != 0L && (nowMs - lastBlinkAtMs) < BLINK_HOLD_MS
        if (!blinking && nowMs - lastBlinkAtMs >= BLINK_HOLD_MS) {
            lastBlinkAtMs = 0L
        }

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
