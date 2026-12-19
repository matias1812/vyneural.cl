package com.vyneural.bineural.bridge

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.media.MediaScannerConnection
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.os.PowerManager
import android.provider.Settings
import java.io.BufferedReader
import java.io.File
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL
import android.webkit.JavascriptInterface
import com.vyneural.bineural.BuildConfig
import com.vyneural.bineural.MainActivity
import com.vyneural.bineural.audio.AudioForegroundService
import com.vyneural.bineural.billing.PlayBillingManager
import com.vyneural.bineural.diag.Diagnostics
import com.vyneural.bineural.notifications.AlarmScheduler
import com.vyneural.bineural.notifications.NotificationHelper
import com.vyneural.bineural.permissions.PermissionManager
import com.vyneural.bineural.sync.AlarmSync
import com.vyneural.bineural.util.AuthStore
import com.vyneural.bineural.util.BineuralLog
import com.vyneural.bineural.util.DeviceId
import org.json.JSONArray
import org.json.JSONObject

/**
 * Bridge WebView → Kotlin. Implementa el contrato de
 * `src/platform/native-bridge.js`:
 *
 *   window.AndroidBridge = {
 *     version, postMessage(msg), getPlatformInfo()
 *   }
 *
 * Reglas del P0 gate: whitelist, payload validado, estados honestos
 * (supported / granted / active nunca se confunden) y aislamiento de fallos
 * (un error aquí nunca rompe la UI web).
 */
class AndroidBridge(
    private val activity: MainActivity,
    private val scheduler: AlarmScheduler,
    private val permissions: PermissionManager,
) {
    private val context: Context = activity
    private val playBilling by lazy { PlayBillingManager(activity) }
    @JavascriptInterface
    fun getVersion(): String = "1.0.0"

    // Llamada SÍNCRONA (a diferencia de postMessage/evaluateJavascript, que
    // son async) — client.js la lee en el mismo tick en que el módulo se
    // evalúa, ANTES de que cualquier código de arranque de la app llegue a
    // hacer su primer request autenticado. Sin esto, pisar localStorage con
    // lo último de AuthStore recién en onPageFinished/onResume no alcanza:
    // los módulos ES ya corren (y pueden disparar su propio fetch/API_REQUEST
    // con el token viejo de localStorage) ANTES de que ese evaluateJavascript
    // async llegue a ejecutarse — bug real: sesión cerrada al reabrir la app
    // tras que AlarmSync rotara el token en 2.º plano (p. ej. el teléfono
    // estuvo apagado varias horas) porque el primer request de la propia web
    // seguía usando el refresh token viejo, ya rotado del lado nativo.
    @JavascriptInterface
    fun getNativeAuth(): String {
        val out = JSONObject()
        AuthStore.token(context)?.let { out.put("access_token", it) }
        AuthStore.refreshToken(context)?.let { out.put("refresh_token", it) }
        return out.toString()
    }

    /** Capacidades REALES de esta instalación (supported/granted/active). */
    @JavascriptInterface
    fun getPlatformInfo(): String {
        val audioRunning = AudioForegroundService.isRunning(context)
        val info = JSONObject()
        info.put("platform", "android")
        info.put("appVersion", BuildConfig.VERSION_NAME)
        info.put("nativeAudio", true)
        // MediaSession REAL (P1.5): supported es estático (la clase está en el
        // APK), active/playbackState reflejan el estado REAL del servicio —
        // nunca se declara activa una sesión que no existe.
        info.put("mediaSession", true)
        info.put("mediaSessionActive", AudioForegroundService.mediaSessionActive())
        info.put("mediaSessionPlaybackState", AudioForegroundService.mediaPlaybackState())
        // v1.2 — skip/seek también cambian la FRECUENCIA (adelantar/retroceder).
        info.put("mediaSessionControls", JSONArray(listOf("play", "pause", "stop", "next", "previous")))
        info.put("notifications", true)
        info.put("notificationPermission", permissions.notificationState())
        // Dispositivo estable (mismo ID que usa el worker de sync en 2.º
        // plano): la web lo usa para reportar PUT /devices/me con un solo ID.
        info.put("deviceId", DeviceId.get(context))
        info.put("alarmScheduler", true)
        // P5 — conteo REAL de alarmas pendientes (las programadas en
        // AlarmManager y aún no disparadas); 0 no significa "sin función".
        info.put("alarmCount", scheduler.pendingCount())
        info.put("defaultAlarmCount", scheduler.pendingCount(defaultChannelOnly = true))
        info.put("exactAlarms", scheduler.canScheduleExact())
        info.put("exactAlarmsGranted", scheduler.canScheduleExact())
        // Sin esta excepción, el ciclo de sincronización en 2.º plano
        // (AlarmSync, cada ~5 min) puede quedar suspendido por el fabricante
        // y un recordatorio creado en la web no llega al reloj nativo hasta
        // que el usuario abre la app (bug real reportado en vivo).
        info.put("batteryUnrestricted", isIgnoringBatteryOptimizations())
        // Fabricantes con gestor de "inicio automático" propio (MIUI, EMUI,
        // ColorOS, FuntouchOS, OxygenOS): matan alarmas al deslizar la app de
        // recientes aunque la app esté en la whitelist de batería estándar.
        // Ver OemAutostart — sin API pública, es best-effort por fabricante.
        info.put("needsAutostartGuidance", com.vyneural.bineural.permissions.OemAutostart.needsGuidance())
        info.put("manufacturer", com.vyneural.bineural.permissions.OemAutostart.manufacturer())
        info.put("retuneNative", true)
        info.put("backgroundService", true)
        info.put("backgroundServiceActive", audioRunning)
        info.put("focusState", Diagnostics.focusState)
        // P2 — política de focus visible en el diagnóstico: contadores reales
        // del watchdog y de callbacks no reconocidos (UNKNOWN).
        info.put("focusReacquireCount", Diagnostics.focusReacquireCount)
        info.put("focusUnknownCount", Diagnostics.focusUnknownCount)
        info.put("fullscreen", Diagnostics.immersiveActive)
        // Reportado en vivo: notificación de alarma llega, sin sonido ni
        // vibración, con permisos y volumen de alarma confirmados OK del
        // lado del usuario — necesitamos ver la config REAL que Android
        // terminó aplicando al canal, no seguir adivinando con otro bump de
        // versión (v4→v5→v6 ya se probaron a ciegas). Visible en /diagnostico,
        // sin necesitar cable ni adb logcat.
        info.put("alarmChannel", alarmChannelDiagnostics())
        return info.toString()
    }

    private fun alarmChannelDiagnostics(): JSONObject {
        val j = JSONObject()
        try {
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as android.app.NotificationManager
            // v13 — el id del canal de alarmas ya no es una constante: depende
            // del acceso a No Molestar (ver NotificationHelper.alarmChannelId).
            // ensureChannels() antes de leer para que, al volver de la pantalla
            // de Ajustes donde se concede ese acceso, el canal correcto YA
            // exista cuando la web re-consulta las capacidades.
            com.vyneural.bineural.notifications.NotificationHelper.ensureChannels(context)
            val ch = nm.getNotificationChannel(
                com.vyneural.bineural.notifications.NotificationHelper.alarmChannelId(context),
            )
            if (ch == null) {
                j.put("exists", false)
                return j
            }
            j.put("exists", true)
            j.put("id", ch.id)
            // 0=NONE 1=MIN 2=LOW 3=DEFAULT 4=HIGH — necesitamos ver si quedó en
            // 4 de verdad o si el usuario/sistema lo bajó en algún momento.
            j.put("importance", ch.importance)
            j.put("sound", ch.sound?.toString() ?: "null")
            j.put("vibrationEnabled", ch.shouldVibrate())
            j.put("vibrationPattern", ch.vibrationPattern?.joinToString(",") ?: "null")
            // v8 — mismo criterio: ver el bypassDnd REAL que Android aplicó al
            // canal, no asumir que setBypassDnd(true) en ensureChannels() bastó
            // (requiere además el permiso ACCESS_NOTIFICATION_POLICY concedido).
            j.put("canBypassDnd", ch.canBypassDnd())
            // v13 — separa las dos causas posibles de canBypassDnd=false, que
            // hasta ahora se veían iguales desde la web: (a) el usuario todavía
            // no concedió el acceso a No Molestar → el botón de la campana lo
            // resuelve; (b) lo concedió y Android/el fabricante IGUAL dejó el
            // canal sin bypass → no hay nada que la app pueda hacer y el
            // diagnóstico tiene que decirlo en vez de mandar al usuario de nuevo
            // a la misma pantalla de Ajustes.
            j.put(
                "dndAccessGranted",
                com.vyneural.bineural.notifications.NotificationHelper.dndAccessGranted(context),
            )
            // Verificación cruzada: ¿el sistema global de notificaciones/canal
            // está siquiera habilitado para bloquear/silenciar por fuera del
            // permiso POST_NOTIFICATIONS?
            j.put("channelBlocked", ch.importance == android.app.NotificationManager.IMPORTANCE_NONE)
            j.put("appNotificationsEnabled", nm.areNotificationsEnabled())
        } catch (e: Exception) {
            j.put("error", e.message ?: "unknown")
        }
        return j
    }

    @SuppressLint("NewApi")
    @JavascriptInterface
    fun postMessage(raw: String): String {
        return try {
            val msg = JSONObject(raw)
            val command = msg.optString("command", "")
            val payload = msg.optJSONObject("payload")
            if (!BridgeCommands.isAllowed(command)) return respond("DENIED", command, null)
            when (command) {
                "GET_PLATFORM_CAPABILITIES" -> getPlatformInfo() // handshake: la info directa
                "START_BACKGROUND_AUDIO" -> {
                    val base = payload?.optDouble("base", 220.0) ?: 220.0
                    val beat = payload?.optDouble("beat", 6.0) ?: 6.0
                    val wave = payload?.optString("wave", "sine") ?: "sine"
                    val title = payload?.optString("title", "Sesión Vyneural") ?: "Sesión Vyneural"
                    // P4-D — el nivel llega en el START: el motor nativo arranca
                    // con el volumen del usuario (no 0.6) y no hay overshoot.
                    val level = payload?.optDouble("level", -1.0) ?: -1.0
                    AudioForegroundService.start(context, base, beat, title, level)
                    if (wave.isNotEmpty()) AudioForegroundService.setWave(context, wave)
                    respond("OK", command, null)
                }
                "RETUNE_BACKGROUND_AUDIO" -> {
                    val base = payload?.optDouble("base", 220.0) ?: 220.0
                    val beat = payload?.optDouble("beat", 6.0) ?: 6.0
                    val wave = payload?.optString("wave", "") ?: ""
                    val w: String? = if (wave.isNotEmpty()) wave else null
                    AudioForegroundService.retune(context, base, beat, w)
                    respond("OK", command, null)
                }
                "SET_WAVE" -> {
                    val wave = payload?.optString("wave", "sine") ?: "sine"
                    AudioForegroundService.setWave(context, wave)
                    respond("OK", command, null)
                }
                "SET_AUDIO_LEVEL" -> {
                    val level = payload?.optDouble("level", -1.0) ?: -1.0
                    if (level in 0.0..1.0) AudioForegroundService.setVolume(context, level)
                    respond("OK", command, null)
                }
                "PAUSE_BACKGROUND_AUDIO" -> {
                    AudioForegroundService.pause(context)
                    respond("OK", command, null)
                }
                "RESUME_BACKGROUND_AUDIO" -> {
                    AudioForegroundService.resume(context)
                    respond("OK", command, null)
                }
                "STOP_BACKGROUND_AUDIO" -> {
                    AudioForegroundService.stop(context)
                    respond("OK", command, null)
                }
                "SCHEDULE_ALARM" -> {
                    val id = payload?.optString("alarmId") ?: return respond("INVALID", command, null)
                    val title = payload.optString("title", "Vyneural")
                    val body = payload.optString("body", "Hora de tu sesión")
                    val at = payload.optLong("atMs", 0L)
                    if (id.isEmpty() || at <= 0L) return respond("INVALID", command, null)
                    // P5 — rutina: días de repetición (0=domingo … 6=sábado).
                    // Vacío/ausente = una sola vez.
                    val daysArr = payload.optJSONArray("days")
                    val days =
                        if (daysArr != null && daysArr.length() > 0) (0 until daysArr.length()).map { daysArr.optInt(it) }
                        else null
                    // Deep link: al tocar la notificación, MainActivity abre esta
                    // frecuencia exacta (ver main.js scheduleNativeAlarm).
                    val freq = if (payload.has("freq")) payload.optDouble("freq") else null
                    val beat = if (payload.has("beat")) payload.optDouble("beat") else null
                    val wave = if (payload.has("wave")) payload.optString("wave") else null
                    // P7 — personalización de alarma (ver NotificationHelper.kt::
                    // channelFor()/pickAlarmSound en native-bridge.js).
                    val soundUri = payload.optString("soundUri").takeIf { it.isNotBlank() }
                    val vibrationId = payload.optString("vibrationId", "default")
                    val snoozeEnabled = payload.optBoolean("snoozeEnabled", false)
                    val snoozeMinutes = payload.optInt("snoozeMinutes", 5)
                    // Este camino NO pasa localId/timezone/localTime (sí los pasa
                    // AlarmSync.applyAlarms para las alarmas del servidor), y eso
                    // está BIEN — revisado a fondo el 2026-11-08 porque parecía un
                    // bug de dedup. Por qué no lo es:
                    // - localId: acá `alarmId` YA ES el id local de la web
                    //   (main.js:4484 / rutina.js:1233 mandan `alarm.id`), que es
                    //   exactamente el valor que la web guarda como `config.localId`
                    //   en la nube (main.js:4640 / rutina.js:1369) y que el backend
                    //   reenvía por FCM. AlarmReceiver, cuando el record no tiene
                    //   localId, deduplica con la clave del prefs — que es este
                    //   mismo id. O sea: misma clave de dedup por los dos caminos.
                    //   Además AlarmSync cancela la copia local (cancel(localId))
                    //   en cuanto aparece la del servidor, así que con sesión
                    //   abierta las dos nunca coexisten.
                    // - timezone/localTime: solo se usan para recurrentes, y los
                    //   fallbacks de schedule() son los correctos para una alarma
                    //   creada EN ESTE dispositivo (ZoneId.systemDefault() y hh:mm
                    //   derivados de `atMs`, que la web calculó en hora local). El
                    //   pin explícito de zona existe para las del servidor, que
                    //   pueden venir de otro dispositivo/zona.
                    // Si algún día la web manda un alarmId distinto de su localId,
                    // esta invariante se rompe en silencio: es el único riesgo real.
                    scheduler.schedule(id, title, body, at, days, freq, beat, wave, soundUri, vibrationId, snoozeEnabled, snoozeMinutes)
                    respond("OK", command, null)
                }
                "CANCEL_ALARM" -> {
                    val id = payload?.optString("alarmId") ?: return respond("INVALID", command, null)
                    scheduler.cancel(id)
                    respond("OK", command, null)
                }
                "REQUEST_NOTIFICATION_PERMISSION" -> {
                    permissions.requestNotifications()
                    respond("OK", command, null)
                }
                "REQUEST_EXACT_ALARM_PERMISSION" -> {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                        try {
                            // Sin el data URI de package, este intent abre una lista
                            // GENÉRICA de todas las apps con el permiso (el usuario
                            // tiene que buscar Vyneural ahí adentro) — reportado que
                            // "alarmas exactas" seguía como no permitida porque este
                            // paso extra se salteaba. Con el package: URI salta
                            // directo al toggle de ESTA app, un solo tap.
                            val i = Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM)
                                .setData(Uri.parse("package:${context.packageName}"))
                                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                            context.startActivity(i)
                        } catch (e: Exception) {
                            BineuralLog.e("bridge", "exact alarm settings", e)
                        }
                    }
                    respond("OK", command, null)
                }
                "OPEN_ALARM_CHANNEL_SETTINGS" -> {
                    // Salta directo a los ajustes del canal "Alarmas Vyneural" (donde
                    // el usuario puede subir la Importancia a Alta si Android la bajó
                    // sola) en vez de la lista general de notificaciones de la app —
                    // un solo tap en vez de tres (Notificaciones → Alarmas → Importancia).
                    try {
                        val i = Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
                            .putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
                            .putExtra(
                                Settings.EXTRA_CHANNEL_ID,
                                com.vyneural.bineural.notifications.NotificationHelper.alarmChannelId(context),
                            )
                            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        context.startActivity(i)
                        respond("OK", command, null)
                    } catch (e: Exception) {
                        BineuralLog.e("bridge", "open alarm channel settings", e)
                        try {
                            val i = Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                                .putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
                                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                            context.startActivity(i)
                            respond("OK", command, null)
                        } catch (e2: Exception) {
                            BineuralLog.e("bridge", "open alarm channel settings fallback", e2)
                            respond("BRIDGE_ERROR", command, null)
                        }
                    }
                }
                "OPEN_DND_ACCESS_SETTINGS" -> {
                    // Acceso a la política de notificaciones (No Molestar): sin este
                    // permiso, setBypassDnd(true) en el canal "Alarmas Vyneural" (v8,
                    // ver NotificationHelper.kt) no tiene efecto — Android solo deja
                    // bypasear DND a las apps que el usuario autorizó acá a mano, no
                    // hay diálogo de permiso normal para esto. Sin data URI de package:
                    // a diferencia de OPEN_ALARM_CHANNEL_SETTINGS, este Settings action
                    // no soporta deep-link a una app específica — abre la lista general
                    // donde el usuario busca "Vyneural" y activa el toggle.
                    try {
                        val i = Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS)
                            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        context.startActivity(i)
                        respond("OK", command, null)
                    } catch (e: Exception) {
                        BineuralLog.e("bridge", "open DND access settings", e)
                        respond("BRIDGE_ERROR", command, null)
                    }
                }
                "REQUEST_AUTOSTART_SETTINGS" -> {
                    com.vyneural.bineural.permissions.OemAutostart.openSettings(context)
                    respond("OK", command, null)
                }
                "REQUEST_IGNORE_BATTERY_OPTIMIZATIONS" -> {
                    try {
                        val i = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS)
                            .setData(Uri.parse("package:${context.packageName}"))
                            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        context.startActivity(i)
                    } catch (e: Exception) {
                        BineuralLog.e("bridge", "battery optimization settings", e)
                    }
                    respond("OK", command, null)
                }
                "OPEN_EXPERIMENT" -> {
                    // La app ya está abierta; enfocar (la sesión la controla la web).
                    val launch = context.packageManager.getLaunchIntentForPackage(context.packageName)
                    launch?.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
                    if (launch != null) context.startActivity(launch)
                    respond("OK", command, null)
                }
                "GET_AUDIO_STATE" -> {
                    val d = JSONObject()
                        .put("provider", "native")
                        .put("audioActive", Diagnostics.audioActive)
                        .put("renderedSeconds", com.vyneural.bineural.audio.BinauralToneEngine.renderedSeconds())
                        .put("serviceRunning", AudioForegroundService.isRunning(context))
                        .put("focusState", Diagnostics.focusState)
                        .put("focusReacquireCount", Diagnostics.focusReacquireCount)
                        .put("focusUnknownCount", Diagnostics.focusUnknownCount)
                        .put("playbackState", Diagnostics.mediaSessionPlaybackState)
                    // P4-B — parámetros de la sesión nativa en curso: la UI web
                    // los usa para re-sincronizarse tras navegar (nunca inventa
                    // estado y nunca re-arranca la sesión). Leídos de la sesión
                    // persistida por el servicio (siempre al día: cada comando
                    // llama persistSession()).
                    runCatching {
                        val p = context.getSharedPreferences(AudioForegroundService.PREFS_SESSION, Context.MODE_PRIVATE)
                        d.put("base", p.getFloat("base", 0f).toDouble())
                        d.put("beat", p.getFloat("beat", 0f).toDouble())
                        d.put("wave", p.getString("wave", "") ?: "")
                        d.put("volume", p.getFloat("volume", 0.6f).toDouble())
                        d.put("title", p.getString("title", "Sesión Vyneural") ?: "Sesión Vyneural")
                    }
                    respond("OK", command, d)
                }
                "GET_MEDIA_SESSION_STATE" -> {
                    val d = JSONObject()
                        .put("supported", true)
                        .put("active", AudioForegroundService.mediaSessionActive())
                        .put("playbackState", AudioForegroundService.mediaPlaybackState())
                        // v1.2 — skip/seek = adelantar/retroceder la frecuencia.
                        .put("controls", JSONArray(listOf("play", "pause", "stop", "next", "previous")))
                    respond("OK", command, d)
                }
                "GET_NAV_STATE" -> {
                    // P4-B — traza de navegación para /diagnostico: página
                    // actual, historial manual y estado del BACK.
                    respond("OK", command, runCatching { JSONObject(activity.navState()) }.getOrNull())
                }
                "OPEN_NOTIFICATION_SETTINGS" -> {
                    // Abre los ajustes de NOTIFICACIONES de esta app (Android
                    // 8+). Fallback: ajustes generales de la aplicación.
                    try {
                        val i = Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                            .putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
                            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        context.startActivity(i)
                        respond("OK", command, null)
                    } catch (e: Exception) {
                        BineuralLog.e("bridge", "open notif settings", e)
                        try {
                            val i = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS)
                            i.data = Uri.parse("package:${context.packageName}")
                            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                            context.startActivity(i)
                            respond("OK", command, null)
                        } catch (e2: Exception) {
                            BineuralLog.e("bridge", "open app settings fallback", e2)
                            respond("BRIDGE_ERROR", command, null)
                        }
                    }
                }
                "OPEN_SETTINGS" -> {
                    try {
                        val i = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS)
                        i.data = Uri.parse("package:${context.packageName}")
                        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        context.startActivity(i)
                    } catch (e: Exception) {
                        BineuralLog.e("bridge", "open settings", e)
                        return respond("BRIDGE_ERROR", command, null)
                    }
                    respond("OK", command, null)
                }
                "SET_FULLSCREEN" -> {
                    val enabled = payload?.optBoolean("enabled", true) ?: true
                    activity.setImmersiveMode(enabled)
                    respond("OK", command, null)
                }
                "SET_ORIENTATION" -> {
                    val mode = payload?.optString("mode", "sensor") ?: "sensor"
                    activity.setOrientation(mode)
                    respond("OK", command, null)
                }
                "TEST_NOTIFICATION" -> {
                    NotificationHelper.showAlarm(context, "Vyneural · Prueba", "Notificaciones funcionando (diagnóstico).")
                    respond("OK", command, null)
                }
                // M1 — fin de sesión nativo: cuando el temporizador web termina con la
                // app en segundo plano, la WebView no puede mostrar new Notification();
                // la notificación REAL la publica el sistema (id propio, canal propio).
                "SESSION_END" -> {
                    val title = payload?.optString("title", "Vyneural") ?: "Vyneural"
                    val body = payload?.optString("body", "Tu sesión ha terminado.") ?: "Tu sesión ha terminado."
                    NotificationHelper.showSessionEnd(context, title, body)
                    respond("OK", command, null)
                }
                "STORE_AUTH" -> {
                    // La sesión del WebView se guarda para el worker de
                    // sincronización en segundo plano (alarmas del servidor +
                    // reporte de dispositivo). Al iniciar sesión se sincroniza
                    // de inmediato, sin esperar el ciclo periódico.
                    AlarmSync.storeAuth(
                        context,
                        payload?.optString("access_token", null),
                        payload?.optString("refresh_token", null),
                        payload?.optString("user_id", null),
                        payload?.optString("email", null),
                    )
                    respond("OK", command, null)
                }
                "CLEAR_AUTH" -> {
                    AlarmSync.clearAuth(context)
                    respond("OK", command, null)
                }
                "SYNC_ALARMS" -> {
                    // La web creó/editó/borró un recordatorio o un paso de
                    // itinerario con horario: resincronizar YA en vez de
                    // esperar el ciclo periódico (~5 min) — si el horario
                    // elegido cae antes de ese próximo ciclo, la alarma
                    // nativa nunca se programa (ver AlarmSync.syncAlarms:
                    // scheduled_at ya vencido → se descarta en silencio).
                    AlarmSync.run(context)
                    respond("OK", command, null)
                }
                "API_REQUEST" -> {
                    // HTTP nativo (sin CORS): el WebView de la APK carga desde
                    // file:// (origen opaco → Origin: null) y el backend no puede
                    // listar "null" en CORS de forma confiable. Así el login y el
                    // resto de las llamadas del WebView funcionan SIEMPRE, sin
                    // depender de la configuración CORS del servidor.
                    val id = payload?.optLong("id", -1L) ?: -1L
                    val path = payload?.optString("path", "") ?: ""
                    if (id < 0 || path.isEmpty()) return respond("INVALID", command, null)
                    val method = (payload?.optString("method", "GET") ?: "GET").uppercase()
                    val body = if (payload != null && payload.has("body") && !payload.isNull("body")) payload.getString("body") else null
                    val headers = payload?.optJSONObject("headers")
                    // ACK inmediato (el JS ya registró el resolver por id) y la
                    // llamada HTTP corre en un hilo aparte: nunca se bloquea el
                    // hilo del bridge ni la UI. El resultado vuelve al JS por
                    // evaluateJavascript (pushToWeb postea al hilo del WebView).
                    Thread {
                        val result = runCatching { httpRequest(method, path, body, headers) }
                            .getOrElse { JSONObject().put("error", it.message ?: "request failed") }
                        activity.pushToWeb("window.__vyneuralApiResponse($id, ${JSONObject.quote(result.toString())})")
                    }.start()
                    respond("ACCEPTED", command, JSONObject().put("id", id))
                }
                "START_PLAY_PURCHASE" -> {
                    // Google Play Billing (plan Premium, SOLO APK). Mismo shape
                    // async que API_REQUEST: ACK inmediato con el id que la web
                    // ya registró, y el resultado real vuelve por
                    // evaluateJavascript cuando Play termina el flujo de compra
                    // (que puede tardar — el usuario interactúa con la UI de
                    // Play). playBilling nunca llama al backend: solo entrega
                    // {purchaseToken, orderId, productId} | {cancelled} | {error}
                    // — otorgar Premium es 100% del backend (google_play_verify),
                    // después de verificar ESE token contra Google.
                    val id = payload?.optLong("id", -1L) ?: -1L
                    val productId = payload?.optString("productId", "") ?: ""
                    if (id < 0 || productId.isEmpty()) return respond("INVALID", command, null)
                    val isSubscription = payload?.optBoolean("isSubscription", true) ?: true
                    playBilling.startPurchase(productId, isSubscription) { result ->
                        activity.pushToWeb("window.__vyneuralPlayPurchaseResponse($id, ${JSONObject.quote(result.toString())})")
                    }
                    respond("ACCEPTED", command, JSONObject().put("id", id))
                }
                "CHECK_PLAY_PURCHASES" -> {
                    // Consulta de SOLO LECTURA (queryPurchasesAsync, nunca abre
                    // el diálogo de compra) — detecta una suscripción ya
                    // canjeada fuera de la app (código promocional redimido
                    // directo en la Play Store) al volver a primer plano.
                    // Mismo shape async que START_PLAY_PURCHASE, pero con un
                    // callback JS DISTINTO (__vyneuralCheckPurchasesResponse)
                    // a propósito: para que esta consulta nunca resuelva por
                    // error la promesa de una compra normal en curso del lado
                    // JS (__vyneuralPlayPurchaseResponse).
                    val id = payload?.optLong("id", -1L) ?: -1L
                    val productIdsJson = payload?.optJSONArray("productIds")
                    val productIds = mutableListOf<String>()
                    if (productIdsJson != null) {
                        for (i in 0 until productIdsJson.length()) {
                            val value = productIdsJson.optString(i, "")
                            if (value.isNotEmpty()) productIds.add(value)
                        }
                    }
                    if (id < 0 || productIds.isEmpty()) return respond("INVALID", command, null)
                    playBilling.checkActiveSubscriptions(productIds) { result ->
                        activity.pushToWeb("window.__vyneuralCheckPurchasesResponse($id, ${JSONObject.quote(result.toString())})")
                    }
                    respond("ACCEPTED", command, JSONObject().put("id", id))
                }
                "PICK_ALARM_SOUND" -> {
                    // P7 — personalización de alarma: picker de tonos del PROPIO
                    // sistema (ACTION_RINGTONE_PICKER, TYPE_ALARM), no un catálogo
                    // fijo nuestro. Mismo shape async que START_PLAY_PURCHASE: ACK
                    // inmediato, resultado real por evaluateJavascript cuando el
                    // usuario cierra el picker (puede tardar).
                    val id = payload?.optLong("id", -1L) ?: -1L
                    if (id < 0) return respond("INVALID", command, null)
                    activity.pickAlarmSound { result ->
                        activity.pushToWeb("window.__vyneuralSoundPickResponse($id, ${JSONObject.quote(result.toString())})")
                    }
                    respond("ACCEPTED", command, JSONObject().put("id", id))
                }
                "SAVE_ICS" -> {
                    // Guarda el .ics del recordatorio en Descargas. El DownloadManager
                    // no puede bajar blob: URLs (son internas del renderer), así que
                    // la web manda el contenido por el bridge y se escribe directo.
                    val name = payload?.optString("fileName", "vyneural-recordatorio.ics") ?: "vyneural-recordatorio.ics"
                    val content = payload?.optString("content", "") ?: ""
                    if (content.isEmpty()) return respond("INVALID", command, null)
                    val replaced = name.replace(Regex("[^A-Za-z0-9._-]"), "_")
                    val safeName = if (replaced.isEmpty()) "vyneural-recordatorio.ics" else replaced
                    try {
                        val dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
                        val file = File(dir, safeName)
                        file.parentFile?.mkdirs()
                        file.writeText(content, Charsets.UTF_8)
                        // Notificar a la galería/gestor de archivos y al usuario.
                        MediaScannerConnection.scanFile(context, arrayOf(file.absolutePath), arrayOf("text/calendar"), null)
                        BineuralLog.d("bridge", "ICS guardado: ${file.absolutePath}")
                        val data = JSONObject().put("path", file.absolutePath).put("fileName", safeName)
                        respond("OK", command, data)
                    } catch (e: Exception) {
                        BineuralLog.e("bridge", "no se pudo guardar el .ics", e)
                        respond("BRIDGE_ERROR", command, null)
                    }
                }
                else -> respond("DENIED", command, null)
            }
        } catch (e: Exception) {
            // Aislamiento de fallos: el error se reporta, la web sigue.
            BineuralLog.e("bridge", "postMessage error", e)
            Diagnostics.lastError = e.message
            respond("BRIDGE_ERROR", null, null)
        }
    }

    private fun isIgnoringBatteryOptimizations(): Boolean {
        val pm = context.getSystemService(Context.POWER_SERVICE) as? PowerManager ?: return false
        return pm.isIgnoringBatteryOptimizations(context.packageName)
    }

    private fun respond(status: String, command: String?, data: JSONObject?): String {
        val r = JSONObject()
        r.put("status", status)
        if (command != null) r.put("command", command)
        if (data != null) r.put("data", data)
        return r.toString()
    }

    // ── HTTP nativo para API_REQUEST ─────────────────────────────────────────
    private fun httpRequest(method: String, path: String, body: String?, headers: JSONObject?): JSONObject {
        var conn: HttpURLConnection? = null
        return try {
            conn = URL(BuildConfig.API_BASE + path).openConnection() as HttpURLConnection
            conn.requestMethod = method
            conn.connectTimeout = 15_000
            conn.readTimeout = 25_000
            conn.setRequestProperty("Accept", "application/json")
            // El backend usa esto para detectar tráfico real de la APK: este
            // HttpURLConnection nativo nunca manda Origin, así que sin esta
            // señal el backend clasifica is_apk=False y la sesión pierde la
            // ventana de gracia de rotación de refresh token (ver auth.py).
            conn.setRequestProperty("X-Vyneural-Client", "android-apk")
            if (headers != null) {
                val it = headers.keys()
                while (it.hasNext()) {
                    val k = it.next()
                    val v = headers.optString(k, "")
                    if (v.isNotEmpty()) conn.setRequestProperty(k, v)
                }
            }
            if (body != null) {
                conn.doOutput = true
                conn.outputStream.use { it.write(body.toByteArray(Charsets.UTF_8)) }
            }
            val code = conn.responseCode
            val text = try {
                val stream = if (code in 200..299) conn.inputStream else conn.errorStream
                if (stream == null) "" else BufferedReader(InputStreamReader(stream, Charsets.UTF_8)).use { it.readText() }
            } catch (e: Exception) {
                ""
            }
            JSONObject().put("status", code).put("body", text)
        } catch (e: Exception) {
            JSONObject().put("error", e.message ?: "request failed")
        } finally {
            conn?.disconnect()
        }
    }
}
