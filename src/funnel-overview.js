// No new tracking: use the existing consented engagement report and business
// counters. The three stages are signals, not a joined person-level journey.
const integer = value => Number.isSafeInteger(value) && value >= 0 ? value : null;
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export function buildFunnelOverview(report = {}) {
  const data = record(report) ? report : {};
  const count = value => integer(value);
  const event = key => record(data.funnel)
    ? count(Object.hasOwn(data.funnel, key) ? data.funnel[key] : 0)
    : null;
  const stage = data.session_growth?.stages;
  const metrics = (...entries) => entries.map(([label, value]) => ({ label, value }));
  return [
    {
      id: 'tofu', label: 'TOFU', title: 'Descubrir', target: 'audience',
      action: 'Reels, búsqueda y guías: llevar a una primera escucha gratuita.',
      metrics: metrics(['Visitantes medidos', count(data.visitors)],
        ['Sin cuenta', count(data.anonymous_visitors)],
        ['Enlaces reproducidos', count(data.session_growth?.received_links)]),
    },
    {
      id: 'mofu', label: 'MOFU', title: 'Probar y volver', target: 'engagement',
      action: 'Respiraciones, favoritos y repetir sesión: crear valor antes de pedir una cuenta.',
      metrics: metrics(['Oyentes medidos', count(data.listeners)],
        ['Identidades que repiten', count(stage?.session_repeated?.users)],
        ['Nuevas cuentas reales', count(data.registrations)]),
    },
    {
      id: 'bofu', label: 'BOFU', title: 'Elegir Premium', target: 'commerce',
      action: 'Comparación clara de planes, precio vigente y pago autorizado.',
      metrics: metrics(['Identidades que ven Premium', event('premium_viewed')],
        ['Identidades que inician pago', event('checkout_started')],
        ['Compradores reales', count(data.buyers)]),
    },
  ];
}
