// Pure, read-only interpretation of the published engagement report.
// Never attribute purchases, join anonymous/account identities, or turn
// independently measured counters into sequential conversion rates.
const integer = value => Number.isSafeInteger(value) && value >= 0 ? value : null;
const fmt = value => integer(value) === null ? '—' : value.toLocaleString('es-CL');
const records = value => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const identities = [['anonymous','Sin cuenta'],['registered','Con cuenta']];

// The current endpoint emits sparse funnel counters; absence of a kind is
// zero only if the funnel object was actually supplied.
function signal(data, key) {
  return records(data.funnel) ? (Object.hasOwn(data.funnel,key) ? integer(data.funnel[key]) : 0) : null;
}
function cohort(value, metric) {
  const base=integer(value?.eligible), result=integer(value?.[metric]);
  if (base===null || result===null || result>base) return {base:null,result:null};
  return {base,result};
}
function cohortEvidence(values, key, metric) {
  return identities.map(([identity,label])=>{
    const {base,result}=cohort(values?.[identity],metric);
    // A zero eligible base is real, but no rate or inference exists.
    return {label:label+' · '+key, value:fmt(result)+' / '+fmt(base)};
  });
}
function cohortStatus(values, metric) {
  const sizes=identities.map(([key])=>cohort(values?.[key],metric).base);
  if (sizes.every(n=>n===null)) return 'unknown';
  if (!sizes.some(n=>n>=20)) return 'sample';
  return 'observe';
}

const labels={review:'Revisar',observe:'Observar',sample:'Base inicial',unknown:'Sin medición',guard:'Consentimiento'};
export function buildCrmReview(report = {}) {
  const data=records(report)?report:{};
  const gf=data.growth_funnel;
  const failure=gf?.playback_start_failures?.overall;
  const failures=identities.map(([key,label])=>({label:label+' · eventos',value:fmt(integer(failure?.[key]?.failed_events))}));
  const failureCounts=identities.map(([key])=>integer(failure?.[key]?.failed_events));
  const hasFailure=failureCounts.some(n=>n>0);
  const failureKnown=failureCounts.every(n=>n!==null);
  const activation=gf?.playback_activation?.overall;
  const returns=gf?.listening_return?.basis==='first_audio_day_in_window'
    ? Object.fromEntries(identities.map(([key])=>[key,gf.listening_return.overall?.[key]?.[1]]))
    : undefined;
  const errors=signal(data,'checkout_error'), started=signal(data,'checkout_started');
  const viewed=signal(data,'offer_viewed'), premium=signal(data,'premium_viewed');
  const profiles=integer(data.profiles), confirmed=integer(data.confirmed);
  const offers=integer(data.offers), missing=integer(data.missing);
  const supportOpen=integer(data.open);
  const consentValid=profiles!==null && confirmed!==null && offers!==null
    && confirmed<=profiles && offers<=confirmed && (missing===null || missing<=confirmed);

  const tasks=[
    {id:'audio',target:'playback-failures',title:'Escucha sin bloqueos',status:hasFailure?'review':failureKnown?'observe':'unknown',
      evidence:failures, action:hasFailure?'Reproducir los fallos por plataforma en un entorno de prueba antes de cambiar el reproductor.':
        failureKnown?'Seguir observando el audio efectivo: cero fallos medidos no demuestra que todos pudieron escuchar.':'No evaluar fiabilidad hasta disponer del diagnóstico por identidad.'},
    {id:'activation',target:'playback-activation',title:'Primera escucha observada',status:cohortStatus(activation,'activated'),
      evidence:cohortEvidence(activation,'24 h','activated'),
      action:'Revisar la entrada al reproductor y la invitación a escuchar. Interpretar cada grupo por separado y solo con su ventana de 24 h completa.'},
    {id:'return',target:'listening-return',title:'Volver a escuchar',status:cohortStatus(returns,'returned'),
      evidence:cohortEvidence(returns,'Día 1','returned'),
      action:'Revisar la utilidad de favoritos y repetir sesión. Comparar Día 1, 7 y 30 solo al madurar las cohortes; no medir causalidad.'},
    {id:'offer',target:'commerce-signals',title:'Oferta y compra',status:errors>0?'review':
      [errors,started,viewed,premium].some(v=>v===null)?'unknown':
      [started,viewed,premium].some(v=>v>0)?'observe':'sample',
      evidence:[{label:'Identidades que ven oferta',value:fmt(viewed)},{label:'Identidades que visitan Premium',value:fmt(premium)},
        {label:'Identidades que inician pago',value:fmt(started)},{label:'Identidades con error de pago',value:fmt(errors)}],
      action:errors>0?'Revisar errores y condiciones del pago en entorno de pruebas. No atribuirlos a una compra concreta.':
        'Revisar claridad, precio y condiciones de la oferta. No dividir señales independientes como tasa de abandono.'},
    {id:'consent',target:'crm-consent',title:'CRM y permiso comercial',status:!consentValid?'unknown':offers===0?'guard':'observe',
      evidence:[{label:'Confirmados actuales',value:consentValid?fmt(confirmed):'—'},
        {label:'Con permiso de ofertas',value:consentValid?fmt(offers):'—'},
        {label:'Sin temas elegidos',value:consentValid?fmt(missing):'—'}],
      action:!consentValid?'Comprobar que los totales de consentimiento estén disponibles y sean coherentes.':
        offers===0?'No enviar ofertas: no hay perfiles confirmados con esa preferencia. Mantener voluntaria la elección de temas.':
        'Validar permiso vigente y preferencia antes de planificar una campaña; no basta estar registrado.'},
    {id:'support',target:'crm-support',title:'Atención pendiente',status:supportOpen===null?'unknown':supportOpen>0?'review':'observe',
      evidence:[{label:'Abiertas iniciadas en el período',value:fmt(supportOpen)}],
      action:supportOpen>0?'Revisar las conversaciones pendientes en Atención al cliente. El recuento no incluye conversaciones anteriores al período.':
        'Consultar Atención al cliente para ver la cola completa, incluidas conversaciones de fechas previas.'}
  ];
  const priority={review:0,guard:1,unknown:2,sample:3,observe:4};
  return tasks.map(task=>({...task,statusLabel:labels[task.status]})).sort((a,b)=>priority[a.status]-priority[b.status]);
}
