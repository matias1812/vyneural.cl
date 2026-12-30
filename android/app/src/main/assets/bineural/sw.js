// Vyneural · Service Worker
// v5: la navegación y las respuestas privadas/dinámicas nunca se guardan
// como si fueran index.html. Solo el shell público puede actualizar su
// fallback offline. Bundles con hash siguen disponibles al cambiar versión.
// v6 refreshes the offline shell when the v5 statistics notice changes.
const CACHE = 'vyneural-v6';
const CORE = [
  '/', '/manifest.webmanifest', '/favicon.ico', '/icon.svg', '/icon.svg?v=2',
  '/icons/vyneural-favicon-32.png', '/icons/icon-180.png', '/icons/icon-192.png', '/icons/icon-512.png',
];
const BRAND_PATHS = new Set([
  '/manifest.webmanifest', '/favicon.ico', '/icon.svg', '/icons/vyneural-favicon-32.png',
  '/icons/icon-180.png', '/icons/icon-192.png', '/icons/icon-512.png',
]);
const PRIVATE_PAGES = new Set([
  '/admin', '/cuenta', '/verificar', '/confirmar-correo', '/restablecer',
  '/pago-retorno', '/oneclick-retorno',
]);
function isDynamic(url) {
  return url.pathname === '/api' || url.pathname.startsWith('/api/') ||
    url.pathname === '/health' || url.pathname.startsWith('/health/');
}
function isPrivateNavigation(url) {
  try {
    const path = decodeURIComponent(url.pathname).toLowerCase().replace(/\/$/, '').replace(/\.html$/, '');
    return isDynamic(url) || PRIVATE_PAGES.has(path) ||
      [...PRIVATE_PAGES].some(value => path.startsWith(value + '/'));
  } catch { return true; }
}
function isHome(url) {
  return url.origin === self.location.origin && (url.pathname === '/' || url.pathname === '/index.html') &&
    !url.search && !url.hash;
}
function isImmutable(url) {
  return url.origin === self.location.origin && !url.search &&
    /^\/assets\/[^/]+-[\w-]{6,}\.[a-z0-9]+$/i.test(url.pathname);
}
function isBrand(url) {
  return BRAND_PATHS.has(url.pathname) && (!url.search || /^\?v=\d+$/.test(url.search));
}
function offlinePage() {
  // No reutilizar una pantalla privada, un retorno de pago ni un token
  // anterior. El generador offline está disponible desde el enlace.
  return new Response('<!doctype html><html lang="es"><meta charset="utf-8"><title>Sin conexión · Vyneural</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{background:#0b0d1a;color:#eef0ff;font:16px system-ui;padding:2rem;max-width:40rem;margin:auto}a{color:#a78bfa}</style><h1>Sin conexión</h1><p>Esta sección necesita internet. Puedes volver al generador de audio si está disponible sin conexión.</p><p><a href="/">Abrir Vyneural</a></p></html>', {
    status: 503,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
async function migrateImmutable() {
  // Los documentos de v4 podrían estar en la clave equivocada. Nunca
  // copiamos HTML ni respuestas de API; solo bundles a nombre inmutable,
  // para no interrumpir las pestañas que aún tienen la versión anterior.
  const current = await caches.open(CACHE);
  const oldNames = (await caches.keys()).filter(k => k !== CACHE && /^vyneural-v\d+$/.test(k));
  let migrated = 0;
  for (const name of oldNames) {
    try {
      const old = await caches.open(name);
      for (const req of await old.keys()) {
        if (migrated >= 200) break;
        if (!isImmutable(new URL(req.url)) || await current.match(req)) continue;
        const res = await old.match(req);
        if (res?.ok && !res.redirected) {
          await current.put(req, res);
          migrated++;
        }
      }
    } catch { /* La limpieza de cache no debe romper el arranque offline. */ }
    await caches.delete(name);
  }
}

async function installPublicShell() {
  const c = await caches.open(CACHE);
  await c.addAll(CORE);
  const home = await c.match('/');
  if (!home?.ok || !home.url || !isHome(new URL(home.url)) || home.redirected ||
      !(home.headers.get('content-type') || '').includes('text/html')) {
    throw new Error('Shell público inválido');
  }
  // /index.html en Vercel puede redirigir a /. Guardar la respuesta real de
  // la portada, no una respuesta de redirección bajo una clave ficticia.
  await c.put('/index.html', home.clone());
  // La primera carga terminó antes de que el SW controle la página. Precache
  // de bundles Vite públicos enlazados por el HTML (script/CSS/modulepreload)
  // para que el primer arranque offline no dependa de una segunda visita.
  // Solo URLs de assets inmutables del mismo origen, sin query ni hash.
  const html = await home.text();
  const urls = new Set();
  for (const match of html.matchAll(/(?:src|href)\s*=\s*(?:"([^"]+)"|'([^']+)')/gi)) {
    try {
      const u = new URL(match[1] || match[2], home.url);
      if (isImmutable(u) && !u.hash) urls.add(u.href);
      if (urls.size >= 120) break;
    } catch { /* HTML sin referencia válida */ }
  }
  const assets = [...urls];
  for (let i = 0; i < assets.length; i += 8) {
    await Promise.allSettled(assets.slice(i, i + 8).map(asset => c.add(asset)));
  }
}
self.addEventListener('install', (e) => {
  e.waitUntil(installPublicShell().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(migrateImmutable().catch(() => {}).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || isDynamic(url)) return;

  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const c = await caches.open(CACHE).catch(() => null);
      try {
        // Online, revalidar el HTML: no servir una aplicación vieja por
        // cache HTTP cuando acaba de salir una nueva compilación.
        const res = await fetch(req, { cache: 'no-cache' });
        if (isHome(url) && res.ok && res.url && isHome(new URL(res.url)) &&
            (res.headers.get('content-type') || '').includes('text/html')) {
          try { await c?.put('/index.html', res.clone()); } catch { /* best effort */ }
        }
        return res;
      } catch {
        if (isPrivateNavigation(url)) return offlinePage();
        return (await c?.match('/index.html').catch(() => undefined)) || offlinePage();
      }
    })());
    return;
  }
  // Marca/manifiesto: revalidación antes de usar la copia local.
  if (isBrand(url)) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE).catch(() => null);
      try {
        const res = await fetch(req, { cache: 'no-cache' });
        if (res.ok && !res.redirected) {
          try { await c?.put(req, res.clone()); } catch { /* best effort */ }
        }
        return res;
      } catch { return (await c?.match(req).catch(() => undefined)) || Response.error(); }
    })());
    return;
  }
  // Solo archivos con hash inmutable. No almacenar endpoints desconocidos,
  // documentos, respuesta de analytics ni datos ligados a una sesión.
  if (isImmutable(url)) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE).catch(() => null);
      const hit = await c?.match(req).catch(() => undefined);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok && !res.redirected) {
        try { await c?.put(req, res.clone()); } catch { /* best effort */ }
      }
      return res;
    })());
  }
});

// ── Notificaciones de alarma (click y acciones) ────────────────────────────
// La página crea la notificación con reg.showNotification() (solo posible
// mientras la página está viva — limitación honesta del navegador; para
// ejecución con la app cerrada hace falta Web Push con backend, ver
// docs/system-robustness.md). Aquí se gestiona el click y las acciones:
// enfocar la ventana existente, navegarla al deep link de la sesión, o
// abrir la PWA si no hay ninguna ventana.

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const ndata = e.notification.data || {};
  const action = e.action || '';
  // 'dismiss' se usa solo para descartar (la notificación ya se cerró).
  if (action === 'dismiss') return;

  // Acciones específicas (abrir frecuencia/itinerario/alarma) apuntan a su URL.
  let target = ndata.url || '/';
  if (action && ndata.actions && ndata.actions[action]) {
    target = ndata.actions[action];
  }
  if (action === 'start') {
    // El deep link ya lleva autostart=true; se garantiza por si llegó sin él.
    const u = new URL(target, self.location.origin);
    u.searchParams.set('autostart', 'true');
    target = u.href;
  }
  // Abrir la UI NO inicia audio automáticamente: el arranque exige gesto
  // del usuario en la página (autostart solo prepara la interfaz).

  e.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((list) => {
        for (const client of list) {
          if (client.focus) {
            // Navegar la ventana existente transfiere la configuración de la
            // sesión (freq/beat/wave/autostart); evitar duplicados abriendo
            // solo la primera ventana enfocable.
            if (client.navigate) {
              client.navigate(target).catch(() => {});
            } else {
              client.postMessage({ type: 'NAVIGATE', url: target });
            }
            return client.focus();
          }
          return null;
        }
        // Sin ventana abierta: abrir la PWA con el deep link.
        return self.clients.openWindow(target);
      }),
  );
});

// Cierre explícito de la notificación por el usuario (sin acción): no-op
// hoy; aquí se registrarían métricas locales si algún día existen.
self.addEventListener('notificationclose', (e) => {
  /* sin telemetría local */
});

// ── Web Push (P1) ───────────────────────────────────────────────────────────
// Recibe un push enviado por un backend y muestra la notificación. Sin
// backend configurado este handler nunca se dispara; la UI lo declara
// honestamente. La página informa al SW si el backend está configurado
// (mensaje PUSH_CONFIG). El payload esperado:
// { title, body, url, tag, actions }.
//
// REGLA DE ORO: una notificación push NUNCA reproduce audio. Aquí solo se
// muestra la notificación; el usuario decide con un gesto (click/acción).
let pushConfigured = false;

self.addEventListener('push', (e) => {
  let data = {};
  try {
    data = e.data ? e.data.json() : {};
  } catch (_) {
    /* payload vacío o no JSON */
  }
  const actions = Array.isArray(data.actions) && data.actions.length ? data.actions : [];
  const payload = {
    body: data.body || 'Vyneural',
    tag: data.tag || 'vyneural-push',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    renotify: true,
    // Sin esto, un Web Push (fallback cuando FCM no entrega, ver
    // reminders.py::_send_one_reminder) llegaba sin vibración — a diferencia
    // del camino nativo (NotificationHelper.kt), que sí la aplica siempre.
    vibrate: data.kind === 'alarm' && data.alarmMode !== 'notify_only' ? [300, 200, 300, 200, 300] : [200],
    data: {
      url: data.url || '/',
      kind: data.kind || 'generic', // frequency | itinerary | alarm | generic
      id: data.id || null,
      actions: actions.reduce((acc, a) => {
        acc[a.action] = a.url || '';
        return acc;
      }, {}),
    },
  };
  if (actions.length) payload.actions = actions;
  e.waitUntil(self.registration.showNotification(data.title || 'Vyneural', payload));
});

// ── Message bus página ⇄ SW (P0, Fase 17) ───────────────────────────────────
// Solo se aceptan mensajes con schema conocido; el resto se ignora. El SW no
// es un scheduler persistente: aquí solo responde al diagnóstico y ejecuta
// comandos válidos que la página no puede hacer sola.
// ── Renovación automática de suscripción (P1) ───────────────────────────────
// El navegador puede invalidar/rotar una PushSubscription en segundo plano
// (poco frecuente, pero pasa). Sin este handler, el dispositivo quedaba mudo
// hasta que alguien abriera la app y notara el problema. El SW no puede
// autenticar un POST a /push/subscribe (no tiene acceso a localStorage, ahí
// vive el token de sesión) — solo renueva la suscripción a nivel de
// navegador; la página la sincroniza con el backend en su próxima carga
// (ver syncPushState en src/ui/auth.js — reintenta en silencio si el permiso
// ya estaba concedido, sin mostrar ningún diálogo nuevo).
self.addEventListener('pushsubscriptionchange', (e) => {
  const key = e.oldSubscription && e.oldSubscription.options
    ? e.oldSubscription.options.applicationServerKey
    : null;
  if (!key) return; // sin la key no se puede resuscribir; la página lo hará
  e.waitUntil(
    self.registration.pushManager
      .subscribe({ userVisibleOnly: true, applicationServerKey: key })
      .catch(() => {}),
  );
});

self.addEventListener('message', (e) => {
  const m = e && e.data;
  if (!m || typeof m.type !== 'string') return;
  switch (m.type) {
    case 'DIAGNOSTICS':
      // Ping de estado: la página pregunta si el SW está activo.
      if (e.source && e.source.postMessage) {
        e.source.postMessage({
          type: 'SW_STATUS',
          active: true,
          cache: CACHE,
          hasPush: 'PushManager' in self,
          pushConfigured, // valor real (lo informa la página vía PUSH_CONFIG)
        });
      }
      break;
    case 'PUSH_CONFIG':
      // La página informa si el backend de push está configurado (solo bool;
      // nunca se envían claves al SW).
      if (typeof m.configured === 'boolean') pushConfigured = m.configured;
      break;
    default:
      // Tipo no reconocido: no procesar (validación de schema).
      break;
  }
});
