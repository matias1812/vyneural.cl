import { signal } from './engagement.js';
import { listPlans } from './api/billing.js';
import { monthlyValue, clp } from './core/premium-pricing.js';
import './growth.css';
import { sessionActive } from './session-promotion.js';
import { tr, onLanguageChange } from './core/language.js';
import { automaticOfferEligible } from './core/funnel-eligibility.js';
const languagePainters=new Map();
onLanguageChange(()=>{for(const paint of languagePainters.values())paint();});

export async function showProgress(history, premium, target = 'listening-progress') {
  const box = document.getElementById(target);
  if (!box) return;
  const recent = history.filter(r => r.ts > Date.now() - 7 * 86400000);
  const seconds = recent.reduce((n, r) => n + (r.seconds ?? r.min * 60), 0);
  const days = new Set(recent.map(r => new Date(r.ts).toDateString())).size;
  const row = document.createElement('div');
  row.className = 'vy-insight';
  row.innerHTML = '<small>Últimos 7 días · este dispositivo</small><strong></strong>';
  let link, source, note, savings, annualDays, monthlyDays;
  const paint=()=>{
    if(!row.isConnected)return;
    row.querySelector('small').textContent=tr('Últimos 7 días · este dispositivo','Last 7 days · this device');
    row.querySelector('strong').textContent = days + (days===1?tr(' día',' day'):tr(' días',' days')) +
      tr(' de práctica · ',' of practice · ') + Math.floor(seconds/60)+' min '+seconds%60+' s';
    if(link)link.textContent=({
      return:tr('Ver opciones para mi rutina','Options for my routine'),
      welcome:tr('Descubre las rutinas Premium','Discover Premium routines'),
      progress:tr('Compara los planes Premium','Compare Premium plans'),
      loyalty:tr('Personaliza tu rutina con Premium','Customize your routine with Premium'),
    })[source]+' →';
    if(note)note.textContent=tr('Diferencia frente a 12 pagos mensuales: ','Difference vs 12 monthly payments: ')+savings+
      tr('% menos · anual ','% less · annual ')+annualDays+tr(' días vs ',' days vs ')+(monthlyDays*12)+tr(' días.',' days.');
  };
  box.replaceChildren(row);
  languagePainters.set(target,paint);paint();
  // Acá vivía un opt-in propio de estadísticas ("¿Nos ayudas a mejorar
  // Vyneural?", solo para cuentas). El consentimiento es ahora uno solo, el del
  // aviso de cookies, que se pregunta en la primera visita y se puede cambiar
  // desde "Gestionar cookies" en el pie de cualquier página.
  if (!history.length || !automaticOfferEligible(history, Boolean(window.AndroidBridge || window.AndroidBridgeNative)) || await premium().catch(() => true) || !row.isConnected) return;
  source = target === 'history-progress' ? 'return' : days >= 5 ? 'loyalty' : history.length >= 3 ? 'progress' : 'welcome';
  link = document.createElement('a');
  link.className = 'vy-action';
  link.href = (location.protocol === 'file:' ? './premium.html' : '/premium') + '?via=' + source;
  paint();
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
  monthlyDays=data?.plans?.monthly?.days;annualDays=data?.plans?.annual?.days;
  savings = Math.round(100 * (1 - annual / (12 * monthly)));
  if (Number.isSafeInteger(monthlyDays)&&monthlyDays>0&&Number.isSafeInteger(annualDays)&&annualDays>0&&
      annual > 0 && savings > 0 && savings < 100) {
    note = document.createElement('small');
    row.append(note);paint();
  }
}

let idleVersion = 0;
let idleObserver;
export async function showIdleOffer(premium, eligible = false) {
  const box = document.getElementById('idle-premium');
  if (!box) return;
  const version = ++idleVersion;
  idleObserver?.disconnect();
  box.hidden = true;
  if (!eligible || sessionActive() || await premium().catch(() => true)) return;
  const data = await listPlans().catch(() => null);
  if (version !== idleVersion || sessionActive() || !data?.plans) return;
  const monthly = data.plans.monthly?.amount;
  const annual = data.plans.annual?.amount;
  const native = Boolean(window.AndroidBridge || window.AndroidBridgeNative);
  if (!native) {
    // Web: a contextual, optional invitation, not a welcome modal.
    const plan = monthlyValue(data.plans.monthly);
    if (!plan) return;
    box.classList.add('vy-inline-premium');
    box.innerHTML = '<div class="vy-inline-copy"><small></small><strong></strong><span></span></div><a class="vy-action"></a>';
    const link = box.querySelector('a');
    const paint = () => {
      if (version !== idleVersion || !box.isConnected) return;
      box.querySelector('small').textContent = tr('VYNEURAL PREMIUM', 'VYNEURAL PREMIUM');
      box.querySelector('strong').textContent = tr('Tu rutina, a tu manera', 'Your routine, your way');
      box.querySelector('span').textContent = tr('Guarda tus sesiones y descubre más frecuencias. Plan mensual: ', 'Save your sessions and discover more frequencies. Monthly plan: ') + clp.format(plan.amount) + tr(' / ', ' / ') + plan.days + tr(' días.', ' days.');
      link.textContent = tr('Comparar planes →', 'Compare plans →');
    };
    languagePainters.set('idle-premium',paint); paint();
    link.href = '/premium?via=welcome#plan-monthly';
    link.onclick = () => signal('offer_clicked','welcome','monthly');
    box.hidden = false;
    idleObserver = new IntersectionObserver(entries => {
      if (version === idleVersion && !sessionActive() && document.visibilityState === 'visible' && entries.some(e => e.isIntersecting)) {
        signal('offer_viewed','welcome','monthly');
        idleObserver.disconnect();
      }
    });
    idleObserver.observe(box);
    return;
  }
  box.classList.remove('vy-inline-premium');
  const saving = 12 * monthly - annual;
  const monthlyDays=data.plans.monthly?.days,annualDays=data.plans.annual?.days;
  const coverageKnown=Number.isSafeInteger(monthlyDays)&&monthlyDays>0&&Number.isSafeInteger(annualDays)&&annualDays>0;
  if (!native && !(Number.isSafeInteger(monthly)&&monthly>0&&Number.isSafeInteger(annual)&&annual>0&&Number.isSafeInteger(saving)&&saving>0)) return;
  box.innerHTML = '<small>PREMIUM · PLAN ANUAL</small><strong></strong><span></span><a class="vy-action">Ver planes y beneficios →</a>';
  const money = value => new Intl.NumberFormat('es-CL', {style:'currency',currency:'CLP'}).format(value);
  const link=box.querySelector('a');
  const paint=()=>{
    if(version!==idleVersion || !box.isConnected)return;
    box.querySelector('small').textContent=tr('PREMIUM · PLAN ANUAL','PREMIUM · ANNUAL PLAN');
    box.querySelector('strong').textContent=native?tr('Desbloquea todas las experiencias','Unlock all experiences'):
      coverageKnown?tr('Diferencia frente a 12 pagos mensuales: ','Difference vs 12 monthly payments: ')+money(saving):tr('Compara los planes disponibles','Compare available plans');
    box.querySelector('span').textContent=native?tr('Compara los precios disponibles en Google Play.','Compare prices available in Google Play.'):
      coverageKnown?money(annual)+tr(' por ',' for ')+annualDays+tr(' días vs ',' days vs ')+money(monthly*12)+tr(' por ',' for ')+(monthlyDays*12)+tr(' días (12 pagos).',' days (12 payments).'):
      money(annual)+tr(' anual · revisa el período de cobertura en los planes.',' annual · check coverage periods in the plans.');
    link.textContent=tr('Ver planes y beneficios →','View plans and benefits →');
  };
  languagePainters.set('idle-premium',paint);paint();
  link.href = (location.protocol === 'file:' ? './premium.html' : '/premium') + '?via=welcome#plan-annual';
  link.onclick = () => signal('offer_clicked','welcome','annual');
  box.hidden = false;
  idleObserver = new IntersectionObserver(entries => {
    if (version === idleVersion && !sessionActive() && entries.some(e => e.isIntersecting)) {
      signal('offer_viewed','welcome','annual');
      idleObserver.disconnect();
    }
  });
  idleObserver.observe(box);
}
