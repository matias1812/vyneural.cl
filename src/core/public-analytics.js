import { hasStatisticsConsent, STATISTICS_CONSENT_KEYS } from './stats-consent.js';
// Optional third-party traffic/performance metrics. Separate from Vyneural's
// first-party playback statistics. Fail closed without explicit current consent.
export const ANALYTICS_CONSENT_KEY = STATISTICS_CONSENT_KEYS[0];
const PUBLIC_PATHS = new Set([
  '/', '/index', '/estudiar', '/dormir', '/meditar', '/solfeggio',
  '/que-son-las-ondas-binaurales', '/beneficios', '/como-usar',
  '/sobre-nosotros', '/privacidad', '/terminos', '/reembolso', '/aviso-medico',
  '/cookies', '/descargar', '/codigo-abierto', '/hoja-de-ruta',
  '/preguntas-frecuentes', '/premium',
]);
export function publicPath(url, base) {
  try {
    const u = new URL(url, base);
    const origin = new URL(base).origin;
    if (!/^https?:$/.test(u.protocol) || u.origin !== origin || u.username || u.password) return null;
    const path = (u.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/');
    if (!PUBLIC_PATHS.has(path)) return null;
    // URL parameters/fragments may contain tokens, email, shared sessions or
    // payment references. Never send them; no dynamic paths/classes allowed.
    return u.origin + path;
  } catch { return null; }
}
export function safePublicReferrer(referrer, base) {
  if (!referrer) return true;
  try {
    const u = new URL(referrer);
    if (!/^https?:$/.test(u.protocol) || u.username || u.password || u.search || u.hash) return false;
    // Vercel can include the referrer independently of the event URL. Skip
    // same-origin traffic from private routes rather than exposing it.
    if (u.origin !== new URL(base).origin) return u.pathname === '/';
    return publicPath(u.href, base) !== null;
  } catch { return false; }
}
export function hasCurrentAnalyticsConsent(storage) {
  return hasStatisticsConsent(storage,'current');
}
export function filterPublicAnalytics(event, { storage, base, referrer }) {
  if (!hasCurrentAnalyticsConsent(storage) || !safePublicReferrer(referrer, base)) return null;
  // No custom events: account/session data are measured separately with our
  // consented first-party event contract.
  if (event?.type !== 'pageview' && event?.type !== 'vital') return null;
  const url = publicPath(event.url, base);
  if (!url) return null;
  return { ...event, url };
}
// Dependency injection keeps the security policy testable without network calls.
export function initPublicAnalytics({ injectAnalytics, injectVitals, win = window, doc = document }) {
  let initialized = false;
  const update = () => {
    try {
      if (initialized || !hasCurrentAnalyticsConsent(win.localStorage) ||
          win.AndroidBridgeNative || win.AndroidBridge ||
          !publicPath(win.location.href, win.location.href) ||
          !safePublicReferrer(doc.referrer, win.location.href)) return;
      // Both SDKs register beforeSend before requesting the script. Check
      // current consent on EVERY send so later revocation also stops events.
      const beforeSend = event => {
        try {
          return filterPublicAnalytics(event, {
            storage: win.localStorage, base: win.location.href, referrer: doc.referrer,
          });
        } catch { return null; }
      };
      initialized = true;
      injectAnalytics({ beforeSend });
      injectVitals({ beforeSend });
    } catch { /* Never affect playback or the app if analytics are unavailable. */ }
  };
  doc.addEventListener('vyneural:cookie-consent-changed', update);
  win.addEventListener('storage', e => {
    if (e.key === ANALYTICS_CONSENT_KEY || e.key === null) update();
  });
  update();
}
