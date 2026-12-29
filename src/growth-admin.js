import { get, put, del } from './api/client.js';
import './growth.css';
import { buildCrmReview } from './crm-review.js';
import { buildFunnelOverview } from './funnel-overview.js';

let version = 0;
const count = n => n == null || !Number.isFinite(Number(n)) ? '—' : Number(n).toLocaleString('es-CL');
const pct = n => n == null ? '—' : n.toLocaleString('es-CL') + '%';
const money = (n,currency='CLP') => {
  if (n == null || !Number.isFinite(Number(n))) return '—';
  try {return Number(n).toLocaleString('es-CL',{style:'currency',currency});}
  catch {return count(n);}
};
const duration = n => n == null ? '—' : Math.floor(n/60) + 'm ' + Math.floor(n%60) + 's';
const platformNames = {web:'Web',pwa:'PWA',android:'Android'};

export async function loadGrowth(days) {
  const root = document.getElementById('growth-report');
  if (!root) return;
  if (!version) setupCampaign();
  const current = ++version;
  root.setAttribute('aria-busy','true');
  root.replaceChildren();
  const loading = document.createElement('p');
  loading.className = 'admin-report-loading';
  loading.setAttribute('role','status');
  loading.textContent = 'Consultando audiencia, sesiones y ventas…';
  root.append(loading);
  try {
    const data = await get('/api/v1/admin/analytics/engagement?days=' + days);
    if (version !== current) return;
    renderGrowth(root, data, days);
  } catch {
    if (version === current) {
      loading.textContent = 'No se pudo cargar el informe. Vuelve a actualizar.';
      loading.setAttribute('role','alert');
      root.replaceChildren(loading);
    }
  } finally {
    if (version === current) root.setAttribute('aria-busy','false');
  }
}

// All values are text nodes; no API text is inserted as HTML.
// Measurements and account/business aggregates are intentionally separated.
function renderGrowth(root, data, days) {
  root.replaceChildren();
  const add = (tag, value, parent = root, className = '') => {
    const node = document.createElement(tag);
    if (value != null) node.textContent = value;
    if (className) node.className = className;
    parent.append(node);
    return node;
  };
  const note = (value,parent) => add('p',value,parent,'admin-growth-note');
  const anchors=[];
  function section(title, category) {
    const panel = add('section','',root,'admin-report-section');
    const heading = add('header','',panel,'admin-report-section-heading');
    add('h3',title,heading);
    add('small',category,heading);
    anchors.push(panel);
    return panel;
  }
  function group(title, values, parent) {
    const panel = add('section','',parent,'admin-growth-group');
    add('h3',title,panel);
    const grid = add('div','',panel,'vy-grid');
    for (const [label,value] of Object.entries(values)) {
      const cell = add('div','',grid);
      add('small',label,cell);
      add('b',value ?? '—',cell);
    }
    if(!Object.keys(values).length) note('Sin datos en el período.',panel);
    return panel;
  }
  function kpis(values,parent) {
    const top = add('div','',parent,'admin-growth-kpis');
    for(const [label,value,detail] of values) {
      const tile = add('article','',top);
      add('span',label,tile);
      add('strong',value,tile);
      add('small',detail,tile);
    }
  }
  function table(headers,rows,parent) {
    const wrap = add('div','',parent,'admin-growth-table-wrap');
    const t = add('table','',wrap,'admin-growth-table');
    const head = add('thead','',t);
    const header = add('tr','',head);
    headers.forEach(label => add('th',label,header).scope='col');
    const body = add('tbody','',t);
    for(const [label,...values] of rows) {
      const row = add('tr','',body);
      add('th',label,row).scope='row';
      for(const value of values) add('td',value,row);
    }
    return t;
  }
  const f=data.funnel || {};
  const growth=data.session_growth;
  const intro=add('div','',root,'admin-growth-intro');
  note('Últimos ' + days + ' días · Chile · Actividad de visitantes y cuentas con estadísticas consentidas. Pagos autorizados de todos los canales.',intro).setAttribute('role','status');
  add('span','Medición y registros reales',intro,'admin-growth-badge');

  const funnelPanel = add('section','',root,'admin-funnel-overview');
  funnelPanel.setAttribute('aria-labelledby','admin-funnel-title');
  add('h3','Embudo de crecimiento',funnelPanel).id='admin-funnel-title';
  note('Tres etapas para orientar decisiones, no un seguimiento individual.',funnelPanel);
  const funnelGrid = add('div','',funnelPanel,'admin-funnel-grid');
  for (const stage of buildFunnelOverview(data)) {
    const card=add('article','',funnelGrid,'admin-funnel-card');
    card.dataset.stage=stage.id;
    card.setAttribute('aria-label',stage.label+' · '+stage.title);
    add('small',stage.label,card,'admin-funnel-label');
    add('h4',stage.title,card);
    const rows=add('dl','',card,'admin-funnel-metrics');
    for (const metric of stage.metrics) {
      const row=add('div','',rows);
      add('dt',metric.label,row);
      add('dd',count(metric.value),row);
    }
    note(stage.action,card);
    const jump=add('button','Ver detalle',card,'admin-crm-review-jump');
    jump.type='button';
    jump.setAttribute('aria-label','Ver detalle: '+stage.title);
    jump.addEventListener('click',()=>{
      const heading=root.querySelector('[data-funnel-target="'+stage.target+'"] .admin-report-section-heading h3');
      if(!heading)return;
      heading.tabIndex=-1;
      heading.focus({preventScroll:true});
      heading.scrollIntoView({block:'start',behavior:'instant'});
    });
  }
  note('Las señales pueden solaparse. Actividad medida solo con consentimiento; altas y compras son registros reales. No se dividen entre sí ni prueban conversiones atribuibles a una campaña. — = sin dato; 0 = ninguno registrado.',funnelPanel);

  // Self-contained operational review. This is an interpretation of current
  // aggregate data, not automated customer targeting or messaging.
  const review = add('section','',root,'admin-crm-review');
  add('h3','Prioridades de crecimiento y CRM',review);
  note('Qué revisar primero con los datos disponibles. Sin activar campañas ni enviar mensajes.',review);
  const tasks=buildCrmReview(data);
  const cards=add('div','',review,'admin-crm-review-grid');
  const more=add('details','',review,'admin-crm-review-more');
  add('summary','Ver las '+(tasks.length-2)+' áreas restantes',more);
  const rest=add('div','',more,'admin-crm-review-grid');
  for(const [index,task] of tasks.entries()) {
    const card=add('article','',index<2?cards:rest,'admin-crm-review-card');
    card.dataset.reviewId=task.id;
    card.dataset.reviewStatus=task.status;
    const header=add('header','',card);
    add('h4',task.title,header);
    add('span',task.statusLabel,header,'admin-crm-review-status');
    const dl=add('dl','',card);
    for(const item of task.evidence) {
      const pair=add('div','',dl);
      add('dt',item.label,pair); add('dd',item.value,pair);
    }
    note(task.action,card);
    const button=add('button','Ver detalle',card,'admin-crm-review-jump');
    button.type='button';
    button.setAttribute('aria-label','Ver detalle: '+task.title);
    button.addEventListener('click',()=>{
      const target=root.querySelector('[data-crm-target="'+task.target+'"] h3');
      if (!target) return;
      target.setAttribute('tabindex','-1');
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'start',behavior:'instant'});
    });
  }
  const method=add('details','',review,'admin-crm-review-method');
  add('summary','Cómo se ordenan las sugerencias',method);
  note('Primero los problemas observados y el permiso comercial; después, la calidad de medición. Bases menores de 20 identidades en ambos grupos son iniciales: este criterio práctico no garantiza significancia estadística. — = dato no disponible; 0 = ningún evento o identidad medidos. Los perfiles de CRM son una fotografía actual; el resto usa el período mostrado.',method);


  const overview = section('Audiencia y actividad','01 / Descubrimiento');
  overview.dataset.funnelTarget='audience';
  kpis([
    ['Visitantes medidos',count(data.visitors),'Identidades consentidas con actividad'],
    ['Oyentes',count(data.listeners),'Identidades con escucha efectiva'],
    ['Sesiones de audio',count(data.sessions),'Sesiones de escucha registradas'],
    ['Nuevas cuentas',count(data.registrations),'Altas reales, independiente de estadísticas']
  ],overview);
  const nav=add('nav','',overview,'admin-report-jump');
  nav.setAttribute('aria-label','Secciones del informe');
  add('span','Ir a:',nav);
  if(data.visitors != null) {
    group('Audiencia consentida',{
      'Visitantes únicos':count(data.visitors), 'Sin cuenta':count(data.anonymous_visitors),
      'Con cuenta':count(data.registered_visitors),'Oyentes sin cuenta':count(data.anonymous_listeners),
      'Oyentes con cuenta':count(data.registered_listeners),'Sesiones anónimas':count(data.anonymous_sessions),
      'Sesiones registradas':count(data.registered_sessions),'Escucha anónima':duration(data.anonymous_seconds),
      'Escucha registrada':duration(data.registered_seconds)
    },overview);
    note('Visitantes medidos no son todas las visitas del sitio: dependen del consentimiento. Una identidad puede usar más de una plataforma; no sumes sus totales como personas únicas.',overview);
    const platforms=add('div','',overview,'admin-report-platforms');
    for(const [key,label] of Object.entries(platformNames)) {
      const a=data.audience_platforms?.[key] || {};
      group(label,{Visitantes:count(a.visitors),'Sin cuenta':count(a.anonymous_visitors),'Con cuenta':count(a.registered_visitors),
        Oyentes:count(a.listeners),Sesiones:count(a.sessions),Escucha:duration(a.seconds)},platforms);
    }
  } else note('Desglose de audiencia por tipo y plataforma aún no disponible en este servidor. El guion no equivale a cero.',overview);

  const engagement=section('Escucha y retención','02 / Uso efectivo');
  engagement.dataset.funnelTarget='engagement';
  group('Escucha',{Oyentes:count(data.listeners),Sesiones:count(data.sessions),Completadas:count(data.completed),
    Tiempo:duration(data.seconds),Promedio:duration(data.avg),Mediana:duration(data.median),
    'Sesiones por oyente':count(data.frequency),'Hoy':count(data.active?.[1]),'7 días':count(data.active?.[7]),'30 días':count(data.active?.[30])},engagement);
  const chart=add('section','',engagement,'admin-growth-group');
  add('h3','Oyentes diarios',chart);
  const daily=Array.isArray(data.daily)?data.daily:[];
  if(daily.length) {
    const peak=Math.max(0,...daily);
    note('Máximo diario: '+count(peak)+' · Hoy: '+count(daily.at(-1))+' · Escala relativa al día de mayor actividad.',chart);
    const bars=add('div','',chart,'admin-trend-plot');
    bars.setAttribute('aria-hidden','true');
    const dateLabel=i => i===daily.length-1?'Hoy':'Hace '+(daily.length-i-1)+' días';
    daily.forEach((n,i)=>{
      const slot=add('div','',bars,'admin-trend-cell');
      slot.title=dateLabel(i)+' · '+count(n)+' oyentes';
      const fill=add('i','',slot);
      fill.style.height=(peak>0?Math.min(100,Math.max(0,100*n/peak)):0)+'%';
    });
    const dates=add('div','',chart,'admin-trend-labels');
    add('span',dateLabel(0),dates);add('span','Hoy',dates);
    const raw=add('details','',chart);
    add('summary','Ver valores diarios exactos',raw);
    table(['Día','Oyentes'],daily.map((n,i)=>[dateLabel(i),count(n)]),raw);
  } else note('No hay serie diaria disponible.',chart);
  const audio=add('div','',engagement,'admin-report-columns');
  group('Tiempo de audio por plataforma',Object.fromEntries(Object.entries(data.platforms||{}).map(([k,v])=>[platformNames[k]||k,duration(v)])),audio);

  group('Audio por banda',Object.fromEntries(Object.entries(data.bands||{}).map(([k,v])=>[k==='player'?'Otra':k,duration(v)])),audio);

  const topHours=Object.entries(data.hours||{}).sort((a,b)=>b[1]-a[1]).slice(0,3);
  note('Horas con más audio · '+(topHours.map(([h])=>h+' h').join(', ')||'—'),engagement);

  // These are measured listening cohorts, not account-acquisition conversion.
  // Do not manufacture a rate when no eligible denominator exists.
  const cohorts={anonymous:'Sin cuenta',registered:'Con cuenta'};
  const observedRate=value=>value?.eligible>0?pct(value.pct):'—';
  const activation=data.growth_funnel?.playback_activation;
  const activationPanel=add('section','',engagement,'admin-growth-group admin-playback-activation');
  activationPanel.dataset.crmTarget='playback-activation';
  add('h3','Escucha en las primeras 24 h observadas',activationPanel);
  if(activation?.overall) {
    function activationCohorts(values,parent) {
      table(['Identidad','Base 24 h','Con audio','Tasa'],
        Object.entries(cohorts).map(([key,label])=>{
          const v=values?.[key];
          return [label,count(v?.eligible),count(v?.activated),observedRate(v)];
        }),parent);
    }
    activationCohorts(activation.overall,activationPanel);
    note('Desde el primer aviso de actividad medido en el período seleccionado. La base incluye solo identidades con 24 h completas de observación; la tasa es la proporción con audio positivo en esa ventana. No implica que sea su primera visita o escucha real.',activationPanel);
    const breakdown=add('details','',activationPanel);
    add('summary','Escucha inicial por plataforma',breakdown);
    for(const [key,label] of Object.entries(platformNames)) {
      add('h4',label,breakdown);
      activationCohorts(activation.platforms?.[key],breakdown);
    }
    note('En cada plataforma, tanto el aviso de actividad como la escucha deben medirse allí. Una identidad puede estar en más de una plataforma; los resultados no se suman.',breakdown);
  } else note('La medición de escucha en 24 h todavía no está disponible en este servidor.',activationPanel);

  const listeningReturn=data.growth_funnel?.listening_return;
  const returnPanel=add('section','',engagement,'admin-growth-group admin-listening-return');
  returnPanel.dataset.crmTarget='listening-return';
  add('h3','Retorno de oyentes medidos',returnPanel);
  if(listeningReturn?.overall && listeningReturn.basis==='first_audio_day_in_window') {
    const returnRows=values=>[1,7,30].map(n=>{
      const v=values?.[n];
      return ['Día '+n,count(v?.returned)+' / '+count(v?.eligible),observedRate(v)];
    });
    function returnCohorts(values,parent) {
      const grids=add('div','',parent,'admin-report-columns admin-cohort-tables');
      for(const [key,label] of Object.entries(cohorts)) {
        const card=add('section','',grids,'admin-cohort-table');
        card.setAttribute('aria-label',label);
        add('h4',label,card);
        table(['Día','Retornan / base','Tasa observada'],returnRows(values?.[key]),card);
      }
    }
    returnCohorts(listeningReturn.overall,returnPanel);
    note('Día 0 = primer día con audio positivo medido en el período, no necesariamente la primera escucha real. Día 1, 7 y 30 indican regreso con audio positivo exactamente esos días en horario de Chile, solo cuando el día de retorno ha terminado.',returnPanel);
    const breakdown=add('details','',returnPanel);
    add('summary','Retorno de oyentes por plataforma',breakdown);
    for(const [key,label] of Object.entries(platformNames)) {
      add('h4',label,breakdown);
      returnCohorts(listeningReturn.platforms?.[key],breakdown);
    }
    note('Cada cálculo por plataforma usa los días medidos en esa plataforma. No se suman identidades de diferentes plataformas.',breakdown);
  } else note('La medición de retorno de oyentes todavía no está disponible en este servidor.',returnPanel);
  note('0 significa que no hubo identidades medidas para el valor. El guion significa sin base elegible o información no disponible. Estas métricas son independientes de la retención desde el registro.',engagement);

  const startFailures=data.growth_funnel?.playback_start_failures;
  const failurePanel=add('section','',engagement,'admin-growth-group admin-playback-failures');
  failurePanel.dataset.crmTarget='playback-failures';
  add('h3','Fallos medidos al intentar iniciar audio',failurePanel);
  if(startFailures?.overall) {
    function failureCohorts(values,parent) {
      table(['Identidad','Identidades con fallo','Eventos de fallo'],
        Object.entries(cohorts).map(([key,label])=>{
          const v=values?.[key];
          return [label,count(v?.failed_identities),count(v?.failed_events)];
        }),parent);
    }
    failureCohorts(startFailures.overall,failurePanel);
    note('Cuenta rechazos o excepciones explícitos al intentar iniciar la reproducción, solo con estadísticas consentidas. Una identidad puede tener varios eventos. No mide silencios, interrupciones posteriores ni confirma la salida acústica del dispositivo. No hay un denominador de intentos comparable para calcular una tasa.',failurePanel);
    const breakdown=add('details','',failurePanel);
    add('summary','Fallos de arranque por plataforma',breakdown);
    for(const [key,label] of Object.entries(platformNames)) {
      add('h4',label,breakdown);
      failureCohorts(startFailures.platforms?.[key],breakdown);
    }
    const sources=add('details','',failurePanel);
    add('summary','Fallos de arranque por origen de audio',sources);
    const sourceNames={audio_web:'Audio web',audio_native:'Audio nativo',audio_unknown:'Origen no informado'};
    for(const [key,label] of Object.entries(sourceNames)) {
      add('h4',label,sources);
      failureCohorts(startFailures.sources?.[key],sources);
    }
    note('Los desgloses pueden compartir identidades. Un guion indica información no disponible; 0 indica ningún fallo medido en el período.',failurePanel);
  } else note('La medición de fallos de arranque todavía no está disponible en este servidor.',failurePanel);
  group('Retención desde el registro',Object.fromEntries(Object.entries(data.retention||{}).map(([n,v])=>
    ['Día '+n,pct(v.pct)+' ('+count(v.returned)+'/'+count(v.eligible)+')'])),engagement);
  note('Solo altas del período con día de retorno completo. Incluye altas sin medición. Un guion indica falta de base.',engagement);

  const accounts=section('Registro y activación','03 / Nuevas cuentas');
  const gf=data.growth_funnel;
  if(gf?.overall && gf.registrations) {
    const reg=gf.registrations;
    group('Altas y primera escucha',{
      'Altas reales':count(reg.total),'Altas con audio medido':count(reg.activated),'Activación observada':pct(reg.activation_pct)
    },accounts);
    note('Activación = nuevas cuentas con audio efectivo medido después de registrarse ÷ todas las altas. Es un mínimo observado: no todas las cuentas que escuchan aceptan estadísticas.',accounts);
    group('Activación medida por plataforma',Object.fromEntries(Object.entries(platformNames).map(([k,label])=>[label,count(reg.by_platform?.[k])])),accounts);
    note('Una cuenta nueva puede activarse en varias plataformas; sus cantidades no son sumables.',accounts);
    const stageNames={
      visitors:'Visitantes medidos',listeners:'Oyentes',signup_invite_shown:'Ve invitación medida',signup_invite_clicked:'Pulsa invitación',
      signup_viewed:'Abre registro',signup_submitted:'Envía formulario',
      signup_acknowledged:'Respuesta del servidor',login_succeeded:'Inicia sesión'
    };
    function stageTable(data,parent) {
      table(['Señal','Sin cuenta','Con cuenta'],Object.entries(stageNames).map(([key,label])=>[
        label,
        key==='login_succeeded'?'—':count(data?.anonymous?.[key]),
        key.startsWith('signup_')?'—':count(data?.registered?.[key])
      ]),parent);
    }
    const signs=add('section','',accounts,'admin-growth-group');
    add('h3','Señales de intención de crear cuenta',signs);
    stageTable(gf.overall,signs);
    note('Identidades distintas por señal, no una secuencia comprobada. No se vinculan visitantes anónimos con cuentas. La respuesta al formulario no confirma que se creó una cuenta. El guion indica que la señal no aplica o no está disponible.',signs);
    // Invitation measurements are separate distinct guest identities by placement
    // and action. Never divide these counters into a conversion rate or sum cohorts.
    const invites=add('section','',accounts,'admin-growth-group admin-invite-analytics');
    add('h3','Invitaciones para crear cuenta',invites);
    if(gf.invites?.overall) {
      const placements={hero:'Portada',favorites:'Favoritos',summary:'Resumen de sesión'};
      const cards=add('div','',invites,'admin-invite-grid');
      for(const [key,label] of Object.entries(placements)) {
        const values=gf.invites.overall[key];
        const card=add('article','',cards,'admin-invite-card');
        card.setAttribute('aria-label',label);
        add('h4',label,card);
        const stats=add('dl','',card,'admin-invite-stats');
        for(const [action,description] of [['shown','Vistas medidas'],['clicked','Pulsaciones medidas']]) {
          const cell=add('div','',stats);
          add('dt',description,cell);
          add('dd',count(values?.[action]),cell);
        }
      }
      note('Identidades sin cuenta y con estadísticas consentidas, únicas por ubicación y acción. Una identidad puede aparecer en varias ubicaciones o plataformas. Las vistas y pulsaciones no forman una secuencia comprobada ni explican causalmente las altas.',invites);
      const legacy=gf.invites.overall.legacy;
      const previous=add('details','',invites,'admin-invite-legacy');
      add('summary','Medición anterior sin ubicación',previous);
      table(['Origen','Vistas medidas','Pulsaciones medidas'],
        [['Sin ubicación',count(legacy?.shown),count(legacy?.clicked)]],previous);
      note('Eventos históricos sin ubicación identificable. Se muestran por separado y no se atribuyen a ninguna invitación.',previous);
      const plat=add('details','',invites);
      add('summary','Invitaciones por plataforma',plat);
      for(const [key,label] of Object.entries(platformNames)) {
        const p=gf.invites.platforms?.[key];
        add('h4',label,plat);
        table(['Ubicación','Vistas medidas','Pulsaciones medidas'],
          [...Object.entries(placements),['legacy','Sin ubicación']].map(([placement,name])=>[
            name,count(p?.[placement]?.shown),count(p?.[placement]?.clicked)
          ]),plat);
      }
      note('El guion indica un dato no disponible. El cero indica que no hubo identidades medidas para la señal en el período.',invites);
    } else {
      note('El desglose de invitaciones por ubicación todavía no está disponible en este servidor.',invites);
    }
    const breakdown=add('details','',accounts);
    add('summary','Señales por plataforma',breakdown);
    for(const [key,label] of Object.entries(platformNames)) {
      add('h3',label,breakdown); stageTable(gf.platforms?.[key],breakdown);
    }
  } else {
    group('Altas y primera escucha',{'Altas reales':count(data.registrations),'Altas con audio medido':'—','Activación observada':'—'},accounts);
    note('Señales de registro y activación aún no disponibles en este servidor. No se calcula una conversión entre visitantes anónimos y altas.',accounts);
  }

  const sharing=section('Sesiones compartidas','04 / Difusión y recurrencia');
  if(growth?.stages) {
    const stage=key=>growth.stages[key]||{};
    const shares=stage('session_shared'),received=stage('shared_playback'),repeats=stage('session_repeated'),saved=stage('session_saved');
    kpis([
      ['Sesiones compartidas',count(shares.events),count(shares.users)+' identidades que compartieron'],
      ['Reproducciones desde enlace',count(received.events),count(growth.received_links)+' enlaces utilizados'],
      ['Sesiones repetidas',count(repeats.events),count(repeats.users)+' identidades que repitieron'],
      ['Nuevos clientes Premium',count(growth.converted),pct(growth.rate)+' de cuentas sin compra previa']
    ],sharing);
    const conversion=add('section','',sharing,'admin-growth-conversion');
    add('h3','De la sesión a Premium',conversion);
    note('Primera compra autorizada en los '+count(growth.window_days)+' días posteriores a una acción. Una cuenta puede participar en varias filas. El total cuenta cada cliente una vez. Las interacciones recientes todavía pueden convertir.',conversion);
    table(['Interacción','Acciones','Identidades','Sin compra previa','Nuevos Premium','Conversión'],
      [['Compartir',shares],['Probar enlace',received],['Repetir',repeats]].map(([label,value])=>[
        label,count(value.events),count(value.users),count(value.eligible),count(value.converted),pct(value.rate)]),conversion);
    note(count(growth.eligible)+' cuentas únicas elegibles · '+count(growth.converted)+' primeras compras · '+count(saved.events)+' sesiones guardadas en Premium.',conversion);
    const channelNames={session_whatsapp:'WhatsApp',session_copy:'Enlace copiado',session_native:'Compartir del dispositivo'};
    group('Canales de difusión',Object.fromEntries(Object.entries(channelNames).map(([key,label])=>[label,count(growth.channels?.[key])])),sharing);
    const plat=add('section','',sharing,'admin-growth-group');
    add('h3','Difusión por plataforma',plat);
    table(['Plataforma','Compartidas','Desde enlace','Repetidas'],Object.entries(platformNames).map(([key,label])=>{
      const val=growth.platforms?.[key]||{};
      return [label,count(val.session_shared),count(val.shared_playback),count(val.session_repeated)];
    }),plat);
    note('WhatsApp indica que se abrió la opción de compartir; el envío depende del usuario. Las reproducciones y repeticiones requieren audio efectivo medido, con o sin cuenta. Los enlaces se deduplican por identidad consentida y las repeticiones por sesión.',sharing);
  } else note('La medición de sesiones compartidas y repetidas aún no está disponible en este servidor.',sharing);

  const commerce=section('Oferta, pagos e ingresos','05 / Negocio');
  commerce.dataset.funnelTarget='commerce';
  const signal=key=>data.funnel?count(f[key]??0):'—';
  const commerceSignals=group('De la oferta al pago · señales de intención',{
    Altas:count(data.registrations),'Ven oferta':signal('offer_viewed'),'Abren oferta':signal('offer_clicked'),
    'Ven Premium':signal('premium_viewed'),Comparan:signal('compare'),'Ven cupón':signal('campaign_view'),
    'Abren cupón':signal('campaign_click'),'Consultan código':signal('referral'),'Inician pago':signal('checkout_started'),
    Errores:signal('checkout_error'),'Pagan en 24 h':count(data.paid_24h),'Compra tras visita':pct(data.conversion),Compradores:count(data.buyers)
  },commerce);
  commerceSignals.dataset.crmTarget='commerce-signals';
  note('Los eventos de oferta incluyen identidades consentidas; altas, compradores y conversión corresponden a cuentas reales. La compra tras visita compara cuentas con visita Premium medida y posterior pago autorizado; su denominador no se recibe en este informe. No se trata de etapas consecutivas para todos los visitantes.',commerce);
  group('Ingresos autorizados',Object.fromEntries(Object.entries(data.revenue||{}).map(([k,v])=>[k,money(v,k)])),commerce);
  group('Ingresos recurrentes estimados',{ 'MRR Oneclick':money(data.mrr),'ARR Oneclick':money(data.arr)},commerce);
  note('Solo autorizaciones positivas vigentes. MRR y ARR son estimaciones según último cobro del plan activo. La coincidencia temporal no demuestra atribución.',commerce);
  const detail=add('details','',commerce);
  add('summary','Interacciones por origen y plan',detail);
  for(const [name,counts] of Object.entries(data.sources||{})) {
    add('p',name+' · '+Object.entries(counts).map(([k,v])=>k+' '+count(v)).join(' / '),detail);
  }
  add('p','Inicios de pago · '+(Object.entries(data.plans||{}).map(([k,v])=>k+' '+count(v)).join(' / ')||'—'),detail);

  const crm=section('CRM y atención','06 / Relaciones');
  const consent=group('Preferencias comerciales · estado actual',{
    Perfiles:count(data.profiles),Confirmados:count(data.confirmed),'Aceptan ofertas':count(data.offers),'Sin temas':count(data.missing)},crm);
  consent.dataset.crmTarget='crm-consent';
  note('Estos totales son globales al consultar, no cambian al filtrar por fecha. Confirmación no equivale a permiso de ofertas; solo se cuentan las preferencias vigentes de perfiles confirmados.',consent);
  const support=group('Atención · conversaciones iniciadas en el período',{
    'Abren ayuda':signal('support_opened'),Conversaciones:count(data.chats),Abiertas:count(data.open),'Pagan tras ATC (7 días)':count(data.assisted),
    Valoración:count(data.rating),'Primera respuesta (min, mediana)':count(data.reply)},crm);
  support.dataset.crmTarget='crm-support';
  note('Las conversaciones abiertas corresponden únicamente a las iniciadas en el período. Consulta Atención al cliente para revisar la cola completa. Las compras posteriores a una respuesta no prueban causalidad.',support);
  group('Correo · cuentas únicas con eventos recibidos',{Entregas:count(data.mail?.delivered),Aperturas:count(data.mail?.opened),
    Clics:count(data.mail?.clicked),Bajas:count(data.mail?.unsubscribed)},crm);
  note('Automatizaciones de crecimiento '+(data.automation==null?'sin información':data.automation?'habilitadas':'desactivadas')+' · Los datos de correo dependen de las notificaciones recibidas desde Brevo.',crm);
  if(data.offers===0) note('No hay perfiles confirmados con ofertas seleccionadas. Revisa las preferencias antes de lanzar una campaña.',crm);

  const footer=add('div','',root,'admin-report-footer');
  const download=add('button','Descargar informe JSON',footer,'cuenta-btn');
  download.type='button';
  download.onclick=()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    a.download='vyneural-'+days+'d.json';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
  note('El archivo conserva todos los datos recibidos del servidor.',footer);
  ['Audiencia','Escucha','Registro','Difusión','Ingresos','CRM'].forEach((label,i)=>{
    const btn=add('button',label,nav);
    btn.type='button';
    btn.onclick=()=>{
      const target=anchors[i].querySelector('h3');
      target.setAttribute('tabindex','-1');
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'start',behavior:'instant'});
    };
  });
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
