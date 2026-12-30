package com.vyneural.bineural

import android.app.AlertDialog
import android.content.Intent
import android.content.pm.ActivityInfo
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.WindowInsets
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.media.RingtoneManager
import androidx.activity.ComponentActivity
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import com.vyneural.bineural.audio.AudioForegroundService
import com.vyneural.bineural.bridge.AndroidBridge
import com.vyneural.bineural.sync.AlarmSync
import com.vyneural.bineural.diag.Diagnostics
import com.vyneural.bineural.lifecycle.LifecycleManager
import com.vyneural.bineural.notifications.AlarmScheduler
import com.vyneural.bineural.notifications.NotificationHelper
import com.vyneural.bineural.permissions.PermissionManager
import com.vyneural.bineural.util.AuthStore
import com.vyneural.bineural.util.BineuralLog
import com.vyneural.bineural.update.PlayAppUpdateCoordinator
import com.vyneural.bineural.update.UpdateStrings

/**
 * Shell Android (P1): carga la web Vyneural desde assets locales (offline,
 * sin servidor) y le inyecta `window.AndroidBridge` con el contrato exacto de
 * `src/platform/native-bridge.js`. UN WebView, UN servicio de audio, UNA
 * sesión — cero duplicación.
 */
class MainActivity : ComponentActivity() {

    private lateinit var webView: WebView
    private lateinit var scheduler: AlarmScheduler
    private lateinit var permissions: PermissionManager
    private lateinit var appUpdates: PlayAppUpdateCoordinator
    // P4-B — historial MANUAL de páginas: con file:// + shouldOverrideUrlLoading
    // el WebView no acumula historial (canGoBack() siempre false), así que el
    // BACK del sistema salía de la app en vez de volver a la página anterior.
    // Este stack es la fuente de verdad de la navegación hacia atrás. NUNCA
    // toca el audio: el sonido lo sostiene el Foreground Service aparte.
    private val pageStack = ArrayDeque<String>()
    // Página actual cacheada: `webView.url` solo puede leerse desde el hilo
    // main, y el bridge (GET_NAV_STATE) corre en el hilo JavaBridge. Este
    // campo se actualiza en loadLocalPageInternal (main) y es @Volatile para
    // que el diagnóstico lo lea sin tocar el WebView desde otro hilo.
    @Volatile
    private var currentPage = "index"
    // Últimos insets de barras del sistema conocidos (px) — cada navegación
    // carga un documento HTML nuevo (loadLocalPage, no es una SPA), así que
    // las variables CSS inyectadas en el documento anterior se pierden; se
    // reinyectan también en onPageFinished con estos valores cacheados, no
    // solo cuando cambian los insets (ver injectSafeAreaCss()).
    private var safeAreaTopPx = 0
    private var safeAreaBottomPx = 0
    private var safeAreaLeftPx = 0
    private var safeAreaRightPx = 0
    private var immersiveBackPending = false

    // P7 — personalización de alarma: picker de tonos del sistema. Debe
    // registrarse ANTES de que la Activity llegue a STARTED — como
    // inicializador de propiedad (se evalúa en la construcción) cumple eso
    // siempre, a diferencia de registrarlo dentro de onCreate().
    private var pendingSoundPickCallback: ((org.json.JSONObject) -> Unit)? = null
    private val soundPickerLauncher: ActivityResultLauncher<Intent> = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult(),
    ) { result ->
        val cb = pendingSoundPickCallback
        pendingSoundPickCallback = null
        if (cb == null) return@registerForActivityResult
        val uri = result.data?.getParcelableExtra<Uri>(RingtoneManager.EXTRA_RINGTONE_PICKED_URI)
        if (uri == null) {
            cb(org.json.JSONObject().put("cancelled", true))
            return@registerForActivityResult
        }
        val name = runCatching { RingtoneManager.getRingtone(this, uri)?.getTitle(this) }.getOrNull() ?: "Tono elegido"
        cb(org.json.JSONObject().put("uri", uri.toString()).put("name", name))
    }

    /** Lanza el picker de tonos de ALARMA del sistema — ver PICK_ALARM_SOUND
     *  en AndroidBridge.kt / pickAlarmSound() en native-bridge.js. */
    fun pickAlarmSound(callback: (org.json.JSONObject) -> Unit) {
        pendingSoundPickCallback = callback
        val intent = Intent(RingtoneManager.ACTION_RINGTONE_PICKER).apply {
            putExtra(RingtoneManager.EXTRA_RINGTONE_TYPE, RingtoneManager.TYPE_ALARM)
            putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_DEFAULT, true)
            putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_SILENT, false)
            putExtra(
                RingtoneManager.EXTRA_RINGTONE_DEFAULT_URI,
                RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM),
            )
        }
        soundPickerLauncher.launch(intent)
    }

    companion object {
        // Extras del Intent que abre MainActivity al tocar la notificación de
        // una alarma (ver NotificationHelper.alarmNotification): deep link a la
        // frecuencia exacta configurada, paridad con el Web Push
        // (backend/app/services/reminders.py:_deep_link + public/sw.js).
        const val EXTRA_FREQ = "vyneural_extra_freq"
        const val EXTRA_BEAT = "vyneural_extra_beat"
        const val EXTRA_WAVE = "vyneural_extra_wave"
        const val EXTRA_AUTOSTART = "vyneural_extra_autostart"
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        scheduler = AlarmScheduler(this)
        permissions = PermissionManager(this)
        appUpdates = PlayAppUpdateCoordinator(this, ::readUpdatePromptLanguage)
        NotificationHelper.ensureChannels(this)
        Diagnostics.bridgeStatus = "PENDING"

        webView = WebView(this)
        webView.setBackgroundColor(getColor(R.color.ic_launcher_background))
        setContentView(webView)
        // P8 — antes el permiso de notificaciones era estrictamente "bajo
        // demanda" (el usuario tenía que entrar a la campana y tocar
        // "Activar"). Para una app de alarmas eso deja a mucha gente sin
        // notificaciones simplemente porque nunca llegó a pedirlo — se pide
        // directo al abrir la app por primera vez. notificationState() ya
        // devuelve NOT_REQUESTED solo la primerísima vez (PermissionManager
        // guarda el flag apenas se pide), así que esto no vuelve a molestar en
        // aperturas siguientes. El delay corto evita pedirlo antes de que la
        // ventana termine de dibujarse (confirmado que algunos fabricantes
        // ignoran el diálogo si se lanza demasiado pronto en onCreate).
        if (permissions.notificationState() == "NOT_REQUESTED") {
            webView.postDelayed({ permissions.requestNotifications() }, 400)
        }
        // targetSdk 36 fuerza edge-to-edge sin ningún opt-out (el atributo
        // legacy solo existía para targetSdk 35) — sin esto, el WebView
        // dibuja contenido debajo de la barra de estado/navegación en vez de
        // respetarla (bug real visto en vivo: "la app se ve más larga, la
        // barra de notificaciones queda atrás").
        //
        // Se probó primero con view.setPadding(...) directo sobre el WebView
        // — confirmado en vivo (celular real, versión ya actualizada) que
        // NO alcanza: WebView.setPadding() no redimensiona de forma
        // confiable el viewport interno de Chromium en todos los
        // fabricantes/versiones, a diferencia de un ViewGroup normal. En vez
        // de depender de eso, los insets se pasan a la propia página como
        // variables CSS (--safe-top/--safe-bottom, ver style.css::.site-nav)
        // — 100% dentro del motor de layout de la página, sin la
        // incertidumbre del padding nativo del WebView.
        WindowCompat.setDecorFitsSystemWindows(window, false)
        ViewCompat.setOnApplyWindowInsetsListener(webView) { _, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            // getInsets() devuelve píxeles FÍSICOS — el CSS "px" que entiende
            // Chromium es en cambio un px "CSS" (ya escalado por la densidad
            // de pantalla). Se guardan crudos acá (sin dividir por
            // resources.displayMetrics.density): esa densidad es la que
            // reporta Android a nivel de sistema, y en fabricantes con su
            // propio ajuste de "tamaño de pantalla" (confirmado en vivo en un
            // Honor/MagicOS) puede no coincidir exactamente con la densidad
            // que Chromium usa de verdad para sus propios píxeles CSS —
            // dejaba un gap residual. injectSafeAreaCss() convierte del lado
            // JS con window.devicePixelRatio, la fuente autoritativa para
            // ESTE WebView específico, sin intermediarios.
            safeAreaTopPx = bars.top
            safeAreaBottomPx = bars.bottom
            safeAreaLeftPx = bars.left
            safeAreaRightPx = bars.right
            injectSafeAreaCss()
            insets
        }
        // P4-B — BACK (tecla y gesto Android 13+) usa el historial manual de
        // páginas; cuando se agota, el callback se deshabilita y el sistema
        // cierra la Activity como siempre.
        onBackPressedDispatcher.addCallback(this, onBack)
        // Solo debug: permite inspeccionar/controlar la WebView por CDP
        // (adb forward → chrome://inspect) para la validación P2 en
        // dispositivo/emulador. Nunca en release (BuildConfig.DEBUG=false).
        if (BuildConfig.DEBUG) {
            WebView.setWebContentsDebuggingEnabled(true)
        }
        val s = webView.settings
        s.javaScriptEnabled = true
        s.domStorageEnabled = true
        // P3 — P5.1: el WebView NO puede iniciar reproducción de medios sin un
        // gesto del usuario. En la APK el audio real pertenece al servicio
        // nativo (la WebView solo dibuja: su motor queda mudo y su <audio>
        // pausado). Cero autoplay → una vía menos de reproducción espontánea.
        s.mediaPlaybackRequiresUserGesture = true
        s.allowFileAccess = true
        s.useWideViewPort = true
        // Los módulos ES del build de Vite se cargan en modo CORS y el origen
        // file:// es opaco: sin esto Chromium bloquea los .js en silencio y la
        // app se queda en la pantalla de carga. Solo habilita file→file (la
        // app es 100% offline; nada externo necesita acceso universal).
        s.allowFileAccessFromFileURLs = true

        webView.addJavascriptInterface(AndroidBridge(this, scheduler, permissions), "AndroidBridgeNative")

        // Push de eventos nativos al JS: cambios de audio focus (llamadas, otro
        // audio, Bluetooth) para el log de interferencias del HUD / /diagnostico.
        AudioForegroundService.onFocusStateChange = { label ->
            pushToWeb("window.dispatchEvent(new CustomEvent('vyneural:audiofocus',{detail:{state:'$label'}}))")
        }
        // Cambios de reproducción desde los controles del SO (lock screen,
        // notificación, Bluetooth): pause/resume/stop para sincronizar la UI
        // de la WebView con el motor nativo (P1.5 — la UI nunca inventa estado).
        AudioForegroundService.onPlaybackStateChange = { state ->
            pushToWeb("window.dispatchEvent(new CustomEvent('vyneural:audioplayback',{detail:{state:'$state'}}))")
        }
        // Adelantar/retroceder la frecuencia desde los controles del SO
        // (skip/seek): la UI web se re-sincroniza con el nuevo base/beat del
        // motor nativo ('vyneural:audiofreq').
        AudioForegroundService.onFrequencyChange = { base, beat ->
            pushToWeb("window.dispatchEvent(new CustomEvent('vyneural:audiofreq',{detail:{base:$base,beat:$beat}}))")
        }

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                if (!request.isForMainFrame) return true
                val url = request.url.toString()
                if (url.startsWith("file:///android_asset/bineural/")) return false
                // Enlaces externos (GitHub, Instagram, fuentes): abrir en el
                // navegador del sistema, nunca dentro de la WebView.
                if (url.startsWith("http://") || url.startsWith("https://")) {
                    // Para URLs de canje de Google Play, intentar abrir
                    // directamente en la Play Store app (si está disponible).
                    if (url.startsWith("https://play.google.com/redeem") || url == "https://play.google.com/store/apps/details?id=com.vyneural.bineural") {
                        if (tryOpenInPlayStoreApp(url)) {
                            return true
                        }
                    }
                    // Fallback genérico para otros URLs externos.
                    try {
                        startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                    } catch (e: Exception) {
                        BineuralLog.e("webview", "no external browser for $url")
                    }
                    return true
                }
                val path = request.url.path ?: "/"
                val page = path.trim('/').ifEmpty { "index" }
                loadLocalPage(page)
                return true
            }

            override fun onPageStarted(view: WebView, url: String, favicon: android.graphics.Bitmap?) {
                super.onPageStarted(view, url, favicon)
                // A new main document cannot inherit the old page's CSS
                // immersive state. Release bars only if we actually hid them.
                if (Diagnostics.immersiveActive) setImmersiveMode(false)
            }

            override fun onPageFinished(view: WebView, url: String) {
                injectSafeAreaCss()
                injectBridge()
                Diagnostics.bridgeStatus = if (view.url?.startsWith("file://") == true) "CONNECTED" else "ERROR"
                // Bug real visto en vivo: en un arranque en frío, onResume()
                // (que llama a syncAuthFromNativeStore) corre casi en el mismo
                // tick que el loadUrl() de onCreate — el bundle JS (el que
                // define window.__vyneuralSyncAuthFromNative, ver client.js)
                // puede no haber corrido todavía, así que ese evaluateJavascript
                // no-opea en silencio y la WebView arranca con el refresh token
                // viejo (ya rotado del lado nativo) en localStorage → el
                // backend lo trata como reuso y cierra la sesión. onPageFinished
                // sí garantiza que el bundle ya se ejecutó, así que repetir la
                // sincronización acá cierra la carrera sin tocar onResume().
                syncAuthFromNativeStore()
                appUpdates.onPageReady()
            }

            override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                if (request.isForMainFrame) {
                    BineuralLog.e("webview", "error ${error.errorCode} → ${request.url}")
                    // P4-B — el fallback a index NO debe empujar la página rota
                    // al historial (si no, BACK volvería al error y rebotaría).
                    loadLocalPageInternal("index", push = false)
                }
            }
        }

        // Deep link: si la app se abrió tocando la notificación de una alarma
        // (ver NotificationHelper), arrancar directo en esa frecuencia en vez
        // de la pantalla por defecto.
        loadLocalPageInternal("index", push = true, query = deepLinkQuery(intent))

        // Sincronización en segundo plano: programa el ciclo periódico (30
        // min, auto-reprogramable, sobrevive reboot) y, si hay sesión,
        // sincroniza las alarmas del servidor de inmediato. Las alarmas
        // creadas en la WEB llegan a la APK y disparan con la app cerrada.
        AlarmSync.run(this)
    }

    /** Envía JavaScript al WebView (eventos nativos → JS). */
    fun pushToWeb(js: String) {
        webView.post { webView.evaluateJavascript(js, null) }
    }

    /** Ver comentario en onCreate: variables CSS para los insets de barras del
     *  sistema, reinyectadas en cada documento nuevo (onPageFinished) además
     *  de cuando cambian los insets (rotación, teclado, immersive mode). */
    private fun injectSafeAreaCss() {
        webView.evaluateJavascript(
            "(function(){var r=window.devicePixelRatio||1;" +
                "document.documentElement.style.setProperty('--safe-top',(${safeAreaTopPx}/r)+'px');" +
                "document.documentElement.style.setProperty('--safe-bottom',(${safeAreaBottomPx}/r)+'px');" +
                "document.documentElement.style.setProperty('--safe-left',(${safeAreaLeftPx}/r)+'px');" +
                "document.documentElement.style.setProperty('--safe-right',(${safeAreaRightPx}/r)+'px');})();",
            null,
        )
    }

    /** Pantalla completa (immersive): oculta/muestra las barras del sistema. */
    fun setImmersiveMode(enabled: Boolean) {
        Diagnostics.immersiveActive = enabled
        runOnUiThread {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                val controller = window.insetsController
                if (enabled) controller?.hide(WindowInsets.Type.systemBars())
                else controller?.show(WindowInsets.Type.systemBars())
            } else {
                @Suppress("DEPRECATION")
                window.decorView.systemUiVisibility = if (enabled) {
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or
                        View.SYSTEM_UI_FLAG_FULLSCREEN or
                        View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or
                        View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                } else {
                    View.SYSTEM_UI_FLAG_VISIBLE
                }
            }
        }
    }

    /** Rotación: portrait / landscape / sensor (libera). */
    fun setOrientation(mode: String) {
        runOnUiThread {
            requestedOrientation = when (mode) {
                "portrait" -> ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
                "landscape" -> ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE
                else -> ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
            }
        }
    }

    /** Carga una página local (MPA de Vite): /privacidad → privacidad.html. */
    private fun loadLocalPage(page: String) = loadLocalPageInternal(page, push = true)

    private fun loadLocalPageInternal(page: String, push: Boolean, query: String? = null) {
        val clean = page.replace(Regex("[^A-Za-z0-9_-]"), "").ifEmpty { "index" }
        if (push) {
            val current = currentPage
            // No empujar si ya estamos en esa página (evita stack infinito) ni
            // duplicar entradas consecutivas iguales.
            if (current != clean && (pageStack.isEmpty() || pageStack.last() != current)) {
                pageStack.addLast(current)
            }
        }
        currentPage = clean
        val suffix = if (query.isNullOrEmpty()) "" else "?$query"
        webView.loadUrl("file:///android_asset/bineural/$clean.html$suffix")
    }

    /** Intenta abrir una URL de Google Play (redeem, etc.) directamente en la
     *  aplicación Play Store mediante setPackage(). Devuelve true si el
     *  intent se lanzó con éxito, false si la Play Store no está disponible
     *  (en cuyo caso el caller debe usar ACTION_VIEW genérico como fallback). */
    private fun tryOpenInPlayStoreApp(url: String): Boolean {
        return try {
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
                setPackage("com.android.vending")
            }
            startActivity(intent)
            true
        } catch (e: android.content.ActivityNotFoundException) {
            false
        }
    }

    /** Query string ?freq=&beat=&wave=&autostart=true a partir de los extras
     *  del Intent (ver companion object), o null si el intent no es un deep
     *  link de alarma. `autostart` acá solo prepara la UI para el gesto del
     *  usuario — el propio src/main.js (deepAutostart) nunca reproduce audio
     *  sin ese gesto (REGLA DE ORO), igual que el deep link del Web Push. */
    private fun deepLinkQuery(intent: Intent?): String? {
        if (intent == null || !intent.hasExtra(EXTRA_FREQ)) return null
        val freq = intent.getDoubleExtra(EXTRA_FREQ, 0.0)
        if (!freq.isFinite() || freq <= 0) return null
        val beat = intent.getDoubleExtra(EXTRA_BEAT, 10.0).takeIf { it.isFinite() && it in 0.0..499.0 } ?: 10.0
        val wave = when (val value = intent.getStringExtra(EXTRA_WAVE)) {
            "sine", "triangle", "square", "sawtooth" -> value
            else -> "sine"
        }
        val query = Uri.Builder()
            .appendQueryParameter("freq", freq.toString())
            .appendQueryParameter("beat", beat.toString())
            .appendQueryParameter("wave", wave)
        if (intent.getBooleanExtra(EXTRA_AUTOSTART, false)) {
            query.appendQueryParameter("autostart", "true")
        }
        return query.build().encodedQuery
    }

    /** launchMode="singleTask" (manifest): un segundo tap en la notificación
     *  de alarma con la app ya abierta llega acá, no a un onCreate nuevo. Sin
     *  este override, ese segundo tap no navegaba a nada (gap detectado en la
     *  auditoría). Solo navega si el intent trae un deep link real: un tap en
     *  la notificación del reproductor (sin extras) no debe interrumpir la
     *  pantalla donde el usuario esté. */
    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        val query = deepLinkQuery(intent) ?: return
        loadLocalPageInternal("index", push = true, query = query)
    }

    /** Nombre de la página actual (cacheado; nunca toca el WebView desde
     *  hilos no-main — el bridge corre en JavaBridge). */
    private fun currentPageName(): String = currentPage

    /** Estado de navegación para el diagnóstico (P4-B): página actual, historial
     *  manual y si el BACK está habilitado. Nunca toca el audio. */
    fun navState(): String {
        val j = org.json.JSONObject()
            .put("current", currentPageName())
            .put("stack", org.json.JSONArray(pageStack.toList()))
            .put("backEnabled", pageStack.isNotEmpty())
        return j.toString()
    }

    /** Inyecta window.AndroidBridge con el contrato exacto del JS (P0). */
    private fun injectBridge() {
        val js = """
            if (!window.AndroidBridge) {
              window.AndroidBridge = {
                version: AndroidBridgeNative.getVersion(),
                postMessage: function (m) {
                  try {
                    // El adapter ya manda un JSON string (el objeto nativo solo
                    // acepta String): si m es string se pasa tal cual, si es
                    // objeto se serializa. Idempotente, sin doble stringify.
                    var raw = (typeof m === 'string') ? m : JSON.stringify(m);
                    return JSON.parse(AndroidBridgeNative.postMessage(raw));
                  } catch (e) { return null; }
                },
                getPlatformInfo: function () {
                  try { return JSON.parse(AndroidBridgeNative.getPlatformInfo()); } catch (e) { return null; }
                }
              };
            }
        """.trimIndent()
        webView.evaluateJavascript(js, null)
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (::appUpdates.isInitialized) appUpdates.onWindowFocusChanged(hasFocus)
    }

    /** Read-only safe-state/language query. No web prompt and no playback changes. */
    private fun readUpdatePromptLanguage(result: (String?) -> Unit) {
        fun shellIdle() = ::webView.isInitialized && currentPage == "index" && hasWindowFocus() &&
            !Diagnostics.immersiveActive && !AudioForegroundService.isRunning(this)
        if (!shellIdle()) {
            result(null)
            return
        }
        webView.evaluateJavascript(
            "try { window.__vyneural?.nativeUpdatePromptLanguage?.() ?? null } catch (_) { null }"
        ) { value ->
            val language = value?.removeSurrounding("\"")
            result(if (shellIdle() && UpdateStrings.supports(language)) language else null)
        }
    }

    override fun onResume() {
        super.onResume()
        webView.onResume()
        LifecycleManager.onResume()
        appUpdates.onResume()
        // v13 — el id del canal de alarmas depende del acceso a No Molestar, que
        // el usuario concede en una pantalla de AJUSTES del sistema (no hay
        // diálogo in-app, ver NotificationHelper.dndAccessGranted). Al volver de
        // esa pantalla pasamos por acá: re-asegurar los canales es lo que hace
        // que el canal con bypassDnd de verdad nazca en ese momento, sin exigir
        // reiniciar la app. Idempotente (createNotificationChannel es no-op
        // sobre un id existente), ya se llama también en onCreate y en showAlarm.
        NotificationHelper.ensureChannels(this)
        syncAuthFromNativeStore()
        // Sincronización al volver a primer plano: si hay sesión, las alarmas
        // creadas en la web mientras la app estuvo cerrada llegan al instante
        // (no hay que esperar el ciclo periódico). No-op si no hay token.
        AlarmSync.run(this)
        // Limpia el badge del ícono al volver a primer plano por CUALQUIER vía
        // (recientes, ícono del launcher), no solo al tocar la notificación
        // directamente (setAutoCancel(true) en alarmNotification() solo cubre
        // ese caso). No-op si ya no había notificación activa.
        NotificationHelper.cancelAlarm(this)
        // visibilitychange de la WebView no es confiable para detectar "la app
        // volvió a primer plano" con launchMode="singleTask" (reabrir desde el
        // ícono/task switcher trae esta misma Activity a onResume() sin
        // recargar la página, así que el evento DOM no dispara solo). Esta es
        // la señal nativa explícita — usada hoy por premium.js para reintentar
        // checkForRedeemedGooglePlayCode() tras canjear un código de Google
        // Play fuera de la app (bug real visto en vivo: el canje se confirmaba
        // en Play Store pero el Premium no se otorgaba al volver).
        pushToWeb("window.dispatchEvent(new CustomEvent('vyneural:resumed'))")
    }

    // AlarmSync corre en 2do plano SIEMPRE (esté la Activity pausada o no) y
    // puede refrescar el access+refresh token nativo (AuthStore) mientras la
    // WebView está backgroundeada (p. ej. con el diálogo de compra de Play
    // abierto encima) — bug real visto en vivo: la WebView volvía a foreground
    // con el refresh token VIEJO todavía en localStorage, ya rotado/revocado
    // del lado nativo; al intentar usarlo, el backend detecta reuso de un
    // token ya rotado y revoca TODAS las sesiones del usuario (defensa
    // antirrobo legítima, pero dispara en falso acá). AuthStore siempre tiene
    // la copia más nueva (STORE_AUTH ya sincroniza JS→nativo en cada
    // storeSession(), incluida cada refresh exitosa de la WebView) — pisar
    // localStorage con lo que haya en AuthStore en cada resume es siempre
    // seguro: si el último refresco fue de la WebView, es el mismo valor
    // (no-op); si fue nativo, corrige la divergencia ANTES de que la WebView
    // llegue a usar el token viejo.
    private fun syncAuthFromNativeStore() {
        val access = AuthStore.token(this) ?: return
        val refresh = AuthStore.refreshToken(this) ?: return
        webView.evaluateJavascript(
            "window.__vyneuralSyncAuthFromNative && window.__vyneuralSyncAuthFromNative(" +
                "${org.json.JSONObject.quote(access)}, ${org.json.JSONObject.quote(refresh)});",
            null,
        )
    }

    override fun onPause() {
        super.onPause()
        webView.onPause()
        LifecycleManager.onPause()
        appUpdates.onPause()
    }

    override fun onStop() {
        super.onStop()
        LifecycleManager.onStop()
    }

    override fun onDestroy() {
        appUpdates.onDestroy()
        webView.destroy()
        super.onDestroy()
    }

    // P4-B — BACK del sistema (tecla y gesto) navega al historial manual. Al
    // agotarse (estamos en la home) el callback se deshabilita y el sistema
    // cierra la actividad como siempre. Nada de esto toca el audio nativo.
    private val onBack = object : androidx.activity.OnBackPressedCallback(true) {
        override fun handleOnBackPressed() {
            if (Diagnostics.immersiveActive) {
                if (immersiveBackPending) return
                immersiveBackPending = true
                webView.evaluateJavascript("Boolean(window.__vyneuralHandleImmersiveBack && window.__vyneuralHandleImmersiveBack())") { handled ->
                    immersiveBackPending = false
                    if (handled != "true" && Diagnostics.immersiveActive) {
                        setImmersiveMode(false)
                        pushToWeb("window.dispatchEvent(new Event('vyneural:fullscreen-exit'))")
                    }
                }
                return
            }
            val prev = pageStack.removeLastOrNull()
            if (prev != null) {
                loadLocalPageInternal(prev, push = false)
            } else {
                finish()
            }
        }
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        this.permissions.onRequestPermissionsResult(requestCode, grantResults)
        // P8 — el momento de más atención del usuario es justo después de
        // conceder el permiso (recién instaló/abrió la app): en dispositivos
        // donde el canal queda degradado al instante (ver
        // NotificationHelper.channelDegraded, confirmado en vivo en Honor/
        // Magic OS), ofrecer el arreglo de un toque ACÁ MISMO en vez de
        // depender de que encuentren el botón dentro de la campana.
        if (this.permissions.isNotificationGranted()) {
            // Pequeño margen: el estado del canal que aplica el sistema tras
            // conceder el permiso puede no estar 100% asentado en el mismo
            // tick de este callback.
            // Esto y src/ui/degraded-alarm-banner.js reaccionan a la MISMA
            // señal (NotificationHelper.channelDegraded) a propósito, sin
            // coordinarse: este diálogo cubre solo el instante justo después
            // de conceder el permiso (mejor momento de atención del usuario);
            // el banner cubre cualquier degradación posterior. Ver
            // docs/NOTIFICATION_CHANNEL_HISTORY.md antes de "simplificar"
            // sacando uno de los dos — en fabricantes sin verificar todavía
            // (Samsung/Xiaomi/Huawei, ver docs/HARDWARE_TEST_PLAN.md H5) el
            // banner es la única red si este diálogo no alcanza a mostrarse.
            webView.postDelayed({
                if (AlarmScheduler(this).pendingCount(defaultChannelOnly = true) > 0 &&
                    NotificationHelper.channelDegraded(this)
                ) {
                    AlertDialog.Builder(this)
                        .setTitle("Prioridad de las alarmas")
                        .setMessage("El canal de alarmas de Vyneural tiene prioridad reducida. Tocá \"Revisar\" para ajustar cómo te avisa Android.")
                        .setPositiveButton("Revisar") { _, _ -> NotificationHelper.openAlarmChannelSettings(this) }
                        .setNegativeButton("Ahora no", null)
                        .show()
                }
            }, 300)
        }
    }
}
