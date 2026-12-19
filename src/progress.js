import { signal, undecided, setMeasurement } from './engagement.js';
import { listPlans } from './api/billing.js';
import './growth.css';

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
      <p>Comparte con tu cuenta la duración, banda de frecuencia, fecha, plataforma e interacciones con planes y ayuda. Sin audio ni mensajes. Guardamos estos datos 120 días. Puedes cambiarlo en Mi cuenta.</p>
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
