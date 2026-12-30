import './site.css';
import './support-chat-boot.js';
import './ui/auth.js';
import { initPermissionsModal, openPermissions } from './ui/permissions-modal.js';
import { initDegradedAlarmBanner } from './ui/degraded-alarm-banner.js';
import { initGooglePlayRedeemWatch } from './platform/google-play-redeem.js';
import { initOnboardingFlow } from './onboarding-flow.js';
import { unsubscribeFromPush } from './api/push.js';
import { inject } from '@vercel/analytics';
import { injectSpeedInsights } from '@vercel/speed-insights';
import { initActivityTracking } from './engagement.js';
import { shouldPromptStatistics, statisticsPromptState, writeStatisticsChoice, STATISTICS_CONSENT_KEY, STATISTICS_VISIT_KEY } from './core/stats-consent.js';
import { initPublicAnalytics } from './core/public-analytics.js';
import { hasAppNavigation } from './ui/app-navigation-model.js';
import { initAppNavigation } from './ui/app-navigation.js';
import { initLanguageUI } from './ui/language-ui.js';
import { onLanguageChange } from './core/language.js';
import { staticText } from './core/language-catalog.js';

// ---------------------------------------------------------------- Skip-link
// Accesibilidad: primer elemento enfocable de la página, permite saltar la
// navegación repetida con teclado/lector de pantalla. No todas las páginas
// tienen <main id="main"> (index.html, el generador, no envuelve su
// contenido en <main>) — en vez de depender de un id fijo, al activarse
// busca el landmark principal (o el primer <h1> como respaldo) y lo enfoca,
// así funciona igual en toda página presente o futura sin tocar su HTML.
function ensureSkipLink() {
  if (document.querySelector('.skip-link')) return;
  const a = document.createElement('a');
  a.href = '#';
  a.className = 'skip-link';
  a.textContent = 'Saltar al contenido';
  a.addEventListener('click', (e) => {
    e.preventDefault();
    const target = document.querySelector('main, [role="main"], h1');
    if (!target) return;
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus();
    target.scrollIntoView({ block: 'start' });
  });
  document.body.insertBefore(a, document.body.firstChild);
}
ensureSkipLink();

// Métricas públicas opcionales: solo tras consentimiento explícito, no en
// Android nativo ni rutas privadas, y sin parámetros sensibles de URL.
initPublicAnalytics({ injectAnalytics: inject, injectVitals: injectSpeedInsights });

// ── Dentro de la APK (WebView nativa) ───────────────────────────────────────
// La web empaquetada dentro de la app corre sobre file:// y el shell inyecta
// AndroidBridgeNative. Ahí no tiene sentido "instalar la APK": la vista de
// descarga/instalación se oculta (CSS) y la tarjeta se reemplaza por un aviso.
const IN_APP =
  typeof window !== 'undefined' &&
  (typeof window.AndroidBridgeNative !== 'undefined' || location.protocol === 'file:');
if (IN_APP) document.documentElement.classList.add('in-app');

// Limpieza proactiva de una PushSubscription (Web Push) vieja de antes del
// gate de subscribeToPush() (ver api/push.js) — antes esto solo se daba de
// baja la próxima vez que el usuario tocara login/ajustes, así que un
// dispositivo actualizado por Play podía seguir recibiendo el fallback de
// Web Push (sin sonido/vibración/canal real, ver reminders.py) indefinidamente
// hasta esa próxima interacción. Corre en TODAS las páginas (igual que el
// resto de este archivo) para que se limpie apenas se abre la app, no
// después. unsubscribeFromPush() ya es barato cuando no hay nada que dar de
// baja (dos chequeos locales, sin red).
if (IN_APP) unsubscribeFromPush().catch(() => {});

// Dentro de la app instalada, la tarjeta de descarga se convierte en un aviso
// de que la aplicación ya está en uso (sin botón de instalar). El botón del
// hero "Descargar APK" se oculta por CSS (.in-app .hero-cta-download).
if (IN_APP) {
  const card = document.querySelector('.download-card');
  if (card) {
    card.innerHTML = `
      <h2>Ya estás usando Vyneural</h2>
      <p class="download-meta">La app está instalada en este dispositivo y funciona sin conexión.</p>
      <p>
        Esta vista es para instalar la aplicación desde el navegador. Desde acá podés
        explorar el <a href="/codigo-abierto">código abierto</a> o volver al
        <a href="/">generador</a>.
      </p>
    `;
  }
}

// ---------------------------------------------------------------- Nav móvil
const navToggle = document.getElementById('nav-toggle');
const navLinks = document.getElementById('site-links');
if (navToggle && navLinks) {
  const appShell = hasAppNavigation();
  const header = navToggle.closest('.site-nav');
  const compact = window.matchMedia('(max-width: 1180px)');
  const setNavOpen = (open, focus = false) => {
    navLinks.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', staticText(open ? 'Cerrar menú' : 'Abrir menú'));
    navToggle.textContent = open ? '✕' : '☰';
    if (focus) navToggle.focus();
  };
  navToggle.setAttribute('aria-controls', 'site-links');
  navToggle.addEventListener('click', () => setNavOpen(!navLinks.classList.contains('open')));
  navLinks.addEventListener('click', e => {
    if (e.target.closest('a')) setNavOpen(false);
  });
  // Native app navigation owns its own role-aware menu and keyboard handling.
  if (!appShell) {
    document.addEventListener('pointerdown', event => {
      if (navLinks.classList.contains('open') && !header.contains(event.target)) setNavOpen(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !navLinks.classList.contains('open') ||
          navLinks.querySelector('.auth-menu:not([hidden])')) return;
      setNavOpen(false, true);
    }, true);
    compact.addEventListener?.('change', event => { if (!event.matches) setNavOpen(false); });
    onLanguageChange(() => setNavOpen(navLinks.classList.contains('open')));
  }
}

// ---------------------------------------------------------------- Link de descarga (Android)
// Inyecta el enlace de descarga en la nav, visible solo en la web (no dentro de la APK).
const navLinksEl = document.getElementById('site-links');
if (navLinksEl && !navLinksEl.querySelector('.nav-android-link')) {
  const androidLinkHtml = '<a href="/descargar" class="nav-android-link">Android</a>';
  const anchor = navLinksEl.querySelector('a[href="/premium"]') || navLinksEl.querySelector('a[href="/"]');
  if (anchor) {
    anchor.insertAdjacentHTML('afterend', androidLinkHtml);
  } else {
    navLinksEl.insertAdjacentHTML('afterbegin', androidLinkHtml);
  }
}

if (hasAppNavigation()) initAppNavigation();

// ---------------------------------------------------------------- Año del footer
document.querySelectorAll('[data-year]').forEach((el) => {
  el.textContent = String(new Date().getFullYear());
});

// ---------------------------------------------------------------- Service worker (PWA)
// Registro el SW en TODAS las páginas (antes solo vivía en main.js, la home):
// entrar directo a /cuenta (o cualquier página) sin pasar por la home dejaba
// el push sin service worker → "no se pudo activar". Solo en producción y
// sobre http/https (dentro de la APK la página vive en file://, sin SW).
if (
  'serviceWorker' in navigator &&
  /^https?:$/.test(location.protocol) &&
  location.hostname !== 'localhost'
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}

// ---------------------------------------------------------------- Badge de plataforma
// Diferencia honesta WEB / PWA / APK en TODAS las páginas. Antes el badge
// solo lo manejaban main.js (home) y diagnostico.js, y en navegador normal
// quedaba oculto: ahora se muestra "WEB" también y corre acá, compartido.
function updatePlatformBadge() {
  const badge = document.getElementById('platform-badge');
  if (!badge) return;
  const bridge =
    typeof window !== 'undefined' &&
    (typeof window.AndroidBridge !== 'undefined' || typeof window.AndroidBridgeNative !== 'undefined');
  const standalone =
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    window.navigator.standalone === true;
  badge.classList.remove('hidden', 'pwa', 'web');
  if (bridge) {
    badge.textContent = 'APK';
  } else if (standalone) {
    badge.textContent = 'PWA';
    badge.classList.add('pwa');
  } else {
    badge.textContent = '.cl';
    badge.classList.add('web');
  }
}
updatePlatformBadge();
// Reintentos: el bridge nativo se inyecta en onPageFinished, después de que
// site.js corre (igual patrón que main.js / diagnostico.js).
setTimeout(updatePlatformBadge, 1000);
setTimeout(updatePlatformBadge, 3000);

// ---------------------------------------------------------------- Navegación compartida
// "Preguntas frecuentes" y "Mi cuenta" se agregan al footer de todas las
// páginas desde acá, para no duplicarlos en cada HTML. Ya NO se agregan al
// nav (.site-links): "Preguntas frecuentes"/FAQ vive solo en el menú de
// cuenta (⋯ junto al avatar, ver src/ui/auth.js) — repetirlo acá era ruido.
const sharedFaq = '<a href="/preguntas-frecuentes">Preguntas frecuentes</a>';
document.querySelectorAll('.footer-col h3').forEach((h3) => {
  const title = (h3.textContent || '').trim().toLowerCase();
  const col = h3.parentElement;
  if (title === 'sitio') {
    col.insertAdjacentHTML('afterbegin', sharedFaq + '<a href="/cuenta">Mi cuenta</a>');
  }
});

// ---------------------------------------------------------------- Resaltar la página actual
const here = window.location.pathname.replace(/\/+$/, '') || '/';
const page = here === '/' ? '/' : here.replace(/^\//, '').replace(/\.html$/, '');
document.querySelectorAll('.site-links a').forEach((a) => {
  const href = a.getAttribute('href');
  const target = href === '/' ? '/' : href.replace(/^\//, '').replace(/\.html$/, '');
  if (target === page || (page && target && target !== '/' && page.startsWith(target))) {
    a.setAttribute('aria-current', 'page');
  }
});

// ---------------------------------------------------------------- Aviso de canal degradado (APK)
// Sin gate de página, a diferencia del modal de permisos de abajo: no tiene
// una copia propia en main.js, se inicializa igual en TODAS las páginas
// (site.js se carga también en el reproductor, ver index.html) — así se ve
// con solo abrir la app, sin depender de que el usuario abra ningún modal.
initDegradedAlarmBanner();

// ---------------------------------------------------------------- Canje de cupón de Google Play
// Mismo criterio que el aviso de arriba: sin gate de página, se cablea en
// TODAS (ver src/platform/google-play-redeem.js) — así se detecta un código
// canjeado en Play Store sin importar a qué página haya vuelto el usuario
// (antes solo corría en /premium, el cupón se activa desde /cuenta).
initGooglePlayRedeemWatch();

// ---------------------------------------------------------------- Onboarding progresivo
// Mismo criterio que los dos avisos de arriba: sin gate de página, cableado
// en TODAS (ver src/onboarding-flow.js) — así el hito correspondiente se
// evalúa sin importar en qué página esté el usuario cuando se cumple
// (login, sesión grabada, o vuelta a foreground en la APK).
initOnboardingFlow();

// ---------------------------------------------------------------- Permisos de la web
// El reproductor ("/") ya trae su propia copia más rica del modal (main.js —
// liga Wake Lock/Media Session al estado real de reproducción); en
// cualquier otra página se inyecta esta versión autocontenida, así el
// dropdown de cuenta (ver ui/auth.js) puede abrirlo ahí mismo en vez de
// navegar a "/".
if (here !== '/') {
  initPermissionsModal();
  if (location.hash === '#permisos') {
    // Ver src/main.js::updateUrl(): bajo file:// (APK) replaceState puede
    // tirar DOMException — nunca debe cortar la apertura del modal.
    try {
      history.replaceState(null, '', location.pathname + location.search);
    } catch {
      /* no-op */
    }
    openPermissions();
  }
}

// ---------------------------------------------------------------- Scrollspy
// En la home, resalta en la nav el enlace de la sección visible
// (#estados / #como-funciona) mientras el usuario hace scroll.
const spySections = ['estados', 'como-funciona']
  .map((id) => document.getElementById(id))
  .filter(Boolean);
const spyLinks = [...document.querySelectorAll('.site-links a[href="#estados"], .site-links a[href="#como-funciona"]')];
if (spySections.length && spyLinks.length && 'IntersectionObserver' in window) {
  const spyObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        spyLinks.forEach((a) => {
          const on = a.getAttribute('href') === '#' + id;
          a.classList.toggle('active', on);
          if (on) a.setAttribute('aria-current', 'true');
          else if (a.getAttribute('aria-current') === 'true') a.removeAttribute('aria-current');
        });
      });
    },
    { rootMargin: '-40% 0px -55% 0px' },
  );
  spySections.forEach((s) => spyObserver.observe(s));
}

// ---------------------------------------------------------------- Aviso de cookies
// La app no usa cookies de seguimiento ni de publicidad: preferencias,
// sesiones, historial y recordatorios viven en el almacenamiento local del
// navegador. Lo que SÍ sale del dispositivo si el usuario acepta son
// estadísticas anónimas de uso (src/engagement.js lee esta misma elección en
// enabled(): "accepted" habilita la medición, cualquier otra cosa la apaga).
// El aviso se muestra en la primera visita, se guarda la elección y se puede
// volver a abrir desde el footer ("Gestionar cookies").
// v5 requires a fresh explicit choice; previous durable refusals remain intact.
// El markup solo vivía en index.html: en cualquier otra página el banner
// nunca se montaba (este bloque hacía no-op silencioso al no encontrar el
// id). Se inyecta acá si falta, mismo markup/ids/aria en todas las páginas,
// para no duplicarlo a mano en ~20 archivos HTML sin sistema de partials.
function ensureCookieBanner() {
  const existing = document.getElementById('vyn-consent-banner');
  if (existing) return existing;
  const el = document.createElement('div');
  el.id = 'vyn-consent-banner';
  el.className = 'vyn-consent-banner hidden';
  el.setAttribute('role', 'region');
  el.setAttribute('aria-label', 'Aviso de privacidad y cookies');
  el.setAttribute('aria-live', 'polite');
  el.innerHTML = `
    <p class="vyn-consent-text">
        Usamos almacenamiento esencial y, si aceptas, estadísticas de uso para mejorar Vyneural.
        <a href="/privacidad" class="vyn-consent-link">Política de privacidad</a>
    </p>
    <div class="vyn-consent-actions">
      <button id="vyn-consent-accept" class="vyn-consent-btn">Aceptar estadísticas</button>
      <button id="vyn-consent-reject" class="vyn-consent-btn">Solo lo esencial en esta visita</button>
      <button id="vyn-consent-no-reminder" class="vyn-consent-btn">No volver a preguntar</button>
    </div>
  `;
  document.body.appendChild(el);
  return el;
}
// Mismo problema que el banner: "Gestionar cookies" solo existía en el
// footer de index.html. Si la página no lo trae, se agrega al final de la
// columna de footer "Sitio" (misma que ya linkea Privacidad/Términos).
function ensureCookieManageLink() {
  if (document.getElementById('vyn-consent-manage')) return;
  const cols = document.querySelectorAll('.footer-col');
  for (const col of cols) {
    const heading = col.querySelector('h3');
    if (heading && heading.textContent.trim() === 'Sitio') {
      const a = document.createElement('a');
      a.href = '#';
      a.id = 'vyn-consent-manage';
      a.textContent = 'Gestionar cookies';
      const social = col.querySelector('.social-link');
      if (social) col.insertBefore(a, social);
      else col.appendChild(a);
      return;
    }
  }
}
ensureCookieManageLink();
const cookieBanner = ensureCookieBanner();
let shownChoice=null,manualCookieChoice=false;
function showCookieBanner(manual=false) {
  if (!cookieBanner) return;
  manualCookieChoice=manual;
  try {shownChoice=localStorage.getItem(STATISTICS_CONSENT_KEY);} catch {shownChoice=null;}
  cookieBanner.classList.remove('hidden');
  // The visit marker belongs to a saved choice, not to merely seeing the notice.
}
function hideCookieBanner(choice, noReminder = false) {
  if (!cookieBanner) return;
  try {
    if(!manualCookieChoice && localStorage.getItem(STATISTICS_CONSENT_KEY)!==shownChoice){
      cookieBanner.classList.add('hidden');return;
    }
    writeStatisticsChoice(localStorage,choice,noReminder);
  } catch {
    /* sin almacenamiento disponible */
  }
  // engagement.js escucha este evento: aceptar drena la cola de eventos al
  // instante (sin esperar su tick de 30 s) y rechazar la borra. Se dispara
  // después de guardar la elección para que enabled() ya lea el valor nuevo.
  try {
    document.dispatchEvent(new CustomEvent('vyneural:cookie-consent-changed'));
  } catch {
    /* CustomEvent no disponible: la medición igual se resuelve en el próximo tick */
  }
  cookieBanner.classList.add('hidden');
}
if (cookieBanner) {
  try {
    if (shouldPromptStatistics(statisticsPromptState(localStorage,sessionStorage))) {
      // Pequeña espera para no interrumpir el arranque de la app.
      window.setTimeout(()=>{
        try {if(shouldPromptStatistics(statisticsPromptState(localStorage,sessionStorage)))showCookieBanner();} catch {}
      },900);
    }
  } catch {
    /* sin almacenamiento: no mostrar el aviso */
  }
  // A choice in another tab closes an already-visible or scheduled banner
  // on this tab. Never overwrite the new decision by prompting stale state.
  const syncCookieBannerChoice=()=>{
    try {
      const state=statisticsPromptState(localStorage,sessionStorage);
      if(state.choice!==null||state.noReminder){
        sessionStorage.setItem(STATISTICS_VISIT_KEY,'1');
        cookieBanner.classList.add('hidden');
      }
    } catch {}
  };
  window.addEventListener('storage',event=>{
    if(event.key===STATISTICS_CONSENT_KEY || event.key===null)syncCookieBannerChoice();
  });
  document.addEventListener('vyneural:cookie-consent-changed',syncCookieBannerChoice);
  const cookieAccept = document.getElementById('vyn-consent-accept');
  const cookieReject = document.getElementById('vyn-consent-reject');
  const cookieNoReminder = document.getElementById('vyn-consent-no-reminder');
  if (cookieAccept) cookieAccept.addEventListener('click', () => hideCookieBanner('accepted'));
  if (cookieReject) cookieReject.addEventListener('click', () => hideCookieBanner('rejected'));
  if (cookieNoReminder) cookieNoReminder.addEventListener('click',()=>hideCookieBanner('rejected',true));
  // "Gestionar cookies" en el footer: volver a mostrar el aviso para que el
  // usuario pueda revisar o cambiar su elección.
  const cookieManage = document.getElementById('vyn-consent-manage');
  if (cookieManage) {
    cookieManage.addEventListener('click', (e) => {
      e.preventDefault();
      showCookieBanner(true);
      cookieBanner.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      const first = cookieBanner.querySelector('button');
      if (first) first.focus();
    });
  }
}

// Inicializar después del banner y solo medir actividad con consentimiento renovado v5.
initActivityTracking();
initLanguageUI();
