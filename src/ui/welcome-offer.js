import { listPlans } from '../api/billing.js';
import { getAccessToken } from '../api/client.js';
import { signal } from '../engagement.js';
import { clp, monthlyValue } from '../core/premium-pricing.js';
import { tr } from '../core/language.js';
import { sessionActive } from '../session-promotion.js';
import { celebratePrice } from './price-celebration.js';
import './premium-gate.css';
import './welcome-offer.css';

const SEEN_KEY = 'vyneural-welcome-premium-v1';
let attempted = false;

export function idleForWelcome() {
  if (sessionActive() || document.visibilityState !== 'visible') return false;
  return !Array.from(document.querySelectorAll('dialog[open], [role="dialog"]:not(.hidden):not([hidden])'))
    .some(element => element.getClientRects().length > 0);
}

// Run once at ordinary page entry. A slow API or a gesture must never
// produce a late popup, nor delay the existing quickstart indefinitely.
export async function showWelcomeOffer({ premium, isIdle, onDismiss }) {
  if (attempted || !isIdle() || !idleForWelcome()) return false;
  attempted = true;
  try { if (localStorage.getItem(SEEN_KEY)) return false; } catch { return false; }
  const initialAccount = getAccessToken();
  let interacted = false;
  let timeout;
  const abandon = () => { interacted = true; };
  document.addEventListener('pointerdown', abandon, {capture:true});
  document.addEventListener('keydown', abandon, {capture:true});
  let result;
  try {
    result = await Promise.race([
      Promise.all([premium(), listPlans()]),
      new Promise(resolve => { timeout = setTimeout(() => resolve(null), 2000); }),
    ]);
  } catch { return interacted ? null : false; }
  finally {
    clearTimeout(timeout);
    document.removeEventListener('pointerdown', abandon, true);
    document.removeEventListener('keydown', abandon, true);
  }
  if (interacted) return null;
  if (!result || getAccessToken() !== initialAccount || result[0] ||
      !isIdle() || !idleForWelcome()) return false;
  const plans = result[1]?.plans;
  const plan = monthlyValue(plans?.monthly);
  if (!plan) return false;
  // Monthly is the current price, not a comparison or a discount.
  const native = Boolean(window.AndroidBridge || window.AndroidBridgeNative);
  const base = location.protocol === 'file:' ? './' : '/';
  const dialog = document.createElement('dialog');
  dialog.id = 'welcome-premium-modal';
  dialog.className = 'premium-offer welcome-premium';
  dialog.setAttribute('aria-labelledby', 'welcome-premium-title');
  dialog.setAttribute('aria-describedby', 'welcome-premium-desc');
  dialog.innerHTML = `
    <div class="welcome-premium-header">
      <img src="${base}icons/icon-192.png" width="48" height="48" alt="">
      <span>Vyneural Premium</span>
      <button type="button" class="premium-offer-close" aria-label="${tr('Cerrar oferta', 'Close offer')}" autofocus>✕</button>
    </div>
    <div class="premium-offer-body">
      <span class="welcome-premium-label">✦ ${tr('Conoce Premium', 'Discover Premium')}</span>
      <h2 id="welcome-premium-title">${tr('¡Tu momento es ahora!', 'Your moment is now!')}</h2>
      <p id="welcome-premium-desc">${tr('Descubre todas las experiencias Premium desde tu primer período.', 'Discover every Premium experience from your first period.')}</p>
      <div class="welcome-premium-deal price-celebration">
        <span class="price-celebration-sparks" aria-hidden="true"></span>
        <span class="price-celebration-label">${tr('Precio actual del plan mensual', 'Current monthly plan price')}</span>
        <p class="welcome-premium-price price-celebration-amount"><strong></strong><span></span></p>
        <p class="welcome-premium-daily"></p>
      </div>
      <ul class="welcome-premium-benefits">
        <li>${tr('Frecuencias personalizadas', 'Custom frequencies')}</li>
        <li>${tr('Alarmas y rutinas ilimitadas', 'Unlimited alarms and routines')}</li>
        <li>${tr('Acceso a todas las experiencias Premium', 'Access to all Premium experiences')}</li>
      </ul>
      <a class="premium-offer-cta" href="${location.protocol === 'file:' ? './premium.html' : '/premium'}?via=welcome#plan-monthly">${tr('Ver plan mensual', 'View monthly plan')} <span aria-hidden="true">→</span></a>
      <p class="premium-offer-terms"></p>
      <button class="welcome-premium-free" type="button">${tr('Continuar gratis', 'Continue for free')}</button>
    </div>`;
  dialog.querySelector('.welcome-premium-price strong').textContent = clp.format(plan.amount);
  dialog.querySelector('.welcome-premium-price span').textContent = ` / ${plan.days} ${tr('días', 'days')}`;
  dialog.querySelector('.welcome-premium-daily').textContent = tr(plan.daily,
    plan.amount / plan.days < 100 ? 'Less than $100 a day' : `Equivalent to ${clp.format(Math.round(plan.amount / plan.days))} a day`);
  dialog.querySelector('.premium-offer-terms').textContent = native
    ? tr('Precio web de referencia en CLP. Consulta el precio final y la renovación en Google Play.',
      'Web reference price in CLP. Check the final price and renewal on Google Play.')
    : tr(`Renovación cada ${plan.days} días. Cancela cuando quieras desde tu cuenta.`,
      `Renews every ${plan.days} days. Cancel whenever you want from your account.`);
  let navigating = false;
  dialog.querySelector('a').addEventListener('click', () => {
    navigating = true;
    signal('offer_clicked', 'welcome', 'monthly');
  });
  dialog.querySelectorAll('button').forEach(button => button.addEventListener('click', () => dialog.close()));
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (!navigating && isIdle() && idleForWelcome()) onDismiss?.();
  }, {once:true});
  document.body.append(dialog);
  try { dialog.showModal(); } catch { dialog.remove(); return false; }
  celebratePrice(dialog.querySelector('.price-celebration'));
  try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* already shown this load */ }
  signal('offer_viewed', 'welcome', 'monthly');
  return true;
}
