// Compare real, like-for-like totals based on the current billing catalogue.
// No recommendation depends on payment history or a marketing profile.
export const clp = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 });

function positiveInteger(n) {
  return Number.isSafeInteger(n) && n > 0;
}

export function monthlyValue(plan) {
  const amount = Number(plan?.amount);
  const days = Number(plan?.days);
  if (!positiveInteger(amount) || !positiveInteger(days)) return null;
  const perDay = amount / days;
  return {
    amount, days,
    daily: perDay < 100 ? 'Menos de $100 al día' : `Equivale a ${clp.format(Math.round(perDay))} al día`,
  };
}

// The input is a number of current monthly-plan periods, not civil months.
// Every alternative must cover at least the same target number of days.
// Full recurring charges only; no speculative prorating, refunds or coupons.
export function comparePlanCosts(plans, periods) {
  if (!Number.isSafeInteger(periods) || periods < 1 || periods > 36) return null;
  if (!positiveInteger(plans?.monthly?.amount) || !positiveInteger(plans?.monthly?.days) ||
      !positiveInteger(plans?.annual?.amount) || !positiveInteger(plans?.annual?.days)) return null;
  const monthly = monthlyValue(plans.monthly);
  const annual = monthlyValue(plans.annual);
  const lifetimeAmount = plans?.lifetime?.amount;
  if (!monthly || !annual || !positiveInteger(lifetimeAmount) || plans?.lifetime?.days != null) return null;
  const targetDays = periods * monthly.days;
  const annualPayments = Math.ceil(targetDays / annual.days);
  const options = [
    { key: 'monthly', payments: periods, total: periods * monthly.amount, coveredDays: targetDays, periodDays: monthly.days },
    { key: 'annual', payments: annualPayments, total: annualPayments * annual.amount, coveredDays: annualPayments * annual.days, periodDays: annual.days },
    { key: 'lifetime', payments: 1, total: lifetimeAmount, coveredDays: null, periodDays: null },
  ];
  if (!positiveInteger(targetDays) || options.some(row => !positiveInteger(row.total)
      || (row.coveredDays !== null && !positiveInteger(row.coveredDays)))) return null;
  const minimum = Math.min(...options.map(row => row.total));
  return { targetDays, options, cheapestKeys: options.filter(row => row.total === minimum).map(row => row.key) };
}

export function pricingPitch(key, plans) {
  const plan = plans[key];
  const monthly = monthlyValue(plans.monthly);
  if (!plan || !positiveInteger(Number(plan.amount))) return null;
  if (key === 'monthly' && monthly) {
    // A two-payment reference would cover twice as many days. It is not an
    // old price and should not be presented as a discount or strike-through.
    return {
      badge: monthly.daily,
      caption: `Empieza con ${monthly.days} días de Premium.`,
      detail: `Renueva cada ${monthly.days} días`,
    };
  }
  if (key === 'lifetime' || key === 'annual') {
    if (!monthly) return null;
    const annual = monthlyValue(plans.annual);
    const comparisonPeriods = key === 'annual' ? (annual ? Math.floor(annual.days / monthly.days) : 0) : 24;
    const horizon = comparisonPeriods * monthly.days;
    const comparison = monthly.amount * comparisonPeriods;
    const saved = comparison - Number(plan.amount);
    const basePitch = { badge: key === 'lifetime' ? 'Pago único' : 'Un año de acceso', caption: 'Acceso a todas las funciones Premium.' };
    if (comparisonPeriods < 1 || !positiveInteger(comparison) || saved <= 0) return basePitch;
    return {
      badge: `Ahorra ${Math.floor(100 * saved / comparison)}%`,
      caption: `Ahorras ${clp.format(saved)} frente a ${comparisonPeriods} pagos mensuales para cubrir ${horizon} días.`,
      comparison,
      comparisonLabel: `${comparisonPeriods} pagos mensuales · ${horizon} días`,
      detail: key === 'annual' ? `El plan anual cubre ${annual.days} días por pago` : 'Pago único, acceso de por vida',
    };
  }
  return null;
}
