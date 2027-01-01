import { tr as tUI, onLanguageChange } from './core/language.js';
import { staticText } from './core/language-catalog.js';
import { profileTitle, profileDescription } from './core/preset-language.js';
import './style.css';
import { BinauralEngine } from './audio.js';
import { AmbientEngine } from './ambient.js';
import { CymaticsRenderer } from './cymatics.js';
import { SimulationEngine } from './core/simulation.js';
import { ExperimentRunner } from './core/experiments.js';
import { createSilentAudio } from './core/media-anchor.js';
import { SimulationConfig, experimentToJson } from './core/reproducibility.js';
import { PROFILES, getProfileById } from './models/profiles.js';
import { CARRIER_BASE, carrierBaseFor } from './core/carrier.js';
import { resolvePresetSlug } from '../shared/preset-catalog.js';
import { initStarfield } from './starfield.js';
import {
  getAlarms,
  notificationSupported,
  permissionsDisabled,
  iosNeedsInstall,
  requestPermission,
  playChime,
  nextAlarmAt,
  buildGoogleCalendarUrl,
  downloadIcs,
  swReady,
  pushSupported,
  showSwNotification,
  showLocalNotification,
  isIos,
  isStandalone,
  rruleFor,
  saveAlarms,
} from './notifications.js';
import { AlarmManager, createDurableStore, alarmOwnerForPlatform } from './core/alarm-manager.js';
import { createNotificationManager } from './core/notification-manager.js';
import { getCachedPushStatus, pushStatus } from './api/push.js';
// P0 — Separación Core / Platform: el bridge nativo (futura APK Android) y
// la fusión honesta de capacidades. Sin bridge, todo queda como web pura.
import { createNativeBridgeAdapter, parseBridgeResponse, pickAlarmSound } from './platform/native-bridge.js';
import { detectPlatformKind, mergePlatformCapabilities } from './platform/platform-capabilities.js';
import { detectNotificationCapabilities, capabilitySummary } from './core/notification-capabilities.js';
import { mountApkTimePicker, resyncApkTimePicker } from './ui/apk-time-picker.js';

import {
  evaluatePermissions,
  notifStateText,
  wakeStateText,
  enabledStateText,
} from './core/permissions.js';
import { AppLifecycle } from './core/lifecycle.js';
// P2 Fase 1 — máquina de estados CENTRAL del audio (UI ≠ AUDIO ≠ EXPERIMENTO).
import { AudioStateMachine } from './core/audio-state.js';
import { ExperimentEventLog } from './core/experiment-events.js';
import { probeCapabilities } from './core/capabilities.js';
import { AudioTransport } from './core/audio-transport.js';
import { planRecovery } from './core/audio-health.js';
// P1 — forense de duplicación de audio: cancelación de automation (M1) y
// deduplicación de restores de sesión por máquina de estados (M3).
import { muteMasterGain, restoreMasterGain } from './core/audio-automation.js';
import { RestoreGate } from './core/restore-gate.js';
// P5.4 — instrumentación causal: anillo de eventos de reproducción (quién
// emitió cada PLAY/PAUSE/STOP y en qué estado), para auditar reproducción
// fantasma. Espejo conceptual del anillo nativo Diagnostics.trace (Kotlin).
import { createCausalLog } from './core/causal-log.js';
// P5.2 — protocolo único Web→Nativo (contrato puro, testeado): PLAY/PAUSE/STOP
// simétricos — cada acción genera exactamente un comando nativo (o ninguno
// cuando el nativo ya la aplicó).
import {
  nativePlayCommand,
  nativePauseCommand,
  nativeStopCommand,
  NativeCommandCoalescer,
} from './core/native-protocol.js';
// P3 — sanitización de datos persistidos (crash recovery / corrupción).
import { sanitizeSession, sanitizeFavorites, sanitizeHistory } from './core/session-store.js';
import { LAST_SESSION_KEY, normalizeSnapshot, encodeSnapshot, decodeSnapshot, snapshotFromFrequency, snapshotFrequencyPayload, shareIdentifier } from './core/session-snapshot.js';
import { wireSessionActions } from './ui/session-actions.js';
import { wireBreathing } from './ui/breathing.js';
import { wireAccountInvites } from './ui/account-invite.js';
import { wireAppReview } from './ui/app-review.js';
import './ui/app-review.css';
import { nativeUpdatePromptLanguage } from './core/native-update-gate.js';
import { FIXED_TONE_ID, FIXED_TONE_HZ, FIXED_TONE_BEAT, FIXED_TONE_INITIAL_LEVEL, isFixedTone, isLegacyFixedTone, isProtectedFixedTone, isFixedToneSnapshot } from './core/fixed-tone.js';
import { keepNativePlayerReachable } from './platform/native-player-return.js';
import { getLanguage as getUpdateLanguage } from './core/language.js';
import { wireSessionJam } from './ui/session-jam.js';
// Backend (aditivo, FASE 17): sin VITE_API_URL ni flag local no hace nada.
import { initBackendIfConfigured } from './api/integration.js';
import { getAccessToken } from './api/client.js';
// Favoritos en la nube (aditivo): solo actúa con sesión iniciada.
import { syncFavoriteToCloud, syncUnfavoriteFromCloud } from './api/fav-sync.js';
// Guardar frecuencias personalizadas: inline, junto al panel de ajuste (ver
// #custom-save-freq más abajo) — ya no un modal aparte, para tener toda la
// config del panel personalizado en un solo lugar bajo el reproductor.
import { createFrequency, listFrequencies } from './api/frequencies.js';
// Bloqueo Premium del modo Personalizado (aditivo): mismo criterio en el
// generador y en /cuenta, ver src/ui/premium-gate.js.
import { createMeter } from './core/listening.js';
import { sessionSignal, playbackStartFailed } from './engagement.js';
import { installStatisticsPermission } from './ui/statistics-permissions.js';
import { secureUuid } from './core/secure-uuid.js';
import { canRollbackNewStart, createPlaybackStartFailureReporter, nativePlayRefused } from './core/playback-start-reliability.js';
import { showProgress, showIdleOffer } from './progress.js';
import { automaticOfferEligible } from './core/funnel-eligibility.js';
import { setSessionActive, idleForWelcome } from './session-promotion.js';
import { isPremiumUser, invalidatePremiumCache, openPremiumRequired } from './ui/premium-gate.js';
import { initLampColor } from './ui/lamp-color.js';
import { wireLumi } from './ui/lumi-mascot.js';
// Alarmas en la nube (P6-FEAT-001): la alarma del generador se sincroniza al
// backend cuando hay sesión, para que el scheduler server-side pueda enviar
// el Web Push a la hora exacta (app cerrada). Best-effort: un fallo nunca
// rompe la alarma local.
import { createAlarm, updateAlarm, deleteAlarm, listAlarms as listServerAlarms } from './api/alarms.js';
import { listAlarmNotifications } from './api/alarm-notifications.js';
// P1.5 Fase 5 — proveedor ÚNICO de audio (WEB | NATIVE | NONE). Nunca dos motores.
import { assertSingleAudioProvider, providerLabel } from './core/audio-provider.js';
import { errorDetail } from './ui/auth.js';

// ──────────────────────────── Medición diferida del viewport ────────────────
// FIX (long task de ~970 ms, auditoría Lighthouse móvil 2026-10-03):
// leer una propiedad GEOMÉTRICA (`window.innerWidth/innerHeight/scrollY`,
// `getBoundingClientRect()`…) obliga a Chrome a calcular estilo+layout de
// TODA la página de forma sincrónica, antes de poder responderla. Cuando esa
// lectura ocurre durante la evaluación del módulo, ese layout completo se
// cobra DENTRO de la misma tarea del hilo principal que ya está evaluando
// ~400 KB de JS (index.html carga un único entry que importa site.js,
// main.js y comments.js), y la tarea se vuelve imposible de interrumpir.
//
// Medido con CDP (4× de throttling de CPU, instrumentando los getters):
// cuatro lecturas de arranque sumaban 919 ms de reflow forzado dentro de una
// sola long task de ~1,8 s — exactamente el patrón que deja el "Max
// Potential First Input Delay" en 0 puntos.
//
// Cachear el valor en una variable NO alcanza: se probó y la factura
// simplemente pasa a la siguiente lectura, porque el costo no es la lectura
// sino el PRIMER layout de la página. La única forma de sacarlo del camino
// crítico es no medir hasta DESPUÉS del primer pintado: con doble
// requestAnimationFrame el navegador ya hizo ese layout en su propia fase de
// render (fuera de toda tarea de script) y la lectura sale de la caché.
//
// Nada de lo que se difiere acá es crítico para el primer pintado: son
// fondos decorativos (estrellas), el aviso de girar el teléfono (solo
// aparece en modo inmersivo, que requiere un gesto del usuario) y la cascada
// de aparición al deslizar (el contenido está tapado por el loader todavía).
function afterFirstPaint(fn) {
  if (typeof requestAnimationFrame !== 'function') {
    setTimeout(fn, 0);
    return;
  }
  requestAnimationFrame(() => requestAnimationFrame(fn));
}

// Expose diagnostics to console
// Las comprobaciones forenses son una herramienta de desarrollo y no se
// ejecutan durante el uso normal. Mantener diagnostics.js en un chunk
// dinámico evita descargar/parsear sus dependencias con el bundle inicial.
window.runBineuralDiagnostics = async (...args) => {
  const { runBineuralDiagnostics } = await import('./validation/diagnostics.js');
  return runBineuralDiagnostics(...args);
};

// Controlador del fondo espacial (fondo decorativo de estrellas).
const starfield = initStarfield({ startPaused: Boolean(document.getElementById('loader')) });

const cymatics = new CymaticsRenderer();
const simulation = new SimulationEngine(cymatics);
const ambient = new AmbientEngine();
simulation.ambient = ambient; // Link for auditory masking model

// ── Transporte de audio (P0.5) ───────────────────────────────────────────────
// En escritorio la señal sale por Web Audio desde el primer Play. Chrome
// Android conserva el elemento real que expone la sesión al sistema.
simulation.audio.transport = new AudioTransport({
  isIos: isIos(),
  preferDirect: detectPlatformKind({ ua: navigator.userAgent }) === 'desktop' &&
    !navigator.userAgentData?.mobile && navigator.userAgentData?.platform !== 'Android',
  onEvent: event => ilog('salida', event),
});

// R2 — coalescing de comandos de CONFIGURACIÓN nativa (volumen/onda/retune):
// una ráfaga de cambios (slider de volumen, clicks rápidos de onda/estado)
// entrega SOLO el último comando al servicio nativo en vez de uno por evento
// (forense R2: el startId se inflaba 3→78 sin crear reproducción). Los
// comandos de reproducción (START/RESUME/PAUSE/STOP) NO pasan por aquí.
const nativeCmdCoalescer = new NativeCommandCoalescer();
window.__nativeCmdCoalescer = nativeCmdCoalescer;

// ── Bridge nativo (P0, plan APK) ─────────────────────────────────────────────
// Adaptador seguro hacia el shell Android (WebView → Kotlin). Sin la APK
// (web/PWA) `present === false` y cada comando devuelve NOT_SUPPORTED: el
// comportamiento actual no cambia. La futura APK inyecta `window.AndroidBridge`
// y la web usa sus capacidades nativas sin tocar el core.
const nativeBridge = createNativeBridgeAdapter();
let jamUsesWebAudio = false;
let unlockJamSettings = () => {};

function lockJamSettings() {
  const settings = [
    'states-grid', 'custom-panel', 'timer-options', 'ambient-options',
    'ambient-mixer', 'carrier-options', 'wave-options', 'exp-conditions-settings',
    'exp-conditions', 'breathing-settings',
  ].map(id => document.getElementById(id)).filter(element => element && !element.inert);
  settings.forEach(element => { element.inert = true; });
  return () => settings.forEach(element => { element.inert = false; });
}
// P5.6 — frontera APK: el motor web nace inaudible si hay bridge nativo.
applyPlatformMutePolicy();
window.__nativeBridge = nativeBridge;

// ── Proveedor único de audio (P1.5 Fase 5) ──────────────────────────────────
// 'native' | 'web' | 'none'. El invariante assertSingleAudioProvider() falla
// si ambos motores suenan a la vez (la WebView mutea su motor cuando el
// servicio nativo reproduce). Se expone para el HUD, /diagnostico y tests.
let audioProvider = 'none';
window.__audioProvider = () => audioProvider;
window.__assertSingleAudioProvider = () =>
  assertSingleAudioProvider({
    provider: audioProvider,
    webGain: simulation.audio && simulation.audio.masterGain ? simulation.audio.masterGain.gain.value : 0,
  });
function setAudioProvider(p) {
  audioProvider = p;
  ilog('provider', providerLabel(p));
  if (!window.__assertSingleAudioProvider()) {
    console.warn('[vyneural] ¡doble motor de audio detectado: nativo activo y web con ganancia > 0!');
  }
}

function updatePlatformUI() {
  const badge = document.getElementById('platform-badge');
  if (!badge) return;
  const caps = mergedCapabilities();
  if (caps.native) {
    if(badge.textContent!=='APK')badge.textContent = 'APK';
    badge.classList.remove('hidden', 'pwa', 'web');
  } else if (isStandalone()) {
    if(badge.textContent!=='PWA')badge.textContent = 'PWA';
    badge.classList.remove('hidden', 'web');
    badge.classList.add('pwa');
  } else {
    if(badge.textContent!=='.cl')badge.textContent = '.cl';
    badge.classList.remove('hidden', 'pwa');
    badge.classList.add('web');
  }
}

// ── Sincronización con el servicio de audio nativo (APK) ────────────────────
// En la APK el servicio foreground (con audio focus + notificación de
// control) es el transporte persistente: la WebView le manda base/beat/onda
// y nivel, y él sostiene el sonido aunque la app navegue o la pantalla se
// bloquee. En la web (sin bridge) no se hace nada.
function nativeAudio() {
  if (jamUsesWebAudio) return null;
  // Consulta en vivo: el wrapper window.AndroidBridge se inyecta en
  // onPageFinished, después de que main.js corre. La detección estática
  // (capturada al crear el adaptador) puede ser stale.
  if (typeof window !== 'undefined' && (window.AndroidBridge || window.AndroidBridgeNative)) {
    return nativeBridge;
  }
  return null;
}
// Arranca el servicio nativo con los parámetros actuales de sesión. Envía
// START explícito (no RETUNE): el retune NO arranca el motor (P2 — el
// emulador reveló que delegar aquí en syncNativeAudioRetune dejaba el
// servicio corriendo pero mudo cuando retuneNative=true).
function syncNativeAudioStart() {
  const b = nativeAudio();
  if (!b) return;
  const p = currentParams();
  // P4-D — el nivel viaja en el START: el motor nativo arranca con el volumen
  // del usuario (si llegara después vía SET_AUDIO_LEVEL, el fade-in arrancaría
  // al default 0.6 y haría un overshoot breve audible al pulsar play).
  const result = b.startBackgroundAudio({ base: p.base, beat: p.beat, wave: p.wave, title: activeSnapshot?.name || selected.name, level: volumeLevel });
  if (b.setAudioLevel) b.setAudioLevel({ level: volumeLevel });
  // La web queda muda: el sonido real lo genera el servicio nativo.
  muteWebForNative();
  return result;
}

// P5.6 — política de plataforma: en la APK el motor web es PERMANENTEMENTE
// inaudible (el servicio nativo es el único owner de audio). Se aplica al
// init y en cada muteWebForNative(); el motor consulta _platformMuted en
// TODAS sus operaciones de ganancia (start, setCondition, setVolume, fadeTo,
// recoverFade) — frontera estructural, no un parche por función.
function applyPlatformMutePolicy() {
  if (simulation && simulation.audio && typeof simulation.audio.setPlatformMuted === 'function') {
    simulation.audio.setPlatformMuted(!!nativeAudio());
  }
}

// En la APK la web solo dibuja (P5.3): su motor queda mudo y su <audio>
// pausado, para que el SO vea UNA sola MediaSession (la nativa) y no suenen
// dos motores a la vez. Se cancelan las rampas programadas (un gain.value=0
// sin cancelar deja un ramp pendiente que re-eleva el volumen).
function muteWebForNative() {
  // P5.6 — frontera estructural: marca el motor como inaudible por plataforma
  // (ninguna operación de ganancia podrá volverlo audible) y mutea ya.
  if (simulation.audio && typeof simulation.audio.setPlatformMuted === 'function') {
    simulation.audio.setPlatformMuted(true);
  }
  if (simulation.audio && simulation.audio.masterGain) {
    try {
      const g = simulation.audio.masterGain.gain;
      const now = simulation.audio.ctx ? simulation.audio.ctx.currentTime : 0;
      g.cancelScheduledValues(now);
      g.setValueAtTime(0, now);
    } catch (_) {
      /* contexto cerrado */
    }
  }
  if (simulation.audio && simulation.audio.transport) {
    try {
      simulation.audio.transport.pause();
    } catch (_) {
      /* elemento no disponible */
    }
  }
}

// P5.2 — protocolo simétrico PLAY/PAUSE/STOP: una reanudación tras pausa
// envía 1 RESUME (nunca un START duplicado con re-solicitud de focus).
function syncNativeAudioResume() {
  const b = nativeAudio();
  if (!b) return;
  const result = b.resumeBackgroundAudio ? b.resumeBackgroundAudio() : null;
  muteWebForNative();
  return result;
}

// ¿El servicio nativo está vivo? (para elegir RESUME vs START en la APK).
function nativeServiceRunning() {
  const b = nativeAudio();
  if (!b || typeof b.getAudioState !== 'function') return false;
  const d = parseBridgeResponse(b.getAudioState());
  return !!(d && d.serviceRunning);
}
function nativeFixedToneState() {
  const b = nativeAudio();
  if (!b || typeof b.getAudioState !== 'function') return false;
  const d = parseBridgeResponse(b.getAudioState());
  return d?.serviceRunning && isProtectedFixedTone(d.base, d.beat) ? d : null;
}
function nativeFixedToneSession() { return Boolean(nativeFixedToneState()); }
function nativeLegacyFixedToneSession() { const d = nativeFixedToneState(); return Boolean(d && isLegacyFixedTone(d.base, d.beat)); }
function syncNativeAudioRetune() {
  const b = nativeAudio();
  if (!b) return;
  // P5.6 (H3) — RETUNE NUNCA significa START: la configuración no puede crear
  // reproducción (violaría la jerarquía de comandos). El retune se envía tal
  // cual; si el servicio no está vivo, el lado nativo lo descarta (guard
  // serviceAlive) y el próximo START lleva los parámetros completos.
  // R2 — coalescido: una ráfaga de cambios de estado/portadora/frecuencia
  // entrega SOLO el último retune al servicio (el fn lee currentParams() en
  // el momento del envío, así que gana el último valor de la ráfaga).
  nativeCmdCoalescer.schedule('retune', () => {
    const nb = nativeAudio();
    if (!nb) return;
    const p = currentParams();
    if (isLegacyFixedTone(p.base, p.beat)) return;
    if (isFixedTone(p.base, p.beat) && (!fixedToneAuthorized || premiumCheckPending || !getAccessToken())) return;
    if (premiumCheckPending && nativeFixedToneSession()) return;
    if (nb.retuneBackgroundAudio) nb.retuneBackgroundAudio({ base: p.base, beat: p.beat, wave: p.wave });
  });
}
function syncNativeAudioStop() {
  const b = nativeAudio();
  // P5.1 — STOP de un servicio inactivo es no-op en la APK: no se crea audio
  // para detenerlo (el estado de la UI ya se alinea con el evento nativo).
  if (b) {
    if (nativeStopCommand({ serviceRunning: nativeServiceRunning() }) === 'stop') b.stopBackgroundAudio();
  } else if (simulation.audio && simulation.audio.masterGain) {
    // Al volver a la web (no-APK) o al pausar, restaura el nivel web. P1 (M1):
    // se cancela la automation pendiente ANTES de fijar el valor — una rampa
    // residual (fade-in del start, recoverFade del watchdog) pisa el valor
    // asignado y puede dejar el motor web audible sobre el nativo.
    const ctx = simulation.audio.ctx;
    restoreMasterGain(simulation.audio.masterGain, volumeLevel, ctx ? ctx.currentTime : 0);
  }
}
// ── P4-B — re-sincronización UI ↔ servicio nativo tras navegar ──────────────
// Navegar dentro de la APK (otra página, back/forward) recarga el JavaScript
// pero NO detiene el audio: el servicio nativo lo sostiene aparte. Sin esto la
// UI volvería a mostrar "Comenzar sesión" con el audio sonando (mentira de
// estado) y un play del usuario re-arrancaría la sesión. Aquí se lee el estado
// REAL (GET_AUDIO_STATE) y, si la sesión nativa sigue en playing, la UI se
// alinea con esos parámetros SIN tocar el servicio (nunca re-START).
// Arranca el motor web MUDO (solo visualizador) sin enviar ningún comando al
// servicio nativo: aplica la sesión y cancela la rampa audible de inmediato.
function startWebVisualizerMuted(base) {
  try {
    applyAudio();
    if (simulation.audio && simulation.audio.masterGain) {
      const g = simulation.audio.masterGain.gain;
      const now = simulation.audio.ctx ? simulation.audio.ctx.currentTime : 0;
      g.cancelScheduledValues(now);
      g.setValueAtTime(0, now);
    }
    if (simulation.audio && simulation.audio.transport) {
      simulation.audio.transport.pause();
    }
  } catch (_) {
    /* sin visualizador (pestaña sin gesto previo): el audio nativo sigue */
  }
}

// Lee la sesión nativa y sincroniza la UI. Devuelve true si se alineó.
function syncUiWithNativeSession() {
  const b = nativeAudio();
  if (!b || typeof b.getAudioState !== 'function') return false;
  const data = parseBridgeResponse(b.getAudioState());
  if (!data || !data.serviceRunning) return false;
  if (isLegacyFixedTone(data.base, data.beat)) { syncNativeAudioStop(); return false; }
  const fixed = isFixedTone(data.base, data.beat);
  if (fixed && (!fixedToneAuthorized || premiumCheckPending || !getAccessToken())) return false;
  if (data.playbackState !== 'playing' && !(fixed && data.playbackState === 'paused')) return false;
  // Alinear la UI a la sesión REAL (frecuencias, onda, volumen).
  const base = typeof data.base === 'number' && data.base > 0 ? data.base : null;
  const beat = Number.isFinite(data.beat) && data.beat >= 0 ? data.beat : null;
  const wave = typeof data.wave === 'string' && data.wave ? data.wave : null;
  const vol = typeof data.volume === 'number' && data.volume >= 0 && data.volume <= 1 ? data.volume : null;
  const customState = STATES.find((s) => s.custom);
  if (isFixedTone(base, beat)) {
    const fixedState = STATES.find(s => s.id === FIXED_TONE_ID);
    if (fixedState) selectState(fixedState, { restoreNative: true });
  } else if (base && customState) {
    selectState(customState);
    customBase.value = String(Math.round(base * 10) / 10);
    if (beat != null) setCustomBeat(beat);
    if (wave) selectedWave = wave;
    syncWaveButtons();
    syncCarrierChips();
    updateCustomPanel();
    updateCarrierWarning();
    updateCustomLabels();
  }
  if (vol !== null) {
    volumeLevel = vol;
    volume.value = String(vol);
    if (volumeLabel) volumeLabel.textContent = `${Math.round(vol * 100)}%`;
  }
  if (playing || (fixed && data.playbackState === 'paused')) return true;
  // Marcar la sesión como ACTIVA sin re-arrancar el servicio nativo: solo la
  // UI y el visualizador web (mudo). El estado real lo sigue poseyendo el SO.
  playing = true;
  sessionStartTime = Date.now();
  setSessionActive(true);
  meter.start(true);
  lifecycle.transition('start');
  audioState.transition('system_play', { reason: 'page-reload-sync' });
  // R1 — tras el resync con sesión nativa activa, la máquina debe llegar a
  // PLAYING igual que en start() y en el evento vyneural:audioplayback:
  // sin esto la UI quedaba en INITIALIZING para siempre (forense R1).
  audioState.transition('started', { reason: 'engine-running' });
  sessionLog.reset();
  sessionLog.start({
    state: selected.name,
    band: selected.band,
    base: currentParams().base,
    beat: currentParams().beat,
    wave: selectedWave,
    condition: EXP_CONDITION_TO_SESSION[expCondition] || 'BINAURAL',
  });
  playBtn.classList.add('playing');
  playBtn.innerHTML = ICONS.pause;
  playBtn.setAttribute('aria-label', tUI('Pausar sesión','Pause session'));
  updateStatus();
  armTimer();
  saveSession();
  // P4-B — el proveedor REAL de la sesión restaurada es el servicio nativo:
  // la UI no debe declarar 'none' con audio sonando (mentira de estado).
  // Mutear el motor web ANTES de declarar el proveedor: si no, el invariante
  // (native ⇒ web mudo) se evalúa contra la ganancia VIEJA que traía el motor
  // web de antes de este resync (bug real, visto en vivo: "¡doble motor de
  // audio detectado!" al tocar Play desde el widget de medios del sistema,
  // que fuerza a la WebView a primer plano y dispara este resync).
  startWebVisualizerMuted(base);
  setAudioProvider('native');
  ilog('playback', 'ui-resynced-from-native');
  return true;
}

// Capacidades fusionadas (web + nativo) para la UI de permisos y diagnóstico.
function mergedCapabilities() {
  return mergePlatformCapabilities({
    web: probeCapabilities({
      notificationSupported: notificationSupported(),
      notificationPermission: notificationSupported() ? Notification.permission : null,
      mediaSessionSupported: MEDIA_SESSION != null,
      mediaSessionActive: playing,
      wakeLockSupported: 'wakeLock' in navigator,
      wakeLockActive: !!(_wakeLock && !_wakeLock.released),
      pushSupported: 'PushManager' in window && 'serviceWorker' in navigator,
      // Estado REAL del backend (consultado en initBackendIfConfigured): sin
      // sesión o sin consulta todavía, configured=false — la API exista no
      // basta (notification-capabilities.js).
      pushConfigured: !!(getCachedPushStatus() && getCachedPushStatus().configured),
      iosNeedsInstall: iosNeedsInstall(),
    }),
    native: nativeBridge.getState(),
    // Entorno real: el UA clasifica (desktop/ios/android-browser), pero las
    // capacidades nativas SOLO las concede el handshake del bridge (§8).
    env: { ua: navigator.userAgent, bridgePresent: nativeBridge.present },
  });
}

// ── Monitor de ciclo de vida e integridad de sesión (P5/P19/P20) ────────────
// El estado del ciclo de vida lo decide la máquina pura AppLifecycle a partir
// de eventos reales (visibilitychange + ctx.onstatechange), nunca de
// suposiciones sobre la pestaña. El registro de eventos guarda cada cambio
// con su audioTime para reconstruir la sesión y calcular su integridad.
const lifecycle = new AppLifecycle();
// P2 Fase 1 — el audio tiene su PROPIO estado, independiente de la UI: ningún
// evento visual (menú, scroll, HUD, diagnóstico, pestañas) puede transicionarlo.
const audioState = new AudioStateMachine();
const sessionLog = new ExperimentEventLog({
  audioTime: () => (simulation.audio.ctx ? simulation.audio.ctx.currentTime : 0),
});
window.__lifecycle = lifecycle;
window.__audioState = audioState;
window.__sessionLog = sessionLog;
// Hook de diagnóstico (solo lectura): estado real del motor para CI y para
// verificación en dispositivo (conteo de osciladores, contexto, RMS,
// transporte y elemento).
window.__audioProbe = () => ({
  ctx: simulation.audio.ctx,
  stats: simulation.audio.getAudioStats(),
  transport: simulation.audio.transport ? simulation.audio.transport.getState() : null,
});

// ── Instrumentación en vivo (HUD + /diagnostico) ───────────────────────────
// Registro de interferencias de audio/plataforma (ctx, visibilidad, foco
// nativo, wake lock, media session, fullscreen) y métricas de rendimiento
// del bucle de dibujo. Se exponen en window.__interferenceLog / window.__perf
// y alimentan el HUD de la home (tecla D) y la página /diagnostico.
const __interferenceLog = [];
const __MAX_ILOG = 40;
function ilog(kind, detail) {
  __interferenceLog.push({
    kind,
    detail,
    at: Date.now(),
    audioTime: simulation.audio.ctx ? +simulation.audio.ctx.currentTime.toFixed(2) : 0,
  });
  if (__interferenceLog.length > __MAX_ILOG) __interferenceLog.shift();
}
window.__interferenceLog = __interferenceLog;
window.__interferenceLogPush = ilog;
// P5.4 — instrumentación causal: cada acción de reproducción queda en un
// anillo con timestamp/source/estados (espejo del anillo nativo
// Diagnostics.trace) para responder "¿qué componente emitió el primer PLAY?"
// si reaparece la reproducción fantasma.
const causalLog = createCausalLog();
window.__causalLog = causalLog;
function traceCausal(action, source = '', extra = {}) {
  return causalLog.push({
    action,
    source,
    from: audioState ? audioState.state : null,
    playing,
    provider: audioProvider,
    native: !!nativeAudio(),
    ...extra,
  });
}
window.__traceCausal = traceCausal;
// Evento nativo (APK): cambios de audio focus del shell (llamada, otro audio…).
window.addEventListener('vyneural:audiofocus', (e) => {
  const label = e.detail && e.detail.state ? e.detail.state : 'event';
  ilog('focus', label);
  traceCausal('NATIVE_FOCUS_EVENT', label);
  if (label === 'GAIN') audioState.transition('focus_gain', { reason: 'audio-focus' });
  else if (label === 'DUCK') audioState.transition('focus_duck', { reason: 'audio-focus' });
  else if (label === 'LOSS_TRANSIENT' || label === 'LOSS') {
    audioState.transition('focus_loss', { reason: label.toLowerCase() });
  } else if (label === 'UNKNOWN') {
    // P2 — UNKNOWN es un estado EXPLÍCITO y visible (nunca pérdida genérica
    // silenciosa): interrupción defensiva; la APK aplica pausa + watchdog.
    audioState.transition('focus_loss', { reason: 'unknown-focus' });
  }
});
// Evento nativo (APK): cambios de reproducción desde los controles del SO
// (lock screen, notificación, Bluetooth). La UI de la WebView NUNCA inventa
// estado: se sincroniza con lo que el servicio nativo realmente hizo.
window.addEventListener('vyneural:audioplayback', (e) => {
  if (jamUsesWebAudio) return;
  const state = e.detail && e.detail.state ? e.detail.state : 'event';
  ilog('playback', state);
  traceCausal('NATIVE_PLAYBACK_EVENT', state);
  if (state === 'paused' && playing) pauseUiOnly();
  else if (state === 'stopped') {
    audioState.transition('system_stop', { reason: 'lock-screen' });
    if (playing) stop(false);
  } else if (state === 'playing') {
    audioState.transition('system_play', { reason: 'lock-screen' });
    audioState.transition('started', { reason: 'engine-running' });
    if (!playing) resumeSession('lock-screen');
  }
});
// Evento nativo (APK): adelantar/retroceder la frecuencia desde los controles
// del SO (skip/seek de la MediaSession). El motor NATIVO ya retuneó; la UI de
// la WebView se re-sincroniza (nunca inventa estado, nunca re-arranca audio).
window.addEventListener('vyneural:audiofreq', (e) => {
  if (jamUsesWebAudio) return;
  const d = (e.detail || {});
  const base = typeof d.base === 'number' && d.base >= 60 && d.base <= 400 ? d.base : null;
  const beat = typeof d.beat === 'number' && d.beat >= 0 && d.beat <= 499 ? d.beat : null;
  if (base == null) return;
  ilog('audiofreq', `native→${base}Hz/${beat}`);
  traceCausal('NATIVE_FREQ_EVENT', `${base}/${beat}`);
  const customState = STATES.find((s) => s.custom);
  if (!customState) return;
  selectState(customState);
  setCarrierFamily('personalizado');
  customBase.value = String(Math.round(base * 10) / 10);
  if (beat != null) setCustomBeat(beat);
  updateCustomLabels();
  updateStatus();
  updateCarrierWarning();
  // Solo el proveedor WEB retunea (el nativo ya lo hizo): si el motor web
  // está sonando, se re-afina en vivo sin cortar la sesión.
  if (playing && providerLabel() === 'WEB') simulation.audio.retune(currentParams());
  saveSession();
  updateUrl();
});
document.addEventListener('fullscreenchange', () => {
  ilog('fullscreen', document.fullscreenElement ? 'enter' : 'exit');
});

// ── Guardia UI → audio (P2 Fase 9) ──────────────────────────────────────────
// Instrumenta TODOS los caminos de interacción (click, scroll, orientación,
// resize, apertura de menú/HUD/modal) y verifica que NINGUNO cambie el estado
// de audio salvo los controles explícitos de audio. Si un evento UI detuviera
// la sesión (el bug histórico "el audio se corta al interactuar"), queda
// registrado con event/ts/before/after en __uiAudioGuard y se marca WARN —
// nunca se aplica un workaround sin ver la causa.
const __uiAudioGuard = [];
window.__uiAudioGuard = __uiAudioGuard;
// Controles que SÍ pueden modificar el audio por diseño.
const AUDIO_CONTROL_HINTS = [
  'play-btn',
  'volume',
  'custom-base',
  'custom-beat',
  'carrier-options',
  'wave-options',
  'custom-wave-options',
  'viz-switch',
  'timer-options',
  'ambient-options',
  'ambient-volumes',
  'exp-condition',
  'exp-run',
];
function guardUiEvent(kind, target) {
  // Sin sesión activa no hay nada que proteger.
  if (audioState.state === 'IDLE' || audioState.state === 'STOPPED' || audioState.state === 'ERROR') return;
  const before = audioState.state;
  const el = target && target.nodeType === 1 ? target.closest('button,input,select,[id]') : null;
  const id = el ? String(el.id || el.className || el.tagName || '') : '';
  const expected = AUDIO_CONTROL_HINTS.some((c) => id.includes(c));
  // El estado se lee tras el tick del evento (los handlers ya corrieron).
  setTimeout(() => {
    const after = audioState.state;
    const changed = before !== after;
    __uiAudioGuard.push({ kind, ts: Date.now(), id: id || null, before, after, changed, expected });
    if (__uiAudioGuard.length > 60) __uiAudioGuard.shift();
    if (changed) {
      ilog('ui-guard', `${kind}:${id || '?'}:${before}→${after}`);
      if (!expected) {
        console.warn('[vyneural] ¡evento UI cambió el estado de audio!', { kind, id, before, after });
      }
    }
  }, 80);
}
document.addEventListener('click', (e) => guardUiEvent('click', e.target), true);
document.addEventListener('pointerdown', (e) => guardUiEvent('touch', e.target), true);
document.addEventListener('scroll', (e) => guardUiEvent('scroll', e.target), { capture: true, passive: true });
window.addEventListener('orientationchange', () => guardUiEvent('orientation', null));
let _resizeT = null;
window.addEventListener('resize', () => {
  clearTimeout(_resizeT);
  _resizeT = setTimeout(() => guardUiEvent('resize', null), 200);
});

// Métricas del bucle de dibujo (EMA) + memoria del heap JS.
const __perf = { fps: 0, frameMs: 0, emaFrameMs: 0, lastT: performance.now(), memoryMB: 0 };
window.__perf = __perf;
function perfTick() {
  const now = performance.now();
  const dt = now - __perf.lastT;
  __perf.lastT = now;
  __perf.frameMs = dt;
  __perf.emaFrameMs = __perf.emaFrameMs ? __perf.emaFrameMs * 0.9 + dt * 0.1 : dt;
  __perf.fps = __perf.emaFrameMs > 0 ? 1000 / __perf.emaFrameMs : 0;
  if (performance.memory) __perf.memoryMB = Math.round(performance.memory.usedJSHeapSize / 1048576);
}
// Estado real del AudioContext como fuente de verdad: iOS al bloquear y la
// pérdida de audio focus suspenden el contexto sin disparar visibilitychange.
simulation.audio.onCtxStateChange = (state) => {
  ilog('ctx', state);
  if (!playing) return;
  lifecycle.transition('ctx', { ctxState: state, visible: !document.hidden, playing });
  if (state === 'suspended') {
    sessionLog.suspend({ reason: 'ctx-suspended' });
  } else if (state === 'running') {
    // Si estábamos volviendo (RETURNING), completar la transición real.
    if (lifecycle.state === 'RETURNING') lifecycle.transition('resume', { resumeOk: true });
    sessionLog.recover({ reason: 'ctx-running' });
  }
};

// ---------------------------------------------------------------- Iconos SVG
// Reemplazan a los emojis: iconos de trazo (estilo Lucide) que heredan el
// color del texto (currentColor) y escalan con el tamaño de fuente (.ico).
function icon(paths) {
  return `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}
const ICONS = {
  meditacion: icon('<circle cx="12" cy="4.5" r="2.5"/><path d="M12 7.5c-2.2 0-3.8 1.5-3.8 3.4 0 1.4.5 2.3 1.3 2.8L8 18.5h8l-1.5-4.8c.8-.5 1.3-1.4 1.3-2.8 0-1.9-1.6-3.4-3.8-3.4z"/><path d="M8.5 18.5 6 21M15.5 18.5 18 21"/>'),
  sueno: icon('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>'),
  relajacion: icon('<path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/>'),
  concentracion: icon('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>'),
  energia: icon('<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>'),
  creatividad: icon('<path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3z"/><path d="M19 3v4M17 5h4"/>'),
  aprendizaje: icon('<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12.5V17c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.5"/><path d="M22 10v5"/>'),
  schumann: icon('<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>'),
  'sueno-ligero': icon('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/><path d="M18 2.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>'),
  profundidad: icon('<path d="M12 3v13"/><path d="m6.5 11.5 5.5 5.5 5.5-5.5"/><path d="M5 21h14"/>'),
  calma: icon('<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>'),
  intuicion: icon('<path d="M6 3h12l4 6-10 13L2 9z"/><path d="M11 3 8 9l4 13 4-13-3-6"/><path d="M2 9h20"/>'),
  lucidez: icon('<path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.3h6c0-1 .4-1.8 1-2.3A7 7 0 0 0 12 2z"/>'),
  alerta: icon('<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>'),
  memoria: icon('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>'),
  armonia: icon('<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>'),
  despertar: icon('<path d="M12 2v8"/><path d="m8 6 4-4 4 4"/><path d="m4.93 10.93 1.41 1.41"/><path d="m19.07 10.93-1.41 1.41"/><path d="M16 18a4 4 0 0 0-8 0"/><path d="M2 18h2"/><path d="M20 18h2"/><path d="M22 22H2"/>'),
  foco: icon('<circle cx="12" cy="12" r="9"/><path d="M22 12h-4M6 12H2M12 6V2M12 22v-4"/>'),
  renovacion: icon('<path d="M7 20h10"/><path d="M12 20v-8"/><path d="M12 12C12 8.5 9.5 6.5 5.5 6.5c0 3.5 2.5 5.5 6.5 5.5z"/><path d="M12 9c0-2.5-1.5-4.5-4.5-5 0 2.5 1.5 4.5 4.5 5z"/>'),
  silencio: icon('<path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/>'),
  vitalidad: icon('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>'),
  vision: icon('<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>'),
  'gamma-60': icon('<path d="M2 12h4l3-8 4 16 3-8h6"/>'),
  'gamma-100': icon('<path d="M2 12h3l2-6 4 12 3-10 2 4h6"/>'),
  estudio: icon('<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>'),
  paz: icon('<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><path d="M9 9h.01M15 9h.01"/>'),
  equilibrio: icon('<path d="M12 4v17"/><path d="M8 21h8"/><path d="M4 7h16"/><path d="M4 7a3 3 0 0 0 6 0"/><path d="M14 7a3 3 0 0 0 6 0"/>'),
  gateway: icon('<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36z"/>'),
  hemisync: icon('<circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/>'),
  'solfeggio963': icon('<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>'),
  personalizado: icon('<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3"/><path d="M1 14h6M9 8h6M17 16h6"/>'),
  // Iconos de la interfaz
  headphones: icon('<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>'),
  music: icon('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'),
  sparkle: icon('<path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z"/>'),
  grid: icon('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>'),
  volume: icon('<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>'),
  clock: icon('<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>'),
  history: icon('<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>'),
  leaf: icon('<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>'),
  droplet: icon('<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>'),
  tree: icon('<path d="M12 2l-4.5 8h3L6 18h12l-4.5-8h3z"/><path d="M12 18v3"/>'),
  bird: icon('<path d="M16 7h.01"/><path d="M3.4 18H12a8 8 0 0 0 8-8V7a4 4 0 0 0-7.28-2.3L2 20"/><path d="m20 7 2 .5-2 .5"/><path d="M10 18v3"/><path d="M14 17.75V21"/><path d="M7 18a6 6 0 0 0 3.84-10.61"/>'),
  sliders: icon('<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3"/><path d="M1 14h6M9 8h6M17 16h6"/>'),
  alert: icon('<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/>'),
  heart: icon('<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>'),
  play: icon('<polygon points="6 3 20 12 6 21 6 3"/>'),
  pause: icon('<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>'),
  star: icon('<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>'),
  share: icon('<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/>'),
  alarm: icon('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>'),
  expand: icon('<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>'),
  compress: icon('<path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/>'),
};

// Inject icons from ICONS into each PROFILE so the card renderer has `profile.icon`
PROFILES.forEach(p => { p.icon = ICONS[p.iconKey] || ''; });
const STATES = PROFILES;

// ---------------------------------------------------------------- DOM
const grid = document.getElementById('states-grid');
const goalFilter = document.getElementById('goal-filter');
const playBtn = document.getElementById('play-btn');
const volume = document.getElementById('volume');
const volumeLabel = document.getElementById('volume-label');
const timerOptions = document.getElementById('timer-options');
const timerDisplay = document.getElementById('timer-display');
const immersiveTimer = document.getElementById('immersive-timer');
const ambientOptions = document.getElementById('ambient-options');
const customPanel = document.getElementById('custom-panel');
const customBase = document.getElementById('custom-base');
const customBaseLabel = document.getElementById('custom-base-label');
const customBeat = document.getElementById('custom-beat');
const customBeatLabel = document.getElementById('custom-beat-label');
const waveOptions = document.getElementById('wave-options');
const customWaveOptions = document.getElementById('custom-wave-options');
const statusName = document.getElementById('status-name');
const statusFreqs = document.getElementById('status-freqs');
const statusState = document.getElementById('status-state');
const legendLeft = document.getElementById('legend-left');
const legendRight = document.getElementById('legend-right');
const legendBeat = document.getElementById('legend-beat');
const canvas = document.getElementById('visualizer');
const ctx2d = canvas.getContext('2d');

// ---------------------------------------------------------------- Estado de la app
let selected = STATES[0];
let fixedTonePrevious = null;
// Una respuesta Premium tardía no debe sustituir una selección más reciente,
// ni dar acceso después de un cambio de cuenta.
let selectionRevision = 0;
let premiumAuthRevision = 0;
let premiumCheckPending = true;
let fixedToneAuthorized = false;
const needsPremiumState = (state) => Boolean(state && (state.custom || state.premiumOnly));
let activeSnapshot = null;
let snapshotOrigin = null;
let playbackGrowth = null;
let sessionActions = null;
let inJam = () => false;
let toggleJam = () => {};
let playing = false;
let volumeLevel = 0.6;
let timerMinutes = 0;
let timerEnd = 0;
let timerInterval = null;
// Remanente del temporizador congelado al pausar (lock screen / API): un play
// posterior reanuda la cuenta donde quedó, como YouTube, en vez de reiniciar.
let pausedRemainingMs = null;
let accentColor = STATES[0].color;
let sessionStartTime = 0;
let emitPlayback = () => {};
let firstMeasureTimer = 0;
function audioBand() {
  const beat = currentParams().beat;
  if (!(beat > 0)) return 'player';
  return beat < 4 ? 'delta' : beat < 8 ? 'theta' : beat < 13 ? 'alpha' : beat < 30 ? 'beta' : 'gamma';
}
const meter = createMeter(() => {
  try {
    const bridge = nativeAudio();
    if (bridge) return parseBridgeResponse(bridge.getAudioState())?.renderedSeconds;
    return volumeLevel > 0 ? simulation.audio.ctx?.currentTime : undefined;
  } catch { return undefined; }
}, (kind, id, seconds) => {
  if (kind === 'started') {
    emitPlayback = sessionSignal();
    playbackGrowth = snapshotOrigin;
    if (snapshotOrigin?.kind === 'session_repeated') {
      snapshotOrigin = null;
      updateUrl();
    }
  }
  try {
    emitPlayback(kind, audioBand(), '', id, seconds);
    if (seconds > 0 && playbackGrowth) {
      emitPlayback(playbackGrowth.kind, playbackGrowth.source, '', playbackGrowth.shareId || id);
      playbackGrowth = null;
    }
  } catch { /* El audio tiene prioridad. */ }
},
secureUuid);
setInterval(() => meter.tick(), 30000);
window.addEventListener('pagehide', () => meter.tick());
document.addEventListener('visibilitychange', () => meter.tick());
// Android Activity resume is delivered on window; DOM visibilitychange is
// not guaranteed by the WebView. Sample only the existing rendered clock.
window.addEventListener('vyneural:resumed', () => {
  if (typeof window.AndroidBridgeNative?.postMessage === 'function') meter.tick();
});
// Reset measured attribution promptly after login/logout, instead of dropping future audio.
document.addEventListener('vyneural:auth', () => meter.tick());
let sessionAmbient = []; // ambientes activos al iniciar la sesión (para el resumen)
let fading = false;
// Colores del visualizador (se inicializan aquí para que estén disponibles
// desde el arranque; selectState los actualiza al elegir estado).
let LANE_LEFT_COLOR = '#60a5fa';
let LANE_RIGHT_COLOR = '#f472b6';
let LANE_LEFT_COLOR_RGB = [96, 165, 250];
let LANE_RIGHT_COLOR_RGB = [244, 114, 182];
let ACCENT_RGB = [167, 139, 250];
// Copias SUAVIZADAS (EMA, τ≈0.7s) de los RGB de arriba: las que de verdad
// lee el visualizador cuadro a cuadro (auditoría de transiciones). Los RGB
// "target" de arriba se actualizan al instante en selectState() (los chips/
// swatches de la UI sí deben reflejar el estado nuevo de inmediato) pero
// pasarlos directo al render pintaba un salto de color duro en las gotas/la
// placa con cada cambio de estado — mismo criterio que visBase/visBeat, que
// ya suavizan la frecuencia pero nunca el color.
let ACCENT_RGB_VIS = [167, 139, 250];
let LANE_LEFT_COLOR_RGB_VIS = [96, 165, 250];
let LANE_RIGHT_COLOR_RGB_VIS = [244, 114, 182];
const breathingGuide = wireBreathing({
  playback: () => ({ playing, active: sessionStartTime > 0 }),
  onChange: () => { saveSession(); updateUrl(); },
  colors: () => [LANE_LEFT_COLOR, accentColor, LANE_RIGHT_COLOR],
});

// ---------------------------------------------------------------- Persistencia local
// Todo queda en localStorage (sin servidores ni cuentas): la sesión (último
// estado, volumen, ambientes y temporizador), los favoritos y el historial
// de sesiones.
const LS_SESSION = 'ob-session-v1';
const LS_FAVS = 'ob-favs-v1';
const LS_HISTORY = 'ob-history-v1';
function canShowAutomaticOffer() {
  return automaticOfferEligible(sanitizeHistory(lsGet(LS_HISTORY, [])),
    Boolean(window.AndroidBridge || window.AndroidBridgeNative));
}


function lsGet(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v == null ? fallback : v;
  } catch (_) {
    return fallback;
  }
}
function lsSet(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (_) {
    /* almacenamiento no disponible */
  }
}

let lastSessionSnapshot = normalizeSnapshot(lsGet(LAST_SESSION_KEY, null));

function captureSessionSnapshot() {
  const p = currentParams();
  const layerVolumes = {};
  document.querySelectorAll('#ambient-volumes input').forEach(input => {
    layerVolumes[input.dataset.type] = parseFloat(input.value);
  });
  const step = seq?.steps?.[seq.index];
  return normalizeSnapshot({
    state: activeSnapshot?.state || selected.id,
    name: step?.name || activeSnapshot?.name || selected.name,
    base: p.base, beat: p.beat, wave: p.wave,
    condition: expCondition,
    breathing: breathingGuide.get(),
    duration: step?.dur || timerMinutes * 60,
    volume: volumeLevel, ambient: [...ambientTypes], ambientVolume: ambientVolumeLevel, layerVolumes,
  });
}

function rememberLastSession() {
  const snapshot = captureSessionSnapshot();
  if (!snapshot || isFixedToneSnapshot(snapshot)) return;
  lastSessionSnapshot = snapshot;
  lsSet(LAST_SESSION_KEY, snapshot);
}

function refreshSessionActions() {
  sessionActions?.refresh({ last: lastSessionSnapshot, busy: playing || sessionStartTime > 0, active: activeSnapshot });
}

let lampColor = null;
let lampMoving = true;
initLampColor({
  onChange: value => { lampColor = value; },
  onMotionChange: value => { lampMoving = value; },
  onError: showToast,
});

// LUMI — mascota del reproductor, visible siempre que su toggle del menú ⋯
// esté activo. `ui/lumi-mascot.js` elige el motor por su cuenta (3D real por
// import() dinámico cuando el hardware da, sprite 2D mientras carga y como
// respaldo permanente); la API que se usa aquí abajo es la misma en los dos
// casos y el reproductor no distingue cuál está vivo.
const lumi = wireLumi();

// ---------------------------------------------------------------- Portadora
// La portadora (f1) es ortogonal al estado: el estado define el Δf (latido)
// y la portadora define la frecuencia base. Así cualquier combinación es
// posible (p. ej. Beta + 136,1 Hz) sin multiplicar los presets fijos.
// CARRIER_BASE/scaleCarrier viven en core/carrier.js — compartidos con el
// panel "Personalizar" de itinerarios (rutina.js) para que ambos escalen
// exactamente igual.
const LS_CARRIER = 'ob-carrier-v1';
let carrier = lsGet(LS_CARRIER, 'estandar');
if (!(carrier in CARRIER_BASE)) carrier = 'estandar';
const carrierOptions = document.getElementById('carrier-options');
const carrierWarning = document.getElementById('carrier-warning');

let favorites = new Set(sanitizeFavorites(lsGet(LS_FAVS, [])));
const accountInvites = wireAccountInvites(favorites.size);
const appReview = wireAppReview();

// ---------------------------------------------------------------- Tarjetas
// Los estados se organizan por objetivo (Dormir, Meditar, Relajarse…):
// enfoque de usuario en vez de bandas técnicas, con encabezado por grupo.
const GOALS = [
  { id: 'dormir', label: 'Dormir', emoji: '😴', stateIds: ['sueno', 'sueno-ligero', 'profundidad', 'renovacion'], tagline: 'Descanso profundo' },
  { id: 'meditar', label: 'Meditar', emoji: '🧘', stateIds: ['meditacion', 'intuicion', 'silencio', 'paz', 'equilibrio'], tagline: 'Calma y conexión' },
  { id: 'relajarse', label: 'Relajarse', emoji: '🌿', stateIds: ['relajacion', 'calma', 'armonia', 'despertar'], tagline: 'Suelta el estrés' },
  { id: 'concentrarse', label: 'Concentrarse', emoji: '🧠', stateIds: ['concentracion', 'energia', 'creatividad', 'lucidez', 'alerta', 'foco', 'vitalidad', 'estudio'], tagline: 'Foco y productividad' },
  { id: 'aprender', label: 'Aprender', emoji: '📚', stateIds: ['aprendizaje', 'memoria', 'vision', 'gamma-60', 'gamma-100'], tagline: 'Memoria y retención' },
  { id: 'especiales', label: 'Especiales', emoji: '✨', stateIds: ['schumann', 'schumann-armonico', 'gateway', 'hemisync', 'solfeggio396', 'solfeggio417', 'solfeggio528', 'solfeggio639', 'solfeggio741', 'solfeggio852', 'solfeggio963', 'especial-432', 'especial-111', 'especial-174', 'especial-285', 'especial-3737', 'personalizado'], tagline: 'Resonancias únicas y a tu medida' },
];
const goalOf = (s) => GOALS.find((g) => g.stateIds.includes(s.id)) || GOALS[1];

// Construye la rejilla en grupos (sección con encabezado + sub-rejilla).
const groups = GOALS.map((goal) => {
  const section = document.createElement('section');
  section.className = 'state-group';
  section.dataset.goal = goal.id;
  section.innerHTML = `<h3 class="state-group-title"><span class="sgt-emoji">${goal.emoji}</span><span class="sgt-name">${staticText(goal.label)}</span><span class="sgt-tagline">${staticText(goal.tagline)}</span></h3>`;
  const sub = document.createElement('div');
  sub.className = 'grid';
  section.appendChild(sub);
  grid.appendChild(section);
  return { goal, section, sub };
});

// The current filter exposes only a subset of presets. Keep every stable card
// identity and ordering, but construct the richer DOM only when it is actually
// displayed by that filter. No timer, idle callback, or viewport-dependent catalog.
const cards = STATES.map((s) => {
  const card = document.createElement('button');
  card.className = 'card filtered-out';
  card.dataset.id = s.id;
  groups.find((g) => g.goal.id === goalOf(s).id).sub.appendChild(card);
  return card;
});
const hydratedCards = new WeakSet();
function hydrateCard(card, s) {
  if (hydratedCards.has(card)) return;
  const fav = favorites.has(s.id);
  // Las dos frecuencias del estado: una por oído (base y base + latido).
  const f1 = Math.round(s.base * 10) / 10;
  const f2 = Math.round((s.base + s.beat) * 10) / 10;
  card.innerHTML = `
    <span class="card-star${fav ? ' fav' : ''}" role="button" tabindex="0" aria-label="${tUI('Marcar '+s.name+' como favorito','Mark '+profileTitle(s)+' as favorite')}" aria-pressed="${fav}">${ICONS.star}</span>
    <span class="card-icon" style="color:${s.color}">${s.icon}</span>
    <span class="card-name">${profileTitle(s)}</span>
    <span class="card-band">${s.fixedTone ? tUI("Estéreo · 4 Hz", "Stereo · 4 Hz") : s.band}</span>
    <span class="card-freqs">${f1} Hz · ${f2} Hz</span>
    <span class="card-desc">${profileDescription(s)}</span>
  `;
  card.addEventListener('click', () => requestStateSelection(s));
  const star = card.querySelector('.card-star');
  star.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleFav(s, star);
  });
  star.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      toggleFav(s, star);
    }
  });
  hydratedCards.add(card);
}

// Marca o desmarca un estado como favorito (persistente en localStorage).
function toggleFav(state, starEl) {
  if (favorites.has(state.id)) favorites.delete(state.id);
  else favorites.add(state.id);
  lsSet(LS_FAVS, [...favorites]);
  accountInvites.updateFavorites(favorites.size);
  // Espejo en la nube (aditivo, nunca bloquea): si hay sesión, el favorito
  // viaja al backend y aparece en /cuenta y en otros dispositivos.
  const nowFav = favorites.has(state.id);
  if (nowFav) {
    syncFavoriteToCloud({
      stateId: state.id,
      name: state.name,
      base: state.base,
      beat: state.beat,
      band: state.band,
      wave: typeof selectedWave === 'string' ? selectedWave : 'sine',
    }).catch(() => {});
  } else {
    syncUnfavoriteFromCloud(state.id).catch(() => {});
  }
  if (starEl) {
    starEl.classList.toggle('fav', favorites.has(state.id));
    starEl.setAttribute('aria-pressed', String(favorites.has(state.id)));
  }
  // Si estamos filtrando por favoritos, actualizar la rejilla al momento.
  const activeChip = goalFilter.querySelector('.band-chip.active');
  if (activeChip && activeChip.dataset.goal === 'favs') applyGoalFilter('favs');
}

// Guarda la sesión actual (último estado, volumen, ambientes, temporizador,
// forma de onda, valores personalizados y filtro) para recuperarla al volver
// a la página. Se llama en cada cambio y también antes de cerrar la pestaña.
function saveSession() {
  const layerVolumes = {};
  document.querySelectorAll('#ambient-volumes input').forEach((i) => {
    layerVolumes[i.dataset.type] = parseFloat(i.value);
  });
  const activeChip = goalFilter ? goalFilter.querySelector('.band-chip.active') : null;
  lsSet(LS_SESSION, {
    state: selected.id,
    volume: volumeLevel,
    ambient: [...ambientTypes],
    ambientVolume: ambientVolumeLevel,
    layerVolumes,
    timer: timerMinutes,
    wave: selectedWave,
    breathing: breathingGuide.get(),
    // Valores del panel personalizado: sin esto, la base y el ritmo
    // personalizados se perdían al recargar.
    custom: {
      base: loadedCustomBase ?? parseFloat(customBase ? customBase.value : NaN),
      beat: loadedCustomBeat ?? parseFloat(customBeat ? customBeat.value : NaN),
    },
    // Filtro activo de la rejilla (Dormir, Meditar, Favoritos…).
    goal: activeChip ? activeChip.dataset.goal : 'destacados',
  });
  breathingGuide.sync();
  refreshSessionActions();
}

// Persiste el último estado también al cerrar u ocultar la pestaña, para no
// perder los cambios hechos justo antes de irse (aunque el navegador cierre).
window.addEventListener('beforeunload', () => {
  if (playing) rememberLastSession();
  saveSession();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    if (playing) rememberLastSession();
    saveSession();
  }
  // P2 Fase 1: el fondo/foreground ES un evento de audio (la WebView se
  // pausa), pero no detiene la sesión: PLAYING → BACKGROUND (sigue sonando).
  if (document.visibilityState === 'hidden') {
    audioState.transition('app_background', { reason: 'visibility' });
  } else {
    audioState.transition('app_foreground', { reason: 'visibility' });
  }
});

function hexToRgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

// Mezcla dos colores hex (t = 0 → a, t = 1 → b).
function mixHex(hexA, hexB, t) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const c = [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}

// Única ruta para selecciones externas (tarjetas, teclado, historial,
// MediaSession y API de control). Las transiciones internas de una rutina,
// recordatorios y restauración nativa mantienen sus contratos existentes.
function requestStateSelection(state) {
  if (inJam()) { showToast(tUI('Edita la configuraci\u00f3n desde Jam.','Edit configuration in Jam.')); return false; }
  if (!state) return false;
  const revision = ++selectionRevision;
  const authRevision = premiumAuthRevision;
  if (!needsPremiumState(state)) {
    selectState(state);
    return true;
  }
  if (!getAccessToken()) {
    const auth = window.__vyneuralAuth;
    if (auth && typeof auth.open === 'function') auth.open('login');
    return false;
  }
  return isPremiumUser({ requireVerified: Boolean(state.fixedTone) }).then((premium) => {
    if (revision !== selectionRevision || authRevision !== premiumAuthRevision || !getAccessToken()) return false;
    if (premium) {
      premiumCheckPending = false;
      if (state.fixedTone) fixedToneAuthorized = true;
      selectState(state);
      return true;
    }
    resetIfNotEligible(false);
    const message = state.custom
      ? tUI('Personalizar tu propia frecuencia es parte de Vyneural Premium.','Customize your own frequency with Vyneural Premium.')
      : `"${profileTitle(state)}" ${tUI("es parte de Vyneural Premium.","is part of Vyneural Premium.")}`;
    openPremiumRequired(message);
    return false;
  });
}

function selectState(state, { restoreNative = false } = {}) {
  selectionRevision++;
  activeSnapshot = null;
  snapshotOrigin = null;
  // Solo al ENTRAR a Personalizado desde otro estado se resetea la
  // portadora a 'personalizado' (arranque limpio, sin heredar una familia
  // rara de otro estado). Antes se evaluaba contra `state` después de ya
  // haber pisado `selected`, así que volver a llamar selectState() con
  // Personalizado YA activo (re-tocar la tarjeta, cargar una frecuencia
  // guardada) SIEMPRE reseteaba — pisando en silencio una familia (963 Hz,
  // Solfeggio, etc.) que el usuario ya había elegido para afinar el slider.
  const enteringCustom = state.custom && !selected.custom;
  const leavingCustom = selected.custom && !state.custom;
  const enteringFixed = state.fixedTone && !selected.fixedTone;
  const leavingFixed = selected.fixedTone && !state.fixedTone;
  if (enteringFixed) fixedTonePrevious = { carrier, wave: selectedWave, condition: expCondition, volume: volumeLevel, changedVolume: restoreNative };
  selected = state;
  lumi.setGoal(goalOf(state).id);
  if (enteringFixed) {
    carrier = 'estandar'; selectedWave = 'sine';
    if (!restoreNative) setVolume(Math.min(volumeLevel, FIXED_TONE_INITIAL_LEVEL), { fixedEntry: true });
  } else if (leavingFixed && fixedTonePrevious) {
    carrier = fixedTonePrevious.carrier; selectedWave = fixedTonePrevious.wave;
  }
  if (enteringCustom && carrier !== 'personalizado') {
    carrier = 'personalizado';
    syncCarrierChips();
  }
  // Simétrico a lo de arriba: al SALIR de Personalizado hacia un preset, si
  // la portadora seguía en 'personalizado' (el usuario nunca la cambió a una
  // familia real mientras ajustaba el slider) queda huérfana — reportado en
  // vivo que el panel "Ajusta tu frecuencia" se quedaba pegado (lo muestra
  // también cuando carrier==='personalizado', sin importar el estado, ver
  // updateCustomPanel) y ningún chip de portadora quedaba marcado (el chip
  // "Personalizado" ya no es una opción clickeable). Si el usuario SÍ eligió
  // una familia real estando en Personalizado, carrier no es 'personalizado'
  // acá y este bloque no toca nada — esa elección se respeta en el preset.
  if (leavingCustom && carrier === 'personalizado') {
    carrier = 'estandar';
    syncCarrierChips();
  }
  cards.forEach((c) => c.classList.toggle('selected', c.dataset.id === state.id));
  accentColor = state.color;
  ACCENT_RGB = hexToRgb(state.color);
  document.documentElement.style.setProperty('--accent', state.color);
  document.documentElement.style.setProperty('--accent-soft', hexToRgba(state.color, 0.16));
  // Las tres gotas adoptan la paleta del estado: frecuencia 1 se tiñe hacia
  // azul, frecuencia 2 hacia rosa, y el cerebro usa el color del estado.
  // Así cada frecuencia se ve distinta en las gotas al cambiar de estado.
  LANE_LEFT_COLOR = mixHex(state.color, '#60a5fa', 0.5);
  LANE_RIGHT_COLOR = mixHex(state.color, '#f472b6', 0.5);
  LANE_LEFT_COLOR_RGB = hexToRgb(LANE_LEFT_COLOR);
  LANE_RIGHT_COLOR_RGB = hexToRgb(LANE_RIGHT_COLOR);
  updateCustomPanel();
  updateStatus();
  updateCarrierWarning();
  
  // Set the profile on the simulation engine
  const { base, beat } = currentParams();
  simulation.setProfile(state, base, beat);
  if (enteringFixed || leavingFixed) {
    setExpCondition(enteringFixed ? 'binaural' : fixedTonePrevious?.condition || 'binaural');
    if (playing) simulation.audio.setWave(selectedWave);
    syncCarrierChips(); syncWaveButtons();
    if (leavingFixed) {
      if (fixedTonePrevious && !fixedTonePrevious.changedVolume) setVolume(fixedTonePrevious.volume);
      fixedTonePrevious = null;
    }
    // Alarma todavía no soporta el tono fijo (fuera de alcance por ahora).
    // Guardar y Jam sí lo soportan: Guardar verifica Premium reforzado
    // (requireVerified) en session-actions.js; Jam solo puede CREARSE con
    // este tono si capture() ya ve fixedToneAuthorized=true (mismo gate),
    // y el backend (jams.py) impide reconfigurar o transferir el control a
    // un invitado sin Premium — ver T4 del plan de ampliación.
    for (const id of ['alarm-btn']) {
      const button = document.getElementById(id);
      if (button) {
        button.disabled = Boolean(state.fixedTone);
        if (state.fixedTone) button.title = tUI('Este preset fijo solo está disponible en Especiales Premium.', 'This fixed preset is available in Premium Specials only.');
        else button.removeAttribute('title');
      }
    }
  }

  // P5.6 (H1) — en la APK el estado seleccionado también retunea el motor
  // NATIVO en vivo: antes solo cambiaba la UI y el sonido seguía en el estado
  // anterior hasta el próximo START (divergencia UI↔nativo). También cubre
  // PAUSADO-pero-vivo (bug real reportado en vivo): pausar no detiene el
  // servicio nativo (por diseño, para poder reanudar la MISMA sesión) — si
  // el usuario cambiaba de preset en pausa, el servicio seguía con la
  // frecuencia vieja cargada y el próximo play mandaba RESUME (retomar lo
  // cargado), no un retune, así que sonaba la sesión anterior.
  // syncNativeAudioRetune() ya es seguro sin reproducir (el lado nativo lo
  // descarta si el servicio no está vivo; retune() en BinauralToneEngine.kt
  // solo actualiza target base/beat, nunca toca gain/estado de reproducción).
  if (!restoreNative && (playing || nativeServiceRunning())) syncNativeAudioRetune();

  // Registro de eventos: el cambio de estímulo queda documentado (P19), solo
  // durante una sesión activa (seleccionar estados sin sesión es ruido).
  if (playing) {
    sessionLog.note('stimulusChanged', {
      state: state.name,
      band: state.band,
      base: currentParams().base,
      beat: currentParams().beat,
    });
  }
  
  if (playing) {
    applyAmbient();
  }
  saveSession();
  updateUrl();
}

// Único punto de verdad para forzar la portadora a una familia (normalmente
// 'personalizado', al cargar un Hz absoluto desde fuera del picker de
// presets: bridge nativo, itinerario, frecuencia guardada sin receta) y
// disparar el mismo par de sync/update que cada call-site repetía a mano.
// Consolidación de la auditoría 2026-08-29 (fix de portadora huérfana,
// commit 83f23b7): `carrier` es estado module-scope mutado desde ~10 sitios
// distintos sin una función reductora única — un futuro cambio en uno de
// ellos podía reintroducir la misma clase de bug sin que se note. No cambia
// el comportamiento observable de ningún call-site, solo el número de
// lugares que hay que tocar si este par vuelve a cambiar.
function setCarrierFamily(family) {
  carrier = family;
  syncCarrierChips();
  updateCustomPanel();
}

// ---------------------------------------------------------------- Audio
function currentParams() {
  if (selected.fixedTone) return { base: FIXED_TONE_HZ, beat: FIXED_TONE_BEAT, wave: 'sine', volume: volumeLevel };
  if (activeSnapshot) return { base: activeSnapshot.base, beat: activeSnapshot.beat, wave: selectedWave, volume: volumeLevel };
  // El estado Personalizado también pasa por carrierBaseFor (core/carrier.js):
  // la propia base dialada es su "base propia" a escalar, así que elegir una
  // familia de portadora (Solfeggio/Ancestral/Schumann/Estándar 220) SÍ
  // retona lo que armaste a mano, igual que con cualquier preset — antes el
  // slider era la única fuente de verdad y los chips de portadora quedaban
  // muertos (marcaban "activo" pero no afectaban el sonido) en este estado.
  // El resto delega igual en carrierBaseFor, que hace el mismo escalado
  // proporcional para las familias fijas (solfeggio/solfeggio963/ancestral)
  // y los casos literales (schumann/estandar220/personalizado).
  // loadedCustomBase (frecuencia guardada activa) manda sobre el slider
  // cuando está seteada — ver su declaración para el porqué.
  const ownBase = loadedCustomBase != null ? loadedCustomBase : parseFloat(customBase.value);
  const base = selected.custom
    ? carrierBaseFor(carrier, ownBase, ownBase)
    : carrierBaseFor(carrier, selected.base, ownBase);
  const beat = selected.custom
    ? loadedCustomBeat ?? parseFloat(customBeat.value)
    : (selected.stimulus ? selected.stimulus.beat : 10);
  const wave = selectedWave;
  return { base, beat, wave, volume: volumeLevel };
}

function applyAudio() {
  const { base, ...audioOptions } = currentParams();
  simulation.start(base, audioOptions);
  applyAmbient();
}

function applyAmbient() {
  if (!playing) return;
  ambient.attach(simulation.audio.ctx, simulation.audio.masterGain);
  ambient.syncToEngine(simulation.audio);
  ambient.setVolume(ambientVolumeLevel);
  // Las capas activas coinciden con los botones elegidos y la respiración
  // queda alineada a la fase del latido (mismo reloj que las ondas).
  ambient.applySet(ambientTypes, currentParams().beat, simulation.audio.getBeatEpoch());
}

// Cancel only a definitively failed NEW local session before the listening
// meter starts. No stop() call: that would command the native service and
// could create history, a completion offer, or alter an existing session.
function rollbackNewStart(native = false) {
  try {
    // Native-owned web audio is permanently muted; its existing pause path
    // tears down that visualizer quickly, without sending a native command.
    if (native) simulation.pause();
    else simulation.stop();
  } catch {
    // Restore the controller even if a local cleanup fails.
    simulation.isPlaying = false;
  }
  try { ambient.stopAll(); } catch { /* no active layers */ }
  if (native) {
    try { muteWebForNative(); } catch { /* no audible web transport */ }
  }
  playing = false;
  sessionStartTime = 0;
  sessionAmbient = [];
  sessionLog.reset();
  clearTimeout(firstMeasureTimer);
  disarmTimer();
  disarmSeqTimer();
  timerDisplay.classList.add('hidden');
  setSessionActive(false);
  setAudioProvider('none');
  lifecycle.transition('stop');
  audioState.transition('error', { reason: 'start-failed' });
  playBtn.classList.remove('playing');
  playBtn.innerHTML = ICONS.play;
  playBtn.setAttribute('aria-label', tUI('Comenzar sesión','Start session'));
  updateStatus();
  showToast('No pudimos iniciar la reproducción. Puedes volver a intentarlo.');
  return false;
}

// Arranca la sesión (nueva o reanudada desde una pausa). Con resume=true la
// sesión y su registro continúan: no se reinicia el temporizador, el reloj de
// pared ni el log experimental (el play posterior a una pausa de lock screen
// retoma la MISMA sesión, como YouTube — no empieza una nueva).
function start({ resume = false, source = 'ui-play' } = {}) {
  // El deep link o la última sesión pueden haber preparado un estado
  // Premium antes de recibir la respuesta de la cuenta. No arrancar una
  // sesión nueva mientras se verifica. El gesto de play continúa siendo
  // sincrónico (WebAudio/iOS); nunca se arranca audio desde el callback.
  // Si el SO ya posee una sesión nativa, no romper su resincronización.
  // A running or paused native fixed tone is not proof of entitlement.
  // Block new START/RESUME until this account's gate resolves.
  if (nativeLegacyFixedToneSession()) { syncNativeAudioStop(); return false; }
  const fixedParams = currentParams();
  if (!selected.fixedTone && isProtectedFixedTone(fixedParams.base, fixedParams.beat)) {
    showToast(tUI('Selecciona 3737 Hz desde Especiales Premium.', 'Select 3737 Hz from Premium Specials.'));
    return false;
  }
  if ((selected.fixedTone || nativeFixedToneSession()) &&
      (!fixedToneAuthorized || premiumCheckPending || !getAccessToken())) {
    if (!premiumCheckPending) resetIfNotEligible(false);
    showToast('Comprobando tu acceso Premium. Intenta reproducir en un momento.');
    return false;
  }
  if (premiumCheckPending && needsPremiumState(selected) && !nativeServiceRunning()) {
    showToast('Comprobando tu acceso Premium. Intenta reproducir en un momento.');
    return false;
  }
  const reportStartFailure = createPlaybackStartFailureReporter(source, playbackStartFailed);
  const safeNewRollback = canRollbackNewStart({source,wasPlaying:playing,previousSessionStart:sessionStartTime});
  if (!(window.AudioContext || window.webkitAudioContext)) {
    // Definitive web preflight failure: no graph or session was started.
    // Native provider has not been called; do not misclassify its outcome.
    if (!nativeAudio()) reportStartFailure('audio_web');
    showToast('Tu navegador no soporta reproducción de audio. Probá actualizarlo o usar otro navegador.');
    return false;
  }
  // La condición experimental elegida se aplica a la sesión nueva (el motor
  // la lee al construir sus fuentes; en vivo setExpCondition la reconstruye).
  if (simulation && simulation.audio) simulation.audio.setCondition(expCondition);
  // `playing` se marca antes de applyAudio(): applyAmbient() depende de él
  // para crear las capas de ambiente al arrancar la sesión.
  playing = true;
  // `resume` NO alcanza para distinguir "sesión nueva" de "reanudar una
  // pausa": resumeSession() (el botón play normal, tanto el primer play de
  // la sesión como cualquier reanudación real) SIEMPRE llama
  // start({resume:true}) — solo el quickstart de bienvenida (LS_QUICK, una
  // vez por navegador) llama start() con resume:false. `freshSession` es la
  // señal correcta: sessionStartTime en 0 significa que no hay una sesión
  // en curso de verdad, sea cual sea el valor de `resume`. Sin esto,
  // sessionStartTime/sessionAmbient/sessionLog nunca se inicializaban fuera
  // del quickstart — recordHistory() no registraba NINGUNA sesión para un
  // usuario recurrente (bug real, confirmado con un play/stop de prueba: el
  // historial quedaba vacío), el resumen de sesión mostraba "Ninguno" de
  // ambiente aunque hubiera sonido de fondo, y sessionLog.integrityText()
  // (el % de continuidad honesto) siempre devolvía null. Una pausa→resume
  // real conserva sessionStartTime (no entra acá, ya es != 0) — la duración
  // y el ambiente siguen midiéndose desde el arranque original, como
  // corresponde. `resume` sigue intacto para todo lo demás (transición de
  // audioState, comando nativo START/RESUME): eso ya se resuelve aparte por
  // si el servicio nativo está corriendo.
  const freshSession = !resume || !sessionStartTime;
  if (freshSession) {
    sessionStartTime = Date.now();
    sessionAmbient = [...ambientTypes];
  }
  const p0 = currentParams();
  const prevState = audioState.state;
  lifecycle.transition('start');
  const tr = audioState.transition(resume ? 'system_play' : 'user_play', { reason: source });
  traceCausal(resume ? 'RESUME' : 'PLAY', source, { from: prevState, to: tr ? tr.to : audioState.state, resume });
  if (freshSession) {
    // Sesión nueva = registro nuevo: si la sesión anterior terminó, se
    // descarta (start() solo se llama desde el estado detenido).
    sessionLog.reset();
    sessionLog.start({
      state: selected.name,
      band: selected.band,
      base: p0.base,
      beat: p0.beat,
      wave: p0.wave,
      condition: EXP_CONDITION_TO_SESSION[expCondition] || 'BINAURAL',
    });
  } else {
    // Continuar la sesión pausada: el log conserva la duración acumulada.
    sessionLog.resume({ source });
  }
  // Reclama la Media Session ANTES de que suene el audio: el navegador
  // asocia el controlador de notificaciones a la sesión en marcha y algunos
  // Android solo lo muestran si el metadata ya estaba asignado al empezar.
  updateMediaSession();
  try {
    applyAudio();
  } catch (error) {
    // A synchronous failure before any Web Audio context exists means this
    // web start cannot render audio. Failures after graph creation (possibly
    // already audible) and native visualizer failures are ambiguous.
    if (!nativeAudio() && !simulation.audio.ctx) {
      reportStartFailure('audio_web');
      if (safeNewRollback) return rollbackNewStart(false);
    }
    throw error; // do not assume a previously active or initialized graph failed
  }
  // P2 Fase 1 (web): el motor ya arrancó de forma síncrona dentro de este
  // gesto — transicionar a PLAYING. Antes solo el evento nativo de la APK
  // (vyneural:audioplayback) disparaba 'started', así que en la web la máquina
  // quedaba en INITIALIZING para siempre (el HUD y /diagnostico mentían). En
  // la APK es idempotente: PLAYING no acepta 'started' y se ignora.
  audioState.transition('started', { reason: 'engine-running' });
  // APK: protocolo simétrico (P5.2, contrato puro native-protocol.js) — sesión
  // nueva = 1 START; reanudación tras pausa = 1 RESUME (nunca un START
  // duplicado); reanudación del lock screen = 0 comandos (el nativo ya
  // reanudó, la web solo sincroniza).
  const nb = nativeAudio();
  if (nb) {
    // Same single status read used by nativePlayCommand, but preserve unknown
    // vs known-inactive state for rollback. Never terminate native audio here.
    const serviceBefore = typeof nb.getAudioState === 'function' ? parseBridgeResponse(nb.getAudioState()) : null;
    const cmd = nativePlayCommand({ resume, source, serviceRunning: Boolean(serviceBefore?.serviceRunning) });
    if (cmd === 'resume') {
      if (nativePlayRefused(syncNativeAudioResume(), 'RESUME_BACKGROUND_AUDIO')) reportStartFailure('audio_native');
    } else if (cmd === 'start') {
      if (nativePlayRefused(syncNativeAudioStart(), 'START_BACKGROUND_AUDIO')) {
        reportStartFailure('audio_native');
        if (safeNewRollback && serviceBefore?.serviceRunning === false) return rollbackNewStart(true);
      }
    } else muteWebForNative();
  } else {
    // Ancla de medios: registra la pestaña como reproducción ante el SO para
    // que el controlador del reproductor aparezca y el AudioContext no se
    // suspenda al cambiar de app o bloquear la pantalla (mismo gesto de
    // usuario que play). En la APK NO se usa: la MediaSession la posee el
    // servicio nativo (P5.3 — la WebView solo dibuja).
    startAnchor();
  }
  setSessionActive(true);
  meter.start(freshSession);
  clearTimeout(firstMeasureTimer);
  // Un primer muestreo temprano registra sesiones breves antes del heartbeat de 30 s.
  firstMeasureTimer = setTimeout(() => meter.tick(), 5000);
  setAudioProvider(nb ? 'native' : 'web');
  playBtn.classList.add('playing');
  playBtn.innerHTML = ICONS.pause;
  playBtn.setAttribute('aria-label', tUI('Pausar sesión','Pause session'));
  updateStatus();
  armTimer();
  // Rutina secuencial: el countdown del paso actual corre solo con play
  // (reanuda donde quedó tras una pausa; nunca arranca sin gesto).
  if (seq) armSeqTimer();
  rememberLastSession();
  saveSession();
  // Permisos: notificaciones + WakeLock en el mismo gesto del usuario (play).
  // WakeLock impide que el SO interrumpa el audio al bloquear la pantalla.
  requestMediaNotificationPermission();
  // WakeLock ya se adquiere dentro de requestMediaNotificationPermission → requestAllPermissions.
  // En iPhone el controlador del reproductor solo aparece si la PWA está
  // instalada; se avisa una sola vez para que el usuario lo sepa.
  if (iosNeedsInstall() && !lsGet('vyneural_ios_hint', false)) {
    lsSet('vyneural_ios_hint', true);
    showToast('💡 Para controlar el reproductor desde la pantalla de bloqueo, instala Bineural: Compartir → Añadir a pantalla de inicio.');
  }
}

// stop(withSummary): el resumen se muestra cuando la sesión termina por el
// temporizador (endSession), no al pausar manualmente.
// ---- Ancla de medios --------------------------------------------------------
// Elemento <audio> mudo en bucle que registra la pestaña como reproducción de
// medios ante el SO: en Android hace que Chrome muestre el controlador del
// reproductor en las notificaciones y NO suspenda el AudioContext al cambiar
// de app (evita la interferencia al moverse por el celular); en iOS (PWA
// instalada) habilita los controles en la pantalla de bloqueo. El sonido real
// sigue saliendo por el AudioContext; el ancla es silencio.
let audioAnchor = null;
function startAnchor() {
  // En modo directo el ancla muda mantiene los controles de MediaSession.
  // En modo 'element' los registra el propio <audio> de la sesión.
  const transport = simulation.audio.transport;
  if (transport && transport.mode === 'element') return;
  if (!audioAnchor) {
    try {
      audioAnchor = createSilentAudio(); // pista larga (ANCHOR_SECONDS=8 s)
      // Adjunto al DOM (oculto) por robustez: algunos navegadores exigen que
      // el elemento esté en el documento para reproducir de forma fiable.
      audioAnchor.style.display = 'none';
      audioAnchor.setAttribute('aria-hidden', 'true');
      audioAnchor.setAttribute('tabindex', '-1');
      document.body.appendChild(audioAnchor);
    } catch (_) {
      audioAnchor = null;
    }
  }
  if (!audioAnchor) return;
  const p = audioAnchor.play();
  if (p && typeof p.catch === 'function') p.catch(() => {});
}
function stopAnchor() {
  if (audioAnchor) {
    try {
      audioAnchor.pause();
    } catch (_) {
      /* sin ancla */
    }
  }
}

function stop(withSummary) {
  if (playing && sessionStartTime) rememberLastSession();
  clearTimeout(firstMeasureTimer);
  meter.end(!!withSummary);
  traceCausal('STOP', withSummary ? 'timer-complete' : 'user-stop', {
    from: audioState.state,
  });
  syncNativeAudioStop();
  setAudioProvider('none');
  stopAnchor();
  simulation.stop();
  ambient.stopAll();
  releaseWakeLock(); // liberar pantalla activa al pausar
  playing = false;
  playBtn.classList.remove('playing');
  playBtn.innerHTML = ICONS.play;
  playBtn.setAttribute('aria-label', tUI('Comenzar sesión','Start session'));
  updateStatus();
  disarmTimer();
  disarmSeqTimer();
  const summary = withSummary ? captureSessionSummary() : null;
  recordHistory();
  setSessionActive(false);
  void showIdleOffer(isPremiumUser, canShowAutomaticOffer());
  saveSession();
  // Cierre sincronizado (P31): audio, UI, MediaSession, timer y registro de
  // eventos quedan alineados; nunca dejan MediaSession en 'playing' con la
  // UI en stop.
  lifecycle.transition('stop');
  audioState.transition('user_stop', { reason: withSummary ? 'completed' : 'ui-stop' });
  sessionLog.stop({ reason: withSummary ? 'completed' : 'stopped' });
  if (summary) showSessionSummary(summary);
}

// El gating de Premium (custom/premiumOnly, ver el click de la tarjeta más
// arriba) solo se chequeaba al SELECCIONAR el estado — si el Premium vencía
// a mitad de una sesión ya iniciada, esta seguía sonando indefinidamente en
// un estado que ya no debería estar disponible. Reconsulta periódica
// (mismo orden que el TTL de 30s de isPremiumUser, ver premium-gate.js) que
// solo actúa cuando de verdad hace falta: sesión reproduciendo Y en un
// estado gateado. isPremiumUser() ya devuelve `true` ante un error de red
// (nunca castiga a quien ya pagó por una caída pasajera) — acá solo se
// corta si el backend confirma explícitamente que ya no es premium.
setInterval(async () => {
  const fixedNative = nativeFixedToneSession();
  if (!playing && !fixedNative) return;
  if (!(selected.custom || selected.premiumOnly) && !fixedNative) return;
  const authRevision = premiumAuthRevision;
  const premium = await isPremiumUser({requireVerified: Boolean(selected.fixedTone || fixedNative)});
  if (authRevision !== premiumAuthRevision || premium ||
      (!needsPremiumState(selected) && !nativeFixedToneSession())) return;
  showToast('⚠️ Tu Premium terminó: la sesión se detuvo.');
  // Mismo reductor que el resto del gating (ver resetIfNotEligible): detiene,
  // vuelve al preset gratis Y limpia una rutina en curso. Antes esto se
  // repetía a mano acá sin la parte de la rutina, así que una rutina quedaba
  // viva tras el corte y su próximo paso volvía a entrar a Personalizado.
  resetIfNotEligible(false, { announceSeq: false });
}, 60000);

// Pausa real (lock screen / notificación / botón de la app): congela el motor
// y el temporizador (remanente guardado en pausedRemainingMs) SIN terminar la
// sesión — no se registra historial ni se resetea el reloj. En la APK el
// motor nativo ya quedó en pausa (evento vyneural:audioplayback): aquí solo
// se sincroniza la UI y el visualizador web (mudo), sin reenviar STOP al
// servicio, así un play posterior retoma la MISMA sesión nativa.
function pauseSession(source = 'lock-screen') {
  if (inJam() && source !== 'jam' && source !== 'lock-screen') {
    showToast('Controla la reproducción desde Jam.');
    return;
  }
  clearTimeout(firstMeasureTimer);
  meter.pause();
  if (!playing) return;
  rememberLastSession();
  // P5.2 — protocolo simétrico: la pausa de la UI/teclado/API también pausa el
  // servicio nativo (antes solo se sincronizaba la UI y el motor nativo seguía
  // sonando con la UI en pausa). Si la pausa viene del lock screen el servicio
  // YA pausó (evento vyneural:audioplayback): 0 comandos, solo sincronizar.
  const nb = nativeAudio();
  if (nb && nb.pauseBackgroundAudio && nativePauseCommand({ source }) === 'pause') nb.pauseBackgroundAudio();
  // Congelar la cuenta regresiva donde está (YouTube): al reanudar se restaura.
  pausedRemainingMs = timerEnd ? Math.max(0, timerEnd - Date.now()) : null;
  const prevState = audioState.state;
  const tr = audioState.transition('system_pause', { reason: source });
  traceCausal('PAUSE', source, { from: prevState, to: tr ? tr.to : audioState.state });
  simulation.pause();
  ambient.stopAll();
  stopAnchor();
  playing = false;
  playBtn.classList.remove('playing');
  playBtn.innerHTML = ICONS.play;
  playBtn.setAttribute('aria-label', tUI('Comenzar sesión','Start session'));
  updateStatus();
  disarmTimer();
  // Congelar el countdown del paso actual de la rutina (igual que el
  // temporizador global): un play posterior reanuda el mismo paso.
  if (seq) {
    seq.remainingMs = seq.stepEnd ? Math.max(0, seq.stepEnd - Date.now()) : seq.remainingMs;
    seq.stepEnd = 0;
  }
  disarmSeqTimer();
  lifecycle.transition('stop');
  sessionLog.pause({ source });
  setAudioProvider('none');
  refreshSessionActions();
  ilog('playback', 'ui-paused');
}

// Alias histórico del evento nativo de la APK (vyneural:audioplayback).
function pauseUiOnly() {
  pauseSession('lock-screen');
}

// Reanuda la sesión pausada donde quedó (misma sesión, mismo temporizador).
// Si no había una pausa activa (p. ej. sesión detenida), arranca una nueva.
function resumeSession(source = 'lock-screen') {
  if (inJam() && source !== 'jam') {
    showToast('Controla la reproducción desde Jam.');
    return;
  }
  if (playing) return;
  const rem = pausedRemainingMs;
  pausedRemainingMs = null;
  if (start({ resume: true, source }) === false) {
    pausedRemainingMs = rem;
    return;
  }
  // Restaurar la cuenta regresiva congelada (solo si sigue habiendo
  // temporizador; si el usuario lo cambió a ∞ durante la pausa, queda ∞).
  if (rem != null && timerMinutes > 0 && rem > 1000) {
    timerEnd = Date.now() + rem;
  }
  ilog('playback', 'ui-resumed');
}

// ---------------------------------------------------------------- Historial
// Registra la sesión terminada (estado, duración real y fecha) en
// localStorage y refresca el resumen del día.
function recordHistory() {
  if (!sessionStartTime) return;
  const seconds = meter.seconds();
  if (!seconds) { sessionStartTime = 0; return; }
  const durMin = Math.max(1, Math.round(seconds / 60));
  const rec = {
    id: selected.id,
    name: activeSnapshot?.name || selected.name,
    band: selected.band,
    min: durMin, seconds,
    ts: Date.now(),
  };
  const h = sanitizeHistory(lsGet(LS_HISTORY, []));
  h.push(rec);
  lsSet(LS_HISTORY, h.slice(-50));
  sessionStartTime = 0;
  updateHistory();
  document.dispatchEvent(new CustomEvent('vyneural:session-recorded'));
}

// El historial vive en el botón con forma de reloj (esquina superior
// izquierda del visualizador): solo el icono, y el resumen del día se
// muestra como tooltip. La lista completa está en el modal.
function historyDuration(seconds) {
  const minutes = Math.floor(seconds / 60);
  return minutes ? minutes + ' min ' + seconds % 60 + ' s' : seconds + ' s';
}

function updateHistory() {
  const btn = document.getElementById('history-btn');
  if (!btn) return;
  btn.innerHTML = ICONS.history;
  const h = sanitizeHistory(lsGet(LS_HISTORY, []));
  const today = h.filter((r) => new Date(r.ts).toDateString() === new Date().toDateString());
  if (today.length) {
    const hm = historyDuration(today.reduce((a, r) => a + (r.seconds ?? r.min * 60), 0));
    btn.setAttribute('aria-label', `Historial de sesiones · ${hm} hoy`);
    btn.title = `Historial de sesiones · ${hm} hoy`;
  } else {
    btn.setAttribute('aria-label', 'Historial de sesiones');
    btn.title = 'Historial de sesiones';
  }
}

function openHistory() {
  renderHistory();
  showProgress(sanitizeHistory(lsGet(LS_HISTORY, [])), isPremiumUser, 'history-progress');
  document.getElementById('history-modal').classList.remove('hidden');
}

function closeHistory() {
  document.getElementById('history-modal').classList.add('hidden');
}

function renderHistory() {
  const h = sanitizeHistory(lsGet(LS_HISTORY, []));
  const todayEl = document.getElementById('history-today');
  const list = document.getElementById('history-list');
  const empty = document.getElementById('history-empty');
  const today = h.filter((r) => new Date(r.ts).toDateString() === new Date().toDateString());
  if (today.length) {
    const hm = historyDuration(today.reduce((a, r) => a + (r.seconds ?? r.min * 60), 0));
    todayEl.classList.remove('hidden');
    todayEl.innerHTML = `${ICONS.clock} Hoy: <b>${hm}</b> de práctica · ${today.length} ${today.length === 1 ? 'sesión' : 'sesiones'}`;
  } else {
    todayEl.classList.add('hidden');
  }
  list.innerHTML = '';
  if (!h.length) {
    empty.classList.remove('hidden');
    return;
  }
  empty.classList.add('hidden');
  [...h].reverse().forEach((r) => {
    const li = document.createElement('li');
    const d = new Date(r.ts);
    const state = STATES.find((s) => s.id === r.id);
    const when =
      d.toLocaleDateString('es', { day: 'numeric', month: 'short' }) +
      ' · ' +
      d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
    li.innerHTML = `
      <span class="hl-icon" style="color:${state ? state.color : 'var(--accent)'}">${state ? state.icon : ICONS.history}</span>
      <span class="hl-main"><b>${escapeHtml(r.name)}</b><small>${escapeHtml(r.band)} · ${when}</small></span>
      <span class="hl-min">${historyDuration(r.seconds ?? r.min * 60)}</span>
    `;
    li.addEventListener('click', () => {
      const st = STATES.find((s) => s.id === r.id);
      closeHistory();
      if (st) requestStateSelection(st);
    });
    list.appendChild(li);
  });
}

// Abrir/cerrar el panel de historial.
document.getElementById('history-btn').addEventListener('click', openHistory);
document.getElementById('history-close').addEventListener('click', closeHistory);
document.getElementById('history-modal').addEventListener('click', (e) => {
  if (e.target === document.getElementById('history-modal')) closeHistory();
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && moreMenu && !moreMenu.classList.contains('hidden')) {
    closeMoreMenu();
  } else if (e.key === 'Escape' && !document.getElementById('history-modal').classList.contains('hidden')) {
    closeHistory();
  } else if (e.key === 'Escape' && !document.getElementById('summary-modal').classList.contains('hidden')) {
    closeSessionSummary();
  } else if (e.key === 'Escape' && !document.getElementById('experiment-modal').classList.contains('hidden')) {
    closeExperiment();
  } else if (e.key === 'Escape' && !document.getElementById('permissions-modal').classList.contains('hidden')) {
    closePermissions();
  }
});

// ---------------------------------------------------------------- Respaldo de datos
// Exporta e importa todos los datos de la app (preferencias, favoritos,
// historial y alarmas) en un archivo JSON. Así los datos
// sobreviven a un cambio de dispositivo o a un navegador que borra el
// almacenamiento local. Es la capa final de la persistencia local.
const BACKUP_KEYS = [
  'ob-session-v1', // sesión (estado, volumen, ambientes, valores, filtro)
  'ob-favs-v1', // estados favoritos
  'ob-history-v1', // historial de sesiones
  'ob-carrier-v1', // portadora elegida
  'ob-viz-v1', // visualizador elegido (gotas / cimática)
  'ob-quickstart-v1', // inicio rápido ya visto
  'ob-install-v1', // banner de instalación cerrado
  // El consentimiento de estadísticas es por dispositivo, no viaja con respaldos.
  'vyneural_alarms', // recordatorios de sesión
];

function backupPayload() {
  const data = { app: 'vyneural', version: 1, exportedAt: new Date().toISOString(), keys: {} };
  for (const key of BACKUP_KEYS) {
    try {
      const raw = localStorage.getItem(key);
      if (raw != null) data.keys[key] = raw;
    } catch {
      /* sin almacenamiento disponible */
    }
  }
  return data;
}

function downloadBackup() {
  const data = backupPayload();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `vyneural-respaldo-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  setBackupStatus('✅ Respaldo descargado. Guardalo en un lugar seguro.', 'ok');
}

function importBackup(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!data || data.app !== 'vyneural' || !data.keys || typeof data.keys !== 'object') {
        throw new Error('formato inválido');
      }
      let restored = 0;
      for (const [key, raw] of Object.entries(data.keys)) {
        if (!BACKUP_KEYS.includes(key)) continue;
        try {
          localStorage.setItem(key, String(raw));
          restored++;
        } catch {
          /* ignorar claves que no se puedan escribir */
        }
      }
      setBackupStatus(
        restored > 0
          ? `✅ Se restauraron ${restored} bloques de datos. Recargamos la página para aplicarlos.`
          : '⚠️ El respaldo no contenía datos reconocibles de Vyneural.',
        'ok',
      );
      if (restored > 0) setTimeout(() => location.reload(), 1400);
    } catch {
      setBackupStatus('⚠️ No pudimos leer ese archivo: no parece un respaldo de Vyneural.', 'err');
    }
  };
  reader.onerror = () => setBackupStatus('⚠️ No pudimos leer el archivo. Intentá de nuevo.', 'err');
  reader.readAsText(file);
}

const backupExport = document.getElementById('backup-export');
const backupImport = document.getElementById('backup-import');
const backupFile = document.getElementById('backup-file');
const backupStatus = document.getElementById('backup-status');

function setBackupStatus(msg, kind) {
  if (!backupStatus) return;
  backupStatus.textContent = msg;
  backupStatus.dataset.kind = kind || 'ok';
  backupStatus.classList.remove('hidden');
  clearTimeout(setBackupStatus._t);
  setBackupStatus._t = setTimeout(() => backupStatus.classList.add('hidden'), 7000);
}

if (backupExport) backupExport.addEventListener('click', downloadBackup);
if (backupImport && backupFile) {
  backupImport.addEventListener('click', () => backupFile.click());
  backupFile.addEventListener('change', () => {
    if (backupFile.files && backupFile.files[0]) importBackup(backupFile.files[0]);
    backupFile.value = '';
  });
}

// ---------------------------------------------------------------- Resumen de sesión
// Al terminar una sesión por el temporizador se muestra un resumen con la
// duración real, la frecuencia usada y el ambiente que sonó.
const summaryModal = document.getElementById('summary-modal');
const AMBIENT_NAMES = { lluvia: 'Lluvia', rio: 'Río', bosque: 'Bosque', pajaros: 'Pájaros', oceano: 'Océano', fuego: 'Fuego' };

function captureSessionSummary() {
  const elapsed = meter.seconds();
  const p = currentParams();
  const amb = sessionAmbient.map((t) => AMBIENT_NAMES[t] || t);
  return {
    elapsed,
    freq: `${activeSnapshot?.name || selected.name} · ${p.base} / ${+(p.base + p.beat).toFixed(1)} Hz · ${selected.fixedTone ? 'diferencia estéreo' : 'latido'} ${p.beat} Hz`,
    ambient: amb.length ? amb.join(' + ') : 'Ninguno',
    // Honestidad experimental (P20): si el SO interrumpió el audio, el
    // resumen lo dice en vez de fingir una sesión continua.
    integrity: sessionLog.integrityText(),
  };
}

function showSessionSummary(s) {
  showProgress(sanitizeHistory(lsGet(LS_HISTORY, [])), isPremiumUser);
  if (!summaryModal) return;
  document.getElementById('summary-duration').textContent =
    s.elapsed >= 60 ? `${Math.floor(s.elapsed / 60)} min ${s.elapsed % 60} s` : `${s.elapsed} s`;
  document.getElementById('summary-freq').textContent = s.freq;
  document.getElementById('summary-ambient').textContent = s.ambient;
  const intEl = document.getElementById('summary-integrity');
  if (intEl) intEl.textContent = s.integrity || '—';
  accountInvites.showSummary(s.elapsed);
  appReview.showSummary(s.elapsed);
  summaryModal.classList.remove('hidden');
}

function closeSessionSummary() {
  if (summaryModal) summaryModal.classList.add('hidden');
  appReview.close();
}

if (summaryModal) {
  document.getElementById('summary-close').addEventListener('click', closeSessionSummary);
  summaryModal.addEventListener('click', (e) => {
    if (e.target === summaryModal) closeSessionSummary();
  });
  document.getElementById('summary-history').addEventListener('click', () => {
    closeSessionSummary();
    openHistory();
  });
}

playBtn.addEventListener('click', () => {
  if (inJam()) { toggleJam(); return; }
  if (playing) pauseSession('ui');
  else resumeSession('ui');
});
// Estado inicial del play sobre las gotas (solo icono).
playBtn.innerHTML = ICONS.play;
playBtn.setAttribute('aria-label', tUI('Comenzar sesión','Start session'));

// ---------------------------------------------------------------- Rutina secuencial
// Reproducción de un itinerario (la rutina unificada) paso a paso: cada paso
// retunea el audio a su frecuencia y un countdown avanza al siguiente. REGLA
// DE ORO: nunca autoplay — el enlace llega configurado en pausa y el countdown
// corre SOLO con un play explícito del usuario. El estado vive en `seq`:
// { name, steps:[{name,base,beat,wave,dur}], index, stepEnd, remainingMs }.
let seq = null;
let seqTimer = null;

function disarmSeqTimer() {
  if (seqTimer) {
    clearInterval(seqTimer);
    seqTimer = null;
  }
}

function seqRemainMs() {
  if (!seq) return 0;
  if (seq.stepEnd) return Math.max(0, seq.stepEnd - Date.now());
  const step = seq.steps[seq.index];
  return seq.remainingMs != null ? seq.remainingMs : step ? step.dur * 1000 : 0;
}

function updateSeqBar() {
  const bar = document.getElementById('seq-bar');
  if (!bar) return;
  if (!seq) {
    bar.classList.add('hidden');
    return;
  }
  bar.classList.remove('hidden');
  const step = seq.steps[seq.index];
  const nameEl = document.getElementById('seq-name');
  const stepEl = document.getElementById('seq-step');
  const remainEl = document.getElementById('seq-remain');
  const fill = document.getElementById('seq-fill');
  if (nameEl) nameEl.textContent = seq.name;
  if (stepEl) stepEl.textContent = `Paso ${seq.index + 1}/${seq.steps.length}`;
  if (!step) {
    if (remainEl) remainEl.textContent = '';
    return;
  }
  const totalMs = step.dur * 1000;
  const remain = seqRemainMs();
  const secs = Math.max(0, Math.round(remain / 1000));
  if (remainEl) {
    remainEl.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')} · ${Math.round(step.base)} Hz`;
  }
  if (fill && totalMs > 0) {
    fill.style.width = `${Math.max(0, Math.min(100, (100 * remain) / totalMs))}%`;
  }
}

// Configura el paso `index` del itinerario (frecuencia, ritmo y onda) SIN
// arrancar audio: es la meta de la rutina; el play la activa (nunca autoplay).
function applySeqStep(index) {
  if (!seq) return;
  const step = seq.steps[index];
  if (!step) return;
  seq.index = index;
  seq.remainingMs = null;
  seq.stepEnd = 0;
  const customState = STATES.find((s) => s.custom);
  if (!customState) return;
  selectState(customState);
  setCarrierFamily('personalizado');
  // setCustomBase (no `customBase.value = …` a secas): el paso tiene que
  // quedar como portada EFECTIVA, no solo como posición del slider — ver el
  // porqué en la declaración de setCustomBase.
  setCustomBase(step.base);
  setCustomBeat(step.beat);
  selectedWave = step.wave;
  if (step.mix) applySnapshotSettings(step.mix, false);
  else breathingGuide.set(null, { restart: true });
  syncWaveButtons();
  updateCustomLabels();
  updateCarrierWarning();
  updateStatus();
  // En vivo: retunea el motor (web) o el servicio nativo (APK) al nuevo paso.
  if (playing) {
    const nb = nativeAudio();
    if (nb && nb.retuneBackgroundAudio) {
      // El retune de paso se entrega directo (no por el coalescer): es un
      // cambio puntual por paso, no una ráfaga de slider.
      nb.retuneBackgroundAudio({ base: step.base, beat: step.beat, wave: step.wave });
    } else {
      simulation.audio.retune(currentParams());
      applyAmbient();
    }
    sessionLog.note('seqStep', { index });
  }
  saveSession();
  updateUrl();
  updateSeqBar();
}

// Countdown del paso actual: solo corre cuando la sesión está reproduciendo.
function armSeqTimer() {
  disarmSeqTimer();
  if (!seq) return;
  const step = seq.steps[seq.index];
  if (!step) {
    clearSeq();
    return;
  }
  if (!(step.dur > 0)) {
    // Paso sin duración: no se queda colgado, avanza al siguiente (o termina).
    if (seq.steps.some((s) => s.dur > 0)) setTimeout(advanceSeq, 0);
    else clearSeq();
    return;
  }
  const totalMs = step.dur * 1000;
  // Reanuda donde quedó tras una pausa (like the global timer) o arranca
  // el paso completo en el primer play.
  const remain = seq.remainingMs != null && seq.remainingMs <= totalMs ? seq.remainingMs : totalMs;
  seq.remainingMs = remain;
  seq.stepEnd = Date.now() + remain;
  seqTimer = setInterval(tickSeq, 250);
  tickSeq();
}

function tickSeq() {
  if (!seq) return;
  const remain = Math.max(0, seq.stepEnd - Date.now());
  seq.remainingMs = remain;
  updateSeqBar();
  if (remain <= 0) advanceSeq();
}

function advanceSeq() {
  if (!seq) return;
  disarmSeqTimer();
  if (seq.index >= seq.steps.length - 1) {
    // Último paso: termina la sesión con el resumen (como el temporizador).
    const doneName = seq.name;
    clearSeq();
    if (playing) endSession();
    else showToast(`✅ ${doneName}: completada`);
    return;
  }
  applySeqStep(seq.index + 1);
  armSeqTimer();
}

function clearSeq() {
  disarmSeqTimer();
  seq = null;
  updateSeqBar();
}

const seqCancelBtn = document.getElementById('seq-cancel');
if (seqCancelBtn) {
  seqCancelBtn.addEventListener('click', () => {
    // Cancelar la rutina: se detiene la sesión y se limpia la secuencia.
    const wasPlaying = playing;
    clearSeq();
    if (wasPlaying) stop(false);
  });
}

// ---------------------------------------------------------------- Volumen
// Aplica un nivel de volumen compartido por el slider de las gotas y el del
// modo girado.
function setVolume(v, { fixedEntry = false } = {}) {
  if (selected.fixedTone && fixedTonePrevious && !fixedEntry) fixedTonePrevious.changedVolume = true;
  const muting = (volumeLevel > 0) !== (parseFloat(v) > 0);
  if (muting) meter.tick();
  volumeLevel = parseFloat(v);
  if (muting) meter.tick();
  volume.value = String(volumeLevel);
  if (volumeLabel) volumeLabel.textContent = `${Math.round(volumeLevel * 100)}%`;
  // APK: el nivel real lo aplica el servicio nativo (la web está muda); no
  // tocar el masterGain web o se desmutea y suena doble tono.
  // R2 — el slider emite ráfagas de eventos: solo el último nivel de la
  // ráfaga llega al servicio (coalescido), sin perder respuesta audible.
  const b = nativeAudio();
  if (b) {
    nativeCmdCoalescer.schedule('level', () => {
      const nb = nativeAudio();
      if (nb && nb.setAudioLevel) nb.setAudioLevel({ level: volumeLevel });
    });
  } else {
    simulation.setVolume(volumeLevel);
  }
}
// El audio sigue al gesto. El registro y el almacenamiento se actualizan
// al terminar de mover el control, fuera de la ráfaga de eventos input.
volume.addEventListener('input', () => setVolume(volume.value));
volume.addEventListener('change', () => {
  saveSession();
  sessionLog.note('volumeChanged', { to: volumeLevel });
});

// Sube/baja el volumen de la sesión desde los controles del sistema (Media
// Session: volumeup/volumedown) o la API __vyneural. Nunca sale de [0, 1] y
// la UI refleja el cambio al instante (mismo camino que el slider).
function setVolumeBy(delta) {
  const next = Math.max(0, Math.min(1, Math.round((volumeLevel + delta) * 100) / 100));
  if (next === volumeLevel) return;
  setVolume(next);
  saveSession();
  sessionLog.note('volumeChanged', { to: next, source: 'media-session' });
}

// ---------------------------------------------------------------- Temporizador
function syncImmersiveTimer() {
  const seconds = timerMinutes > 0
    ? playing && timerEnd ? Math.max(0, Math.round((timerEnd - Date.now()) / 1000))
      : sessionStartTime && pausedRemainingMs !== null ? Math.max(0, Math.round(pausedRemainingMs / 1000)) : null
    : null;
  immersiveTimer.hidden = seconds === null;
  if (seconds !== null) {
    const formatted = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
    if (immersiveTimer.textContent !== formatted) immersiveTimer.textContent = formatted;
  }
}

function armTimer() {
  disarmTimer();
  syncImmersiveTimer();
  if (!timerMinutes) {
    timerDisplay.classList.add('hidden');
    return;
  }
  timerEnd = Date.now() + timerMinutes * 60000;
  timerDisplay.classList.remove('hidden');
  timerInterval = setInterval(tickTimer, 250);
  tickTimer();
  // Pedir permiso de notificación dentro del gesto del usuario, para poder
  // avisar cuando la sesión termine aunque cambies de pestaña.
  if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
    Notification.requestPermission().catch(() => {});
  }
}

function tickTimer() {
  const remain = Math.max(0, Math.round((timerEnd - Date.now()) / 1000));
  const m = Math.floor(remain / 60);
  const s = remain % 60;
  timerDisplay.innerHTML = `${ICONS.clock} ${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  syncImmersiveTimer();
  updateMediaPosition();
  if (remain <= 0 && !inJam()) endSession();
}

// Fin del temporizador: el audio se desvanece suavemente en vez de cortar,
// se avisa con una notificación (si la pestaña no está visible) y la sesión
// queda registrada en el historial.
// M1 — en la APK la notificación la publica el SISTEMA (bridge SESSION_END →
// NotificationHelper): la WebView no muestra new Notification(). En web/PWA
// sigue el camino web (Notification API).
function endSession() {
  if (fading) return;
  fading = true;
  disarmTimer();
  timerDisplay.innerHTML = `${ICONS.clock} Desvaneciendo…`;
  if (document.hidden) {
    const nb = nativeAudio();
    if (nb && nb.sessionEnd) {
      // APK: notificación nativa real (canal propio, sonido del sistema).
      try {
        nb.sessionEnd({
          title: 'Vyneural',
          body: `Tu sesión de ${selected.name} ha terminado. Que descanses.`,
        });
      } catch (_) {
        /* el bridge falló: seguir con el camino web */
      }
    } else if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification('Vyneural', {
          body: `Tu sesión de ${selected.name} ha terminado. Que descanses.`,
          icon: 'icons/icon-192.png',
          badge: 'icons/icon-192.png',
          tag: 'vyneural-session-end',
        });
      } catch (_) {
        /* el navegador rechazó la notificación */
      }
    }
  }
  // Época de la sesión que termina: si el usuario pulsa play durante el
  // fundido (fade de 1,8 s), el callback diferido no debe detener la sesión
  // nueva (sessionStartTime cambia en start()).
  const epoch = sessionStartTime;
  simulation.audio.fadeAndStop(1800, () => {
    fading = false;
    timerDisplay.classList.add('hidden');
    if (sessionStartTime !== epoch) return;
    stop(true);
  });
}

function disarmTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

timerOptions.addEventListener('click', (e) => {
  const btn = e.target.closest('.timer-btn');
  if (!btn) return;
  timerMinutes = parseInt(btn.dataset.minutes, 10);
  timerOptions.querySelectorAll('.timer-btn').forEach((b) => b.classList.toggle('active', b === btn));
  if (playing) {
    armTimer();
    // La barra del sistema refleja YA el nuevo temporizador (o se limpia si
    // pasó a ∞): sin forzar el refresh, el throttle de 1 s puede dejar la
    // barra anterior visible en la pantalla de bloqueo unos segundos.
    lastPosUpdate = 0;
    updateMediaPosition();
  } else {
    timerDisplay.classList.add('hidden');
  }
  saveSession();
});

// ---------------------------------------------------------------- Ambiente
// Varios sonidos a la vez: cada botón activa/desactiva su capa.
let ambientTypes = new Set();
let ambientVolumeLevel = 0.7;

const ambientVolume = document.getElementById('ambient-volume');
const ambientVolumeLabel = document.getElementById('ambient-volume-label');
ambientVolume.addEventListener('input', () => {
  ambientVolumeLevel = parseFloat(ambientVolume.value);
  ambientVolumeLabel.textContent = `${Math.round(ambientVolumeLevel * 100)}%`;
  ambient.setVolume(ambientVolumeLevel);
  saveSession();
});

// Volumen individual por sonido de ambiente.
document.querySelectorAll('#ambient-volumes input').forEach((inp) => {
  inp.addEventListener('input', () => {
    const v = parseFloat(inp.value);
    const label = inp.closest('.av').querySelector('b');
    label.textContent = `${Math.round(v * 100)}%`;
    ambient.setLayerVolume(inp.dataset.type, v);
    saveSession();
  });
});

// El mezclador de ambientes se abre/cierra con un botón.
const mixerBtn = document.getElementById('ambient-mixer-btn');
const mixer = document.getElementById('ambient-mixer');
mixerBtn.addEventListener('click', () => {
  const open = mixer.classList.toggle('open');
  mixerBtn.setAttribute('aria-expanded', String(open));
  mixerBtn.innerHTML = open ? `${ICONS.sliders} Cerrar mezclador` : `${ICONS.sliders} Mezclador`;
});

function updateAmbientButtons() {
  ambientOptions.querySelectorAll('.ambient-btn').forEach((b) => {
    const t = b.dataset.type;
    b.classList.toggle('active', t ? ambientTypes.has(t) : ambientTypes.size === 0);
  });
}

ambientOptions.addEventListener('click', (e) => {
  const btn = e.target.closest('.ambient-btn');
  if (!btn) return;
  const type = btn.dataset.type;
  if (!type) {
    ambientTypes.clear();
  } else if (ambientTypes.has(type)) {
    ambientTypes.delete(type);
  } else {
    ambientTypes.add(type);
  }
  updateAmbientButtons();
  saveSession();
  if (playing) {
    applyAmbient();
  } else if (ambientTypes.size > 0) {
    // P5.8 (F2) — seleccionar ambiente SIN sesión NUNCA arranca el reproductor:
    // la configuración no es una causa de PLAY (violaba la jerarquía de
    // comandos: un toque en el mixer arrancaba la sesión completa). El ambiente
    // queda guardado para la próxima sesión; el play lo decide el usuario.
    showToast('Ambiente configurado — toca play para comenzar 🎧');
  }
});

// ---------------------------------------------------------------- Personalizado
function updateCustomLabels() {
  // Con una guardada cargada, el label muestra su Hz real (puede superar el
  // tope del slider) en vez del valor — potencialmente recortado — del
  // slider, que ni se movió.
  const baseHz = loadedCustomBase != null ? loadedCustomBase : customBase.value;
  customBaseLabel.textContent = `Portadora: ${baseHz} Hz`;
  customBeatLabel.textContent = `Ritmo binaural: ${loadedCustomBeat ?? customBeat.value} Hz`;
}

// Mover cualquier slider a mano deja de ser exactamente la guardada que
// elegiste en el picker (ver customLoadSelect más abajo) — deseleccionarla
// evita que el dropdown siga mostrando un nombre que ya no corresponde a lo
// que estás escuchando/configurando.
function deselectLoadedFrequency() {
  const sel = document.getElementById('custom-load-freq');
  if (sel) sel.value = '';
  loadedCustomBase = null;
}

customBase.addEventListener('input', () => {
  deselectLoadedFrequency();
  updateCustomLabels();
  if ((selected.custom || carrier === 'personalizado') && playing) {
    simulation.audio.retune(currentParams());
    syncNativeAudioRetune();
    applyAmbient();
  }
  // El reproductor (estado, leyenda y frecuencias) refleja el valor nuevo.
  updateStatus();
  updateCarrierWarning();
  if (playing) sessionLog.note('stimulusChanged', { base: parseFloat(customBase.value) });
  saveSession();
  updateUrl();
});
customBeat.addEventListener('input', () => {
  deselectLoadedFrequency();
  loadedCustomBeat = null;
  updateCustomLabels();
  if (selected.custom && playing) {
    simulation.audio.retune(currentParams());
    syncNativeAudioRetune();
    applyAmbient();
  }
  // El reproductor (estado, leyenda y frecuencias) refleja el valor nuevo.
  updateStatus();
  if (playing) sessionLog.note('stimulusChanged', { beat: parseFloat(customBeat.value) });
  saveSession();
});
// ---------------------------------------------------------------- Forma de onda
// Las cuatro formas del motor (Web Audio: sine, triangle, sawtooth, square),
// con su mini-icono para que se vea cómo es cada onda. Aplica a la frecuencia
// seleccionada (preset o personalizada) y se comparte entre el selector de
// los ajustes y el del panel personalizado.
const WAVES = [
  { id: 'sine', label: 'Senoidal', path: 'M0 8 C 2.5 0 7.5 0 10 8 S 17.5 16 20 8 S 27.5 0 30 8 S 37.5 16 40 8' },
  { id: 'triangle', label: 'Triangular', path: 'M0 8 L 10 0 L 20 16 L 30 0 L 40 8' },
  { id: 'sawtooth', label: 'Diente de sierra', path: 'M0 0 L 20 16 L 20 0 L 40 16' },
  { id: 'square', label: 'Cuadrada', path: 'M0 8 L 0 0 L 10 0 L 10 16 L 20 16 L 20 0 L 30 0 L 30 16 L 40 16 L 40 8' },
];
let selectedWave = 'sine';

// Frecuencia de portada cargada desde una guardada (customLoadSelect, más
// abajo), en Hz EXACTOS — no el valor del slider. El valor guardado puede
// exceder el rango del slider (60-1000): una guardada "963 Hz afinada a
// Solfeggio 963" quedó guardada como 2146,7 Hz efectivos, que el slider ni
// puede representar. Elegir una guardada NO debe mover el slider — son dos
// cosas independientes; mientras esto no sea null, currentParams() usa ESTE
// valor en vez de leer customBase.value. Se limpia (null) apenas el usuario
// toca el slider a mano (ver deselectLoadedFrequency).
let loadedCustomBase = null;
let loadedCustomBeat = null;

function setCustomBeat(beat) {
  loadedCustomBeat = Number.isFinite(beat) && beat >= 0 ? beat : 10;
  customBeat.value = String(loadedCustomBeat);
}

// Simétrico a setCustomBeat: fija la portada en Hz EXACTOS (la fuente de
// verdad que lee currentParams(), donde loadedCustomBase MANDA sobre el
// slider) y mueve el slider al mismo valor, en un solo lugar.
// Escribir solo `customBase.value`, como se hacía en applySeqStep, dejaba un
// loadedCustomBase viejo pisando en silencio el valor nuevo: con un enlace
// real de rutina (/?freq=220&…&seq=… — ver seqUrlParams/freqUrlParams en
// rutina.js, que SIEMPRE manda ambos) el bloque de deep link de alarma
// setea loadedCustomBase=220 y, de ahí en adelante, TODOS los pasos del
// itinerario sonaban a 220 Hz aunque la barra y el slider ya mostraran
// 300/432 Hz — solo el ritmo y la onda seguían al paso (confirmado en vivo:
// pasos 220/300/432 → motor 220 en los tres). Regla de oro: la UI tiene que
// quedar preparada con los datos CORRECTOS para el play del usuario.
// Deselecciona la guardada del dropdown por el mismo motivo que
// deselectLoadedFrequency: lo que está cargado ya no es esa guardada.
function setCustomBase(base) {
  const hz = Number.isFinite(base) && base > 0 ? base : 220;
  const sel = document.getElementById('custom-load-freq');
  if (sel) sel.value = '';
  loadedCustomBase = hz;
  customBase.value = String(Math.round(hz * 10) / 10);
}

function waveIcon(path) {
  return `<svg class="wave-icon" viewBox="0 0 40 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
}

function initWaveGroup(container) {
  if (!container) return;
  container.innerHTML = '';
  WAVES.forEach((w) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'wave-btn';
    btn.dataset.wave = w.id;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', 'false');
    btn.setAttribute('aria-label', `Onda ${w.label}`);
    btn.innerHTML = `${waveIcon(w.path)}<span>${w.label}</span>`;
    container.appendChild(btn);
  });
}

function syncWaveButtons() {
  document.querySelectorAll('.wave-btn').forEach((btn) => {
    const on = btn.dataset.wave === selectedWave;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-checked', String(on));
    btn.disabled = Boolean(selected.fixedTone);
  });
}

function applyWave(wave) {
  if (selected.fixedTone) return;
  if (!WAVES.some((w) => w.id === wave)) wave = 'sine';
  selectedWave = wave;
  syncWaveButtons();
  // El tipo del oscilador es mutable: se cambia en vivo sin cortar el sonido.
  if (playing) simulation.audio.setWave(selectedWave);
  // APK: mismo set de ondas en el servicio nativo (R2 — coalescido: una
  // ráfaga de clicks entrega solo el último wave).
  nativeCmdCoalescer.schedule('wave', () => {
    const nb = nativeAudio();
    if (nb && nb.setWave) nb.setWave(selectedWave);
  });
  updateStatus();
  if (playing) sessionLog.note('stimulusChanged', { wave: selectedWave });
  saveSession();
}

// Los dos grupos visuales (ajustes y personalizado) comparten el estado.
[waveOptions, customWaveOptions].forEach((container) => {
  if (!container) return;
  initWaveGroup(container);
  container.addEventListener('click', (e) => {
    const btn = e.target.closest('.wave-btn');
    if (btn) applyWave(btn.dataset.wave);
  });
});

// ---------------------------------------------------------------- Portadora
// Cambia la portadora activa y reajusta todo (audio, estado, URL, sesión).
function applyCarrier(c) {
  if (selected.fixedTone || !(c in CARRIER_BASE)) return;
  activeSnapshot = null;
  snapshotOrigin = null;
  carrier = c;
  syncCarrierChips();
  updateCustomPanel();
  if (playing) {
    simulation.audio.retune(currentParams());
    syncNativeAudioRetune();
    applyAmbient();
  }
  updateStatus();
  updateCarrierWarning();
  lsSet(LS_CARRIER, carrier);
  saveSession();
  updateUrl();
}

// El panel personalizado se muestra con el estado Personalizado o con la
// portadora Personalizado; en ese último caso solo aplica la base (el Δf
// lo sigue dando el estado).
function updateCustomPanel() {
  const show = selected.custom || carrier === 'personalizado';
  customPanel.classList.toggle('hidden', !show);
  customPanel.querySelectorAll('.custom-beat-only').forEach((el) =>
    el.classList.toggle('hidden', !selected.custom),
  );
}

// Aviso sutil si la portadora es tan grave que el latido se percibe mal.
function updateCarrierWarning() {
  if (!carrierWarning) return;
  const base = currentParams().base;
  carrierWarning.classList.toggle('hidden', !(typeof base === 'number' && base < 80));
}

// Guardar la frecuencia actual en la cuenta: inline, junto al panel de
// ajuste (ya no un modal aparte). Los valores salen en vivo del panel
// personalizado / estado actual, igual que antes.
const customSaveFreqBtn = document.getElementById('custom-save-freq');
const customSaveNameEl = document.getElementById('custom-save-name');
const customSaveNoteEl = document.getElementById('custom-save-note');

function setCustomSaveNote(msg, isError) {
  if (!customSaveNoteEl) return;
  customSaveNoteEl.textContent = msg;
  customSaveNoteEl.classList.toggle('hidden', !msg);
  customSaveNoteEl.classList.toggle('custom-save-note-error', !!isError);
}

if (customSaveFreqBtn) {
  customSaveFreqBtn.addEventListener('click', async () => {
    // Guardar frecuencias vive en el backend: sin sesión, se pide iniciar
    // sesión (mismo gesto que el resto de las acciones que requieren cuenta).
    if (!getAccessToken()) {
      setCustomSaveNote('');
      const auth = window.__vyneuralAuth;
      if (auth && typeof auth.open === 'function') auth.open('login');
      return;
    }
    const name = (customSaveNameEl && customSaveNameEl.value.trim())
      || (selected.custom ? 'Personalizada' : `Mi ${selected.name}`);
    customSaveFreqBtn.disabled = true;
    setCustomSaveNote('Guardando…');
    try {
      const session = snapshotFrequencyPayload(captureSessionSnapshot(), name.slice(0, 120));
      if (!session) throw new Error('La configuración está incompleta.');
      await createFrequency({
        ...session,
        // Antes quedaba SIEMPRE 'binaural' hardcodeado — guardar con
        // Condición experimental en 'ruido' o 'tono puro' perdía esa
        // elección; reproducirla después volvía a sonar binaural sin avisar.
        condition: expCondition,
        // El ambiente (lluvia, río, etc.) no viajaba: se guarda acá para que
        // cargar la frecuencia (ver customLoadSelect más abajo) la reproduzca
        // completa, no solo base/ritmo/onda. `carrier`/`ownBase` son la
        // "receta" (portadora elegida + tu base propia, ANTES de escalar):
        // sin esto, cargar una guardada solo podía reproducir el resultado
        // final (p.base, ya escalado) sin poder volver a encender el chip de
        // portadora original — quedaba todo como "Personalizado" sin más.
        config: {
          ...session.config,
          source: 'generator',
          ambient: [...ambientTypes],
          carrier,
          ownBase: loadedCustomBase != null ? loadedCustomBase : parseFloat(customBase.value),
        },
      });
      if (customSaveNameEl) customSaveNameEl.value = '';
      setCustomSaveNote('✅ Guardada en tu cuenta.');
      loadSavedFrequencies();
    } catch (err) {
      setCustomSaveNote(errorDetail(err, 'No se pudo guardar. Intentá de nuevo.'), true);
    } finally {
      customSaveFreqBtn.disabled = false;
    }
  });
}

// Cargar una frecuencia ya guardada en la cuenta: simétrico al "Guardar" de
// arriba. Sin sesión, o sin ninguna guardada todavía, el picker queda oculto
// (nada que elegir) en vez de mostrar un desplegable vacío.
function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const customLoadWrap = document.getElementById('custom-load-wrap');
const customLoadSelect = document.getElementById('custom-load-freq');
let savedFrequencies = [];

function renderSavedFrequencyOptions() {
  if (!customLoadSelect || !customLoadWrap) return;
  const hasAny = savedFrequencies.length > 0;
  customLoadWrap.classList.toggle('hidden', !hasAny);
  if (!hasAny) return;
  customLoadSelect.innerHTML = '<option value="">— Elegí una de tu cuenta —</option>' +
    savedFrequencies
      .map((f) => `<option value="${f.id}">${escapeHtml(f.name || 'Sin nombre')} · ${Math.round(f.carrier_frequency)} Hz</option>`)
      .join('');
}

async function loadSavedFrequencies() {
  if (!getAccessToken()) return;
  try {
    savedFrequencies = (await listFrequencies()) || [];
  } catch (_) {
    savedFrequencies = []; // sin red o sesión vencida: el picker queda oculto, no rompe el panel
  }
  renderSavedFrequencyOptions();
}

// Carga una frecuencia guardada de la cuenta en el estado VIVO del
// reproductor. Reusado por el picker del panel Personalizado (abajo) y por
// el selector de sesión guardada dentro de Jam (ver wireSessionJam más
// abajo) — antes esta lógica vivía solo dentro del listener de
// customLoadSelect; extraída para no duplicarla. Devuelve una Promise<bool>:
// el llamador de Jam necesita saber si quedó autorizada ANTES de capturar y
// crear la sala (capture() exige fixedToneAuthorized para el tono fijo).
async function applySavedFrequency(f) {
  const snapshot = snapshotFromFrequency(f);
  if (snapshot && f.config?.source === 'session') {
    if (isFixedToneSnapshot(snapshot)) {
      // El tono fijo guardado no es una "config portable": recargarlo
      // reusa la MISMA puerta de entrada que la tarjeta del catálogo
      // (requestStateSelection), con su propio gate Premium reforzado —
      // nunca el atajo sin gate de prepareSessionSnapshot (compartir/
      // repetir), reservado a configuraciones libres.
      const fixedState = STATES.find((s) => s.id === FIXED_TONE_ID);
      if (!fixedState) return false;
      const ok = await requestStateSelection(fixedState);
      if (ok) showToast(`Sesión preparada: ${f.name}`);
      return Boolean(ok);
    }
    const ok = prepareSessionSnapshot(snapshot);
    if (ok) showToast(`Sesión preparada: ${f.name}`);
    return ok;
  }
  // selectState() PRIMERO: si `selected` no era ya Personalizado, entrar a
  // él resetea `carrier` a 'personalizado' (ver su declaración) — setear
  // carrier/loadedCustomBase ANTES, ese reset los pisaba en silencio.
  const customState = STATES.find((s) => s.custom);
  if (customState) selectState(customState);
  // Confirmado con el usuario: una guardada "963 afinada a Solfeggio 963"
  // quedó guardada como 2146,7 Hz efectivos — MÁS que el tope del slider
  // (1000). Asignarle esto a customBase.value lo recortaría a 1000 (el
  // navegador clampea range inputs fuera de [min,max]) y además el pedido
  // explícito es que elegir una guardada NO mueva el slider. Por eso NO se
  // toca customBase acá: loadedCustomBase guarda el Hz exacto y
  // currentParams() lo usa en vez de leer el slider (ver su declaración).
  //
  // Si la guardada trae "receta" (carrier + ownBase, ver el guardado más
  // arriba) se usa esa: currentParams() recalcula la escala en vivo Y el
  // chip de portadora correcto queda encendido (syncCarrierChips más
  // abajo), por si el usuario quiere cambiarla desde ahí. Las guardadas
  // viejas sin receta caen al comportamiento anterior: 'personalizado' con
  // el resultado final congelado, sin chip que encender (nunca se supo cuál).
  const recipe = f.config && f.config.carrier in CARRIER_BASE && isFinite(f.config.ownBase);
  if (recipe) {
    carrier = f.config.carrier;
    loadedCustomBase = f.config.ownBase;
  } else {
    setCarrierFamily('personalizado');
    loadedCustomBase = f.carrier_frequency || 220;
  }
  setCustomBeat(f.beat_frequency);
  selectedWave = ['sine', 'triangle', 'sawtooth', 'square'].includes(f.waveform) ? f.waveform : 'sine';
  breathingGuide.set(snapshot?.breathing ?? null, { restart: true });
  if (snapshot && !playing && !sessionStartTime && !nativeServiceRunning()) applySnapshotSettings(snapshot);
  // Simétrico al guardado: reproducir una guardada restaura TODA su
  // config, no solo base/ritmo/onda — la condición experimental y el
  // ambiente que tenía al guardarla, no lo que hubiera quedado puesto acá.
  if (f.condition && Object.prototype.hasOwnProperty.call(EXP_CONDITION_TO_SESSION, f.condition)) {
    setExpCondition(f.condition);
  }
  const savedAmbient = f.config && Array.isArray(f.config.ambient) ? f.config.ambient : [];
  ambientTypes = new Set(savedAmbient.filter((id) => AMBIENT_IDS.includes(id)));
  updateAmbientButtons();
  updateCustomLabels();
  syncWaveButtons();
  updateCustomPanel();
  syncCarrierChips();
  updateCarrierWarning();
  // selectState() ya llama a updateStatus() interno, pero se reafirma acá
  // explícito: es la prueba visible de que el reproductor (Izquierda/
  // Derecha/Latido, debajo) reflejó la config cargada, no solo el panel.
  updateStatus();
  if (playing) {
    simulation.audio.retune(currentParams());
    syncNativeAudioRetune();
    applyAmbient();
  }
  saveSession();
  updateUrl();
  // Confirmación explícita, mostrando lo que currentParams() calculó
  // DE VERDAD (no el valor crudo guardado): si hay una diferencia entre
  // ambos, el toast mismo la muestra en vez de esconderla.
  showToast(`Cargada: ${f.name || 'frecuencia'} — ${currentParams().base} Hz`);
  // El select se queda mostrando la elegida (no vuelve al placeholder): así
  // se ve cuál está activa. Resetearlo daba la falsa impresión de que la
  // selección "no tomó".
  return true;
}

if (customLoadSelect) {
  customLoadSelect.addEventListener('change', () => {
    const f = savedFrequencies.find((sf) => sf.id === customLoadSelect.value);
    if (f) applySavedFrequency(f);
  });
}
loadSavedFrequencies();
// loadSavedFrequencies() de arriba corre UNA vez al cargar la página — si en
// ese momento no había sesión, savedFrequencies queda [] para siempre y el
// picker no vuelve a aparecer aunque el usuario haga login DESPUÉS, en la
// misma carga de página (sin recargar). Mismo evento que ya usa el resto de
// la app (ui/auth.js) para reaccionar a login/logout sin reload.
// Mismo criterio que el chequeo periódico de Premium más abajo (isPremiumUser
// cada 60s mientras se reproduce): si la cuenta activa no es premium, un
// preset Personalizado o premiumOnly (ej. "Divino") no debe quedar
// seleccionado (ni sonando) como si nada.
// Una rutina en curso vive en `seq`, que es INDEPENDIENTE del preset: este
// reset volvía al preset gratis sin tocarla, y quedaba una barra de rutina
// anunciando "Paso 1/2 · 220 Hz" mientras currentParams() — lo ÚNICO que
// leen start()/retune() — ya había vuelto a Meditación (210/6). Tocar play
// entonces reproducía 210/6, no el paso del enlace: violación directa de la
// Regla de Oro (la UI debe quedar preparada con los datos CORRECTOS).
// Confirmado en vivo con un ?seq= realista y sin sesión, por dos caminos
// asincrónicos que llegan acá DESPUÉS del init sincrónico que aplicó el deep
// link: isPremiumUser()→false al arrancar sin token, y el 'logout' que
// dispara handleSessionExpired (ui/auth.js) ante un 401 de token vencido.
// Y además `seq` seguía viva: el siguiente advanceSeq() volvía a entrar a
// Personalizado vía applySeqStep(), regalando un preset premium a una cuenta
// que no lo es (también verificado en vivo).
// `announceSeq`: el chequeo periódico de Premium de más arriba ya avisa con
// su propio toast, y showToast reusa un único nodo (el segundo pisaría al
// primero), así que desde ahí se silencia este aviso.
function resetIfNotEligible(isPremium, { announceSeq = true } = {}) {
  // A Jam guest listening to the fixed tone is intentionally not Premium
  // (see prepareJamFixedTone/T4 plan) — the periodic re-check below must not
  // revoke that Jam-scoped authorization or kick them out mid-Jam. Only the
  // Jam's own lifecycle (leave/end/disconnect, sessionJam.stop) should.
  const jamFixedToneListener = inJam() && selected.fixedTone;
  if (!isPremium && !jamFixedToneListener) {
    fixedToneAuthorized = false;
    // On logout/expiry the native service may still hold 3737 while paused
    // or while this newly opened WebView still shows another preset.
    if (nativeFixedToneSession() && !(playing && needsPremiumState(selected))) syncNativeAudioStop();
  }
  if ((selected.custom || selected.premiumOnly) && !isPremium && !jamFixedToneListener) {
    if (playing) stop(false);
    const hadSeq = Boolean(seq);
    const hadPendingReminder = pendingModal && !pendingModal.classList.contains('hidden');
    closePendingModal();
    clearSeq();
    const fallback = STATES.find((s) => !s.custom && !s.premiumOnly) || STATES[0];
    selectState(fallback);
    if (hadSeq && announceSeq) showToast('🔒 Reproducir una rutina es parte de Vyneural Premium.');
    if (hadPendingReminder) showToast('🔒 Reproducir este recordatorio requiere Vyneural Premium.');
  }
}

// Nota: ya no existe el tipo 'register' (registrarse no abre sesión, ver
// ui/auth.js). Nada que hacer acá en ese momento — sin token no hay premium
// ni frecuencias guardadas que cargar; el usuario cae por 'login' después.
// Verificación de restauración/login ligada a la generación de sesión.
// Una respuesta de una cuenta anterior no toca la selección actual.
async function verifyPremiumSession() {
  const revision = premiumAuthRevision;
  premiumCheckPending = true;
  const checkFixed = Boolean(selected.fixedTone || nativeFixedToneSession());
  const premium = await isPremiumUser({ requireVerified: checkFixed });
  if (revision !== premiumAuthRevision) return false;
  premiumCheckPending = false;
  // Do not overwrite a Jam guest's Jam-scoped listening authorization with
  // this client's own (non-Premium) verification — see prepareJamFixedTone
  // and resetIfNotEligible's matching exception.
  const jamFixedToneListener = inJam() && selected.fixedTone;
  fixedToneAuthorized = jamFixedToneListener || (checkFixed && premium && Boolean(getAccessToken()));
  resetIfNotEligible(premium);
  return premium;
}
document.addEventListener('vyneural:auth', async (e) => {
  if (e.detail && e.detail.type === 'login') {
    premiumAuthRevision++;
    selectionRevision++;
    // An account transition invalidates a previously authorized fixed tone.
    fixedToneAuthorized = false;
    if (selected.fixedTone || nativeFixedToneSession()) resetIfNotEligible(false);
    // El cache de isPremiumUser (TTL 30s) puede seguir teniendo el resultado
    // de la sesión/cuenta anterior — invalidar y forzar un fetch fresco
    // antes de decidir si el preset en pantalla sigue siendo válido.
    invalidatePremiumCache();
    loadSavedFrequencies();
    await verifyPremiumSession();
  } else if (e.detail && e.detail.type === 'logout') {
    premiumAuthRevision++;
    selectionRevision++;
    premiumCheckPending = false;
    invalidatePremiumCache();
    savedFrequencies = [];
    renderSavedFrequencyOptions();
    resetIfNotEligible(false);
  }
});

// La URL refleja estado + portadora para compartir y enlazar directo. Lleva la
// familia de portadora (?carrier=…) porque la base efectiva de las familias
// fijas se deriva del estado al cargar; solo en Personalizado se fija f1.
function currentUrlParams() {
  const p = new URLSearchParams();
  p.set('state', selected.id);
  if (carrier !== 'estandar') p.set('carrier', carrier);
  if (carrier === 'personalizado') {
    const base = currentParams().base;
    if (typeof base === 'number') p.set('f1', String(Math.round(base * 10) / 10));
  }
  return p;
}
function updateUrl() {
  // Fijo a '/', NUNCA location.pathname: si se llegó por /preset/:slug (ver
  // el bloque "Deep link limpio" más abajo) y se usara pathname tal cual,
  // la barra quedaría en "/preset/foo?state=bar" tras el primer cambio de
  // estado — y al recargar, el parser de slug pisaría ese state=bar con el
  // preset original de la URL. shareLink() (unas líneas más abajo) ya
  // construye su URL igual, contra '/' a secas; esto solo alinea ambas.
  // La APK carga desde file:///android_asset/... — ahí replaceState con una
  // ruta absoluta ("/?...") tira DOMException (Chromium no deja construir
  // esa URL contra un origen file://), y como esto se llama también durante
  // el arranque (restaurar el último estado guardado), un throw acá cortaba
  // TODA la ejecución del resto del script — la app quedaba clavada en el
  // loader inicial sin llegar nunca a mostrar contenido. Sin efecto visible
  // de todos modos en la APK (no hay barra de direcciones que actualizar).
  try {
    const params = activeSnapshot ? new URLSearchParams({ session: encodeSnapshot(captureSessionSnapshot()) }) : currentUrlParams();
    if (activeSnapshot && snapshotOrigin?.shareId) params.set('share_id', snapshotOrigin.shareId);
    if (activeSnapshot && snapshotOrigin?.kind === 'session_repeated') params.set('repeat', '1');
    history.replaceState(null, '', `/?${params}`);
  } catch {
    /* no-op: ver comentario arriba */
  }
}

carrierOptions.addEventListener('click', (e) => {
  const btn = e.target.closest('.carrier-btn');
  if (btn) applyCarrier(btn.dataset.carrier);
});

// ---------------------------------------------------------------- Inicio rápido
// "¿Qué necesitas ahora?": en la primera visita se ofrece elegir una intención
// y arrancar una sesión recomendada con un solo clic (estado + ambiente +
// temporizador). El usuario siempre puede saltarlo con "Explorar".
const LS_QUICK = 'ob-quickstart-v1';
const QUICK_RECOS = {
  dormir:       { state: 'sueno',         ambient: 'lluvia',  minutes: 30, ambientLabel: 'Lluvia suave' },
  relajarme:    { state: 'relajacion',    ambient: 'lluvia',  minutes: 25, ambientLabel: 'Lluvia suave' },
  concentrarme: { state: 'concentracion', ambient: 'rio',     minutes: 25, ambientLabel: 'Río' },
  meditar:      { state: 'meditacion',    ambient: 'bosque',  minutes: 20, ambientLabel: 'Bosque' },
};
let quickIntent = null;
const quickModal = document.getElementById('quickstart');
const quickOptions = document.getElementById('quick-options');
const quickReco = document.getElementById('quick-reco');

function showQuickstart() {
  if (!quickModal) return;
  quickModal.classList.remove('hidden');
  const first = quickOptions.querySelector('.quick-opt');
  if (first) first.focus();
}
function closeQuickstart(persist) {
  if (!quickModal) return;
  quickModal.classList.add('hidden');
  quickOptions.classList.remove('hidden');
  quickReco.classList.add('hidden');
  if (persist) lsSet(LS_QUICK, '1');
}

function pickQuickIntent(intent) {
  const reco = QUICK_RECOS[intent];
  const st = STATES.find((s) => s.id === reco.state);
  if (!st) return;
  quickIntent = intent;
  document.getElementById('quick-reco-main').textContent =
    `${st.beat} Hz · ${reco.ambientLabel} · ${reco.minutes} min`;
  document.getElementById('quick-reco-state').textContent =
    `${profileTitle(st)} · ${st.band}`;
  quickOptions.classList.add('hidden');
  quickReco.classList.remove('hidden');
}

function quickExplore() {
  closeQuickstart(true);
  document.getElementById('states-grid').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Arranque en un solo clic: aplica la recomendación (estado + ambiente +
// temporizador) y empieza a sonar sin más configuración.
function quickStartSession() {
  const reco = QUICK_RECOS[quickIntent];
  if (!reco) return;
  const st = STATES.find((s) => s.id === reco.state);
  if (!st) return;
  selectState(st);
  // Solo el ambiente recomendado.
  ambientTypes.clear();
  if (reco.ambient) ambientTypes.add(reco.ambient);
  updateAmbientButtons();
  saveSession();
  // Temporizador recomendado.
  const tb = timerOptions.querySelector(`.timer-btn[data-minutes="${reco.minutes}"]`);
  if (tb) tb.click();
  start();
  closeQuickstart(true);
  const panel = document.querySelector('.visual-panel');
  if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

if (quickModal && quickOptions && quickReco) {
  quickOptions.addEventListener('click', (e) => {
    const btn = e.target.closest('.quick-opt');
    if (!btn) return;
    const intent = btn.dataset.intent;
    if (intent === 'explorar') quickExplore();
    else pickQuickIntent(intent);
  });
  document.getElementById('quick-start').addEventListener('click', quickStartSession);
  document.getElementById('quick-back').addEventListener('click', () => {
    quickOptions.classList.remove('hidden');
    quickReco.classList.add('hidden');
  });
  const quickClose = document.getElementById('quick-close');
  if (quickClose) quickClose.addEventListener('click', () => closeQuickstart(true));
  // Cerrar tocando fuera o con Escape (equivale a "saltar por ahora").
  quickModal.addEventListener('click', (e) => {
    if (e.target === quickModal) closeQuickstart(true);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !quickModal.classList.contains('hidden')) closeQuickstart(true);
  });
}

// ---------------------------------------------------------------- PWA
// Instalación: el banner aparece cuando el navegador permite instalar
// (beforeinstallprompt) y no se haya cerrado antes.
const installBanner = document.getElementById('install-banner');
const installBtn = document.getElementById('install-btn');
const installClose = document.getElementById('install-close');
let deferredPrompt = null;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  // Dentro de la APK ya instalada "Instalá Vyneural" no tiene sentido —
  // el WebView nativo no debería disparar beforeinstallprompt, pero si
  // algún Chromium de fábrica lo hace igual, no mostrar el banner ahí.
  if (installBanner && !nativeBridge.present && !lsGet('ob-install-v1', null)) {
    installBanner.classList.remove('hidden');
  }
});
if (installBtn) {
  installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    try {
      await deferredPrompt.userChoice;
    } catch (_) {
      /* el usuario cerró el diálogo nativo */
    }
    deferredPrompt = null;
    installBanner.classList.add('hidden');
  });
  installClose.addEventListener('click', () => {
    installBanner.classList.add('hidden');
    lsSet('ob-install-v1', '1');
  });
}
window.addEventListener('appinstalled', () => {
  if (installBanner) installBanner.classList.add('hidden');
  deferredPrompt = null;
});

// ---------------------------------------------------------------- Extras
// Toast efímero para confirmaciones (enlace copiado, etc.).
let toastTimer = null;
function showToast(msg) {
  let t = document.getElementById('toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'toast';
    t.className = 'toast';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

// Compartir: Web Share API con deep link al estado seleccionado
// (/?state=…) y fallback a copiar el enlace.
const shareBtn = document.getElementById('share-btn');
shareBtn.innerHTML = ICONS.share;

// Compartir: Web Share API con deep link al estado + portadora seleccionados
// y fallback a copiar el enlace. Lo usan el botón principal y el del modo girado.
function shareLink() {
  sessionActions?.share();
}
shareBtn.addEventListener('click', shareLink);

function applySnapshotSettings(snapshot, includeDuration = true, options = {}) {
  restoreSession({
    ambient: snapshot.ambient, ambientVolume: snapshot.ambientVolume,
    layerVolumes: snapshot.layerVolumes, wave: snapshot.wave,
    breathing: snapshot.breathing ?? null,
    ...(includeDuration ? { timer: snapshot.duration / 60 } : {}),
  }, options);
  setVolume(snapshot.volume);
  setExpCondition(snapshot.condition);
  updateAmbientButtons();
  syncWaveButtons();
}

function prepareSessionSnapshot(value, origin = null) {
  const snapshot = normalizeSnapshot(value);
  if (!snapshot) return false;
  if (isFixedToneSnapshot(snapshot)) {
    showToast(tUI('Este preset fijo solo está disponible en Especiales Premium.', 'This fixed preset is available in Premium Specials only.'));
    return false;
  }
  if (playing || sessionStartTime || nativeServiceRunning()) {
    showToast('Termina o reanuda tu sesión actual antes de preparar otra.');
    return false;
  }
  clearSeq();
  pausedRemainingMs = null;
  // Compartir y repetir son gratuitos: se reproduce una configuración fija.
  // Editar un preset Premium o abrir el panel personalizado conserva su gate.
  const freeState = STATES.find(s => s.id === snapshot.state && !s.custom && !s.premiumOnly)
    || STATES.find(s => !s.custom && !s.premiumOnly) || STATES[0];
  selectState(freeState);
  setCarrierFamily('estandar');
  activeSnapshot = snapshot;
  snapshotOrigin = origin;
  applySnapshotSettings(snapshot);
  updateStatus();
  simulation.setProfile(freeState, snapshot.base, snapshot.beat);
  saveSession();
  updateUrl();
  return true;
}

// Jam-only counterpart to prepareSessionSnapshot, for the one snapshot that
// function always rejects: the fixed Premium tone shared through a Jam the
// SERVER already verified a Premium host started (jams.py::create requires
// is_premium, and update_configuration/transfer_host reject anything that
// would let this travel or be controlled without it). This client never
// re-derives that authorization — it grants a Jam-scoped, listen-only
// fixedToneAuthorized for the duration of this Jam (see sessionJam.stop,
// which revokes it on disconnect, and resetIfNotEligible's `inJam()`
// exception, which stops the periodic Premium re-check from kicking a
// non-Premium guest out mid-Jam). A guest never gets Premium-gated features
// (Guardar, starting their OWN Jam) from this — those check isPremiumUser()
// independently.
function prepareJamFixedTone(snapshot) {
  if (playing || sessionStartTime || nativeServiceRunning()) {
    showToast('Termina o reanuda tu sesión actual antes de preparar otra.');
    return false;
  }
  const fixedState = STATES.find((s) => s.id === FIXED_TONE_ID);
  if (!fixedState) return false;
  clearSeq();
  pausedRemainingMs = null;
  fixedToneAuthorized = true;
  selectState(fixedState);
  setCarrierFamily('estandar');
  activeSnapshot = snapshot;
  snapshotOrigin = { kind: 'jam' };
  applySnapshotSettings(snapshot);
  updateStatus();
  simulation.setProfile(fixedState, snapshot.base, snapshot.beat);
  saveSession();
  updateUrl();
  return true;
}

const sessionJam = wireSessionJam({
  // Reusa la misma lista/carga que el picker "Mis sesiones guardadas" del
  // panel Personalizado (arriba) — una sola fuente de verdad, sin segunda
  // llamada a la API. listSaved() se lee en cada render de Jam, así que ve
  // actualizaciones de loadSavedFrequencies() sin wiring adicional.
  listSaved: () => savedFrequencies,
  loadSaved: (id) => {
    const f = savedFrequencies.find((sf) => sf.id === id);
    return f ? applySavedFrequency(f) : Promise.resolve(false);
  },
  capture: () => {
    const snapshot = captureSessionSnapshot();
    // Starting a Jam with the fixed tone requires the SAME reinforced
    // authorization already active for this host (selectState/
    // requestStateSelection already set fixedToneAuthorized=true through the
    // normal catalog gate before this code can even run, since the button is
    // disabled otherwise — see the selectState loop). A guest later joining
    // this Jam never calls capture(); they only receive this snapshot
    // through `prepare`, which grants a Jam-scoped listening authorization,
    // never fixedToneAuthorized for their own account outside this Jam.
    if (isFixedToneSnapshot(snapshot) && !fixedToneAuthorized) return null;
    const remainingMs = playing && timerEnd ? timerEnd - Date.now() : pausedRemainingMs;
    return {
      ...snapshot,
      playing,
      elapsed: snapshot?.duration && remainingMs != null
        ? Math.max(0, snapshot.duration - remainingMs / 1000) : 0,
    };
  },
  prepare: (snapshot, { adopted }) => {
    // The native tone engine doesn't implement the web conditions or
    // ambient mixer. Use one engine for the entire Jam on every device.
    const wasNative = !!nativeAudio();
    if (adopted && wasNative) stop(false);
    // Each participant owns their own output level. The shared snapshot
    // controls the sound settings, never the listener's master volume.
    if (!adopted || wasNative) {
      const withVolume = { ...snapshot, volume: volumeLevel };
      const prepared = isFixedToneSnapshot(withVolume)
        ? prepareJamFixedTone(withVolume)
        : prepareSessionSnapshot(withVolume);
      if (!prepared) return false;
    }
    jamUsesWebAudio = true;
    unlockJamSettings();
    unlockJamSettings = lockJamSettings();
    applyPlatformMutePolicy();
    return true;
  },
  unlock: () => simulation.audio.ensure(),
  playback: ({ playing: shouldPlay, snapshot, elapsed, configChanged }) => {
    // Stop before a paused/expired update. Do not trigger an audio start
    // just because settings changed. Preserve the selected profile palette
    // (this editor changes the existing snapshot, not the model profile).
    if (!shouldPlay && playing) pauseSession('jam');
    if (configChanged) {
      const shared = normalizeSnapshot(snapshot);
      if (!shared) return;
      activeSnapshot = { ...shared, volume: volumeLevel };
      applySnapshotSettings(activeSnapshot, true, { jamRevision: true });
      simulation.setProfile(selected, shared.base, shared.beat);
      if (playing) {
        simulation.audio.setWave(shared.wave);
        simulation.setVolume(volumeLevel);
        applyAmbient();
        sessionLog.note('stimulusChanged', { base: shared.base, beat: shared.beat, wave: shared.wave, source: 'jam' });
      }
      updateStatus();
      refreshSessionActions();
      saveSession();
      updateUrl();
    }
    if (shouldPlay && !playing) resumeSession('jam');
    // Server transport owns the elapsed position; local timer only displays
    // it. In particular, a new finite timer must be armed without resetting
    // elapsed, and a switch to unlimited must clear the old timer.
    if (shouldPlay && snapshot.duration) {
      const deadline = Date.now() + Math.max(0, (snapshot.duration - elapsed) * 1000);
      if (Math.abs(timerEnd - deadline) > 100) timerEnd = deadline;
      if (!timerInterval && playing) {
        timerDisplay.classList.remove('hidden');
        timerInterval = setInterval(tickTimer, 250);
        tickTimer();
      }
    } else if (!snapshot.duration || !shouldPlay) {
      disarmTimer();
      timerEnd = 0;
      pausedRemainingMs = snapshot.duration ? Math.max(0,(snapshot.duration-elapsed)*1000) : null;
      timerDisplay.classList.add('hidden');
      syncImmersiveTimer();
    }
  },
  stop: () => {
    stop(false);
    jamUsesWebAudio = false;
    // Revoke the Jam-scoped listening authorization granted in
    // prepareJamFixedTone: it never outlives the Jam it came from. A truly
    // Premium host simply gets it back from the normal catalog gate.
    if (selected.fixedTone) fixedToneAuthorized = false;
    unlockJamSettings();
    unlockJamSettings = () => {};
    applyPlatformMutePolicy();
  },
  busy: () => Boolean(playing || sessionStartTime || nativeServiceRunning()),
  notify: showToast,
});
inJam = sessionJam.active;
toggleJam = sessionJam.toggle;

sessionActions = wireSessionActions({
  capture: captureSessionSnapshot,
  repeat: () => {
    if (lastSessionSnapshot && prepareSessionSnapshot(lastSessionSnapshot, { kind: 'session_repeated', source: 'session_repeat' })) resumeSession('ui-repeat');
  },
  onSaved: loadSavedFrequencies,
  notify: showToast,
});

// Fullscreen changes only presentation. The OS retains its orientation
// preference; no orientation-lock command is sent. CSS fallback also works
// on iOS, PWA and WebViews without browser fullscreen.
const fullscreenBtn = document.getElementById('fullscreen-btn');

// Marca la portadora activa en la fila principal.
function syncCarrierChips() {
  carrierOptions.querySelectorAll('.carrier-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.carrier === carrier);
    b.disabled = Boolean(selected.fixedTone);
  });
}

function setFullscreenIcon(on) {
  fullscreenBtn.innerHTML = on ? ICONS.compress : ICONS.expand;
  const label = on ? tUI('Salir de pantalla completa','Exit fullscreen') : tUI('Pantalla completa','Fullscreen');
  fullscreenBtn.setAttribute('aria-label', label);
  fullscreenBtn.setAttribute('aria-pressed', String(on));
  fullscreenBtn.title = label;
}
const browserFullscreen = () => document.fullscreenElement || document.webkitFullscreenElement;
let immersiveMode = null;
let fullscreenEpoch = 0;
let fullscreenRestoreTimer = 0;
let cancelNativePlayerReturn = null;

function showImmersive(on) {
  document.body.classList.toggle('immersive', on);
  document.documentElement.classList.toggle('vy-immersive', on);
  setFullscreenIcon(on);
  requestAnimationFrame(resizeCanvas);
  // Preserve the existing audio-context recovery on fullscreen entry/exit.
  // Rotation/resize alone only resizes the canvas; never starts playback.
  clearTimeout(fullscreenRestoreTimer);
  fullscreenRestoreTimer = setTimeout(() => requestRestore(true), on ? 250 : 200);
}

async function exitBrowserFullscreen() {
  const ext = document.exitFullscreen || document.webkitExitFullscreen;
  if (ext && browserFullscreen()) {
    try { await ext.call(document); } catch (_) { /* CSS mode is already off. */ }
  }
}

async function exitImmersive({ nativeBack = false } = {}) {
  if (!immersiveMode && !browserFullscreen()) return;
  const before = immersiveMode;
  ++fullscreenEpoch;
  immersiveMode = null;
  showImmersive(false);
  if (before === 'native' && !nativeBack) {
    nativeBridge.setFullscreen?.({ enabled: false });
  }
  if (before === 'native') {
    cancelNativePlayerReturn?.();
    cancelNativePlayerReturn = keepNativePlayerReachable(fullscreenBtn,
      () => !immersiveMode && !immersionOverlay());
  }
  await exitBrowserFullscreen();
}

async function enterImmersive() {
  if (immersiveMode) return;
  cancelNativePlayerReturn?.();
  cancelNativePlayerReturn = null;
  const epoch = ++fullscreenEpoch;
  // Native owns system bars; presentation remains under CSS.
  if (nativeBridge.present && typeof nativeBridge.setFullscreen === 'function') {
    immersiveMode = 'native';
    showImmersive(true);
    nativeBridge.setFullscreen({ enabled: true });
    return;
  }
  immersiveMode = 'css';
  showImmersive(true);
  const el = document.documentElement;
  const request = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!request) return;
  try {
    await request.call(el);
    if (epoch !== fullscreenEpoch) {
      if (!immersiveMode) await exitBrowserFullscreen();
      return;
    }
    if (browserFullscreen()) immersiveMode = 'browser';
  } catch (_) { /* keep CSS mode when browser API is denied */ }
}
setFullscreenIcon(false);
fullscreenBtn.addEventListener('click', () => {
  if (immersiveMode || browserFullscreen()) void exitImmersive();
  else void enterImmersive();
});

function syncBrowserFullscreen() {
  const on = browserFullscreen();
  if (on === document.documentElement && immersiveMode) {
    immersiveMode = 'browser';
    return;
  }
  if (!on && immersiveMode === 'browser') {
    ++fullscreenEpoch;
    immersiveMode = null;
    showImmersive(false);
  }
  if (!immersiveMode && on === document.documentElement) void exitBrowserFullscreen();
}
document.addEventListener('fullscreenchange', syncBrowserFullscreen);
document.addEventListener('webkitfullscreenchange', syncBrowserFullscreen);
function immersionOverlay() {
  return [...document.querySelectorAll('dialog[open], [aria-modal="true"]:not(.hidden), #more-menu:not(.hidden)')]
    .filter(el => el.getClientRects().length > 0).at(-1);
}
// Run in the capture phase, before existing modal Escape handlers. Closing
// a dialog must never also exit fullscreen on the same keypress.
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !immersiveMode || immersionOverlay()) return;
  if (immersiveMode !== 'browser') { event.preventDefault(); void exitImmersive(); }
}, true);
// Android hardware Back gives an open dialog/menu first refusal; otherwise
// the shell exits system immersive and reports the exit once, with no audio
// command and no navigation-stack change.
window.__vyneuralHandleImmersiveBack = () => {
  if (!immersiveMode) return false;
  const overlay = immersionOverlay();
  if (!overlay) return false;
  if (overlay.matches('dialog[open]')) {
    if (typeof overlay.requestClose === 'function') overlay.requestClose();
    else overlay.close();
  } else if (overlay.id === 'more-menu') {
    document.getElementById('more-btn')?.click();
  } else {
    const close = overlay.querySelector('button.modal-close, button.auth-close, button[id$="-close"], button[data-close]');
    if (close) close.click();
    else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  }
  return true;
};
window.addEventListener('vyneural:fullscreen-exit', () => void exitImmersive({ nativeBack: true }));

// ---------------------------------------------------------------- Primer plano / segundo plano
// El audio NO se enmudece al pasar a segundo plano: la sesión sigue sonando
// con el celular bloqueado o al cambiar de aplicación, como una app nativa
// (Spotify no se calla al bloquear la pantalla). El sistema puede suspender
// el AudioContext —p. ej. iOS al bloquear—; al volver se reanuda solo y con
// suavidad, sin cortes ni interferencias externas.
// P1 (M3) — RestoreGate: el unlock dispara restore desde hasta 5 vías
// (visibilitychange, pageshow, focus, resume, pointerdown) en el mismo burst.
// El gate deduplica por máquina de estados: el primer trigger ejecuta, los
// siguientes dentro de la ventana de settle se ignoran (salvo force, p. ej.
// un toque posterior que reintenta porque el AudioContext sigue suspendido).
const restoreGate = new RestoreGate();
window.__restoreGate = restoreGate;
function requestRestore(force = false) {
  const d = restoreGate.request({ force });
  if (d.action === 'run') {
    restoreFromBackground();
    restoreGate.complete();
  }
  return d;
}

function restoreFromBackground() {
  if (!playing) return;
  traceCausal('RESTORE', 'background');
  const audio = simulation.audio;
  const ctx = audio.ctx;
  const wasSuspended = ctx?.state === 'suspended' || ctx?.state === 'interrupted';
  const ts = audio.transport ? audio.transport.getState() : null;
  // Plan de recuperación UNA SOLA VEZ (P0.5.9): decidir qué hay que hacer
  // según el estado real; nunca se reinicia la sesión completa.
  const plan = planRecovery({
    wasSuspended,
    ctxState: ctx ? ctx.state : null,
    transportMode: ts ? ts.mode : 'direct',
    elementPaused: ts ? ts.elementPaused : null,
  });
  // Máquina de ciclo de vida: visible + suspendido → RETURNING; la llegada
  // real a 'running' (ctx.onstatechange) completa la transición a FOREGROUND.
  lifecycle.transition('visibility', { visible: true, ctxState: ctx ? ctx.state : null, playing });
  sessionLog.foreground();
  // APK: el sonido lo sostiene el servicio nativo; la web queda muda siempre
  // (si se desmutea al volver, suenan dos motores a la vez).
  const nb = nativeAudio();
  if (nb) {
    // P1 (M1): enmudecer el motor web con CANCELACIÓN de automation. Asignar
    // gain.value=0 sin cancelar deja una rampa pendiente (fade-in del start o
    // recoverFade del watchdog) que re-eleva la ganancia y hace audible el
    // segundo motor → batido/acoplamiento con el servicio nativo al volver.
    if (audio.masterGain) {
      muteMasterGain(audio.masterGain, ctx ? ctx.currentTime : 0);
    }
    // P2 (I2/I3): dueño único de Media Session — el elemento web queda pausado
    // para que la WebView no reclame una segunda MediaSession ante el SO.
    if (audio.transport) {
      try {
        audio.transport.pause();
      } catch (_) {
        /* elemento no disponible */
      }
    }
  } else if (plan.action === 'recover') {
    // El reloj suspendió también la rampa. Al reanudar conserva su frecuencia
    // instantánea y continúa hasta el objetivo con el mismo reloj de audio.
    audio.recoverFade(volumeLevel, 0.8);
  }
  // P5.3 — en la APK la WebView NO ejecuta el protocolo de recuperación de
  // audio web: el transporte y la MediaSession pertenecen al servicio nativo
  // (el motor web queda mudo y su elemento pausado; nada que reafirmar). Solo
  // en Web/PWA se re-afirma el transporte y la sesión de medios al volver.
  if (!nb) {
    const transport = audio.transport;
    if (transport && transport.mode === 'element') {
      transport.reaffirm();
    } else if (audioAnchor && audioAnchor.paused) {
      const p = audioAnchor.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }
    // Re-afirma la sesión de medios al volver: algunos navegadores (iOS) la
    // pierden al suspender la pestaña y el controlador de notificaciones
    // desaparece hasta el siguiente play. Es barato y no molesta.
    updateMediaSession();
  }
}

document.addEventListener('visibilitychange', () => {
  ilog('visibility', document.hidden ? 'hidden' : 'visible');
  if (document.hidden) {
    // El audio NUNCA se bloquea ni se enmudece al pasar a segundo plano: la
    // sesión sigue sonando dentro del navegador y fuera de él (pantalla de
    // bloqueo / controles del sistema), igual que YouTube. El sistema puede
    // suspender el AudioContext (p. ej. iOS Safari sin PWA instalada); al
    // volver, restoreFromBackground() lo reanuda solo y con suavidad al nivel
    // de la sesión. No se aplica ningún duck: enmudecer la sesión al salir
    // sería "bloquear" el audio para ahorrar problemas, y es justo lo que no
    // se quiere (el usuario pausa solo cuando quiere pausar).
    const ctx = simulation.audio.ctx;
    const audioRunning = !!(ctx && ctx.state === 'running');
    lifecycle.transition('visibility', { visible: false, ctxState: ctx ? ctx.state : null, playing });
    // Si el audio sigue sonando en segundo plano (Android con ancla, PWA
    // instalada), la exposición continúa; si no, se marca la interrupción.
    sessionLog.background(audioRunning);
  } else {
    requestRestore();
  }
});
window.addEventListener('pageshow', () => requestRestore());
window.addEventListener('focus', () => requestRestore());
// Ciclo de vida de la página (Chrome): al "descongelarse" una pestaña que el
// navegador congeló en segundo plano, se re-afirma la sesión para que el audio
// nunca se quede mudo con el botón en play.
document.addEventListener('resume', () => requestRestore());
// iOS suele exigir un gesto del usuario para reanudar el contexto: si al
// volver seguía suspendido, se reanuda con el primer toque sobre la página.
// P2 Fase 11: SOLO se actúa si el contexto quedó suspendido. Con la sesión
// sana, un toque en la UI (menú, scroll, slider, HUD…) NO debe re-ejecutar
// el restore completo: re-crea MediaMetadata, re-rampa la ganancia y
// registra un evento de log por toque (ruido + micro-interferencia).
window.addEventListener('pointerdown', () => {
  if (!playing) return;
  const ctx = simulation.audio && simulation.audio.ctx;
  // force=true: el toque posterior es el gesto que iOS exige para reanudar;
  // debe reintentarse aunque un restore anterior esté en la ventana de settle.
  if (ctx?.state === 'suspended' || ctx?.state === 'interrupted') requestRestore(true);
}, { passive: true });

// Atajos de teclado: Espacio = play/pausa, ←/→ = cambiar de estado.
window.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
  const target = e.target;
  // Space y flechas pertenecen al control enfocado y a los diálogos.
  if (target instanceof Element && target.closest('button, input, select, textarea, a[href], [contenteditable], dialog')) return;
  if (e.code === 'Space') {
    e.preventDefault();
    if (e.repeat) return;
    if (playing) pauseSession('keyboard');
    else resumeSession('keyboard');
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    const visible = cards.filter((c) => !c.classList.contains('filtered-out'));
    if (!visible.length) return;
    const idx = visible.findIndex((c) => c.dataset.id === selected.id);
    const next = visible[(idx + (e.key === 'ArrowRight' ? 1 : -1) + visible.length) % visible.length];
    const targetState = STATES.find((st) => st.id === next.dataset.id);
    Promise.resolve(requestStateSelection(targetState)).then((changed) => {
      if (changed && selected.id === targetState.id) next.scrollIntoView({ block: 'nearest' });
    });
  }
});

// ---------------------------------------------------------------- Media Session + WakeLock
// Reproductor en las notificaciones y la pantalla de bloqueo (como Spotify):
// la sesión aparece con su nombre, frecuencias y portada, y se controla desde
// el sistema (play, pausa, siguiente, anterior y el seek del temporizador).
// Funciona en Android, escritorio y iOS (Safari 15.4+ / PWA instalada 16.4+).
const MEDIA_SESSION = 'mediaSession' in navigator ? navigator.mediaSession : null;

// ---- WakeLock ---------------------------------------------------------------
// Screen Wake Lock API: impide que el SO dimme/apague la pantalla mientras
// suena la sesión. En Android Chrome esto también previene la interferencia
// de audio al bloquear la pantalla. Se libera al pausar y se re-adquiere al
// volver al primer plano.
let _wakeLock = null;
async function acquireWakeLock() {
  if (!('wakeLock' in navigator)) return;
  if (_wakeLock && !_wakeLock.released) return;
  try {
    _wakeLock = await navigator.wakeLock.request('screen');
    ilog('wakelock', 'acquired');
    _wakeLock.addEventListener('release', () => {
      // Si se libera automáticamente (ej. al cambiar de tab), re-adquirir al volver.
      _wakeLock = null;
      ilog('wakelock', 'released');
    });
  } catch (_) {
    /* El usuario denegó o el navegador no soporta */
  }
}
async function releaseWakeLock() {
  if (_wakeLock && !_wakeLock.released) {
    try { await _wakeLock.release(); } catch (_) {}
    _wakeLock = null;
  }
}

// Volver al primer plano: re-adquirir el wake lock si la sesión sigue activa.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && playing) acquireWakeLock();
});

// ---- Permisos ---------------------------------------------------------------
// Un solo punto de entrada que pide notificaciones + wakeLock en el mismo
// gesto de usuario (play). Se muestra solo si aún no se ha decidido.
// LS_PERM_ASKED: guardamos si ya pedimos permisos para no molestar cada vez.
const LS_PERM_ASKED = 'ob-perm-asked-v1';
// El usuario puede desactivar los permisos desde el modal ⋯ → Permisos de la web.
const LS_PERM_DISABLED = 'vyneural_perms_disabled';

function permsDisabled() {
  return lsGet(LS_PERM_DISABLED, false) === true;
}

async function requestAllPermissions() {
  // La decisión (pura y testeada en src/core/permissions.js) dice QUÉ hay que
  // pedir en este momento: nada si están desactivados, nada si ya se decidió,
  // nada en iOS sin PWA instalada (no existe diálogo), y Wake Lock solo si
  // hay soporte y no está ya activo.
  const decision = evaluatePermissions({
    disabled: permsDisabled(),
    notificationSupported: notificationSupported(),
    notifPermission: notificationSupported() ? Notification.permission : null,
    wakeLockSupported: 'wakeLock' in navigator,
    wakeLockHeld: !!(_wakeLock && !_wakeLock.released),
    iosNeedsInstall: iosNeedsInstall(),
  });

  // 1. Notificaciones: SOLO para alarmas y recordatorios del sistema. El
  //    control del reproductor (Media Session) es una capacidad propia que
  //    NO depende de este permiso (P6).
  if (decision.willPromptNotifications) {
    try {
      await Notification.requestPermission();
    } catch (_) { /* denegado o no soportado */ }
  }

  // 2. WakeLock: mantiene la pantalla activa (no es una garantía de audio
  //    en segundo plano — P11; eso lo decide el navegador).
  if (decision.shouldAcquireWakeLock) await acquireWakeLock();

  // 3. Marcar como solicitado para no volver a preguntar
  lsSet(LS_PERM_ASKED, true);
}

// Alias para compatibilidad con el código antiguo
async function requestMediaNotificationPermission() {
  await requestAllPermissions();
}

// ---- Actualizar Media Session ------------------------------------------------
function updateMediaSession() {
  if (!MEDIA_SESSION) return;
  if (typeof MediaMetadata !== 'function') return;
  // P6 — en la APK el propietario de la MediaSession es el servicio NATIVO
  // (pantalla de bloqueo, notificación, Bluetooth): la web no declara ni
  // actualiza una segunda sesión — el SO vería dos. La WebView solo dibuja.
  if (nativeAudio()) return;

  const p = currentParams();

  // Artwork: intentamos con la portada real, con fallback al icono de la app.
  MEDIA_SESSION.metadata = new MediaMetadata({
    title: activeSnapshot?.name || selected.name,
    artist: 'Vyneural · Ondas binaurales',
    album: `${selected.band} · ${p.base} / ${(p.base + p.beat).toFixed(1)} Hz`,
    artwork: [
      { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  });

  // Estado de reproducción: 'playing' | 'paused' | 'none'
  MEDIA_SESSION.playbackState = playing ? 'playing' : 'paused';

  // setActive() (Chrome 92+): necesario para que Android muestre el widget en
  // el sombreado de notificaciones. Sin esto el metadata se asigna pero el
  // controlador no aparece hasta que el usuario baje la barra de notificaciones.
  if (typeof MEDIA_SESSION.setActive === 'function') {
    try { MEDIA_SESSION.setActive(playing); } catch (_) {}
  }

  ilog('mediasession', playing ? 'playing' : 'paused');
  updateMediaPosition();
}

// Barra de progreso del reproductor del sistema: sigue el temporizador de la
// sesión (si hay uno) y se refresca cada segundo mientras suena, como la barra
// de YouTube. Con ∞ no hay duración definida y el estado de posición se
// limpia: el controlador del sistema queda solo con play/pausa (sin barra),
// exactamente como un contenido sin duración en YouTube.
let lastPosUpdate = 0;
function updateMediaPosition() {
  if (!MEDIA_SESSION || !playing) return;
  if (!timerMinutes || !timerEnd) {
    // Sin duración: limpiar el estado de posición previo (p. ej. al pasar de
    // un temporizador a ∞ a mitad de sesión) para que la barra desaparezca.
    // setPositionState(null) resetea el estado (web.dev + W3C MediaSession).
    try {
      MEDIA_SESSION.setPositionState(null);
    } catch (_) {
      try {
        MEDIA_SESSION.setPositionState({});
      } catch (_) {
        /* el navegador no soporta posición */
      }
    }
    return;
  }
  const now = Date.now();
  if (now - lastPosUpdate < 1000) return;
  lastPosUpdate = now;
  const dur = timerMinutes * 60;
  const pos = Math.max(0, Math.min(dur, (timerEnd - now) / 1000));
  try {
    MEDIA_SESSION.setPositionState({ duration: dur, playbackRate: 1, position: pos });
  } catch (_) {
    /* el navegador no soporta positionState */
  }
}

const seekBy = (secs) => {
  if (!playing || !timerMinutes || !timerEnd) return;
  const dur = timerMinutes * 60;
  const pos = Math.max(0, Math.min(dur, (timerEnd - Date.now()) / 1000 + secs));
  timerEnd = Date.now() + (dur - pos) * 1000;
};
const moveTrack = (dir) => {
  const visible = cards.filter((c) => !c.classList.contains('filtered-out'));
  if (!visible.length) return;
  const idx = visible.findIndex((c) => c.dataset.id === selected.id);
  const next = visible[(idx + dir + visible.length) % visible.length];
  requestStateSelection(STATES.find((st) => st.id === next.dataset.id));
};
// P5 — API de control web estable para integraciones (teclado, scripts,
// bookmarks, home automation): window.__vyneural con las mismas acciones
// que Media Session + lectura de estado. Nunca rompe el flujo de la UI.
// Independiente de MEDIA_SESSION a propósito: el WebView de la APK no
// expone `navigator.mediaSession` (a diferencia de Chrome for Android), y
// esto vivía adentro de `if (MEDIA_SESSION)` — window.__vyneural (y con él
// cualquier integración/automatización) simplemente no existía ahí, aunque
// no tiene nada que ver con la Media Session API.
window.__vyneural = {
  // Native Play update coordinator can only ask whether the foreground home
  // is idle. It never changes playback or triggers a web prompt.
  nativeUpdatePromptLanguage: () => {
    const overlay = [...document.querySelectorAll('dialog[open], [role="dialog"][aria-modal="true"], .modal:not(.hidden)')]
      .some(el => !el.hidden && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
    return nativeUpdatePromptLanguage({
      playing, sessionStarted: Boolean(sessionStartTime), routine: Boolean(seq), jam: sessionJam.active(),
      hidden: document.hidden, listening: document.documentElement.classList.contains('vy-listening'),
      overlay, language: getUpdateLanguage(),
    });
  },
  play: () => { if (!playing) resumeSession('api'); return window.__vyneural.state(); },
  pause: () => { if (playing) pauseSession('api'); return window.__vyneural.state(); },
  toggle: () => { if (playing) pauseSession('api'); else resumeSession('api'); return window.__vyneural.state(); },
  stop: () => { if (playing) stop(); return window.__vyneural.state(); },
  volumeUp: () => { setVolumeBy(0.1); return window.__vyneural.state(); },
  volumeDown: () => { setVolumeBy(-0.1); return window.__vyneural.state(); },
  next: () => moveTrack(1),
  prev: () => moveTrack(-1),
  seekBy,
  selectState: (id) => {
    const st = STATES.find((s) => s.id === id);
    if (st) requestStateSelection(st);
  },
  state: () => {
    const p = currentParams();
    return {
      playing,
      state: selected.id,
      name: activeSnapshot?.name || selected.name,
      base: p.base,
      beat: p.beat,
      wave: p.wave,
      volume: p.volume,
      timeLeft: timerEnd ? Math.max(0, Math.round((timerEnd - Date.now()) / 1000)) : null,
    };
  },
};
window.__vyneural.state();
if (MEDIA_SESSION) {
  try {
    // P6 — en la APK los controles del SO (lock screen, notificación,
    // Bluetooth) los maneja la MediaSession NATIVA; la web no registra
    // handlers propios (una sola sesión por app).
    if (nativeAudio()) {
      ilog('mediasession', 'apk-native-owner');
    } else {
      // Pausa/play REALES (tipo YouTube): pausar congela el temporizador y un
      // play posterior reanuda la MISMA sesión donde quedó; stop() solo lo
      // dispara la acción 'stop' del sistema (termina la sesión).
      MEDIA_SESSION.setActionHandler('play', () => { if (!playing) resumeSession('lock-screen'); });
      MEDIA_SESSION.setActionHandler('pause', () => { if (playing) pauseSession('lock-screen'); });
      MEDIA_SESSION.setActionHandler('stop', () => { if (playing) stop(); });
      MEDIA_SESSION.setActionHandler('previoustrack', () => moveTrack(-1));
      MEDIA_SESSION.setActionHandler('nexttrack', () => moveTrack(1));
      MEDIA_SESSION.setActionHandler('seekto', (d) => {
        if (d && d.seekTime != null && timerMinutes && timerEnd) {
          const dur = timerMinutes * 60;
          const pos = Math.max(0, Math.min(dur, d.seekTime));
          timerEnd = Date.now() + (dur - pos) * 1000;
        }
      });
      MEDIA_SESSION.setActionHandler('seekbackward', () => seekBy(-15));
      MEDIA_SESSION.setActionHandler('seekforward', () => seekBy(15));
      // Volumen del motor desde el sistema (asistentes, teclas de volumen del
      // controlador): mismo camino que el slider, nunca silencia ni satura.
      MEDIA_SESSION.setActionHandler('volumeup', () => setVolumeBy(0.1));
      MEDIA_SESSION.setActionHandler('volumedown', () => setVolumeBy(-0.1));
    }
  } catch (_) {
    /* setActionHandler no soportado (Safari < 15.4) */
  }
}

// ---------------------------------------------------------------- Estado
function updateStatus() {
  const p = currentParams();
  if (activeSnapshot) statusName.textContent = activeSnapshot.name;
  else statusName.innerHTML = `${selected.icon} ${profileTitle(selected)}`;
  statusFreqs.textContent = selected.fixedTone ? tUI('Izquierda: 3737 Hz · Derecha: 3741 Hz · Diferencia estéreo: 4 Hz', 'Left: 3737 Hz · Right: 3741 Hz · Stereo difference: 4 Hz') : `${tUI("Izquierda","Left")}: ${p.base} Hz · ${tUI("Derecha","Right")}: ${(p.base + p.beat).toFixed(1)} Hz · ${tUI("Latido percibido","Perceived beat")}: ${p.beat} Hz`;
  legendLeft.textContent = `${p.base} Hz`;
  legendRight.textContent = `${(p.base + p.beat).toFixed(1)} Hz`;
  legendBeat.textContent = `${p.beat} Hz`;
  const legendBeatLabel = document.getElementById('legend-beat-label');
  if (legendBeatLabel) legendBeatLabel.textContent = selected.fixedTone ? tUI('Diferencia estéreo', 'Stereo difference') : tUI('Cerebro · latido', 'Brain · beat');
  const dotL = document.getElementById('legend-dot-left');
  const dotR = document.getElementById('legend-dot-right');
  if (dotL) dotL.style.setProperty('--c', LANE_LEFT_COLOR);
  if (dotR) dotR.style.setProperty('--c', LANE_RIGHT_COLOR);
  statusState.textContent = playing ? tUI('● Reproduciendo','● Playing') : tUI('○ En pausa','○ Paused');
  lumi.setPlaying(playing);
  breathingGuide.sync();
  syncImmersiveTimer();
  updateMediaSession();
}

// ---------------------------------------------------------------- Visualizador
// Cimática (CymaticsRenderer): placa de Faraday con modos propios de Bessel,
// afinados a las frecuencias reales de la sesión. Gotas (la simulación de
// ondas en agua alternativa) fue retirada del producto — Cimática es ahora
// el único visualizador.
// cymatics ya fue instanciado arriba y pasado al SimulationEngine.

// ---------------------------------------------------------------- Más opciones (⋯)
// Menú desplegable: Panel Bineural Engine, Modo experimental y Permisos de la web.
// Evita superponer más botones sobre historial/alarma/viz-switch.
const moreBtn = document.getElementById('more-btn');
const moreMenu = document.getElementById('more-menu');

function closeMoreMenu() {
  if (!moreMenu) return;
  moreMenu.classList.add('hidden');
  if (moreBtn) moreBtn.setAttribute('aria-expanded', 'false');
}

function syncLumiMenuItem(value = lumi.isEnabled()) {
  const item = moreMenu?.querySelector('[data-action="lumi"]');
  if (!item) return;
  item.setAttribute('aria-pressed', String(value));
  item.querySelector('[data-lumi-label]').firstChild.textContent = value
    ? tUI('Ocultar LUMI', 'Hide LUMI') : tUI('Mostrar LUMI', 'Show LUMI');
}

if (moreBtn && moreMenu) {
  moreBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = moreMenu.classList.contains('hidden');
    moreMenu.classList.toggle('hidden', !open);
    moreBtn.setAttribute('aria-expanded', String(open));
    if (open) syncLumiMenuItem();
  });
  moreMenu.addEventListener('click', (e) => {
    const item = e.target.closest('.more-item');
    if (!item) return;
    closeMoreMenu();
    const action = item.dataset.action;
    if (action === 'fps') {
      const hud = byId('hud');
      if (hud) {
        const collapsed = hud.classList.contains('collapsed');
        hud.classList.toggle('collapsed', !collapsed);
        lsSet(LS_HUD, collapsed);
      }
    } else if (action === 'hud') {
      if (simulation) simulation.hud.toggleVisible();
    } else if (action === 'experiment') {
      openExperiment();
    } else if (action === 'permissions') {
      openPermissions();
    } else if (action === 'share') {
      // Compartir también desde el menú ⋯: disponible en pantalla completa
      // (igual que reportar un problema), mismo camino que el botón del lienzo.
      shareLink();
    } else if (action === 'history') {
      // Historial también desde el menú ⋯ (fullscreen incluido).
      openHistory();
    } else if (action === 'bug') {
      // La burbuja flotante se oculta en pantalla completa (CSS); desde el
      // menú ⋯ el chat de soporte sigue accesible (window.__bugReport lo
      // expone support-chat.js vía site.js — se mantiene ese nombre de API
      // por compatibilidad con este único punto de integración, aunque el
      // módulo que hay detrás ya no es el reporte de bugs por FormSubmit).
      if (window.__bugReport) window.__bugReport.open();
      else console.warn('[vyneural] support-chat no inicializado');
    } else if (action === 'lumi') {
      syncLumiMenuItem(lumi.toggleEnabled());
    }
  });
  document.addEventListener('click', (e) => {
    if (!moreMenu.classList.contains('hidden') && !moreMenu.contains(e.target) && !moreBtn.contains(e.target)) {
      closeMoreMenu();
    }
  });
  if (simulation) {
    simulation.hud.onVisibilityChange = (visible) => {
      const hudItem = moreMenu.querySelector('[data-action="hud"]');
      if (hudItem) hudItem.classList.toggle('active', visible);
    };
  }
}

// ---------------------------------------------------------------- Modo experimental (Fase 10)
// Compara condiciones de estímulo en el modelo reducido (simulación headless,
// reproducible con semilla). Ver src/core/experiments.js.
const experimentModal = document.getElementById('experiment-modal');
const expConditions = document.getElementById('exp-conditions');
const expConditionsSettings = document.getElementById('exp-conditions-settings');
const expCarrier = document.getElementById('exp-carrier');
const expBeat = document.getElementById('exp-beat');
const expCarrierV = document.getElementById('exp-carrier-v');
const expBeatV = document.getElementById('exp-beat-v');
const expDuration = document.getElementById('exp-duration');
const expSeed = document.getElementById('exp-seed');
const expRun = document.getElementById('exp-run');
const expResults = document.getElementById('exp-results');
const expExport = document.getElementById('exp-export');
let expCondition = 'binaural';
let expLast = null; // { runner, results }

function openExperiment() {
  if (experimentModal) experimentModal.classList.remove('hidden');
}
function closeExperiment() {
  if (experimentModal) experimentModal.classList.add('hidden');
}

if (experimentModal) {
  const expClose = document.getElementById('experiment-close');
  if (expClose) expClose.addEventListener('click', closeExperiment);
  experimentModal.addEventListener('click', (e) => {
    if (e.target === experimentModal) closeExperiment();
  });
}

// La condición del modo experimental es una sola: se elige desde el modal o
// desde los ajustes bajo el reproductor (fila nueva) y ambos se sincronizan.
// La sesión viva la registra (sessionLog) para no ocultar la condición real.
const EXP_CONDITION_TO_SESSION = {
  binaural: 'BINAURAL',
  'pure-tone': 'PURE_TONE_CONTROL',
  noise: 'NOISE_CONTROL',
  'amplitude-modulation': 'AMPLITUDE_MODULATION',
  none: 'SILENCE',
};

function setExpCondition(cond) {
  if (selected.fixedTone) cond = 'binaural';
  expCondition = cond;
  [expConditions, expConditionsSettings].forEach((group) => {
    if (!group) return;
    group.querySelectorAll('.exp-cond').forEach((c) => { c.classList.toggle('active', c.dataset.cond === cond); c.disabled = Boolean(selected.fixedTone); });
  });
  // La condición cambia el estímulo REAL: se reconstruye el audio en vivo con
  // crossfade (sin clics ni reinicio de sesión) y se registra el cambio.
  if (simulation && simulation.audio) {
    simulation.audio.setCondition(cond);
    if (playing && sessionLog) {
      sessionLog.conditionChanged({ condition: EXP_CONDITION_TO_SESSION[cond] || cond });
    }
    // Ambientes: solo las condiciones rítmicas (binaural/AM) respiran al
    // latido; las demás respiran a un ritmo natural lento.
    const rhythmic = cond === 'binaural' || cond === 'amplitude-modulation';
    if (ambient && ambient.ctx) {
      ambient.setBeat(rhythmic ? currentParams().beat : 0.3, simulation.audio.getBeatEpoch());
    }
  }
}

[expConditions, expConditionsSettings].forEach((group) => {
  if (!group) return;
  group.addEventListener('click', (e) => {
    const b = e.target.closest('.exp-cond');
    if (!b) return;
    setExpCondition(b.dataset.cond);
    saveSession();
  });
});

// ── Ajustes desplegables ────────────────────────────────────────────────────
// Duración, ambiente, portadora, forma de onda y condición experimental quedan
// plegados bajo un botón (el usuario pidió que se desplieguen con un toque).
// El estado abierto/cerrado se recuerda entre visitas.
const settingsToggle = document.getElementById('settings-toggle');
const settingsBody = document.getElementById('settings-body');
function toggleSettings(open) {
  if (!settingsBody) return;
  const on = open != null ? open : settingsBody.classList.contains('hidden');
  settingsBody.classList.toggle('hidden', !on);
  if (settingsToggle) settingsToggle.setAttribute('aria-expanded', String(on));
  try {
    localStorage.setItem('vyneural_settings_open', on ? '1' : '0');
  } catch {
    /* sin almacenamiento */
  }
}
if (settingsToggle && settingsBody) {
  settingsToggle.addEventListener('click', () => toggleSettings());
  let saved = null;
  try {
    saved = localStorage.getItem('vyneural_settings_open');
  } catch {
    /* sin almacenamiento */
  }
  toggleSettings(saved === '1'); // por defecto: plegado
}

function syncExpLabels() {
  if (expCarrierV) expCarrierV.textContent = `${expCarrier.value} Hz`;
  if (expBeatV) expBeatV.textContent = `${expBeat.value} Hz`;
}
if (expCarrier && expBeat) {
  expCarrier.addEventListener('input', syncExpLabels);
  expBeat.addEventListener('input', syncExpLabels);
  syncExpLabels();
}

function renderExperiment(res) {
  expResults.classList.remove('hidden');
  const f = res.final;
  const fmt = (x, d = 2) => (typeof x === 'number' && isFinite(x) ? x.toFixed(d) : '--');
  const bar = (v) => `<div class="exp-bar"><i style="width:${Math.max(2, Math.min(100, v * 100))}%"></i></div>`;
  const bands = [
    ['Delta', f.neural.delta, 'δ'],
    ['Theta', f.neural.theta, 'θ'],
    ['Alpha', f.neural.alpha, 'α'],
    ['Beta', f.neural.beta, 'β'],
    ['Gamma', f.neural.gamma, 'γ'],
  ]
    .map(([n, v, g]) => `<div class="exp-band"><span>${g} ${n} <em>SIMULADO</em></span>${bar(v)}<b>${fmt(v)}</b></div>`)
    .join('');
  const cog = [
    ['Arousal', f.cognitive.arousal],
    ['Atención', f.cognitive.attention],
    ['Relajación', f.cognitive.relaxation],
    ['Flow', f.cognitive.flow],
  ]
    .map(([n, o]) => `<div class="exp-band"><span>${n} <em>ESTIMADO</em></span>${bar(o.value)}<b>${fmt(o.value)} <i>c ${fmt(o.confidence)}</i></b></div>`)
    .join('');

  expResults.innerHTML = `
    <div class="exp-head">
      <b>${res.conditionLabel}</b>
      <span>semilla ${res.seed} · ${res.durationSec} s</span>
    </div>
    <div class="exp-grid">
      <div class="exp-block">
        <div class="exp-title">ESTÍMULO <em>PHYSICAL</em></div>
        <div class="exp-line">Oído izquierdo <b>${fmt(res.stimulus.left, 1)} Hz</b></div>
        <div class="exp-line">Oído derecho <b>${fmt(res.stimulus.right, 1)} Hz</b></div>
        <div class="exp-line">Δf (latido físico) <b>${fmt(res.stimulus.difference, 2)} Hz</b></div>
        <div class="exp-line">Dominante simulada <b>${fmt(f.neural.dominantFreq, 1)} Hz</b></div>
      </div>
      <div class="exp-block">
        <div class="exp-title">BANDAS <em>SIMULADO</em></div>
        ${bands}
      </div>
      <div class="exp-block">
        <div class="exp-title">COGNITIVO <em>ESTIMADO</em></div>
        ${cog}
      </div>
      <div class="exp-block">
        <div class="exp-title">VISUAL <em>METÁFORA</em></div>
        <div class="exp-line">Coherencia <b>${fmt(f.visual.coherence)}</b></div>
        <div class="exp-line">Complejidad <b>${fmt(f.visual.complexity)}</b></div>
        <div class="exp-line">Movimiento <b>${fmt(f.visual.velocity)}</b></div>
        <div class="exp-line">PSD θ <b>${fmt(res.psdBands.theta, 3)}</b></div>
      </div>
    </div>
    <canvas id="exp-psd" class="exp-psd" width="640" height="180" aria-label="Espectro de potencia estimado"></canvas>
    <p class="exp-note">Espectro: reconstrucción sintética del EEG final (FFT 2048 @ 128 Hz). No es una medición fisiológica.</p>
  `;
  drawExpPsd(res.psd);
  expExport.classList.remove('hidden');
  // Lleva los resultados al viewport dentro del modal (están bajo el pliegue).
  const card = experimentModal ? experimentModal.querySelector('.modal-card') : null;
  if (card) card.scrollTo({ top: card.scrollHeight, behavior: 'smooth' });
}

function drawExpPsd(psd) {
  const cv = document.getElementById('exp-psd');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const W = cv.width;
  const H = cv.height;
  ctx.clearRect(0, 0, W, H);
  const FMAX = 50;
  const data = psd.filter((p) => p.freq <= FMAX);
  let maxP = 1e-9;
  for (const p of data) maxP = Math.max(maxP, p.power);
  ctx.strokeStyle = 'rgba(167,139,250,0.9)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  data.forEach((p, i) => {
    const x = (i / Math.max(1, data.length - 1)) * W;
    const y = H - 8 - (p.power / maxP) * (H - 20);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = '10px sans-serif';
  ctx.fillText('0', 2, H - 2);
  ctx.fillText('50 Hz', W - 34, H - 2);
}

if (expRun) {
  expRun.addEventListener('click', () => {
    try {
      const carrier = parseFloat(expCarrier.value) || 220;
      const beat = parseFloat(expBeat.value) || 10;
      const durationSec = parseInt(expDuration.value, 10) || 300;
      const seedRaw = (expSeed.value || '').trim();
      const seed = seedRaw === '' ? null : parseInt(seedRaw, 10) || null;
      const config = new SimulationConfig({
        carrier,
        beat,
        waveform: 'sine',
        condition: expCondition,
        durationSec,
        modelParams: null,
      });
      const runner = new ExperimentRunner({ config, seed });
      const results = runner.run({ durationSec, dt: 0.1 });
      expLast = { runner, results };
      renderExperiment(results);
    } catch (err) {
      expResults.innerHTML = `<p class="exp-error">Error en la simulación: ${err.message}</p>`;
      expExport.classList.add('hidden');
    }
  });
}

if (expExport) {
  expExport.addEventListener('click', () => {
    if (!expLast) return;
    const rec = expLast.runner.record(expLast.results);
    const blob = new Blob([experimentToJson(rec)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vyneural-experimento-${expLast.results.condition}-${expLast.results.seed}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  });
}

// ---------------------------------------------------------------- Permisos de la web
// Acceso directo para activar/desactivar los permisos que usa la app
// (notificaciones + Wake Lock). Al desactivar, la app deja de pedirlos y los
// recordatorios solo suenan en primer plano; el permiso de notificaciones del
// sistema solo puede revocarse en los ajustes del navegador (se explica en el modal).
const permissionsModal = document.getElementById('permissions-modal');
const permNotif = document.getElementById('perm-notif');
const permWakelock = document.getElementById('perm-wakelock');
const permEnabled = document.getElementById('perm-enabled');
const permNote = document.getElementById('perm-note');

// Reportado en vivo: la fila "Notificaciones push (servidor)" mostraba "No
// configurado" acá aunque /cuenta (que sí consulta pushStatus() siempre, sin
// depender del permiso del navegador ni de sesión) mostraba que SÍ estaba
// configurado — esta copia del modal nunca llamaba a pushStatus() por su
// cuenta: dependía de que ui/auth.js la hubiera pedido antes (solo pasa
// logueado y con Notification.permission distinto de "granted"), así que en
// muchos casos abría con el caché vacío. El endpoint es público (config del
// servidor, no del usuario) — no hace falta esperar nada para pedirlo acá. Un
// reintento corto cubre además un cold start del backend (Render free tier).
const PUSH_STATUS_RETRY_MS = [3000, 6000, 12000, 20000]; // ~41s — cold start típico
async function refreshPushStatusWithRetry() {
  for (let attempt = 0; ; attempt++) {
    try {
      await pushStatus();
      renderPermissionState();
      return;
    } catch (_) {
      if (attempt >= PUSH_STATUS_RETRY_MS.length) return;
      await new Promise((r) => setTimeout(r, PUSH_STATUS_RETRY_MS[attempt]));
    }
  }
}

function openPermissions() {
  installStatisticsPermission(permissionsModal);
  renderPermissionState();
  if (permissionsModal) permissionsModal.classList.remove('hidden');
  // Permisos reales: si aún no se decidió y no están desactivados, se piden
  // en este mismo gesto (el clic en el menú ⋯ es válido). En Android el
  // navegador muestra el diálogo del sistema; en iOS requiere la PWA.
  if (!permsDisabled() && notificationSupported() && Notification.permission === 'default') {
    requestAllPermissions().then(() => renderPermissionState());
  }
  refreshPushStatusWithRetry();
}
function closePermissions() {
  if (permissionsModal) permissionsModal.classList.add('hidden');
}
// Acceso directo desde el navbar de cualquier página (⋯ → Permisos, ver
// src/ui/auth.js): si ya estamos acá, llama esto in situ; si no, auth.js
// navega a /#permisos y el bloque de abajo lo abre solo al cargar.
window.__vyneural.openPermissions = openPermissions;

function permissionStateText() {
  return notifStateText({
    notificationSupported: notificationSupported(),
    notifPermission: notificationSupported() ? Notification.permission : null,
    iosNeedsInstall: iosNeedsInstall(),
  });
}

function renderPermissionState() {
  if (!permNotif) return;
  // P0: la UI lee la matriz fusionada (web + bridge nativo si la APK existe).
  const caps = mergedCapabilities();
  const notifPerm = caps.notifications.permission;
  const isNative = caps.native;
  permNotif.textContent = caps.notifications.label;
  permNotif.className = 'perm-state' + (notifPerm === 'granted' ? ' ok' : ' warn');
  const wakeActive = caps.wakeLock.active;
  permWakelock.textContent = caps.wakeLock.label;
  permWakelock.className = 'perm-state' + (wakeActive ? ' ok' : ' warn');
  // Fila Media Session: no es un permiso; es una capacidad del navegador.
  const permMs = document.getElementById('perm-mediasession');
  if (permMs) {
    permMs.textContent = caps.mediaSession.label;
    permMs.className = 'perm-state' + (caps.mediaSession.active ? ' ok' : ' warn');
  }
  // Fila plataforma: solo visible cuando corre dentro de la APK Android.
  const permPlatformRow = document.getElementById('perm-platform-row');
  const permPlatform = document.getElementById('perm-platform');
  if (permPlatformRow && permPlatform) {
    permPlatformRow.style.display = isNative ? '' : 'none';
    permPlatform.textContent = isNative ? `Android (bridge v${nativeBridge.getState().version || '?'})` : 'Web / PWA';
    permPlatform.className = 'perm-state ok';
  }
  // Fila Push: refleja el estado REAL del backend (consultado en el arranque).
  const permPush = document.getElementById('perm-push');
  if (permPush) {
    permPush.textContent = caps.push.label;
    permPush.className = 'perm-state ' + (caps.push.configured ? 'ok' : 'warn');
  }
  // Botones nativos contextuales: solo cuando la APK existe y el estado real
  // del sistema lo amerita (denegado para siempre / no autorizado). Un solo
  // botón cubre las tres causas reales de "no llega/no suena": sin permiso
  // de notificaciones concedido, abre esos ajustes primero; ya concedido
  // pero sin acceso a No Molestar, salta a ese permiso (bug reportado: llega
  // pero a veces sin alarma — ver setBypassDnd en NotificationHelper.kt v8);
  // con todo eso resuelto, salta al canal de alarma (Importancia) — Android
  // puede bajarla sola al descartar notificaciones sin abrirlas, reportado
  // en vivo. Se fusionó en uno para no sumar otro botón más a esta fila.
  const btnNotifSettings = document.getElementById('perm-notif-settings');
  if (btnNotifSettings) {
    btnNotifSettings.classList.toggle('hidden', !isNative);
    const dndNeedsSetup = !!(caps.alarmChannel && caps.alarmChannel.supported && !caps.alarmChannel.dndBypassGranted);
    // Ver mismo bloque en ui/permissions-modal.js — duplicado porque esta
    // fila también vive en el panel del generador, no solo en el modal.
    const importanceDegraded = !!(
      caps.alarmChannel &&
      caps.alarmChannel.supported &&
      typeof caps.alarmChannel.importance === 'number' &&
      caps.alarmChannel.importance < 4
    );
    btnNotifSettings.textContent =
      notifPerm !== 'granted'
        ? 'Abrir ajustes de notificación'
        : dndNeedsSetup
          ? 'Permitir alarma en No Molestar'
          : importanceDegraded
            ? '⚠️ Las alarmas están silenciadas — tocá para arreglarlo'
            : 'Revisar sonido/vibración de alarma';
    btnNotifSettings.classList.toggle(
      'perm-test-urgent',
      notifPerm === 'granted' && !dndNeedsSetup && importanceDegraded,
    );
    btnNotifSettings.dataset.notifGranted = notifPerm === 'granted' ? '1' : '0';
    btnNotifSettings.dataset.dndNeedsSetup = notifPerm === 'granted' && dndNeedsSetup ? '1' : '0';
  }
  const btnExactSettings = document.getElementById('perm-exact-settings');
  if (btnExactSettings) {
    btnExactSettings.classList.toggle(
      'hidden',
      !(isNative && caps.exactAlarms.supported && !caps.exactAlarms.granted),
    );
  }
  const permBatteryRow = document.getElementById('perm-battery-row');
  const permBattery = document.getElementById('perm-battery');
  if (permBatteryRow && permBattery) {
    permBatteryRow.style.display = isNative ? '' : 'none';
    permBattery.textContent = caps.batteryUnrestricted.label;
    permBattery.className = 'perm-state' + (caps.batteryUnrestricted.granted ? ' ok' : ' warn');
  }
  const btnBatterySettings = document.getElementById('perm-battery-settings');
  if (btnBatterySettings) {
    btnBatterySettings.classList.toggle('hidden', !(isNative && !caps.batteryUnrestricted.granted));
  }
  const permAutostartRow = document.getElementById('perm-autostart-row');
  const permAutostart = document.getElementById('perm-autostart');
  if (permAutostartRow && permAutostart) {
    permAutostartRow.style.display = isNative && caps.autostartGuidance.supported ? '' : 'none';
    permAutostart.textContent = caps.autostartGuidance.label;
    permAutostart.className = 'perm-state warn';
  }
  const btnAutostartSettings = document.getElementById('perm-autostart-settings');
  if (btnAutostartSettings) {
    btnAutostartSettings.classList.toggle('hidden', !(isNative && caps.autostartGuidance.supported));
  }

  // P8 — antes se auto-abría el detalle colapsado si había algo accionable
  // ahí adentro (mismo bloque en ui/permissions-modal.js) — reportado como
  // "relleno" que aparece siempre. Lo accionable ya tiene su propio botón
  // visible arriba; el detalle queda siempre plegado, el usuario lo abre si
  // quiere.
  const disabled = permsDisabled();
  permEnabled.textContent = enabledStateText(disabled);
  permEnabled.className = 'perm-state' + (disabled ? ' bad' : ' ok');
  permNote.textContent = disabled
    ? 'Permisos desactivados: la app no volverá a pedirlos y los recordatorios solo sonarán en primer plano. Reactívalos cuando quieras.'
    : iosNeedsInstall()
      ? 'En iOS las notificaciones y el control del reproductor requieren la app instalada: Compartir → Añadir a pantalla de inicio. En Android se piden al tocar “Activar permisos” o al pulsar play.'
      : 'Las notificaciones del sistema solo pueden revocarse en los ajustes del navegador; aquí solo se desactiva su uso en Vyneural (incluye liberar el Wake Lock).';
}

if (permissionsModal) {
  const permClose = document.getElementById('permissions-close');
  if (permClose) permClose.addEventListener('click', closePermissions);
  permissionsModal.addEventListener('click', (e) => {
    if (e.target === permissionsModal) closePermissions();
  });
  document.getElementById('perm-on').addEventListener('click', async () => {
    lsSet(LS_PERM_DISABLED, false);
    // Gesto de usuario: puede mostrar el diálogo de notificaciones del sistema.
    await requestAllPermissions();
    renderPermissionState();
  });
  document.getElementById('perm-off').addEventListener('click', async () => {
    await releaseWakeLock();
    lsSet(LS_PERM_DISABLED, true);
    renderPermissionState();
  });
  // Ajustes reales de la APK (P1.5 Fase 9/10): notificaciones denegadas →
  // botón directo a los ajustes del SO; alarmas exactas sin autorizar →
  // botón al diálogo de autorización. Nunca se fingen permisos concedidos.
  const btnNotifSettings = document.getElementById('perm-notif-settings');
  if (btnNotifSettings) {
    btnNotifSettings.addEventListener('click', () => {
      const b = nativeAudio();
      if (!b) return;
      if (btnNotifSettings.dataset.notifGranted !== '1') {
        if (b.openNotificationSettings) b.openNotificationSettings();
      } else if (btnNotifSettings.dataset.dndNeedsSetup === '1') {
        if (b.openDndAccessSettings) b.openDndAccessSettings();
      } else if (b.openAlarmChannelSettings) {
        b.openAlarmChannelSettings();
      }
    });
  }
  const btnExactSettings = document.getElementById('perm-exact-settings');
  if (btnExactSettings) {
    btnExactSettings.addEventListener('click', () => {
      const b = nativeAudio();
      if (b && b.requestExactAlarmPermission) b.requestExactAlarmPermission();
    });
  }
  const btnBatterySettings = document.getElementById('perm-battery-settings');
  if (btnBatterySettings) {
    btnBatterySettings.addEventListener('click', () => {
      const b = nativeAudio();
      if (b && b.requestIgnoreBatteryOptimizations) b.requestIgnoreBatteryOptimizations();
    });
  }
  const btnAutostartSettings = document.getElementById('perm-autostart-settings');
  if (btnAutostartSettings) {
    btnAutostartSettings.addEventListener('click', () => {
      const b = nativeAudio();
      if (b && b.requestAutostartSettings) b.requestAutostartSettings();
    });
  }
}

// El DPR y la cadencia del agua se acotan para limitar el coste visual.
const IS_TOUCH =
  typeof matchMedia === 'function' && matchMedia('(hover: none) and (pointer: coarse)').matches;

function resizeCanvas() {
  // En táctil el dpr se topa en 2: a dpr 3 el canvas pinta 2,25× más píxeles
  // por el mismo tamaño visual (el suavizado es imperceptible a esa escala).
  const dpr = IS_TOUCH ? Math.min(devicePixelRatio || 1, 2) : devicePixelRatio || 1;
  // Primero TODAS las lecturas, después TODAS las escrituras: escribir
  // `canvas.width` invalida el layout, así que leer `clientHeight` justo
  // después obligaba a recalcularlo de forma sincrónica (reflow forzado).
  const cw = canvas.clientWidth;
  const ch = canvas.clientHeight;
  const width = Math.max(1, Math.round(cw * dpr));
  const height = Math.max(1, Math.round(ch * dpr));
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
}
// Coalesce viewport and observed layout changes into a single paint. No
// playback, timer or breathing state is altered when a device is rotated.
let resizeFrame = 0;
function queueCanvasResize() {
  if (resizeFrame) return;
  resizeFrame = requestAnimationFrame(() => { resizeFrame = 0; resizeCanvas(); });
}
window.addEventListener('resize', queueCanvasResize);
window.addEventListener('orientationchange', queueCanvasResize);
window.visualViewport?.addEventListener('resize', queueCanvasResize);
if (typeof ResizeObserver !== 'undefined') {
  const canvasResizeObserver = new ResizeObserver(queueCanvasResize);
  canvasResizeObserver.observe(canvas);
}
// Diferido al primer pintado (ver afterFirstPaint()): `canvas.clientWidth`
// es una lectura geométrica, y en el top-level del módulo era la que acababa
// pagando el primer layout completo de la página — 728 ms medidos con 4× de
// throttling de CPU una vez diferidas las otras cuatro. Diferirlo no cambia
// nada visible: drawVisual() vuelve a leer `canvas.width` en CADA frame, así
// que el visualizador se dibuja al tamaño por defecto un par de frames (con
// el loader todavía encima) y se corrige solo en cuanto esto corre.
afterFirstPaint(resizeCanvas);

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// (LANE_LEFT_COLOR_RGB, LANE_RIGHT_COLOR_RGB y ACCENT_RGB se declaran arriba,
// junto al estado de la app, para que el arranque las use.)

let nextVizFrame = 0;
// Frecuencias visuales suavizadas (τ = 1,5 s, el mismo ramp que el audio):
// cuando la portadora o el latido cambian, el agua y la placa se afinan
// gradualmente — el cambio de frecuencia SE VE poco a poco, sin saltos de
// ritmo ni reencuadres bruscos. El tintineo web toma los ciclos del reloj
// del AudioContext por separado para seguir los picos del latido.
let visBase = 220;
let visBeat = 6;
let lastVizT = 0;
let vizWarm = false;
// FIX (auditoría P7 2026-09-03): volumen y forma de onda alimentan el MISMO
// cómputo visual por cuadro que base/beat/color de arriba, pero se leían
// crudos (currentParams()) sin ningún suavizado — un arrastre rápido del
// slider de volumen o cambiar de onda saltaba de golpe en vez de ir "poco a
// poco" como el resto. Mismo criterio de EMA que visBase/visBeat.
let visVolume = 0.6;
// Acota SOLO la frecuencia que ve el renderer de Cimática al rango soportado
// por el motor de física (mismo 60-1000Hz del slider principal, index.html).
// Una frecuencia personalizada guardada (hasta 19999Hz vía freq-modal.js) o
// un deep link ?freq= sin tope puede superar ese rango, y entonces el patrón
// deja de SEGUIR a la frecuencia: la rejilla de autovalores del motor
// (m∈[0,6] × n∈[1,MAX_RADIAL_MODE=24] en plate-field.js) se agota en
// ω(6,24)/π ≈ 1854,6 Hz, así que por encima de eso el selector de modo
// devuelve SIEMPRE (m=6, n=24) y el dibujo queda congelado — idéntico a
// 3000, 10000 o 19999 Hz. El clamp existe por eso: para mantener la
// representación dentro del tramo donde cada frecuencia resuelve una
// resonancia distinta, alineado con el rango del slider.
//
// CORRECCIÓN (auditoría 2026-11-09): este comentario decía antes que arriba
// de 1000 Hz "lorentz() colapsa la amplitud a 0 y la gota desaparece". Es
// falso, medido: lorentz(δ) sí se va a ~0 (3,3e-6 a 3000 Hz, 1,1e-8 a
// 19999 Hz), pero TODOS los términos que lo usan tienen piso no-cero
// (cymatics.js: ampS1 = 0,16 + 0,26·lorentz → 0,16; ampS2 → 0,10;
// ampD1 → 0,16; ampD2 → 0,10; ampD3 → 0,055) y la capa DOMINANTE
// (`ampDom[i] = 1.0 * evo(...)`) no pasa por lorentz() en absoluto. El
// patrón sigue perfectamente visible hasta 19999 Hz; lo que se pierde es
// la correspondencia frecuencia→figura, no la figura. NO usar esta función
// para nada que afecte audio.
function clampVisualFreq(f) {
  return Math.min(1000, Math.max(60, f));
}

let visualizerInView = true;
if (typeof IntersectionObserver === 'function') {
  visualizerInView = false;
  const visualizerObserver = new IntersectionObserver(([entry]) => {
    visualizerInView = entry.isIntersecting;
  });
  visualizerObserver.observe(canvas);
}

function drawVisual(now) {
  requestAnimationFrame(drawVisual);
  // Segundo plano: no hay nada que renderizar. La simulación visual se
  // congela (P21) y, al volver, la fase se reconstruye desde el reloj de
  // audio (AudioClock) — no se repiten frames perdidos ni se quema CPU.
  if (document.hidden || !visualizerInView) return;
  // Usa intervalos de reloj: el coste no crece con la frecuencia de pantalla
  // y el rasterizador CPU conserva margen mientras se reproduce audio.
  if (now + 0.7 < nextVizFrame) return;
  const interval = 1000 / (cymatics.usesCpu ? 24 : IS_TOUCH || !playing ? 30 : 60);
  nextVizFrame += interval;
  if (nextVizFrame <= now) nextVizFrame = now + interval;
  perfTick();
  const w = canvas.width;
  const h = canvas.height;
  const p = currentParams();
  // Suavizado de la frecuencia visual: EMA con τ = 1,5 s hacia la frecuencia
  // REAL (la del motor). Protección NaN/Infinity por si el input personalizado
  // quedó vacío. El primer frame inicializa sin glide (evita un barrido de
  // arranque al cargar).
  const dts = lastVizT ? Math.min(0.1, (now - lastVizT) / 1000) : 0.016;
  lastVizT = now;
  // Clamp SOLO visual (auditoría ronda 2, 2026-11-06): una frecuencia
  // personalizada guardada o un deep link ?freq= puede superar el rango del
  // slider (60-1000Hz) — por encima de eso la rejilla de modos del motor de
  // Cimática (m∈[0,6] × n∈[1,MAX_RADIAL_MODE=24] en plate-field.js, techo
  // ω(6,24)/π ≈ 1854,6 Hz) se satura y el patrón se congela en un único
  // modo para TODO el tramo superior, dejando de representar la frecuencia.
  // (Sigue visible — ver la corrección detallada en clampVisualFreq arriba;
  // no "colapsa a 0" como decía este comentario antes.) El audio real
  // (p.base, usado por applyAudio()/simulation.start(), que no pasa por
  // tb/visBase) sigue sonando a la frecuencia exacta guardada — regla de
  // oro: solo se acota la REPRESENTACIÓN, nunca el audio.
  const tb = clampVisualFreq(isFinite(p.base) ? p.base : visBase);
  const tbt = isFinite(p.beat) ? p.beat : visBeat;
  // Volumen: mismo pipeline que base/beat/color, ver arriba (auditoría P7).
  // Slider continuo (τ=0,35s, más ágil que el color: un arrastre de volumen
  // se espera responsivo, similar al ramp de 200ms del motor de audio).
  const targetVolume = isFinite(p.volume) ? p.volume : visVolume;
  if (!vizWarm) {
    vizWarm = true;
    visBase = tb;
    visBeat = tbt;
    visVolume = targetVolume;
    ACCENT_RGB_VIS = ACCENT_RGB.slice();
    LANE_LEFT_COLOR_RGB_VIS = LANE_LEFT_COLOR_RGB.slice();
    LANE_RIGHT_COLOR_RGB_VIS = LANE_RIGHT_COLOR_RGB.slice();
  } else {
    const kS = 1 - Math.exp(-dts / 1.5);
    visBase += (tb - visBase) * kS;
    visBeat += (tbt - visBeat) * kS;
    // Mismo criterio de suavizado que la frecuencia, pero τ = 0,7 s (más
    // ágil: un cambio de color instantáneo se nota de golpe, no necesita
    // tanta inercia como una re-afinación de tono) — el salto duro de color
    // al cambiar de estado era la transición más brusca del visualizador.
    const kC = 1 - Math.exp(-dts / 0.7);
    for (let i = 0; i < 3; i++) {
      ACCENT_RGB_VIS[i] += (ACCENT_RGB[i] - ACCENT_RGB_VIS[i]) * kC;
      LANE_LEFT_COLOR_RGB_VIS[i] += (LANE_LEFT_COLOR_RGB[i] - LANE_LEFT_COLOR_RGB_VIS[i]) * kC;
      LANE_RIGHT_COLOR_RGB_VIS[i] += (LANE_RIGHT_COLOR_RGB[i] - LANE_RIGHT_COLOR_RGB_VIS[i]) * kC;
    }
    const kV = 1 - Math.exp(-dts / 0.35);
    visVolume += (targetVolume - visVolume) * kV;
  }
  const beat = Math.max(0.5, visBeat);

  // ----- Condición experimental → física visual ---------------------------
  // La condición elegida (Fase 16) cambia CÓMO se excita el agua y la placa,
  // no solo el audio: tono puro → patrón estacionario simétrico de un solo
  // tono; AM → la placa respira con la envolvente; ruido → régimen turbulento
  // sin estructura tonal; silencio → agua en calma. Las condiciones sin
  // batido real (tono puro, ruido, silencio) respiran a ritmo natural en
  // lugar de pulsar con el latido (el motor de audio devuelve fase nula).
  const cond = expCondition;
  const rhythmic = cond === 'binaural' || cond === 'amplitude-modulation';
  // En Android el reloj de la WebView es un espejo mudo. El servicio
  // nativo comparte la frecuencia, pero no la fase de su oscilador.
  const beatSample = playing && rhythmic && !nativeAudio() ? simulation.audio.getBeatSample() : null;
  const phase = beatSample ? beatSample.cycles - Math.floor(beatSample.cycles) : 0.25;
  const eased = 0.5 + 0.5 * Math.cos(2 * Math.PI * phase);
  const breath = breathingGuide.visual();
  const guideGpu = cymatics.render(ctx2d, w, h, {
    breathing: breath,
    // Frecuencias ya suavizadas: la placa se afina gradualmente y sus
    // modos dominantes se reorganizan poco a poco al cambiar el tono.
    base: visBase,
    beat,
    beatHz: tbt,
    playing,
    pulse: eased,
    beatSample,
    lampColor,
    lampMoving,
    condition: cond,
    // Volumen y forma de onda ya se calculaban en currentParams() pero
    // nunca llegaban al renderer (auditoría 2026-08-29): subir/bajar el
    // volumen o cambiar sine↔square no cambiaba nada visualmente. Ahora sí.
    // Volumen SUAVIZADO (visVolume, auditoría P7): un arrastre rápido del
    // slider ya no salta de golpe, mismo criterio que base/beat/color.
    volume: visVolume,
    wave: selectedWave,
    // Izquierda azul, centro morado (acento del estado), derecha rosa.
    // Versión SUAVIZADA (ver ACCENT_RGB_VIS): el color de la placa ya no
    // salta de golpe al cambiar de estado.
    colors: [LANE_LEFT_COLOR_RGB_VIS, ACCENT_RGB_VIS, LANE_RIGHT_COLOR_RGB_VIS],
  });
  if (breath) breathingGuide.setRenderer(guideGpu ? 'webgl' : 'svg');
}
requestAnimationFrame(drawVisual);

// Restaura la sesión guardada: volumen, ambientes, volúmenes por capa y
// temporizador (el estado lo elige el deep link o el guardado).
function restoreSession(saved, { jamRevision = false } = {}) {
  if (!saved) return;
  if (Object.prototype.hasOwnProperty.call(saved, 'breathing')) {
    breathingGuide.set(saved.breathing, { restart: !jamRevision, preservePause: jamRevision });
  }
  // P3 — validación de corrupción: los valores se aceptan solo si son finitos
  // y están en rango. Un localStorage corrupto (NaN, fuera de rango) no debe
  // romper la UI ni dejar el volumen/sesión en un estado imposible.
  if (typeof saved.volume === 'number' && Number.isFinite(saved.volume) && saved.volume >= 0 && saved.volume <= 1) {
    volumeLevel = saved.volume;
    volume.value = String(saved.volume);
    if (volumeLabel) volumeLabel.textContent = `${Math.round(saved.volume * 100)}%`;
    simulation.setVolume(volumeLevel);
  }
  if (Array.isArray(saved.ambient)) {
    ambientTypes = new Set(
      saved.ambient.filter((t) => ['lluvia', 'rio', 'bosque', 'pajaros', 'oceano', 'fuego'].includes(t)),
    );
  }
  if (typeof saved.ambientVolume === 'number' && Number.isFinite(saved.ambientVolume) && saved.ambientVolume >= 0 && saved.ambientVolume <= 1) {
    ambientVolumeLevel = saved.ambientVolume;
    ambientVolume.value = String(saved.ambientVolume);
    ambientVolumeLabel.textContent = `${Math.round(saved.ambientVolume * 100)}%`;
    ambient.setVolume(ambientVolumeLevel);
  }
  if (saved.layerVolumes && typeof saved.layerVolumes === 'object') {
    document.querySelectorAll('#ambient-volumes input').forEach((inp) => {
      const v = saved.layerVolumes[inp.dataset.type];
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1) {
        inp.value = String(v);
        const label = inp.closest('.av').querySelector('b');
        label.textContent = `${Math.round(v * 100)}%`;
        ambient.setLayerVolume(inp.dataset.type, v);
      }
    });
  }
  if (typeof saved.timer === 'number' && Number.isFinite(saved.timer) && saved.timer >= 0) {
    timerMinutes = saved.timer;
    timerOptions.querySelectorAll('.timer-btn').forEach((b) =>
      b.classList.toggle('active', parseInt(b.dataset.minutes, 10) === saved.timer),
    );
  }
  if (WAVES.some((w) => w.id === saved.wave)) {
    selectedWave = saved.wave;
  }
  // Valores del panel personalizado (base y ritmo). Solo se restauran si no
  // vienen valores explícitos por deep link (?f1=… / ?freq=…), que tienen
  // prioridad para que los enlaces compartidos sigan funcionando.
  const deepFreqActive = isFinite(deepFreq) && deepFreq > 0;
  const deepF1Active = isFinite(deepF1) && deepF1 > 0 && carrier === 'personalizado';
  if (saved.custom && !deepFreqActive && !deepF1Active) {
    if (typeof saved.custom.base === 'number' && isFinite(saved.custom.base) && saved.custom.base > 0) {
      customBase.value = String(saved.custom.base);
    }
    if (Number.isFinite(saved.custom.beat) && saved.custom.beat >= 0) {
      setCustomBeat(saved.custom.beat);
    }
  }
}

// ---------------------------------------------------------------- Recordatorio de sesión
const alarmBtn = document.getElementById('alarm-btn');
const alarmModal = document.getElementById('alarm-modal');
// P6 — el <input type="time"> nativo tiene un bug de conversión confirmado
// en producción dentro del WebView de la APK (12:56 PM guardado como
// 00:56); en la APK se reemplaza por un selector propio (mismo nodo/id,
// ver ui/apk-time-picker.js). En web/desktop queda el input nativo tal cual.
if (nativeBridge.present) mountApkTimePicker('alarm-time');
const alarmTime = document.getElementById('alarm-time');
const alarmState = document.getElementById('alarm-state');
const alarmCustom = document.getElementById('alarm-custom');
const alarmBase = document.getElementById('alarm-base');
const alarmBeat = document.getElementById('alarm-beat');
const alarmWave = document.getElementById('alarm-wave');
const alarmMinutes = document.getElementById('alarm-minutes');
const alarmPerm = document.getElementById('alarm-perm');
const alarmSave = document.getElementById('alarm-save');
const alarmEditCancel = document.getElementById('alarm-edit-cancel');
const alarmGcal = document.getElementById('alarm-gcal');
const alarmIcs = document.getElementById('alarm-ics');
const alarmView = document.getElementById('alarms-view');
const alarmViewList = document.getElementById('alarms-view-list');
const alarmBadge = document.getElementById('alarm-badge');
// P7 — personalización de alarma (sonido/vibración/posponer, solo APK). Ver
// mismo patrón en rutina.js::wireReminderForm().
const alarmVibration = document.getElementById('alarm-vibration');
const alarmSoundPick = document.getElementById('alarm-sound-pick');
const alarmSoundName = document.getElementById('alarm-sound-name');
const alarmSnoozeEnabled = document.getElementById('alarm-snooze-enabled');
const alarmSnoozeMinutes = document.getElementById('alarm-snooze-minutes');
const alarmHistoryWrap = document.getElementById('alarm-history-wrap');
const alarmHistoryList = document.getElementById('alarm-history-list');
const alarmEditFields = document.getElementById('alarm-edit-fields');
const alarmSettingsToggle = document.getElementById('alarm-settings-toggle');
const alarmSettingsPanel = document.getElementById('alarm-settings-panel');

// Minutos al posponer solo importa si "Permitir posponer" está activado —
// atenuarlo/deshabilitarlo cuando no aplica es más claro que dejarlo
// habilitado sin efecto.
function syncSnoozeMinutesEnabled() {
  if (!alarmSnoozeMinutes || !alarmSnoozeEnabled) return;
  alarmSnoozeMinutes.disabled = !alarmSnoozeEnabled.checked;
}
if (alarmSnoozeEnabled) {
  alarmSnoozeEnabled.addEventListener('change', syncSnoozeMinutesEnabled);
  syncSnoozeMinutesEnabled();
}

// P7 — sonido elegido con el picker del sistema: vive fuera del form porque
// no hay que perderlo al re-renderizar (mismo criterio que
// rutina.js::pendingReminderSoundUri).
let pendingAlarmSoundUri = null;
// Modo edición: si tiene valor, alarmSave actualiza esa alarma (local +
// nube) en vez de crear una nueva. Ver beginEditAlarm()/endEditAlarm().
let editingAlarmId = null;

if (alarmSoundPick) {
  alarmSoundPick.addEventListener('click', async () => {
    alarmSoundPick.disabled = true;
    try {
      const result = await pickAlarmSound();
      if (result && result.uri) {
        pendingAlarmSoundUri = result.uri;
        if (alarmSoundName) alarmSoundName.textContent = result.name || 'Tono elegido';
      }
    } finally {
      alarmSoundPick.disabled = false;
    }
  });
}

// Selector de estados: presets + personalizado.
STATES.filter(s => !s.fixedTone).forEach((s) => {
  const opt = document.createElement('option');
  opt.value = s.id;
  opt.textContent = s.custom ? tUI('Personalizado (a tu medida)','Custom (your way)') : `${profileTitle(s)} · ${s.band}`;
  alarmState.appendChild(opt);
});

function alarmPreset() {
  return STATES.find((s) => s.id === alarmState.value) || STATES[0];
}

function defaultAlarmTime() {
  const d = new Date(Date.now() + 15 * 60000);
  d.setMinutes(Math.ceil(d.getMinutes() / 5) * 5, 0, 0);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

// Marca visualmente el botón "Ajustes de alarma" y auto-abre el panel
// cuando hay de verdad algo para resolver (permiso denegado, alarma no
// exacta) — antes esto vivía en un <details> propio ("Estado de las
// notificaciones"), ahora consolidado dentro de Ajustes de alarma.
function setAlarmTroubleshootIssue(issue) {
  if (alarmSettingsToggle) alarmSettingsToggle.classList.toggle('has-issue', issue);
  // 2026-09-24: ya no fuerza abrir el panel en cada apertura de la campana
  // (mismo fix que permissions-modal.js — reportado como "relleno" volver a
  // ver el panel desplegado cada vez). El dot de .has-issue basta como aviso;
  // el usuario lo abre si quiere.
  applyAlarmBellBadge();
}

// 2026-09-24: la campana (el ícono, no solo el modal ya abierto) tiene que
// avisar sin que el usuario tenga que entrar — cantidad de notificaciones no
// vistas si no hay ningún problema, o "!" en ámbar si sí lo hay (prioridad:
// un problema de permisos es más urgente que un conteo). El botón para
// arreglarlo sigue siendo el único consolidado hoy (permissions-modal.js) —
// esto solo hace que el aviso sea visible ANTES de abrir la campana.
let cachedUnseenNotifCount = 0;
function applyAlarmBellBadge() {
  if (!alarmBadge) return;
  const hasIssue = !!(alarmSettingsToggle && alarmSettingsToggle.classList.contains('has-issue'));
  if (alarmBtn) alarmBtn.classList.toggle('has-issue', hasIssue);
  if (hasIssue) {
    alarmBadge.textContent = '!';
    alarmBadge.classList.remove('hidden');
  } else if (cachedUnseenNotifCount > 0 && getAccessToken()) {
    alarmBadge.textContent = String(cachedUnseenNotifCount);
    alarmBadge.classList.remove('hidden');
  } else {
    alarmBadge.classList.add('hidden');
  }
}

// Consulta el historial SIN avanzar el watermark (eso lo hace solo
// renderAlarmHistory, al abrir la campana) — mismo criterio de "primerísima
// apertura no cuenta como no vistas" para evitar el mismo efecto de
// "aparecen y se borran solas" ya resuelto para la lista (ver
// ALARM_NOTIF_SEEN_KEY más abajo).
async function refreshAlarmBellBadge() {
  if (!getAccessToken()) {
    cachedUnseenNotifCount = 0;
    applyAlarmBellBadge();
    return;
  }
  try {
    const items = (await listAlarmNotifications(20)) || [];
    const seenBefore = lsGet(ALARM_NOTIF_SEEN_KEY, null);
    cachedUnseenNotifCount = seenBefore ? items.filter((n) => n.created_at && n.created_at > seenBefore).length : 0;
  } catch (_) {
    /* sin red: se mantiene el último valor conocido, no se oculta el badge por un error transitorio */
  }
  applyAlarmBellBadge();
}

function refreshAlarmPerm() {
  // 2026-09-24 (simplificar permisos): notificaciones bloqueadas, canal
  // degradado y alarmas exactas comparten UN solo botón de arreglo — el de
  // "Permisos de la web" (permissions-modal.js). Acá solo queda el texto de
  // estado + el dot de .has-issue, sin botones propios duplicados.
  const exactP = document.getElementById('alarm-exact');
  const nativeNote = document.getElementById('alarm-native-note');
  // APK: el permiso de notificaciones REAL es el de Android (POST_NOTIFICATIONS),
  // lo consulta el bridge (nunca inventa estado). Si está denegado, la
  // notificación nativa se omite en silencio: se avisa y se ofrece abrir los
  // ajustes del sistema (P4 — permiso denegado ≠ alarma silenciosa).
  const b = nativeAudio();
  if (b) {
    const info = b.getState ? b.getState().info : null;
    const np = info ? info.notificationPermission : null;
    const hasPendingAlarms = info?.alarmCount > 0;
    if (nativeNote) nativeNote.classList.remove('hidden');
    const exact = info ? info.exactAlarmsGranted : null;
    if (exactP) {
      exactP.textContent =
        exact === false
          ? '⏰ Sin permiso de alarmas exactas, Android puede demorar el aviso.'
          : '⏰ Alarma exacta: dispara a la hora indicada aunque la app esté cerrada.';
    }
    if (np === 'DENIED' || np === 'DENIED_PERMANENTLY') {
      alarmPerm.textContent =
        np === 'DENIED_PERMANENTLY'
          ? '🚫 Notificaciones bloqueadas de forma permanente en Android: la alarma se guardará pero no podrá avisarte. Activá el permiso desde Permisos de la web.'
          : '⚠️ Notificaciones bloqueadas en Android: la alarma se guardará pero no podrá avisarte. Activalo desde Permisos de la web.';
      setAlarmTroubleshootIssue(hasPendingAlarms);
      return;
    }
    if (np === 'GRANTED') {
      const ch = info ? info.alarmChannel : null;
      const usedAlarmsBefore = !!(ch && ch.exists); // mismo proxy que degraded-alarm-banner.js: el canal se crea al usar la primera alarma
      const importanceDegraded = !!(
        usedAlarmsBefore && (info.defaultAlarmCount ?? info.alarmCount) > 0 &&
        typeof ch.importance === 'number' && ch.importance < 4
      );
      // Bug real (2026-10-17): exact alarms es un permiso de SISTEMA
      // (requiere concesión manual desde Android 13+, no se pide solo), no
      // depende de si esta persona usó alarmas antes — sin este gate daba
      // "!" en la campana para CUALQUIER instalación nueva apenas se
      // concedía el permiso de notificaciones, sin ninguna alarma creada.
      const exactMissing = usedAlarmsBefore && exact === false;
      if (importanceDegraded) {
        alarmPerm.textContent =
          '⚠️ El canal de alarmas tiene prioridad reducida. Revisá los ajustes de notificaciones de Android.';
      } else {
        alarmPerm.textContent = '✅ Notificaciones de Android activadas: la alarma avisa aunque la app esté cerrada.';
      }
      setAlarmTroubleshootIssue(hasPendingAlarms && (exactMissing || importanceDegraded));
      return;
    }
    alarmPerm.textContent = '🔔 Al guardar, te pediremos permiso de notificaciones en Android.';
    setAlarmTroubleshootIssue(false);
    return;
  }
  if (nativeNote) nativeNote.classList.add('hidden');
  if (exactP) exactP.textContent = '';
  if (!notificationSupported()) {
    alarmPerm.textContent = 'Tu navegador no soporta notificaciones: usá el respaldo de calendario.';
    setAlarmTroubleshootIssue(true);
    return;
  }
  const p = Notification.permission;
  if (p === 'granted') alarmPerm.textContent = '✅ Notificaciones activadas: te avisaremos a la hora elegida.';
  else if (p === 'denied') alarmPerm.textContent = '⚠️ Notificaciones bloqueadas: activalas en el navegador o usá el respaldo de calendario.';
  else alarmPerm.textContent = '🔔 Al guardar, te pediremos permiso para notificarte.';
  if (iosNeedsInstall()) {
    alarmPerm.textContent += ' En iPhone, instala Vyneural (Compartir → Añadir a pantalla de inicio) para recibir notificaciones.';
  }
  setAlarmTroubleshootIssue(p === 'denied');
  refreshAlarmHonestNote();
}

// Texto honesto del modal, DINÁMICO según el estado REAL del backend de push:
// si hay sesión y el backend tiene VAPID configurado, el aviso con la app
// cerrada SÍ es posible (web push) — no debe decirse "aún no está configurado".
function refreshAlarmHonestNote() {
  const note = document.querySelector('.alarm-honest-note');
  if (!note) return;
  const push = getCachedPushStatus();
  if (push && push.configured && getAccessToken()) {
    note.innerHTML =
      '✅ <strong>Web Push configurado:</strong> con la app cerrada, la notificación llega ' +
      'por el servidor (el respaldo de calendario sigue disponible como refuerzo). ' +
      'Con la pestaña abierta, la notificación local es inmediata.';
    return;
  }
  note.innerHTML =
    '⚠️ Con la app cerrada o congelada, la notificación local no puede dispararse ' +
    '(límite del navegador). El respaldo del calendario sí avisa a la hora exacta. ' +
    'Las notificaciones con la app cerrada (Web Push) requieren sesión y servidor ' +
    'configurado: activalas desde tu cuenta.';
}

// ── Gating por sesión: campana + notificaciones ─────────────────────────────
// Sin sesión no hay backend al que sincronizar nada (historial, recordatorios,
// ajustes de alarma) — la campana queda bloqueada. Crear un recordatorio
// nuevo YA no pasa por acá (P8: solo se crea desde /rutina, Premium-gateado
// ahí mismo — ver guardNewReminder en src/ui/premium-gate.js); la campana
// es ahora una vista de historial + edición/ajustes de lo que ya existe, así
// que no tiene sentido bloquearla completa para un usuario no-Premium con
// recordatorios grandfathered. Se re-evalúa al iniciar/cerrar sesión.
function updateAlarmGating() {
  const logged = !!getAccessToken();
  if (!logged) {
    alarmBtn.classList.add('locked');
    alarmBtn.setAttribute('aria-disabled', 'true');
    alarmBtn.setAttribute('title', 'Iniciá sesión para ver tus notificaciones y recordatorios');
    alarmBtn.setAttribute('aria-label', 'Iniciá sesión para ver tus notificaciones');
    if (alarmView) alarmView.classList.add('hidden');
    if (alarmBadge) alarmBadge.classList.add('hidden');
    return;
  }
  alarmBtn.classList.remove('locked');
  alarmBtn.removeAttribute('aria-disabled');
  alarmBtn.setAttribute('title', 'Notificaciones');
  alarmBtn.setAttribute('aria-label', 'Notificaciones');
  if (alarmView) alarmView.classList.toggle('hidden', getAlarms().length === 0);
  if (alarmBadge) alarmBadge.classList.toggle('hidden', getAlarms().length === 0);
}

function openAlarmModal() {
  if (!getAccessToken()) {
    showToast('🔒 Iniciá sesión para ver tus notificaciones y recordatorios');
    return;
  }
  updateAlarmGating();
  // La campana ya no crea desde cero — abrir desde el ícono siempre muestra
  // historial + ajustes, nunca el formulario de hora/frecuencia (eso solo
  // aparece vía beginEditAlarm(), al editar un recordatorio ya existente).
  endEditAlarm();
  refreshAlarmPerm();
  refreshAlarmHonestNote();
  renderAlarmHistory();
  alarmModal.classList.remove('hidden');
}

// Historial de notificaciones ENVIADAS por el backend (ver
// api/alarm-notifications.js) — no es confirmación de entrega/reproducción
// (REGLA DE ORO), se etiqueta como "enviada" en la UI a propósito.
const ALARM_CHANNEL_LABEL = { fcm: 'App (FCM)', web_push: 'Navegador (Web Push)', none: 'No se pudo enviar' };
// "De un solo uso": el backend guarda el historial completo (útil para
// diagnóstico), pero la vista solo debe mostrar lo nuevo desde la última
// vez que se abrió — un aviso de "llegó esto", no un log permanente que se
// acumula en pantalla. Mismo patrón que PENDING_SEEN_KEY: un watermark en
// localStorage, comparación por string funciona porque created_at es ISO
// 8601 (orden lexicográfico = orden cronológico).
const ALARM_NOTIF_SEEN_KEY = 'vyneural_alarm_notif_seen_before';
async function renderAlarmHistory() {
  if (!alarmHistoryWrap || !alarmHistoryList) return;
  if (!getAccessToken()) {
    alarmHistoryWrap.classList.add('hidden');
    return;
  }
  let items = [];
  try {
    items = (await listAlarmNotifications(20)) || [];
  } catch (_) {
    /* sin red / sin sesión válida: se deja la sección vacía, no rompe el modal */
  }
  const seenBefore = lsGet(ALARM_NOTIF_SEEN_KEY, null);
  // Primerísima apertura en este dispositivo/navegador (nunca hubo
  // watermark): sin este caso especial, acá se mostraba TODO el historial
  // acumulado del backend una vez, y en la siguiente apertura (watermark ya
  // fijado) la lista se veía "vacía" — reportado en vivo como que las
  // notificaciones "aparecen y después se borran solas". Tratarlas como ya
  // vistas desde el arranque (mismo estado estable que cualquier apertura
  // posterior sin novedades) evita ese efecto sin cambiar el criterio de
  // "solo lo nuevo desde la última vez".
  const firstEverOpen = seenBefore === null;
  if (seenBefore) items = items.filter((n) => n.created_at && n.created_at > seenBefore);
  if (items[0] && items[0].created_at) lsSet(ALARM_NOTIF_SEEN_KEY, items[0].created_at);
  if (firstEverOpen) items = [];
  // Se acaba de avanzar el watermark a "ahora" — ya no hay nada sin ver.
  cachedUnseenNotifCount = 0;
  applyAlarmBellBadge();
  alarmHistoryWrap.classList.toggle('hidden', items.length === 0);
  alarmHistoryList.innerHTML = '';
  items.forEach((n) => {
    const li = document.createElement('li');
    li.className = 'alarm-item';
    const info = document.createElement('span');
    info.className = 'alarm-item-info';
    const b = document.createElement('b');
    b.textContent = n.name || 'Recordatorio';
    const small = document.createElement('small');
    const when = n.created_at ? new Date(n.created_at).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
    const chan = ALARM_CHANNEL_LABEL[n.channel] || n.channel;
    small.textContent = `${when} · ${chan}${n.delivered ? '' : ' · no se pudo entregar'}`;
    info.append(b, small);
    li.append(info);
    alarmHistoryList.appendChild(li);
  });
}

function closeAlarmModal() {
  alarmModal.classList.add('hidden');
  endEditAlarm();
}

alarmBtn.addEventListener('click', openAlarmModal);
// Re-evaluar el bloqueo cuando cambia la sesión (login/logout/register).
document.addEventListener('vyneural:auth', updateAlarmGating);
document.getElementById('alarm-close').addEventListener('click', closeAlarmModal);
alarmModal.addEventListener('click', (e) => {
  if (e.target === alarmModal) closeAlarmModal();
});
if (alarmSettingsToggle && alarmSettingsPanel) {
  alarmSettingsToggle.addEventListener('click', () => {
    isPremiumUser().then((premium) => {
      if (premium) {
        alarmSettingsPanel.classList.toggle('hidden');
      } else {
        openPremiumRequired('Configurar tu alarma es parte de Vyneural Premium.');
      }
    });
  });
}

alarmState.addEventListener('change', () => {
  const custom = !!alarmPreset().custom;
  alarmCustom.classList.toggle('hidden', !custom);
  if (!custom) {
    alarmBase.value = String(alarmPreset().base);
    alarmBeat.value = String(alarmPreset().beat);
    alarmWave.value = 'sine';
  }
});

// ── P5 — rutina: selector de días de repetición (vacío = una sola vez) ──────
const alarmDaysEl = document.getElementById('alarm-days');
const DAY_LETTERS = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
function alarmDaysSelected() {
  if (!alarmDaysEl) return [];
  return [...alarmDaysEl.querySelectorAll('.alarm-day[aria-pressed="true"]')]
    .map((b) => parseInt(b.dataset.day, 10))
    .sort((a, b) => (a === 0 ? 7 : a) - (b === 0 ? 7 : b));
}
if (alarmDaysEl) {
  alarmDaysEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.alarm-day');
    if (!btn) return;
    const on = btn.getAttribute('aria-pressed') === 'true';
    btn.setAttribute('aria-pressed', String(!on));
  });
}
/** Próxima fecha ≥ fromMs cuyo día (getDay: 0=domingo…6=sábado) esté en days. */
function nextOccurrenceAt(hh, mm, days, fromMs = Date.now()) {
  if (!days || days.length === 0) return null;
  for (let i = 0; i < 9; i++) {
    const d = new Date(fromMs);
    d.setDate(d.getDate() + i);
    if (days.includes(d.getDay())) {
      const cand = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hh, mm, 0, 0);
      if (cand.getTime() >= fromMs) return cand.getTime();
    }
  }
  return null;
}
// Tira semanal (L M X J V S D) con los días marcados de la rutina. Solo
// existe en la APK (la web no guarda días): muestra de un vistazo qué días
// se repite el recordatorio.
function weekStripEl(days) {
  const wrap = document.createElement('span');
  wrap.className = 'week-strip';
  wrap.setAttribute('role', 'img');
  wrap.setAttribute('aria-label', 'Días de la rutina');
  DAY_LETTERS.forEach((letter, i) => {
    const cell = document.createElement('span');
    cell.className = 'ws-cell' + (days.includes(i) ? ' on' : '');
    cell.textContent = letter;
    wrap.appendChild(cell);
  });
  return wrap;
}

// La rutina (repetición por días) es EXCLUSIVA de la APK: solo el reloj del
// sistema puede reprogramar alarmas con la app cerrada. En web/PWA los días
// siempre se ignoran (recordatorio de una sola vez).
function isNativeAlarmOwner() {
  const b = nativeAudio();
  return alarmOwnerForPlatform(mergedCapabilities().platformKind, !!(b && b.scheduleAlarm)) === 'native';
}

function alarmConfig() {
  const st = alarmPreset();
  const minutes = parseInt(alarmMinutes.value, 10) || 0;
  const days = isNativeAlarmOwner() ? alarmDaysSelected() : [];
  if (st.custom) {
    return {
      name: 'Personalizado',
      freq: parseFloat(alarmBase.value) || 220,
      beat: parseFloat(alarmBeat.value) || 10,
      wave: alarmWave.value || 'sine',
      minutes,
      days,
    };
  }
  return { name: st.name, freq: st.base, beat: st.beat, wave: 'sine', minutes, days };
}

// P2 — propietario único de alarmas por plataforma (I6): en la APK la alarma
// la dispara el AlarmManager NATIVO del SO (sobrevive app cerrada, pantalla
// bloqueada y reboot vía BootReceiver); el scheduler web solo la conserva
// para la lista de la UI, marcada `external` para que NUNCA dispare en
// paralelo (no hay doble alarma ni doble notificación). En Web/PWA el
// scheduler web es el único dueño.
function scheduleNativeAlarm(alarm) {
  const b = nativeAudio();
  // P2 — decisión PURA del dueño (I6): solo el APK con bridge real es dueño
  // nativo; Web/PWA usan el scheduler web. Nunca ambos (un solo disparador).
  if (alarmOwnerForPlatform(mergedCapabilities().platformKind, !!(b && b.scheduleAlarm)) !== 'native') {
    return false;
  }
  const r = b.scheduleAlarm({
    alarmId: alarm.id,
    title: `Sesión ${Math.round(alarm.freq)} Hz`,
    body: `${alarm.name} · ${Math.round(alarm.freq)} Hz · ${alarm.beat} Hz`,
    atMs: alarm.nextAt,
    days: alarm.days && alarm.days.length ? alarm.days : undefined,
    // Deep link: al tocar la notificación, la app abre esta frecuencia exacta
    // en vez de la pantalla por defecto (paridad con las alarmas sincronizadas
    // desde la cuenta — ver AndroidBridge.kt SCHEDULE_ALARM).
    freq: alarm.freq,
    beat: alarm.beat,
    wave: alarm.wave || 'sine',
    // P7 — personalización de alarma (sonido/vibración/posponer), mismos
    // campos que rutina.js::scheduleNativeReminder.
    soundUri: alarm.soundUri || undefined,
    vibrationId: alarm.vibrationId || 'default',
    snoozeEnabled: !!alarm.snoozeEnabled,
    snoozeMinutes: alarm.snoozeMinutes || 5,
  });
  return !!(r && r.ok);
}
function cancelNativeAlarm(alarmId) {
  const b = nativeAudio();
  if (b && b.cancelAlarm) b.cancelAlarm(alarmId);
}
function cancelAlarmBoth(alarmId) {
  // P6-FEAT-001 — borrar también la copia en la nube (best-effort).
  const stored = getAlarms().find((a) => a.id === alarmId);
  if (stored && stored.cloudId && getAccessToken()) {
    deleteAlarm(stored.cloudId).catch(() => {});
  }
  cancelNativeAlarm(alarmId);
  alarmManager.cancel(alarmId);
}

// Editar = crear con el mismo id (AlarmManager.create() y scheduleAlarm()
// del bridge son idempotentes por id, ver core/alarm-manager.js::create) +
// PUT a la nube en vez de POST si ya tenía cloudId. endEditAlarm() vuelve el
// modal a modo "crear" (botón, cancelar, sonido pendiente).
function endEditAlarm() {
  editingAlarmId = null;
  pendingAlarmSoundUri = null;
  if (alarmEditCancel) alarmEditCancel.classList.add('hidden');
  if (alarmEditFields) alarmEditFields.classList.add('hidden');
  alarmSave.textContent = 'Guardar cambios';
}

function beginEditAlarm(alarm) {
  editingAlarmId = alarm.id;
  if (alarmEditFields) alarmEditFields.classList.remove('hidden');
  alarmTime.value = alarm.time || defaultAlarmTime();
  resyncApkTimePicker('alarm-time');
  const presetMatch = STATES.find(
    (s) => !s.custom && Math.abs(s.base - alarm.freq) < 0.001 && Math.abs(s.beat - alarm.beat) < 0.001,
  );
  const customState = STATES.find((s) => s.custom);
  alarmState.value = presetMatch ? presetMatch.id : customState ? customState.id : alarmState.value;
  const custom = !presetMatch;
  alarmCustom.classList.toggle('hidden', !custom);
  if (custom) {
    alarmBase.value = String(alarm.freq);
    alarmBeat.value = String(alarm.beat);
    alarmWave.value = alarm.wave || 'sine';
  }
  alarmMinutes.value = String(alarm.minutes || 30);
  if (alarmDaysEl) {
    alarmDaysEl.querySelectorAll('.alarm-day').forEach((b) => {
      const day = parseInt(b.dataset.day, 10);
      b.setAttribute('aria-pressed', String((alarm.days || []).includes(day)));
    });
  }
  if (alarmVibration) alarmVibration.value = alarm.vibrationId || 'default';
  pendingAlarmSoundUri = alarm.soundUri || null;
  if (alarmSoundName) alarmSoundName.textContent = alarm.soundUri ? 'Tono personalizado' : 'Predeterminado';
  if (alarmSnoozeEnabled) alarmSnoozeEnabled.checked = !!alarm.snoozeEnabled;
  if (alarmSnoozeMinutes) alarmSnoozeMinutes.value = String(alarm.snoozeMinutes || 5);
  syncSnoozeMinutesEnabled();
  if (alarmEditCancel) alarmEditCancel.classList.remove('hidden');
  alarmSave.textContent = 'Guardar cambios';
  refreshAlarmPerm();
  refreshAlarmHonestNote();
  alarmModal.classList.remove('hidden');
}

if (alarmEditCancel) {
  alarmEditCancel.addEventListener('click', () => {
    endEditAlarm();
    if (alarmVibration) alarmVibration.value = 'default';
    if (alarmSoundName) alarmSoundName.textContent = 'Predeterminado';
    if (alarmSnoozeEnabled) alarmSnoozeEnabled.checked = false;
    if (alarmSnoozeMinutes) alarmSnoozeMinutes.value = '5';
    syncSnoozeMinutesEnabled();
  });
}

alarmSave.addEventListener('click', async () => {
  // P8 — la campana ya no crea alarmas desde cero (solo se crean desde
  // /rutina): #alarm-edit-fields, donde vive este botón, solo se muestra
  // vía beginEditAlarm(), así que en la práctica editingAlarmId siempre
  // está seteado acá — este guard es defensivo, no un camino esperado.
  const editing = editingAlarmId ? getAlarms().find((a) => a.id === editingAlarmId) : null;
  if (!editing) {
    endEditAlarm();
    return;
  }
  const time = alarmTime.value || defaultAlarmTime();
  const cfg = alarmConfig();
  const days = cfg.days && cfg.days.length ? cfg.days : [];
  const [hh, mm] = time.split(':').map(Number);
  const nextAt = days.length
    ? nextOccurrenceAt(hh, mm, days) || nextAlarmAt(time).getTime()
    : nextAlarmAt(time).getTime();
  const alarm = {
    id: editing.id,
    time,
    ...cfg,
    days,
    nextAt,
    // P7 — personalización de alarma (solo APK, ver bloque in-app-only en
    // index.html). pendingAlarmSoundUri viene del picker del sistema.
    soundUri: pendingAlarmSoundUri || undefined,
    vibrationId: alarmVibration ? alarmVibration.value : 'default',
    snoozeEnabled: !!(alarmSnoozeEnabled && alarmSnoozeEnabled.checked),
    snoozeMinutes: alarmSnoozeMinutes ? parseInt(alarmSnoozeMinutes.value, 10) || 5 : 5,
  };
  if (editing.cloudId) alarm.cloudId = editing.cloudId;
  // APK: el dueño real es el AlarmManager nativo; el web queda como espejo
  // de la UI (external → nunca dispara). Web/PWA: dueño web.
  const nativeOwned = scheduleNativeAlarm(alarm);
  if (nativeOwned) alarm.external = true;
  await alarmManager.create(alarm);
  // P6-FEAT-001 — sincronizar al backend con sesión: el recordatorio vive en
  // la nube y el scheduler server-side envía el Web Push a la hora exacta
  // aunque la app esté cerrada. Best-effort (nunca rompe la alarma local).
  // Sin cloudId (alarma local que nunca llegó a sincronizarse), POST en vez
  // de PUT — sigue siendo una EDICIÓN desde la perspectiva del usuario, solo
  // cambia qué verbo HTTP hace falta para reflejarla en la nube.
  if (getAccessToken()) {
    let timezone = 'UTC';
    try {
      timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch (_) {
      /* sin zona del navegador */
    }
    const body = {
      name: alarm.name || 'Recordatorio',
      enabled: true,
      scheduled_at: new Date(alarm.nextAt).toISOString(),
      timezone,
      config: {
        freq: alarm.freq,
        beat: alarm.beat,
        wave: alarm.wave || 'sine',
        minutes: alarm.minutes || 0,
        // El id LOCAL identifica la notificación: el push del backend usa el
        // mismo tag que la notificación local → el navegador la REEMPLAZA y
        // no se muestran dos avisos cuando la app está abierta.
        localId: alarm.id,
        soundUri: alarm.soundUri,
        vibrationId: alarm.vibrationId,
        snoozeEnabled: alarm.snoozeEnabled,
        snoozeMinutes: alarm.snoozeMinutes,
      },
      repeat_rule: days.length ? rruleFor(days) : null,
      notification_enabled: true,
    };
    (alarm.cloudId ? updateAlarm(alarm.cloudId, body) : createAlarm(body))
      .then((saved) => {
        // Recordar el id del backend en la copia local para poder borrarla/editarla.
        if (saved && saved.id) {
          alarm.cloudId = saved.id;
          saveAlarms(getAlarms().map((a) => (a.id === alarm.id ? alarm : a)));
        }
      })
      .catch(() => {
        /* sin sesión válida / sin red: la alarma sigue local */
      });
  }
  renderAlarms();
  showToast(`Recordatorio actualizado para las ${time}`);
  const perm = await requestPermission();
  if (perm !== 'granted' && perm !== 'unsupported') {
    showToast('Activá las notificaciones o usá el respaldo de calendario');
  }
  refreshAlarmPerm();
  endEditAlarm();
});

function renderAlarms() {
  const alarms = getAlarms().slice().sort((a, b) => a.nextAt - b.nextAt);
  // La lista "Recordatorios activos" vivía también dentro del modal de la
  // campana (#alarm-list) — se sacó de ahí por ser redundante con esta
  // misma lista en el panel principal (#alarms-view-list, único lugar que
  // queda). Editar (✎) sigue abriendo este mismo modal vía beginEditAlarm().
  if (alarmView && alarmViewList) {
    alarmView.classList.toggle('hidden', alarms.length === 0 || !getAccessToken());
    alarmViewList.innerHTML = '';
    alarms.forEach((a) => {
      const li = document.createElement('li');
      li.className = 'alarm-view-item';
      const info = document.createElement('span');
      info.className = 'alarm-view-info';
      const b = document.createElement('b');
      b.textContent = a.name;
      const small = document.createElement('small');
      small.textContent = `${a.time} · ${Math.round(a.freq)} Hz · ${a.beat} Hz`;
      info.append(b, small);
      if (a.days && a.days.length) info.appendChild(weekStripEl(a.days));
      const edit = document.createElement('button');
      edit.className = 'alarm-edit';
      edit.setAttribute('aria-label', 'Editar recordatorio');
      edit.textContent = '✎';
      edit.addEventListener('click', () => beginEditAlarm(a));
      const del = document.createElement('button');
      del.className = 'alarm-del';
      del.setAttribute('aria-label', 'Eliminar recordatorio');
      del.textContent = '✕';
      del.addEventListener('click', () => {
        cancelAlarmBoth(a.id);
        renderAlarms();
      });
      li.append(info, edit, del);
      alarmViewList.appendChild(li);
    });
  }
  applyAlarmBellBadge();
  syncAppBadge(alarms.length);
  updateAlarmGating();
}

// Insignia en el icono de la app instalada (como una app nativa): muestra la
// cantidad de recordatorios pendientes. Solo aplica a la PWA instalada y a
// los navegadores que la soportan.
function syncAppBadge(count) {
  try {
    if (count > 0 && navigator.setAppBadge) navigator.setAppBadge(count).catch(() => {});
    else if (count === 0 && navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {});
  } catch (_) {
    /* sin insignias en este navegador */
  }
}


// Estado inicial del bloqueo por sesión (la campana arranca bloqueada si no
// hay sesión guardada; renderAlarms() la re-evalúa en cada render).
updateAlarmGating();

// Respaldo de calendario: aplican a la configuración actual del modal. En una
// rutina (con días) se calcula la próxima ocurrencia real y el evento repite
// en el calendario (RRULE en .ics / recur en Google Calendar).
function calendarConfig() {
  const cfg = alarmConfig();
  const time = alarmTime.value || defaultAlarmTime();
  const [hh, mm] = time.split(':').map(Number);
  const days = cfg.days && cfg.days.length ? cfg.days : [];
  const nextAt = days.length
    ? nextOccurrenceAt(hh, mm, days) || nextAlarmAt(time).getTime()
    : nextAlarmAt(time).getTime();
  return { ...cfg, time, days, nextAt };
}
alarmGcal.addEventListener('click', (e) => {
  const cfg = calendarConfig();
  e.currentTarget.href = buildGoogleCalendarUrl(cfg);
});
alarmIcs.addEventListener('click', () => {
  downloadIcs(calendarConfig());
});

// ── Sistema de recordatorios (P0: AlarmManager + NotificationManager) ────────
// AlarmManager es la ÚNICA autoridad: scheduler único, persistencia durable
// (IndexedDB + espejo localStorage), multi-tab (Web Locks / BroadcastChannel)
// y estados que impiden disparos duplicados. NotificationManager elige el
// provider real (Service Worker → Local → respaldo de calendario); Push está
// desactivado (sin backend) y la UI lo declara honestamente.
const notificationManager = createNotificationManager({
  notificationSupported,
  permissionsDisabled,
  swReady,
  permissionState: () =>
    typeof Notification !== 'undefined' ? Notification.permission : 'denied',
  showSwNotification,
  showLocalNotification,
  // Estado real del backend de push (consultado en initBackendIfConfigured).
  pushConfigured: !!(getCachedPushStatus() && getCachedPushStatus().configured),
});

const alarmManager = new AlarmManager({
  onFire: (alarm) => {
    // La alarma SIEMPRE intenta una notificación real del sistema, en primer
    // plano o en segundo plano: una alarma que solo suena sin nada visible no
    // es una alarma (el chime es el complemento audible, no el aviso). En
    // segundo plano la notificación es el aviso (y puede sonar/vibrar según
    // la plataforma); en primer plano se muestra igual en la sombra del
    // sistema y el chime refuerza. Si la notificación no se pudo mostrar
    // (permiso denegado / sin soporte), el chime queda como respaldo.
    // NUNCA arranca una sesión: una notificación no crea audio (Fase 21).
    const res = notificationManager.notify(alarm);
    const shown = !!(res && res.shown);
    if (alarm.days && alarm.days.length) {
      const [h, m] = String(alarm.time || '').split(':').map(Number);
      const nextAt = nextOccurrenceAt(h, m, alarm.days);
      if (nextAt) alarmManager.create({ ...alarm, id: alarm.id, nextAt }).catch(() => {});
    }
    if (playing || sessionStartTime) {
      if (!document.hidden) showToast(`Recordatorio de sesión de ${Math.round(alarm.freq)} Hz`);
      return;
    }
    if (document.hidden) {
      if (!shown) playChime();
      return;
    }
    // Primer plano: notificación real (arriba) + chime audible + estado
    // CONFIGURADO con la frecuencia exacta (P5.6 B1: la alarma avisa, nunca
    // arranca el reproductor).
    playChime();
    showToast(`¡Hora de tu sesión de ${Math.round(alarm.freq)} Hz!`);
    const custom = STATES.find((s) => s.custom);
    selectState(custom);
    carrier = 'personalizado';
    loadedCustomBase = alarm.freq;
    setCustomBeat(alarm.beat);
    selectedWave = WAVES.some((w) => w.id === alarm.wave) ? alarm.wave : 'sine';
    updateCustomLabels();
    syncWaveButtons();
    updateCustomPanel();
    updateCarrierWarning();
    updateStatus();
    if (alarm.minutes > 0) {
      timerMinutes = alarm.minutes;
      timerOptions.querySelectorAll('.timer-btn').forEach((btn) =>
        btn.classList.toggle('active', parseInt(btn.dataset.minutes, 10) === alarm.minutes),
      );
    }
    // P5.6 (B1) — la alarma AVISA pero NO arranca el reproductor: se eliminó
    // el start() automático (violaba la regla de oro: el disparo de una
    // alarma no es una causa de PLAY). El estado queda configurado con la
    // frecuencia exacta; el usuario toca play.
    if (!playing) showToast('Tu sesión está lista — toca play para comenzar 🎧');
  },
  onSync: renderAlarms,
  channel: typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('vyneural-alarms') : null,
  locks: typeof navigator !== 'undefined' && navigator.locks ? navigator.locks : null,
});
window.__alarmManager = alarmManager;
window.__notificationManager = notificationManager;

// Persistencia durable sin bloquear el arranque: el scheduler ya corre con el
// espejo localStorage; al abrir IndexedDB se migra y se re-sincroniza.
createDurableStore()
  .then((store) => {
    alarmManager.store = store;
    return alarmManager.init();
  })
  .then(renderAlarms)
  .catch(() => {});

// Diagnóstico honesto de notificaciones (Fase 24): expone el estado REAL de
// cada capacidad, no etiquetas. Depurable en window.__notificationDiagnostics().
window.__notificationDiagnostics = async () => {
  const caps = detectNotificationCapabilities({
    pushConfigured: !!(getCachedPushStatus() && getCachedPushStatus().configured),
  });
  const am = window.__alarmManager;
  const reg = typeof navigator !== 'undefined' && navigator.serviceWorker
    ? await navigator.serviceWorker.getRegistration().catch(() => null)
    : null;
  return {
    permission: caps.notifications.permission,
    notificationSupport: caps.notifications.supported,
    notificationActions: caps.notifications.actions,
    serviceWorker: caps.serviceWorker.supported,
    swRegistered: !!reg,
    pushSupport: caps.push.supported,
    pushConfigured: caps.push.configured,
    calendarSupport: caps.calendar,
    backgroundScheduling: caps.backgroundScheduling,
    alarmCount: am ? am.list().length : 0,
    activeScheduler: am ? am.activeScheduler : 'none',
    lastAlarm: am ? am.lastAlarm : null,
    lastNotification: am ? am.lastNotification : null,
    lastError: am ? am.lastError : null,
    providerStatus: window.__notificationManager ? window.__notificationManager.status() : null,
    summary: capabilitySummary(caps),
  };
};

// Sonda de plataforma para la matriz de compatibilidad en dispositivo real
// (docs/compatibility-matrix.md). Recoge TODO lo que la matriz necesita desde
// el propio dispositivo: abrir la consola, correr `await window.__platformProbe()`
// y pegar el JSON como evidencia de cada celda de la fila del dispositivo.
window.__platformProbe = async () => {
  const nav = typeof navigator !== 'undefined' ? navigator : null;
  const ua = nav ? nav.userAgent : null;
  const uaData = nav && nav.userAgentData
    ? {
        platform: nav.userAgentData.platform,
        mobile: nav.userAgentData.mobile,
        brands: nav.userAgentData.brands ? nav.userAgentData.brands.map((b) => `${b.brand} ${b.version}`) : null,
      }
    : null;
  let displayMode = 'browser';
  try {
    if (window.matchMedia('(display-mode: standalone)').matches) displayMode = 'standalone';
    else if (window.matchMedia('(display-mode: fullscreen)').matches) displayMode = 'fullscreen';
    else if (window.matchMedia('(display-mode: minimal-ui)').matches) displayMode = 'minimal-ui';
  } catch {
    /* sin matchMedia */
  }
  const caps = detectNotificationCapabilities({
    pushConfigured: !!(getCachedPushStatus() && getCachedPushStatus().configured),
  });
  const probe = typeof window.__audioProbe === 'function' ? window.__audioProbe() : null;
  const stats = probe && probe.stats;
  const transport = probe && probe.transport;
  const swReg = nav && nav.serviceWorker ? await nav.serviceWorker.getRegistration().catch(() => null) : null;
  const am = window.__alarmManager;
  return {
    capturedAt: new Date().toISOString(),
    device: {
      ua,
      platform: uaData ? uaData.platform : null,
      mobile: uaData ? uaData.mobile : null,
      isIOS: isIos(),
      isAndroid: /Android/i.test(ua || ''),
      touch: nav ? nav.maxTouchPoints > 0 : false,
      displayMode,
      standalone: displayMode === 'standalone' || nav.standalone === true,
    },
    audio: stats
      ? {
          ctxState: stats.ctxState,
          sampleRate: stats.sampleRate,
          rms: stats.rms,
          gain: stats.gain,
          oscillatorCount: stats.oscillatorCount,
          transportMode: transport ? transport.mode : null,
          fallbackApplied: transport ? transport.fallbackApplied : null,
          elementPaused: transport ? transport.elementPaused : null,
          elementCurrentTime: transport ? transport.elementCurrentTime : null,
          elementError: transport ? transport.elementError : null,
          hasMediaStreamDestination: transport ? transport.hasMediaStreamDestination : null,
        }
      : null,
    mediaSession: {
      supported: caps.mediaSession.supported,
      playbackState: nav && nav.mediaSession ? nav.mediaSession.playbackState : null,
    },
    wakeLock: {
      supported: !!(nav && 'wakeLock' in nav),
      active: !!(_wakeLock && !_wakeLock.released),
    },
    notifications: {
      permission: caps.notifications.permission,
      actions: caps.notifications.actions,
    },
    serviceWorker: { registered: !!swReg, scope: swReg ? swReg.scope : null },
    push: { supported: caps.push.supported, configured: caps.push.configured },
    badges: { setAppBadge: !!(nav && nav.setAppBadge) },
    alarms: am ? { count: am.list().length, scheduler: am.activeScheduler } : null,
    visual: {
      // Frecuencia suavizada con la que dibujan las ondas y la placa (τ=1,5 s)
      // vs. la frecuencia real del motor: durante una transición se ven
      // valores intermedios; en reposo coinciden.
      smoothedBase: Math.round(visBase * 10) / 10,
      smoothedBeat: Math.round(visBeat * 10) / 10,
      targetBase: Math.round((isFinite(currentParams().base) ? currentParams().base : visBase) * 10) / 10,
      targetBeat: Math.round((isFinite(currentParams().beat) ? currentParams().beat : visBeat) * 10) / 10,
    },
    // P0 — Bridge nativo (APK): presente solo cuando el shell Android inyectó
    // window.AndroidBridge. Sin APK, la web sigue siendo el único proveedor.
    platform: {
      runtime: nativeBridge.platform, // 'web' | 'android'
      kind: mergedCapabilities().platformKind, // desktop|android-browser|android-native|ios|unknown
      bridge: nativeBridge.getState(),
    },
    capabilities: {
      notifications: mergedCapabilities().notifications,
      backgroundAudio: mergedCapabilities().backgroundAudio,
      exactAlarms: mergedCapabilities().exactAlarms,
      mediaSession: mergedCapabilities().mediaSession,
    },
  };
};

// Vista inicial: sincroniza la lista y el badge con las alarmas guardadas
// (el primer tick del manager descarta las vencidas).
renderAlarms();

// ---------------------------------------------------------------- Arranque
// Deep link: ?state=meditacion abre directamente ese estado (tiene prioridad
// sobre la sesión guardada para que compartir funcione).
const deepParams = new URLSearchParams(location.search);
const deepSnapshot = decodeSnapshot(deepParams.get('session'));
const repeatRequested = deepParams.get('repeat') === '1';
const incomingShareId = shareIdentifier(deepParams.get('share_id'));
// Deep link limpio: /preset/:slug (ver vercel.json + api/preset/[slug].js
// para el SSR de metaetiquetas). Se traduce a los MISMOS parámetros que ya
// entiende todo el bloque de abajo (?state=/?carrier=/?freq=&beat=&wave=) —
// una sola fuente de verdad compartida con la Edge Function
// (shared/preset-catalog.js), aplicada ANTES de leer cualquier deepX para
// no duplicar su lógica de precedencia. Nunca setea autostart: llegar por
// un preset compartido no es una alarma, el play sigue siendo del usuario.
const presetSlugMatch = /^\/preset\/([^/]+)\/?$/.exec(location.pathname);
if (presetSlugMatch) {
  const preset = resolvePresetSlug(decodeURIComponent(presetSlugMatch[1]));
  if (preset) {
    if (preset.stateId) deepParams.set('state', preset.stateId);
    if (preset.carrier) deepParams.set('carrier', preset.carrier);
    if (preset.customBase != null) deepParams.set('freq', String(preset.customBase));
    if (preset.customBeat != null) deepParams.set('beat', String(preset.customBeat));
    if (preset.wave) deepParams.set('wave', preset.wave);
  }
}
const deepState = deepParams.get('state');
// Deep link de portadora: ?carrier=solfeggio/ancestral/schumann/personalizado
// marca la familia directamente. Por compatibilidad con enlaces antiguos,
// ?f1=528 / ?f1=136.1 / ?f1=194.7 se interpretan como esas familias, y
// cualquier otro f1 como portadora personalizada.
const deepCarrier = deepParams.get('carrier');
const deepF1 = parseFloat(deepParams.get('f1'));
if (deepCarrier && deepCarrier in CARRIER_BASE && deepCarrier !== 'estandar') {
  carrier = deepCarrier;
  // En la portadora personalizada el f1 viaja en la URL; las familias
  // fijas (Solfeggio/Ancestral) derivan la base del estado al cargar.
  if (deepCarrier === 'personalizado' && isFinite(deepF1) && deepF1 > 0) {
    customBase.value = String(Math.round(deepF1));
    customBaseLabel.textContent = `Portadora: ${Math.round(deepF1)} Hz`;
  }
} else if (deepF1 === 528) carrier = 'solfeggio';
else if (deepF1 === 963) carrier = 'solfeggio963';
else if (deepF1 === 136.1) carrier = 'ancestral';
else if (deepF1 === 194.7) carrier = 'schumann';
else if (isFinite(deepF1) && deepF1 > 0) {
  carrier = 'personalizado';
  customBase.value = String(Math.round(deepF1));
  customBaseLabel.textContent = `Portadora: ${Math.round(deepF1)} Hz`;
}
// P3 — la sesión se sanitiza ANTES de restaurar: un localStorage corrupto
// (NaN, fuera de rango) nunca rompe la restauración ni deja la UI en un
// estado imposible.
const savedSession = sanitizeSession(lsGet(LS_SESSION, null));
// Deep link de alarma: ?freq={base}&beat={ritmo}&wave={onda}&autostart=true
// configura el estado personalizado con la frecuencia exacta del recordatorio.
const deepFreq = parseFloat(deepParams.get('freq'));
const deepBeat = parseFloat(deepParams.get('beat'));
const deepWave = deepParams.get('wave');
// Portada propia sin escalar (ver _deep_link, backend/app/services/
// reminders.py) — junto con ?carrier= (arriba) reconstruye exactamente la
// sesión original en vez del resultado final congelado.
const deepOwnBase = parseFloat(deepParams.get('ownBase'));
const deepAutostart = deepParams.get('autostart') === 'true';
// Ambiente elegido al personalizar la frecuencia en /rutina (ver
// freqAmbient en rutina.js) — mismos ids que el mezclador de acá.
const AMBIENT_IDS = ['lluvia', 'rio', 'bosque', 'pajaros', 'oceano', 'fuego'];
const deepAmbient = (deepParams.get('ambient') || '')
  .split(',')
  .map((s) => s.trim())
  .filter((s) => AMBIENT_IDS.includes(s));
// Deep link de itinerario (rutina unificada): ?seq={json} — {name, steps}.
// Cada paso trae base/beat/wave/dur. Se sanitiza TODO (viene de la URL);
// nunca autoplay: la secuencia queda en pausa esperando el play del usuario.
const deepSeqRaw = deepParams.get('seq');
let deepSeq = null;
if (deepSeqRaw) {
  try {
    const d = JSON.parse(deepSeqRaw);
    const steps = (Array.isArray(d.steps) ? d.steps : [])
      .slice(0, 60)
      .map((s) => {
        const step = {
          name: typeof s.n === 'string' ? s.n.slice(0, 60) : '',
          base: isFinite(s.base) && s.base >= 2 && s.base <= 19999 ? +s.base : 220,
          beat: isFinite(s.beat) && s.beat >= 0 && s.beat <= 499 ? +s.beat : 10,
          wave: ['sine', 'triangle', 'square', 'sawtooth'].includes(s.wave) ? s.wave : 'sine',
          dur: isFinite(s.dur) && s.dur > 0 ? Math.min(86400, +s.dur) : 0,
        };
        if (s.mix && typeof s.mix === 'object') {
          step.mix = normalizeSnapshot({ ...s.mix, name: step.name, base: step.base, beat: step.beat, wave: step.wave, duration: step.dur });
        }
        return step;
      })
      .filter((s) => s.dur > 0);
    if (steps.length) {
      deepSeq = {
        name: typeof d.name === 'string' && d.name ? d.name.slice(0, 80) : 'Rutina',
        steps,
      };
    }
  } catch (_) {
    deepSeq = null;
  }
}
const customState = STATES.find((s) => s.custom);
let wantId = deepState || (savedSession && savedSession.state);
if (isFinite(deepFreq) && deepFreq > 0) {
  wantId = customState ? customState.id : wantId;
}
const legacyNativeAtBoot = nativeLegacyFixedToneSession();
if (legacyNativeAtBoot) syncNativeAudioStop();
const initial = legacyNativeAtBoot ? STATES[0] : STATES.find((s) => s.id === wantId) || STATES[0];
restoreSession(savedSession);
// Ambiente del deep link: DESPUÉS de restoreSession (que si no, lo pisa con
// lo guardado localmente — un array vacío en la sesión guardada es igual de
// válido que uno con datos para Array.isArray, así que el orden importa).
// Solo pisa el ambiente local si el enlace trae uno propio: una frecuencia
// personalizada SIN ambiente no debe silenciar el que ya tenías puesto acá.
if (isFinite(deepFreq) && deepFreq > 0 && deepAmbient.length) {
  ambientTypes = new Set(deepAmbient);
}
// Do not send a native RETUNE or change the volume before checking
// entitlement for a fixed tone already held by the service.
selectState(initial, { restoreNative: nativeFixedToneSession() });
// Portada/ritmo/onda del deep link de alarma — DESPUÉS de selectState(): si
// `selected` no era ya Personalizado, entrar a él por primera vez en este
// arranque resetea `carrier` a 'personalizado' (ver la declaración de
// selectState), así que setear esto antes se perdía en silencio. Mismo
// criterio que checkPendingReminder/customLoadSelect: NO se toca el slider
// (loadedCustomBase guarda el Hz exacto aparte — puede superar su tope si
// la sesión estaba afinada a una portadora), y sin una receta válida en
// ESTE link se fuerza 'personalizado' — sin esto, una familia que hubiera
// quedado cacheada de una sesión anterior (localStorage) podía reescalar
// un link que no la pedía.
if (isFinite(deepFreq) && deepFreq > 0) {
  const hasCarrierRecipe =
    deepCarrier && deepCarrier in CARRIER_BASE && deepCarrier !== 'estandar' && isFinite(deepOwnBase);
  if (!hasCarrierRecipe) carrier = 'personalizado';
  loadedCustomBase = hasCarrierRecipe ? deepOwnBase : deepFreq;
  setCustomBeat(deepBeat);
  selectedWave = WAVES.some((w) => w.id === deepWave) ? deepWave : 'sine';
  // selectState() ya llamó a updateStatus() internamente más arriba, pero
  // con el carrier/loadedCustomBase todavía sin corregir — se reafirma acá.
  updateStatus();
}
// P-BUG — el restore de sesión de arriba (savedSession/localStorage) y el
// deep link de alarma pueden dejar seleccionado un preset Personalizado o
// premiumOnly SIN pasar por el gate de click (línea ~818) ni por el listener
// vyneural:auth (más abajo, que solo corrige durante ESTA carga si hay un
// login/logout real): si la cuenta activa en este arranque ya no es
// premium (ej. se cerró sesión en /cuenta con Personalizado guardado de una
// cuenta anterior, y se vuelve a abrir el generador ya logueado en la cuenta
// free, sin que dispare un evento de login en esta carga), el preset quedaba
// premium para una cuenta que no lo es. Mismo criterio/funciones que ya usa
// el listener de auth de más abajo.
const initialPremium = verifyPremiumSession();
// El filtro arranca en la vista curada 'Destacados' (los más populares), o en
// el filtro que el usuario dejó guardado. Si el enlace profundo o la sesión
// abren otro estado, seguir a su objetivo.
const savedGoal = savedSession && savedSession.goal;
const validGoals = [...goalFilter.querySelectorAll('.band-chip')].map((c) => c.dataset.goal);
// Solo cuenta como deep link explícito si viene de una alarma (?freq=…), de
// una portadora con f1 fija, o de un estado distinto al de la sesión guardada
// (los enlaces que la propia app reescribe en la URL al recargar no deben
// descartar el filtro guardado).
const deepLinked =
  Boolean(deepSnapshot || repeatRequested) ||
  isFinite(deepF1) ||
  isFinite(deepFreq) ||
  Boolean(deepAutostart) ||
  (Boolean(deepState) && (!savedSession || deepState !== savedSession.state));
const initialGoal =
  !deepLinked && validGoals.includes(savedGoal)
    ? savedGoal
    : initial.featured
      ? 'destacados'
      : goalOf(initial).id;
const goalChips = [...goalFilter.querySelectorAll('.band-chip')];
goalChips.forEach((c) => c.classList.toggle('active', c.dataset.goal === initialGoal));
applyGoalFilter(initialGoal);
updateCustomLabels();
syncWaveButtons();
// Marca la portadora activa (fila principal y modo girado) y muestra el panel.
syncCarrierChips();
// Rutina secuencial desde la vista Tu rutina: configura el primer paso y
// muestra la barra EN PAUSA — el audio nace solo con un play del usuario.
if (deepSeq) {
  seq = deepSeq;
  applySeqStep(0);
}
const repeatOrigin = { kind: 'session_repeated', source: 'session_repeat' };
if (deepSnapshot) prepareSessionSnapshot(deepSnapshot, incomingShareId ? { kind: 'shared_playback', source: 'session_link', shareId: incomingShareId } : repeatRequested ? repeatOrigin : null);
else if (repeatRequested && lastSessionSnapshot) prepareSessionSnapshot(lastSessionSnapshot, repeatOrigin);
updateCustomPanel();
updateCarrierWarning();
updateAmbientButtons();
updateHistory();

// Inicio rápido: solo en la primera visita, sin deep link ni sesión guardada.
// (savedSession se leyó antes de selectState(), que sí guarda una sesión).
const normalEntry = !(deepState || deepF1 || deepCarrier || isFinite(deepFreq) || deepSeq || deepSnapshot || repeatRequested || deepAutostart || location.hash);
const quickstartOnEntry = normalEntry && !savedSession && !lsGet(LS_QUICK, null);

// Recordatorio pendiente: si abrís la web/APK SIN tocar la notificación (la
// cerraste, no llegó, el permiso estaba apagado, etc.) y ya había una alarma
// vencida, dejarla lista para reproducir en vez de silencio — mismo criterio
// que un deep link de notificación (freq/beat/wave), nunca autoplay. Si ya
// venís de un deep link explícito (?freq=… o ?seq=…), esa alarma YA es la
// que abriste: no hay nada "pendiente" que buscar además.
// Recordarla "ya vista" en esta pestaña (sessionStorage: se limpia sola al
// cerrarla, no hace falta un botón de "no molestar"). Sin esto, cada recarga
// de la página (recarga manual, o cualquier HMR en desarrollo) volvía a
// encontrar la MISMA alarma vencida/reciente y reabría el modal — muy
// molesto trabajando en el generador sin relación con recordatorios. Una
// alarma NUEVA (id distinto) sí vuelve a avisar.
// localStorage (no sessionStorage): reportado en vivo que el modal volvía a
// aparecer al recargar la APK aunque ya se le hubiera dado play — cerrar y
// reabrir la app (no solo recargar la página) es un reinicio del proceso,
// que sessionStorage no sobrevive. La clave incluye el MOMENTO de la
// ocurrencia (scheduled_at/last_fired_at, no solo el id): una alarma
// recurrente reutiliza el mismo id en cada semana — sin el momento en la
// clave, la primera vez que se marca "vista" la dejaría sin avisar NUNCA
// más, ni siquiera en ocurrencias futuras genuinamente nuevas.
// Antes se guardaba UN solo string (la última clave vista), que se pisaba
// en cada marcado. Si dos alarmas quedaban vencidas a la vez dentro de la
// ventana de gracia y la más próxima ya estaba vista, checkPendingReminder
// cortaba ahí y la segunda (genuinamente no vista) nunca abría el modal
// mientras la primera siguiera en gracia. Ahora se guarda una lista corta
// de claves recientes, así "vista" no es un slot único que se pierde.
const PENDING_SEEN_KEY = 'vyneural_pending_seen';
const PENDING_SEEN_MAX = 10;
function pendingSeenKey(id, occurrenceMs) {
  return `${id}:${occurrenceMs}`;
}
function readPendingSeenList() {
  try {
    const raw = localStorage.getItem(PENDING_SEEN_KEY);
    if (!raw) return [];
    // Compat: builds anteriores guardaban un string suelto, no un array.
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [String(raw)];
  } catch (_) {
    return [];
  }
}
function pendingAlreadySeen(id, occurrenceMs) {
  return readPendingSeenList().includes(pendingSeenKey(id, occurrenceMs));
}
function markPendingSeen(id, occurrenceMs) {
  try {
    const list = readPendingSeenList();
    const key = pendingSeenKey(id, occurrenceMs);
    if (!list.includes(key)) list.push(key);
    while (list.length > PENDING_SEEN_MAX) list.shift();
    localStorage.setItem(PENDING_SEEN_KEY, JSON.stringify(list));
  } catch (_) {
    /* localStorage no disponible (modo privado, etc.): peor caso, vuelve a preguntar */
  }
}

async function checkPendingReminder() {
  const now = Date.now();
  // La rama "local" (getAlarms()/LS_ALARMS, notifications.js) se sacó: es un
  // storage legacy que NADA en la app escribe hoy (los recordatorios
  // actuales van todos por AlarmManager/IndexedDB, ver rutina.js y el modal
  // de alarma de más abajo). Confiar en ella mostraba sesiones fantasma de
  // datos viejos en localStorage sin relación con nada actual — el server es
  // la única fuente de verdad real para "pendiente".
  let pending = null;
  if (getAccessToken()) {
    try {
      const serverAlarms = await listServerAlarms();
      // Render free duerme el proceso con inactividad: send_due_reminders()
      // corre recién cuando algo lo despierta, y en ese mismo tick YA
      // reprograma scheduled_at al próximo turno (haya llegado el push o
      // no) — para cuando abrís la app, "vencida" (scheduled_at <= now) ya
      // no es cierto aunque nunca hayas visto el aviso. last_fired_at (el
      // momento real del último intento) es la única pista que queda; se le
      // da una ventana de gracia generosa porque el dyno puede tardar horas
      // en despertar si estuvo mucho tiempo inactivo.
      const GRACE_MS = 24 * 60 * 60 * 1000;
      const dueAt = (a) => {
        const sch = a.scheduled_at ? new Date(a.scheduled_at).getTime() : null;
        if (sch !== null && sch <= now) return sch;
        const fired = a.last_fired_at ? new Date(a.last_fired_at).getTime() : null;
        return fired !== null && now - fired <= GRACE_MS ? fired : null;
      };
      // Recorrer TODAS las vencidas en orden, no solo la más próxima: si esa
      // ya fue vista, hay que seguir mirando — puede haber otra vencida a la
      // vez, genuinamente no vista, que antes quedaba tapada (ver comentario
      // de PENDING_SEEN_KEY más arriba).
      const dueList = (serverAlarms || [])
        .filter((a) => a.enabled && dueAt(a) !== null)
        .sort((a, b) => dueAt(a) - dueAt(b));
      const due = dueList.find((a) => !pendingAlreadySeen(a.id, dueAt(a)));
      if (due && due.config && due.config.freq > 0) {
        pending = {
          id: due.id,
          occurrence: dueAt(due),
          name: due.name,
          freq: due.config.freq,
          beat: due.config.beat,
          wave: due.config.wave,
          ambient: due.config.ambient,
          carrier: due.config.carrier,
          ownBase: due.config.ownBase,
          minutes: due.config.minutes,
        };
      }
    } catch (_) {
      /* sin red: no bloquea la carga normal, se reintenta la próxima visita */
    }
  }
  // No hace falta re-chequear "ya vista" acá: dueList.find() de más arriba
  // ya descartó las vencidas ya vistas al elegir `due`.
  if (!pending || !(await isPremiumUser()) || playing || sessionStartTime) return;
  // selectState() PRIMERO: si `selected` no era ya el estado Personalizado,
  // entrar a él resetea `carrier` a 'personalizado' (arranque limpio, ver su
  // declaración) — seteando carrier/loadedCustomBase ANTES, ese reset los
  // pisaba en silencio. Configurar todo DESPUÉS de seleccionar el estado es
  // el mismo orden que el flujo manual normal (clic en la tarjeta, después
  // elegir portadora).
  const customState = STATES.find((s) => s.custom);
  if (customState) selectState(customState);
  // Mismo criterio que customLoadSelect (picker de "cargar guardada"): NO
  // se toca el slider — loadedCustomBase guarda el Hz exacto aparte, que
  // puede superar el tope del slider (60-1000) si la sesión estaba afinada
  // a una portadora (963 Hz con Solfeggio 963 → 2146,7 Hz efectivos). Con
  // receta (carrier+ownBase, ver _alarm_config en el backend) se enciende
  // el chip de familia correcto; sin ella (alarmas viejas) cae al mismo
  // comportamiento de antes: 'personalizado' con el resultado final.
  const recipe = pending.carrier && pending.carrier in CARRIER_BASE && isFinite(pending.ownBase);
  if (recipe) {
    carrier = pending.carrier;
    loadedCustomBase = pending.ownBase;
  } else {
    carrier = 'personalizado';
    loadedCustomBase = pending.freq;
  }
  setCustomBeat(pending.beat);
  selectedWave = WAVES.some((w) => w.id === pending.wave) ? pending.wave : 'sine';
  // La duración configurada al crear el recordatorio se perdía acá: el
  // camino local (AlarmManager.onFire, más abajo) ya la aplicaba
  // correctamente — este es el mismo bloque, portado al camino del
  // servidor (el que se usa cuando el recordatorio llega con la app
  // cerrada, el caso más común).
  if (pending.minutes > 0) {
    timerMinutes = pending.minutes;
    timerOptions.querySelectorAll('.timer-btn').forEach((btn) =>
      btn.classList.toggle('active', parseInt(btn.dataset.minutes, 10) === pending.minutes),
    );
  }
  ambientTypes = new Set(
    Array.isArray(pending.ambient) ? pending.ambient.filter((id) => AMBIENT_IDS.includes(id)) : [],
  );
  updateAmbientButtons();
  updateCustomLabels();
  syncWaveButtons();
  updateCustomPanel();
  syncCarrierChips();
  updateCarrierWarning();
  // selectState() ya llamó a updateStatus() internamente, pero con el
  // carrier/loadedCustomBase todavía sin setear (ver el reorden arriba) —
  // se reafirma acá para que el reproductor (Izquierda/Derecha/Latido)
  // refleje la config real, no la que había al entrar al estado.
  updateStatus();
  openPendingModal(pending);
  if (pending.id) markPendingSeen(pending.id, pending.occurrence);
}

// Modal de sesión pendiente: reemplaza el toast (fácil de pasar por alto) —
// bloquea con una decisión explícita, en CUALQUIER entrada a la app, no solo
// tocando la notificación (mismo criterio, ver comentario de
// checkPendingReminder más arriba). REGLA DE ORO: "Reproducir ahora" es un
// clic genuino del usuario — recién ahí arranca el audio, nunca antes.
const pendingModal = document.getElementById('pending-modal');
const pendingNameEl = document.getElementById('pending-name');
const pendingDetailsEl = document.getElementById('pending-details');
const pendingPlayBtn = document.getElementById('pending-play');
const pendingDismissBtn = document.getElementById('pending-dismiss');
const pendingCloseBtn = document.getElementById('pending-close');

function openPendingModal(pending) {
  if (!pendingModal) return;
  document.querySelector('#welcome-premium-modal[open]')?.close();
  if (pendingNameEl) pendingNameEl.textContent = pending.name || 'Tu sesión';
  if (pendingDetailsEl) {
    const p = currentParams();
    pendingDetailsEl.textContent = `${p.base} Hz · Latido ${p.beat} Hz`;
  }
  pendingModal.classList.remove('hidden');
  if (pendingPlayBtn) pendingPlayBtn.focus();
}
function closePendingModal() {
  if (pendingModal) pendingModal.classList.add('hidden');
}
if (pendingPlayBtn) {
  pendingPlayBtn.addEventListener('click', () => {
    closePendingModal();
    resumeSession('ui');
  });
}
if (pendingDismissBtn) pendingDismissBtn.addEventListener('click', closePendingModal);
if (pendingCloseBtn) pendingCloseBtn.addEventListener('click', closePendingModal);
if (pendingModal) {
  pendingModal.addEventListener('click', (e) => {
    if (e.target === pendingModal) closePendingModal();
  });
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && pendingModal && !pendingModal.classList.contains('hidden')) closePendingModal();
});

if (!isFinite(deepFreq) && !deepSeq && !deepSnapshot && !repeatRequested) {
  checkPendingReminder();
}

// Permisos: acceso directo desde el navbar de otra página (⋯ → Permisos, ver
// src/ui/auth.js) — llega acá con #permisos y se abre el mismo modal que el
// menú ⋯ del reproductor, en vez de un destino separado.
if (location.hash === '#permisos') {
  // Ver comentario en updateUrl(): bajo file:// (APK) esto puede tirar
  // DOMException — nunca debe cortar la apertura del modal de Permisos.
  try {
    history.replaceState(null, '', location.pathname + location.search);
  } catch {
    /* no-op */
  }
  openPermissions();
}

// Deep link de alarma (?autostart=true): P5.6 (C1) — NO arranca audio en la
// carga de página (violaba la regla de oro: page load no es una causa de
// PLAY). Solo deja el estado configurado con la frecuencia de la alarma; el
// play queda en manos del usuario (no se depende de que el navegador bloquee
// el autoplay).
if (deepAutostart && isFinite(deepFreq) && deepFreq > 0 && !playing) {
  initialPremium.then((premium) => {
    if (!premium) {
      showToast('🔒 Reproducir este recordatorio requiere Vyneural Premium.');
      return;
    }
    if (selected === initial && !playing && !sessionStartTime) {
      openPendingModal({ name: deepState ? (STATES.find((s) => s.id === deepState) || {}).name : null });
    }
  });
}

// P4-B — re-sincronización con la sesión nativa al cargar la página: navegar
// dentro de la APK recarga el JS sin detener el audio. Si el servicio nativo
// sigue sonando, la UI se alinea (nunca inventa estado ni re-arranca la
// sesión). Se omite con autostart (start() configura la sesión de la alarma).
if (!deepAutostart && !legacyNativeAtBoot) {
  if (nativeFixedToneSession()) {
    if (!getAccessToken()) resetIfNotEligible(false);
    else {
      const restoreRevision = premiumAuthRevision;
      initialPremium.then((premium) => {
        if (premium && restoreRevision === premiumAuthRevision && nativeFixedToneSession()) syncUiWithNativeSession();
      });
    }
  } else syncUiWithNativeSession();
}

// Solo para el arranque: un cold start de Render (20-50s) hacía que el
// ÚNICO intento de initBackendIfConfigured() (push + sync de favoritos/
// frecuencias/alarmas/itinerarios) fallara con un error de red — sin
// reintentos, la sincronización quedaba rota hasta el próximo reload,
// aunque el backend respondiera segundos después. Mismo bug y mismo fix
// que refreshProfileOnBoot() (ui/auth.js), loadCommentsOnBoot()
// (comments.js), loadAllOnBoot() (cuenta.js) y loadItinerariesOnBoot()
// (rutina.js). Sin backend configurado (modo 100% offline),
// initBackendIfConfigured() ya devuelve false al instante sin tocar la red
// (ver backendEnabled() en api/integration.js) — reintentarlo unas veces
// más ahí es inofensivo (solo llamadas síncronas, sin fetch de más).
async function initBackendOnBoot() {
  const RETRY_DELAYS_MS = [3000, 6000, 12000, 20000]; // ~41s de cobertura
  for (let attempt = 0; ; attempt++) {
    const ok = await initBackendIfConfigured().catch(() => false);
    if (ok || attempt >= RETRY_DELAYS_MS.length) return;
    await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[attempt]));
  }
}
window.addEventListener('load', () => {
  initBackendOnBoot()
    .then(() => {
      // La consulta real de push puede terminar después de abrir el modal:
      // actualizar el texto honesto y las capacidades cuando llegue.
      refreshAlarmPerm();
      // Badge de la campana visible sin necesidad de abrirla (2026-09-24).
      refreshAlarmBellBadge();
    })
    .catch(() => {});
});

// The animated loading screen lasts only as long as initialization. A
// fixed minimum of 2.2 seconds kept a ready player and hero inaccessible.
const loader = document.getElementById('loader');

// Partículas flotantes del fondo del loader.
if (loader) {
  for (let i = 0; i < 16; i++) {
    const p = document.createElement('span');
    p.className = 'fp';
    const s = 2 + Math.random() * 4;
    p.style.width = p.style.height = `${s}px`;
    p.style.left = `${Math.random() * 100}%`;
    p.style.animationDuration = `${4 + Math.random() * 7}s`;
    p.style.animationDelay = `${Math.random() * 6}s`;
    loader.appendChild(p);
  }
}

// Fondo animado del loader: estrellas que viajan hacia el espectador con
// parpadeo — movimiento garantizado mientras carga.
const loaderStars = document.getElementById('loader-stars');
if (loaderStars) {
  const lctx = loaderStars.getContext('2d');
  let lsw = 0;
  let lsh = 0;
  const lstars = [];
  function lsResize() {
    if(!loader?.isConnected||loader.classList.contains('done'))return;
    // Lecturas primero, escrituras después: `loaderStars.width = …` invalida
    // el layout, así que leer `window.innerHeight` a continuación forzaba un
    // reflow sincrónico (11,4 ms en el audit de Lighthouse móvil).
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    lsw = loaderStars.width = vw;
    lsh = loaderStars.height = vh;
    lstars.length = 0;
    for (let i = 0; i < 110; i++) {
      lstars.push({
        x: Math.random() * lsw,
        y: Math.random() * lsh,
        z: Math.random(),
        s: Math.random() * 2.2 + 0.5,
        a: Math.random() * 0.5 + 0.3,
        tw: Math.random() * Math.PI * 2,
      });
    }
  }
  // Diferido al primer pintado (ver afterFirstPaint()): lsResize() lee
  // innerWidth/innerHeight, y hacerlo durante la evaluación del módulo
  // forzaba 166 ms de layout completo dentro de la long task de arranque.
  // El lienzo queda en 0×0 un par de frames; es el fondo del loader (que ya
  // se dibuja por rAF en lsFrame), así que no hay nada visible que perder.
  afterFirstPaint(lsResize);
  window.addEventListener('resize', lsResize);
  loader?.addEventListener('transitionend',()=>window.removeEventListener('resize',lsResize),{once:true});
  function lsFrame() {
    if (!loader?.isConnected || loader.classList.contains('done')) return;
    lctx.clearRect(0, 0, lsw, lsh);
    lctx.fillStyle='#fff';
    for (const st of lstars) {
      st.z += 0.006;
      if (st.z > 1) st.z = 0;
      st.tw += 0.06;
      const scale = 1 + st.z * 2.2;
      const x = st.x + (st.x - lsw / 2) * (scale - 1) * 0.05;
      const y = st.y + (st.y - lsh / 2) * (scale - 1) * 0.05;
      const alpha = st.a * (1 - st.z * 0.55) * (0.6 + 0.4 * Math.sin(st.tw));
      lctx.globalAlpha=alpha;
      lctx.beginPath();
      lctx.arc(x, y, st.s * (0.5 + st.z), 0, Math.PI * 2);
      lctx.fill();
    }
    lctx.globalAlpha=1;
    requestAnimationFrame(lsFrame);
  }
  requestAnimationFrame(lsFrame);
}

// Progress reflects the real readiness milestones, not a timer. Scale is
// composited; updating width used to invalidate layout every 33 ms.
const loaderFill = document.getElementById('loader-fill');
const loaderPct = document.getElementById('loader-pct');
function setBootProgress(value) {
  if(loaderFill)loaderFill.style.transform=`scaleX(${value/100})`;
  if(loaderPct)loaderPct.textContent=`${value}%`;
}
setBootProgress(70);

function hideLoader() {
  if (!loader || loader.classList.contains('done')) return;
  setBootProgress(100);
  loader.classList.add('done');
  loader.setAttribute('aria-hidden','true');
  starfield?.setPaused(false);
  setTimeout(()=>loader.remove(),400);
}

// HUD en vivo (tecla D / menú de rendimiento).
const LS_HUD = 'vyneural_hud_v1';
let hudEl = null;
function byId(id) {
  return document.getElementById(id);
}
function buildHud() {
  if (hudEl || !document.body) return;
  const wrap = document.createElement('div');
  wrap.id = 'hud';
  wrap.className = 'hud' + (lsGet(LS_HUD, false) ? '' : ' collapsed');
  wrap.innerHTML = `
    <button class="hud-close" aria-label="Cerrar HUD">✕</button>
    <div class="hud-title">HUD · <span id="hud-lifecycle">…</span></div>
    <div class="hud-grid">
      <span>FPS</span><b id="hud-fps">—</b>
      <span>Frame</span><b id="hud-frame">—</b>
      <span>Mem JS</span><b id="hud-mem">—</b>
      <span>Audio</span><b id="hud-ctx">—</b>
      <span>Osc</span><b id="hud-osc">—</b>
      <span>RMS</span><b id="hud-rms">—</b>
      <span>Transport</span><b id="hud-transport">—</b>
      <span>Provider</span><b id="hud-provider">—</b>
      <span>WakeLock</span><b id="hud-wakelock">—</b>
      <span>Estado</span><b id="hud-state">—</b>
    </div>
    <ol class="hud-log" id="hud-log"></ol>
  `;
  document.body.appendChild(wrap);
  wrap.querySelector('.hud-close').addEventListener('click', () => {
    wrap.classList.add('collapsed');
    lsSet(LS_HUD, false);
  });
  hudEl = wrap;
  // Actualiza el HUD solo mientras está abierto (500 ms).
  setInterval(() => {
    if (!hudEl || hudEl.classList.contains('collapsed')) return;
    const probe = typeof window.__audioProbe === 'function' ? window.__audioProbe() : null;
    const st = probe && probe.stats;
    const tr = probe && probe.transport;
    byId('hud-fps').textContent = Math.round(__perf.fps);
    byId('hud-frame').textContent = __perf.emaFrameMs ? __perf.emaFrameMs.toFixed(1) + ' ms' : '—';
    byId('hud-mem').textContent = __perf.memoryMB ? __perf.memoryMB + ' MB' : '—';
    byId('hud-ctx').textContent = st ? st.ctxState : '—';
    byId('hud-osc').textContent = st ? String(st.oscillatorCount) : '—';
    byId('hud-rms').textContent = st ? (+st.rms).toFixed(4) : '—';
    byId('hud-transport').textContent = tr ? tr.mode : '—';
    byId('hud-provider').textContent = providerLabel(audioProvider);
    byId('hud-wakelock').textContent = _wakeLock && !_wakeLock.released ? 'activo' : '—';
    byId('hud-state').textContent = audioState.state;
    byId('hud-lifecycle').textContent = lifecycle.state;
    const log = byId('hud-log');
    log.innerHTML = __interferenceLog
      .slice(-8)
      .reverse()
      .map((e) => {
        const d = new Date(e.at);
        const p = (n) => String(n).padStart(2, '0');
        return `<li><span class="hud-log-t">${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}</span><span class="hud-log-k">${e.kind}</span><span class="hud-log-d">${e.detail}</span></li>`;
      })
      .join('');
  }, 500);
}
buildHud();

// Secret testing shortcut: press 'E' to toggle Simulated EEG, 'M' to toggle
// Scientific Mode, 'D' para abrir/cerrar el HUD.
document.addEventListener('keydown', (e) => {
  if (e.key === 'd' || e.key === 'D') {
    // No robar la tecla mientras se escribe en un campo.
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (hudEl) {
      hudEl.classList.toggle('collapsed');
      lsSet(LS_HUD, !hudEl.classList.contains('collapsed'));
    }
    return;
  }
  if (e.key === 'e' || e.key === 'E') {
    if (simulation && simulation.eeg) simulation.eeg.toggle();
  }
  if (e.key === 'm' || e.key === 'M') {
    if (simulation) simulation.toggleScientificMode();
  }
});

updatePlatformUI();
// Re-check after a bit in case the bridge was injected late (onPageFinished).
setTimeout(updatePlatformUI, 1000);
setTimeout(updatePlatformUI, 3000);

if (document.readyState === 'complete') hideLoader();
else {
  afterFirstPaint(hideLoader);
  window.addEventListener('load',hideLoader,{once:true});
}
setTimeout(hideLoader,2500); // seguridad: nunca quedarse colgado

// Preserve scroll reveals, but let the browser determine visibility. The
// first viewport is immediately readable (never temporarily hidden); only
// elements that start offscreen enter the same opacity/transform cascade.
const revealables = [
  ...document.querySelectorAll(
    '.panel, .controls, .info, .state-group, .legend-item, .status, .timer-btn, .ambient-btn, .mixer-btn, .volume-row'
  ),
];
if(typeof IntersectionObserver==='function'){
  const observed=new WeakSet();
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      const el=entry.target;
      const first=!observed.has(el);
      observed.add(el);
      if(first && (entry.isIntersecting || entry.boundingClientRect.top<(entry.rootBounds?.bottom ?? innerHeight))){
        observer.unobserve(el);
      } else if(first) {
        el.classList.add('reveal');
      } else if(entry.isIntersecting) {
        el.style.transitionDelay=`${Number(el.dataset.rev) * 70}ms`;
        el.classList.add('revealed');
        observer.unobserve(el);
      }
    }
  });
  revealables.forEach((el,i)=>{el.dataset.rev=String(i%6);observer.observe(el);});
  // Fail open: never leave readable content hidden if a browser stops
  // delivering observer entries.
  setTimeout(()=>{
    revealables.forEach(el=>{if(el.classList.contains('reveal'))el.classList.add('revealed');});
    observer.disconnect();
  },6000);
}

// Banda técnica de un estado (delta, theta, alfa, beta, gamma, schumann…).
function bandKeyOf(state) {
  if (state.custom) return 'personalizado';
  const key = state.band.toLowerCase().split(' ')[0];
  // 'Alpha · 10 Hz' se escribe con 'ph' en algunos presets: normalizar.
  return key === 'alpha' ? 'alfa' : key;
}
// Filtro por objetivo (dormir, meditar, concentrarse…) o por favoritos.
function applyGoalFilter(goal) {
  cards.forEach((card, index) => {
    const s = STATES[index];
    let show;
    if (goal === 'favs') show = favorites.has(s.id);
    else if (goal === 'destacados') show = !!s.featured;
    else show = goalOf(s).id === goal;
    if (show) hydrateCard(card, s);
    card.classList.toggle('filtered-out', !show);
  });
  // Ocultar los grupos que se quedaron sin estados visibles.
  groups.forEach(({ section, sub }) => {
    const empty = ![...sub.children].some((c) => !c.classList.contains('filtered-out'));
    section.classList.toggle('empty', empty);
  });
  // Filtrar categorías es solo mirar — nunca cambia lo que está elegido/
  // sonando. Antes, si el estado activo quedaba fuera del filtro, se
  // auto-seleccionaba el primero visible (perdías tu elección solo por
  // curiosear otra categoría); además eso llamaba a selectState() directo,
  // salteándose el gate de Premium del click de la tarjeta (ver más abajo)
  // — filtrar a "Especiales" sin ser Premium auto-encendía un preset
  // bloqueado. Ahora el filtro no toca `selected` en absoluto.
}
goalFilter.addEventListener('click', (e) => {
  const chip = e.target.closest('.band-chip');
  if (!chip) return;
  goalFilter.querySelectorAll('.band-chip').forEach((c) => c.classList.toggle('active', c === chip));
  applyGoalFilter(chip.dataset.goal);
  // El filtro elegido también se guarda para la próxima visita.
  saveSession();
});

// Persistir el estado abierto/cerrado de "¿Cómo funciona?": que no se
// resetee a cerrado en cada visita si el usuario ya lo abrió una vez.
const comoFunciona = document.getElementById('como-funciona');
if (comoFunciona) {
  const LS_COMO_FUNCIONA = 'vyneural_como_funciona_open';
  try {
    if (localStorage.getItem(LS_COMO_FUNCIONA) === 'true') comoFunciona.open = true;
  } catch {
    /* sin almacenamiento: siempre arranca cerrado */
  }
  comoFunciona.addEventListener('toggle', () => {
    try {
      localStorage.setItem(LS_COMO_FUNCIONA, String(comoFunciona.open));
    } catch {
      /* sin almacenamiento */
    }
  });
}

// Welcome is decided only at entry, never after an active session starts.
if (normalEntry) {
  const isIdle = () => {
    if (playing || sessionStartTime) return false;
    const bridge = nativeAudio();
    if (!bridge) return true;
    const data = parseBridgeResponse(bridge.getAudioState());
    return data?.serviceRunning === false;
  };
  const continueToQuickstart = () => {
    if (quickstartOnEntry && isIdle() && idleForWelcome()) showQuickstart();
  };
  if (window.AndroidBridge || window.AndroidBridgeNative) {
    // Only native entry uses this dialog. A gesture during the chunk fetch
    // cancels the automatic offer, just as a gesture during its API call.
    let welcomeTouched=false;
    const markWelcomeTouched=()=>{welcomeTouched=true;};
    document.addEventListener('pointerdown',markWelcomeTouched,true);
    document.addEventListener('keydown',markWelcomeTouched,true);
    void import('./ui/welcome-offer.js').then(({showWelcomeOffer})=>
      welcomeTouched ? null : showWelcomeOffer({ premium: isPremiumUser, isIdle, onDismiss: continueToQuickstart })
    ).catch(()=>false).then(shown=>{
      if(shown===false&&!welcomeTouched)continueToQuickstart();
    }).finally(()=>{
      document.removeEventListener('pointerdown',markWelcomeTouched,true);
      document.removeEventListener('keydown',markWelcomeTouched,true);
    });
  } else continueToQuickstart();
}
void showIdleOffer(isPremiumUser, canShowAutomaticOffer());
document.addEventListener('vyneural:auth', () => void showIdleOffer(isPremiumUser, canShowAutomaticOffer()));

// Presentation-only update: no reload, retune, auth change or session restart.
onLanguageChange(() => {
  for (const {goal,section} of groups) {
    section.querySelector('.sgt-name').textContent=staticText(goal.label);
    section.querySelector('.sgt-tagline').textContent=staticText(goal.tagline);
  }
  for (const [i,state] of STATES.entries()) {
    const card=cards[i];
    if (!hydratedCards.has(card)) continue;
    card.querySelector('.card-name').textContent=profileTitle(state);
    card.querySelector('.card-desc').textContent=profileDescription(state);
    card.querySelector('.card-star').setAttribute('aria-label',tUI('Marcar '+state.name+' como favorito','Mark '+profileTitle(state)+' as favorite'));
  }
  for (const option of alarmState.options) {
    const state=STATES.find(s=>s.id===option.value);
    if (state) option.textContent=state.custom?tUI('Personalizado (a tu medida)','Custom (your way)'):`${profileTitle(state)} · ${state.band}`;
  }
  playBtn.setAttribute('aria-label',playing?tUI('Pausar sesión','Pause session'):tUI('Comenzar sesión','Start session'));
  if (fullscreenBtn) setFullscreenIcon(document.body.classList.contains('immersive'));
  immersiveTimer.setAttribute('aria-label', tUI('Temporizador', 'Timer'));
  updateStatus();
  refreshSessionActions();
});
