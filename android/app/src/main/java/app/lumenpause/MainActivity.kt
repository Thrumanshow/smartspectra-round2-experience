package app.lumenpause

import android.Manifest
import android.annotation.SuppressLint
import android.app.AlertDialog
import android.content.Context
import android.os.Bundle
import android.text.InputType
import android.util.Log
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.EditText
import android.widget.FrameLayout
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.lifecycle.lifecycleScope
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import com.presagetech.smartspectra.CameraSelection
import com.presagetech.smartspectra.ProcessingStatus
import com.presagetech.smartspectra.SmartSpectraError
import com.presagetech.smartspectra.SmartSpectraException
import com.presagetech.smartspectra.proto.MetricTypesProto.MetricType
import com.presagetech.smartspectra.SmartSpectraConfig
import com.presagetech.smartspectra.SmartSpectraSdk
import com.presagetech.smartspectra.ValidationCode
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.io.ByteArrayInputStream

private const val HOST = "appassets.androidplatform.net"
private const val ORIGIN = "https://$HOST"
private const val PREFS = "lumen_pause"
private const val PREF_KEY = "presage_key"

// Los módulos .mjs necesitan tipo MIME de JavaScript para cargarse como módulos.
private class ModuleAwareAssets(context: Context) : WebViewAssetLoader.PathHandler {
    private val inner = WebViewAssetLoader.AssetsPathHandler(context)

    override fun handle(path: String): WebResourceResponse? {
        val response = inner.handle(path) ?: return null
        if (path.endsWith(".mjs")) {
            response.mimeType = "text/javascript"
        }
        return response
    }
}

private fun blockedResponse() = WebResourceResponse(
    "text/plain", "utf-8", 403, "Blocked", emptyMap(), ByteArrayInputStream(ByteArray(0))
)

private fun hintFor(code: ValidationCode): String = when (code) {
    ValidationCode.OK -> ""
    ValidationCode.NO_FACE_FOUND -> "No veo tu rostro. Mira la cámara."
    ValidationCode.MULTIPLE_FACES_FOUND -> "Hay más de un rostro en la imagen."
    ValidationCode.FACE_NOT_CENTERED -> "Centra tu rostro en la imagen."
    ValidationCode.FACE_SIZE_OUT_OF_RANGE -> "Ajusta la distancia a la cámara."
    ValidationCode.TOO_DARK -> "Hay poca luz. Busca un lugar más iluminado."
    ValidationCode.TOO_BRIGHT -> "Hay demasiada luz. Evita la luz directa."
    ValidationCode.CHEST_NOT_VISIBLE -> "Muestra tus hombros y tu pecho en la imagen."
    ValidationCode.CAMERA_TUNING -> "Ajustando la cámara..."
    ValidationCode.FRAME_RATE_TOO_LOW -> "La cámara va lenta. Cierra otras apps."
    ValidationCode.EXCESSIVE_MOTION -> "Quédate quieto un momento."
    ValidationCode.FACE_TOO_CLOSE -> "Aléjate un poco de la cámara."
    ValidationCode.FACE_TOO_FAR -> "Acércate un poco a la cámara."
    ValidationCode.FACE_TOO_HIGH, ValidationCode.FACE_TOO_LOW -> "Centra tu rostro verticalmente."
    ValidationCode.FACE_NOT_FORWARD -> "Mira de frente a la cámara."
}

private fun friendlyError(error: SmartSpectraError): String = when (error.code) {
    SmartSpectraError.Code.AUTHENTICATION_FAILED ->
        "La clave de Presage no fue aceptada. Usa Olvidar mi clave de Presage y pega una clave valida."
    SmartSpectraError.Code.CREDIT_EXHAUSTED ->
        "Se agotaron los creditos de tu cuenta de Presage."
    SmartSpectraError.Code.NETWORK_ERROR ->
        "No hay conexion con Presage. Revisa tu internet o prueba un DNS privado."
    SmartSpectraError.Code.SERVER_ERROR ->
        "El servidor de Presage no respondio. Intenta de nuevo en un momento."
    SmartSpectraError.Code.INPUT_UNAVAILABLE ->
        "La camara frontal no esta disponible. Cierra otras apps que la usen."
    SmartSpectraError.Code.PROCESSING_FAILED ->
        "SmartSpectra no pudo procesar la imagen. Apoya el telefono y mejora la luz."
    else -> "Error de SmartSpectra (${error.code})."
}

class MainActivity : ComponentActivity() {
    private val sdk by lazy { SmartSpectraSdk.shared }
    private val mapper = SignalMapper()
    private lateinit var webView: WebView
    private lateinit var preview: PreviewView
    private var sessionActive = false

    private val prefs by lazy { getSharedPreferences(PREFS, Context.MODE_PRIVATE) }

    private val cameraPermission = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        runOnUiThread {
            if (granted) {
                startSdk()
            } else {
                emitFailure("Permiso de cámara denegado. La cámara no se activó.")
            }
        }
    }

    private val notifPermission = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        runOnUiThread {
            if (!granted) emitStatus("validation", hint = "Notificaciones desactivadas: no avisaremos de la proxima pausa.")
        }
    }

    inner class NativeApi {
        @JavascriptInterface
        fun start(): String {
            runOnUiThread { beginSession() }
            return reply()
        }

        @JavascriptInterface
        fun stop(): String {
            runOnUiThread { finishSession(null) }
            return reply()
        }

        @JavascriptInterface
        fun forgetKey(): String {
            runOnUiThread {
                prefs.edit().remove(PREF_KEY).apply()
                finishSession(null)
            }
            return reply()
        }
    }

    private fun reply(): String = JSONObject().put("ok", true).put("mode", "real").toString()

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        NotificationsHelper.ensureChannel(this)
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != android.content.pm.PackageManager.PERMISSION_GRANTED
        ) {
            notifPermission.launch(Manifest.permission.POST_NOTIFICATIONS)
        }

        val loader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", ModuleAwareAssets(this))
            .build()

        webView = WebView(this).apply {
            setBackgroundColor(0xFF07111F.toInt())
            settings.javaScriptEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(
                    view: WebView,
                    request: WebResourceRequest
                ): WebResourceResponse? {
                    loader.shouldInterceptRequest(request.url)?.let { return it }
                    return if (request.url.host == HOST) null else blockedResponse()
                }

                override fun shouldOverrideUrlLoading(
                    view: WebView,
                    request: WebResourceRequest
                ): Boolean = request.url.host != HOST
            }
            addJavascriptInterface(NativeApi(), "LumenNative")
        }

        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            WebViewCompat.addDocumentStartJavaScript(webView, BRIDGE_SHIM, setOf(ORIGIN))
        }

        preview = PreviewView(this).apply {
            implementationMode = PreviewView.ImplementationMode.COMPATIBLE
            scaleType = PreviewView.ScaleType.FILL_CENTER
            contentDescription = "Vista previa de la cámara frontal"
            visibility = View.GONE
        }

        val root = FrameLayout(this)
        root.addView(
            webView,
            FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        )
        root.addView(
            preview,
            FrameLayout.LayoutParams(dp(160), dp(214), Gravity.TOP or Gravity.END).apply {
                topMargin = dp(12)
                marginEnd = dp(12)
            }
        )

        ViewCompat.setOnApplyWindowInsetsListener(root) { _, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
            webView.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            (preview.layoutParams as FrameLayout.LayoutParams).apply {
                topMargin = bars.top + dp(12)
                marginEnd = bars.right + dp(12)
            }
            preview.requestLayout()
            WindowInsetsCompat.CONSUMED
        }

        setContentView(root)
        observeSdk()
        installSdkLogger()
        webView.loadUrl("$ORIGIN/assets/sandbox/index.html")
    }

    private fun emit(kind: String, payload: JSONObject) {
        runOnUiThread {
            if (!::webView.isInitialized) return@runOnUiThread
            val script = "window.__lumenEmit && window.__lumenEmit(" +
                JSONObject.quote(kind) + "," + JSONObject.quote(payload.toString()) + ")"
            webView.evaluateJavascript(script, null)
        }
    }

    private fun emitStatus(type: String, message: String? = null, hint: String? = null) {
        val status = JSONObject().put("type", type)
        if (message != null) status.put("message", message)
        if (hint != null) status.put("hint", hint)
        emit("status", status)
    }

    private fun emitFailure(message: String) {
        runOnUiThread {
            preview.visibility = View.GONE
            emitStatus("error", message = message)
            emitStatus("stopped")
        }
    }

    private fun installSdkLogger() {
        sdk.metrics.observe(this) { m ->
            if (m != null) android.util.Log.d("LumenSDK", "metrics breathing=" + m.breathing.rateList.size + " blink=" + m.face.blinkingList.size)
        }
        sdk.validationStatus.observe(this) { st ->
            if (st != null) android.util.Log.i("LumenSDK", "validation code=" + st.code)
        }
        sdk.error.observe(this) { e ->
            if (e != null) android.util.Log.e("LumenSDK", "ERROR code=" + e.code + " detail=" + e)
        }
        sdk.processingStatus.observe(this) { ps ->
            android.util.Log.i("LumenSDK", "processingStatus=" + ps)
        }
    }

    private fun observeSdk() {
        sdk.metrics.observe(this) { metrics ->
            if (metrics != null && sessionActive) {
                emit("signal", mapper.map(metrics))
            }
        }

        sdk.validationStatus.observe(this) { status ->
            if (status != null && sessionActive) {
                emitStatus("validation", hint = hintFor(status.code))
            }
        }

        sdk.error.observe(this) { error ->
            if (error != null && sessionActive) {
                finishSession(friendlyError(error))
            }
        }

        sdk.processingStatus.observe(this) { state ->
            if (!sessionActive) return@observe
            when (state) {
                ProcessingStatus.STARTING -> emitStatus("processing")
                ProcessingStatus.RUNNING -> emitStatus("started")
                ProcessingStatus.IDLE -> finishSession(null)
                ProcessingStatus.ERROR -> finishSession("SmartSpectra terminó con un error.")
                else -> Unit
            }
        }
    }

    private fun storedKey(): String? = prefs.getString(PREF_KEY, null)?.takeIf { it.isNotBlank() }

    private fun beginSession() {
        if (sessionActive) return
        if (storedKey() == null) {
            askForKey()
            return
        }
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA)
            == android.content.pm.PackageManager.PERMISSION_GRANTED
        ) {
            startSdk()
        } else {
            cameraPermission.launch(Manifest.permission.CAMERA)
        }
    }

    private fun startSdk() {
        val key = storedKey()
        if (key == null) {
            askForKey()
            return
        }
        sessionActive = true
        mapper.reset()
        preview.visibility = View.VISIBLE

        sdk.config.apiKey = key
        sdk.config.enableTelemetry = false
        sdk.config.imageOutputEnabled = false
        sdk.config.requestedMetrics =
            (SmartSpectraConfig.breathingMetrics + SmartSpectraConfig.faceMetrics + MetricType.BLINKING).distinct()
        sdk.config.previewSurfaceProvider = preview.surfaceProvider
        sdk.useCamera(CameraSelection.Front)

        lifecycleScope.launch {
            android.util.Log.i("LumenSDK", "calling sdk.start() keyLen=" + (key?.length ?: 0)); runCatching { sdk.start() }
                .onFailure {
                    android.util.Log.e("LumenSDK", "sdk.start() threw: " + it); val coded = (it as? SmartSpectraException)?.error
                    finishSession(
                        if (coded != null) friendlyError(coded)
                        else "No se pudo iniciar SmartSpectra: ${it.message}"
                    )
                }
        }
    }

    private fun finishSession(error: String?) {
        if (!sessionActive) return
        sessionActive = false
        mapper.reset()
        preview.visibility = if (error == null) View.GONE else View.VISIBLE

        lifecycleScope.launch {
            when (sdk.processingStatus.value) {
                ProcessingStatus.RUNNING,
                ProcessingStatus.STARTING,
                ProcessingStatus.STOPPING -> runCatching { sdk.stop() }
                else -> Unit
            }
        }

        if (error != null) emitStatus("error", message = error)
        emitStatus("stopped")
    }

    private fun askForKey() {
        val input = EditText(this).apply {
            hint = "Pega aquí tu clave de Presage"
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
            setSingleLine(true)
            importantForAutofill = View.IMPORTANT_FOR_AUTOFILL_NO
        }
        val box = FrameLayout(this).apply {
            setPadding(dp(20), dp(8), dp(20), 0)
            addView(input)
        }

        AlertDialog.Builder(this)
            .setTitle("Clave de SmartSpectra")
            .setMessage(
                "La app necesita tu clave de desarrollador de Presage. " +
                    "Se guarda solo en este teléfono, en el almacenamiento privado de la app, " +
                    "y puedes borrarla con el botón «Olvidar mi clave de Presage»."
            )
            .setView(box)
            .setCancelable(false)
            .setPositiveButton("Guardar y continuar") { _, _ ->
                val key = input.text.toString().trim()
                input.setText("")
                if (key.isEmpty()) {
                    emitFailure("No se guardó ninguna clave.")
                } else {
                    prefs.edit().putString(PREF_KEY, key).apply()
                    beginSession()
                }
            }
            .setNegativeButton("Cancelar") { _, _ ->
                emitFailure("Sin clave no se puede iniciar la medición.")
            }
            .show()
    }

    override fun onPause() {
        super.onPause()
        finishSession(null)
    }

    override fun onDestroy() {
        finishSession(null)
        webView.removeJavascriptInterface("LumenNative")
        (webView.parent as? ViewGroup)?.removeView(webView)
        webView.destroy()
        super.onDestroy()
    }
}
