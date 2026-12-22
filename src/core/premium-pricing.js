// Compare real, like-for-like totals based on the current billing catalogue.
export const clp = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 });

export function monthlyValue(plan) {
  const amount = Number(plan?.amount);
  const days = Number(plan?.days);
  if (!Number.isFinite(amount) || !Number.isFinite(days) || amount <= 0 || days <= 0) return null;
  const perDay = amount / days;
  return {
    amount, days,
    daily: perDay < 100 ? 'Menos de $100 al día' : `Equivale a ${clp.format(Math.round(perDay))} al día`,
  };
}

export function pricingPitch(key, plans) {
  const plan = plans[key];
  const monthly = monthlyValue(plans.monthly);
  if (!plan || !Number.isFinite(Number(plan.amount)) || Number(plan.amount) <= 0) return null;
  if (key === 'monthly' && monthly) {
    return {
      badge: monthly.daily,
      caption: `Empieza con ${monthly.days} días de Premium.`,
      detail: 'Renueva mes a mes',
      comparison: monthly.amount * 2,
      comparisonLabel: '2 mensualidades',
    };
  }
  if (key === 'lifetime' || key === 'annual') {
    if (!monthly) return null;
    const months = key === 'annual' ? 12 : 24;
    const comparison = monthly.amount * months;
    const saved = comparison - Number(plan.amount);
    if (saved <= 0) return {badge: key === 'lifetime' ? 'Pago único' : 'Un año de acceso', caption: 'Acceso a todas las funciones Premium.'};
    return {
      badge: `Ahorra ${Math.floor(100 * saved / comparison)}%`,
      caption: `Ahorras ${clp.format(saved)} frente a ${months} mensualidades.`,
      comparison,
      comparisonLabel: `${months} pagos mensuales`,
      detail: key === 'annual' ? `Equivale a ${clp.format(Math.round(plan.amount / 12))} al mes` : 'Pago único, acceso de por vida',
    };
  }
  return null;
}
