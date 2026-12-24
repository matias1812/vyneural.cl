import { getAccessToken, request } from './api/client.js';

// Identidad de CUENTA (si hay sesión). No gatea la medición: solo sirve para
// que el backend atribuya el evento a un user_id real cuando el request va
// autenticado (el header Authorization lo pone request() de api/client.js).
function owner() {
  try {
    const payload = getAccessToken().split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload)).sub || null;
  } catch { return null; }
}

// Identidad de DISPOSITIVO: anónima y estable a través de login/logout. Es la
// clave de la cola local (antes era el `sub` de la cuenta: al entrar o salir de
// la sesión cambiaba la clave y los eventos ya encolados quedaban huérfanos) y
// viaja como X-Vy-Device para que el backend pueda deduplicar e identificar al
// visitante sin cuenta. Se CREA recién la primera vez que hace falta medir —
// un visitante que rechaza o todavía no responde el aviso de cookies nunca
// recibe un identificador.
const DEVICE_KEY = 'vy-measure-device';
let cachedDevice = null;
function deviceId() {
  if (cachedDevice) return cachedDevice;
  try {
    const saved = localStorage.getItem(DEVICE_KEY);
    if (saved) return (cachedDevice = saved);
    if (!crypto.randomUUID) return null;
    const fresh = crypto.randomUUID();
    localStorage.setItem(DEVICE_KEY, fresh);
    return (cachedDevice = fresh);
  } catch { return null; }
}

const key = (id) => 'vy-measure-v2:' + id;
export function sessionSignal() {
  // Fija la identidad de cuenta al empezar la sesión de escucha: si el usuario
  // inicia o cierra sesión a mitad de la reproducción, los eventos que falten
  // se descartan en vez de atribuirse a otra cuenta. `null === null` deja pasar
  // el caso anónimo, que ahora también se mide.
  const user = owner();
  return (...args) => { if (owner() === user) signal(...args); };
}

// El consentimiento es el del aviso de cookies, a nivel dispositivo: vale igual
// para visitantes sin cuenta y para sesiones con cuenta. Ya no hay un opt-in
// aparte por cuenta (el checkbox de Mi cuenta se retiró junto con él).
// Clave versionada a propósito (v2): el texto viejo del banner decía "no se
// envía nada a servidores" — un "Entendido" dado bajo esa copia no es
// consentimiento válido para lo que hace esta versión. Cambiar el nombre de
// la clave hace que el banner nuevo vuelva a aparecer para TODOS (incluida
// la gente que ya había aceptado antes), en vez de arrastrar una aceptación
// que describía un comportamiento distinto.
const CONSENT_KEY = 'vyneural-cookie-consent-v2';
export function enabled() {
  try { return localStorage.getItem(CONSENT_KEY) === 'accepted'; } catch { return false; }
}
const read = (k) => JSON.parse(localStorage.getItem(k) || '[]')
  .filter(e => Date.now() - Date.parse(e.at) < 604800000);
let busy = false;
async function flush() {
  if (busy || !enabled() || !navigator.onLine) return;
  const device = deviceId();
  if (!device) return;
  busy = true;
  try {
    const k = key(device) + ':queue';
    const batch = read(k).slice(0, 40);
    if (!batch.length) { localStorage.removeItem(k); return; }
    // Sin `retry: false`: con el default, un 401 por access token vencido
    // dispara el refresh automático de api/client.js y reintenta solo, en vez
    // de fallar en silencio y dejar la cola creciendo hasta que expire.
    await request('/api/v1/engagement', {
      method: 'POST',
      body: batch,
      headers: { 'X-Vy-Device': device },
    });
    // El consentimiento se pudo revocar mientras el POST estaba en vuelo: la
    // cola ya la purgó onConsentChanged(), no reescribirla acá.
    if (!enabled()) return;
    const sent = new Set(batch.map(e => e.event_id));
    const rest = read(k).filter(e => !sent.has(e.event_id));
    localStorage.setItem(k, JSON.stringify(rest));
    if (rest.length) setTimeout(flush, 500);
  } catch { /* Offline o backend caído. Se reintenta al reconectar o al próximo tick. */ }
  finally { busy = false; }
}
export function signal(kind, source, plan = '', session = null, seconds = 0) {
  try {
    if (!enabled()) return;
    const device = deviceId();
    if (!device) return;
    const k = key(device) + ':queue';
    const platform = window.AndroidBridge || window.AndroidBridgeNative ? 'android'
      : matchMedia('(display-mode: standalone)').matches ? 'pwa' : 'web';
    if (!crypto.randomUUID || (session && session.length !== 36)) return;
    const event_id = crypto.randomUUID();
    const event = { event_id, session: session || event_id, at: new Date().toISOString(),
      kind, source, platform, plan, seconds: Math.min(seconds, 86400) };
    localStorage.setItem(k, JSON.stringify([...read(k).slice(-499), event]));
    void flush();
  } catch { /* Measurement must never block playback or payment. */ }
}
// Lo dispara site.js al elegir en el aviso de cookies: aceptar drena la cola de
// inmediato (sin esperar el tick de 30 s), rechazar borra la cola Y el id de
// dispositivo (retirar el consentimiento no deja atrás el identificador). La
// purga lee el id guardado sin crearlo: rechazar nunca genera uno nuevo.
function onConsentChanged() {
  if (enabled()) { void flush(); return; }
  try {
    const saved = localStorage.getItem(DEVICE_KEY);
    if (saved) localStorage.removeItem(key(saved) + ':queue');
    localStorage.removeItem(DEVICE_KEY);
  } catch { /* sin storage: nada que purgar */ }
  cachedDevice = null;
}
// Limpieza del modelo viejo: la cola y el opt-in estaban indexados por el `sub`
// de la cuenta ('vy-measure-v2:<sub>' y ':queue'). Nadie vuelve a leer esas
// claves, así que quedarían con eventos viejos guardados para siempre en el
// dispositivo. Se conserva ÚNICAMENTE la cola del id de dispositivo actual.
function sweepLegacyKeys() {
  try {
    const current = localStorage.getItem(DEVICE_KEY);
    const keep = current ? key(current) + ':queue' : null;
    for (const k of Object.keys(localStorage)) {
      if (k.startsWith('vy-measure-v2:') && k !== keep) localStorage.removeItem(k);
    }
  } catch { /* sin storage: nada que limpiar */ }
}
sweepLegacyKeys();
document.addEventListener('vyneural:cookie-consent-changed', onConsentChanged);
window.addEventListener('online', flush);
setInterval(flush, 30000);
void flush();
