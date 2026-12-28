import { get, put, del } from './api/client.js';
import './growth.css';

let version = 0;
export async function loadGrowth(days) {
  const root = document.getElementById('growth-report');
  if (!version) setupCampaign();
  const current = ++version;
  root.textContent = 'Consultando sesiones y conversiones…';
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
      const panel = add('section', '');
      panel.className = 'admin-growth-group';
      add('h3', title, panel);
      const grid = add('div', '', panel);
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
    const count = n => Number(n ?? 0).toLocaleString('es-CL');
    const growth = data.session_growth;
    const intro = add('p', 'Últimos ' + days + ' días · Chile · Uso de visitantes y cuentas con estadísticas consentidas · Pagos autorizados de todos los canales.');
    intro.className = 'admin-growth-note';
    if (growth) {
      const stage = key => growth.stages[key];
      const shares = stage('session_shared');
      const received = stage('shared_playback');
      const repeats = stage('session_repeated');
      const saved = stage('session_saved');
      const top = add('div', '');
      top.className = 'admin-growth-kpis';
      for (const [label, value, detail] of [
        ['Sesiones compartidas', count(shares.events), count(shares.users) + ' identidades que compartieron'],
        ['Reproducciones desde enlace', count(received.events), count(growth.received_links) + ' enlaces utilizados'],
        ['Sesiones repetidas', count(repeats.events), count(repeats.users) + ' identidades que repitieron'],
        ['Nuevos clientes Premium', count(growth.converted), pct(growth.rate) + ' de cuentas sin compra previa'],
      ]) {
        const tile = add('article', '', top);
        add('span', label, tile);
        add('strong', value, tile);
        add('small', detail, tile);
      }
      const conversion = add('section', '');
      conversion.className = 'admin-growth-conversion';
      add('h3', 'De la sesión a Premium', conversion);
      add('p', 'Primera compra autorizada en los ' + growth.window_days + ' días posteriores a una acción. Una cuenta puede participar en varias filas. El total cuenta cada cliente una vez. Las interacciones recientes todavía pueden convertir.', conversion);
      const tableWrap = add('div', '', conversion);
      tableWrap.className = 'admin-growth-table-wrap';
      const table = add('table', '', tableWrap);
      table.className = 'admin-growth-table';
      const head = add('thead', '', table);
      const header = add('tr', '', head);
      ['Interacción', 'Acciones', 'Cuentas', 'Sin compra previa', 'Nuevos Premium', 'Conversión'].forEach(label => add('th', label, header).scope = 'col');
      const tbody = add('tbody', '', table);
      for (const [label, value] of [['Compartir', shares], ['Probar enlace', received], ['Repetir', repeats]]) {
        const row = add('tr', '', tbody);
        add('th', label, row).scope = 'row';
        [value.events, value.users, value.eligible, value.converted].forEach(n => add('td', count(n), row));
        const rate = add('td', '', row);
        add('span', pct(value.rate), rate);
        const track = add('div', '', rate);
        track.className = 'admin-growth-rate';
        const fill = add('i', '', track);
        fill.style.width = Math.max(0, Math.min(value.rate || 0, 100)) + '%';
      }
      const foot = add('p', count(growth.eligible) + ' cuentas únicas elegibles · ' + count(growth.converted) + ' primeras compras · ' + count(saved.events) + ' sesiones guardadas en Premium.', conversion);
      foot.className = 'admin-growth-note';
      const channelNames = { session_whatsapp: 'WhatsApp', session_copy: 'Enlace copiado', session_native: 'Compartir del dispositivo' };
      group('Canales de difusión', Object.fromEntries(Object.entries(channelNames).map(([key, label]) => [label, count(growth.channels[key])])));
      const platforms = add('p', ['android', 'web', 'pwa'].map(key => {
        const values = growth.platforms[key] || {};
        return (key === 'android' ? 'Android' : key.toUpperCase()) + ': ' + count(values.session_shared) + ' compartidas / ' + count(values.shared_playback) + ' desde enlace / ' + count(values.session_repeated) + ' repetidas';
      }).join(' · '));
      platforms.className = 'admin-growth-note';
      add('p', 'WhatsApp indica que se abrió la opción de compartir; el envío depende del usuario. Las reproducciones y repeticiones se registran al medir audio efectivo, con o sin cuenta. Los enlaces se deduplican por identidad consentida y las repeticiones por sesión.', root).className = 'admin-growth-note';
    } else {
      add('p', 'La medición de sesiones compartidas y repetidas aún no está disponible en este servidor.');
    }
    group('Escucha', { Oyentes:data.listeners, Sesiones:data.sessions, Completadas:data.completed,
      Tiempo:duration(data.seconds), Promedio:duration(data.avg), Mediana:duration(data.median),
      'Sesiones por oyente':data.frequency, 'Hoy':data.active[1], '7 días':data.active[7], '30 días':data.active[30] });
    if (data.visitors != null) {
      group('Audiencia consentida', {
        'Visitantes únicos': count(data.visitors),
        'Sin cuenta': count(data.anonymous_visitors),
        'Con cuenta': count(data.registered_visitors),
        'Oyentes sin cuenta': count(data.anonymous_listeners),
        'Oyentes con cuenta': count(data.registered_listeners),
        'Sesiones anónimas': count(data.anonymous_sessions),
        'Sesiones registradas': count(data.registered_sessions),
        'Escucha anónima': duration(data.anonymous_seconds),
        'Escucha registrada': duration(data.registered_seconds),
      });
      add('p','Visitantes son identidades consentidas con actividad medida, no todas las visitas al sitio. Una identidad puede usar más de una plataforma; los totales por plataforma no se deben sumar como personas únicas.').className='admin-growth-note';
      const types={web:'Web',pwa:'PWA',android:'Android'};
      for(const [key,label] of Object.entries(types)){
        const a=data.audience_platforms?.[key]||{};
        group(label,{Visitantes:count(a.visitors),'Sin cuenta':count(a.anonymous_visitors),'Con cuenta':count(a.registered_visitors),Oyentes:count(a.listeners),Sesiones:count(a.sessions),Escucha:duration(a.seconds)});
      }
    } else add('p','Desglose de audiencia por tipo y plataforma pendiente de la actualización del servidor.').className='admin-growth-note';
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
    group('De la oferta al pago · actividad y cuentas', { Altas:data.registrations, 'Ven oferta':f.offer_viewed||0,
      'Abren oferta':f.offer_clicked||0, 'Ven Premium':f.premium_viewed||0, Comparan:f.compare||0,
      'Ven cupón':f.campaign_view||0, 'Abren cupón':f.campaign_click||0, 'Consultan código':f.referral||0, 'Inician pago':f.checkout_started||0, Errores:f.checkout_error||0,
      'Pagan en 24 h':data.paid_24h, 'Compra tras visita':pct(data.conversion), Compradores:data.buyers });
    add('small','Los eventos de oferta incluyen identidades consentidas; altas, compradores y conversión corresponden a cuentas reales.');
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
