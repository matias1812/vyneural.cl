import { signal, undecided, setMeasurement } from './engagement.js';
import { listPlans } from './api/billing.js';
import './growth.css';
import { sessionActive } from './session-promotion.js';

export async function showProgress(history, premium, target = 'listening-progress') {
  const box = document.getElementById(target);
  if (!box) return;
  const recent = history.filter(r => r.ts > Date.now() - 7 * 86400000);
  const seconds = recent.reduce((n, r) => n + (r.seconds ?? r.min * 60), 0);
  const days = new Set(recent.map(r => new Date(r.ts).toDateString())).size;
  const row = document.createElement('div');
  row.className = 'vy-insight';
  row.innerHTML = '<small>Últimos 7 días · este dispositivo</small><strong></strong>';
  row.querySelector('strong').textContent = days + (days === 1 ? ' día' : ' días') +
    ' de práctica · ' + Math.floor(seconds / 60) + ' min ' + seconds % 60 + ' s';
  box.replaceChildren(row);
  if (undecided()) {
    const privacy = document.createElement('details');
    privacy.innerHTML = `<summary>¿Nos ayudas a mejorar Vyneural?</summary>
      <p>Comparte con tu cuenta la duración, banda de frecuencia, fecha, plataforma, uso de enlaces de sesiones, repeticiones e interacciones con planes y ayuda. Sin audio ni mensajes. Guardamos estos datos 120 días. Puedes cambiarlo en Mi cuenta.</p>
      <button class="vy-action" type="button">Compartir estadísticas</button>
      <button class="vy-action" type="button">No compartir</button>`;
    privacy.querySelectorAll('button').forEach((btn,i) => {
      btn.onclick = () => {
        setMeasurement(i === 0);
        const result = document.createElement('small');
        result.textContent = i === 0 ? 'Estadísticas activadas.' : 'Estadísticas desactivadas.';
        privacy.replaceWith(result);
      };
    });
    row.append(privacy);
  }
  if (!history.length || await premium().catch(() => true) || !row.isConnected) return;
  const source = target === 'history-progress' ? 'return' : days >= 5 ? 'loyalty' : history.length >= 3 ? 'progress' : 'welcome';
  const link = document.createElement('a');
  link.className = 'vy-action';
  link.href = (location.protocol === 'file:' ? './premium.html' : '/premium') + '?via=' + source;
  link.textContent = { return: 'Ver opciones para mi rutina', welcome: 'Descubre las rutinas Premium', progress: 'Compara los planes Premium',
    loyalty: 'Personaliza tu rutina con Premium' }[source] + ' →';
  link.onclick = () => signal('offer_clicked', source);
  row.append(link);
  const observer = new IntersectionObserver(entries => {
    if (entries.some(x => x.isIntersecting)) {
      signal('offer_viewed', source);
      observer.disconnect();
    }
  });
  observer.observe(link);
  if (window.AndroidBridge || window.AndroidBridgeNative) return;
  const data = await listPlans().catch(() => null);
  const annual = data?.plans?.annual?.amount, monthly = data?.plans?.monthly?.amount;
  const savings = Math.round(100 * (1 - annual / (12 * monthly)));
  if (annual > 0 && savings > 0 && savings < 100) {
    const note = document.createElement('small');
    note.textContent = 'Ahorra ' + savings + '% con el anual frente a 12 pagos mensuales.';
    row.append(note);
  }
}

let idleVersion = 0;
export async function showIdleOffer(premium) {
  const box = document.getElementById('idle-premium');
  if (!box) return;
  const version = ++idleVersion;
  box.hidden = true;
  if (sessionActive() || await premium().catch(() => true)) return;
  const data = await listPlans().catch(() => null);
  if (version !== idleVersion || sessionActive() || !data?.plans) return;
  const monthly = data.plans.monthly?.amount;
  const annual = data.plans.annual?.amount;
  const native = Boolean(window.AndroidBridge || window.AndroidBridgeNative);
  const saving = 12 * monthly - annual;
  if (!native && !(saving > 0 && annual > 0)) return;
  box.innerHTML = '<small>PREMIUM · PLAN ANUAL</small><strong></strong><span></span><a class="vy-action">Ver planes y beneficios →</a>';
  const money = value => new Intl.NumberFormat('es-CL', {style:'currency',currency:'CLP'}).format(value);
  box.querySelector('strong').textContent = native ? 'Desbloquea todas las experiencias' : 'Ahorra ' + money(saving) + ' al año';
  box.querySelector('span').textContent = native ? 'Compara los precios disponibles en Google Play.' : money(annual) + ' al año frente a ' + money(monthly*12) + ' en 12 mensualidades.';
  const link = box.querySelector('a');
  link.href = (location.protocol === 'file:' ? './premium.html' : '/premium') + '?via=welcome#plan-annual';
  link.onclick = () => signal('offer_clicked','welcome','annual');
  box.hidden = false;
  const observer = new IntersectionObserver(entries => {
    if (!sessionActive() && entries.some(e => e.isIntersecting)) {
      signal('offer_viewed','welcome','annual');
      observer.disconnect();
    }
  });
  observer.observe(box);
}
