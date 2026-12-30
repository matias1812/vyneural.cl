// src/ui/premium-gate.js
// Bloqueo compartido para funciones Premium del lado del cliente — hoy: el
// modo "Personalizado" y los presets especiales del generador (main.js),
// crear un itinerario nuevo y crear un recordatorio (rutina.js). Guardar
// una frecuencia personalizada ya no tiene una entrada propia en /cuenta:
// se crea desde el generador o desde un paso de itinerario, ambos ya
// gateados acá mismo. Aditivo: sin sesión no cambia nada (el gesto de
// login existente sigue primero), y una falla de red nunca bloquea a
// quien ya pagó (ver isPremiumUser).

import { getAccessToken } from '../api/client.js';
import { signal } from '../engagement.js';
import { listPlans, premiumStatus } from '../api/billing.js';
import { detectNativeBridge } from '../platform/native-bridge.js';
import { createPremiumOrbit } from './premium-orbit.js';
import './premium-gate.css';
import { tr } from '../core/language.js';
import { captureTrustedLabels } from './language-ui.js';

let cache = null; // { value, at, token }
let cacheGeneration = 0;
const CACHE_TTL_MS = 30000;

export async function isPremiumUser({ requireVerified = false } = {}) {
  const token = getAccessToken();
  if (!token) return false;
  const generation = cacheGeneration;
  const now = Date.now();
  if (cache && cache.token === token && now - cache.at < CACHE_TTL_MS) return cache.value;
  const stillCurrent = () => generation === cacheGeneration && Boolean(getAccessToken());
  try {
    const status = await premiumStatus();
    if (!stillCurrent()) return false;
    // El cliente API puede haber renovado el token. Resolver con el token
    // vigente en vez de cachear un resultado ligado al anterior.
    if (getAccessToken() !== token) return isPremiumUser({ requireVerified });
    const value = !!(status && status.is_premium);
    cache = { value, at: Date.now(), token };
    return value;
  } catch (_) {
    if (!stillCurrent()) return false;
    if (getAccessToken() !== token) return isPremiumUser({ requireVerified });
    // Sin conexión o el backend no respondió: mantener la tolerancia de
    // acceso existente de ESTA sesión ante errores de red.
    // 3737 requires evidence from this exact token. The existing network
    // tolerance remains unchanged for ordinary callers and a verified
    // positive cache can preserve ongoing same-account playback.
    return requireVerified ? Boolean(cache?.token === token && cache.value) : true;
  }
}

// La invalidación también descarta escrituras de respuestas pendientes.
export function invalidatePremiumCache() {
  cache = null;
  cacheGeneration++;
}

let offer;

function createOffer() {
  const modal = document.createElement('dialog');
  modal.className = 'premium-offer';
  modal.id = 'premium-required-modal';
  modal.setAttribute('aria-labelledby', 'premium-offer-title');
  modal.setAttribute('aria-describedby', 'premium-required-text');
  modal.innerHTML = `
    <div class="premium-offer-visual" aria-hidden="true"><canvas width="480" height="240" hidden></canvas></div>
    <div class="premium-offer-brand">
      <span class="premium-offer-brand-icon"><img src="${location.protocol === 'file:' ? './icons/icon-192.png' : '/icons/icon-192.png'}" alt="" width="34" height="34"></span>
      Vyneural
    </div>
    <button type="button" class="premium-offer-close" aria-label="Cerrar oferta" autofocus>✕</button>
    <div class="premium-offer-body">
      <h2 id="premium-offer-title">Tu ritmo, a tu medida.</h2>
      <p id="premium-required-text"></p>
      <p class="premium-offer-benefits">Explora Especiales, personaliza tus frecuencias y guarda tus mezclas para volver a ellas cuando quieras.</p>
      <p class="premium-offer-price" data-price hidden></p>
      <a class="premium-offer-cta" href="${location.protocol === 'file:' ? './premium.html' : '/premium'}#premium-plans">
        Comparar planes Premium <span aria-hidden="true">↗</span>
      </a>
      <p class="premium-offer-terms"></p>
      <button type="button" class="premium-offer-continue">Seguir escuchando gratis</button>
    </div>`;
  const canvas = modal.querySelector('canvas');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame;
  let draw;

  function stop() {
    cancelAnimationFrame(frame);
    canvas.hidden = true;
  }

  function animate() {
    stop();
    if (!modal.open || motion.matches) return;
    draw ??= createPremiumOrbit(canvas);
    if (!draw || !draw(0)) return;
    canvas.hidden = false;
    const start = performance.now();
    function tick(now) {
      if (!modal.open || !draw((now - start) / 1000)) return stop();
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }

  modal.querySelector('.premium-offer-close').addEventListener('click', () => modal.close());
  modal.querySelector('.premium-offer-continue').addEventListener('click', () => modal.close());
  modal.addEventListener('click', (event) => {
    if (event.target === modal) modal.close();
  });
  modal.addEventListener('close', stop);
  motion.addEventListener('change', animate);
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    stop();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    draw = null;
    animate();
  });
  document.body.append(modal);
  captureTrustedLabels(modal);
  return { modal, animate };
}

import { sessionActive } from '../session-promotion.js';
export function openPremiumRequired(message) {
  if (sessionActive()) return;
  offer ??= createOffer();
  const { modal, animate } = offer;
  modal.querySelector('#premium-required-text').textContent = message;
  if (modal.open) return;
  modal.showModal();
  signal('offer_viewed', 'gate');
  const link = modal.querySelector('.premium-offer-cta');
  link.href = link.href.split('#')[0].split('?')[0] + '?via=gate#premium-plans';
  link.onclick = () => signal('offer_clicked', 'gate');
  animate();
  const price = modal.querySelector('[data-price]');
  price.hidden = true;
  const isAndroid = detectNativeBridge()?.platform === 'android';
  modal.querySelector('.premium-offer-terms').textContent = isAndroid
    ? tr('Mensual o anual con renovación en Google Play, o un único pago de por vida. Google Play muestra el precio final.','Monthly or annual renewal through Google Play, or a one-time lifetime payment. Google Play shows the final price.')
    : tr('Mensual o anual con renovación, o un único pago de por vida. Puedes comparar sin comprar.','Monthly or annual renewal, or a one-time lifetime payment. Compare without buying.');
  if (!isAndroid) listPlans().then(({ plans }) => {
    const { amount, days } = plans?.monthly || {};
    if (!Number.isSafeInteger(amount) || amount <= 0 || !Number.isSafeInteger(days) || days <= 0) return;
    const formatted = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(amount);
    price.textContent = `${tr("Plan mensual","Monthly plan")}: ${formatted} CLP ${tr("cada","every")} ${days} ${tr("días","days")}`;
    price.hidden = false;
  }).catch(() => {});
}
