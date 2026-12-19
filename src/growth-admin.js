import { get, put, del } from './api/client.js';
import './growth.css';

let version = 0;
export async function loadGrowth(days) {
  const root = document.getElementById('growth-report');
  if (!version) setupCampaign();
  const current = ++version;
  root.textContent = 'Consultando reproducciones y ventas…';
  try {
    const data = await get('/api/v1/admin/analytics/engagement?days=' + days);
    if (version !== current) return;
    root.replaceChildren();
    const add = (tag, value, parent = root) => {
      const node = document.createElement(tag);
      node.textContent = value;
      parent.append(node);
      return node;
    };
    function group(title, values) {
      add('h3', title);
      const grid = add('div', '');
      grid.className = 'vy-grid';
      for (const [label, value] of Object.entries(values)) {
        const cell = add('div', '', grid);
        add('small', label, cell);
        add('b', value ?? '—', cell);
      }
    }
    const pct = n => n == null ? '—' : n + '%';
    const clp = n => n.toLocaleString('es-CL', {style:'currency',currency:'CLP'});
    const duration = n => n == null ? '—' : Math.floor(n/60) + 'm ' + Math.floor(n%60) + 's';
    const f = data.funnel;
    add('small', 'Chile · ' + days + ' días, incluido hoy · Uso medido solo en cuentas que lo activaron. Ventas de todos los canales.');
    group('Escucha', { Oyentes:data.listeners, Sesiones:data.sessions, Completadas:data.completed,
      Tiempo:duration(data.seconds), Promedio:duration(data.avg), Mediana:duration(data.median),
      'Sesiones por oyente':data.frequency, 'Hoy':data.active[1], '7 días':data.active[7], '30 días':data.active[30] });
    const bars = add('div','');
    bars.className = 'vy-strip';
    const max = Math.max(1, ...data.daily);
    data.daily.forEach((n,i) => {
      const bar = add('i','',bars);
      bar.style.height = Math.max(2,100*n/max) + '%';
      bar.title = 'Hace ' + (days-i-1) + ' días · ' + n + ' oyentes';
    });
    add('small', 'Oyentes diarios, de más antiguo a hoy · ' + data.daily.join(' · '));
    add('small', Object.entries(data.platforms).map(([k,v]) => k + ' ' + duration(v)).join(' · ') || 'Todavía no hay audio medido.');
    add('small', 'Horas con más audio · ' + Object.entries(data.hours).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([h])=>h+' h').join(', '));
    add('small', 'Audio por banda · ' + Object.entries(data.bands).map(([k,v]) => (k === 'player' ? 'Otra' : k) + ' ' + duration(v)).join(' · '));
    group('Retención desde el registro', Object.fromEntries(Object.entries(data.retention).map(([n,v]) =>
      ['Día ' + n, pct(v.pct) + ' (' + v.returned + '/' + v.eligible + ')'])));
    add('small','Solo altas del período con día de retorno completo. Incluye altas sin medición. Un guion indica falta de base.');
    group('De la oferta al pago · cuentas únicas', { Altas:data.registrations, 'Ven oferta':f.offer_viewed||0,
      'Abren oferta':f.offer_clicked||0, 'Ven Premium':f.premium_viewed||0, Comparan:f.compare||0,
      'Ven cupón':f.campaign_view||0, 'Abren cupón':f.campaign_click||0, 'Consultan código':f.referral||0, 'Inician pago':f.checkout_started||0, Errores:f.checkout_error||0,
      'Pagan en 24 h':data.paid_24h, 'Compra tras visita':pct(data.conversion), Compradores:data.buyers });
    group('Ingresos autorizados', { ...Object.fromEntries(Object.entries(data.revenue).map(([k,v])=>[k,v.toLocaleString('es-CL')])),
      'MRR Oneclick':clp(data.mrr), 'ARR Oneclick':clp(data.arr) });
    add('small','Solo autorizaciones positivas vigentes. MRR y ARR estimados según último cobro del plan activo. La coincidencia temporal no demuestra atribución.');
    const detail = add('details','');
    add('summary','Interacciones por origen y plan',detail);
    for (const [name, counts] of Object.entries(data.sources)) {
      add('p', name + ' · ' + Object.entries(counts).map(([k,v])=>k+' '+v).join(' / '),detail);
    }
    add('p','Inicios de pago · ' + Object.entries(data.plans).map(([k,v])=>k+' '+v).join(' / '),detail);
    group('CRM y atención', { Perfiles:data.profiles, Confirmados:data.confirmed, 'Aceptan ofertas':data.offers,
      'Sin temas':data.missing, 'Abren ayuda':f.support_opened||0, Conversaciones:data.chats,
      Abiertas:data.open, 'Pagan tras ATC (7 días)':data.assisted, Valoración:data.rating, 'Primera respuesta (min, mediana)':data.reply });
    group('Correo · cuentas únicas con eventos recibidos', { Entregas:data.mail.delivered, Aperturas:data.mail.opened,
      Clics:data.mail.clicked, Bajas:data.mail.unsubscribed });
    add('small', 'Automatizaciones de crecimiento ' + (data.automation ? 'habilitadas' : 'desactivadas') +
      ' · Los datos de correo dependen de las notificaciones recibidas desde Brevo.');
    if (!data.offers) add('small','No hay perfiles confirmados con ofertas seleccionadas. Revisa las preferencias antes de lanzar una campaña.');
    const download = add('button','Descargar informe JSON');
    download.type = 'button';
    download.className = 'cuenta-btn';
    download.onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
      a.download = 'vyneural-' + days + 'd.json';
      a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    };
  } catch {
    if (version === current) root.textContent = 'No se pudo cargar el informe de escucha y ventas. Vuelve a actualizar.';
  }
}

function setupCampaign() {
  const form = document.getElementById('promo-editor');
  const state = document.getElementById('promo-state');
  const path = '/api/v1/admin/spotlight';
  function render(promo) {
    state.textContent = promo?.code ? promo.code + ' · ' + new Date(promo.starts).toLocaleString() +
      ' → ' + new Date(promo.ends).toLocaleString() : 'Sin promoción programada';
  }
  get(path).then(render).catch(() => { state.textContent = 'No se pudo consultar la promoción.'; });
  form.onsubmit = async e => {
    e.preventDefault();
    const fields = new FormData(form);
    try {
      render(await put(path, { code: fields.get('code').trim(),
        starts: new Date(fields.get('starts')).toISOString(), ends: new Date(fields.get('ends')).toISOString() }));
    } catch { state.textContent = 'No se guardó. Revisa el código, los cupos y las fechas.'; }
  };
  document.getElementById('remove-promo').onclick = async () => {
    try { await del(path); render(null); }
    catch { state.textContent = 'No se pudo retirar la promoción.'; }
  };
}
